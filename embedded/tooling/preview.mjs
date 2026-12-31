import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

async function appearance(node) {
    return node.evaluate((el) => {
        const { backgroundColor, color, opacity, boxShadow, borderTopColor, transitionDuration } =
            getComputedStyle(el);
        return { backgroundColor, color, opacity, boxShadow, borderTopColor, transitionDuration };
    });
}

async function states(page, node) {
    await page.mouse.move(0, 0);
    const idle = await appearance(node);
    const box = await node.boundingBox();
    // Disabled controls can ignore pointer events.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    const hover = await appearance(node);
    assert.deepEqual(await node.boundingBox(), box, 'Hover changed control geometry');
    if (await node.isDisabled()) assert.deepEqual(hover, idle, 'Disabled control changed on hover');
    else assert.equal(await node.evaluate((el) => el.matches(':hover')), true);
    return { idle, hover };
}

async function check(page, node, variant) {
    const reference = page.locator('#reference');
    const disabled = await node.isDisabled();
    if (!disabled) {
        await page.keyboard.press('Tab');
        await node.focus();
        assert.equal(await node.evaluate((el) => getComputedStyle(el).outlineWidth), '2px');
        await node.blur();
    }
    await reference.evaluate(
        (el, props) => {
            el.className = props.variant === 'square' ? 'link' : props.variant;
            el.toggleAttribute('data-square', props.variant === 'square');
            el.disabled = props.disabled;
        },
        { variant, disabled },
    );
    assert.deepEqual(
        await states(page, node),
        await states(page, reference),
        await node.evaluate((el) => el.dataset.a || el.dataset.device || el.id),
    );
}

export async function testPreview(browser, dir) {
    const html = execFileSync(
        'php',
        [
            '-r',
            String.raw`
        require "src/Ui.php";
        use Mach3Builders\Embedded\Ui;
        echo '<!doctype html><style>'.Ui::previewStyles().'</style><body data-mach3-ui>'.Ui::previewDemo()
            .'<button type="button" id="reference" data-m3-button>+</button>'
            .'<script>'.Ui::previewModule().'window.show = createBlockPreview(async()=>{}, "test", async ({latest})=>({version:latest+1}), async()=>{}); show(1, {});</script>';
    `,
        ],
        { cwd: dir, encoding: 'utf8' },
    );
    for (const colorScheme of ['light', 'dark']) {
        for (const width of [320, 704]) {
            const page = await browser.newPage({ colorScheme, viewport: { width, height: 1600 } });
            await page.setContent(html);
            await page.evaluate(() => document.fonts.ready);
            const action = (name) => page.locator('[data-a="' + name + '"]');
            const picker = page.locator('#mb-version');
            assert.equal(
                await page.locator('#mb-preview :is(button,select):not([data-part]):visible').count(),
                13,
            );
            await check(page, picker, 'filled');
            await check(page, page.locator('.mb-code-switch'), 'link');
            for (const name of ['undo', 'redo', 'less', 'more']) await check(page, action(name), 'square');
            for (const name of ['fit', 'selection', 'compare']) await check(page, action(name), 'link');
            await check(page, action('approve'), 'primary');
            const parts = page.locator('#mb-current [data-part]');
            assert.equal(await parts.count(), 5);
            for (const part of await parts.all()) {
                const { idle, hover } = await states(page, part);
                assert.deepEqual(hover, idle);
                assert.equal(
                    await part.evaluate((el) => getComputedStyle(el, '::after').borderTopStyle),
                    'dashed',
                );
            }
            await page.locator('#mb-current .mb-art').click();
            await check(page, action('replace'), 'link');
            await action('selection').click();
            await parts.first().click();
            await check(page, action('selection'), 'filled');
            await action('selection').click();
            for (const device of await page.locator('[data-device]').all()) {
                await device.click();
                await check(page, device, 'filled');
            }
            await check(page, page.locator('[data-device="1280"]'), 'link');
            await page.evaluate(() => window.show(2, { color: 'green' }));
            await check(page, action('undo'), 'square');
            await action('undo').click();
            await check(page, action('redo'), 'square');
            await action('redo').click();
            await check(page, action('compare'), 'link');
            await action('compare').click();
            await check(page, action('compare'), 'filled');
            await check(page, action('approve'), 'primary');
            await action('compare').click();
            await action('approve').click();
            assert.ok(await action('approve').isDisabled());
            await check(page, action('approve'), 'primary');
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            await page.setContent(html);
            await testSource(page);
            await page.setContent(html);
            await testEditing(page);
            await page.setContent(html);
            await testViewport(page);
            await page.close();
        }
    }
    console.log('Preview controls OK (light/dark, mobile/desktop)');
}

async function testSource(page) {
    const toggle = page.locator('.mb-code-switch');
    const copy = page.locator('.mb-copy-code');
    const code = page.locator('#mb-source code');
    const html = page.getByRole('tab', { name: 'HTML' });
    const less = page.getByRole('tab', { name: 'LESS' });
    const manual = page.locator('#mb-source textarea');
    await page.evaluate(() => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: {
                writeText: async (text) => {
                    window.copied = text;
                },
            },
        });
    });
    await toggle.click();
    await check(page, toggle, 'filled');
    await check(page, html, 'filled');
    await check(page, less, 'link');
    await check(page, copy, 'link');
    await check(page, page.locator('.mb-back'), 'link');
    const initial = await code.textContent();
    assert.match(initial, /<section class="japan">/);
    assert.match(initial, /data:image\/webp;base64,/);
    assert.doesNotMatch(initial, /data-part|mb-preview|<canvas/);
    assert.ok(await code.locator('.mb-token-selector').count());
    assert.ok(await page.locator('#mb-source').evaluate((el) => el.scrollWidth <= el.clientWidth));
    const box = await copy.boundingBox();
    await copy.click();
    assert.deepEqual(await copy.boundingBox(), box);
    assert.ok(
        await page.evaluate(() => window.copied === document.querySelector('#mb-source code').textContent),
    );
    await html.press('ArrowRight');
    assert.equal(await less.getAttribute('aria-selected'), 'true');
    assert.match(await code.textContent(), /@container japan/);
    await copy.click();
    assert.equal(await page.evaluate(() => window.copied), await code.textContent());
    await page.evaluate(() => {
        window.show(2, { title: '<i>Japan</i> & Fuji', night: true, pill: true, accent: 'green', size: 125 });
    });
    assert.match(await code.textContent(), /border-radius: 50px/);
    await page.locator('[data-a=undo]').click();
    assert.doesNotMatch(await code.textContent(), /border-radius: 50px/);
    await page.locator('[data-a=redo]').click();
    await less.press('ArrowLeft');
    const edited = await code.textContent();
    assert.ok(edited.includes('&lt;i&gt;Japan&lt;/i&gt; &amp; Fuji'));
    assert.equal(await code.locator('i, img, script').count(), 0);
    assert.notEqual(edited.split('base64,')[1].slice(0, 200), initial.split('base64,')[1].slice(0, 200));
    await page.evaluate(() => {
        navigator.clipboard.writeText = async () => {
            throw Error('Denied');
        };
    });
    await copy.click();
    await manual.waitFor();
    assert.ok(
        await manual.evaluate(
            (e) => e === document.activeElement && !e.selectionStart && e.selectionEnd === e.value.length,
        ),
    );
    assert.ok((await manual.inputValue()) === edited);
    await manual.press('Escape');
    assert.ok(await page.locator('#mb-stage').isVisible());
    assert.ok(await toggle.evaluate((el) => el === document.activeElement));
    await toggle.click();
    await page.locator('.mb-back').click();
    assert.ok(await page.locator('#mb-stage').isVisible());
}

async function testViewport(page) {
    await page.locator('#reference').evaluate((el) => el.remove());
    const root = page.locator('#mb-preview');
    await root.evaluate((el) => el.toggleAttribute('data-fill', true));
    await page.locator('[data-device="1280"]').click();
    const scroll = page.locator('#mb-scroll');
    const height = (node) => node.evaluate((el) => el.clientHeight);
    assert.ok((await height(scroll)) > 730);
    const blockHeight = await height(page.locator('#mb-frame'));

    for (const viewport of [915, 360]) {
        await page.setViewportSize({ width: page.viewportSize().width, height: viewport });
        assert.equal(await height(root), viewport);
        assert.equal(await height(page.locator('#mb-frame')), blockHeight);
        assert.ok(await page.evaluate(() => document.documentElement.scrollHeight === innerHeight));
        await page.locator('.mb-code-switch').click();
        const source = page.locator('#mb-source');
        const pane = await height(source);
        assert.ok(viewport === 915 ? pane > 480 : pane < 320);
        assert.ok(await page.evaluate(() => document.documentElement.scrollHeight === innerHeight));
        await page.locator('.mb-back').click();
    }

    // Simulate a long page without adding blocks to the production demo.
    await page.locator('#mb-current').evaluate((el) => {
        for (let i = 0; i < 4; i++) el.append(el.firstElementChild.cloneNode(true));
    });
    await page.waitForFunction(() => {
        const panel = document.querySelector('#mb-scroll');
        return panel.scrollHeight > panel.clientHeight;
    });
    const footer = page.locator('.mb-action');
    const before = await footer.boundingBox();
    await scroll.focus();
    await page.keyboard.press('End');
    await page.waitForFunction(() => document.querySelector('#mb-scroll').scrollTop > 0);
    assert.deepEqual(await footer.boundingBox(), before);
    assert.ok(before.y + before.height <= 360);
    assert.equal(await page.evaluate(() => window.scrollY), 0);
}

async function testEditing(page) {
    const field = page.locator('[contenteditable][role=textbox]');
    const title = page.locator('#mb-current .mb-headline');
    const edit = page.getByRole('button', { name: 'Bewerken', exact: true });
    const save = page.getByRole('button', { name: 'Opslaan', exact: true });
    await page.evaluate(() => window.show(2, { accent: 'green' }));
    await title.dblclick();
    assert.equal(await field.textContent(), 'Japan, op je eigen tempo.');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await field.fill('Duitsland, op je eigen tempo.');
    await field.press('Enter');
    assert.equal(await title.locator('em').innerText(), 'eigen tempo.');
    assert.equal(await title.locator('span').innerText(), 'Duitsland, op je');
    assert.equal(await title.evaluate((el) => getComputedStyle(el.firstChild).color), 'rgb(17, 102, 71)');
    await page.locator('[data-a=undo]').click();
    assert.match(await title.innerText(), /Japan/);
    await page.locator('[data-a=redo]').click();
    await title.press('F2');
    await field.fill('   ');
    assert.ok(await save.isDisabled());
    await field.fill('a'.repeat(81));
    assert.ok(await save.isDisabled());
    await field.press('Escape');
    assert.match(await title.innerText(), /Duitsland/);
    for (const [part, value] of [
        ['cta', 'Ga mee'],
        ['copy', '<b>Een reis</b>'],
        ['label', '12 dagen'],
    ]) {
        const button = page.locator('#mb-current [data-part="' + part + '"]');
        await button.click();
        await edit.click();
        await field.fill(value);
        await save.click();
        assert.equal((await button.textContent()).trim(), value);
        assert.equal(await button.locator('b').count(), 0);
    }
    await page.locator('.mb-code-switch').click();
    const code = await page.locator('#mb-source code').textContent();
    for (const snippet of [
        'Duitsland, op je',
        '<em>eigen tempo.</em>',
        'Ga mee',
        '12 dagen',
        '&lt;b&gt;Een reis&lt;/b&gt;',
    ])
        assert.ok(code.includes(snippet));
    await page.locator('.mb-back').click();
    await title.dblclick();
    await field.fill('Mijn concept');
    await page.evaluate(() => window.show(7, { title: 'Via de chat' }));
    await save.click();
    assert.equal(await field.textContent(), 'Mijn concept');
    assert.match(await page.locator('#mb-feedback').innerText(), /gewijzigd/);
    await page.locator('[data-a=cancel-edit]').click();
    assert.equal((await title.innerText()).trim(), 'Via de chat');
}
