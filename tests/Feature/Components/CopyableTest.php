<?php

use Illuminate\Support\Facades\Blade;
use Mach3Builders\Ui\UiServiceProvider;

it('uses the shared Lucide copy action inside native Flux inputs', function () {
    app()->setLocale('nl');

    $html = Blade::render('<flux:input value="Studio" readonly copyable data-copy-focus="confirmation" />');

    expect($html)
        ->toContain('data-copy-focus="confirmation"', 'data-flux-tooltip', 'aria-label="Kopiëren"')
        ->toContain('Kopiëren is niet gelukt.', 'text-green-600 dark:text-green-400')
        ->toContain('stroke="currentColor"', 'm9 14 2 2 4-4')
        ->not->toContain('fluxInputCopyable');
});

it('preserves the small password input without assigning a confirmation field', function () {
    $html = Blade::render('<flux:input type="password" size="sm" value="fixture" readonly viewable copyable />');

    expect($html)
        ->toContain('type="password"', 'aria-label="Copy"', 'data-copyable-copied')
        ->not->toContain('data-copy-focus=');
});

it('leaves normal inputs alone', function () {
    expect(Blade::render('<flux:input />'))->not->toContain('data-copyable-copied');
});

it('publishes the shared copyable partial and icons together', function () {
    $paths = UiServiceProvider::pathsToPublish(UiServiceProvider::class, 'mach3ui-copyable');

    expect($paths)->toHaveCount(1)
        ->and(current($paths))->toBe(resource_path('views/flux'));

    foreach (['input/copyable', 'icon/clipboard', 'icon/clipboard-check'] as $component) {
        expect(array_key_first($paths).'/'.$component.'.blade.php')->toBeFile();
    }
});
