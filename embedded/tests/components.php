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
$unsafe = '"><script>alert(1)</script>';
$code = Ui::codeForm('/login', ['_token' => $unsafe], 'code', 'Code', 24, 'Login', $unsafe);
$actions = Ui::postActions([
    ['action' => '/approve', 'fields' => ['token' => $unsafe], 'label' => $unsafe, 'primary' => true],
]);
$copy = Ui::copyField($unsafe, $unsafe, $unsafe, $unsafe, $unsafe, $unsafe);
foreach ([$code, $actions, $copy] as $content) {
    $html = Ui::page($unsafe, $unsafe, $unsafe, $content, $unsafe);
    check(! str_contains($html, $unsafe) && str_contains($html, htmlspecialchars($unsafe)), 'Escaped page content');
    check(! str_contains($html, '{{') && substr_count($html, Ui::styles()) === 1, 'Complete page');
    check(str_contains($html, '<script') === ($content === $copy), 'Only copy pages need scripts');
}
foreach (['//example.org', 'https://example.org', 'javascript:alert(1)', "/\n/other", '/\\example.org'] as $path) {
    try {
        Ui::postActions([['action' => $path, 'fields' => [], 'label' => 'Submit']]);
        throw new RuntimeException('Unexpected form destination');
    } catch (InvalidArgumentException) {
    }
}
$workspace = Ui::workspace('blocks', 'Workspace', $unsafe, [
    'product' => 'builders', 'heading' => $unsafe, 'home' => $unsafe,
    'cards' => [['product' => 'blocks', 'label' => $unsafe]],
]);
check(! str_contains($workspace, $unsafe) && ! str_contains($workspace, '{{'), 'Safe workspace');
check(substr_count($workspace, Ui::sprite()) === 1 && substr_count($workspace, $templates) === 1, 'Single workspace assets');
$demo = Ui::previewDemo();
check(! str_contains($demo, '{{') && substr_count($demo, 'data-part=') === 5, 'Complete preview');
check(str_contains(Ui::previewStyles(), '#mb-preview') && ! str_contains(Ui::styles(), '#mb-preview'), 'Isolated preview styles');
check(! str_contains(Ui::module(), 'createBlockPreview') && str_contains(Ui::previewModule(), 'createBlockPreview'), 'Isolated preview module');
echo "Embedded components OK\n";
