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
            .'<script>'.Ui::previewModule().'window.show = createBlockPreview(async()=>{}, "test"); show(1, {});</script>';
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
            assert.equal(await page.locator('#mb-preview :is(button,select):not([data-part])').count(), 12);
            await check(page, picker, 'filled');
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
            await page.close();
        }
    }
    console.log('Preview controls OK (light/dark, mobile/desktop)');
}
