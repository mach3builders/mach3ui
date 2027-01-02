// Temporarily replace the selected button so the textbox is never nested inside a button.
function bindPreviewEditor(root, onFinish) {
    const $ = (s) => root.querySelector(s);
    const feedback = $('#mb-feedback');
    let draft,
        busy = false;

    // A failed autosave must not trap focus or overwrite another element's draft.
    const unsaved = new Map();
    function recall(part, key) {
        if (unsaved.has(key + ':' + part)) return unsaved.get(key + ':' + part);
        if (!key) return;
        unsaved.set(key + ':' + part, null);
        try {
            const row = JSON.parse(sessionStorage.getItem(key + ':' + part));
            if (row?.part === part && typeof row.text === 'string' && Array.isArray(row.marks)) {
                unsaved.set(key + ':' + part, row);
                return row;
            }
        } catch {}
    }

    function forget(part, key) {
        unsaved.set(key + ':' + part, null);
        if (key) {
            try {
                sessionStorage.removeItem(key + ':' + part);
            } catch {}
        }
    }

    function validate() {
        const { field, limit } = draft;
        const text = field.textContent.trim();
        const length = Array.from(text).length;
        const error = !length ? 'Vul een tekst in.' : length > limit ? 'Kort de tekst in.' : '';
        field.setAttribute('aria-invalid', String(!!error));
        feedback.textContent = error ? error + ' (' + length + ' / ' + limit + ')' : '';
        return text;
    }

    function finish(saved, failure) {
        const { button, box, field, key, revision, next, label, format } = draft;
        const { part } = revision;
        const restoreFocus = next === undefined && box.contains(document.activeElement);
        if (failure) {
            unsaved.set(key + ':' + part, { ...revision, text: field.textContent.trim(), marks: format.marks() });
        } else forget(part, key);
        if (key) {
            try {
                if (failure) sessionStorage.setItem(key + ':' + part, JSON.stringify(unsaved.get(key + ':' + part)));
                sessionStorage.removeItem(key);
            } catch {}
        }
        format.close();
        box.replaceWith(button);
        root.removeAttribute('data-editing');
        $('.mb-action').inert = false;
        draft = null;
        onFinish(
            saved,
            next,
            failure && failure + ' Open ‘' + label + '’ opnieuw om je concept te bewerken.',
        );
        if (restoreFocus) button.focus({ preventScroll: true });
        return !failure;
    }

    async function submit(explicit = false) {
        if (!draft || busy) return;
        const links = $('.mb-link-bar');
        if (!links.hidden) {
            links.requestSubmit();
            if (!links.hidden) {
                links.querySelector('input').focus();
                return false;
            }
        }
        const value = validate();
        if (draft.field.getAttribute('aria-invalid') === 'true') {
            if (!explicit) return finish(false, feedback.textContent);
            draft.field.focus();
            return false;
        }
        const marks = draft.format.marks();
        const changed = JSON.stringify(marks) !== JSON.stringify(draft.initial);
        if (value === draft.original && !changed) return finish(false);
        if (draft.conflict && !explicit) return finish(false, 'De preview is gewijzigd.');
        busy = true;
        draft.field.contentEditable = 'false';
        $('.mb-format').inert = true;
        draft.field.setAttribute('aria-busy', 'true');
        let failure;
        try {
            await draft.commit(value, draft.format.formatted || draft.custom ? marks : undefined);
        } catch (error) {
            failure = error?.message || 'Opslaan niet bevestigd.';
        } finally {
            $('.mb-format').inert = root.hasAttribute('data-expired');
            draft.field.removeAttribute('aria-busy');
            busy = false;
        }
        if (failure && root.hasAttribute('data-expired')) return false;
        if (failure && explicit && draft.next === undefined && document.hasFocus()) {
            draft.field.contentEditable = 'plaintext-only';
            feedback.textContent = failure;
            draft.field.focus();
            return false;
        }
        return finish(!failure, failure);
    }

    document.addEventListener('keydown', (event) => {
        if (!draft || busy || event.isComposing) return;
        if (!root.contains(event.target) && !root.hasAttribute('data-expired')) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            finish(false);
        }
    });
    return {
        submit,
        recall,
        forget,
        expire() {
            draft.field.tabIndex = 0;
            draft.field.contentEditable = 'false';
            draft.field.setAttribute('aria-readonly', 'true');
            $('.mb-format').inert = true;
            feedback.textContent = 'Demo verlopen. Kopieer je tekst en druk op Esc om te sluiten.';
        },
        selectAfterEdit(target) {
            draft.next = { part: target?.dataset.part ?? '', blockId: target?.closest('[data-block]')?.dataset.block };
            // Keep the user's last click visible even while the host is responding.
            for (const button of root.querySelectorAll('#mb-current button[data-part]'))
                button.setAttribute('aria-pressed', button === target);
        },
        get active() {
            return !!draft;
        },
        start(button, label, original, limit, commit, stored, key, revision, recovery, options) {
            if (draft) return;
            const conflict =
                recovery && (recovery.latest !== revision.latest || recovery.version !== revision.version);
            const box = document.createElement('div');
            box.className = button.className + ' mb-editing';
            box.dataset.part = button.dataset.part;
            box.style.cssText = button.style.cssText;
            box.append(...Array.from(button.childNodes, (node) => node.cloneNode(true)));
            const field = box.matches('.mb-cta, .mb-kicker') ? box.querySelector('span') : box;
            const initial = stored ?? options.defaultMarks(revision.part, original);
            field.contentEditable = 'plaintext-only';
            field.setAttribute('role', 'textbox');
            field.setAttribute('aria-label', label);
            field.setAttribute('aria-describedby', 'mb-feedback');
            const format = bindPreviewFormat(
                root,
                field,
                recovery?.text ?? original,
                recovery?.marks ?? initial,
                () => {
                    const text = validate();
                    if (key) {
                        try {
                            sessionStorage.setItem(
                                key,
                                JSON.stringify({ ...draft.revision, text, marks: format.marks() }),
                            );
                        } catch {
                            feedback.textContent =
                                'Lokaal herstel niet beschikbaar. Klik buiten de tekst voordat je vernieuwt.';
                        }
                    }
                },
                options,
            );
            button.replaceWith(box);
            draft = {
                button,
                box,
                field,
                original,
                revision: conflict
                    ? { part: revision.part, version: recovery.version, latest: recovery.latest }
                    : revision,
                conflict,
                label,
                limit,
                commit,
                format,
                initial: recovery ? initial : format.marks(),
                key,
                custom: !!stored || !!recovery,
            };
            root.setAttribute('data-editing', '');
            $('.mb-action').inert = true;
            validate();
            if (recovery)
                feedback.textContent = conflict
                    ? 'De preview is gewijzigd. Controleer je concept. Druk op ' +
                      (options.kind === 'copy' ? 'Ctrl+Enter' : 'Enter') +
                      ' om te vervangen of Esc om te verwerpen.'
                    : 'Niet-opgeslagen tekst hersteld. Controleer je wijziging.';
            field.focus();
            window.getSelection().selectAllChildren(field);
        },
    };
}

// Treat the field, its formatting tools and their popovers as a single focus region.
function bindPreviewAutosave(root, editor, inspector, chooseImage, clearSelection) {
    let pressing = false,
        pending,
        destination,
        releaseTimer;
    const active = () => (editor.active ? editor : inspector.editing ? inspector : null);
    const inside = (target) =>
        root.contains(target) &&
        target.closest(
            editor.active ? '.mb-editing, .mb-format, .mb-link-bar, [data-m3-color-picker]' : '#mb-inspector',
        );
    async function leave(next, explicit = false) {
        const controller = active();
        if (!controller || root.hasAttribute('data-expired')) return false;
        if (next) destination = next;
        if (pending) return pending;
        // A blur, click and frame focus change may all describe the same edit.
        pending = controller.submit(explicit);
        try {
            const saved = await pending;
            if (saved) destination?.();
            return saved;
        } finally {
            destination = pending = null;
        }
    }

    // Wait for the click before collapsing the inspector. Otherwise the canvas
    // moves between pointerdown and pointerup and the intended click is lost.
    document.addEventListener(
        'pointerdown',
        (event) => {
            if (!active()) return;
            clearTimeout(releaseTimer);
            pressing = root.contains(event.target);
            if (!pressing) leave();
        },
        true,
    );
    function release() {
        if (!pressing) return;
        pressing = false;
        releaseTimer = setTimeout(() => {
            if (active() && !inside(document.activeElement) && !pressing) leave();
        }, 0);
    }
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
    root.addEventListener('focusout', (event) => {
        if (!active() || pressing || !inside(event.target)) return;
        // Let focusin capture Tab's destination before a fast save can finish.
        if (root.contains(event.relatedTarget)) return;
        queueMicrotask(() => {
            if (active() && !inside(document.activeElement) && !pressing) leave();
        });
    });
    // A click on a panel label can leave focus on the document itself.
    root.addEventListener('focusin', (event) => {
        if (!active() || pressing || inside(event.target)) return;
        const part = event.target.closest('#mb-current button[data-part]');
        if (editor.active && part) editor.selectAfterEdit(part);
        leave();
    });
    window.addEventListener('blur', () => {
        pressing = false;
        if (active() && !root.querySelector('[data-m3-color-picker][open]')) leave();
    });
    root.addEventListener(
        'click',
        (event) => {
            clearTimeout(releaseTimer);
            if (!active() || inside(event.target) || event.target.id === 'mb-image-file') return;
            if (root.hasAttribute('data-expired')) {
                if (event.target.closest('[data-a=settings]')) inspector.dismiss();
                return;
            }
            event.preventDefault();
            event.stopImmediatePropagation();
            const button = event.target.closest('button');
            if (editor.active && event.target.closest('#mb-stage')) {
                // Capture the logical destination before rendering replaces any text nodes.
                editor.selectAfterEdit(button);
                destination = null;
                if (!button || event.detail !== 2) return leave();
            }
            if (inspector.editing && button?.dataset.a === 'replace') {
                // Open synchronously while the click still has browser activation.
                // The selected file must wait for the settings revision.
                destination = null;
                return chooseImage(leave());
            }
            if (inspector.editing && !button && event.target.closest('#mb-stage'))
                return leave(clearSelection);
            const collapse = inspector.active && button?.dataset.a === 'settings';
            leave(() => {
                if (!button || collapse || !root.contains(button) || button.disabled || button.hidden) return;
                button.focus({ preventScroll: true });
                button.dispatchEvent(
                    new MouseEvent('click', { bubbles: true, cancelable: true, detail: event.detail }),
                );
            });
        },
        true,
    );
    root.addEventListener('keydown', (event) => {
        if (!active() || event.isComposing || event.key !== 'Enter') return;
        if (
            !event.target.matches(
                '.mb-editing[role=textbox], .mb-editing [role=textbox], #mb-inspector input',
            )
        )
            return;
        event.preventDefault();
        leave(null, true);
    });
    root.querySelector('#mb-inspector').addEventListener('submit', (event) => {
        event.preventDefault();
        leave();
    });
}
