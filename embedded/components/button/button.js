export function button(label, fn, cls, glyph) {
    const trigger = component("button");
    const text = trigger.querySelector("span");
    if (label == null) text.remove();
    else text.textContent = label;
    if (cls) trigger.className = cls;
    if (glyph) trigger.prepend(icon(glyph));
    bindAction(trigger, fn);
    return trigger;
}

// Only actions that return a request need feedback. Local navigation stays immediate.
export function bindAction(trigger, action) {
    trigger.onclick = async () => {
        if (trigger.ariaBusy === "true") return;
        const pending = action();
        if (!pending?.then) return;

        trigger.ariaBusy = "true";
        // Prefer the trailing arrow. Keep its exact grid cell and the product icon.
        const use = trigger.querySelector(":scope > .arrow use") ??
            trigger.querySelector(":scope > .lucide use");
        const previous = use?.getAttribute("href");
        const spinner = use ? null : icon("loader-circle");
        if (use) use.setAttribute("href", "#lucide-loader-circle");
        else trigger.append(spinner);
        try {
            await pending;
        } finally {
            trigger.removeAttribute("aria-busy");
            if (use) use.setAttribute("href", previous);
            else spinner.remove();
        }
    };
}
