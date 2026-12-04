import { expectTypeOf, test } from 'vitest';
import type { KeyValueStore } from '@vuecs/core';
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';
import type { createRouteFilterStore } from '@vuecs/filters/router';
import type { PaginationProps, PaginationState } from '../../dist';
import { usePaginationState } from '../../dist';

// Pins the store binding against the BUILT `dist` declarations of both
// packages: `usePaginationState` takes the core `KeyValueStore` and returns its
// wrapped store as one; `@vuecs/filters` stores fit structurally, so it feeds
// `useFilterState` directly.

test('usePaginationState takes a KeyValueStore', () => {
    const state = usePaginationState(createMemoryFilterStore(), { limit: 10 });

    expectTypeOf(state).toEqualTypeOf<PaginationState>();
    expectTypeOf(usePaginationState).parameter(0).toEqualTypeOf<KeyValueStore>();
});

test('both filters store factories feed usePaginationState', () => {
    expectTypeOf<ReturnType<typeof createRouteFilterStore>>().toExtend<Parameters<typeof usePaginationState>[0]>();
    expectTypeOf<ReturnType<typeof createMemoryFilterStore>>().toExtend<Parameters<typeof usePaginationState>[0]>();
});

test('the wrapped store is a KeyValueStore', () => {
    const state = usePaginationState(createMemoryFilterStore(), { limit: 10 });

    expectTypeOf(state.store).toEqualTypeOf<KeyValueStore>();

    expectTypeOf(state.store).toExtend<Parameters<typeof useFilterState>[0]>();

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
    usePaginationState({ values: { value: { page: 1 } }, set: () => {} }, { limit: 10 });
});
