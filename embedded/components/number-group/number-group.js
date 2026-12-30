export function numberGroup(fields) {
    const group = component("number-group");
    const inputs = fields.map(({ name, min, value }) => {
        const label = component("number");
        label.querySelector("span").textContent = name;
        const input = label.querySelector("input");
        input.min = min;
        if (value != null) input.value = value;
        group.append(label);
        return input;
    });
    return { group, values: () => inputs.map(input => input.valueAsNumber) };
}
