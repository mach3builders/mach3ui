import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, watch } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { generate } from './generate.mjs';
import { testPreview } from './preview.mjs';
import { testScreens } from './screens.mjs';
import { compare } from './compare.mjs';

process.chdir(fileURLToPath(new URL('../../', import.meta.url)));
const buildDir = resolve('embedded/build');
const report = buildDir + '/comparison';
const dev = process.argv.includes('--watch');
const check = process.argv.includes('--check');
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
mkdirSync(report, { recursive: true });

function publish(dir) {
    run('php', ['pack.php'], { cwd: dir });
    const { version } = JSON.parse(readFileSync(dir + '/composer.json'));
    const file = 'mach3ui-embedded-' + version + '.zip';
    const candidate = dir + '/build/' + file;
    const target = buildDir + '/' + file;
    if (existsSync(target)) {
        if (!readFileSync(target).equals(readFileSync(candidate)))
            throw Error(file + ' already exists with different content. Increment the version.');
    } else {
        linkSync(candidate, target);
    }
    console.log('Verified package: ' + target);
}

async function build() {
    const dir = mkdtempSync(buildDir + '/candidate-');
    try {
        for (const name of [
            'assets',
            'src',
            'components',
            'styles',
            'tests',
            'LICENSE.md',
            'README.md',
            'composer.json',
            'pack.php',
        ]) {
            cpSync('embedded/' + name, dir + '/' + name, { recursive: true });
        }
        const file = dir + '/flux.json';
        run('php', ['vendor/bin/pest', '--compact', '--colors=never', 'embedded/tooling/ReferenceTest.php'], {
            env: { ...process.env, M3_REFERENCE_FILE: file },
        });
        const reference = JSON.parse(readFileSync(file));
        const executablePath = chromium.executablePath();
        assert.match(executablePath, /Google Chrome for Testing$|chrome-(?:linux64|win64)[\\/]chrome(?:\.exe)?$/);
        const browser = await chromium.launch({ executablePath });
        try {
            const page = await browser.newPage();
            const css = await generate(page, reference.html, dir);
            await page.close();
            run('php', ['tests/components.php'], { cwd: dir });
            await testPreview(browser, dir);
            await testScreens(browser, dir, report);
            await compare(browser, reference, css, dir, report);
        } finally {
            await browser.close();
        }
        run('node', ['tests/browser.cjs'], { cwd: dir });
        if (!dev && !check) publish(dir);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

if (dev) {
    let timer,
        running = false,
        pending = false;
    async function rebuild() {
        if (running) {
            pending = true;
            return;
        }
        running = true;
        do {
            pending = false;
            // Restart the compiler so edits to the generator itself are picked up.
            await new Promise((resolve) => {
                const child = spawn(process.execPath, [process.argv[1], '--check'], { stdio: 'inherit' });
                child.on('error', console.error);
                child.on('close', resolve);
            });
        } while (pending);
        running = false;
    }
    for (const path of [
        'embedded',
        'resources/css/flux',
        'resources/views',
        'vendor/livewire',
        'composer.lock',
        'package-lock.json',
    ]) {
        if (existsSync(path))
            watch(path, { recursive: true }, (_, file) => {
                if (path === 'embedded' && /^(build|vendor)(\/|$)/.test(file)) return;
                clearTimeout(timer);
                timer = setTimeout(rebuild, 300);
            });
    }
    await rebuild();
} else {
    await build();
}
