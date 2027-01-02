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
            assert.equal(await page.locator('.mb-head select[aria-label="Versie"]').count(), 0);
            assert.equal(
                await page.locator('#mb-preview :is(button,select):not([data-part]):visible').count(),
                15,
            );
            await check(page, page.locator('.mb-code-switch'), 'link');
            assert.equal(await page.locator('#mb-instance,.mb-demo').count(), 0);
            const head = page.locator('.mb-head');
            assert.deepEqual(
                await head
                    .locator('button:visible')
                    .evaluateAll((nodes) =>
                        nodes.map((el) => el.dataset.device || el.dataset.a || el.dataset.command || el.getAttribute('aria-label')),
                    ),
                ['1280', '768', '390', 'view', 'edit', 'settings', 'up', 'down', 'clone', 'remove', 'undo', 'redo', 'Code'],
            );
            assert.ok((await head.boundingBox()).height <= (width === 320 ? 105 : 64));
            await action('view').hover();
            const tip = page.getByRole('tooltip');
            await tip.waitFor();
            assert.equal(await tip.innerText(), 'Zoomen en vergelijken');
            await page.keyboard.press('Escape');
            await tip.waitFor({ state: 'hidden' });
            await page.keyboard.press('Tab');
            await action('view').focus();
            await tip.waitFor();
            await page.keyboard.press('Escape');
            await tip.waitFor({ state: 'hidden' });
            await action('view').click();
            await check(page, action('less'), 'square');
            await check(page, action('fit'), 'link');
            await check(page, action('more'), 'square');
            await check(page, action('compare'), 'square');
            await action('more').click();
            const zoomed = await action('fit').innerText();
            await action('fit').click();
            assert.notEqual(await action('fit').innerText(), zoomed);
            await page.keyboard.press('Escape');
            assert.ok(await action('fit').isHidden());
            assert.ok(await action('view').evaluate((el) => el === document.activeElement));
            await check(page, action('selection'), 'link');
            for (const name of ['undo', 'redo']) await check(page, action(name), 'square');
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
            const toolsBefore = await toolbarPositions(page, '.mb-display, [data-a=settings], [data-command=remove]');
            await page.locator('#mb-current .mb-art').click();
            assert.deepEqual(
                await toolbarPositions(page, '.mb-display, [data-a=settings], [data-command=remove]'),
                toolsBefore,
            );
            const tool = (name) => head.locator('[data-command="' + name + '"]');
            for (const name of ['up', 'down', 'clone']) assert.ok(await tool(name).isHidden());
            await check(page, tool('remove'), 'square');
            await check(page, action('replace'), 'square');
            await check(page, action('settings'), 'square');
            await action('selection').click();
            await parts.first().click();
            await check(page, action('selection'), 'filled');
            assert.ok(await tool('up').isDisabled());
            for (const name of ['up', 'down', 'clone', 'remove']) await check(page, tool(name), 'square');
            await page.locator('#mb-current .mb-cta').click();
            assert.ok(await tool('down').isDisabled());
            await page.locator('#mb-current .mb-copy').click();
            for (const size of [288, 320, 371, 501, 540, 541, 661, 704, 796, width]) {
                await page.setViewportSize({ width: size, height: 1600 });
                assert.ok(await head.evaluate((el) => el.scrollWidth <= el.clientWidth), 'Toolbar at ' + size);
                assert.ok((await head.boundingBox()).height <= (size > 660 ? 64 : 105), 'Toolbar height at ' + size);
            }
            await action('settings').click();
            assert.equal(await action('settings').getAttribute('aria-expanded'), 'true');
            const panel = page.locator('#mb-inspector');
            assert.ok((await panel.boundingBox()).y < (await page.locator('#mb-stage').boundingBox()).y);
            await panel.locator('[name=x]').fill('14');
            await page.keyboard.press('Escape');
            assert.ok(await panel.isHidden());
            assert.equal(await action('settings').getAttribute('aria-expanded'), 'false');
            assert.equal(await page.locator('#mb-current .mb-copy').evaluate((el) => el.style.paddingInline), '');
            await action('settings').click();
            await page.keyboard.press('Escape');
            assert.ok(await panel.isHidden());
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
            await action('view').click();
            await check(page, action('compare'), 'link');
            await action('compare').click();
            await action('view').click();
            await check(page, action('compare'), 'filled');
            await action('view').click();
            await check(page, action('approve'), 'primary');
            await action('view').click();
            await action('compare').click();
            await action('approve').click();
            assert.ok(await action('approve').isDisabled());
            await check(page, action('approve'), 'primary');
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
            await page.setContent(html);
            await testSource(page);
            await page.setContent(html);
            await testColorPicker(page);
            await page.setContent(html);
            await testEditing(page);
            await page.setContent(html);
            await testViewport(page);
            await page.setContent(html);
            await testPageFooter(page, true);
            await page.setContent(html);
            await testPageFooter(page, false);
            await page.close();
        }
    }
    console.log('Preview controls OK (light/dark, mobile/desktop)');
}

function toolbarPositions(page, selector = '.mb-brand, .mb-versions button, .mb-versions .lucide') {
    return page.locator('.mb-head').locator(selector).evaluateAll((nodes) =>
        nodes.map((node) => {
            const { x, y, width, height } = node.getBoundingClientRect();
            return [x, y, width, height];
        }),
    );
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
    const positions = await toolbarPositions(page);
    const stage = await page.locator('#mb-stage').boundingBox();
    await toggle.click();
    assert.deepEqual(await toolbarPositions(page), positions, 'Code moved the toolbar');
    if (page.viewportSize().width <= 660)
        assert.equal((await page.locator('#mb-source').boundingBox()).y, stage.y);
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
    assert.deepEqual(await toolbarPositions(page), positions, 'LESS moved the toolbar');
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
    assert.deepEqual(await toolbarPositions(page), positions, 'Returning to preview moved the toolbar');
}

async function testPageFooter(page, fill) {
    const width = page.viewportSize().width;
    await page.setViewportSize({ width, height: 640 });
    await page.evaluate(({ device, fill }) => {
        document.querySelector('#reference').remove();
        document.querySelector('#mb-preview').toggleAttribute('data-fill', fill);
        const blocks = ['navigation', 'hero', 'destinations', 'trips', 'reviews', 'footer'];
        window.show(2, {}, device, null, blocks.map((type) => ({ id: type, type, settings: {} })));
    }, { device: width < 510 ? 390 : 1280, fill });
    const edges = await page.locator('.mb-shell').evaluate((shell) => {
        const outer = getComputedStyle(shell);
        const stage = getComputedStyle(shell.querySelector('#mb-stage'));
        return [outer.borderWidth, outer.borderRadius, stage.borderBlockStartWidth, stage.borderBlockEndWidth];
    });
    assert.deepEqual(edges, fill ? ['0px', '0px', '1px', '1px'] : ['1px', '16px', '1px', '1px']);

    const scroll = page.locator('#mb-scroll');
    const button = page.locator('#mb-current [data-block=footer] [data-part=cta]');
    await button.waitFor();
    await scroll.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    const geometry = () => scroll.evaluate((el) => [el.scrollTop, el.clientHeight, el.closest('#mb-preview').offsetHeight]);
    const before = await geometry();
    assert.ok(before[0] > 0);
    await button.dblclick();
    const editor = page.getByRole('textbox', { name: 'Knop' });
    await editor.waitFor();
    assert.ok(await page.locator('.mb-action').evaluate((el) => el.inert));
    assert.deepEqual(await geometry(), before, 'Opening the footer editor moved the page');
    await editor.press('Escape');
    assert.ok(!(await page.locator('.mb-action').evaluate((el) => el.inert)));
    assert.deepEqual(await geometry(), before, 'Closing the footer editor moved the page');
    await button.dblclick();
    await editor.waitFor();
    await editor.press('Escape');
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
        const positions = await toolbarPositions(page);
        await page.locator('.mb-code-switch').click();
        assert.deepEqual(await toolbarPositions(page), positions, 'Code moved the toolbar in a bounded pane');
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

async function testColorPicker(page) {
    const field = page.locator('[contenteditable][role=textbox]');
    const dialog = page.locator('dialog[data-m3-color-picker]');
    const hex = dialog.locator('[type=text]');
    const open = (key) => page.locator('[data-format=' + key + ']').click();
    const apply = dialog.locator('[data-picker-apply]');
    const undo = page.locator('[data-history=undo]');
    const copy = page.locator('#mb-current .mb-copy');
    await copy.dblclick();
    await field.press('ControlOrMeta+a');
    const original = await field.innerHTML();
    assert.equal(await page.locator('[type=color], [data-palette]').count(), 0);
    await open('color');
    assert.equal(await hex.inputValue(), '#3f524f');
    assert.equal(await dialog.locator('[data-picker-swatches] button').count(), 6);
    const box = await dialog.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= page.viewportSize().width);
    await hex.fill('#123456ff');
    assert.ok(await apply.isDisabled());
    assert.ok(await dialog.getByRole('alert').isVisible());
    await hex.press('Escape');
    assert.ok(await dialog.isHidden());
    assert.equal(await field.innerHTML(), original);
    assert.ok(await undo.isDisabled());
    await open('color');
    const area = dialog.locator('[data-picker-area]');
    await area.click({ position: { x: 90, y: 80 } });
    const first = await hex.inputValue();
    await dialog.locator('[data-picker-thumb]').press('ArrowRight');
    assert.notEqual(await hex.inputValue(), first);
    await hex.fill('ff0000');
    await dialog.locator('[type=range]').press('End');
    assert.equal(await hex.inputValue(), '#ff0000');
    await dialog.locator('[data-picker-swatches] [aria-label=Zon]').click();
    assert.equal(await hex.inputValue(), '#d44525');
    assert.equal(await field.innerHTML(), original);
    await apply.click();
    assert.match(await field.innerHTML(), /color: #d44525/);
    await undo.click();
    assert.equal(await field.innerHTML(), original);
    assert.ok(await undo.isDisabled());
    await page.locator('[data-history=redo]').click();
    await open('background');
    await hex.fill('ABCDEF');
    await hex.press('Enter');
    assert.match(await field.innerHTML(), /color: #d44525; background-color: #abcdef/);
    await open('color');
    assert.equal(await hex.inputValue(), '#d44525');
    await dialog.locator('[data-clear-color]').click();
    assert.doesNotMatch(await field.innerHTML(), /#d44525/);
    assert.match(await field.innerHTML(), /background-color: #abcdef/);
    await field.press('Escape');
}

async function testEditing(page) {
    const field = page.locator('[contenteditable][role=textbox]');
    const title = page.locator('#mb-current .mb-headline');
    const edit = page.getByRole('button', { name: 'Bewerken', exact: true });
    const geometry = () => toolbarPositions(page, '.mb-head, .mb-brand, .mb-brand svg');
    const before = await geometry();
    assert.equal(await page.locator('.mb-edit-actions, .mb-inspector-actions').count(), 0);
    await page.evaluate(() => window.show(2, { accent: 'green' }));
    await title.dblclick();
    assert.deepEqual(await geometry(), before, 'Editing the title moved the toolbar');
    assert.equal(await field.textContent(), 'Japan, op je eigen tempo.');
    await field.fill('Test');
    await page.locator('[data-history=undo]').click();
    assert.equal(await field.textContent(), 'Japan, op je eigen tempo.');
    await page.locator('[data-history=redo]').click();
    assert.equal(await field.textContent(), 'Test');
    await page.locator('[data-history=undo]').click();
    assert.equal(await page.locator('#mb-new').textContent(), 'Versie 2');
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
    await field.press('Enter');
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    assert.ok(await field.evaluate((el) => document.activeElement === el));
    await field.fill('a'.repeat(81));
    assert.equal(await field.getAttribute('aria-invalid'), 'true');
    const copy = page.locator('#mb-current .mb-copy');
    const blank = () => page.locator('#mb-current .mb-content').click({ position: { x: 8, y: 8 } });
    await copy.click();
    assert.equal(await field.count(), 0);
    assert.equal(await copy.getAttribute('aria-pressed'), 'true');
    await blank();
    assert.equal(await copy.getAttribute('aria-pressed'), 'false');
    await title.dblclick();
    assert.equal(await field.textContent(), 'a'.repeat(81));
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
        assert.deepEqual(await geometry(), before, 'Editing ' + part + ' moved the toolbar');
        await field.fill(value);
        await field.blur();
        await field.waitFor({ state: 'hidden' });
        assert.deepEqual(await geometry(), before, 'Leaving ' + part + ' moved the toolbar');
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
    await blank();
    assert.equal(await field.count(), 0);
    assert.match(await page.locator('#mb-feedback').innerText(), /gewijzigd/);
    assert.equal((await title.innerText()).trim(), 'Via de chat');
    for (let i = 0; i < 2; i++) {
        await title.dblclick();
        assert.equal(await field.textContent(), 'Mijn concept');
        await field.blur();
        assert.equal((await title.innerText()).trim(), 'Via de chat');
    }
    await title.dblclick();
    await field.press('Escape');
    await title.dblclick();
    assert.equal(await field.textContent(), 'Via de chat');
    await field.fill('Japan in de lente');
    await blank();
    assert.equal(await field.count(), 0);
    assert.equal(await title.getAttribute('aria-pressed'), 'false');
    assert.equal((await title.innerText()).trim(), 'Japan in de lente');
    await title.dblclick();
    await field.fill('Via Tab');
    await field.press('Tab');
    assert.ok(await copy.evaluate((el) => el === document.activeElement));
    assert.equal(await copy.getAttribute('aria-pressed'), 'true');
    assert.equal((await title.innerText()).trim(), 'Via Tab');
    await title.dblclick();
    await field.fill('Rotterdam, op je eigen tempo.');
    await page.evaluate(() => window.show(10, { title: 'Via Tab', accent: 'green' }));
    await blank();
    await field.waitFor({ state: 'hidden' });
    assert.equal(await title.locator('span').innerText(), 'Rotterdam, op je');
    assert.equal(await title.locator('em').innerText(), 'eigen tempo.');
    assert.equal(await title.evaluate((el) => getComputedStyle(el.firstChild).color), 'rgb(17, 102, 71)');
    await page.locator('[data-a=undo]').click();
    assert.equal((await title.innerText()).trim(), 'Via Tab');
}
