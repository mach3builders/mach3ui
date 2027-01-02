function bindPreviewToolbar(root) {
    const view = root.querySelector('#mb-view');
    const toggle = root.querySelector('[data-a=view]');
    function display(open, focus = false) {
        view.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-pressed', String(open));
        if (focus)
            (open ? view.querySelector('button:not(:disabled)') : toggle).focus({ preventScroll: true });
    }
    toggle.addEventListener('click', (e) => display(view.hidden, !e.detail));
    const outside = (e) => {
        if (!view.hidden && !toggle.contains(e.target) && !view.contains(e.target)) display(false);
    };
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    root.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !view.hidden) {
            e.preventDefault();
            display(false, true);
        }
    });
    view.querySelector('[data-a=compare]').addEventListener('click', () => display(false, true));
    bindEmbeddedTooltips(root, '.mb-head button,.mb-format label,.mb-link-bar [data-square]');
}
