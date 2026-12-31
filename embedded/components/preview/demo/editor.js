// Temporarily replace the selected button so the textbox is never nested inside a button.
function bindPreviewEditor(root, onFinish) {
    const $ = (s) => root.querySelector(s);
    const feedback = $('#mb-feedback');
    let draft,
        busy = false;

    function validate() {
        const { field, limit } = draft;
        const text = field.textContent.trim();
        const length = Array.from(text).length;
        const error = !length ? 'Vul een tekst in.' : length > limit ? 'Kort de tekst in.' : '';
        field.setAttribute('aria-invalid', String(!!error));
        feedback.textContent = error ? error + ' (' + length + ' / ' + limit + ')' : '';
        return text;
    }

    function finish(saved) {
        const { button, box } = draft;
        const restoreFocus = box.contains(document.activeElement);
        if (draft.key) {
            try {
                sessionStorage.removeItem(draft.key);
            } catch {}
        }
        draft.format.close();
        box.replaceWith(button);
        root.removeAttribute('data-editing');
        draft = null;
        onFinish(saved);
        if (restoreFocus) button.focus({ preventScroll: true });
        return true;
    }

    async function submit() {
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
            draft.field.focus();
            return false;
        }
        const marks = draft.format.marks();
        const changed = JSON.stringify(marks) !== JSON.stringify(draft.initial);
        if (value === draft.original && !changed) return finish(false);
        busy = true;
        draft.field.contentEditable = 'false';
        $('.mb-format').inert = true;
        draft.field.setAttribute('aria-busy', 'true');
        try {
            await draft.commit(value, draft.format.formatted || draft.custom ? marks : undefined);
        } catch (error) {
            draft.field.contentEditable = 'plaintext-only';
            feedback.textContent = error.message || 'Opslaan mislukt. Probeer het opnieuw.';
            draft.field.focus();
            return;
        } finally {
            $('.mb-format').inert = false;
            draft.field.removeAttribute('aria-busy');
            busy = false;
        }
        return finish(true);
    }

    root.addEventListener('keydown', (event) => {
        if (!draft || busy || event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            finish(false);
        }
    });
    return {
        submit,
        get active() {
            return !!draft;
        },
        start(button, label, original, limit, commit, stored, key, revision, recovery) {
            if (draft) return;
            const box = document.createElement('div');
            box.className = button.className + ' mb-editing';
            box.dataset.part = button.dataset.part;
            box.style.cssText = button.style.cssText;
            box.append(...Array.from(button.childNodes, (node) => node.cloneNode(true)));
            const field = box.matches('.mb-cta, .mb-kicker') ? box.querySelector('span') : box;
            const suffix = button.querySelector(':scope > em:not([hidden])');
            const length = Array.from(original).length;
            const initial =
                stored ??
                (suffix ? [[length - Array.from(suffix.textContent).length, length, 'em', true]] : []);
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
                                JSON.stringify({ ...revision, text, marks: format.marks() }),
                            );
                        } catch {
                            feedback.textContent =
                                'Lokaal herstel niet beschikbaar. Klik buiten de tekst voordat je vernieuwt.';
                        }
                    }
                },
            );
            button.replaceWith(box);
            draft = {
                button,
                box,
                field,
                original,
                limit,
                commit,
                format,
                initial: recovery ? initial : format.marks(),
                key,
                custom: !!stored || !!recovery,
            };
            root.setAttribute('data-editing', '');
            validate();
            field.focus();
            window.getSelection().selectAllChildren(field);
        },
    };
}

// Treat the field, its formatting tools and their popovers as a single focus region.
function bindPreviewAutosave(root, editor, inspector) {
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
    async function leave(next) {
        const controller = active();
        if (!controller) return;
        if (next) destination = next;
        if (pending) return;
        // A blur, click and frame focus change may all describe the same edit.
        pending = controller.submit();
        try {
            if (await pending) destination?.();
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
        queueMicrotask(() => {
            if (active() && !inside(document.activeElement) && !pressing) leave();
        });
    });
    // A click on a panel label can leave focus on the document itself.
    root.addEventListener('focusin', (event) => {
        if (active() && !pressing && !inside(event.target)) leave();
    });
    window.addEventListener('blur', () => {
        pressing = false;
        if (active() && !root.querySelector('[data-m3-color-picker][open]')) leave();
    });
    root.addEventListener(
        'click',
        (event) => {
            clearTimeout(releaseTimer);
            if (!active() || inside(event.target)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            const button = event.target.closest('button');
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
        leave();
    });
    root.querySelector('#mb-inspector').addEventListener('submit', (event) => {
        event.preventDefault();
        leave();
    });
}
