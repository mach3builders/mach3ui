<?php

namespace Mach3Builders\Ui;

use Illuminate\Support\Facades\Blade;
use Spatie\LaravelPackageTools\Package;
use Spatie\LaravelPackageTools\PackageServiceProvider;

class UiServiceProvider extends PackageServiceProvider
{
    public function configurePackage(Package $package): void
    {
        $package
            ->name('ui')
            ->hasViews('ui')
            ->hasTranslations()
            ->hasAssets();
    }

    public function packageRegistered(): void
    {
        // Register before Flux's built-in views, respecting apps with a published copy button.
        $this->app->booting(function (): void {
            if (! is_file(resource_path('views/flux/input/copyable.blade.php'))) {
                Blade::anonymousComponentPath($this->fluxPath(), 'flux');
            }
        });
    }

    private function fluxPath(): string
    {
        return dirname(__DIR__).'/resources/flux';
    }

    public function packageBooted(): void
    {
        $this->bootComponentPath();
        $this->bootTagCompiler();

        if ($this->app->runningInConsole()) {
            $this->publishes([
                $this->fluxPath() => resource_path('views/flux'),
            ], 'mach3ui-copyable');
        }
    }

    protected function bootComponentPath(): void
    {
        Blade::anonymousComponentPath(
            realpath($this->package->basePath('/../resources/views/components')),
            'ui'
        );
    }

    protected function bootTagCompiler(): void
    {
        $compiler = new UiTagCompiler(
            app('blade.compiler')->getClassComponentAliases(),
            app('blade.compiler')->getClassComponentNamespaces(),
            app('blade.compiler')
        );

        app('blade.compiler')->prepareStringsForCompilationUsing(function ($value) use ($compiler) {
            return $compiler->compile($value);
        });
    }
}
