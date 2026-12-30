export function reviewRow(label, text, note, action) {
    const row = component("review-row");
    row.querySelector("[data-label]").textContent = label;
    row.querySelector("[data-value]").textContent = text;
    const hint = row.querySelector("[data-note]");
    if (note) hint.textContent = note;
    else hint.remove();
    if (action) row.append(action);
    return row;
}
