{{-- Published from Mach3UI via the mach3ui-copyable tag. --}}
@blaze(fold: true, memo: true)

@props([
    'iconVariant' => 'mini',
    'size' => null,
])

<flux:button
    :$attributes
    variant="subtle"
    square
    type="button"
    :size="in_array($size, ['sm', 'xs'], true) ? 'xs' : 'sm'"
    class="-me-1"
    :tooltip="__('Copy')"
    :aria-label="__('Copy')"
    :data-copy-error="__('Could not copy. Try again.')"
    x-data="{
        copied: false,
        pending: false,
        timer: null,
        destroy() { clearTimeout(this.timer) },
        async copy() {
            if (this.pending) return

            const button = this.$el
            const input = button.closest('[data-flux-input]').querySelector('input')
            const group = input.closest('[data-flux-input-group]')
            const prefix = group?.querySelector('[data-flux-input-group-prefix]')?.textContent.trim() ?? ''
            const suffix = group?.querySelector('[data-flux-input-group-suffix]')?.textContent.trim() ?? ''

            button.focus({ preventScroll: true })
            this.pending = true
            this.copied = false
            clearTimeout(this.timer)

            try {
                await navigator.clipboard.writeText(prefix + input.value + suffix)
            } catch {
                this.$flux.toast({ variant: 'danger', text: button.dataset.copyError })
                return
            } finally {
                this.pending = false
            }

            if (!button.isConnected) return

            this.copied = true
            this.timer = setTimeout(() => this.copied = false, 2000)
            input.dispatchEvent(new CustomEvent('copy'))

            if (!input.dataset.copyFocus || document.activeElement !== button) return

            const target = document.getElementById(input.dataset.copyFocus)
            if (target?.matches('input:enabled:not([readonly])') && target.closest('dialog, form') === input.closest('dialog, form')) {
                target.focus()
            }
        },
    }"
    x-on:click="copy()"
    x-bind:data-copyable-copied="copied"
>
    <flux:icon.clipboard :variant="$iconVariant" class="block [[data-copyable-copied]>&]:hidden" />

    <flux:icon.clipboard-check :variant="$iconVariant" class="hidden text-green-600 dark:text-green-400 [[data-copyable-copied]>&]:block" />
</flux:button>
