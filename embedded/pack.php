<?php

declare(strict_types=1);

// Archive only the isolated candidate. A direct invocation must never
// overwrite a distribution or skip the visual gate.
if (basename(dirname(__DIR__)) !== 'build' || ! str_starts_with(basename(__DIR__), 'candidate-')) {
    throw new RuntimeException('Run composer pack from embedded/ instead.');
}

// A deterministic Composer artifact, with no framework, dev tools or vendor tree.
$manifest = json_decode(file_get_contents(__DIR__.'/composer.json'), true, flags: JSON_THROW_ON_ERROR);
// Development entry points stay in the source checkout.
unset($manifest['scripts']);
$files = ['LICENSE.md', 'README.md'];
foreach (['src', 'assets', 'components', 'styles'] as $dir) {
    $root = __DIR__.'/'.$dir;
    foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS)) as $file) {
        if ($file->isLink() || ! $file->isFile() || str_starts_with($file->getFilename(), '.')) {
            continue;
        }
        $files[] = substr($file->getPathname(), strlen(__DIR__) + 1);
    }
}
sort($files);
$target = __DIR__.'/build';
if (! is_dir($target)) {
    mkdir($target);
}
$path = $target.'/mach3ui-embedded-'.$manifest['version'].'.zip';
$zip = new ZipArchive;
if ($zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
    throw new RuntimeException('Cannot create package');
}
$json = json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
if (! $zip->addFromString('composer.json', $json."\n") || ! $zip->setMtimeName('composer.json', 946684800)) {
    throw new RuntimeException('Cannot package manifest');
}
foreach ($files as $name) {
    if (! $zip->addFile(__DIR__.'/'.$name, $name) || ! $zip->setMtimeName($name, 946684800)) {
        throw new RuntimeException("Cannot package $name");
    }
}
if (! $zip->close()) {
    throw new RuntimeException('Cannot write package');
}
echo $path.PHP_EOL;
