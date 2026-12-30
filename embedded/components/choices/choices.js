let groupId = 0;

export function choiceCards({
    label, options, many = false, value = [], exclusiveValues = [],
    glyphs = {}, descriptions, idPrefix, searchLabel, emptyLabel,
    onSelect, onChange = () => {},
}) {
    const immediate = !many && Boolean(onSelect);
    const box = component("choices");
    box.classList.toggle("grid", !many && options.length >= 2 && options.length <= 6);
    box.setAttribute("aria-label", label);
    const group = document.createDocumentFragment();
    if (searchLabel) group.append(choiceSearch(box, searchLabel, emptyLabel, onChange));
    const name = idPrefix ?? "m3-group-" + ++groupId;
    const selection = new Set([value].flat().map(String));
    for (const [id, text] of options) {
        const props = {
            name, label: text, value: id, checked: selection.has(id),
            description: Object.hasOwn(descriptions ?? {}, id) ? descriptions[id] : null,
        };
        if (immediate) {
            const glyph = Object.hasOwn(glyphs, id) ? glyphs[id] : null;
            box.append(makeCard("choice-card", { ...props, glyph, onSelect }));
        } else {
            box.append(many ? checkboxCard(props) : radioCard(props));
        }
    }
    // Preserve the user's selection order even across search filters.
    box.onchange = ({ target }) => {
        const id = target.value;
        if (!target.checked) selection.delete(id);
        else {
            if (!many || exclusiveValues.includes(id) || [...selection].some(v => exclusiveValues.includes(v))) {
                selection.clear();
                for (const input of box.querySelectorAll("input:checked")) {
                    if (input !== target) input.checked = false;
                }
            }
            selection.add(id);
        }
        onChange();
    };
    group.append(box);
    return { fragment: group, box, values: () => [...selection] };
}
