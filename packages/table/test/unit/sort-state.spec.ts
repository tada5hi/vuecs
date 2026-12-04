import { shallowRef } from 'vue';
import { describe, expect, it } from 'vitest';
import { useTableSort, useTableSortState } from '../../src';
import type { TableSortStore } from '../../src';

function createStore(initial: Record<string, string> = {}) {
    const values = shallowRef<Record<string, string>>(initial);
    const calls: Array<Record<string, string | null | undefined>> = [];
    const store: TableSortStore = {
        values,
        set(patch) {
            calls.push(patch);

            const next = { ...values.value };

            for (const [key, value] of Object.entries(patch)) {
                if (value) {
                    next[key] = value;
                } else {
                    delete next[key];
                }
            }

            values.value = next;
        },
    };

    return { store, calls };
}

describe('useTableSortState', () => {
    it('should keep useTableSort as a deprecated alias', () => {
        expect(useTableSort).toBe(useTableSortState);
    });

    const allowed = ['name', 'createdAt', 'updatedAt'];
    const fallback = [{ key: 'createdAt', direction: 'desc' as const }];

    it('should fall back when the store names no order', () => {
        const { store } = createStore();
        const sort = useTableSortState(store, { allowed, fallback });

        expect(sort.state.value).toEqual(fallback);
    });

    it('should read one key unless multiple', () => {
        const { store } = createStore({ sort: 'name,-updatedAt' });

        expect(useTableSortState(store, { allowed, fallback }).state.value)
            .toEqual([{ key: 'name', direction: 'asc' }]);
        expect(useTableSortState(store, {
            allowed,
            fallback,
            multiple: true,
        }).state.value).toEqual([
            { key: 'name', direction: 'asc' },
            { key: 'updatedAt', direction: 'desc' },
        ]);
    });

    it('should write the serialized order', () => {
        const { store, calls } = createStore();
        const sort = useTableSortState(store, {
            allowed,
            fallback,
            multiple: true,
        });

        sort.state.value = [{ key: 'name', direction: 'asc' }, { key: 'updatedAt', direction: 'desc' }];

        expect(calls).toEqual([{ sort: 'name,-updatedAt' }]);
        expect(sort.state.value).toHaveLength(2);
    });

    it('should cut a write to one key unless multiple', () => {
        const { store, calls } = createStore();
        const sort = useTableSortState(store, { allowed, fallback });

        sort.state.value = [{ key: 'name', direction: 'asc' }, { key: 'updatedAt', direction: 'desc' }];

        expect(calls).toEqual([{ sort: 'name' }]);
    });

    it('writes the fallback as no key', () => {
        const { store, calls } = createStore({ sort: 'name' });
        const sort = useTableSortState(store, { allowed, fallback });

        sort.state.value = fallback;

        expect(calls).toEqual([{ sort: '' }]);
    });

    it('limits a multi-key fallback when not multiple', () => {
        const { store, calls } = createStore();
        const long = [{ key: 'name', direction: 'asc' as const }, { key: 'updatedAt', direction: 'desc' as const }];
        const sort = useTableSortState(store, { allowed, fallback: long });

        expect(sort.state.value).toEqual([{ key: 'name', direction: 'asc' }]);

        sort.state.value = long;

        expect(calls).toEqual([{ sort: '' }]);
    });

    it('honours a custom key', () => {
        const { store, calls } = createStore({ order: '-name' });
        const sort = useTableSortState(store, {
            key: 'order',
            allowed,
            fallback,
        });

        expect(sort.state.value).toEqual([{ key: 'name', direction: 'desc' }]);

        sort.state.value = [{ key: 'updatedAt', direction: 'asc' }];

        expect(calls).toEqual([{ order: 'updatedAt' }]);
    });
});
