function createProjectPreview(renderer, onSelection, instance, saveText, saveImage, draftKey, projectAction) {
    const { initial, parts, names, titleParts, stateOf, paint, site } = renderer;
    const defaultMarks = renderer.defaultMarks ?? (() => []);
    const can = (s,id,action) => !s?.elements || !!s.elements[id]?.capabilities.includes(action);
    const isImage = (s,id) => renderer.kind(id,s) === 'art';
    const root = document.getElementById('mb-preview'),
        $ = (s) => root.querySelector(s),
        all = (s) => Array.from(root.querySelectorAll(s)),
        act = (a) => $('[data-a="' + a + '"]');
    const live = $('#mb-current'),
        original = live.cloneNode(true),
        frame = $('#mb-frame'),
        scroll = $('#mb-scroll'),
        hint = $('#mb-feedback');
    original.id = 'mb-original';
    $('#mb-before').append(original);
    let history = [{ ...initial, n: 1 }],
        idx = 0,
        device = 1280,
        zoom = 1,
        selected = '',
        compare = false,
        approved = 0,
        split = 50;
    const template = live.firstElementChild.cloneNode(true);
    let blockId, pageId, cursor = -1, browsing = false, navigating = false;
    const offsets = new Map();
    const pageAt = (row, id) => {
        if (!row.project) return row;
        const info = row.project.pages.find((p) => p.id === id);
        return { n: row.n, name: info?.name, blocks: (info?.blocks ?? []).map((key) => {
            const state = scope(row,key);
            return info.visibility?.[key] ? { ...state, visible_on: info.visibility[key] } : state;
        }) };
    };
    const page = () => pageAt(history[idx], pageId);
    const visible = (s) => !s.visible_on || s.visible_on.includes(device);
    const scope = (row, id = blockId) => {
        if (!row?.project) return row?.blocks ? row.blocks.find((block) => block.id === id) : row;
        const block = row.project.blocks[id];
        if (!block) return;
        if (!row.cache.has(id)) row.cache.set(id, stateOf(row.n, block.settings, block));
        return row.cache.get(id);
    };
    const current = () => scope(page()) ?? { ...initial, n: page().n };
    const nodeFor = (id) => id ? Array.from(live.children).find((el) => el.dataset.block === id) : live;
    const blockKey = (id) => {
        const key = draftKey?.();
        return key && id ? key + ':' + id : key;
    };
    const activeKey = () => blockKey(blockId);
    function textOf(s) {
        return Object.fromEntries(renderer.layout(s).order.filter((id) => limit(id,s)).map((id) => [id, renderer.value(s, id)]));
    }
    const labelOf = (id,s = current()) => s.elements?.[id]?.label ?? (parts[renderer.kind(id,s)] ?? id) + (id.match(/\d+$/) ? ' ' + id.match(/\d+$/)[0] : '');
    const limit = (id,s = current()) => can(s,id,'text') &&
        (s.elements?.[id]?.limit ?? renderer.fields[renderer.kind(id,s)]?.limit);
    const templates = Object.fromEntries(
        all('#mb-current .mb-content [data-part]').map((b) => [b.dataset.part, b.cloneNode(true)]),
    );
    function confirmed(state, part, value, marks) {
        if (!state) return false;
        return (
            renderer.value(state, part) === value &&
            JSON.stringify(renderer.marks(state, part) ?? defaultMarks(part, value)) ===
                JSON.stringify(marks ?? defaultMarks(part, value))
        );
    }

    // Never carry a draft through an undo, a different text/format or a changed element stack.
    function compatible(part, version, latest, target) {
        if (!target) return false;
        if (version === target.n && latest === history.at(-1).n) return true;
        const base = scope(history[version - 1], target.id);
        if (!base || version !== latest || target.settings !== scope(history.at(-1), target.id)?.settings || version > target.n) return false;
        const fields = (row) =>
            JSON.stringify([renderer.layout(row).order, renderer.value(row, part), renderer.marks(row, part)]);
        const before = fields(base);
        return history.slice(version).every((row) => {
            const block = scope(row, target.id);
            return block && fields(block) === before;
        });
    }

    // Render unsent text only in the working view. Exports, undo history and chat
    // context must continue to refer to the last acknowledged server revision.
    let pendingText = '';
    function workingView(s) {
        if (compare || !saveText) return s;
        const key = blockKey(s.id);
        let view = s;
        for (const part of renderer.layout(s).order) {
            const row = editor.recall(part, key);
            if (!row || !row.text || Array.from(row.text).length > limit(part,s)) continue;
            if (!compatible(part, row.version, row.latest, s)) continue;
            if (view === s) view = { ...s, settings: { ...s.settings } };
            view.settings[part] = row.text;
            view.settings[part + '_marks'] = row.marks;
            if (titleParts && part === 'title') Object.assign(view, titleParts(row.text));
            pendingText ||= labelOf(part,s);
        }
        return view;
    }

    const inspector = renderer.inspector(root, {
        renderer, page: () => pageId, draftKey: draftKey && activeKey,
        preview(layout) {
            renderer.stack(nodeFor(blockId), workingView(current()), device, layout, templates);
            size();
        },
        async commit({ layout, alt, next, s, width, latest }) {
            if (latest !== history.at(-1).n)
                throw new Error(
                    'De chat heeft het ontwerp gewijzigd. Druk op Esc om de laatste versie te bekijken.',
                );
            const value = JSON.stringify(layout);
            const result = await saveText({
                pageId, blockId: s.id,
                part: 'layout', element: alt !== undefined ? next : undefined,
                value,
                alt,
                device: width,
                version: s.n,
                latest,
            });
            selected = next;
            if (result.version > history.at(-1).n)
                show(result.version, { ...s.settings, ...result.changes }, width, undefined, result.blocks, result);
        },
        finish(saved, failure, trigger) {
            if (saved || history.at(-1).n > editingVersion) idx = history.length - 1;
            change(failure || (saved ? 'Opgeslagen als versie ' + current().n + '.' : ''));
            const fallback = selected ? act('settings') : act('undo');
            const focus = trigger && !trigger.disabled && !trigger.hidden ? trigger : fallback;
            if (trigger || document.activeElement === document.body) focus.focus({ preventScroll: true });
        },
    });
    const editor = bindPreviewEditor(root, (saved, next, failure) => {
        if (saved || history.at(-1).n > editingVersion) idx = history.length - 1;
        if (next !== undefined) {
            selected = next.part;
            if (next.blockId) blockId = next.blockId;
        }
        change(failure || (saved ? 'Tekst opgeslagen als versie ' + current().n + '.' : ''));
    });
    let expired = '';
    const images = new Map();
    const chooseImage = bindPreviewImage(
        root,
        () =>
            !expired && !browsing &&
            saveImage &&
            isImage(current(),selected) && can(current(),selected,'replace') &&
            !compare &&
            !editor.active &&
            !inspector.active &&
            $('#mb-code').hidden
                ? { pageId, blockId, element: selected, version: current().n, latest: history.at(-1).n }
                : null,
        saveImage,
        (message) => {
            hint.textContent = expired || message;
        },
    );
    bindPreviewAutosave(root, editor, inspector, chooseImage, () => {
        selected = '';
        change();
    });
    function hasPending() {
        if (expired || pendingText || editor.active || inspector.active || act('replace').hasAttribute('aria-busy')) return true;
        const doc = history[idx].project;
        return !!doc && Object.values(doc.blocks).some((block) => {
            const key = blockKey(block.id);
            try {
                if (key && sessionStorage.getItem(key)) return true;
            } catch {}
            return renderer.layout(block).order.some((part) => !!editor.recall(part, key));
        });
    }
    const projectControls = bindPreviewProject(root, {
        navigate,
        run: projectAction,
        pending: hasPending,
        browse(value) {
            browsing = value;
            root.toggleAttribute('data-browse', value);
            if (!$('#mb-code').hidden) $('.mb-code-switch').click();
            compare = false;
            selected = '';
            change();
        },
    });
    function switchPage(id) {
        if (id === pageId || !history[idx].project?.pages.some((p) => p.id === id)) return;
        if (pageId) offsets.set(pageId, [scroll.scrollLeft, scroll.scrollTop]);
        pageId = id;
        blockId = undefined;
        selected = '';
        compare = false;
        render();
        scroll.scrollTo(...(offsets.get(id) ?? [0, 0]));
    }
    async function navigate(id) {
        if (navigating || id === pageId || !id || expired) return;
        const latest = history.at(-1).n;
        if (idx !== history.length - 1) {
            switchPage(id);
            change();
            return;
        }
        try {
            navigating = true;
            $('#mb-pages').disabled = true;
            await projectAction({ action: 'open_page', expected_version: latest, page_id: id });
        } catch (error) {
            hint.textContent = error.message;
        } finally {
            navigating = false;
            $('#mb-pages').disabled = false;
        }
    }
    let editingVersion;
    function edit(part, recovery) {
        if (browsing || expired || !saveText || !limit(part) || compare || editor.active) return;
        selected = part;
        const base = current();
        editingVersion = history.at(-1).n;
        recovery ??= editor.recall(part, activeKey());
        if (recovery && compatible(part, recovery.version, recovery.latest, base))
            recovery = { ...recovery, version: base.n, latest: editingVersion };
        editor.start(
            nodeFor(blockId).querySelector('[data-part="' + part + '"]'),
            labelOf(part),
            textOf(base)[part],
            limit(part),
            async (value, marks) => {
                const commit = async () => {
                    const latest = history.at(-1).n;
                    const target = latest === editingVersion ? base : scope(history.at(-1), base.id);
                    if (!compatible(part, base.n, editingVersion, target))
                        throw new Error('De preview is gewijzigd.');
                    const result = await saveText({
                        pageId, blockId: base.id,
                        part, element: base.elements ? part : undefined,
                        value,
                        marks,
                        device,
                        version: target.n,
                        latest,
                    });
                    // A poll can receive this revision before the write returns.
                    if (result.version > history.at(-1).n)
                        show(
                            result.version,
                            {
                                ...target.settings,
                                [part]: value,
                                ...(marks ? { [part + '_marks']: marks } : {}),
                            },
                            device,
                            undefined,
                            result.blocks, result,
                        );
                };
                try {
                    await commit();
                } catch (error) {
                    // A poll can confirm the edit even if the write response was lost.
                    if (history.at(-1).n > editingVersion && confirmed(scope(history.at(-1), base.id), part, value, marks))
                        return;
                    // Retry a rejected version once, only after receiving the newer state.
                    if (!error?.stale || history.at(-1).n <= editingVersion) throw error;
                    await commit();
                }
            },
            renderer.marks(base, part),
            activeKey(),
            { part, pageId, width: device, version: base.n, latest: editingVersion },
            recovery,
            { site: site ?? renderer.design, defaultMarks, kind:renderer.kind(part,base),
                link:renderer.fields[renderer.kind(part,base)]?.link, formats:base.elements?.[part]?.formats },
        );
    }
    live.addEventListener('keydown', (event) => {
        if (event.key === 'F2' && event.target.dataset.part && !browsing && !editor.active && !inspector.active) {
            event.preventDefault();
            blockId = event.target.closest('[data-block]')?.dataset.block;
            edit(event.target.dataset.part);
        }
    });

    const viewer = bindPreviewCode(root, () => {
        const block = current();
        if (page().blocks && !block.id) return { html: '', less: '' };
        return renderer.source(block, nodeFor(block.id));
    });

    // Reconcile by persistent ID, never by position. Keep the actual button nodes
    // across saves so a click that caused a blur can still reach its destination.
    function paintPage(el, row) {
        const design = (s) => el === live ? workingView(s) : s;
        if (!row.blocks) return paint(el, design(row), device, templates, images);
        el.className = 'mb-page';
        el.setAttribute('aria-label', row.name ?? 'Pagina');
        el.style.width = device + 'px';
        const existing = new Map(Array.from(el.children, (node) => [node.dataset.block, node]));
        const nodes = [];
        for (const block of row.blocks.filter(visible)) {
            let node = existing.get(block.id);
            if (!node) {
                node = document.createElement('div');
                node.className = 'mb-site';
                node.dataset.block = block.id;
                node.dataset.type = block.type;
                node.setAttribute('role', 'group');
                node.setAttribute('aria-label', block.name ?? names[block.type] ?? block.type);
                node.tabIndex = 0;
                node.append(template.cloneNode(true));
                renderer.mount(node, block);

            }
            node.toggleAttribute('data-selected', el === live && block.id === blockId && selected === 'block');
            node.tabIndex = browsing ? -1 : 0;
            paint(node, design(block), device, templates, images);
            nodes.push(node);
        }
        if (!nodes.length) {
            const empty = document.createElement('p');
            empty.textContent = 'Geen zichtbare blokken. Vraag de chat om een blok toe te voegen of zichtbaar te maken.';
            nodes.push(empty);
        }
        if (nodes.length !== el.children.length || nodes.some((node, i) => el.children[i] !== node))
            el.replaceChildren(...nodes);
    }

    function size() {
        const scale = Math.min(1, scroll.clientWidth / device) * zoom;
        if (!scale) return;
        frame.style.width = Math.floor(device * scale) + 'px';
        frame.style.height =
            Math.ceil(Math.max(live.offsetHeight, compare ? original.offsetHeight : 0) * scale) + 'px';
        for (const el of [live, original]) el.style.transform = 'scale(' + scale + ')';
        act('fit').textContent = Math.round(scale * 100) + '%';
        act('less').disabled = zoom <= 0.76;
        act('more').disabled = zoom >= 2;
        frame.style.setProperty('--split', split + '%');
    }
    function render() {
        if (page().blocks && (!scope(page()) || !visible(scope(page())))) {
            blockId = page().blocks.find((block) => block.id === renderer.preferred && visible(block))?.id ??
                page().blocks.find(visible)?.id;
            selected = '';
        }
        const s = current();
        pendingText = '';
        paintPage(live, page());
        if (compare) paintPage(original, pageAt(history[0], pageId));
        act('undo').disabled = idx === 0;
        act('redo').disabled = idx === history.length - 1;
        act('compare').disabled = idx === 0 || !!pageId && !history[0].project.pages.some((p) => p.id === pageId);
        act('compare').setAttribute('aria-pressed', compare);
        $('#mb-split').hidden = $('#mb-before').hidden = !compare;
        $('#mb-new').textContent = 'Versie ' + s.n;
        for (let b of all('[data-device]')) b.setAttribute('aria-pressed', +b.dataset.device === device);
        if (
            selected && selected !== 'block' &&
            (s.elements ? !s.elements[selected] : selected === 'art' ? renderer.layout(s).removeArt : !renderer.layout(s).order.includes(selected))
        )
            selected = '';
        for (let b of all('#mb-current [data-part]')) {
            const id = b.closest('[data-block]')?.dataset.block;
            if (b.tagName !== 'BUTTON') continue;
            if (browsing) {
                const state = scope(history[idx], id);
                const href = renderer.layout(state).items[b.dataset.part]?.href;
                const target = href ? history[idx].project.pages.find((p) => '/' + p.id === href)?.id : state.links?.[b.dataset.part];
                b.removeAttribute('aria-pressed');
                b.removeAttribute('aria-label');
                b.tabIndex = target ? 0 : -1;
                if (target) b.dataset.destination = target;
                else delete b.dataset.destination;
                continue;
            }
            delete b.dataset.destination;
            b.removeAttribute('tabindex');
            b.setAttribute('aria-pressed', id === blockId && b.dataset.part === selected);
            b.setAttribute(
                'aria-label',
                labelOf(b.dataset.part,scope(page(),id)) +
                    ' selecteren' +
                    (isImage(scope(page(),id),b.dataset.part)
                        ? ' · ' + renderer.alt(scope(page(), id),b.dataset.part)
                        : b.textContent.trim()
                          ? ' · ' + b.textContent.trim()
                          : ''),
            );
        }
        $('#mb-selected').textContent = compare
            ? 'Terug naar bewerken'
            : selected
              ? [s.name ?? names[s.type] ?? s.type, s.shared && ('Gedeeld op ' + history[idx].project.pages.filter((p) => p.blocks.includes(s.id)).length + ' pagina’s'), selected !== 'block' && labelOf(selected)].filter(Boolean).join(' · ')
              : 'Klik op een element';
        act('selection').dataset.tip = selected ? $('#mb-selected').textContent + ' · Selectie wissen' : 'Selectie wissen';
        act('settings').disabled = !!expired || !saveText || !selected || selected === 'block' || !can(s,selected,'settings') || compare;
        inspector.updateActions(selected, renderer.layout(s), !act('settings').disabled,s);
        act('selection').setAttribute('aria-pressed', !!selected || compare);
        act('selection').disabled = !selected && !compare;
        act('replace').hidden = !saveImage || !isImage(s,selected) || !can(s,selected,'replace') || compare;
        act('edit').hidden = !act('replace').hidden;
        act('edit').disabled = !!expired || !saveText || !limit(selected) || compare;
        act('view').dataset.tip = compare ? 'Vergelijking stoppen of zoomen' : 'Zoomen en vergelijken';
        act('compare').dataset.tip = compare ? 'Vergelijking stoppen' : 'Vergelijken met versie 1';
        act('approve').textContent = approved === s.n ? 'Goedgekeurd' : 'Goedkeuren';
        act('approve').disabled = !!expired || !!pendingText || approved === s.n || compare;
        if (history[idx].project) projectControls.render({
            names, project: history[idx].project, initial: history[0].project, id: pageId, expired,
            latest: history.at(-1).n, version: page().n, viewing: browsing,
        });
        viewer.refresh(s.n + ':' + pageId + ':' + blockId);
        size();
    }
    root.dataset.instance = instance;
    bindPreviewToolbar(root);
    const guidance = saveText
        ? 'Klik om te selecteren of dubbelklik om tekst te bewerken.'
        : 'Selecteer een onderdeel en beschrijf je wijziging in de chat.';
    function change(message, notify = true) {
        render();
        if (expired) {
            hint.textContent = expired;
            return;
        }
        const tipText =
            isImage(current(),selected) && can(current(),selected,'replace') && saveImage
                ? 'Kies, sleep of plak een JPG, PNG of WebP (max. 10 MB). Of vraag de chat om een illustratie.'
                : selected
                  ? 'Beschrijf de wijziging in de chat.'
                  : '';
        hint.textContent = message || tipText;
        if (pendingText) {
            const reminder =
                'Concept ‘' + pendingText + '’ niet opgeslagen. Dubbelklik om opnieuw te proberen.';
            if (!message || message === guidance) hint.textContent = reminder;
            else if (!message.includes('concept')) hint.textContent = message + ' ' + reminder;
        } else if (!message || message === guidance) {
            const tip = document.createElement('span');
            tip.className = 'mb-guide';
            tip.textContent = hint.textContent;
            if (tip.textContent) hint.replaceChildren(tip);
        }
        if (notify)
            onSelection({
                selected: selected || null,
                element: current().elements?.[selected] ? { id:selected, ...current().elements[selected] } : undefined,
                site: site && { id:site.id, name:site.name, language:site.language, templates:site.templates },
                blockId: selected ? blockId : null,
                pageId,
                pages: history[idx].project?.pages.map(({id, name, parent_id}) => ({id, name, parent_id})),
                blocks: page().blocks?.map(({ id, type, visible_on, shared }) => ({ id, type, visible_on, shared })),
                device,
                version: current().n,
                latest: history.at(-1).n,
                text: page().blocks && !blockId ? {} : textOf(current()),
            }).catch(() => {
                if (expired || editor.active || pendingText) return;
                hint.textContent =
                    'Noem het element ook in je chatbericht. De chat heeft de selectie niet bevestigd.';
            });
    }
    function go(i) {
        if (!history[i]) return;
        const target = history[Math.max(idx, i)].patch?.page_id;
        idx = i;
        if (history[i].project) {
            const doc = history[i].project;
            switchPage(doc.pages.some((p) => p.id === target) ? target : doc.home);
        }
        compare = false;
        selected = '';
        change();
    }
    function selectBlock(id) {
        selected = selected === 'block' && blockId === id ? '' : 'block';
        blockId = id;
        change();
    }
    live.addEventListener('keydown', (event) => {
        if (!browsing && !compare && event.target.matches('[data-block]') && ['Enter', ' '].includes(event.key)) {
            event.preventDefault();
            selectBlock(event.target.dataset.block);
        }
    });
    root.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button');
        if (editor.active || inspector.active || btn?.closest('#mb-inspector')) return;
        if (ev.target.closest('#mb-project')) return;
        if (browsing && ev.target.closest('#mb-current')) {
            ev.preventDefault();
            const link = ev.target.closest('[data-link],a');
            const href = link?.dataset.link ?? link?.getAttribute('href');
            const destination = href ? history[idx].project.pages.find((p) => '/' + p.id === href)?.id : btn?.dataset.destination;
            if (destination) navigate(destination);
            else if (href) hint.textContent = 'Deze link valt buiten de demo.';
            return;
        }
        const owner = ev.target.closest('#mb-current [data-block]');
        if (!btn && owner && !compare) return selectBlock(owner.dataset.block);
        if (!btn && !compare && selected && ev.target.closest('#mb-stage')) {
            selected = '';
            change();
            return;
        }
        if (!btn || btn.disabled || btn.closest('#mb-code, .mb-code-switch')) return;
        const { a, part } = btn.dataset;
        if (owner && owner.dataset.block !== blockId && !compare) {
            selected = '';
            blockId = owner.dataset.block;
        }
        if (a === 'replace' || a === 'view') return;
        if (!expired && ev.detail === 2 && saveImage && isImage(current(),part) && can(current(),part,'replace') && !compare) {
            selected = 'art';
            change();
            return chooseImage();
        }
        if (btn.matches('.mb-tools [data-command]')) {
            editingVersion = history.at(-1).n;
            return inspector.run(btn, selected, current(), device, editingVersion);
        }
        if (a === 'settings') {
            editingVersion = history.at(-1).n;
            return inspector.open(selected, current(), device, editingVersion, labelOf(selected));
        }
        if (a === 'edit') return edit(selected);
        if (ev.detail === 2 && saveText && limit(part) && !compare) return edit(part);
        if (btn.dataset.device) {
            device = +btn.dataset.device;
            zoom = 1;
            scroll.scrollTop = 0;
            change();
            return;
        }
        if (part && !compare) {
            selected = selected === part ? '' : part;
            change();
            return;
        }
        if (!a) return;
        if (a === 'selection') {
            selected = '';
            compare = false;
        }
        if (a === 'approve') {
            if (pageId) return projectControls.approve();
            approved = current().n;
            change(
                'Versie ' + approved + ' is goedgekeurd in de demo. Er is niets opgeslagen of gepubliceerd.',
                false,
            );
            return;
        }
        if (a === 'undo') {
            go(idx - 1);
            return;
        }
        if (a === 'redo') {
            go(idx + 1);
            return;
        }
        if (a === 'compare') {
            compare = !compare;
            selected = '';
            split = 50;
            $('#mb-range').value = split;
        }
        if (a === 'fit') zoom = 1;
        if (a === 'less') zoom = Math.max(0.75, zoom - 0.25);
        if (a === 'more') zoom = Math.min(2, zoom + 0.25);
        change('', a === 'selection' || a === 'compare');
    });
    $('#mb-range').addEventListener('input', (e) => {
        split = +e.target.value;
        size();
    });
    const resize = new ResizeObserver(size);
    resize.observe(scroll);
    resize.observe(live);
    resize.observe(original);
    function show(version, settings, viewport, image, blocks, data = {}) {
        if (!Number.isSafeInteger(version) || version < 1 || (!root.hidden && version <= history.at(-1).n))
            return false;
        if (root.hidden) device = root.parentElement.clientWidth < 510 ? 390 : 1280;
        if ([390, 768, 1280].includes(viewport)) device = viewport;
        if (image) images.set(version, image);
        const patch = data.patch;
        const project = patch ? applyPreviewPatch(history[patch.base - 1].project, patch) : data.project;
        if (project) {
            if (version === 1) pageId = project.home;
            approved = 0;
            if (Object.values(project.blocks).some((b) => (b.settings.image && !images.has(b.settings.image)) ||
                Object.values(b.settings.media ?? {}).some((m) => m.image && !images.has(m.image)))) return false;
        }
        const row = project ? { n: version, project, patch, cache: new Map() } : blocks
            ? { n: version, blocks: blocks.map((block) => stateOf(version, block.settings, block)) }
            : stateOf(version, settings);
        if (!project && (row.blocks ?? [row]).some((s) => s.settings.image && !images.has(s.settings.image))) return false;
        if (version === 1) history = [row];
        else {
            history.push(row);
            const changed = project ? Object.keys(patch.blocks).map((id) => scope(row, id)) : row.blocks ?? [row];
            for (const state of changed) {
                const key = blockKey(state.id);
                for (const part of renderer.layout(state).order) {
                    const draft = editor.recall(part, key);
                    if (draft && draft.latest < version && confirmed(state, part, draft.text, draft.marks))
                        editor.forget(part, key);
                }
            }
            if (editor.active || inspector.active) return true;
        }
        if (project && data.replaying) return true;
        idx = history.length - 1;
        if (project) {
            switchPage(patch?.page_id ?? project.home);
            if (Number.isInteger(data.cursor)) cursor = data.cursor;
        }
        compare = false;
        root.hidden = false;
        change(
            version === 1
                ? guidance
                : image
                  ? 'Afbeelding vervangen in versie ' + version + '.'
                  : 'Versie ' + version + ' ontvangen via de chat.',
        );
        return true;
    }
    show.context = (data) => {
        if (!history[idx].project || editor.active || inspector.active || data.version !== history.at(-1).n ||
            data.cursor < cursor || expired) return;
        const next = data.approved_version ?? 0;
        if (data.cursor === cursor && next === approved) return;
        approved = next;
        if (data.cursor > cursor && idx === history.length - 1) switchPage(data.page_id);
        cursor = data.cursor;
        change(approved === page().n ? 'Project goedgekeurd in de demo. Er is niets gepubliceerd.' : '');
    };
    // Wait until the host has replayed all revisions before offering a pending edit.
    show.restoreDraft = () => {
        if (editor.active || inspector.active || !draftKey) return;
        let pending;
        try {
            // A navigation from another client may have moved the cursor during reload.
            // Show the draft on its original page without writing a navigation or a revision.
            const project = history[idx].project;
            if (project) {
                for (const id of Object.keys(project.blocks)) {
                    const row = JSON.parse(sessionStorage.getItem(blockKey(id)));
                    if (!row?.pageId || !project.pages.some((p) => p.id === row.pageId && p.blocks.includes(id))) continue;
                    if ([390,768,1280].includes(row.width)) device = row.width;
                    switchPage(row.pageId);
                    render();
                    break;
                }
            }
            for (const block of page().blocks ?? [page()]) {
                const key = blockKey(block.id);
                pending = JSON.parse(sessionStorage.getItem(key));
                if (pending?.pageId && pending.pageId !== pageId) pending = null;
                if (pending && visible(block)) {
                    blockId = block.id;
                    break;
                }
                pending = null;
            }
        } catch {
            return;
        }
        if (pending?.inspector) {
            const base = scope(history[pending.version - 1]);
            if (
                !base ||
                ![390, 768, 1280].includes(pending.width) ||
                !pending.fields ||
                typeof pending.part !== 'string'
            )
                return;
            if (pending.latest !== history.at(-1).n) {
                hint.textContent = 'Er is een nieuwere versie. Je lokale instellingen zijn niet toegepast.';
                return;
            }
            if (
                base.elements ? !can(base,pending.part,'settings') : pending.part === 'art'
                    ? renderer.layout(base).removeArt
                    : !renderer.layout(base).order.includes(pending.part)
            )
                return;
            idx = pending.version - 1;
            device = pending.width;
            selected = pending.part;
            editingVersion = pending.latest;
            change();
            inspector.open(selected, base, device, editingVersion, labelOf(selected), pending.fields);
            hint.textContent = 'Niet-opgeslagen instellingen hersteld.';
            return;
        }
        if (
            !pending ||
            !Object.hasOwn(textOf(scope(history[pending.version - 1]) ?? initial), pending.part) ||
            typeof pending.text !== 'string' ||
            !Array.isArray(pending.marks) ||
            !scope(history[pending.version - 1]) ||
            !Number.isInteger(pending.latest)
        )
            return;
        if (pending.latest !== history.at(-1).n) {
            const latest = scope(history.at(-1));
            if (confirmed(latest, pending.part, pending.text, pending.marks)) {
                try {
                    sessionStorage.removeItem(activeKey());
                } catch {}
                return;
            }
            if (compatible(pending.part, pending.version, pending.latest, latest))
                return edit(pending.part, pending);
            hint.textContent = 'Er is een nieuwere versie. Je lokale tekst is niet toegepast.';
            return;
        }
        // Restoring an edit must not follow the page targeted by the previous patch.
        idx = pending.version - 1;
        change();
        edit(pending.part, pending);
    };
    // A cached card can outlive its server session. Keep the design and code available.
    show.expire = (message) => {
        expired = message;
        root.setAttribute('data-expired', '');
        hint.textContent = message;
        for (const button of all('.mb-tools button, [data-a=approve]')) button.disabled = true;
        if (inspector.editing) inspector.expire();
        if (editor.active) editor.expire();
    };
    return show;
}
