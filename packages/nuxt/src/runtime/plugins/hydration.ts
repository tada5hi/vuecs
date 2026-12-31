import { provideHydrationStore } from '@vuecs/core';
import type { App } from 'vue';
// `#imports` resolves inside a Nuxt app (whose type check then sees the
// real types) but not in this package's standalone build, so the directive
// must tolerate both outcomes — `@ts-expect-error` fails in the app.
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore resolved by Nuxt at build time
import { defineNuxtPlugin, useState } from '#imports';
import { createHydrationStore } from '../utils/hydration';

type NuxtAppLike = { vueApp: App };

/**
 * Universal plugin (server + client) that carries values components resolve
 * during the server render to the browser through the Nuxt payload.
 *
 * The type annotation is required, see the locale plugin.
 */
const plugin: ReturnType<typeof defineNuxtPlugin<Record<never, never>>> = defineNuxtPlugin({
    name: 'vuecs-hydration',
    setup(nuxtApp: NuxtAppLike) {
        const state = useState<Record<string, unknown>>('vuecs-hydration', () => ({}));

        provideHydrationStore(createHydrationStore(state), nuxtApp.vueApp);
    },
});

export default plugin;
