import { compositions, compileComponents, structures } from './compositions.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { compile } from '@tailwindcss/node';
import postcss from 'postcss';

// Browser DOM parsing also decodes Blade's HTML entities in arbitrary variants.
function extract({ html, source }) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const root = doc.body.firstElementChild;
    // SVGs are supplied by the local Lucide sprite, not by the framework.
    const elements = [root, ...root.querySelectorAll(':not(svg, svg *)')];
    const result = { tags: elements.map((el) => el.localName), classes: elements.map((el) => [...el.classList]) };
    if (!source) return result;

    // Retain the component's native input, slot and accessible markup. Recreate
    // only the layout of the installed view. Never copy directives or user data.
    const template = new DOMParser().parseFromString(source, 'text/html').querySelector('template');
    const native = template.content.firstElementChild;
    if (root.matches('button[data-flux-button]')) {
        native.setAttribute('data-m3-button', '');
    } else {
        const kind = root.localName.slice(3);
        const [card, indicator] = elements;
        const dot = kind === 'radio' ? indicator.firstElementChild : null;
        const [body, text, heading, description] = elements.slice(-4);
        if (
            !card.matches('ui-radio[data-flux-radio-cards],ui-checkbox[data-flux-checkbox-cards]') ||
            !indicator.matches('[data-flux-radio-indicator],[data-flux-checkbox-indicator]') ||
            (dot && dot.parentElement !== indicator) ||
            body.parentElement !== card ||
            text.parentElement !== body ||
            !heading.matches('[data-flux-heading]') ||
            heading.parentElement !== text ||
            !description.matches('[data-flux-subheading]') ||
            description.parentElement !== text
        ) {
            throw Error('Unsupported Flux card structure');
        }
        native.setAttribute('data-m3-' + kind, '');
        const mark = native.querySelector('.choice-mark');
        mark.setAttribute('data-m3-indicator', '');
        const slot = native.querySelector('[data-label]');
        const convert = (node) => {
            if (node === heading) return slot;
            const span = doc.createElement('span');
            span.setAttribute(node === dot ? 'data-m3-dot' : node === body ? 'data-m3-body' : 'data-m3-text', '');
            for (const child of node.children) {
                if (child !== description) span.append(convert(child));
            }
            return span;
        };
        if (dot) mark.append(convert(dot));
        const location = doc.createComment('label slot');
        slot.before(location);
        location.replaceWith(convert(body));
    }
    result.template = template.outerHTML;
    return result;
}

const palette = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
    .map((n) => `--color-zinc-${n}: var(--color-neutral-${n});`)
    .join('\n');

const theme = `@theme {
    ${palette}
    --color-zinc-850: #333;
    --color-accent: light-dark(#000, #fff);
    --color-accent-content: light-dark(#000, #fff);
    --color-accent-foreground: light-dark(#fff, #000);
}`;

const options = {
    base: process.cwd(),
    onDependency() {},
    customCssResolver: (id) => (id === 'flux.css' ? resolve('vendor/livewire/flux/dist/flux.css') : undefined),
};

const scope = 'body[data-mach3-ui]';
const radio = 'label[data-m3-radio]';
const checkbox = 'label[data-m3-checkbox]';
const button = 'button[data-m3-button]';

function apply(selector, classes, reset = '') {
    // Drop variants targeting Flux-only parent elements and flags.
    // Embedded has no sidebar, button groups or tri-state selections.
    const utilities = classes
        .filter((name) => !name.includes('data-flux-') || /indicator|subheading/.test(name))
        // The native controls have a scoped reset. Restore normal specificity
        // for the title and description utilities which would otherwise lose to it.
        .filter((name) => !name.startsWith('group/') && !name.includes('data-indeterminate'))
        .map((name) => name.replace('[:where(&)]:', ''))
        .join(' ');
    assert.ok(utilities, 'No supported Flux utilities for ' + selector);
    return `${scope} ${selector} { ${reset} @apply ${utilities}; }\n`;
}

async function nativeCss(nodes) {
    const base =
        'all: unset; box-sizing: border-box; border: 0 solid; font-family: Mach3EmbeddedInter, sans-serif;';
    const rules = [
        apply(button + '.primary', nodes.primary[0], base),
        apply(button + '.danger', nodes.danger[0], base),
        apply(button + ':not(.primary, .danger, .link, .filled)', nodes.outline[0], base),
    ];
    const parts = [
        '',
        ' [data-m3-indicator]',
        ' [data-m3-dot]',
        ' [data-m3-body]',
        ' [data-m3-text]',
        ' [data-label]',
        ' .choice-description',
    ];
    assert.equal(nodes.radio.length, parts.length);
    nodes.radio.forEach((classes, i) => {
        rules.push(apply(radio + parts[i], classes, base + 'display:block;'));
    });

    const checkParts = parts.filter((part) => part !== ' [data-m3-dot]');
    assert.equal(nodes.checkbox.length, checkParts.length);
    nodes.checkbox.forEach((classes, i) =>
        rules.push(apply(checkbox + checkParts[i], classes, base + 'display:block;')),
    );
    rules.push(...compositions(nodes, apply, base));

    const compiler = await compile(
        `@import "tailwindcss/theme.css";
        ${theme}
        @custom-variant dark {
            &:where(:root[data-theme="dark"] *) { @slot; }
            @media (prefers-color-scheme: dark) {
                &:where(:root:not([data-theme="light"], [data-theme="dark"]) *) { @slot; }
            }
        }
        ${rules.join('\n')}`,
        options,
    );

    const root = postcss.parse(compiler.build([]));
    root.walkRules((rule) => {
        // Only selectors change. Let Tailwind resolve all variants, including
        // combinations of hover, disabled and checked, before adapting them.
        rule.selector = rule.selector
            .replaceAll(':root, :host', scope)
            .replaceAll('ui-radio', radio)
            .replaceAll('ui-checkbox', checkbox)
            .replaceAll('[data-flux-checkbox-indicator]', '[data-m3-indicator]')
            .replaceAll('[data-invalid]', '[aria-invalid="true"]')
            .replaceAll('[data-checked]', ':has(> input:checked)')
            .replaceAll('[disabled]', ':has(> input:disabled)')
            .replaceAll('[data-flux-radio-indicator]', '[data-m3-indicator]')
            .replaceAll('[data-flux-subheading]', '.choice-description')
            .replaceAll('>div', '>span');
        // Keep the official height for single lines but allow wrapped actions.
        if (rule.selector.startsWith(scope + ' ' + button)) {
            rule.each((decl) => {
                if (decl.prop === 'height') decl.prop = 'min-height';
            });
        }
        if (rule.selector.startsWith('*, ::before')) {
            rule.selector = ':where(body[data-mach3-ui], body[data-mach3-ui] *)';
        }
    });
    return root.toString().replaceAll(/--(color|font|spacing|radius|text|tw|haze)(?=[-):, ])/g, '--m3-$1');
}

export async function generate(page, html, dir) {
    const nodes = {};
    const templates = { primary: 'button', radio: 'radio-card', checkbox: 'checkbox-card' };
    for (const [name, markup] of Object.entries(html)) {
        const component = templates[name];
        const path = component && dir + '/components/' + component + '/' + component + '.html';
        const { tags, classes, template } = await page.evaluate(extract, {
            html: markup,
            source: path && readFileSync(path, 'utf8'),
        });
        if (path) writeFileSync(path, template + '\n');
        if (structures[name]) assert.deepEqual(tags, structures[name], 'Flux structure changed for ' + name);
        else assert.equal(tags.length, 1, 'Unexpected structure for ' + name);
        nodes[name] = classes;
    }
    const compiler = await compile(
        `@import "tailwindcss";
        @import "./resources/css/flux/ui.css";
        @custom-variant dark (&:where(.dark, .dark *));
        ${theme}
        .dark { --color-accent:white; --color-accent-content:white; --color-accent-foreground:black; }
        body { font-family: var(--font-sans); }
        button:focus-visible, ui-radio:focus-visible, ui-checkbox:focus-visible, input:focus, textarea:focus { outline: 2px solid var(--color-accent); outline-offset: 2px; }
    `,
        options,
    );
    const reference = compiler.build(Object.values(nodes).flat(2));
    const inter = 'node_modules/@fontsource-variable/inter';
    const font = readFileSync(inter + '/files/inter-latin-wght-normal.woff2').toString('base64');
    const face = `@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}`;
    copyFileSync(inter + '/LICENSE', dir + '/assets/Inter-LICENSE.txt');
    const css = await nativeCss(nodes);
    assert.doesNotMatch(css, /@apply|@import|ui-radio|ui-checkbox|data-flux-|gradient\(/);
    mkdirSync(dir + '/components/generated');
    writeFileSync(
        dir + '/components/generated/flux.css',
        face.replace('family:Inter', 'family:Mach3EmbeddedInter') + '\n' + css,
    );
    copyFileSync('embedded/tooling/native.css', dir + '/components/generated/native.css');
    compileComponents(dir);
    return face + '\n' + reference;
}
