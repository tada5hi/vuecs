import type { HydrationStore } from '@vuecs/core';
import { toRaw } from 'vue';
import type { Ref } from 'vue';

/**
 * A hydration store over a payload-backed ref. Values are cloned through
 * JSON: the Nuxt payload throws for the whole page on a function, and its
 * reactive proxies must not leak the server's objects.
 */
export function createHydrationStore(state: Ref<Record<string, unknown> | undefined>): HydrationStore {
    return {
        get: (key) => toRaw(state.value?.[key]),
        set: (key, value) => {
            const cloned = JSON.parse(JSON.stringify(value));

            // `clearNuxtState()` leaves the ref empty.
            state.value ??= {};
            state.value[key] = cloned;
        },
    };
}
