function previewDefaultMarks(part, text) {
    const end = 'eigen tempo.';
    if (part !== 'title' || !text.endsWith(' ' + end)) return [];
    const size = Array.from(text).length;
    return [[size - end.length, size, 'em', true]];
}

function createBlockPreview(onSelection, instance, saveText, saveImage, draftKey) {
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
    const canvases = {};
    function printArt(el, night) {
        const key = night ? 'dusk' : 'day';
        if (!canvases[key]) {
            const paper = document.createElement('canvas');
            paper.width = paper.height = 1100;
            const c = paper.getContext('2d');
            c.scale(1.1, 1.1);
            let seed = 84682;
            const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
            const sky = night ? '#314858' : '#edc69c',
                mist = night ? '#e09577' : '#f9d8a8',
                sun = night ? '#ffdc96' : '#e64b27',
                snow = night ? '#f8c5a3' : '#fff3d4',
                fuji = night ? '#515971' : '#678b96',
                shade = night ? '#273a56' : '#36566b',
                lake = night ? '#39586b' : '#64979a',
                ink = night ? '#111f31' : '#102f33',
                red = night ? '#d3553e' : '#c13417';
            function rect(x, y, w, h, t) {
                c.fillStyle = t;
                c.fillRect(x, y, w, h);
            }
            function path(t, v) {
                c.fillStyle = t;
                c.fill(new Path2D(v));
            }
            function line(t, w, v) {
                c.strokeStyle = t;
                c.lineWidth = w;
                c.stroke(new Path2D(v));
            }
            function dot(x, y, r, t) {
                c.beginPath();
                c.arc(x, y, r, 0, Math.PI * 2);
                c.fillStyle = t;
                c.fill();
            }
            rect(0, 0, 1000, 1000, sky);
            for (let n = 0; n < 120; n++) {
                c.globalAlpha = 0.16;
                rect(rand() * 1000, rand() * 510, rand() * 260, 0.5 + rand() * 2, mist);
            }
            c.globalAlpha = 1;
            dot(666, 297, 165, sun);
            for (let [x, y, w] of [
                [420, 200, 195],
                [724, 272, 264],
                [48, 310, 385],
                [564, 424, 436],
                [11, 402, 216],
                [487, 226, 137],
            ]) {
                c.globalAlpha = 0.8;
                for (let n = 0; n < 8; n++)
                    rect(
                        x + rand() * w * 0.35,
                        y + rand() * 16,
                        w * (0.25 + rand() * 0.5),
                        0.5 + rand() * 2.2,
                        snow,
                    );
            }
            c.globalAlpha = 1;
            path(
                fuji,
                'M-40 612 Q200 517 327 413 L433 316 L460 319 L470 314 L489 318 L504 316 Q629 458 740 499 Q834 548 1020 589 L1020 690 L0 690Z',
            );
            path(
                shade,
                'M-20 611 Q200 517 327 413 L433 316 L465 323 L419 412 L462 383 L401 465 L470 427 L425 478 L390 487 L298 575 L294 553 L180 622Z',
            );
            path(
                snow,
                'M272 456 L328 412 L433 316 L461 319 L473 314 L490 318 L504 316 Q575 402 659 455 L588 425 L567 401 L578 427 L549 402 L537 404 L490 348 L521 411 L506 399 L489 379 L473 376 L453 423 L452 400 L420 444 L438 397 L412 411 L431 362 L379 428 L376 411 L352 426 L380 387 L336 422Z',
            );
            for (let j = 0; j < 90; j++) {
                const x = 438 + rand() * 65,
                    y = 330 + rand() * 57,
                    d = (x - 469) * 4.3 + (rand() - 0.5) * 68;
                c.globalAlpha = 0.36;
                line(
                    rand() > 0.5 ? shade : snow,
                    rand() * 2.4,
                    'M' +
                        x +
                        ' ' +
                        y +
                        'l' +
                        d * 0.36 +
                        ' ' +
                        (rand() * 51 + 25) +
                        'l' +
                        d * 0.3 +
                        ' ' +
                        (rand() * 26 + 4),
                );
            }
            c.globalAlpha = 1;
            function ridge(y, amp, phase, t, col) {
                let a = 'M-10 760';
                for (let x = -10; x <= 1010; x += 3) {
                    let h =
                        y +
                        Math.sin(x * 0.009 + phase) * amp +
                        Math.sin(x * 0.026 + phase) * 10 +
                        Math.sin(x * 0.055) * 3;
                    a += ' L' + x + ' ' + (h - rand() * t);
                }
                path(col, a + ' L1010 760Z');
            }
            ridge(545, 34, 4, 9, night ? '#474f64' : '#4c747d');
            ridge(591, 36, 1, 16, night ? '#263b4e' : '#30565f');
            ridge(625, 30, -1, 22, night ? '#1e2d40' : '#1c444b');
            rect(0, 654, 1000, 346, lake);
            for (let n = 0; n < 1250; n++) {
                const x = rand() * 1000,
                    y = 654 + rand() * 360;
                c.globalAlpha = 0.15 + rand() * 0.55;
                rect(
                    x,
                    y,
                    rand() * 63 + 2,
                    rand() * 3 + 0.4,
                    Math.abs(x - 634) < rand() * 97 ? mist : rand() > 0.5 ? shade : sky,
                );
            }
            c.globalAlpha = 1;
            for (let k = 0; k < 4; k++) {
                let x = 285 + rand() * 114,
                    y = 206 + rand() * 67;
                line(ink, 3, 'M' + x + ' ' + y + 'q14 0 19 9 q3 -10 19 -15');
            }
            function torii() {
                c.save();
                c.translate(639, 775);
                c.scale(0.93, 0.93);
                for (const x of [-103, 103]) {
                    c.save();
                    c.translate(x, 0);
                    c.rotate(x > 0 ? -0.067 : 0.067);
                    rect(-13, -227, 26, 227, red);
                    rect(-12, -226, 6, 220, '#78251c');
                    rect(-15, -53, 30, 53, ink);
                    rect(-18, -224, 36, 14, ink);
                    c.restore();
                }
                rect(-149, -176, 298, 17, red);
                rect(-147, -159, 294, 4, '#732b1c');
                rect(-10, -213, 20, 39, red);
                rect(-15, -210, 30, 33, ink);
                rect(-10, -205, 20, 24, '#c89549');
                path(red, 'M-174 -243Q0 -217 174 -243L158 -215Q0 -201 -158 -215Z');
                path(ink, 'M-193 -258 Q0 -225 193 -258L177 -236Q0 -211 -177 -236Z');
                c.restore();
            }
            for (let n = 0; n < 200; n++) {
                let h = rand() * 184,
                    x = 639 + (rand() - 0.5) * (h > 148 ? 310 : 197);
                if (h < 140 && Math.abs(x - 639) < 65) continue;
                c.globalAlpha = 0.22 + rand() * 0.5;
                rect(x, 779 + h, rand() * 28, rand() * 4, rand() > 0.3 ? red : ink);
            }
            c.globalAlpha = 1;
            torii();
            function pine(x, y, h, t) {
                rect(x - h * 0.012, y - h, h * 0.027, h, t);
                for (let n = 0; n < 45; n++) {
                    const q = (n + 1) / 50,
                        w = q * h * 0.21 * (rand() * 0.5 + 0.7),
                        r = y - h + h * q;
                    path(
                        t,
                        'M' +
                            (x - w) +
                            ' ' +
                            r +
                            'l' +
                            w +
                            ' ' +
                            -h * 0.12 +
                            'l' +
                            w +
                            ' ' +
                            h * 0.11 +
                            'l' +
                            -w * 0.8 +
                            ' ' +
                            -q * h * 0.04 +
                            'Z',
                    );
                }
            }
            path(ink, 'M0 720L115 737L221 816L386 880L451 1000H0Z');
            for (let j = 0; j < 32; j++) {
                let x = rand() * 393;
                pine(x, 762 + x * 0.48, (430 - x) * (0.3 + rand() * 0.61), ink);
            }
            for (let j = 0; j < 15; j++) {
                let x = rand() * 150;
                pine(1000 - x, 990 + x * 0.3, (170 - x) * (0.5 + rand()), ink);
            }
            path(ink, 'M0 0L42 0Q52 123 206 148L275 116L279 120L215 159L321 170Q110 184 0 99Z');
            line(ink, 11, 'M0 45Q96 100 149 42 M17 116Q74 166 75 250 M207 163Q277 201 360 177');
            for (let group of [
                [46, 33, 116, 82],
                [187, 33, 87, 46],
                [60, 214, 106, 65],
                [309, 132, 88, 49],
                [374, 170, 48, 29],
            ]) {
                let [x, y, w, h] = group;
                for (let j = 0; j < 290; j++) {
                    const a = rand() * 6.28,
                        r = Math.sqrt(rand());
                    dot(
                        x + Math.sin(a) * r * w,
                        y + Math.cos(a) * h * r,
                        rand() * 9 + 2,
                        [red, '#e9652f', '#ad301b', '#c5421d', '#ed8444', ink][Math.floor(rand() * 6)],
                    );
                }
            }
            for (let j = 0; j < 65; j++) dot(rand() * 435, rand() * 310, rand() * 3 + 1, red);
            const pixels = c.getImageData(0, 0, 1100, 1100),
                arr = pixels.data;
            for (let j = 0; j < arr.length; j += 4) {
                let grain = (rand() - 0.5) * 24;
                arr[j] += grain;
                arr[j + 1] += grain;
                arr[j + 2] += grain;
            }
            c.putImageData(pixels, 0, 0);
            canvases[key] = paper;
        }
        el.getContext('2d').drawImage(canvases[key], 0, 0);
    }
    function titleParts(text) {
        const suffix = 'eigen tempo.';
        return text.endsWith(' ' + suffix)
            ? { title: text.slice(0, -suffix.length - 1), end: suffix }
            : { title: text, end: '' };
    }
    const japanText = defaultJapanText();
    const initial = {
        ...japanText,
        ...titleParts(japanText.title),
        size: 1,
        body: 1,
        button: 1,
        round: false,
        night: false,
        swap: false,
        top: false,
        dark: false,
        air: 0,
        color: '',
        accent: '',
        pill: false,
    };
    const parts = {
        title: 'Titel',
        copy: 'Beschrijving',
        cta: 'Knop',
        art: 'Illustratie',
        label: 'Reisduur',
    };
    let history = [{ ...initial, n: 1 }],
        idx = 0,
        device = 1280,
        zoom = 1,
        selected = '',
        compare = false,
        approved = 0,
        split = 50;
    const template = live.firstElementChild.cloneNode(true);
    let blockId;
    const page = () => history[idx];
    const visible = (s) => !s.visible_on || s.visible_on.includes(device);
    const scope = (row, id = blockId) => row?.blocks ? row.blocks.find((block) => block.id === id) : row;
    const current = () => scope(page()) ?? { ...initial, n: page().n };
    const nodeFor = (id) => id ? Array.from(live.children).find((el) => el.dataset.block === id) : live;
    const blockKey = (id) => {
        const key = draftKey?.();
        return key && id ? key + ':' + id : key;
    };
    const activeKey = () => blockKey(blockId);
    const names = {
        navigation: 'Navigatie', hero: 'Intro', destinations: 'Bestemmingen',
        trips: 'Rondreizen', reviews: 'Reisverhalen', footer: 'Footer',
    };

    function textOf(s) {
        return Object.fromEntries(japanLayout(s).order.map((id) => [id, japanValue(s, id)]));
    }
    const labelOf = (id) => parts[japanKind(id)] + (id.match(/\d+$/) ? ' ' + id.match(/\d+$/)[0] : '');
    const limit = (id) => japanDesign.parts[japanKind(id)]?.limit;
    const templates = Object.fromEntries(
        all('#mb-current .mb-content [data-part]').map((b) => [b.dataset.part, b.cloneNode(true)]),
    );
    function confirmed(state, part, value, marks) {
        if (!state) return false;
        return (
            japanValue(state, part) === value &&
            JSON.stringify(japanMarks(state, part) ?? previewDefaultMarks(part, value)) ===
                JSON.stringify(marks ?? previewDefaultMarks(part, value))
        );
    }

    // Never carry a draft through an undo, a different text/format or a changed element stack.
    function compatible(part, version, latest, target) {
        if (!target) return false;
        if (version === target.n && latest === history.at(-1).n) return true;
        const base = scope(history[version - 1], target.id);
        if (!base || version !== latest || target !== scope(history.at(-1), target.id) || version > target.n) return false;
        const fields = (row) =>
            JSON.stringify([japanLayout(row).order, japanValue(row, part), japanMarks(row, part)]);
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
        for (const part of japanLayout(s).order) {
            const row = editor.recall(part, key);
            if (!row || !row.text || Array.from(row.text).length > limit(part)) continue;
            if (!compatible(part, row.version, row.latest, s)) continue;
            if (view === s) view = { ...s, settings: { ...s.settings } };
            view.settings[part] = row.text;
            view.settings[part + '_marks'] = row.marks;
            if (part === 'title') Object.assign(view, titleParts(row.text));
            pendingText ||= labelOf(part);
        }
        return view;
    }

    const inspector = bindJapanInspector(root, {
        draftKey: draftKey && activeKey,
        preview(layout) {
            japanStack(nodeFor(blockId), workingView(current()), device, layout, templates);
            size();
        },
        async commit({ layout, alt, next, s, width, latest }) {
            if (latest !== history.at(-1).n)
                throw new Error(
                    'De chat heeft het ontwerp gewijzigd. Druk op Esc om de laatste versie te bekijken.',
                );
            const value = JSON.stringify(layout);
            const result = await saveText({
                blockId: s.id,
                part: 'layout',
                value,
                alt,
                device: width,
                version: s.n,
                latest,
            });
            selected = next;
            if (result.version > history.at(-1).n)
                show(result.version, { ...s.settings, ...result.changes }, width, undefined, result.blocks);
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
            !expired &&
            saveImage &&
            selected === 'art' &&
            !compare &&
            !editor.active &&
            !inspector.active &&
            $('#mb-code').hidden
                ? { blockId, version: current().n, latest: history.at(-1).n }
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
    let editingVersion;
    function edit(part, recovery) {
        if (expired || !saveText || !limit(part) || compare || editor.active) return;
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
                        blockId: base.id,
                        part,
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
                            result.blocks,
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
            japanMarks(base, part),
            activeKey(),
            { part, version: base.n, latest: editingVersion },
            recovery,
        );
    }
    live.addEventListener('keydown', (event) => {
        if (event.key === 'F2' && !editor.active && !inspector.active) {
            event.preventDefault();
            blockId = event.target.closest('[data-block]')?.dataset.block;
            edit(event.target.dataset.part);
        }
    });

    function designVars(s, device) {
        const mobile = device === 390,
            tablet = device === 768;
        const bar = japanSection(s.type) === 'jp-bar';
        const small = japanSection(s.type) === 'jp-places' || bar;
        const heading = s.type === 'reviews' ? (mobile ? 32 : tablet ? 40 : 52)
            : s.type && s.type !== 'hero' ? (mobile ? 40 : tablet ? 45 : 64)
            : mobile ? 49 : tablet ? 54 : 91;
        return {
            heading: heading * s.size + 'px',
            copy: (bar ? (mobile ? 13 : tablet ? 14 : 17) : small ? (mobile || tablet ? 16 : 19) : mobile ? 17 : tablet ? 18 : 23) * s.body + 'px',
            button: (bar ? (mobile ? 13 : tablet ? 14 : 16) : mobile ? 15 : tablet ? 16 : 20) * s.button + 'px',
            gap: Math.max(10, (mobile ? 16 : tablet ? 20 : 28) + s.air) + 'px',
            sheet: s.dark ? '#142e32' : '#f8f3e7',
            text: s.dark ? '#fff5dc' : '#142f30',
            'muted-text': s.dark ? '#ccd8ce' : '#3f524f',
            cta: s.color || (s.dark ? '#f3d9aa' : '#143c3c'),
            'cta-text': s.color === '#fffbef' || (!s.color && s.dark) ? '#142f30' : '#fffdf4',
            'title-color': s.accent || 'var(--text)',
            radius: s.pill ? '50px' : '7px',
            'art-radius': s.round ? '32px' : '0px',
        };
    }
    const viewer = bindPreviewCode(root, () => {
        const block = current();
        if (page().blocks && !block.id) return { html: '', less: '' };
        return japanSource(block, designVars, nodeFor(block.id).querySelector('canvas'));
    });

    function paint(el, s) {
        el.style.width = device + 'px';
        el.classList.toggle('flip', s.swap);
        el.classList.toggle('artfirst', s.top);
        el.classList.toggle('round', s.round);
        const vars = designVars(s, device);
        for (let [k, v] of Object.entries(vars)) el.style.setProperty('--' + k, v);
        japanStack(el, s, device, japanLayout(s), templates);
        if (japanLayout(s).removeArt) return;
        const canvas = el.querySelector('canvas');
        const image = images.get(s.settings?.image);
        const style = image ? 'image-' + s.settings.image : String(s.night);
        if (canvas.dataset.style !== style) {
            canvas.width = image?.naturalWidth ?? 1100;
            canvas.height = image?.naturalHeight ?? 1100;
            if (image) canvas.getContext('2d').drawImage(image, 0, 0);
            else if (s.type === 'trips') japanAlps(canvas, s.night);
            else printArt(canvas, s.night);
            canvas.dataset.style = style;
        }
    }
    // Reconcile by persistent ID, never by position. Keep the actual button nodes
    // across saves so a click that caused a blur can still reach its destination.
    function paintPage(el, row) {
        const design = (s) => el === live ? workingView(s) : s;
        if (!row.blocks) return paint(el, design(row));
        el.className = 'mb-page';
        el.setAttribute('aria-label', 'Japan · Homepage');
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
                node.setAttribute('aria-label', names[block.type]);
                node.tabIndex = 0;
                node.append(template.cloneNode(true));
                const section = japanSection(block.type);
                if (section) {
                    node.classList.add(section);
                    node.firstElementChild.classList.add('jp-grid');
                    node.querySelector('.mb-content').classList.add('jp-stack');
                }
            }
            node.toggleAttribute('data-selected', el === live && block.id === blockId && selected === 'block');
            paint(node, design(block));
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
            blockId = page().blocks.find((block) => block.id === 'hero' && visible(block))?.id ??
                page().blocks.find(visible)?.id;
            selected = '';
        }
        const s = current();
        pendingText = '';
        paintPage(live, page());
        if (compare) paintPage(original, history[0]);
        act('undo').disabled = idx === 0;
        act('redo').disabled = idx === history.length - 1;
        act('compare').disabled = idx === 0;
        act('compare').setAttribute('aria-pressed', compare);
        $('#mb-split').hidden = $('#mb-before').hidden = !compare;
        $('#mb-new').textContent = 'Versie ' + s.n;
        for (let b of all('[data-device]')) b.setAttribute('aria-pressed', +b.dataset.device === device);
        if (
            selected && selected !== 'block' &&
            (selected === 'art' ? japanLayout(s).removeArt : !japanLayout(s).order.includes(selected))
        )
            selected = '';
        for (let b of all('#mb-current [data-part]')) {
            const id = b.closest('[data-block]')?.dataset.block;
            b.setAttribute('aria-pressed', id === blockId && b.dataset.part === selected);
            b.setAttribute(
                'aria-label',
                labelOf(b.dataset.part) +
                    ' selecteren' +
                    (b.dataset.part === 'art'
                        ? ' · ' + japanAlt(scope(page(), id))
                        : b.textContent.trim()
                          ? ' · ' + b.textContent.trim()
                          : ''),
            );
        }
        $('#mb-selected').textContent = compare
            ? 'Terug naar bewerken'
            : selected
              ? [names[s.type], selected !== 'block' && labelOf(selected)].filter(Boolean).join(' · ')
              : 'Klik op een element';
        act('settings').disabled = !!expired || !saveText || !selected || selected === 'block' || compare;
        inspector.updateActions(selected, japanLayout(s), !act('settings').disabled);
        act('selection').setAttribute('aria-pressed', !!selected || compare);
        act('selection').disabled = !selected && !compare;
        act('replace').hidden = !saveImage || selected !== 'art' || compare;
        act('edit').hidden = !act('replace').hidden;
        act('edit').disabled = !!expired || !saveText || !limit(selected) || compare;
        act('view').dataset.tip = compare ? 'Vergelijking stoppen of zoomen' : 'Zoomen en vergelijken';
        act('compare').dataset.tip = compare ? 'Vergelijking stoppen' : 'Vergelijken met versie 1';
        act('approve').textContent = approved === s.n ? 'Goedgekeurd' : 'Goedkeuren';
        act('approve').disabled = !!expired || !!pendingText || approved === s.n || compare;
        viewer.refresh(s.n + ':' + blockId);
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
            selected === 'art' && saveImage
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
                blockId: selected ? blockId : null,
                blocks: page().blocks?.map(({ id, type, visible_on }) => ({ id, type, visible_on })),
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
        idx = i;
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
        if (!compare && event.target.matches('[data-block]') && ['Enter', ' '].includes(event.key)) {
            event.preventDefault();
            selectBlock(event.target.dataset.block);
        }
    });
    root.addEventListener('click', (ev) => {
        const btn = ev.target.closest('button');
        if (editor.active || inspector.active || btn?.closest('#mb-inspector')) return;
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
        if (!expired && ev.detail === 2 && saveImage && part === 'art' && !compare) {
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
    const colors = { red: '#ba3024', green: '#116647', blue: '#194f9e', black: '#191919', orange: '#b1420a' };
    function stateOf(version, settings, block = {}) {
        const state = { ...initial, ...block, n: version, settings };
        if (version > 1 || block.id) {
            for (const key of ['title', 'copy', 'cta', 'label'])
                if (typeof settings[key] === 'string')
                    state[key] = Array.from(settings[key]).slice(0, 320).join('');
            if (settings.title) Object.assign(state, titleParts(state.title));
            for (const key of ['size', 'body', 'button'])
                if (Number.isInteger(settings[key]))
                    state[key] = Math.max(70, Math.min(145, settings[key])) / 100;
            for (const key of ['night', 'round', 'swap', 'top', 'dark', 'pill'])
                state[key] = settings[key] === true;
            for (const key of ['accent', 'color'])
                if (Object.hasOwn(colors, settings[key])) state[key] = colors[settings[key]];
        }
        return state;
    }
    function show(version, settings, viewport, image, blocks) {
        if (!Number.isSafeInteger(version) || version < 1 || (!root.hidden && version <= history.at(-1).n))
            return false;
        if (root.hidden) device = root.parentElement.clientWidth < 510 ? 390 : 1280;
        if ([390, 768, 1280].includes(viewport)) device = viewport;
        if (image) images.set(version, image);
        const row = blocks
            ? { n: version, blocks: blocks.map((block) => stateOf(version, block.settings, block)) }
            : stateOf(version, settings);
        if ((row.blocks ?? [row]).some((s) => s.settings.image && !images.has(s.settings.image))) return false;
        if (version === 1) history = [row];
        else {
            history.push(row);
            for (const state of row.blocks ?? [row]) {
                const key = blockKey(state.id);
                for (const part of japanLayout(state).order) {
                    const draft = editor.recall(part, key);
                    if (draft && draft.latest < version && confirmed(state, part, draft.text, draft.marks))
                        editor.forget(part, key);
                }
            }
            if (editor.active || inspector.active) return true;
        }
        idx = history.length - 1;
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
    // Wait until the host has replayed all revisions before offering a pending edit.
    show.restoreDraft = () => {
        if (editor.active || inspector.active || !draftKey) return;
        let pending;
        try {
            for (const block of page().blocks ?? [page()]) {
                pending = JSON.parse(sessionStorage.getItem(blockKey(block.id)));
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
                pending.part === 'art'
                    ? japanLayout(base).removeArt
                    : !japanLayout(base).order.includes(pending.part)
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
        go(pending.version - 1);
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
