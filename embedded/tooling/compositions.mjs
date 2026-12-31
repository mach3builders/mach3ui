import assert from 'node:assert/strict';
import { copyFileSync, writeFileSync } from 'node:fs';

const card = (tag, count) => [tag, ...Array(count).fill('div')];
export const structures = {
    picker: [
        'ui-color-picker', 'button', 'div', 'div', 'span', 'span', 'span', 'span', 'dialog',
        'div', 'div', 'div', 'div', 'div', 'ui-slider', 'div', 'div', 'div', 'div', 'div',
        'div', 'input', 'input', 'div', 'button',
    ],
    radio: card('ui-radio', 6),
    simple: card('ui-radio', 5),
    checkbox: card('ui-checkbox', 5),
    checkSimple: card('ui-checkbox', 4),
    input: ['div', 'input'],
    number: ['div', 'input'],
    code: ['div', 'input'],
    accordion: ['ui-disclosure-group', 'ui-disclosure', 'button', 'span', 'div', 'div'],
    logo: ['div', 'img', 'img'],
};

// The native DOM remains the public API, including field() returning an actual
// input. Map installed utilities onto its slots without shipping framework code.
export function compositions(n, apply, base) {
    for (const name of ['number', 'code'])
        assert.deepEqual(n[name][1], n.input[1], 'Split input styles for ' + name);
    const rules = [];
    const use = (selector, classes, reset = '') => rules.push(apply(selector, classes, reset));
    use('button[data-m3-button].link:not(.answers)', n.ghost[0], base);
    use('button[data-m3-button].link:where([data-square]):not(.answers)', n.squareGhost[0], base);
    use('button[data-m3-button].filled', n.filled[0], base);
    use('button[data-m3-button].link:where([data-m3-toggle]):is([aria-pressed="true"], [aria-selected="true"])', n.filled[0], base);
    use('select[data-m3-button].filled', n.filled[0], base);
    // Use Flux's custom layout with an icon trigger. Embedded manages the
    // dialog position in its iframe and uses native hue and hex inputs.
    const picker = 'dialog[data-m3-color-picker]';
    use(picker, n.picker[8].filter((c) => !c.startsWith('max-sm:')));
    use(picker + ' [data-picker-area]', n.picker[9]);
    use(picker + ' [data-picker-thumb]', n.picker[13]);
    use(picker + ' [type=range]', n.picker[16]);
    use(picker + ' [type=text]', n.picker[22]);
    use(picker + ' [data-picker-swatches]', n.picker[23].filter((c) => !c.startsWith('grid-cols-')));
    use(picker + ' [data-picker-swatches] button', n.picker[24]);
    use('input:not(.choice-input,[type=hidden]):not(:where([data-m3-color-picker] *))', n.input[1]);
    use('textarea', n.textarea[0]);
    use(':is(.field-group,form)', n.field[0]);
    use(
        ':is(.coords label,.copy-field)',
        n.field[0].filter((c) => !c.endsWith('block')),
    );
    assert.deepEqual(n.choices[0], n.multiple[0], 'Split group layout when styles diverge');
    // Keep the responsive grid while deriving the gap from the cards group.
    use(
        ':is(.choices, .coords, .copy-field)',
        n.choices[0].filter((c) => c !== 'flex'),
    );
    use(
        '.lucide:not(.choice-mark *, .choice-icon, .past *, .product-card *, .assignment *, .answers *, h2 *, button *, .lucide-loader-circle)',
        n.icon[0],
    );
    use(
        '.content > .lucide-loader-circle',
        n.spinner[0].filter((c) => !c.startsWith('animate-')),
    );
    use('h2', n.heading[0]);
    use(
        '.launcher h1',
        n.title[0].filter((c) => !c.startsWith('text-4xl')),
    );
    use('.coords label > span', n.label[0]);
    use('p:not([role=alert])', n.text[0]);
    use('.choice-description:not([data-m3-text] > *)', n.description[0]);
    use('small:not(.badge,.choice-description)', n.caption[0]);
    use('[role=alert]', n.error[0]);
    use('.badge', n.badge[0]);
    use('.assignment summary', n.accordion[2], base);
    use('.assignment summary > span', n.accordion[3]);
    use('.assignment > :not(summary)', n.accordion[5]);
    use('.wordmark', n.logo[0]);
    use(
        '.wordmark:not(.launcher > .wordmark, .product-card *, .standalone *, header *)',
        n.logo[1].filter((c) => c.startsWith('h-')),
    );
    use(':is(.pair [data-value], .recap dd, .past [data-answer])', n.value[0]);

    // M3-221 compositions retain their responsive tracks, spacing and neutral
    // backgrounds. Use Flux's surfaces without the ornamental mask gradient.
    const surface = n.card[0].filter((c) => !c.includes('after:') && !c.includes('bg-transparent'));
    use(':is(main.panel, .recap, .product-card, .history)', surface);
    const compact = n.compact[0].filter((c) => !/^h-|^p[se]-|^gap-|inline-flex|whitespace/.test(c));
    use('.step-nav button.link', compact);
    use(
        '.step-nav .answers',
        n.compact[0].filter((c) => /^text-xs|font-medium/.test(c)),
    );
    use(
        '.past',
        n.ghost[0].filter((c) => c.includes('hover:') || c.startsWith('text-') || c.startsWith('dark:text-')),
    );
    use(
        'button.choice-card',
        n.radio[0].filter(
            (c) =>
                !c.includes('checked') &&
                !c.includes('indicator') &&
                !c.includes('disabled') &&
                !['flex', 'flex-1', 'justify-start'].includes(c),
        ),
    );
    // Match the first line of the label for both icons and the five-row scroll limit.
    use('button.choice-card', n.value[0].filter((c) => c.includes('text-sm')));
    use('button.choice-card [data-label]', n.value[0]);
    use(
        ':is(.row, .review, .field-group)',
        n.text[0].filter((c) => c.includes('text-sm')),
    );
    // Resolve dark mode on the footer before targeting its pseudo-element.
    const separator = n.separator[0].map((c) =>
        c.startsWith('dark:') ? 'dark:before:' + c.slice(5) : 'before:' + c,
    );
    use('footer', ['before:absolute', 'before:top-0', 'before:start-0', ...separator]);
    return rules;
}

// Each entry owns the native parts not represented by a standalone Flux
// control. Keep the existing PHP slots, label associations and icon references.
export function compileComponents(dir) {
    for (const name of ['radio-card', 'badge', 'textarea']) {
        writeFileSync(dir + '/components/' + name + '/' + name + '.css', '/* Compiled in generated/flux.css */\n');
    }
    for (const name of ['input', 'error', 'accordion', 'choice-card', 'button']) {
        copyFileSync(
            'embedded/tooling/native/' + name + '.css',
            dir + '/components/' + name + '/' + name + '.css',
        );
    }
}
