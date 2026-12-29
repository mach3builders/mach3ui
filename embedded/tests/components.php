<?php

declare(strict_types=1);

use Mach3Builders\Embedded\Ui;

require __DIR__.'/../src/Ui.php';

function check(bool $valid, string $test): void
{
    if (! $valid) {
        throw new RuntimeException($test);
    }
}

$assets = Ui::module().Ui::styles().Ui::templates();
check(! preg_match('~</(script|style)|@import|\bfetch\(|createMcpApp|blocks_start_intake|Livewire~i', $assets), 'Standalone inline assets');
check(str_contains(Ui::styles(), 'light-dark(#000, #fff)'), 'Neutral accent');
check(! preg_match('~var\(\s*--(?:color|font)-~', Ui::styles()), 'No host color or font tokens');
$templates = Ui::templates();
preg_match_all('/<template id="m3-([a-z-]+)">/', $templates, $matches);
check(count($matches[1]) === count(array_unique($matches[1])), 'Unique template names');
foreach (['radio-card', 'checkbox-card', 'button', 'navigation', 'review-row', 'input', 'textarea', 'accordion'] as $name) {
    check(in_array($name, $matches[1], true), "Template $name");
}
check(! str_contains($templates, '{{') && ! str_contains(Ui::module(), 'innerHTML'), 'No unresolved or unsafe slots');
check(str_contains(Ui::loadingStatus('<img>'), '&lt;img&gt;'), 'Safe loading message');
foreach (['builders', 'blocks', 'cart', 'traffic', 'agent'] as $name) {
    $html = Ui::productCard($name, '<script>', '<img>');
    check(substr_count($html, '<svg') === 2, 'Wordmark pair');
    check(! str_contains($html, '<button') && str_contains($html, '&lt;script&gt;') && str_contains($html, '&lt;img&gt;'), 'Safe informational tile');
}
check(str_starts_with(Ui::productCard('blocks', 'Open'), '<button type="button"'), 'Action card');
check(str_starts_with(Ui::favicon(), "\x89PNG"), 'PNG');
$sprite = Ui::sprite();
preg_match_all('/data-icon="([^"]+)"/', $templates, $icons);
foreach (array_unique([...$icons[1], 'check', 'arrow-right', 'loader-circle', 'house', 'circle-x', 'chevron-right', 'chevron-down']) as $icon) {
    check(str_contains($sprite, 'id="lucide-'.$icon.'"') && str_contains(Ui::icon($icon), '#lucide-'.$icon.'"'), $icon);
}
foreach (['wordmark', 'icon'] as $method) {
    try {
        Ui::$method('../bad"');
        throw new RuntimeException('Unexpected dynamic asset');
    } catch (InvalidArgumentException) {
    }
}
echo "Embedded components OK\n";
