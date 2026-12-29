export function bindCopyField(group) {
    const input = group.querySelector("input");
    const feedback = group.querySelector('[role="status"]');
    const labels = group.dataset;
    const copy = button(labels.copy, copyValue, "primary");
    input.after(copy);
    input.addEventListener("click", () => input.select());
    let reset;

    async function copyValue() {
        clearTimeout(reset);
        const label = copy.querySelector("span");
        feedback.className = "sr-only";
        try {
            await navigator.clipboard.writeText(input.value);
            label.textContent = labels.copied;
            feedback.textContent = labels.success;
            reset = setTimeout(() => {
                label.textContent = labels.copy;
                feedback.textContent = "";
            }, 2000);
        } catch {
            input.focus();
            input.select();
            label.textContent = labels.copy;
            feedback.className = "";
            feedback.textContent = labels.fallback;
        }
    }
}
