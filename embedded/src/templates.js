// Clone only trusted local markup. Tool data goes into text nodes and DOM properties.
function fragment(name) {
    const source = document.getElementById("m3-" + name);
    if (!(source instanceof HTMLTemplateElement)) throw new Error("Missing UI template: " + name);
    const copy = document.importNode(source.content, true);
    for (const slot of copy.querySelectorAll("[data-icon]")) {
        slot.replaceWith(icon(slot.dataset.icon, slot.className));
    }
    return copy;
}

export function component(name, text) {
    const element = fragment(name).firstElementChild;
    if (text != null) element.textContent = text;
    return element;
}
