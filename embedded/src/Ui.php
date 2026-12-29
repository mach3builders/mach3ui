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
        $symbols = '';
        foreach (self::icons() as $name => $paths) {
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
}
