import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// PHP templates are exercised through the public Ui entry points. Track JS
// templates by actual clones rather than counting inert <template> elements.
const server = [
    'actions/row',
    'badge/badge',
    'button/submit',
    'color-picker/color-picker',
    'copy-field/copy-field',
    'copy-field/init',
    'error/alert',
    'form/post',
    'icon/sprite',
    'icon/static',
    'input/code',
    'input/hidden',
    'launcher/launcher',
    'navigation/home',
    'page/page',
    'product-card/product-card',
    'product-card/product-card.inactive',
    'spinner/spinner',
    'tooltip/tooltip', // Ui::previewDemo, exercised in testPreview.
    'wordmark/wordmark',
    'workspace/identity',
    'workspace/workspace',
];

async function exercise(page, screens, theme, width, report) {
    const errors = [];
    const snapshots = [];
    const seen = new Set();
    page.setDefaultTimeout(3000);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('request', (req) => {
        if (/^https?:/.test(req.url())) errors.push('Unexpected request ' + req.url());
    });
    await page.route('**/*', (route) => route.abort());
    const $ = (selector) => page.locator(selector);
    const open = async (key) => {
        // An isolated document for each page, with the opposite system preference.
        await page.goto('about:blank');
        await page.setContent(
            screens[key].replace('<html lang="nl">', '<html lang="nl" data-theme="' + theme + '">'),
        );
        await page.evaluate((t) => {
            document.documentElement.dataset.theme = t;
        }, theme);
        assert.deepEqual(errors, []);
    };
    const snap = async (name) => {
        await page.mouse.move(0, 0);
        const violations = await page.evaluate(async (theme) => {
            await document.fonts.ready;
            const issues = [];
            const css = (el) => getComputedStyle(el);
            const bounds = (selector) => document.querySelector(selector)?.getBoundingClientRect();
            const checkGap = (before, after, min, max) => {
                const a = bounds(before),
                    b = bounds(after);
                if (!a?.height || !b?.height) return;
                const gap = b.top - a.bottom;
                if (gap < min - 0.5 || gap > max + 0.5) issues.push(before + ' to ' + after + ' gap ' + gap);
            };
            checkGap('#home > .wordmark', '#welcome', 24, 28);
            checkGap('#welcome', '#home > .products', 24, 32);
            const title = '.content > h2';
            const history = '.content > .history:not([hidden])';
            if (bounds(history)?.height) {
                checkGap('main > header', history, 24, 32);
                checkGap(history, title, 24, 24);
            } else checkGap('main > header', title, 24, 32);
            checkGap(title, '.content > h2 + p', 8, 12);
            checkGap(title, '.content > .review > :first-child', 20, 28);
            checkGap('.review .pair [data-label]', '.review .pair [data-value]', 4, 4);
            checkGap('.review .pair [data-value]', '.review .pair [data-note]', 4, 4);
            checkGap('.content > .field-group', 'footer:not(:empty)', 24, 24);
            checkGap('.content > .review + p', 'footer:not(:empty)', 24, 24);
            checkGap('input[inputmode="search"]', '.choices > :not([hidden])', 16, 20);
            checkGap('.content > .choices:last-child', 'footer:not(:empty)', 20, 20); // 4px focus padding
            for (const card of document.querySelectorAll('button.choice-card:not([hidden])')) {
                const label = card.querySelector('[data-label]');
                const center = label.getBoundingClientRect().top + parseFloat(css(label).lineHeight) / 2;
                for (const icon of card.querySelectorAll('svg.lucide')) {
                    const box = icon.getBoundingClientRect();
                    if (box.height && Math.abs(box.top + box.height / 2 - center) > 0.5)
                        issues.push('choice icon off first line');
                }
            }
            const back = bounds('.history li > button.link span');
            if (back?.width && Math.abs(back.left - bounds('.past [data-answer]').left) > 0.5)
                issues.push('history return alignment');
            const cancel = bounds('footer .cancel .lucide'),
                content = bounds('main > .content');
            const edit = bounds('.review .pair button.link span');
            if (edit?.width && Math.abs(edit.right - content.right) > 0.5) issues.push('review action alignment');
            if (cancel?.width && Math.abs(cancel.left - content.left) > 1)
                issues.push('footer alignment ' + (cancel.left - content.left));
            const primary = bounds('footer > button.primary');
            if (primary?.width && cancel?.width) {
                const secondary = bounds('footer .cancel');
                const center = (rect) => rect.top + rect.height / 2;
                if (Math.abs(primary.right - content.right) > 1 || Math.abs(center(primary) - center(secondary)) > 1)
                    issues.push('footer action alignment');
                if (primary.left - secondary.right < 8 || primary.top < bounds('footer').top + 16)
                    issues.push('footer action spacing');
            }
            if (css(document.body).colorScheme !== theme) issues.push('provider theme leak');
            if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow');
            for (const el of document.querySelectorAll('body *')) {
                if (!el.getClientRects().length) continue;
                if (css(el).transitionDuration !== '0s') issues.push('transition ' + el.tagName);
                if (
                    el.matches(
                        'button, input:not(.sr-only),textarea, .badge, .product-card, .wordmark, .pair, .answer-pager',
                    )
                ) {
                    const rect = el.getBoundingClientRect();
                    if (rect.left < 0 || rect.right > innerWidth + 0.5)
                        issues.push('outside ' + el.outerHTML.slice(0, 90));
                    if (el.clientWidth && el.scrollWidth > el.clientWidth + 1 && !el.matches('input,textarea'))
                        issues.push('clipped ' + el.outerHTML.slice(0, 90));
                }
                if (el.matches('svg.lucide')) {
                    const href = el.querySelector('use')?.getAttribute('href');
                    if (!href?.startsWith('#lucide-') || !document.querySelector(href))
                        issues.push('missing icon');
                    if (
                        !['rgb(115, 115, 115)', 'rgb(163, 163, 163)', 'rgb(229, 229, 229)'].includes(css(el).color)
                    )
                        issues.push('icon tone ' + css(el).color);
                }
            }
            return issues;
        }, theme);
        const id = `${name}-${width}-${theme}`;
        await page.screenshot({ path: report + '/' + id + '.png', fullPage: true });
        assert.deepEqual(violations, [], id + ' ' + violations.join(', '));
        snapshots.push(id);
    };
    await open('preview');
    await page.evaluate(() => {
        window.used = new Set();
        const clone = document.importNode.bind(document);
        document.importNode = (node, deep) => {
            for (const t of document.querySelectorAll('template'))
                if (node === t.content) window.used.add(t.id.slice(3));
            return clone(node, deep);
        };
    });
    const demo = (name) => $('#demo select').selectOption(name);
    assert.equal(await $('.product-card').count(), 4);
    assert.equal(await $('button.product-card').count(), 1);
    await snap('welcome');
    await $('button.product-card').click();
    await snap('choice');
    await page.evaluate(() => document.body.classList.remove('fullscreen'));
    await snap('inline');
    await page.evaluate(() => document.body.classList.add('fullscreen'));
    await $('#demo button').click();
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.body).colorScheme), theme);
    await $('#demo button').click();
    await $('.choice-card').first().click();
    await snap('radio');
    await $('button.back').click();
    await $('button.resume').click();
    assert.equal(await $('.choices input[type=radio]').count(), 2);
    await $('input[type=radio]').first().focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await $('input:checked').getAttribute('value'), 'url');
    await $('footer > button.primary').click();
    await snap('check');
    await $('.choice-card').last().click();
    assert.equal(await $('input:checked').count(), 1);
    await $('.choice-card').nth(1).click();
    assert.equal(await $('input:checked').getAttribute('value'), 'text');
    await $('input[inputmode=search]').fill('xyz');
    assert.equal(await $('.choices [hidden]').count(), 4);
    assert.equal(await $('p[role=status]').isVisible(), true);
    await snap('empty');
    await $('input[inputmode=search]').fill('');
    await $('button.answers').press('ArrowDown');
    assert.equal(await $('.past:focus').count(), 1);
    await snap('history');
    await page.keyboard.press('Escape');
    assert.equal(await $('button.answers:focus').count(), 1);
    await $('button.back').click();
    await $('button.answers').click();
    await snap('edit');
    await $('.history .link').click();
    assert.equal(await $('.choices input[type=checkbox]').count(), 4);
    await $('footer > button.primary').click();
    await snap('review');
    await $('footer > button.primary').click();
    await $('summary').press('Enter');
    assert.equal(await $('details[open]').count(), 1);
    await snap('confirmed');
    await $('#go-home').click();
    assert.equal(await $('#home').isVisible(), true);
    await demo('catalog');
    await snap('catalog');
    const list = await $('.choices').boundingBox();
    const fifth = await $('.choice-card').nth(4).boundingBox();
    assert.equal(fifth.y + fifth.height + 4, list.y + list.height, 'Five complete rows with focus space');
    await $('input[inputmode=search]').fill('Blok 10');
    assert.equal(await $('.choice-card:visible').count(), 1);
    await demo('fields');
    await snap('fields');
    assert.equal(
        await $('.coords label')
            .first()
            .evaluate((el) => getComputedStyle(el).display),
        'grid',
    );
    assert.equal(await $('.field-group textarea').getAttribute('rows'), '4');
    await $('.field-group input').first().fill('Studio');
    assert.equal(await $('.field-group [role=alert]').isHidden(), true);
    const submit = $('footer > button.primary');
    const before = await submit.boundingBox();
    await submit.click();
    assert.equal(await submit.getAttribute('aria-busy'), 'true');
    assert.equal((await submit.boundingBox()).width, before.width);
    await submit.locator('svg').waitFor({ state: 'detached' });
    await $('footer .cancel').click();
    await snap('cancel');
    await $('.danger').click();
    await snap('cancelled');
    const copy = await $('.content > p').boundingBox();
    const homeAction = $('.content > button.primary');
    const action = await homeAction.boundingBox();
    assert.equal(action.y - (copy.y + copy.height), 24, 'Space before the standalone action');
    assert.equal(action.x, copy.x, 'Align the action with its explanation');
    await homeAction.click();
    assert.equal(await $('#home').isVisible(), true);
    for (const id of await page.evaluate(() => [...window.used])) seen.add(id);
    const templates = await page.locator('template').evaluateAll((nodes) => nodes.map((t) => t.id.slice(3)));
    assert.deepEqual([...seen].sort(), templates.sort(), 'Unused client templates');
    for (const key of ['loading', 'login', 'consent', 'copy']) {
        await open(key);
        if (key === 'login') {
            assert.equal(await $('input[type=password]').getAttribute('aria-describedby'), 'code-error');
            assert.equal(await $('form').getAttribute('method'), 'post');
            const gap = await $('form input[type=password]').evaluate(
                (input) =>
                    input.getBoundingClientRect().top -
                    document.querySelector('main > p').getBoundingClientRect().bottom,
            );
            assert.ok(gap >= 16, 'Preserve space above the code input');
            assert.equal(await $('input[type=hidden]').getAttribute('value'), 'sample');
        }
        if (key === 'consent') assert.equal(await $('form button[type=submit]').count(), 2);
        if (key === 'copy') {
            await page.evaluate(() => document.fonts.ready);
            assert.ok(
                await $('.copy-field input').evaluate((el) => el.scrollWidth <= el.clientWidth),
                'Display the full connector URL',
            );
            const input = await $('.copy-field input').boundingBox();
            const button = await $('.copy-field button').boundingBox();
            if (width > 500) {
                assert.ok(
                    button.x >= input.x + input.width + 8 && Math.abs(input.y - button.y) < 1,
                    'Copy action next to input',
                );
            } else {
                assert.ok(button.y >= input.y + input.height + 8, 'Copy action below input');
            }
            // No host clipboard access. Test success and denial inside this test document.
            await page.evaluate(() =>
                Object.defineProperty(navigator, 'clipboard', {
                    value: {
                        writeText: async (text) => {
                            window.copied = text;
                        },
                    },
                }),
            );
            await $('.copy-field button').click();
            assert.equal(await page.evaluate(() => window.copied), 'https://mcp-test.mach3builders.nl');
            await page.evaluate(
                () =>
                    (navigator.clipboard.writeText = async () => {
                        throw Error('denied');
                    }),
            );
            await $('.copy-field button').click();
            assert.equal(await $('.copy-field [role=status]').isVisible(), true);
            assert.equal(await $('.copy-field input:focus').count(), 1);
        }
        await snap(key);
    }
    assert.deepEqual(errors, []);
    return { snapshots, templates };
}

export async function testScreens(browser, dir, report) {
    const screens = JSON.parse(
        execFileSync('php', [fileURLToPath(new URL('./screens.php', import.meta.url))], {
            cwd: dir,
            maxBuffer: 4 * 1024 * 1024,
        }),
    );
    writeFileSync(report + '/preview.html', screens.preview);
    const folders = readdirSync(dir + '/components').filter((name) => name !== 'generated');
    const files = folders.flatMap((folder) =>
        readdirSync(dir + '/components/' + folder)
            .filter((f) => f.endsWith('.html'))
            .map((f) => folder + '/' + f.slice(0, -5)),
    );
    const results = [];
    for (const width of [320, 390, 560, 704]) {
        for (const theme of ['light', 'dark']) {
            const page = await browser.newPage({
                viewport: { width, height: 820 },
                colorScheme: theme === 'dark' ? 'light' : 'dark',
                reducedMotion: 'reduce',
            });
            try {
                const { snapshots, templates } = await exercise(page, screens, theme, width, report);
                const paths = templates.map((id) => files.find((path) => path.endsWith('/' + id)));
                assert.deepEqual(
                    [...paths, ...server].sort(),
                    files.toSorted(),
                    'Update screen coverage for changed templates',
                );
                results.push(...snapshots);
            } finally {
                await page.close();
            }
        }
    }
    writeFileSync(report + '/screens.json', JSON.stringify({ folders, files, results }, null, 2));
    writeFileSync(
        report + '/screens.html',
        `<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
        <title>Mach3UI Embedded · Schermen</title><style>body{font:15px system-ui;color-scheme:light dark;background:Canvas;color:CanvasText;max-width:1440px;margin:3vw auto;padding:0 12px}
        main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}img{max-width:100%;border:1px solid #8884;border-radius:12px}figure{margin:0}figcaption{margin-bottom:10px}</style>
        <h1>Mach3UI Embedded</h1><p>${folders.length} componenten · ${files.length} templates · ${results.length} schermcontroles</p>
        <p><a href="preview.html">Interactieve preview</a> · <a href="index.html">Vergelijk met Flux</a></p>
        <main>${results
            .toSorted()
            .map(
                (id) =>
                    `<figure><figcaption>${id}</figcaption><img loading="lazy" src="${id}.png" alt="${id}"></figure>`,
            )
            .join('')}</main></html>`,
    );
    console.log(
        folders.length + ' components, ' + files.length + ' templates, ' + results.length + ' screen checks',
    );
}
