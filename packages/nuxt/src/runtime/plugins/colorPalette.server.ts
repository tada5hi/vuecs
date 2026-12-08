import { useConfig } from '@vuecs/core';
import {
    COLOR_PALETTE_STYLE_ELEMENT_ID,
    THEME_RUNTIME_MANAGER_SYMBOL,
    renderColorPaletteFromThemes,
} from '@vuecs/design';
import { inject } from 'vue';
// Side-effect import: loads the `Config['nonce']` augmentation.
import '../config';
// `#imports` resolves inside a Nuxt app (whose type check then sees the
// real types) but not in this package's standalone build, so the directive
// must tolerate both outcomes — `@ts-expect-error` fails in the app.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore resolved by Nuxt at build time
// eslint-disable-next-line @stylistic/exp-list-style
import { defineNuxtPlugin, useCookie, useHead, useRuntimeConfig } from '#imports';
import { readString, readStringRecord } from '../utils/config';

type NuxtAppLike = {
    vueApp: {
        runWithContext: <T>(fn: () => T) => T;
    };
};

/**
 * SSR-only plugin that emits the palette `<style>` block into the
 * document head before first paint.
 *
 * Theme-agnostic dispatch (plan 025): walks every installed theme's
 * `palette.handle` hook via `renderColorPaletteFromThemes()` from
 * `@vuecs/design` and concatenates the outputs. The pre-collapse
 * Tailwind-specific fallback path is gone — when no ThemeManager is
 * reachable via inject (e.g. user-plugin didn't run, plugin ordering
 * issue), this plugin silently no-ops. The auto-generated themes
 * plugin from `vuecs.themes: [...]` covers the common failure mode
 * by installing themes before this plugin runs.
 *
 * Reads the configured palette cookie first (so returning visitors get
 * their persisted palette on first paint, with no FOUC on hydration);
 * falls back to `runtimeConfig.public.vuecs.colorPalette.value` when
 * the cookie is absent.
 *
 * `enforce: 'post'` ensures this runs after user-defined plugins (and
 * the auto-generated themes plugin) that register vuecs so the
 * ThemeManager is reachable via inject.
 * The type annotation is required: inferring it from the initializer is
 * circular inside a Nuxt app, whose generated `NuxtApp` / Vue
 * `ComponentCustomProperties` types are built from every plugin's export
 * type, this one included. `Record<never, never>` says the plugin provides
 * nothing: the bare `ReturnType<typeof defineNuxtPlugin>` falls back to
 * `Record<string, unknown>`, which adds a `$${string}` index signature to
 * the app types and hides misspelled `$`-members.
 */
const plugin: ReturnType<typeof defineNuxtPlugin<Record<never, never>>> = defineNuxtPlugin({
    name: 'vuecs-color-palette-server',
    enforce: 'post',
    setup(nuxtApp: NuxtAppLike) {
        const config = useRuntimeConfig();
        const colorPaletteConfig = config.public.vuecs?.colorPalette;

        if (!colorPaletteConfig?.enabled) {
            return;
        }

        const cookieName = readString(colorPaletteConfig.cookieName, 'vc-color-palette');

        const cookie = useCookie<Record<string, string> | undefined>(
            cookieName,
            { default: () => undefined },
        );

        /*
         * Cookie content is client-controlled and the configured fallback
         * can come from an env override. `readStringRecord` copies own
         * string-valued properties into a prototype-free record before
         * dispatching to theme handlers — defends against `__proto__` /
         * `constructor` keys and keeps non-string values (arrays, objects,
         * numbers from a corrupted payload) away from `palette.handle`.
         * Each theme renderer already filters unknown names; this is
         * defense-in-depth at the SSR boundary.
         */
        const palette = readStringRecord(cookie.value || colorPaletteConfig.value);

        if (Object.keys(palette).length === 0) {
            return;
        }

        const manager = nuxtApp.vueApp
            .runWithContext(() => inject(THEME_RUNTIME_MANAGER_SYMBOL, undefined));

        /*
         * No-manager → no-op. Consumers who configure `colorPalette`
         * but don't install vuecs (no `themes:` config and no user
         * plugin calling `app.use(vuecs, { themes })`) get no
         * first-paint palette — same semantic as the client-side
         * dispatcher already follows.
         */
        if (!manager) {
            return;
        }

        const nonce = nuxtApp.vueApp
            .runWithContext(() => useConfig('nonce').value);

        let css = renderColorPaletteFromThemes(manager.themes, palette);

        if (!css) {
            return;
        }

        /*
         * Reject CSS containing `</style` to defang any malformed theme
         * renderer (or attacker-controlled cookie) that could break out
         * of the `<style>` element and inject HTML. The palette source
         * includes the cookie, which is client-controlled, so the
         * surface needs hardening even though `useHead` itself doesn't
         * escape the value below.
         */
        if (/<\/style/i.test(css)) {
            css = '';
        }

        if (!css) {
            return;
        }

        /*
         * `textContent` for the head style block. unhead 3 dropped the
         * deprecated `children` field (only its opt-in legacy
         * `DeprecationsPlugin`, which Nuxt does not install, still maps
         * it), so `children` rendered an empty `<style>`. unhead escapes
         * `</style` in `textContent` on the server.
         */
        useHead({
            style: [{
                id: COLOR_PALETTE_STYLE_ELEMENT_ID,
                textContent: css,
                ...(nonce ? { nonce } : {}),
            }],
        });
    },
});

export default plugin;
