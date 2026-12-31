// Tokenise the two generated formats as text. Never parse editable content as markup.
function highlightSource(code, language, source) {
    const html = /(<\/?[\w-]+|\/?>)|([\w-]+)(?==)|("[^"]*")|(&\w+;)/g;
    const less =
        /([.&][\w-]+|::?[\w-]+(?=\s*\{))|([\w-]+)(?=:)|("[^"]*"|#[\da-fA-F]+)|(@[\w-]+)|(-?\d*\.?\d+(?:px|em|%)?)/g;
    const names = ['selector', 'property', 'string', 'symbol', 'number'];
    const fragment = document.createDocumentFragment();
    for (const [index, line] of source.split('\n').entries()) {
        if (index) fragment.append('\n');
        const row = document.createElement('span');
        row.className = 'mb-code-line';
        let offset = 0;
        for (const match of line.matchAll(language === 'html' ? html : less)) {
            row.append(line.slice(offset, match.index));
            const token = document.createElement('span');
            token.className = 'mb-token-' + names[match.slice(1).findIndex((value) => value !== undefined)];
            token.textContent = match[0];
            if (match[0].startsWith('"data:image/')) token.classList.add('mb-image-data');
            row.append(token);
            offset = match.index + match[0].length;
        }
        row.append(line.slice(offset));
        fragment.append(row);
    }
    code.replaceChildren(fragment);
}

function bindPreviewCode(root, getSource) {
    const select = (selector) => root.querySelector(selector);
    const viewer = select('#mb-code');
    const toggle = select('.mb-code-switch');
    const tabs = Array.from(viewer.querySelectorAll('[role=tab]'));
    const panel = select('#mb-source');
    const code = panel.querySelector('code');
    const manual = panel.querySelector('textarea');
    const copy = select('.mb-copy-code');
    const status = viewer.querySelector('[role=status]');
    const preview = [select('.mb-toolbar'), select('#mb-stage'), select('.mb-action')];
    let version,
        source,
        reset,
        request = 0;
    let language = 'html';

    function feedback(message, done = false) {
        clearTimeout(reset);
        status.textContent = message;
        copy.children[0].hidden = done;
        copy.children[1].hidden = !done;
        copy.lastElementChild.textContent = done ? 'Gekopieerd' : 'Kopiëren';
    }
    function note() {
        feedback(
            language === 'html'
                ? 'Democode met ingesloten illustratie.'
                : 'Democode. Compileer LESS naar CSS.',
        );
    }
    function display() {
        request++;
        source ??= getSource();
        for (const tab of tabs) {
            const active = tab.id === 'mb-' + language;
            tab.setAttribute('aria-selected', active);
            tab.tabIndex = active ? 0 : -1;
        }
        panel.setAttribute('aria-labelledby', 'mb-' + language);
        copy.title = language.toUpperCase() + ' kopiëren';
        copy.setAttribute('aria-label', copy.title);
        manual.hidden = true;
        manual.value = '';
        code.parentElement.hidden = false;
        highlightSource(code, language, source[language]);
        panel.scrollTop = 0;
        note();
    }
    function switchMode() {
        const open = viewer.hidden;
        viewer.hidden = !open;
        toggle.setAttribute('aria-pressed', open);
        toggle.dataset.tip = open ? 'Terug naar preview' : 'Code tonen';
        for (const element of preview) element.hidden = open;
        if (open) display();
        else {
            request++;
            clearTimeout(reset);
            toggle.focus();
        }
    }
    toggle.addEventListener('click', switchMode);
    select('.mb-back').addEventListener('click', switchMode);
    root.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !viewer.hidden) switchMode();
    });
    for (const tab of tabs) {
        tab.addEventListener('click', () => {
            language = tab.id === 'mb-html' ? 'html' : 'less';
            display();
        });
        tab.addEventListener('keydown', (event) => {
            const other = tabs.find((item) => item !== tab);
            const next = { ArrowRight: other, ArrowLeft: other, Home: tabs[0], End: tabs[1] }[event.key];
            if (!next) return;
            event.preventDefault();
            next.focus();
            next.click();
        });
    }
    copy.addEventListener('click', async () => {
        const id = ++request;
        const text = source[language];
        try {
            await navigator.clipboard.writeText(text);
        } catch {
            if (id !== request) return;
            code.parentElement.hidden = true;
            manual.hidden = false;
            manual.value = text;
            manual.focus();
            manual.select();
            feedback('Code geselecteerd. Kopieer met ⌘C of Ctrl+C.');
            return;
        }
        if (id !== request) return;
        if (!manual.hidden) display();
        feedback(language.toUpperCase() + ' gekopieerd.', true);
        reset = setTimeout(note, 2000);
    });
    return {
        refresh(nextVersion) {
            if (version === nextVersion) return;
            version = nextVersion;
            source = null;
            if (!viewer.hidden) display();
        },
    };
}
