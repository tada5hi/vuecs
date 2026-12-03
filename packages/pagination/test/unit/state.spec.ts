import {
    describe,
    expect,
    it,
} from 'vitest';
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';
import { nextTick, ref, shallowRef } from 'vue';
import { usePaginationState } from '../../src';
import type { PaginationStore } from '../../src';

function createStore(initial: Record<string, string> = {}) {
    const values = shallowRef<Record<string, string>>(initial);
    const calls: Array<Record<string, string | null | undefined>> = [];
    const store: PaginationStore = {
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

    return {
        store,
        values,
        calls,
    };
}

describe('usePaginationState', () => {
    it('should read page 1 and offset 0 when the store has no key', () => {
        const { store } = createStore();
        const state = usePaginationState(store, { limit: 10 });

        expect(state.page.value).toBe(1);
        expect(state.offset.value).toBe(0);
        expect(state.limit.value).toBe(10);
    });

    it('should read the page and derive the offset', () => {
        const { store } = createStore({ page: '3' });
        const state = usePaginationState(store, { limit: 10 });

        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(20);
    });

    it.each(['abc', '0', '-2', '1.5', '', '2e3', ' 2'])('should read the malformed value %j as page 1', (value) => {
        const { store } = createStore({ page: value });
        const state = usePaginationState(store, { limit: 10 });

        expect(state.page.value).toBe(1);
        expect(state.offset.value).toBe(0);
    });

    it('should honor a custom key', () => {
        const { store, calls } = createStore({ p: '2', page: '5' });
        const state = usePaginationState(store, { key: 'p', limit: 5 });

        expect(state.page.value).toBe(2);
        expect(state.offset.value).toBe(5);

        state.set(4);
        expect(calls).toEqual([{ p: '4' }]);
    });

    it('should follow a reactive limit', () => {
        const { store } = createStore({ page: '2' });
        const limit = ref(10);
        const state = usePaginationState(store, { limit });

        expect(state.offset.value).toBe(10);

        limit.value = 25;
        expect(state.limit.value).toBe(25);
        expect(state.offset.value).toBe(25);
    });

    it('should write the page and remove the key for page 1 or less', () => {
        const {
            store,
            values,
            calls,
        } = createStore();
        const state = usePaginationState(store, { limit: 10 });

        state.set(3);
        expect(values.value).toEqual({ page: '3' });
        expect(state.page.value).toBe(3);

        state.set(1);
        expect(values.value).toEqual({});

        state.set(0);
        state.set(NaN);
        expect(calls).toEqual([
            { page: '3' },
            { page: '' },
            { page: '' },
            { page: '' },
        ]);
    });

    it('should floor a fractional page', () => {
        const { store, calls } = createStore();
        const state = usePaginationState(store, { limit: 10 });

        state.set(2.7);
        expect(calls).toEqual([{ page: '2' }]);
    });

    it('should follow a page that arrives from outside the store writer', () => {
        const { store, values } = createStore({ page: '2' });
        const state = usePaginationState(store, { limit: 10 });

        values.value = { page: '4' };
        expect(state.page.value).toBe(4);
        expect(state.offset.value).toBe(30);

        values.value = {};
        expect(state.page.value).toBe(1);
        expect(state.offset.value).toBe(0);
    });

    it('should clear the key when the resetOn source changes', async () => {
        const { store, values } = createStore({ page: '3', q: 'a' });
        const state = usePaginationState(store, {
            limit: 10,
            resetOn: () => values.value.q,
        });

        store.set({ q: 'b' });
        await nextTick();

        expect(values.value).toEqual({ q: 'b' });
        expect(state.page.value).toBe(1);
    });

    it('should not clear the key when the page itself changes', async () => {
        const { store, values } = createStore({ q: 'a' });
        const state = usePaginationState(store, {
            limit: 10,
            resetOn: () => [values.value.q],
        });

        state.set(2);
        await nextTick();

        expect(values.value).toEqual({ q: 'a', page: '2' });
    });

    it('should keep a page that arrives together with a resetOn change', async () => {
        const { values } = createStore({ q: 'a', page: '2' });
        const state = usePaginationState({
            values,
            set: () => {
                throw new Error('must not write');
            },
        }, {
            limit: 10,
            resetOn: () => values.value.q,
        });

        // back / forward navigation: filter and page change in one step
        values.value = { q: 'b', page: '5' };
        await nextTick();

        expect(state.page.value).toBe(5);
    });

    it('should return to page 1 when a filter state over the same store resets', async () => {
        const store = createMemoryFilterStore({ q: 'a', page: '4' });
        const filters = useFilterState(store, ['q'] as const);
        const state = usePaginationState(store, {
            limit: 10,
            resetOn: () => filters.values.value,
        });

        expect(filters.active.value).toBe(true);

        filters.reset();
        await nextTick();

        expect(store.values.value).toEqual({});
        expect(state.page.value).toBe(1);
    });

    it('should accept a ref as resetOn source', async () => {
        const { store, values } = createStore({ page: '3' });
        const sort = ref('name');

        usePaginationState(store, { limit: 10, resetOn: sort });

        sort.value = '-name';
        await nextTick();

        expect(values.value).toEqual({});
    });
});
