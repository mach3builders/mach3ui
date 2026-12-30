export function icon(name, cls = "") {
    if (!/^[a-z0-9-]+$/.test(name) || !document.getElementById("lucide-" + name))
        throw new TypeError("Unknown Lucide icon");
    const svg = component("icon");
    svg.classList.add("lucide-" + name);
    if (cls) svg.classList.add(cls);
    svg.querySelector("use").setAttribute("href", "#lucide-" + name);
    return svg;
}
