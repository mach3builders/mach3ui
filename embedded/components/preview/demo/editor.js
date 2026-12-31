// Temporarily replace the selected button so the textbox is never nested inside a button.
function bindPreviewEditor(root, onFinish) {
    const $ = (s) => root.querySelector(s);
    const cancel = $('[data-a="cancel-edit"]');
    const save = $('[data-a="save-edit"]');
    const counter = $('#mb-count');
    const feedback = $('#mb-feedback');
    let draft,
        busy = false;

    function validate() {
        const { field, limit } = draft;
        const text = field.textContent.replace(/[\r\n]+/g, ' ').trim();
        const length = Array.from(text).length;
        const error = !length ? 'Vul een tekst in.' : length > limit ? 'Kort de tekst in.' : '';
        field.setAttribute('aria-invalid', String(!!error));
        counter.textContent = length + ' / ' + limit;
        feedback.textContent = error || 'Enter om op te slaan · Esc om te annuleren';
        save.disabled = !!error || busy;
        return text;
    }

    function finish(saved) {
        const { button, box, locked } = draft;
        if (draft.key) {
            try {
                sessionStorage.removeItem(draft.key);
            } catch {}
        }
        draft.format.close();
        box.replaceWith(button);
        for (const el of locked) el.inert = false;
        root.removeAttribute('data-editing');
        draft = null;
        onFinish(saved);
        button.focus({ preventScroll: true });
    }

    async function submit() {
        if (!draft || busy) return;
        const value = validate();
        if (save.disabled) return;
        const marks = draft.format.marks();
        const changed = JSON.stringify(marks) !== JSON.stringify(draft.initial);
        if (value === draft.original && !changed) return finish(false);
        busy = cancel.disabled = save.disabled = true;
        draft.field.contentEditable = 'false';
        $('.mb-format').inert = true;
        feedback.textContent = 'Tekst opslaan…';
        try {
            await draft.commit(value, draft.format.formatted || draft.custom ? marks : undefined);
        } catch (error) {
            draft.field.contentEditable = 'plaintext-only';
            feedback.textContent = error.message || 'Opslaan mislukt. Probeer het opnieuw.';
            draft.field.focus();
            return;
        } finally {
            $('.mb-format').inert = false;
            busy = cancel.disabled = save.disabled = false;
        }
        finish(true);
    }

    cancel.addEventListener('click', () => finish(false));
    save.addEventListener('click', submit);
    root.addEventListener('keydown', (event) => {
        if (!draft || busy || event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            finish(false);
        } else if (event.key === 'Enter' && event.target === draft.field) {
            event.preventDefault();
            submit();
        }
    });
    return {
        get active() {
            return !!draft;
        },
        start(button, label, original, limit, commit, stored, key, revision, recovery) {
            if (draft) return;
            const box = document.createElement('div');
            box.className = button.className + ' mb-editing';
            box.dataset.part = button.dataset.part;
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
            field.setAttribute('aria-describedby', 'mb-count mb-feedback');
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
                                'Lokaal herstel niet beschikbaar. Sla op voordat je vernieuwt.';
                        }
                    }
                },
            );
            const locked = root.querySelectorAll('.mb-head, .mb-toolbar, #mb-current button[data-part]');
            button.replaceWith(box);
            for (const el of locked) el.inert = true;
            draft = {
                button,
                box,
                field,
                original,
                limit,
                locked,
                commit,
                format,
                initial,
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
