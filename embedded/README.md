# Mach3UI Embedded

A standalone document kit for Mach3 embeds (M3-221). It uses native HTML, CSS and ES modules. No service provider, Livewire, Blade runtime, Flux, remote fonts or bundler required. The PHP helper emits trusted local assets. Load it once per document.

The host selects `light` or `dark` with `data-theme` on the document element. Missing or unknown values follow the browser preference. Embedded uses its own Flux Neutral palette and bundled Inter Latin in the generated distribution, independent of host color and font variables. Controls are black in light mode and white in dark mode. Original product artwork and destructive actions keep their own colors.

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

## Colors

Always use the shared Embedded Flux color picker for color selection (M3-221).
Render `Ui::colorPicker()` once alongside the controls and use `openEmbeddedColorPicker(dialog, trigger, options)` from the module.
The trigger has an accessible name and `aria-haspopup="dialog"`. Pass an opaque hex `value`, named hex `swatches`,
localized `labels` (hue, saturation, brightness, hex, palette, invalid, cancel, apply and optional clear) and `onChange`.
The callback receives a lowercase #rrggbb value or null for clear. Dismissal calls only `onCancel`.
An optional AbortSignal closes the picker when the editor is disposed.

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

## Local builds

From the Mach3UI source checkout, install the normal Composer development dependencies
(including access to Flux Pro), Node 24 dependencies with `npm ci`, PHP ext-zip and
the browser with `node node_modules/playwright-core/cli.js install chromium --no-shell`.
All subsequent builds run locally without GitHub, network services or a running Laravel server.

- `npm run embedded:dev` watches components, tooling, views, Flux and theme changes. Open
  `embedded/build/comparison/preview.html` and refresh after the check completes.
- `composer embedded:check` renders the installed Blade views and compares them with the
  native controls. Inspect `embedded/build/comparison/index.html` and `results.json`.
- `composer embedded:build` also creates a versioned Composer ZIP in `embedded/build/`.
  `composer pack` inside `embedded/` uses the same checks. Identical builds reuse the same
  archive. For changed content first increment the version in `embedded/composer.json`.
  No deployment or consumer update is performed.

### Components and references

The isolated build renders the installed Blade views via Testbench. The generator
extracts variant classes, converts the radio and checkbox structures to native slots
and compiles scoped CSS with Tailwind. No Blade runtime, vendor JavaScript or
vendor SVGs are included. The original component folders still work without a build.
The generated package uses `tooling/native/` for the native layout adapters and
`tooling/compositions.mjs` to map the installed styles to the existing public API.

- Compare buttons, checkboxes, radios, inputs, textareas, headings, text, labels,
  descriptions, badges, validation and disclosure states against the rendered
  references at 320 and 704 CSS pixels in light and dark mode. See
  `embedded/build/comparison/index.html`. The reference uses the agreed Neutral
  palette, inverse black/white accent, focus ring, Inter Latin and Lucide glyphs.
  Checked and disabled reference states are set through Flux attributes.
- Inspect screen compositions at `embedded/build/comparison/screens.html`.
  These include product cards and branding, workspace, immediate choices,
  history and navigation, review, summaries, actions, search, numeric fields,
  errors, loading, login, consent and copy feedback. The public interface
  contract (M3-221) keeps its responsive layout, compact controls and original
  artwork. Flux classes supply the underlying control, surface and typography
  styles. M3-213 keeps the local Lucide sprite and muted icons. The screens are
  tested through the actual PHP and JavaScript APIs at 320, 390, 560 and 704 CSS
  pixels in both themes. Layout checks cover spacing between headings, help text,
  answers and actions, plus footer alignment. They have no one-to-one
  Flux screen to compare against.

The build blocks packaging on pixel differences in the reference cases, failed
interaction checks, overflow or missing template coverage. Add a corresponding
screen case for new templates. The test pages run offline in Chrome for Testing
and simulate clipboard success and failure. They do not connect to a provider.

Run `composer test` here for the source components and the regular Composer tests in
the parent project independently. For a release, copy the verified ZIP to the
consumer's Composer artifact directory and update only mach3builders/mach3ui-embedded.
The parent package and its version remain independent.

### Preview source viewer

The isolated Japan demo includes a read-only HTML and LESS viewer. It exports the
selected revision as standalone example markup and scoped LESS, without MCP state,
editor controls or scripts. The inline WebP is visually abbreviated and copied in
full. The call-to-action is a sample button without a destination. These snippets
are not validated Engine output. Real block previews should pass their original
source to the viewer. Only the preview requests clipboard write access. On denial
the selected source remains available for manual copying.

Set `data-fill` on `#mb-preview` in a viewport with a fixed height. The preview
and source viewer scroll independently of their controls. Remove the attribute
for a content-sized inline card and resume host auto-sizing.

Pass a third callback to `createBlockPreview` to enable plain-text editing.
A single click selects for chat. Double-click, press F2, or select **Bewerken**
to edit the title, label, paragraph or button. Leaving the text editor or
the settings panel saves one changed revision. Formatting controls, the color
picker and link input belong to the editor. Enter also commits (Ctrl/Cmd+Enter
for paragraphs). Escape discards the active draft. Undo restores the previous
revision after saving. The callback receives
`{ part, value, device, version, latest }` and returns the confirmed version.
The host must guard the write against stale versions. Incoming changes never
replace an open draft. Selection context includes the complete visible copy.
