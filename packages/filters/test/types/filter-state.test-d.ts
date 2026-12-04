import type { KeyValueStore } from '@vuecs/core';
import { storeParam } from '@vuecs/core';
import { expectTypeOf, test } from 'vitest';
import type {
    FilterBinding,
    FilterState,
    FilterStore,
} from '../../dist';
import { createMemoryFilterStore, useFilterState } from '../../dist';

test('set takes null to remove a key', () => {
    const shorthand = useFilterState(createMemoryFilterStore(), ['q']);

    void shorthand.set({ q: null });
    void shorthand.set('q', null);

    const typed = useFilterState(createMemoryFilterStore(), { status: storeParam.array() });

    void typed.set({ status: null });
    void typed.set('status', null);
});

test('set takes undefined to remove a key', () => {
    const shorthand = useFilterState(createMemoryFilterStore(), ['q']);

    void shorthand.set('q', undefined);

    const typed = useFilterState(createMemoryFilterStore(), {
        status: storeParam.array(),
        page: storeParam.number({ default: 1 }),
    });

    void typed.set('status', undefined);
    void typed.set('page', undefined);
});

test('the shorthand infers literal keys without `as const`', () => {
    const state = useFilterState(createMemoryFilterStore(), ['q', 'role']);

    expectTypeOf(state.values.value).toEqualTypeOf<Readonly<Record<'q' | 'role', string>>>();

    const annotated: FilterState<'q' | 'role'> = state;

    void annotated;
});

test('the schema form types each key by its param', () => {
    const state = useFilterState(createMemoryFilterStore(), {
        q: storeParam.string(),
        archived: storeParam.boolean(),
        page: storeParam.number({ default: 1 }),
        status: storeParam.array(),
    });

    expectTypeOf(state.values.value.archived).toEqualTypeOf<boolean | undefined>();
    expectTypeOf(state.values.value.page).toEqualTypeOf<number>();
    expectTypeOf(state.values.value.status).toEqualTypeOf<string[]>();
    expectTypeOf(state.set('archived', true)).toEqualTypeOf<Promise<void>>();
    expectTypeOf(state.set({ page: 2 })).toEqualTypeOf<Promise<void>>();

    // @ts-expect-error the values record is read-only
    state.values.value.q = 'x';

    // @ts-expect-error a value of the wrong type
    state.set('archived', 'yes');

    expectTypeOf(state.bind('q')).toEqualTypeOf<FilterBinding>();
});

test('FilterStore is the core KeyValueStore', () => {
    expectTypeOf<FilterStore>().toEqualTypeOf<KeyValueStore>();
});
