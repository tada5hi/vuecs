import {
    computed,
    shallowRef,
    toValue,
    watch,
} from 'vue';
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
 * A change of `limit` returns to page 1 when the store did not change in
 * the same flush; a limit read from the store (back / forward over a route
 * that holds both) keeps the page that arrives with it.
 */
export function usePaginationState(store: FilterStore, options: PaginationStateOptions): PaginationState {
    const key = options.key ?? 'page';

    const raw = computed(() => readOwn(store.values.value, key));
    const limit = computed(() => normalizeLimit(toValue(options.limit)));
    const page = computed(() => (limit.value > 0 ? parsePage(raw.value) : 1));
    const offset = computed(() => (page.value - 1) * limit.value);

    // A watcher, not the wrapped store: a limit change need not be a store
    // write (a ref, a prop). Only a limit that changes while the store does
    // not is a local edit. A limit read from the store changes with it
    // (back / forward, an edited URL), and the page that arrives along with
    // it is kept, even when it is the same number; a limit written through
    // the wrapped store already clears the page in its own patch.
    //
    // A store change is counted, not compared by identity: `FilterStore`
    // does not promise a new record per change, and a store that updates
    // its values in place keeps the same object.
    const storeChanges = shallowRef(0);

    watch(store.values, () => {
        storeChanges.value++;
    }, { deep: true, flush: 'sync' });

    watch([limit, storeChanges], ([nextLimit, nextChanges], [prevLimit, prevChanges]) => {
        if (nextLimit !== prevLimit && nextChanges === prevChanges && raw.value !== '') {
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
