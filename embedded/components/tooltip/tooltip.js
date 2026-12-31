// One floating label per embedded surface. Keep accessible control names independent.
function bindEmbeddedTooltips(root, selector) {
    const tip = root.querySelector('[data-m3-tooltip]');
    let timer, active, touch;
    function hide() {
        clearTimeout(timer);
        active = null;
        if (!tip.hidden) tip.hidePopover?.();
        tip.hidden = true;
    }
    function target(e) {
        return e.target.closest(selector);
    }
    function request(control, delay) {
        if (!control || active === control) return;
        hide();
        active = control;
        timer = setTimeout(() => {
            if (!control.isConnected || !control.getClientRects().length) return hide();
            const input = control.querySelector('input,select');
            const value = input?.value;
            const name =
                control.dataset.tip ||
                control.getAttribute('aria-label') ||
                input?.getAttribute('aria-label');
            if (!name) return hide();
            tip.textContent = name + (value ? ' · ' + value : '');
            tip.hidden = false;
            tip.showPopover?.();
            const rect = control.getBoundingClientRect();
            const x = rect.left + (rect.width - tip.offsetWidth) / 2;
            tip.style.left = Math.max(8, Math.min(x, innerWidth - tip.offsetWidth - 8)) + 'px';
            tip.style.top =
                (rect.bottom + tip.offsetHeight + 12 <= innerHeight
                    ? rect.bottom + 6
                    : Math.max(4, rect.top - tip.offsetHeight - 6)) + 'px';
        }, delay);
    }
    root.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'touch') request(target(e), 350);
    });
    root.addEventListener('pointerout', (e) => {
        if (active && !active.contains(e.relatedTarget)) hide();
    });
    root.addEventListener('focusin', (e) => {
        if (e.target.matches(':focus-visible')) request(target(e), 0);
    });
    root.addEventListener('focusout', hide);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') hide();
    });
    root.addEventListener('pointerdown', (e) => {
        hide();
        touch = null;
        if (e.pointerType === 'touch') request(target(e), 500);
    });
    root.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'touch') {
            if (!tip.hidden) touch = active;
            hide();
        }
    });
    root.addEventListener('pointercancel', hide);
    root.addEventListener(
        'click',
        (e) => {
            if (touch && touch === target(e) && e.detail) {
                e.preventDefault();
                e.stopImmediatePropagation();
            }
            touch = null;
            hide();
        },
        true,
    );
    root.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
}
