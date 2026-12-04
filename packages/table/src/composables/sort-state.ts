import { readStoreValue } from '@vuecs/core';
import { computed } from 'vue';
import type { TableSortState } from '../types';
import { parseTableSort, serializeTableSort } from '../utils/sort-query';
import type { TableSort, TableSortOptions, TableSortStore } from './types';

/**
 * A table's sort order, read from and written to a string-valued store
 * (a route query, a filter store). Clearing every column falls back to
 * `options.fallback` rather than to none; writing the fallback stores an
 * empty value so the store carries no key for the default order.
 */
export function useTableSortState(store: TableSortStore, options: TableSortOptions): TableSort {
    const key = options.key ?? 'sort';
    const limit = (value: TableSortState): TableSortState => (options.multiple ? value : value.slice(0, 1));

    const fallback = limit(options.fallback);

    const state = computed<TableSortState>({
        get: () => {
            const parsed = limit(parseTableSort(readStoreValue(store.values.value, key), options.allowed));

            return parsed.length > 0 ? parsed : fallback;
        },
        set: (value) => {
            const serialized = serializeTableSort(limit(value));

            store.set({ [key]: serialized === serializeTableSort(fallback) ? '' : serialized });
        },
    });

    return { state };
}

/** @deprecated Use `useTableSortState`. */
export const useTableSort = useTableSortState;
