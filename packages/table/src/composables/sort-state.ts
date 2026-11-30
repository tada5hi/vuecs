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
export function useTableSort(store: TableSortStore, options: TableSortOptions): TableSort {
    const key = options.key ?? 'sort';
    const limit = (value: TableSortState): TableSortState => (options.multiple ? value : value.slice(0, 1));

    const state = computed<TableSortState>({
        get: () => {
            const parsed = limit(parseTableSort(store.values.value[key] ?? '', options.allowed));

            return parsed.length > 0 ? parsed : options.fallback;
        },
        set: (value) => {
            const serialized = serializeTableSort(limit(value));

            store.set({ [key]: serialized === serializeTableSort(options.fallback) ? '' : serialized });
        },
    });

    const entries = computed(() => state.value.map(({ key: name, direction }) => ({ key: name, direction })));

    return { state, entries };
}
