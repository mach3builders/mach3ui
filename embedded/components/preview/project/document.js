// A document contains field IDs and typed values, never server-supplied HTML or CSS.
function documentRenderer(site, assets = {}) {
    const tokens = {};
    for (const [role, swatch] of Object.entries(site?.palette ?? {})) {
        const color = site.colors[swatch];
        if (['paper', 'ink', 'accent'].includes(role) && /^#[a-f0-9]{6}$/i.test(color))
            tokens['--doc-' + role] = color;
    }
    const font = site?.fonts?.[0];
    if (font && /^[a-z][a-z0-9 -]{0,62}$/i.test(font)) tokens['--doc-font'] = '"' + font + '"';
    const initial = { settings: {}, elements: {} };
    const layout = (s) =>
        s.settings?.layout
            ? JSON.parse(s.settings.layout)
            : { order: Object.keys(s.elements ?? {}), items: {}, removeArt: true };
    const value = (s, id) => s.settings[id] ?? '';
    const marks = (s, id) => s.settings[id + '_marks'] ?? [];
    const alt = (s, id) => s.settings.media?.[id]?.alt ?? '';
    const stateOf = (n, settings, block) => {
        const elements =
            block.elements ??
            Object.fromEntries(
                Object.keys(settings)
                    .filter((id) => typeof settings[id] === 'string' && id !== 'layout')
                    .map((id) => [id, { kind: 'copy', label: id, capabilities: [] }]),
            );
        return { ...block, n, settings, elements };
    };
    function stack(node, s, width, order, templates, images) {
        const group = node.firstElementChild;
        const existing = new Map(Array.from(group.children, (el) => [el.dataset.part, el]));
        const fields = order.order.map((id) => {
            const field = s.elements[id];
            const item = order.items[id] ?? {};
            const kind = field.kind;
            const form = ['input', 'email', 'message'].includes(kind);
            const el = existing.get(id) ?? document.createElement(form ? 'label' : 'button');
            el.dataset.part = id;
            el.className = 'doc-' + kind;
            el.removeAttribute('style');
            if (form) {
                const input = document.createElement(kind === 'message' ? 'textarea' : 'input');
                if (kind === 'email') input.type = 'email';
                input.disabled = true;
                el.replaceChildren(field.label, input);
            } else if (kind === 'art') {
                const canvas = el.querySelector('canvas') ?? el.appendChild(document.createElement('canvas'));
                const key = s.settings.media?.[id]?.image;
                const src = key ? images?.get(key) : assets[field.asset];
                if (src && canvas.dataset.source !== String(key ?? field.asset)) {
                    canvas.width = src.naturalWidth ?? src.width;
                    canvas.height = src.naturalHeight ?? src.height;
                    canvas.getContext('2d').drawImage(src, 0, 0);
                    canvas.dataset.source = String(key ?? field.asset);
                }
                canvas.setAttribute('aria-label', alt(s, id));
                canvas.style.objectPosition = item.position?.replace('-', ' ') ?? '';
            } else if (kind === 'copy') previewParagraphs(el, value(s, id), marks(s, id), item.list);
            else previewInline(el, value(s, id), marks(s, id));
            for (const [k, v] of Object.entries(previewStyle(kind, item, width, false)))
                el.style.setProperty(k, v);
            return el;
        });
        if (group.children.length !== fields.length || fields.some((el, i) => el !== group.children[i]))
            group.replaceChildren(...fields);
    }
    function source(s, node) {
        const order = layout(s);
        const box = document.createElement('section');
        box.className = 'doc doc-' + (s.view ?? 'stack');
        const rules = [
            '.document {',
            ...Object.entries(tokens).map(([k, v]) => '    ' + k + ': ' + v + ';'),
            '}',
        ];
        for (const [i, id] of order.order.entries()) {
            const field = s.elements[id];
            const item = order.items[id] ?? {};
            const href = item.href ?? (s.links?.[id] && '/' + s.links[id]);
            const tag =
                { title: 'h2', cta: 'button', art: 'img', input: 'label', message: 'label', email: 'label' }[
                    field.kind
                ] ?? 'div';
            const el = document.createElement(previewLink(href) ? 'a' : tag);
            el.className = 'doc-' + field.kind;
            if (previewLink(href)) el.setAttribute('href', href);
            if (tag === 'img') {
                el.alt = alt(s, id);
                el.src = node.firstElementChild.children[i]
                    .querySelector('canvas')
                    .toDataURL('image/webp', 0.88);
                if (item.position) el.style.objectPosition = item.position.replace('-', ' ');
            } else if (tag === 'label') {
                el.append(
                    ...Array.from(node.firstElementChild.children[i].childNodes, (child) =>
                        child.cloneNode(true),
                    ),
                );
            } else {
                if (el.tagName === 'BUTTON') el.type = 'button';
                if (field.kind === 'copy') previewParagraphs(el, value(s, id), marks(s, id), item.list);
                else previewInline(el, value(s, id), marks(s, id));
            }
            box.append('\n  ', el);
            for (const [width, query] of [
                [390, 'width < 600px'],
                [768, '600px <= width < 1000px'],
                [1280, 'width >= 1000px'],
            ]) {
                const css = Object.entries(previewStyle(field.kind, item, width, false))
                    .map(([k, v]) => k + ': ' + v + ';')
                    .join(' ');
                if (css)
                    rules.push(
                        '@container site (' +
                            query +
                            ') { .doc > :nth-child(' +
                            (i + 1) +
                            ') { ' +
                            css +
                            ' } }',
                    );
            }
        }
        box.append('\n');
        return {
            html: '<div class="document">\n' + box.outerHTML + '\n</div>',
            less: documentCss + '\n' + rules.join('\n'),
        };
    }
    return {
        initial,
        site,
        parts: {},
        fields: {},
        names: {},
        layout,
        value,
        marks,
        alt,
        kind: (id, s) => s?.elements?.[id]?.kind,
        stateOf,
        stack,
        inspector: bindPreviewInspector,
        source,
        mount(node, block) {
            const group = document.createElement('div');
            group.className = 'doc doc-' + (block.view ?? 'stack');
            node.replaceChildren(group);
            node.classList.add('document');
            for (const [key, value] of Object.entries(tokens)) node.style.setProperty(key, value);
        },
        paint(node, s, width, templates, images) {
            node.style.width = width + 'px';
            stack(node, s, width, layout(s), templates, images);
        },
    };
}
