export function setInvalid(control, alert) {
    if (alert) {
        control.setAttribute("aria-invalid", "true");
        control.setAttribute("aria-describedby", alert.id);
    } else {
        control.removeAttribute("aria-invalid");
        control.removeAttribute("aria-describedby");
    }
}
