function historyToggle({ items, index, label, labels, listId, onSelect, onReturn, onResize, container }) {
    const list = component("history");
    list.id = listId;
    const toggle = button(label, () => {
        list.hidden = !list.hidden;
        toggle.setAttribute("aria-expanded", String(!list.hidden));
        onResize();
    }, "link answers");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", list.id);
    toggle.setAttribute("aria-label", label + " · " + labels.history);
    toggle.title = labels.history;
    toggle.append(icon("chevron-down"));

    const close = () => {
        if (list.hidden) return;
        toggle.click();
        toggle.focus({ preventScroll: true });
    };
    for (const [i, item] of items.entries()) {
        const row = component("history-item");
        const entry = row.querySelector("button");
        bindAction(entry, () => {
            close();
            if (i !== index) onSelect(i);
        });
        entry.title = item.label;
        if (i === index) entry.setAttribute("aria-current", "step");
        entry.querySelector("small").textContent = item.caption;
        entry.querySelector("[data-answer]").textContent = item.display;
        list.append(row);
    }
    if (index < items.length) {
        const row = component("history-return");
        row.append(button(labels.returnToCurrent, onReturn, "link", "arrow-right"));
        list.append(row);
    }
    toggle.onkeydown = list.onkeydown = (event) => {
        if (event.key === "Escape" && !list.hidden) {
            event.stopPropagation();
            close();
        } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (list.hidden) toggle.click();
            const buttons = [...list.querySelectorAll("button")];
            const pos = buttons.indexOf(event.target);
            const next = event.key === "ArrowDown" ? pos + 1 : pos <= 0 ? buttons.length - 1 : pos - 1;
            buttons[next % buttons.length].focus();
        }
    };
    container.prepend(list);
    return toggle;
}
