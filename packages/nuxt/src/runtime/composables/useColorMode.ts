/* eslint-disable @tada5hi/no-reexport-shims -- Preserve this existing public forwarding module. */
import { bindColorMode, isColorMode } from '@vuecs/design';
import type { ColorMode, UseColorModeReturn } from '@vuecs/design';
import { computed } from 'vue';
// `#imports` resolves inside a Nuxt app (whose type check then sees the
// real types) but not in this package's standalone build, so the directive
// must tolerate both outcomes — `@ts-expect-error` fails in the app.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore resolved by Nuxt at build time
import { useCookie, useRuntimeConfig } from '#imports';
import { readColorMode, readCookieOptions, readString } from '../utils/config';

/**
 * SSR-safe color-mode composable. Persists the user's choice via a
 * Nuxt cookie so the server-side `colorMode.server` plugin renders
 * `html.dark` / `html.light` on first paint — no FOUC.
 *
 * The cookie stores `'light' | 'dark' | 'system'`. `'system'` resolves
 * via `prefers-color-scheme` on the client and cannot be resolved
 * during SSR on first visit (cookie absent) — in that case the server
 * omits the class and the client applies it during hydration.
 *
 * Delegates the resolved/isDark/toggle/class-sync logic to
 * `@vuecs/design`'s `bindColorMode()`.
 */
export function useColorMode(): UseColorModeReturn {
    const config = useRuntimeConfig();
    const colorModeConfig = config.public.vuecs?.colorMode;

    const cookieName = readString(colorModeConfig?.cookieName, 'vc-color-mode');
    const defaultValue = readColorMode(colorModeConfig?.value);

    // Shared cookie options come from the Nuxt module (set in
    // `nuxt.config.ts` under `vuecs.cookie`); documented defaults
    // (1y, lax, path=/) are applied module-side.
    const cookieOptions = readCookieOptions(config.public.vuecs?.cookie);

    const cookie = useCookie<ColorMode>(cookieName, {
        default: () => defaultValue,
        ...cookieOptions,
        // `watch: true` must come last — bindColorMode depends on the
        // ref being reactive, and we don't want consumer-supplied
        // cookieOptions to silently disable that.
        watch: true,
    });

    // The cookie is user-writable, so its value is untrusted: a stale
    // or hand-edited `vc-color-mode` would otherwise round-trip an
    // arbitrary string through `mode` and onto the `<html>` class.
    // Reads degrade to the configured initial; writes always come from
    // `bindColorMode`, which only ever emits a valid mode.
    const source = computed<ColorMode>({
        get: () => (isColorMode(cookie.value) ? cookie.value : defaultValue),
        set: (value) => {
            cookie.value = value;
        },
    });

    return bindColorMode(source);
}

export type { ColorMode, UseColorModeReturn } from '@vuecs/design';
