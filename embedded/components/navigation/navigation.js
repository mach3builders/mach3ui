export function stepPager({
    items, index = items.length, label, labels, listId,
    container, onSelect, onReturn, onResize = () => {},
}) {
    const current = index === items.length;
    const nav = component("navigation");
    nav.setAttribute("aria-label", labels.navigation);
    const arrow = (label, action, direction) => {
        const b = nav.querySelector("." + direction);
        bindAction(b, action);
        b.setAttribute("aria-label", label);
        b.title = label;
        return b;
    };
    const back = arrow(labels.previous, () => onSelect(index - 1, "back"), "back");
    back.disabled = index === 0;
    const count = items.length
        ? historyToggle({ items, index, label, labels, listId, container, onSelect, onReturn, onResize })
        : component("current-step", label);
    const next = items[index + 1];
    const forward = arrow(
        next ? labels.next : labels.current,
        next ? () => onSelect(index + 1, "resume") : onReturn,
        "resume",
    );
    forward.disabled = current;
    nav.querySelector(".answers").replaceWith(count);
    return nav;
}
