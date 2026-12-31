// The Embedded color contract is opaque sRGB. Preserve hue on the grey axis.
function openEmbeddedColorPicker(
    dialog,
    trigger,
    { value, swatches = {}, labels, onChange, onCancel, signal },
) {
    const events = new AbortController();
    const listen = (element, type, fn) => element.addEventListener(type, fn, { signal: events.signal });
    const find = (selector) => dialog.querySelector(selector);
    const area = find('[data-picker-area]');
    const thumb = find('[data-picker-thumb]');
    const slider = find('[type=range]');
    const hex = find('[type=text]');
    const palette = find('[data-picker-swatches]');
    const apply = find('[data-picker-apply]');
    const cancel = find('[data-picker-cancel]');
    const clear = find('[data-clear-color]');
    const error = find('[role=alert]');
    let hue = 0,
        saturation = 0,
        brightness = 0;
    const clamp = (n) => Math.min(1, Math.max(0, n));
    const valid = (color) => /^#[0-9a-f]{6}$/i.test(color);
    const name = trigger.getAttribute('aria-label');
    dialog.setAttribute('aria-label', name);
    find('strong').textContent = name;
    slider.setAttribute('aria-label', labels.hue);
    thumb.setAttribute('aria-label', labels.saturation + ' / ' + labels.brightness);
    hex.setAttribute('aria-label', labels.hex);
    error.textContent = labels.invalid;
    cancel.textContent = labels.cancel;
    apply.textContent = labels.apply;
    clear.hidden = !labels.clear;
    clear.textContent = labels.clear || '';
    find('[data-picker-palette] small').textContent = labels.palette;
    palette.setAttribute('aria-label', labels.palette);
    palette.replaceChildren();
    for (const [label, color] of Object.entries(swatches)) {
        if (!valid(color)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.value = color.toLowerCase();
        button.title = label + ' · ' + color;
        button.setAttribute('aria-label', label);
        button.style.backgroundColor = color;
        listen(button, 'click', () => setColor(color));
        palette.append(button);
    }
    find('[data-picker-palette]').hidden = !palette.childElementCount;

    function position() {
        const r = trigger.getBoundingClientRect();
        const { width, height } = dialog.getBoundingClientRect();
        const x = (r.left + r.right - width) / 2;
        const above = r.top - 8 - height;
        const y =
            above >= 8 && r.bottom + 16 + height > innerHeight
                ? above
                : Math.min(r.bottom + 8, innerHeight - height - 8);
        dialog.style.left = Math.max(8, Math.min(x, innerWidth - width - 8)) + 'px';
        dialog.style.top = Math.max(8, Math.min(y, innerHeight - height - 8)) + 'px';
    }
    function render(preserveInput = false) {
        // HSV to sRGB, using the offset of each channel on the hue wheel.
        const channel = (offset) => {
            const k = (offset + hue / 60) % 6;
            return Math.round(255 * brightness * (1 - saturation * clamp(Math.min(k, 4 - k))))
                .toString(16)
                .padStart(2, '0');
        };
        const color = '#' + channel(5) + channel(3) + channel(1);
        if (!preserveInput) hex.value = color;
        apply.disabled = false;
        hex.removeAttribute('aria-invalid');
        error.hidden = true;
        slider.value = String(hue);
        dialog.style.setProperty('--chosen', color);
        area.style.setProperty('--hue', 'hsl(' + hue + ' 100% 50%)');
        thumb.style.left = saturation * 100 + '%';
        thumb.style.top = (1 - brightness) * 100 + '%';
        const s = Math.round(saturation * 100),
            b = Math.round(brightness * 100);
        thumb.setAttribute('aria-valuenow', s);
        thumb.setAttribute(
            'aria-valuetext',
            labels.saturation + ' ' + s + '%, ' + labels.brightness + ' ' + b + '%',
        );
        for (const button of palette.children) {
            button.toggleAttribute('data-selected', color === button.value);
            button.setAttribute('aria-pressed', String(color === button.value));
        }
    }
    function setColor(color, preserveInput = false) {
        const [r, g, b] = color
            .slice(1)
            .match(/../g)
            .map((pair) => parseInt(pair, 16));
        const max = Math.max(r, g, b),
            delta = max - Math.min(r, g, b);
        if (delta) {
            const sector =
                max === r ? (g - b) / delta : max === g ? 2 + (b - r) / delta : 4 + (r - g) / delta;
            hue = (360 + 60 * sector) % 360;
        }
        saturation = max ? delta / max : 0;
        brightness = max / 255;
        render(preserveInput);
    }
    function move(e) {
        const r = area.getBoundingClientRect();
        saturation = clamp((e.clientX - r.left) / r.width);
        brightness = clamp(1 - (e.clientY - r.top) / r.height);
        render();
    }
    listen(area, 'pointerdown', (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        thumb.focus({ preventScroll: true });
        area.setPointerCapture(e.pointerId);
        move(e);
    });
    listen(area, 'pointermove', (e) => {
        if (area.hasPointerCapture(e.pointerId)) move(e);
    });
    listen(thumb, 'keydown', (e) => {
        const step = e.shiftKey ? 0.1 : 0.01;
        if (e.key === 'ArrowRight') saturation = clamp(saturation + step);
        else if (e.key === 'ArrowLeft') saturation = clamp(saturation - step);
        else if (e.key === 'ArrowUp') brightness = clamp(brightness + step);
        else if (e.key === 'ArrowDown') brightness = clamp(brightness - step);
        else return;
        e.preventDefault();
        render();
    });
    listen(slider, 'input', () => {
        hue = slider.valueAsNumber;
        render();
    });
    const typed = () => hex.value.trim().replace(/^#?/, '#').toLowerCase();
    listen(hex, 'input', () => {
        if (valid(typed())) return setColor(typed(), true);
        error.hidden = false;
        hex.setAttribute('aria-invalid', 'true');
        apply.disabled = true;
    });
    function close() {
        events.abort();
        trigger.setAttribute('aria-expanded', 'false');
        dialog.close();
    }
    function dismiss() {
        close();
        onCancel?.();
    }
    function commit(color) {
        close();
        onChange(color);
    }
    listen(dialog, 'keydown', (e) => {
        if (e.key === 'Escape') {
            e.stopPropagation();
            e.preventDefault();
            dismiss();
        } else if (e.target === hex && e.key === 'Enter' && !e.isComposing) {
            e.preventDefault();
            if (!apply.disabled) commit(typed());
        }
    });
    listen(dialog, 'cancel', (e) => {
        e.preventDefault();
        dismiss();
    });
    listen(dialog, 'click', (e) => {
        if (e.target !== dialog) return;
        const r = dialog.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
    });
    listen(cancel, 'click', dismiss);
    listen(clear, 'click', () => commit(null));
    listen(apply, 'click', () => commit(typed()));
    if (signal) listen(signal, 'abort', close);
    listen(window, 'resize', position);
    const observer = new ResizeObserver(position);
    events.signal.addEventListener('abort', () => observer.disconnect());
    setColor(valid(value) ? value : '#000000');
    trigger.setAttribute('aria-expanded', 'true');
    dialog.showModal();
    dialog.scrollTop = 0;
    position();
    observer.observe(dialog);
}
