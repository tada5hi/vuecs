import type { Component, MaybeRef, Ref } from 'vue';

export type Direction = 'ltr' | 'rtl';

/**
 * Messages a headless library renders on its own, by message key.
 * Augmentable: each package that wraps reka-ui extends it with reka-ui's
 * typed `Translations` (`Partial`), so keys and message params are checked
 * without `@vuecs/core` depending on reka-ui.
 */
// eslint-disable-next-line @typescript-eslint/naming-convention, @typescript-eslint/no-empty-object-type -- Augmentable via declaration merging.
export interface Translations {}

/**
 * Cross-cutting configuration. Augmentable interface — child packages
 * register their own keys via TypeScript declaration merging, mirroring
 * the `ThemeElements` and `ComponentDefaults` pattern.
 *
 * Core declares only the truly cross-cutting keys (`dir`, `locale`).
 * Child packages declare the rest:
 *
 *   - `@vuecs/theme-tailwind` augments with `nonce` (CSP nonce for
 *     `setColorPalette`'s injected `<style id="vc-color-palette">` block).
 *   - `@vuecs/overlays` augments with `scrollLockTarget` (selector / element
 *     that should receive scroll-lock when an overlay opens).
 *
 * Adding a new key: declaration-merge into this interface from your package
 * AND ship a side-effect import (e.g. `import '@vuecs/yourpkg/config'`) so
 * the augmentation file is loaded.
 */
// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
export interface Config {
    /** Reading direction. Used by `useArrowNavigation` and overlay positioning. */
    dir?: Direction;
    /** BCP-47 locale tag. Reserved for future date / number / RTL-aware components. */
    locale?: string;
    /**
     * Text a headless library renders on its own (labels, role descriptions,
     * live announcements), keyed by the library's message key — reka-ui's
     * `numberFieldIncrement`, `paginationPage`, `stepperAnnouncement`, ….
     * A `{name}` placeholder is replaced by that value; a function receives
     * the values. Keys left out keep the library's built-in text.
     */
    translations?: Translations;
}

export type ConfigManagerOptions = {
    config?: Partial<{
        [K in keyof Config]: MaybeRef<Config[K] | undefined>;
    }>;
};

/**
 * The parts of an outer provider context a nested translations provider
 * must hand back down. Structural mirror of reka-ui's `ConfigProviderContext`
 * (kept here so `@vuecs/core` takes no `reka-ui` dependency).
 */
export type TranslationsProviderContext = {
    dir?: Ref<unknown>;
    locale?: Ref<unknown>;
    scrollBody?: Ref<unknown>;
    nonce?: Ref<unknown>;
    teleportTo?: Ref<unknown>;
    useId?: unknown;
};

export type TranslationsProviderOptions = {
    /** The provider component whose `setup()` provides the context, e.g. reka-ui's `ConfigProvider`. */
    provider: Component;
    /** Reads the nearest outer provider context, e.g. reka-ui's `injectConfigProviderContext`. */
    inject: (fallback: null) => TranslationsProviderContext | null | undefined;
};
