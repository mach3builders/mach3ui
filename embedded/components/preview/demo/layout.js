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
        } else if (type === 'copy') previewParagraphs(b, value, marks ?? [], layout.items[id]?.list);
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
        for (const [k, v] of Object.entries(previewStyle(id, layout.items[id] ?? {}, width, last)))
            b.style.setProperty(k, v);
    }
}
