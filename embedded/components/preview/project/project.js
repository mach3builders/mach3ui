// preview.v1 is independent of the block renderer. History shares unchanged records.
function applyPreviewPatch(base, patch) {
    const blocks = { ...base.blocks, ...patch.blocks };
    for (const id of patch.removed) delete blocks[id];
    return { ...base, pages: patch.pages ?? base.pages, blocks };
}

function previewChanges(before, after, names) {
    const lines = [];
    const shared = new Map();
    for (const page of after.pages) {
        const previous = before.pages.find((p) => p.id === page.id);
        const changed = page.blocks.filter((id) =>
            !previous?.blocks.includes(id) || before.blocks[id] !== after.blocks[id]);
        const removed = previous?.blocks.filter((id) => !page.blocks.includes(id)) ?? [];
        const ordered = previous && page.blocks.join() !== previous.blocks.join();
        const visibility = previous && JSON.stringify(previous.visibility) !== JSON.stringify(page.visibility);
        if (previous && !visibility && !ordered && !changed.length && previous.name === page.name) continue;
        const details = [];
        if (!previous) details.push('Nieuwe pagina');
        else {
            if (visibility) details.push('Zichtbaarheid gewijzigd');
            if (previous.name !== page.name) details.push('Naam gewijzigd');
            if (ordered && !removed.length && changed.every((id) => previous.blocks.includes(id)))
                details.push('Volgorde gewijzigd');
            const count = changed.filter((id) => !after.blocks[id].shared || !previous.blocks.includes(id)).length;
            if (count) details.push(count + (count === 1 ? ' blok gewijzigd' : ' blokken gewijzigd'));
            if (removed.length) details.push(removed.length + ' verwijderd');
        }
        if (details.length) lines.push([page.name, details.join(' · ')]);
        for (const id of changed) {
            const block = after.blocks[id];
            if (block.shared && block !== before.blocks[id])
                shared.set(id, [block.name ?? names[block.type] ?? block.type, after.pages.filter((p) => p.blocks.includes(id)).length]);
        }
    }
    for (const [name, count] of shared.values()) lines.push([name, 'Gedeeld op ' + count + ' pagina’s']);
    return lines;
}

function bindPreviewProject(root, { navigate, run, browse, pending }) {
    const find = (selector) => root.querySelector(selector);
    const group = find('#mb-project');
    const toggle = find('#mb-pages');
    const mode = find('#mb-mode');
    const list = find('#mb-pages-list');
    const panel = find('#mb-pages-panel');
    const search = panel.querySelector('input');
    const dialog = find('#mb-project-dialog');
    const form = dialog.querySelector('form');
    const summary = find('#mb-summary');
    const error = form.querySelector('[role=alert]');
    const submit = form.querySelector('[type=submit]');
    const approve = find('[data-a=approve]');
    let state, reviewed, creating;
    function populate() {
        list.replaceChildren();
        const query = search.value.trim().toLocaleLowerCase();
        const visit = (parent, level) => {
            for (const page of state.project.pages.filter((p) => p.parent_id === parent)) {
                if (page.name.toLocaleLowerCase().includes(query)) {
                    const item = find('#mb-page-item').content.firstElementChild.cloneNode(true);
                    item.dataset.page = page.id;
                    item.style.paddingInlineStart = (10 + (query ? 0 : Math.min(level, 5) * 16)) + 'px';
                    item.children[0].hidden = page.id === state.project.home;
                    item.children[1].hidden = !item.children[0].hidden;
                    item.children[2].textContent = page.name;
                    item.lastElementChild.hidden = page.id !== state.id;
                    if (page.id === state.id) item.setAttribute('aria-current', 'page');
                    list.append(item);
                }
                visit(page.id, level + 1);
            }
        };
        visit(null, 0);
        if (!list.childElementCount) list.textContent = 'Geen pagina’s gevonden.';
    }
    function display(open, focus = true) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
        if (open) {
            search.value = '';
            populate();
            search.focus({ preventScroll: true });
        } else if (focus) toggle.focus({ preventScroll: true });
    }
    toggle.addEventListener('click', () => display(panel.hidden));
    search.addEventListener('input', populate);
    list.addEventListener('click', (event) => {
        const item = event.target.closest('[data-page]');
        if (!item) return;
        display(false);
        navigate(item.dataset.page);
    });
    document.addEventListener('pointerdown', (event) => {
        if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) display(false, false);
    }, true);
    document.addEventListener('focusin', (event) => {
        if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) display(false, false);
    });
    group.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !panel.hidden) {
            event.stopPropagation();
            event.preventDefault();
            display(false);
        }
    });
    mode.addEventListener('click', () => {
        const viewing = !root.hasAttribute('data-browse');
        mode.setAttribute('aria-pressed', String(viewing));
        mode.dataset.tip = viewing ? 'Bewerken' : 'Bekijken';
        mode.setAttribute('aria-label', mode.dataset.tip);
        browse(viewing);
    });
    function open(create) {
        creating = create;
        reviewed = state;
        form.reset();
        error.hidden = true;
        summary.replaceChildren();
        find('#mb-dialog-title').textContent = create ? 'Nieuwe pagina' : 'Wijzigingen goedkeuren';
        find('#mb-page-fields').hidden = !create;
        form.elements.page_name.disabled = !create;
        submit.textContent = create ? 'Toevoegen' : 'Goedkeuren';
        if (create) {
            form.elements.parent_id.replaceChildren(new Option('Hoofdniveau', ''),
                ...state.project.pages.map((p) => new Option(p.name, p.id)));
        } else {
            const changes = previewChanges(state.initial, state.project, state.names);
            if (!changes.length) summary.textContent = 'Eerste ontwerp · ' + state.project.pages.length + ' pagina’s';
            for (const [name, detail] of changes) {
                const line = document.createElement('p');
                const title = document.createElement('strong');
                title.textContent = name;
                line.append(title, ' · ' + detail);
                summary.append(line);
            }
            const note = document.createElement('small');
            note.textContent = 'Versie ' + state.version + ' van het hele project. Alleen in deze demo, zonder publicatie.';
            summary.append(note);
        }
        dialog.showModal();
    }
    find('#mb-new-page').addEventListener('click', () => {
        display(false);
        open(true);
    });
    form.querySelector('[type=button]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', (event) => { if (submit.disabled) event.preventDefault(); });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (submit.disabled) return;
        submit.disabled = true;
        form.querySelector('[type=button]').disabled = true;
        try {
            if (reviewed.version !== state.version || reviewed.latest !== state.latest || pending())
                throw new Error('Controleer eerst de laatste versie en open dit venster opnieuw.');
            const parent = form.elements.parent_id.value;
            const name = form.elements.page_name.value.trim();
            if (creating && !name) throw new Error('Vul een paginanaam in.');
            await run({
                action: creating ? 'add_page' : 'approve',
                ...(creating ? { page_name: name, ...(parent ? { parent_id: parent } : {}) } : {}),
                expected_version: reviewed.latest, base_version: reviewed.version, page_id: reviewed.id,
            });
            dialog.close();
        } catch (reason) {
            error.textContent = reason.message || 'Probeer het opnieuw.';
            error.hidden = false;
        } finally {
            form.querySelector('[type=button]').disabled = false;
            submit.disabled = false;
        }
    });
    return {
        approve: () => open(false),
        render(next) {
            state = next;
            group.hidden = false;
            root.setAttribute('data-project', '');
            const page = state.project.pages.find((p) => p.id === state.id);
            find('#mb-page-name').textContent = page.name;
            toggle.dataset.tip = page.name;
            find('#mb-new-page').hidden = !!state.expired || state.viewing;
            approve.disabled ||= state.version !== state.latest || pending();
            if (!panel.hidden) populate();
        },
    };
}
