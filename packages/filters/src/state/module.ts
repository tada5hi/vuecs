import { computed } from 'vue';
import type { FilterState, FilterStateOptions, FilterStore } from '../types';

/**
 * The filter state of one page over a store: the declared keys as values,
 * writes through the store, reset and an `active` flag.
 */
export function useFilterState<K extends string>(
    store: FilterStore,
    keys: readonly K[],
    options: FilterStateOptions = {},
): FilterState<K> {
    const extra = options.extra ?? [];

    const values = computed(() => {
        const output = {} as Record<K, string>;

        for (const key of keys) {
            output[key] = store.values.value[key] ?? '';
        }

        return output;
    });

    const set = (patch: Partial<Record<K, string | null | undefined>>): void => store.set(patch);

    const reset = (): void => {
        const patch: Record<string, string> = {};

        for (const key of [...keys, ...extra]) {
            patch[key] = '';
        }

        store.set(patch);
    };

    const active = computed(() => [...keys, ...extra]
        .some((key) => (store.values.value[key] ?? '') !== ''));

    return {
        values,
        set,
        reset,
        active,
    };
}
