import { computed, toValue, watch } from 'vue';
import type { PaginationState, PaginationStateOptions, PaginationStore } from './types';

const PAGE_PATTERN = /^[0-9]+$/;

/** A positive integer page, or 1 for anything else. */
function parsePage(value: string): number {
    if (!PAGE_PATTERN.test(value)) {
        return 1;
    }

    const page = Number(value);

    return Number.isSafeInteger(page) && page > 1 ? page : 1;
}

/**
 * A pagination's page, read from and written to a string-valued store
 * (a route query, a filter store). Page 1 is stored as no key, so an
 * unpaged view keeps a clean URL.
 */
export function usePaginationState(store: PaginationStore, options: PaginationStateOptions): PaginationState {
    const key = options.key ?? 'page';

    const raw = computed(() => (Object.hasOwn(store.values.value, key) ? store.values.value[key] ?? '' : ''));

    const page = computed(() => parsePage(raw.value));
    const limit = computed(() => toValue(options.limit));
    const offset = computed(() => (page.value - 1) * limit.value);

    const set = (next: number): void => {
        const value = Math.floor(next);

        store.set({ [key]: value > 1 ? String(value) : '' });
    };

    if (options.resetOn) {
        // Watched together with the raw page: when both change in one flush
        // the page arrived with the change (back / forward, an edited URL)
        // and is kept.
        watch([options.resetOn, raw], ([, nextRaw], [, previousRaw]) => {
            if (nextRaw === previousRaw && raw.value !== '') {
                set(1);
            }
        });
    }

    return {
        page,
        offset,
        limit,
        set,
    };
}
