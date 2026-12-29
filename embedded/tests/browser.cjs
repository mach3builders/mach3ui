const { chromium } = require('playwright-core');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');

async function run() {
    const executablePath = chromium.executablePath();
    assert.match(executablePath, /Google Chrome for Testing$|chrome-(?:linux64|win64)[\\/]chrome(?:\.exe)?$/);
    const html = execFileSync('php', [__dirname + '/browser.php'], { encoding: 'utf8' });
    const browser = await chromium.launch({ executablePath, headless: true });
    try {
        for (const width of [320, 704]) {
            const page = await browser.newPage({ viewport: { width, height: 1000 } });
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.setContent(html);
            assert.deepEqual(errors, []);
            assert.equal(await page.locator('body').innerText(), 'PASS');
            await page.close();
            console.log('Embedded components OK at ' + width + 'px, light and dark');
        }
    } finally {
        await browser.close();
    }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
