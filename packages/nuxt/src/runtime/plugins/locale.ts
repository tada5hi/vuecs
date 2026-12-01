import { installLocale, parseAcceptLanguage } from '@vuecs/locale';
import type { LocaleSource } from '@vuecs/locale';
import { ref } from 'vue';
import type { App } from 'vue';
// @ts-expect-error resolved by Nuxt at build time
// eslint-disable-next-line @stylistic/exp-list-style
import { defineNuxtPlugin, useCookie, useHead, useRequestHeaders, useRuntimeConfig } from '#imports';
import { readCookieOptions, readString, readStringArray } from '../utils/config';

type NuxtAppLike = { vueApp: App };

/**
 * Universal plugin (server + client) that wires the SSR-safe locale.
 *
 * The cookie is the SSR transport: a concrete saved locale is read
 * identically on server and client, so first paint matches with no
 * hydration mismatch (the canonical backend-saved-preference flow). When
 * the source is `'auto'`, the server resolves it from the request's
 * `Accept-Language` preference list and the client from the navigator
 * language(s) — a
 * residual one-frame mismatch is only possible in that no-preference case
 * (same class of caveat as color-mode's `'system'`).
 *
 * Bridges the resolved locale into `@vuecs/core`'s `Config['locale']` (so
 * `useLocale()` and locale-aware components resolve correctly during SSR)
 * and emits `<html lang>` into the head before first paint.
 *
 * `enforce: 'post'` so it runs after the user's `app.use(vuecs)` (and the
 * auto-generated themes plugin) — `installConfigManager` merges into the
 * already-registered manager.
 */
export default defineNuxtPlugin({
    name: 'vuecs-locale',
    enforce: 'post',
    setup(nuxtApp: NuxtAppLike) {
        const config = useRuntimeConfig();
        const localeConfig = config.public.vuecs?.locale;

        if (!localeConfig?.enabled) {
            return;
        }

        const cookieName = readString(localeConfig.cookieName, 'vc-locale');
        const initial: LocaleSource = readString(localeConfig.value, 'auto');
        const fallback = readString(localeConfig.fallback, 'en-US');
        const supported = readStringArray(localeConfig.supported);

        // Locale cookie attributes — populated by the module from
        // `vuecs.localeCookie` (falling back to `vuecs.cookie`).
        const cookieOptions = readCookieOptions(config.public.vuecs?.localeCookie ||
            config.public.vuecs?.cookie);

        const cookie = useCookie<LocaleSource>(cookieName, {
            default: () => initial,
            ...cookieOptions,
            // `watch: true` last — installLocale depends on a reactive ref.
            watch: true,
        });

        // `import.meta.server` is replaced by Nuxt at build time; the cast
        // keeps the literal member-expression intact (for that replacement)
        // while satisfying the d.ts emit pass, which lacks Nuxt's
        // `ImportMeta` augmentation.
        const isServer = (import.meta as unknown as { server?: boolean }).server === true;

        // Server: the full q-ranked `Accept-Language` list (so a
        // lower-ranked but supported language can win). Client: leave it
        // to `bindLocale`'s default — `navigator.language`, or the full
        // `navigator.languages` list when `supported` is set.
        const navigatorLanguage = isServer ?
            ref(parseAcceptLanguage(useRequestHeaders(['accept-language'])['accept-language'])) :
            undefined;

        const handles = installLocale(nuxtApp.vueApp, {
            source: cookie,
            initial,
            fallback,
            supported,
            navigatorLanguage,
        });

        if (isServer) {
            useHead({ htmlAttrs: { lang: handles.resolved.value } });
        }
    },
});
