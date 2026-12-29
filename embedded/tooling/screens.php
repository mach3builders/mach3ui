<?php

declare(strict_types=1);

use Mach3Builders\Embedded\Ui;

require getcwd().'/src/Ui.php';

$launcher = [
    'product' => 'builders',
    'heading' => 'Waar wil je mee aan de slag?',
    'home' => 'Startscherm',
    'cards' => [
        ['product' => 'blocks', 'label' => 'Website maken of aanpassen'],
        ['product' => 'cart', 'label' => 'Online verkopen', 'badge' => 'Binnenkort'],
        ['product' => 'traffic', 'label' => 'Content maken', 'badge' => 'Binnenkort'],
        ['product' => 'agent', 'label' => 'AI-assistent beheren', 'badge' => 'Binnenkort'],
    ],
];
$style = Ui::styles();
$workspace = Ui::workspace('blocks', 'Mach3Blocks', 'Laden', $launcher);
$module = Ui::module();
$demo = file_get_contents(__DIR__.'/demo.js');
$preview = <<<HTML
<!doctype html>
<html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mach3UI Embedded</title>
<style>$style
#demo {max-width:704px;margin:0 auto 20px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#demo select {font:inherit;font-size:14px;min-height:36px;padding:4px 8px;color:var(--ink);background:var(--paper);border:1px solid var(--line);border-radius:8px}
#demo button {margin-left:auto}
</style>
<body data-mach3-ui class="fullscreen">
<nav id="demo" aria-label="Voorbeeldweergave"><select aria-label="Voorbeeld"></select></nav>
$workspace
<script type="module">
$module
$demo
</script>
</body></html>
HTML;

echo json_encode([
    'preview' => $preview,
    'login' => Ui::page('Test', 'Toegangscode', 'Gebruik je persoonlijke code.',
        Ui::codeForm('/local', ['state' => 'sample'], 'code', 'Code', 24, 'Inloggen', 'Controleer je code.'), 'Test'),
    'consent' => Ui::page('Test', 'Toegang geven?', 'Alleen voor deze test.',
        Ui::postActions([
            ['action' => '/local', 'fields' => ['allow' => 'no'], 'label' => 'Weigeren'],
            ['action' => '/local', 'fields' => ['allow' => 'yes'], 'label' => 'Toestaan', 'primary' => true],
        ])),
    'copy' => Ui::page('Test', 'Koppeling', 'Kopieer dit voorbeeldadres.',
        Ui::copyField('https://mcp-test.mach3builders.nl', 'Adres', 'Kopiëren', 'Gekopieerd', 'Adres gekopieerd', 'Kopieer het geselecteerde adres.')),
    'loading' => '<!doctype html><meta charset="utf-8"><style>'.$style.'</style><body data-mach3-ui>'.Ui::workspace(null, 'Mach3UI', 'Laden').'</body>',
], JSON_THROW_ON_ERROR);
