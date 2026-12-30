# Changelog

All notable changes to `mach3ui` will be documented in this file.

## [5.2.0] - 2026-12-30

### Added
- Added Lucide clipboard icons, a native tooltip and success and failure handling to Flux copyable inputs. An explicit `data-copy-focus` target receives focus after a successful copy. Updated M3-102 and M3-104.
- Added Mach3UI Embedded 1.3.0-beta.4 to the repository with standalone HTML components, page templates and light and dark themes. Embedded is distributed separately from the main Composer package.

## [5.1.1] - 2026-11-04

### Added
- Shared Mach3 UI handbook with 221 rules and Laravel Boost project instructions for Claude Code and Codex.
- Fixed light background option for image previews and Dutch package translations for error pages and common actions.

### Changed
- Updated the Mach3UI development skill to reference the shared handbook.
- Image preview modals now handle a dispatched event and manage the selected image internally.
- Updated npm dependencies and rebuilt the CodeMirror bundle. Verified the package with Flux and Flux Pro 2.21.0.

## [5.1.0] - 2026-07-09

### Fixed
- Tailwind `@source` in `resources/css/flux/ui.css` pointed at a non-existent `resources/css/views` (wrong relative depth after the file moved into `css/flux/`). Now points at `resources/views`, so package-only utilities (e.g. `has-[[data-flux-card]]:p-2`) are generated deterministically instead of relying on the app's compiled-view scan.

## [5.0.5] - 2026-06-16

### Added
- `<ui:image-preview>` `dark` prop to render the preview tile on a dark background

## [5.0.4] - 2026-06-13

### Changed
- Rebuilt `code-editor` JS bundle with Vite 8

## [5.0.3] - 2026-06-13

### Changed
- `<ui:layout.main.content>` nav background from `bg-white` to `bg-zinc-100`

## [5.0.2] - 2026-05-05

### Removed
- `<ui:color-picker>` — Flux now ships its own `<flux:color-picker>` component

## [5.0.1] - 2026-04-15

### Fixed
- Definition list layout with long labels

## [5.0.0] - 2026-04-11

### Changed
- Transformed from standalone UI library (67+ components) to Flux companion package
- All components now use `Flux::classes()` instead of `Ui::classes()`
- All components use zinc color palette and `data-flux-*` attributes
- `notify()` Livewire macro now uses `Flux::toast()` instead of custom dispatch
- Renamed `definition-list` to `list` with `variant="definition"`

### Added
- `livewire/flux-pro` as a required dependency

### Removed
- 60+ components replaced by Flux equivalents (button, input, modal, table, etc.)
- `ClassBuilder` — replaced by `Flux::classes()`
- `Ui` class and `Ui` facade
- `@mach3uiScripts` Blade directive — Flux handles dark mode and fonts
- `pluck()` and `wire()` attribute macros
- Translation files (en/nl)
- Custom gray color scale (gray-10 through gray-990)
- JavaScript assets (code-editor, ui.js)
- `mallardduck/blade-lucide-icons` dependency — Flux has its own icon system

## [5.0.0-beta] - 2026-02-05

### Added
- Initial standalone UI library with 65+ components
