function choiceSearch(box, label, emptyLabel, onChange) {
    const search = fragment("search");
    const filter = search.querySelector("input");
    const empty = search.querySelector("p");
    filter.placeholder = label + "…";
    filter.setAttribute("aria-label", label);
    empty.textContent = emptyLabel;
    filter.oninput = () => {
        if (box.hasAttribute("aria-invalid")) onChange();
        const query = filter.value.toLowerCase();
        for (const card of box.children) card.hidden = !card.textContent.toLowerCase().includes(query);
        empty.hidden = Boolean(box.querySelector(":scope > :not([hidden])"));
    };
    return search;
}
