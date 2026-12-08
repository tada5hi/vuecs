import { DEFAULT_LOCALE } from '@vuecs/core';
import { useEventListener, useNavigatorLanguage } from '@vueuse/core';
import { computed, shallowRef, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import { AUTO_LOCALE } from './constants';
import { matchLocale } from './match';
import type { BindLocaleOptions, LocaleSource, UseLocaleReturn } from './types';

function toList(value: string | readonly string[] | undefined): readonly string[] {
    if (!value) {
        return [];
    }

    return typeof value === 'string' ? [value] : value;
}

function readNavigatorLanguages(): readonly string[] {
    if (typeof navigator === 'undefined' || !Array.isArray(navigator.languages)) {
        return [];
    }

    return [...navigator.languages];
}

/**
 * Default browser preference list. Without `supported` only the primary
 * `navigator.language` matters (unchanged behavior); with it, the full
 * ordered `navigator.languages` list is read so a lower-ranked but
 * supported language can win. `navigator.languages` is not reactive, so
 * the list is re-snapshotted on every `languagechange` (also when only
 * secondary languages are reordered). The listener is a no-op without a
 * window (SSR) and is removed with the surrounding effect scope.
 */
function useNavigatorLanguages(full: boolean): ComputedRef<readonly string[]> {
    const { language } = useNavigatorLanguage();

    if (!full) {
        return computed<readonly string[]>(() => toList(language.value));
    }

    const list = shallowRef<readonly string[]>(readNavigatorLanguages());

    useEventListener('languagechange', () => {
        list.value = readNavigatorLanguages();
    });

    return computed<readonly string[]>(() => (
        list.value.length > 0 ? list.value : toList(language.value)
    ));
}

/**
 * Wire any reactive `Ref<LocaleSource>` into a resolved locale: resolve
 * an explicit override directly, otherwise defer to the browser's
 * navigator language (via `@vueuse/core`'s `useNavigatorLanguage`),
 * falling back to a concrete tag when the navigator is unavailable.
 *
 * Building block — parallels `@vuecs/design`'s `bindColorMode`. The
 * install plugin composes this with storage + the config bridge; pass a
 * cookie-backed ref here directly for SSR-aware (Nuxt) persistence.
 *
 * `set()` writes an explicit override; `reset()` returns the source to
 * `options.initial` (default `'auto'`), handing resolution back to the
 * browser language — the "reset to default locale" path for an app that
 * applied a backend-saved user preference via `set()`.
 *
 * With `options.supported`, every candidate (the browser preference list,
 * an explicit override, the fallback) is run through {@link matchLocale},
 * so `resolved` is always one of the supported entries.
 */
export function bindLocale(
    source: Ref<LocaleSource>,
    options: BindLocaleOptions = {},
): UseLocaleReturn {
    const {
        initial = AUTO_LOCALE,
        fallback = DEFAULT_LOCALE,
        syncLang = true,
        navigatorLanguage,
    } = options;

    const supported = (options.supported || []).filter((entry) => !!entry);
    const hasSupported = supported.length > 0;

    // Resolve the "browser language" preference list. SSR layers inject a
    // (e.g. Accept-Language-derived) ref so `'auto'` resolves on the
    // server — and so the client-only `languagechange` listener inside
    // `useNavigatorLanguage` is never registered during SSR.
    const languages = navigatorLanguage ?
        computed<readonly string[]>(() => toList(navigatorLanguage.value)) :
        useNavigatorLanguages(hasSupported);

    // With `supported`, the fallback itself is matched too; an unmatched
    // fallback degrades to the first supported entry so the resolved value
    // is always one of `supported`.
    const [firstSupported] = supported;
    const supportedFallback = firstSupported ?
        (matchLocale([fallback], supported) ?? firstSupported) :
        fallback;

    const resolved = computed<string>(() => {
        const { value } = source;
        const explicit = !!value && value !== AUTO_LOCALE;

        if (!hasSupported) {
            if (explicit) {
                return value;
            }

            return languages.value[0] || fallback;
        }

        const preferred = explicit ? [value] : languages.value;

        return matchLocale(preferred, supported) ?? supportedFallback;
    });

    const isAuto = computed<boolean>(() => !source.value || source.value === AUTO_LOCALE);

    if (syncLang && typeof document !== 'undefined') {
        watch(
            resolved,
            (value) => {
                document.documentElement.lang = value;
            },
            { immediate: true },
        );
    }

    function set(locale: string): void {
        source.value = locale;
    }

    function reset(): void {
        source.value = initial;
    }

    return {
        source,
        resolved,
        isAuto,
        set,
        reset,
    };
}
