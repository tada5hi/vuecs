import { computed, toValue, watch } from 'vue';
import type { FilterStore } from '@vuecs/filters';
import type { PaginationState, PaginationStateOptions } from './types';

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
 * A positive, finite limit, or 0 for anything else. 0 is what
 * `<VCPagination>` shows as one page covering every item, so the state
 * reads page 1 and offset 0 for it.
 */
function normalizeLimit(value: number): number {
    return Number.isFinite(value) && value > 0 ? value : 0;
}

/** A key the record does not own reads as unset, even when `Object.prototype` has it. */
function readOwn(record: Record<string, string>, key: string): string {
    return Object.hasOwn(record, key) ? record[key] ?? '' : '';
}

/**
 * A pagination's page, read from and written to a `@vuecs/filters` store
 * (memory or the route query). Page 1 is stored as no key, so an
 * unpaged view keeps a clean URL.
 *
 * The returned `store` wraps the given one: a patch that changes any other
 * key also clears the page in the same patch, so writing filters or a sort
 * through it returns to page 1 in one write (one navigation for a route
 * store). Nothing is written when the store changes from outside, so
 * back / forward keeps the page it restores.
 *
 * A change of `limit` returns to page 1, unless the page changed in the
 * same flush (back / forward over a route that holds both).
 */
export function usePaginationState(store: FilterStore, options: PaginationStateOptions): PaginationState {
    const key = options.key ?? 'page';

    const raw = computed(() => readOwn(store.values.value, key));
    const limit = computed(() => normalizeLimit(toValue(options.limit)));
    const page = computed(() => (limit.value > 0 ? parsePage(raw.value) : 1));
    const offset = computed(() => (page.value - 1) * limit.value);

    // A watcher, not the wrapped store: a limit change need not be a store
    // write (a ref, a prop). Compared on the raw value, so a flush that
    // changes the limit and the page together keeps the page.
    watch([limit, raw], ([nextLimit, nextRaw], [prevLimit, prevRaw]) => {
        if (nextLimit !== prevLimit && nextRaw === prevRaw && nextRaw !== '') {
            store.set({ [key]: '' });
        }
    });

    const set = (next: number): void => {
        const value = Math.floor(next);

        // A page that does not read back (`Infinity`, beyond the safe
        // integers) is not written: it would sit in the URL as page 1.
        store.set({ [key]: Number.isSafeInteger(value) && value > 1 ? String(value) : '' });
    };

    const wrapped: FilterStore = {
        values: store.values,
        set(patch) {
            const current = store.values.value;

            // No check that a page is set: `values` can lag a page write
            // still on its way (a route store's batch or pending navigation),
            // and clearing an unset key changes nothing.
            const resets = !Object.hasOwn(patch, key) &&
                Object.entries(patch).some(([name, value]) => (value ?? '') !== readOwn(current, name));

            store.set(resets ? { ...patch, [key]: '' } : patch);
        },
    };

    return {
        page,
        offset,
        limit,
        set,
        store: wrapped,
    };
}
