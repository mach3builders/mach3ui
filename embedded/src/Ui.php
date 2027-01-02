<?php

declare(strict_types=1);

namespace Mach3Builders\Embedded;

use InvalidArgumentException;
use RuntimeException;

/** All markup, scripts and styles are local to the embedded document. */
final class Ui
{
    private const PRODUCTS = ['builders', 'blocks', 'cart', 'traffic', 'agent'];

    private static function read(string $path): string
    {
        $contents = file_get_contents(__DIR__.'/../'.$path);

        if ($contents === false) {
            throw new RuntimeException("Missing embedded UI asset: $path");
        }

        return $contents;
    }

    /** The component folders are the registry. No framework discovery or HTTP imports. */
    private static function collect(string $extension): string
    {
        $parts = [];
        foreach (glob(__DIR__.'/../components/*/*.'.$extension) as $path) {
            $source = trim(self::read('components/'.basename(dirname($path)).'/'.basename($path)));
            if ($extension !== 'html' || str_starts_with($source, '<template ')) {
                $parts[] = $source;
            }
        }

        return implode("\n", $parts);
    }

    public static function styles(): string
    {
        return self::read('styles/tokens.css').self::read('styles/theme.css')
            .self::read('styles/base.css').self::read('styles/layout.css').self::collect('css');
    }

    public static function module(): string
    {
        return self::read('src/templates.js').self::collect('js');
    }

    public static function templates(): string
    {
        return self::collect('html');
    }

    /** Only private callers pass trusted markup. Escape text at the public boundary. */
    private static function render(string $file, array $slots): string
    {
        return strtr(trim(self::read("components/$file.html")), $slots);
    }

    public static function favicon(): string
    {
        return self::read('assets/brand/favicon-mach3builders.png');
    }

    private static function icons(): array
    {
        static $icons;

        return $icons ??= json_decode(self::read('assets/lucide/icons.json'), true, flags: JSON_THROW_ON_ERROR);
    }

    public static function sprite(): string
    {
        return self::symbols(self::icons());
    }

    private static function symbols(array $icons): string
    {
        $symbols = '';
        foreach ($icons as $name => $paths) {
            $symbols .= '<symbol id="lucide-'.$name.'" viewBox="0 0 24 24">'.$paths.'</symbol>';
        }

        return self::render('icon/sprite', [
            '{{license}}' => self::read('assets/lucide/LICENSE'),
            '{{symbols}}' => $symbols,
        ]);
    }

    public static function icon(string $name): string
    {
        if (! isset(self::icons()[$name])) {
            throw new InvalidArgumentException('Unknown Lucide icon');
        }

        return self::render('icon/static', ['{{name}}' => $name]);
    }

    public static function homeButton(string $label): string
    {
        return self::render('navigation/home', [
            '{{label}}' => htmlspecialchars($label),
            '{{icon}}' => self::icon('house'),
        ]);
    }

    public static function loadingStatus(string $label): string
    {
        return self::render('spinner/spinner', ['{{label}}' => htmlspecialchars($label)]);
    }

    public static function colorPicker(): string
    {
        return self::render('color-picker/color-picker', []);
    }

    /** Load the isolated sample only when explicitly requested by a test host. */
    public static function previewDemo(): string
    {
        $path = 'components/preview/demo/';
        $icons = json_decode(self::read($path.'icons.json'), true, flags: JSON_THROW_ON_ERROR);
        $slots = ['{{brand}}' => self::wordmark('blocks')];
        foreach (array_keys(self::icons() + $icons) as $name) {
            $slots['{{'.$name.'}}'] = self::render('icon/static', ['{{name}}' => $name]);
        }

        $slots['{{color-picker}}'] = self::colorPicker();
        $slots['{{tooltip}}'] = self::render('tooltip/tooltip', []);
        $slots['{{sample}}'] = self::render('preview/demo/travel', $slots);
        $slots['{{project}}'] = self::render('preview/project/controls', $slots);
        $slots['{{inspector}}'] = self::render('preview/project/inspector', $slots);
        $slots['{{viewer}}'] = self::render('preview/code/viewer', $slots);

        return self::symbols(self::icons() + $icons).self::render('preview/project/preview', $slots);
    }

    public static function previewStyles(): string
    {
        return self::styles().self::read('components/preview/project/preview.css')
            .self::read('components/preview/project/toolbar.css')
            .self::read('components/preview/project/controls.css')
            .self::read('components/preview/project/inspector.css')
            .self::read('components/preview/code/viewer.css')
            .self::read('components/preview/project/page.css')
            .str_replace('.document', '#mb-preview .mb-site.document', self::read('components/preview/project/document.css'))
            .str_replace(['.jp-bar', '.jp-places', '.jp-quote'], ['#mb-preview .mb-site.jp-bar', '#mb-preview .mb-site.jp-places', '#mb-preview .mb-site.jp-quote'], self::read('components/preview/demo/sections.css'));
    }

    /** Default copy shared by the demo and its MCP tool results. */
    public static function previewText(): array
    {
        return [
            'title' => 'Japan, op je eigen tempo.',
            'label' => 'Rondreis  ·  16 dagen',
            'copy' => 'Van de straten van Tokio tot de stille tuinen van Kyoto. Ontdek Japan op jouw manier.',
            'cta' => 'Bekijk de reis',
        ];
    }

    public static function previewDesign(): array
    {
        static $design;

        return $design ??= json_decode(self::read('components/preview/demo/design.json'), true, flags: JSON_THROW_ON_ERROR);
    }

    public static function previewModule(): string
    {
        return 'function defaultJapanText() { return '.json_encode(self::previewText(), JSON_THROW_ON_ERROR | JSON_HEX_TAG).'; }'
            .self::read('components/preview/code/viewer.js')
            .self::read('components/preview/project/image.js')
            .'var japanDesign = '.json_encode(self::previewDesign(), JSON_THROW_ON_ERROR | JSON_HEX_TAG).';'
            .'var japanSections = '.json_encode(self::read('components/preview/demo/sections.css'), JSON_THROW_ON_ERROR | JSON_HEX_TAG).';'
            .self::read('components/preview/demo/page.js')
            .self::read('components/preview/demo/layout.js')
            .self::read('components/preview/project/inspector.js')
            .self::read('components/color-picker/color-picker.js')
            .self::read('components/preview/project/format.js')
            .self::read('components/preview/project/editor.js')
            .self::read('components/preview/demo/export.js')
            .self::read('components/tooltip/tooltip.js')
            .self::read('components/preview/project/toolbar.js')
            .self::read('components/preview/project/project.js')
            .self::read('components/preview/project/workspace.js')
            .'var documentCss = '.json_encode(self::read('components/preview/project/document.css'), JSON_THROW_ON_ERROR | JSON_HEX_TAG).';'
            .self::read('components/preview/project/document.js')
            .self::read('components/preview/demo/studio.js')
            .self::read('components/preview/demo/preview.js');
    }

    public static function wordmark(string $product): string
    {
        if (! in_array($product, self::PRODUCTS, true)) {
            throw new InvalidArgumentException('Unknown product');
        }

        return self::render('wordmark/wordmark', [
            '{{name}}' => 'Mach3'.ucfirst($product),
            '{{dark}}' => self::read("assets/brand/logo-mach3{$product}-dark.svg"),
            '{{light}}' => self::read("assets/brand/logo-mach3{$product}-light.svg"),
        ]);
    }

    /** Cards with a badge are informational and have no keyboard action. */
    public static function productCard(string $product, string $label, ?string $badge = null): string
    {
        $slots = [
            '{{logo}}' => self::wordmark($product),
            '{{product}}' => $product,
            '{{label}}' => htmlspecialchars($label),
        ];
        if ($badge === null) {
            return self::render('product-card/product-card', $slots + ['{{arrow}}' => self::icon('arrow-right')]);
        }

        return self::render('product-card/product-card.inactive', $slots + [
            '{{badge}}' => self::render('badge/badge', ['{{label}}' => htmlspecialchars($badge)]),
        ]);
    }

    /** Page bodies can only be composed from trusted package templates. */
    private function __construct(
        private readonly string $content,
        private readonly string $scripts = '',
    ) {}

    public static function page(
        string $title,
        string $heading,
        string $description,
        self $content,
        ?string $badge = null,
        string $product = 'builders',
        string $lang = 'nl',
    ): string {
        return self::render('page/page', [
            '{{lang}}' => htmlspecialchars($lang),
            '{{title}}' => htmlspecialchars($title),
            '{{favicon}}' => base64_encode(self::favicon()),
            '{{styles}}' => self::styles(),
            '{{logo}}' => self::wordmark($product),
            '{{badge}}' => $badge === null ? '' : self::render('badge/badge', ['{{label}}' => htmlspecialchars($badge)]),
            '{{heading}}' => htmlspecialchars($heading),
            '{{description}}' => htmlspecialchars($description),
            '{{content}}' => $content->content,
            '{{scripts}}' => $content->scripts,
        ]);
    }

    public static function copyField(
        string $value,
        string $label,
        string $copy,
        string $copied,
        string $success,
        string $fallback,
    ): self {
        return new self(self::render('copy-field/copy-field', [
            '{{value}}' => htmlspecialchars($value),
            '{{label}}' => htmlspecialchars($label),
            '{{copy}}' => htmlspecialchars($copy),
            '{{copied}}' => htmlspecialchars($copied),
            '{{success}}' => htmlspecialchars($success),
            '{{fallback}}' => htmlspecialchars($fallback),
        ]), self::render('copy-field/init', [
            '{{sprite}}' => self::sprite(),
            '{{templates}}' => self::templates(),
            '{{module}}' => self::module(),
        ]));
    }

    /** @param array<string, string> $fields */
    private static function post(string $action, array $fields, string $content): string
    {
        // Form destinations must stay on the current origin.
        if (! preg_match('~^/(?!/)[a-zA-Z0-9._/-]*$~D', $action)) {
            throw new InvalidArgumentException('Expected a local form path');
        }
        $hidden = '';
        foreach ($fields as $name => $value) {
            $hidden .= self::render('input/hidden', [
                '{{name}}' => htmlspecialchars($name),
                '{{value}}' => htmlspecialchars($value),
            ]);
        }

        return self::render('form/post', [
            '{{action}}' => $action,
            '{{fields}}' => $hidden,
            '{{content}}' => $content,
        ]);
    }

    private static function submit(string $label, bool $primary): string
    {
        return self::render('button/submit', [
            '{{label}}' => htmlspecialchars($label),
            '{{primary}}' => $primary ? ' class="primary"' : '',
        ]);
    }

    /** @param array<string, string> $fields */
    public static function codeForm(
        string $action,
        array $fields,
        string $name,
        string $label,
        int $length,
        string $submit,
        ?string $error = null,
    ): self {
        $input = self::render('input/code', [
            '{{name}}' => htmlspecialchars($name),
            '{{label}}' => htmlspecialchars($label),
            '{{length}}' => (string) $length,
            '{{invalid}}' => $error === null ? '' : ' aria-invalid="true" aria-describedby="code-error"',
            '{{error}}' => $error === null ? '' : self::render('error/alert', ['{{message}}' => htmlspecialchars($error)]),
        ]);
        $row = self::render('actions/row', ['{{actions}}' => self::submit($submit, true)]);

        return new self(self::post($action, $fields, $input.$row));
    }

    /** @param list<array{action: string, fields: array<string, string>, label: string, primary?: bool}> $actions */
    public static function postActions(array $actions): self
    {
        $forms = '';
        foreach ($actions as $action) {
            $forms .= self::post(
                $action['action'],
                $action['fields'],
                self::submit($action['label'], $action['primary'] ?? false),
            );
        }

        return new self(self::render('actions/row', ['{{actions}}' => $forms]));
    }

    /**
     * @param  array{product: string, heading: string, home: string, cards: list<array{product: string, label: string, badge?: string}>}|null  $launcher
     */
    public static function workspace(
        ?string $product,
        string $label,
        string $loading,
        ?array $launcher = null,
        string $lang = 'nl',
    ): string {
        $welcome = '';
        if ($launcher !== null) {
            $cards = '';
            foreach ($launcher['cards'] as $card) {
                $cards .= self::productCard($card['product'], $card['label'], $card['badge'] ?? null);
            }
            $welcome = self::render('launcher/launcher', [
                '{{logo}}' => self::wordmark($launcher['product']),
                '{{product}}' => $launcher['product'],
                '{{heading}}' => htmlspecialchars($launcher['heading']),
                '{{cards}}' => $cards,
            ]);
        }

        return self::render('workspace/workspace', [
            '{{sprite}}' => self::sprite(),
            '{{templates}}' => self::templates(),
            '{{lang}}' => htmlspecialchars($lang),
            '{{brand}}' => $product === null ? '' : ' class="panel" data-product="'.htmlspecialchars($product).'"',
            '{{launcher}}' => $welcome,
            '{{identity}}' => $product !== null ? self::wordmark($product) : self::render('workspace/identity', [
                '{{icon}}' => self::icon('layers'),
                '{{label}}' => htmlspecialchars($label),
            ]),
            '{{home}}' => $launcher === null ? '' : self::homeButton($launcher['home']),
            '{{spinner}}' => self::icon('loader-circle'),
            '{{loading}}' => self::loadingStatus($loading),
        ]);
    }
}
