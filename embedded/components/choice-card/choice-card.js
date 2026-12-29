let descriptionId = 0;

function makeCard(type, { name, label, value, description, glyph, checked = false, onSelect }) {
    const card = component(type);
    const control = card.querySelector("input") ?? card;
    card.dataset.value = value;
    card.querySelector("[data-label]").textContent = label;
    if (typeof description === "string" && description.trim()) {
        const help = component("description", description);
        help.id = "m3-description-" + ++descriptionId;
        control.setAttribute("aria-label", label);
        control.setAttribute("aria-describedby", help.id);
        (card.querySelector("[data-m3-text]") ?? card.querySelector("[data-label]")).append(help);
    }
    if (control === card) {
        if (glyph) card.prepend(icon(glyph, "choice-icon"));
        bindAction(card, () => onSelect(value));
    } else {
        control.name = name;
        control.value = value;
        control.checked = checked;
    }
    return card;
}
