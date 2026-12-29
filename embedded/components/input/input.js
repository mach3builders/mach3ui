export function field({ label, multiline = false, max, placeholder = "", inputMode, value = "" }) {
    const input = component(multiline ? "textarea" : "input");
    input.value = value;
    input.placeholder = placeholder;
    input.setAttribute("aria-label", label);
    if (inputMode) input.inputMode = inputMode;
    if (max) input.maxLength = max;
    return input;
}
