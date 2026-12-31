// Mirror the inline subset of Blocks Form.setTextEditorEvents. Only typed
// ranges cross the bridge. Neither chat nor pasted markup is executable HTML.
var previewStyles = {
    underline: ['text-decoration', /^underline$/],
    color: ['color', /^#[\da-f]{6}$/i],
    background: ['background-color', /^#[\da-f]{6}$/i],
    size: ['font-size', /^(?:[89]|[1-9]\d|1[01]\d|120)px$/],
    family: ['font-family', /^(?:Arial|Georgia|Verdana|Tahoma)$/],
};
var previewTags = ['strong', 'em', 's', 'sub', 'sup'];
function previewMarks(text, marks) {
    const chars = Array.from(text, () => ({}));
    for (const mark of marks) {
        if (!Array.isArray(mark)) continue;
        const [from, to, key, value] = mark;
        if (
            typeof key !== 'string' ||
            (previewTags.includes(key) ? value !== true : typeof value !== 'string')
        )
            continue;
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > chars.length) continue;
        if (
            !previewTags.includes(key) &&
            !(Object.hasOwn(previewStyles, key) && previewStyles[key][1].test(value))
        )
            continue;
        for (let i = from; i < to; i++) chars[i][key] = value;
    }
    return chars;
}
function previewRanges(chars) {
    const ranges = [];
    for (const key of [...previewTags, ...Object.keys(previewStyles)]) {
        for (let i = 0; i < chars.length;) {
            const value = chars[i][key];
            let j = i + 1;
            while (j < chars.length && chars[j][key] === value) j++;
            if (value) ranges.push([i, j, key, value]);
            i = j;
        }
    }
    return ranges;
}
function previewInline(target, text, marks) {
    const chars = previewMarks(text, marks),
        letters = Array.from(text);
    target.replaceChildren();
    for (let i = 0; i < chars.length;) {
        const attrs = chars[i];
        let end = i + 1;
        while (end < chars.length && JSON.stringify(attrs) === JSON.stringify(chars[end])) end++;
        let node = target;
        for (const tag of previewTags) if (attrs[tag]) node = node.appendChild(document.createElement(tag));
        const styles = Object.keys(previewStyles)
            .filter((key) => attrs[key])
            .map((key) => previewStyles[key][0] + ': ' + attrs[key] + ';');
        if (styles.length) {
            node = node.appendChild(document.createElement('span'));
            node.setAttribute('style', styles.join(' '));
        }
        node.append(letters.slice(i, end).join(''));
        i = end;
    }
}
function previewInlineHtml(text, marks) {
    const box = document.createElement('div');
    previewInline(box, text, marks);
    return box.innerHTML;
}
function bindPreviewFormat(root, field, text, marks, notify) {
    const bar = root.querySelector('.mb-format');
    const controller = new AbortController();
    const listen = (el, event, handler) => el.addEventListener(event, handler, { signal: controller.signal });
    let chars = previewMarks(text, marks),
        start = 0,
        end = chars.length;
    let formatted = false;
    const history = [],
        future = [];
    const snapshot = () => ({ text, chars, start, end });
    function read() {
        const selection = window.getSelection();
        if (
            !selection.rangeCount ||
            !field.contains(selection.anchorNode) ||
            !field.contains(selection.focusNode)
        )
            return;
        const range = selection.getRangeAt(0),
            prefix = range.cloneRange();
        prefix.selectNodeContents(field);
        prefix.setEnd(range.startContainer, range.startOffset);
        start = Array.from(prefix.toString()).length;
        end = start + Array.from(range.toString()).length;
        buttons();
    }
    function buttons() {
        const selected = chars.slice(start, end);
        for (const input of bar.querySelectorAll('[data-format]')) {
            const key = input.dataset.format;
            const value = selected[0]?.[key];
            const uniform = value && selected.every((row) => row[key] === value);
            if (input.matches('button') && key !== 'clear')
                input.setAttribute('aria-pressed', String(!!uniform));
            if (input.matches('select')) input.value = uniform ? value : '';
            if (input.matches('input') && uniform) input.value = value;
        }
    }
    function paint() {
        previewInline(field, text, previewRanges(chars));
        field.focus({ preventScroll: true });
        const nodes = document.createTreeWalker(field, NodeFilter.SHOW_TEXT);
        let offset = 0;
        const range = document.createRange();
        range.selectNodeContents(field);
        while (nodes.nextNode()) {
            const node = nodes.currentNode;
            const letters = Array.from(node.data);
            for (const [index, fn] of [
                [start, 'setStart'],
                [end, 'setEnd'],
            ]) {
                if (index >= offset && index <= offset + letters.length)
                    range[fn](node, letters.slice(0, index - offset).join('').length);
            }
            offset += letters.length;
        }
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        buttons();
        notify();
    }
    function checkpoint() {
        history.push(snapshot());
        if (history.length > 80) history.shift();
        future.length = 0;
    }
    function undo(redo) {
        const state = (redo ? future : history).pop();
        if (!state) return;
        (redo ? history : future).push(snapshot());
        ({ text, chars, start, end } = state);
        paint();
    }
    function apply(key, value) {
        if (field.contentEditable === 'false') return;
        if (start === end) {
            root.querySelector('#mb-feedback').textContent = 'Selecteer eerst de tekst die je wilt opmaken.';
            return;
        }
        checkpoint();
        formatted = true;
        const remove = chars.slice(start, end).every((row) => row[key] === value);
        chars = chars.map((row, i) => {
            if (i < start || i >= end) return row;
            if (key === 'clear') return {};
            const updated = { ...row };
            if (key === 'sub' || key === 'sup') {
                delete updated.sub;
                delete updated.sup;
            }
            if (!value || (remove && (previewTags.includes(key) || key === 'underline'))) delete updated[key];
            else updated[key] = value;
            return updated;
        });
        paint();
    }
    listen(document, 'selectionchange', read);
    listen(bar, 'mousedown', (e) => {
        if (e.target.closest('button')) e.preventDefault();
    });
    listen(bar, 'click', (e) => {
        const key = e.target.closest('button')?.dataset.format;
        if (key) apply(key, key === 'underline' ? 'underline' : true);
    });
    listen(bar, 'change', (e) => apply(e.target.dataset.format, e.target.value));
    listen(field, 'keydown', (e) => {
        if (e.isComposing || !(e.ctrlKey || e.metaKey)) return;
        const key = e.key.toLowerCase();
        if (key === 'z' || key === 'y') {
            e.preventDefault();
            undo(key === 'y' || e.shiftKey);
            return;
        }
        const name = { b: 'strong', i: 'em', u: 'underline' }[key];
        if (name) {
            e.preventDefault();
            read();
            apply(name, key === 'u' ? 'underline' : true);
        }
    });
    listen(field, 'beforeinput', (e) => {
        if (e.inputType.startsWith('history')) {
            e.preventDefault();
            undo(e.inputType === 'historyRedo');
        }
    });
    // The browser edits plain text, so external styling and media are stripped.
    // Reconcile just the edit, retaining marks on each side and within words.
    function input() {
        const next = field.textContent;
        if (next === text) return;
        checkpoint();
        const old = Array.from(text),
            fresh = Array.from(next);
        let left = 0,
            right = 0;
        while (left < old.length && old[left] === fresh[left]) left++;
        while (
            right < old.length - left &&
            right < fresh.length - left &&
            old.at(-right - 1) === fresh.at(-right - 1)
        )
            right++;
        const style = chars[Math.max(0, left - (old.length === left + right ? 1 : 0))] ?? {};
        chars = [
            ...chars.slice(0, left),
            ...Array(fresh.length - left - right).fill(style),
            ...chars.slice(old.length - right),
        ];
        text = next;
        read();
        notify();
    }
    listen(field, 'input', input);
    listen(field, 'paste', (e) => {
        if (!e.clipboardData) return;
        e.preventDefault();
        const value = e.clipboardData.getData('text/plain').replace(/[\r\n]+/g, ' ');
        if (!value) return;
        const selection = window.getSelection();
        if (
            !selection.rangeCount ||
            !field.contains(selection.anchorNode) ||
            !field.contains(selection.focusNode)
        )
            return;
        const range = selection.getRangeAt(0);
        range.deleteContents();
        const node = document.createTextNode(value);
        range.insertNode(node);
        selection.collapse(node, node.length);
        input();
    });
    previewInline(field, text, marks);
    buttons();
    return {
        get formatted() {
            return formatted;
        },
        marks() {
            return previewRanges(
                chars.slice(
                    Array.from(text).length - Array.from(text.trimStart()).length,
                    Array.from(text.trimEnd()).length,
                ),
            );
        },
        close() {
            controller.abort();
        },
    };
}
