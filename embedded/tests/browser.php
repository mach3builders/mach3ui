<?php

declare(strict_types=1);

use Mach3Builders\Embedded\Ui;

require __DIR__.'/../src/Ui.php';
?>
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<style><?= Ui::styles() ?></style>
<body data-mach3-ui>
<?= Ui::sprite() ?>
<?= Ui::templates() ?>
<main class="panel">
    <?= Ui::wordmark('blocks') ?>
    <div class="content"></div>
</main>
<script type="module">
<?= Ui::module() ?>
const host = document.querySelector('.content');
const check = (condition, name) => { if (!condition) throw new Error(name) };
try {
    const options = [['a','Alpha'], ['b','Beta'], ['none','None']];
    const radio = choiceCards({label:'Single', options, value:'a'});
    const many = choiceCards({
        label:'Multiple', options, many:true, searchLabel:'Filter', emptyLabel:'No match',
        exclusiveValues:['none'],
    });
    let finish, calls = 0;
    const save = button('Save', () => new Promise(resolve => { calls++; finish = resolve }), 'primary');
    host.append(radio.fragment, many.fragment, save);
    check(radio.box.querySelectorAll('input[type=radio]').length === 3, 'native radio');
    check(many.box.querySelectorAll('input[type=checkbox]').length === 3, 'native checkbox');
    const select = (group, id) => group.box.querySelector('[data-value="'+id+'"]').click();
    select(radio, 'b');
    check(radio.values().join() === 'b', 'radio replacement');
    select(many,'a'); select(many,'b');
    check(many.values().join() === 'a,b', 'multiple');
    select(many,'none');
    check(many.values().join() === 'none', 'exclusive');
    select(many,'b');
    check(many.values().join() === 'b', 'replace exclusive');
    const filter = host.querySelector('[inputmode=search]');
    filter.value = 'ALP';
    filter.dispatchEvent(new Event('input'));
    check(many.box.querySelectorAll('.choice-card:not([hidden])').length === 1 && many.values()[0] === 'b', 'filter');
    const panel = document.querySelector('main');
    const palette = () => [...document.querySelectorAll('main, main *')].map(element => {
        const style = getComputedStyle(element);
        return [style.backgroundColor, style.color, style.borderColor, style.fontFamily].join('|');
    }).join('\n');
    const root = document.documentElement;
    for (const [theme, rgb] of [['dark','rgb(255, 255, 255)'], ['light','rgb(0, 0, 0)']]) {
        root.dataset.theme = theme;
        const expected = palette();
        root.style.cssText = `
            --color-background-primary: hotpink;
            --color-text-primary: red;
            --color-text-secondary: lime;
            --color-border-tertiary: blue;
            --font-sans: monospace;
            color-scheme: ${theme === 'light' ? 'dark' : 'light'};
        `;
        document.body.style.fontFamily = 'monospace';
        document.body.style.color = 'lime';
        check(palette() === expected, 'host styles ignored in '+theme);
        const style = getComputedStyle(panel);
        check(style.colorScheme === theme, 'explicit theme '+theme);
        check(style.backgroundColor === (theme === 'dark' ? 'rgb(38, 38, 38)' : 'rgb(255, 255, 255)'), 'panel '+theme);
        document.body.removeAttribute('style');
        root.removeAttribute('style');
        for (const product of ['builders','blocks','cart','traffic','agent']) {
            host.dataset.product = product;
            check(getComputedStyle(save).backgroundColor === rgb, 'button '+product+' '+theme);
            for (const group of [radio, many]) {
                const mark = group.box.querySelector('.choice-input:checked + .choice-mark');
                check(getComputedStyle(mark).backgroundColor === rgb, 'selection '+product+' '+theme);
            }
        }
        check(host.querySelectorAll('.choice-input:not(:checked) + .choice-mark').length === 4, 'unselected items');
        for (const mark of host.querySelectorAll('.choice-input:not(:checked) + .choice-mark'))
            check(getComputedStyle(mark).backgroundColor !== rgb, 'unselected mark');
        const tick = many.box.querySelector('input:checked + .choice-mark .lucide');
        check(getComputedStyle(tick).color === (theme === 'light' ? 'rgb(163, 163, 163)' : 'rgb(115, 115, 115)'), 'muted check');
        check(document.documentElement.scrollWidth <= innerWidth, 'overflow');
    }
    const size = () => [save.offsetWidth, save.offsetHeight].join();
    const before = size();
    save.click(); save.click();
    check(calls === 1 && size() === before && save.querySelector('.lucide-loader-circle'), 'pending submit');
    finish();
    await Promise.resolve();
    check(!save.hasAttribute('aria-busy') && size() === before && !save.querySelector('svg'), 'restored submit');
    const input = field({label:'Text'});
    check(input.placeholder === '', 'optional placeholder');
    const alert = component('error', 'Required');
    alert.id = 'error';
    setInvalid(input, alert);
    check(input.getAttribute('aria-describedby') === alert.id, 'field error');
    setInvalid(input, null);
    check(!input.hasAttribute('aria-invalid'), 'cleared error');
    const group = numberGroup([{name:'Width', min:1, value:0}]);
    check(!group.group.querySelector('input').checkValidity() && group.values()[0] === 0, 'numeric bounds');
    const more = disclosure('More', reviewRow('Name','<b>Label</b>'));
    host.append(more);
    more.querySelector('summary').click();
    check(more.open && !more.querySelector('b'), 'text-only details');
    let selected;
    const pager = stepPager({
        items: [{label:'Question', caption:'Q1', display:'Answer'}], label:'Q2', listId:'history',
        labels:{navigation:'Questions', previous:'Back', current:'Current', history:'History'},
        container:host, onSelect: i => { selected = i }, onReturn: () => {},
    });
    host.prepend(pager);
    const toggle = pager.querySelector('.answers');
    const press = (element, key) => element.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true}));
    press(toggle, 'ArrowDown');
    check(document.activeElement.matches('.past') && toggle.getAttribute('aria-expanded') === 'true', 'open history');
    press(document.activeElement, 'Escape');
    check(document.activeElement === toggle && host.querySelector('ol').hidden, 'close history');
    pager.querySelector('.back').click();
    check(selected === 0 && pager.querySelector('.resume').disabled, 'previous question');
    const immediate = choiceCards({label:'Open', options, glyphs:{a:'globe'}, onSelect: () => {}});
    host.append(immediate.fragment);
    const allIcons = [...document.querySelectorAll('svg.lucide')];
    check(allIcons.length >= 10, 'icons rendered');
    for (const svg of allIcons) {
        const ref = svg.querySelector('use').getAttribute('href');
        check(document.querySelector(ref)?.localName === 'symbol', ref);
        const style = getComputedStyle(svg);
        check(['rgb(115, 115, 115)', 'rgb(163, 163, 163)'].includes(style.color), 'icon tone');
        check(style.transitionDuration === '0s', 'no transitions');
    }
    check(!host.querySelector('[data-icon]'), 'all icon slots filled');
    document.body.replaceChildren('PASS');
} catch (error) {
    document.body.replaceChildren('FAIL ' + error.message);
}
</script>
</body></html>
