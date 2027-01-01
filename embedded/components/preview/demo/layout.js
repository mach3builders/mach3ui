// The demo has one media column and one ordered stack of independently editable fields.
function japanKind(id) {
    return id?.replace(/\d+$/, '');
}
function japanLayout(s) {
    return s.settings?.layout
        ? JSON.parse(s.settings.layout)
        : { order: ['label', 'title', 'copy', 'cta'], items: {} };
}
function japanValue(s, id) {
    if (id === 'title') return [s.title, s.end].filter(Boolean).join(' ');
    return s.settings?.[id] ?? s[id];
}
function japanMarks(s, id) {
    const marks = s.settings?.[id + '_marks'];
    if (marks || japanKind(id) !== 'title' || id === 'title') return marks;
    const value = japanValue(s, id);
    const length = Array.from(value).length;
    return value.endsWith(' eigen tempo.') ? [[length - 12, length, 'em', true]] : [];
}
function japanAlt(s) {
    return s.settings?.alt ?? (s.settings?.image ? '' : 'De Fuji en een rode torii aan het meer');
}
function japanParagraphs(target, value, marks, list) {
    if (!['ul', 'ol'].includes(list)) list = '';
    if (!list && !value.includes('\n')) return previewInline(target, value, marks);
    target.replaceChildren();
    const parent = list ? target.appendChild(document.createElement(list)) : target;
    const chars = previewMarks(value, marks);
    let offset = 0;
    for (const line of value.split('\n')) {
        const length = Array.from(line).length;
        const row = parent.appendChild(document.createElement(list ? 'li' : 'p'));
        previewInline(row, line, previewRanges(chars.slice(offset, offset + length)));
        if (!length) row.append(document.createElement('br'));
        offset += length + 1;
    }
}
// Keep the canvas and LESS export on the same set of responsive declarations.
function japanStyle(id, item, width, last) {
    const { size, space, x, y, align, place } = item[width] ?? {};
    const css = {};
    if (Number.isInteger(size)) css['font-size'] = size + 'px';
    if (Number.isInteger(space) && !last) css['margin-bottom'] = space + 'px';
    if (Number.isInteger(x)) css['padding-inline'] = x + 'px';
    if (Number.isInteger(y)) css['padding-block'] = y + 'px';
    if (align) {
        css['text-align'] = align;
        css.width = '100%';
    }
    if (id === 'art') {
        if (place) css.order = place === 'first' ? '-2' : '2';
        if (item.ratio) {
            css['aspect-ratio'] = item.ratio.replace('x', ' / ');
            css['align-self'] = 'center';
            css.height = 'auto';
            css['min-height'] = '0';
        }
        if (Number.isInteger(space)) {
            css['min-height'] = '0';
            if (!item.ratio && width !== 390) css['align-self'] = 'stretch';
        }
    }
    return css;
}
function japanStack(el, s, width, layout, templates) {
    const content = el.querySelector('.mb-content');
    const art = el.querySelector('.mb-art');
    art.hidden = !!layout.removeArt;
    el.querySelector('.mb-hero').style.gridTemplateColumns = art.hidden ? '100%' : '';
    const canvas = art.querySelector('canvas');
    const media = layout.items.art ?? {};
    canvas.style.objectPosition = media.position?.replace('-', ' ') ?? '';
    canvas.setAttribute('aria-label', japanAlt(s));
    const nodes = new Map(Array.from(content.children, (node) => [node.dataset.part, node]));
    const stack = layout.order.map((id) => {
        const type = japanKind(id);
        const b = nodes.get(id) ?? templates[type].cloneNode(true);
        b.dataset.part = id;
        if (japanSection(s.type))
            b.className = [templates[type].className, ...japanField(s, id, layout.order)].join(' ');
        const value = japanValue(s, id),
            marks = japanMarks(s, id);
        if (type === 'title') {
            b.toggleAttribute('data-formatted', !!marks);
            if (!marks) {
                const first = document.createElement('span'),
                    last = document.createElement('em');
                first.textContent = s.title;
                last.textContent = s.end;
                last.hidden = !s.end;
                b.replaceChildren(first, last);
            } else previewInline(b, value, marks);
        } else if (type === 'copy') japanParagraphs(b, value, marks ?? [], layout.items[id]?.list);
        else previewInline(b.querySelector('span'), value, marks ?? []);
        return b;
    });
    if (stack.length !== nodes.size || stack.some((b, i) => content.children[i] !== b))
        content.replaceChildren(...stack);
    content.style.gap = ['jp-bar', 'jp-places'].includes(japanSection(s.type)) ? '' : '0px';
    for (const b of [...stack, art]) {
        const id = b.dataset.part;
        const last = stack.at(-1) === b;
        b.removeAttribute('style');
        if (b !== art && !last && !['jp-bar', 'jp-places'].includes(japanSection(s.type))) b.style.marginBottom = 'var(--gap)';
        for (const [k, v] of Object.entries(japanStyle(id, layout.items[id] ?? {}, width, last)))
            b.style.setProperty(k, v);
    }
}
function bindJapanInspector(root, { preview, commit, finish, draftKey }) {
    const form = root.querySelector('#mb-inspector');
    const error = form.querySelector('[role=alert]');
    const settings = root.querySelector('[data-a=settings]');
    const tools = root.querySelector('.mb-tools');
    const command = (name) => tools.querySelector('[data-command="' + name + '"]');
    function updateActions(id, layout, enabled) {
        const index = layout.order.indexOf(id);
        const art = id === 'art';
        tools.toggleAttribute('data-art', art);
        command('up').disabled = !enabled || index < 1;
        command('down').disabled = !enabled || index < 0 || index >= layout.order.length - 1;
        command('clone').disabled = !enabled || index < 0 || layout.order.length >= 12;
        command('remove').disabled =
            !enabled || (art ? layout.removeArt : index < 0 || layout.order.length === 1);
    }
    function expanded(open) {
        settings.setAttribute('aria-expanded', String(open));
        settings.dataset.tip = open ? 'Instellingen sluiten' : 'Stijl en instellingen';
        form.hidden = !open;
        root.toggleAttribute('data-inspecting', open);
    }
    let draft,
        busy = false;
    const close = (saved) => {
        expanded(false);
        if (draftKey) {
            try {
                sessionStorage.removeItem(draftKey());
            } catch {}
        }
        draft = null;
        finish(saved);
        return true;
    };
    function read() {
        if (!draft || busy) return;
        const { id, width, layout } = draft;
        const item = (layout.items[id] = {});
        const screen = {};
        const other = draft.original;
        for (const key of [390, 768, 1280]) if (key !== width && other[key]) item[key] = other[key];
        form.elements.position.closest('label').hidden = id !== 'art' || !form.elements.ratio.value;
        for (const field of form.querySelectorAll('[name]')) {
            if (field.closest('label').hidden || !field.value.trim() || !field.validity.valid) continue;
            const target = field.closest('[data-group]').dataset.group === 'screen' ? screen : item;
            if (field.name !== 'alt')
                target[field.name] = field.type === 'number' ? field.valueAsNumber : field.value.trim();
        }
        if (Object.keys(screen).length) item[width] = screen;
        if (!Object.keys(item).length) delete layout.items[id];
        error.textContent = '';
        preview(layout);
        if (draftKey) {
            try {
                sessionStorage.setItem(
                    draftKey(),
                    JSON.stringify({
                        inspector: true,
                        part: id,
                        width,
                        latest: draft.latest,
                        version: draft.s.n,
                        fields: Object.fromEntries(new FormData(form)),
                    }),
                );
            } catch {
                error.textContent =
                    'Herstel is niet beschikbaar. Sluit de instellingen voordat je vernieuwt.';
            }
        }
    }
    function open(id, s, width, latest, label, recovery) {
        const layout = japanLayout(s);
        const index = layout.order.indexOf(id);
        const original = layout.items[id] ?? {};
        const art = id === 'art',
            type = japanKind(id);
        const keys = art ? ['ratio', 'position', 'alt', 'place', 'space'] : ['size', 'x', 'y'];
        if (!art && index < layout.order.length - 1) keys.push('space');
        if (type === 'copy') keys.push('list', 'align');
        if (type === 'cta') keys.push('href');
        const values = { position: 'center-center', alt: japanAlt(s), ...original, ...original[width] };
        draft = { id, width, layout, original, s, latest };
        form.reset();
        for (const field of form.querySelectorAll('[name]')) {
            field.closest('label').hidden =
                !keys.includes(field.name) || (field.name === 'position' && !values.ratio);
            field.value = values[field.name] ?? '';
        }
        form.querySelector('[data-group=global]').hidden = !art && type !== 'copy' && type !== 'cta';
        form.querySelector('#mb-subject').textContent = label;
        form.querySelector('#mb-screen').textContent =
            { 390: 'Mobiel', 768: 'Tablet', 1280: 'Desktop' }[width] + ' · maten in px';
        error.textContent = '';
        expanded(true);
        if (recovery) {
            for (const field of form.querySelectorAll('[name]')) {
                if (typeof recovery[field.name] === 'string') field.value = recovery[field.name];
            }
            read();
        }
        form.querySelector('.mb-properties').scrollTop = 0;
        form.querySelector('label:not([hidden]) :is(input,select)')?.focus({ preventScroll: true });
    }
    // Direct commands operate only on the current revision, never on form values.
    async function run(button, id, s, width, latest) {
        if (busy || draft || button.disabled || button.hidden) return;
        const action = button.dataset.command;
        const layout = japanLayout(s);
        const { order, items } = layout;
        const i = order.indexOf(id);
        let next = id;
        if (action === 'remove') {
            if (id === 'art') layout.removeArt = true;
            else order.splice(i, 1);
            delete items[id];
            next = '';
        } else if (action === 'clone') {
            let n = 2;
            while (order.includes(japanKind(id) + n)) n++;
            next = japanKind(id) + n;
            order.splice(i + 1, 0, next);
            if (items[id]) items[next] = { ...items[id] };
        } else if (action === 'up' || action === 'down') {
            const j = i + (action === 'up' ? -1 : 1);
            [order[i], order[j]] = [order[j], order[i]];
        }
        const shell = root.querySelector('.mb-shell');
        busy = shell.inert = true;
        const spinner = root.querySelector('#mb-spinner').content.firstElementChild.cloneNode(true);
        button.setAttribute('aria-busy', 'true');
        button.append(spinner);
        let failure;
        try {
            await commit({ layout, next, s, width, latest });
        } catch (e) {
            failure = e.message || 'Wijziging mislukt.';
        } finally {
            busy = shell.inert = false;
            spinner.remove();
            button.removeAttribute('aria-busy');
        }
        finish(!failure, failure, button);
    }
    async function save() {
        if (!draft || busy) return;
        if (!form.reportValidity()) return false;
        const { id, s, width, latest, layout } = draft;
        const { items } = layout;
        if (items[id]?.href && !japanLink(items[id].href)) {
            error.textContent = 'Gebruik https://, http://, /, #, mailto: of tel:.';
            form.elements.href.focus();
            return;
        }
        const alt = id === 'art' && !layout.removeArt ? form.elements.alt.value.trim() : undefined;
        if (
            JSON.stringify(layout) === JSON.stringify(japanLayout(s)) &&
            (alt === undefined || alt === japanAlt(s))
        )
            return close(false);
        busy = form.inert = true;
        try {
            await commit({ layout, alt, next: id, s, width, latest });
            return close(true);
        } catch (e) {
            if (root.hasAttribute('data-expired')) return false;
            error.textContent = e.message || 'Opslaan mislukt.';
            form.inert = false;
            form.querySelector('label:not([hidden]) :is(input,select)')?.focus({ preventScroll: true });
            return false;
        } finally {
            busy = form.inert = false;
        }
    }
    form.addEventListener('input', read);
    document.addEventListener('keydown', (e) => {
        if (!root.contains(e.target) && !root.hasAttribute('data-expired')) return;
        if (draft && e.key === 'Escape' && !busy) {
            e.preventDefault();
            close(false);
        }
    });
    form.addEventListener('click', (e) => {
        const action = e.target.closest('button')?.dataset.command;
        if (!action || busy) return;
        if (action === 'reset') {
            for (const field of form.querySelectorAll('[data-group=screen] [name]')) field.value = '';
            return read();
        }
    });
    return {
        open,
        run,
        updateActions,
        submit: save,
        expire() {
            for (const input of form.querySelectorAll('input')) input.readOnly = true;
            for (const field of form.querySelectorAll('select, button')) field.disabled = true;
            settings.disabled = false;
            error.textContent = 'Demo verlopen. Instellingen zijn niet opgeslagen. Sluit met Esc.';
        },
        dismiss() {
            if (draft && !busy) close(false);
        },
        get editing() {
            return !!draft;
        },
        get active() {
            return !!draft || busy;
        },
    };
}
