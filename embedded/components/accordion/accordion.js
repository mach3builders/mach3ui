export function disclosure(label, content, onToggle) {
    const details = component("accordion");
    details.querySelector("summary span").textContent = label;
    details.append(content);
    if (onToggle) details.addEventListener("toggle", onToggle);
    return details;
}
