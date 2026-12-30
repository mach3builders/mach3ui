export function confirmedHeading(label) {
    const heading = component("confirmed");
    heading.append(label);
    return heading;
}

export function confirmationPrompt(container, label, description, back, confirm) {
    const content = fragment("confirmation");
    const title = content.querySelector("h2");
    title.append(label);
    content.querySelector("p").textContent = description;
    content.querySelector(".row").append(back, confirm);
    container.replaceChildren(content);
    return title;
}
