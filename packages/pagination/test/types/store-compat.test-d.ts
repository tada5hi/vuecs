import { expectTypeOf, test } from 'vitest';
import type { FilterStore } from '@vuecs/filters';
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';
import type {
    PaginationProps,
    PaginationState,
    PaginationStore,
} from '../../dist';
import { usePaginationState } from '../../dist';

// Structural drift guard for the store binding.
//
// `@vuecs/pagination` deliberately does NOT import `@vuecs/filters`: a
// `FilterStore` fits `PaginationStore` by SHAPE (the same contract as
// `@vuecs/table`'s `TableSortStore`). Nothing in either build notices when
// the two shapes drift apart, so this pins it against the BUILT `dist`
// declarations of both packages (`@vuecs/filters` is a devDependency only).

test('a FilterStore is a PaginationStore', () => {
    expectTypeOf<FilterStore>().toExtend<PaginationStore>();

    const store : PaginationStore = createMemoryFilterStore();
    const state = usePaginationState(store, { limit: 10 });

    expectTypeOf(state).toEqualTypeOf<PaginationState>();
});

test('the wrapped store is a FilterStore', () => {
    const state = usePaginationState(createMemoryFilterStore(), { limit: 10 });

    expectTypeOf(state.store).toExtend<FilterStore>();

    const filters = useFilterState(state.store, ['q'] as const);

    void filters;
});

test('the state binds to <VCPagination :state>', () => {
    const state = usePaginationState(createMemoryFilterStore(), { limit: 10 });
    const bound : PaginationProps['state'] = state;

    void bound;
});

test('a store with non-string values is rejected', () => {
    // @ts-expect-error — values must be string-valued.
    const store : PaginationStore = { values: { value: { page: 1 } }, set: () => {} };

    void store;
});
