import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const tests = [
    ...['primary', 'outline', 'danger', 'ghost', 'squareGhost', 'filled'].flatMap((name) =>
        ['default', 'hover', 'focus', 'disabled'].map((state) => [name, state]),
    ),
    ...['input', 'textarea', 'number', 'code'].flatMap((name) =>
        ['default', 'filled', 'disabled', 'focus', 'invalid', 'readonly'].map((state) => [name, state]),
    ),
    ...['text', 'label', 'caption', 'description', 'badge', 'error', 'heading', 'value'].map((name) => [
        name,
        'default',
    ]),
    ...['accordion'].flatMap((name) => ['default', 'open'].map((state) => [name, state])),
    ...['radio', 'simple', 'checkbox', 'checkSimple'].flatMap((name) =>
        ['default', 'hover', 'focus', 'checked', 'checked-hover', 'disabled', 'checked-disabled'].map((state) => [
            name,
            state,
        ]),
    ),
];

function differences(left, right) {
    const a = PNG.sync.read(left),
        b = PNG.sync.read(right);
    assert.deepEqual([a.width, a.height], [b.width, b.height]);
    let diff = 0;
    for (let i = 0; i < a.data.length; i += 4) {
        if (a.data.readUInt32LE(i) !== b.data.readUInt32LE(i)) diff++;
    }
    return diff;
}

function render({ name, state, reference }) {
    const box = document.querySelector('#sample');
    box.replaceChildren();
    const card = ['radio', 'simple', 'checkbox', 'checkSimple'].includes(name);
    const check = name === 'checkbox' || name === 'checkSimple';
    const disabled = state.includes('disabled');
    const kit = window.kit;
    let node;
    if (reference) {
        node = new DOMParser().parseFromString(reference, 'text/html').body.firstElementChild;
        if (card) node.tabIndex = 0;
        node.toggleAttribute('data-checked', state.startsWith('checked'));
        if (check) {
            // Mach3UI's icon contract replaces both vendor checkbox glyphs.
            const mark = node.querySelector('[data-flux-checkbox-indicator]');
            mark.replaceChildren();
            if (state.startsWith('checked'))
                mark.append(document.querySelector('#ref-check').content.firstElementChild.cloneNode(true));
        }
        if (name === 'accordion') {
            const heading = node.querySelector('button');
            heading.querySelectorAll('svg').forEach((svg) => svg.remove());
            const arrow = document.querySelector('#ref-chevron-down').content.firstElementChild.cloneNode(true);
            if (state === 'open') arrow.style.transform = 'rotate(180deg)';
            heading.append(arrow);
            if (state === 'open') node.querySelector('[data-flux-accordion-content]').removeAttribute('hidden');
        }
    } else if (card) {
        node = (check ? kit.checkboxCard : kit.radioCard)({
            name: 'site',
            value: 'new',
            label: 'Nieuwe website',
            description: ['radio', 'checkbox'].includes(name) ? 'Start met een ontwerp of je eigen idee.' : null,
            checked: state === 'checked-disabled',
        });
    } else if (['primary', 'danger', 'outline', 'ghost', 'squareGhost', 'filled'].includes(name)) {
        node = kit.button(
            {
                primary: 'Opslaan',
                danger: 'Annuleren',
                outline: 'Terug',
                ghost: 'Annuleren',
                squareGhost: '+',
                filled: 'Desktop',
            }[name],
            () => {},
            name === 'outline' ? undefined : ['ghost', 'squareGhost'].includes(name) ? 'link' : name,
        );
        if (name === 'squareGhost') node.setAttribute('data-square', '');
    } else if (['input', 'code', 'number', 'textarea'].includes(name)) {
        node =
            name === 'number'
                ? kit.component('number').querySelector('input')
                : kit.component(name === 'textarea' ? 'textarea' : 'input');
        if (name === 'code') node.type = 'password';
        node.placeholder = { input: 'Projectnaam', code: 'Code', number: 'Breedte', textarea: 'Beschrijving' }[
            name
        ];
        if (state === 'invalid') kit.setInvalid(node, { id: 'name-error' });
    } else if (name === 'accordion') {
        node = kit.disclosure('Opdracht', document.createElement('div'));
        node.lastElementChild.textContent = 'Beschrijving';
        node.open = state === 'open';
    } else if (name === 'badge') {
        node = document.querySelector('#nativeBadge').content.firstElementChild.cloneNode(true);
    } else if (name === 'value') {
        node = kit.reviewRow('', 'Website');
        node.querySelector('small').remove();
        node.firstElementChild.style.display = 'contents';
        node.style.display = 'contents';
    } else if (name === 'label') {
        node = kit.numberGroup([{ name: 'Breedte', min: 0 }]).group;
        node.querySelector('input').remove();
        node.style.display = 'contents';
        node.firstElementChild.style.display = 'contents';
    } else {
        node = kit.component(
            name,
            {
                text: 'Kies een website.',
                caption: 'Toelichting',
                description: 'Extra informatie',
                heading: 'Nieuwe website',
                error: 'Vul een naam in.',
            }[name],
        );
    }
    const field = node.querySelector('input') ?? node;
    field.toggleAttribute('disabled', disabled);
    if (state === 'filled') field.value = '123';
    if (state === 'invalid' && reference) field.toggleAttribute('data-invalid', true);
    if (state === 'readonly') field.readOnly = true;
    box.append(node);
}

async function sample(page, name, state, reference) {
    await page.mouse.move(1, 1);
    await page.evaluate(render, { name, state, reference });
    const element = page.locator('#sample > *');
    if (!reference && ['checked', 'checked-hover'].includes(state)) {
        await element.click();
        assert.equal(await element.locator('input').isChecked(), true);
        await page.mouse.move(1, 1);
    }
    if (state.includes('hover')) await element.hover();
    if (state === 'focus') {
        await page.keyboard.press('Tab');
        assert.equal(await page.locator('#sample :focus-visible').count(), 1);
    }
    await page.evaluate(async () => {
        await document.fonts.ready;
        const family = getComputedStyle(
            document.querySelector('#sample input:not(.choice-input), #sample > *:not([data-flux-input])'),
        ).fontFamily.split(',')[0];
        const expected = window.kit ? 'Mach3EmbeddedInter' : 'Inter';
        if (
            family !== expected ||
            !Array.from(document.fonts).some((face) => face.family === expected && face.status === 'loaded')
        )
            throw Error('Inter not loaded: ' + family);
        if (
            document.documentElement.scrollWidth > innerWidth ||
            document.documentElement.scrollHeight > innerHeight
        )
            throw Error('Component overflow');
    });
    return page.screenshot();
}

export async function compare(browser, { html, version }, referenceCss, dir, report) {
    const embedded = execFileSync(
        'php',
        [
            '-r',
            String.raw`require 'src/Ui.php';
        use Mach3Builders\Embedded\Ui;
        echo '<style>'.Ui::styles().'</style><body data-mach3-ui>'.Ui::templates().Ui::sprite().
            '<script type="module">'.Ui::module().';window.kit={radioCard,checkboxCard,button,component,numberGroup,disclosure,reviewRow,setInvalid}</script>';`,
        ],
        { cwd: dir, encoding: 'utf8' },
    );
    const shared = execFileSync(
        'php',
        [
            '-r',
            String.raw`require 'src/Ui.php';
        use Mach3Builders\Embedded\Ui;
        echo Ui::sprite();
        foreach(['check','chevron-down'] as $name) echo '<template id="ref-'.$name.'">'.Ui::icon($name).'</template>';
        `,
        ],
        { cwd: dir, encoding: 'utf8' },
    );
    const badge = execFileSync(
        'php',
        [
            '-r',
            String.raw`require 'src/Ui.php';
        use Mach3Builders\Embedded\Ui;
        echo Ui::productCard('cart','Cart','Binnenkort');`,
        ],
        { cwd: dir, encoding: 'utf8' },
    );
    const contract = `<style>.lucide{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;width:20px;height:20px;color:light-dark(#737373,#a3a3a3)}
    [data-flux-checkbox-indicator] .lucide{width:14px;height:14px;stroke-width:2.5;color:light-dark(#a3a3a3,#737373)}
    </style>`;
    const results = [];
    const errors = [];
    for (const width of [320, 704]) {
        const pages = await Promise.all(
            [referenceCss, null].map(async (css) => {
                const page = await browser.newPage({ viewport: { width, height: 176 } });
                page.on('pageerror', (e) => errors.push(e.message));
                await page.setContent(`<!doctype html><meta charset="utf-8">${css ? '<style>' + css + '</style><body>' + shared + contract : embedded + '<template id="nativeBadge">' + badge.match(/<small[^>]*>[^<]+<\/small>/)[0] + '</template>'}
                <style>body{margin:0;background:light-dark(#fff,#262626)}#sample{display:flex;padding:16px}</style>
                <div id="sample"></div>`);
                return page;
            }),
        );
        for (const theme of ['light', 'dark']) {
            for (const [i, page] of pages.entries()) {
                await page.emulateMedia({ colorScheme: theme === 'light' ? 'dark' : 'light' });
                await page.evaluate(
                    ({ theme, i }) => {
                        const root = document.documentElement;
                        if (i) root.dataset.theme = theme;
                        else {
                            root.style.colorScheme = theme;
                            root.className = theme;
                        }
                    },
                    { theme, i },
                );
            }
            for (const [name, state] of tests) {
                const id = [theme, width, name, state].join('-');
                const pair = await Promise.all(
                    pages.map((page, i) => sample(page, name, state, i ? null : html[name])),
                );
                const pixels = differences(...pair);
                results.push({ id, pixels });
                pair.forEach((png, i) => writeFileSync(report + '/' + id + '-' + i + '.png', png));
            }
        }
        for (const page of pages) await page.close();
    }
    assert.deepEqual(errors, []);
    const failed = results.filter((r) => r.pixels);
    writeFileSync(report + '/results.json', JSON.stringify({ version, results }, null, 2));
    writeFileSync(
        report + '/index.html',
        `<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
        <title>Mach3UI Embedded · Vergelijking</title><style>
        body{max-width:1450px;margin:4vw auto;padding:0 16px;font:15px system-ui;color-scheme:light dark;background:Canvas;color:CanvasText}
        header,section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
        header{position:sticky;top:0;padding:16px 0;background:Canvas;font-weight:600}
        img{max-width:100%;border-radius:8px;outline:1px solid #8885}h2{font-size:14px;font-weight:500;margin:24px 0 8px}strong{color:#ef4444}
        </style><h1>Mach3UI Embedded</h1><p>${results.length} vergelijkingen · ${failed.length} afwijkingen · Chrome for Testing</p>
        <p><a href="preview.html">Interactieve preview</a> · <a href="screens.html">Bekijk schermen</a></p>
        <header><span>Flux ${version} · Mach3UI met Lucide</span><span>Embedded</span></header>
        ${results
            .map(
                ({
                    id,
                    pixels,
                }) => `<h2>${id} · ${pixels ? '<strong>' + pixels + ' afwijkende pixels</strong>' : 'gelijk'}</h2>
        <section><img src="${id}-0.png" alt="Flux"><img src="${id}-1.png" alt="Embedded"></section>`,
            )
            .join('')}</html>`,
    );
    console.log(report + '/index.html');
    if (failed.length) {
        console.table(failed);
        throw Error(failed.length + ' visual differences. Distribution blocked.');
    }
    console.log(results.length + ' comparisons passed without pixel differences');
}
