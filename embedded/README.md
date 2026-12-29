# Mach3UI Embedded

A standalone document kit for Mach3 embeds (M3-221). It uses native HTML, CSS and ES modules. No service provider, Livewire, Blade runtime, Flux, remote fonts or bundler required. The PHP helper emits trusted local assets. Load it once per document.

The host selects `light` or `dark` with `data-theme` on the document element. Missing or unknown values follow the browser preference. Embedded uses its own Flux Neutral palette and system font, independent of host color and font variables. Controls are black in light mode and white in dark mode. Original product artwork and destructive actions keep their own colors.

```php
<?php use Mach3Builders\Embedded\Ui; ?>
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
const input = field({ label: 'Naam', placeholder: 'Naam' });
document.querySelector('.content').append(input, button('Wissen', () => { input.value = ''; }));
</script>
</body>
```

## Adding a component

Keep each component in `components/<name>/`. The HTML is the source of the markup.
Use a sibling CSS file for component styling and JavaScript only for behavior.
Shared values, themes and layout live in `styles/`. Use Ui::workspace for the initial panel and optional product launcher.
The consumer supplies screen order, copy, callbacks and data.

## Standalone pages

Ui::page renders one complete HTML document including the brand header and optional
badge. Supply a package-generated body with Ui::copyField, Ui::codeForm or
Ui::postActions. Only the copy field page loads JavaScript. Form actions are
root-relative paths. The caller supplies all hidden fields (including CSRF and
method overrides), error text and labels. Keep permissions, tokens and form
processing in the consuming application. All values are plain text.

For an embedded application the host still owns its protocol wrapper. Include
Ui::styles in the head, Ui::workspace once and Ui::module before application code.
The workspace already contains the templates and sprite. Use setFullscreen,
confirmedHeading and confirmationPrompt for presentation and focus the returned
heading after mounting it.

## Template conventions

- For browser components, start the HTML file with `<template id="m3-<name>">`.
  Use `component("name")` for one root, or `fragment("name")` for several.
  The helpers clone the native template and fill `data-icon` slots from the local Lucide sprite.
  Include `Ui::templates()` and `Ui::sprite()` once before the module.
- For server components such as product cards, keep the HTML fragment in the same folder
  and bind its named slots in a public method of `src/Ui.php`. Escape every dynamic label.
  Only use trusted package markup for HTML slots.
- Local CSS and JS files are collected by filename in one document. Keep scripts as
  function definitions without top-level calls, external imports or inline handlers.
  The document needs no network to render. Use only the bundled Lucide icons (M3-213).
  All icons stay muted gray. The two inverse surfaces use a different gray for contrast.

All selectors are scoped to the opted-in body. Keep application messages and domain logic in the consumer. Use text labels and callbacks, never build executable strings from tool data. Only the package's own markup, CSS and module source should be inlined raw.

- Ui::productCard(product, label, badge) emits a button or, with a badge, a non-interactive tile. Place tiles in .products. Call Ui::sprite() once before using icons. The bundled Lucide subset includes its license (M3-213).
- The module exports component, icon, button, bindAction, field, numberGroup, radioCard, checkboxCard, choiceCards, setInvalid, stepPager, definition, reviewRow and disclosure. Async button callbacks show a fixed-size spinner until settlement. Buttons support primary, danger, link and neutral styles.
- Pass choiceCards an accessible label, string [id, label] pairs in options, a unique idPrefix and optional descriptions, glyphs, searchLabel and emptyLabel. With onSelect it acts immediately. Without it, read values() on submit. Use many and exclusiveValues for checkboxes. Insert the returned fragment once. Keep the box for validation.
- stepPager takes items with caption, label and display, an index, localized label and labels, listId, container and onSelect/onReturn/onResize callbacks. Keep the container and the returned nav together when restoring a draft.
- Use definition rows in a dl.recap and reviewRow in .review. Bind onResize to disclosure when the host needs resize notifications.

## Distribution

Run composer test here and the regular Composer tests in the parent project independently. For the optional browser checks, make playwright-core available to Node, install its matching Chrome for Testing and run `sh tests/browser.sh` from this directory. The test uses chromium.executablePath() and an isolated profile. Run composer pack with ext-zip to package only the manifest, docs, PHP helper and browser assets. Copy the generated zip to the consuming application's Composer artifact directory and update only mach3builders/mach3ui-embedded. Bump the embedded manifest version on every release and keep published archives immutable. No package registry or sibling checkout is required on the application server. The parent package and its version remain independent.
