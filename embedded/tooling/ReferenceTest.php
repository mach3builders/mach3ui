<?php

declare(strict_types=1);

namespace Mach3Builders\Ui\Tests\Embedded;

use Composer\InstalledVersions;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ViewErrorBag;
use Mach3Builders\Ui\Tests\TestCase;

final class ReferenceTest extends TestCase
{
    public function test_render_installed_flux_references(): void
    {
        $path = getenv('M3_REFERENCE_FILE');
        $this->assertNotEmpty($path);

        view()->share('errors', new ViewErrorBag);
        $views = [
            'field' => '<flux:field variant="bare" />',
            'choices' => '<flux:radio.group variant="cards" />',
            'multiple' => '<flux:checkbox.group variant="cards" />',
            'icon' => '<flux:icon.check variant="micro" />',
            'spinner' => '<flux:icon.loading variant="mini" />',
            'filled' => '<flux:button variant="filled" size="sm">Desktop</flux:button>',
            'squareGhost' => '<flux:button variant="ghost" size="sm" square>+</flux:button>',
            'ghost' => '<flux:button variant="ghost" size="sm">Annuleren</flux:button>',
            'checkbox' => '<flux:checkbox variant="cards" indicator="start" label="Nieuwe website" description="Start met een ontwerp of je eigen idee." />',
            'checkSimple' => '<flux:checkbox variant="cards" indicator="start" label="Nieuwe website" />',
            'picker' => '<flux:color-picker type="button" with-confirmation><flux:color-picker.area /><flux:color-picker.slider channel="hue" /><flux:color-picker.input /><flux:color-picker.swatches><flux:color-picker.swatch value="#142f30" label="Inkt" /></flux:color-picker.swatches></flux:color-picker>',
            'input' => '<flux:input placeholder="Projectnaam" />',
            'number' => '<flux:input type="number" placeholder="Breedte" />',
            'code' => '<flux:input type="password" placeholder="Code" />',
            'textarea' => '<flux:textarea placeholder="Beschrijving" rows="4" />',
            'heading' => '<flux:heading size="xl" level="2">Nieuwe website</flux:heading>',
            'label' => '<flux:label>Breedte</flux:label>',
            'text' => '<flux:text>Kies een website.</flux:text>',
            'caption' => '<flux:text size="sm">Toelichting</flux:text>',
            'description' => '<flux:description>Extra informatie</flux:description>',
            'error' => '<flux:error message="Vul een naam in." :icon="false" />',
            'badge' => '<flux:badge size="sm">Binnenkort</flux:badge>',
            'accordion' => '<flux:accordion><flux:accordion.item heading="Opdracht">Beschrijving</flux:accordion.item></flux:accordion>',
            'card' => '<flux:card variant="outline">Overzicht</flux:card>',
            'title' => '<flux:heading size="2xl" level="1">Aan de slag</flux:heading>',
            'value' => '<flux:heading>Website</flux:heading>',
            'compact' => '<flux:button variant="ghost" size="xs">Vraag 2</flux:button>',
            'separator' => '<flux:separator />',
            'logo' => '<ui:logo />',
            'primary' => '<flux:button variant="primary">Opslaan</flux:button>',
            'outline' => '<flux:button variant="outline">Terug</flux:button>',
            'danger' => '<flux:button variant="danger">Annuleren</flux:button>',
            'radio' => '<flux:radio variant="cards" indicator="start" label="Nieuwe website" description="Start met een ontwerp of je eigen idee." />',
            'simple' => '<flux:radio variant="cards" indicator="start" label="Nieuwe website" />',
        ];

        $html = [];
        foreach ($views as $name => $source) {
            $html[$name] = trim(Blade::render($source));
            $this->assertStringContainsString('data-flux-', $html[$name]);
        }

        file_put_contents($path, json_encode([
            'version' => InstalledVersions::getPrettyVersion('livewire/flux'),
            'html' => $html,
        ], JSON_THROW_ON_ERROR));
    }
}
