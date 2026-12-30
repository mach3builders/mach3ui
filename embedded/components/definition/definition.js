export function definition(label, text) {
    const row = component("definition");
    row.querySelector("dt").textContent = label;
    row.querySelector("dd").textContent = text;
    return row;
}
