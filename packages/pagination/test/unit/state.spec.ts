import {
    describe,
    expect,
    it,
} from 'vitest';
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';
import { nextTick, ref, shallowRef } from 'vue';
import { usePaginationState } from '../../src';
import type { FilterStore, FilterStorePatch } from '@vuecs/filters';
import type { KeyValueStore } from '@vuecs/core';

function createStore(initial: Record<string, string> = {}) {
    const values = shallowRef<Record<string, string>>(initial);
    const calls: FilterStorePatch[] = [];
    const store: FilterStore = {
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
    it('should return what the inner store set returns', () => {
        const pending = Promise.resolve();
        const store: KeyValueStore = { values: shallowRef<Record<string, string>>({}), set: () => pending };
        const state = usePaginationState(store, { limit: 10 });

        expect(state.set(2)).toBe(pending);
        expect(state.store.set({ q: 'a' })).toBe(pending);
    });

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

    it('should follow a reactive limit and return to page 1 in one write', async () => {
        const { store, calls } = createStore({ page: '2' });
        const limit = ref(10);
        const state = usePaginationState(store, { limit });

        expect(state.offset.value).toBe(10);

        limit.value = 25;
        expect(state.limit.value).toBe(25);

        await nextTick();
        expect(calls).toEqual([{ page: '' }]);
        expect(state.page.value).toBe(1);
        expect(state.offset.value).toBe(0);
    });

    it('should not write on a limit change when the page is already 1', async () => {
        const { store, calls } = createStore({ q: 'a' });
        const limit = ref(10);

        usePaginationState(store, { limit });

        limit.value = 25;
        await nextTick();
        expect(calls).toEqual([]);
    });

    it('should keep the page when a store updates its values in place', async () => {
        const values = ref<Record<string, string>>({ limit: '10', page: '2' });
        const calls: FilterStorePatch[] = [];
        const store: FilterStore = {
            values,
            set(patch) {
                calls.push(patch);
            },
        };
        const state = usePaginationState(store, { limit: () => Number(values.value.limit) });

        Object.assign(values.value, { limit: '20', page: '3' });
        await nextTick();

        expect(calls).toEqual([]);
        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(40);

        values.value.limit = '30';
        await nextTick();

        expect(calls).toEqual([]);
    });

    it('should keep the same page when the store brings a new limit with it', async () => {
        const {
            store,
            values,
            calls,
        } = createStore({ limit: '10', page: '3' });
        const state = usePaginationState(store, { limit: () => Number(values.value.limit) });

        values.value = { limit: '20', page: '3' };
        await nextTick();

        expect(calls).toEqual([]);
        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(40);
    });

    it('should keep a page that changes in the same flush as the limit', async () => {
        const {
            store,
            values,
            calls,
        } = createStore({ limit: '10', page: '2' });
        const state = usePaginationState(store, { limit: () => Number(values.value.limit) });

        values.value = { limit: '20', page: '3' };
        await nextTick();

        expect(calls).toEqual([]);
        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(40);
    });

    it.each([0, -5, NaN, Infinity])('should read the limit %s as one page from offset 0', (value) => {
        const { store } = createStore({ page: '3' });
        const state = usePaginationState(store, { limit: value });

        expect(state.limit.value).toBe(0);
        expect(state.page.value).toBe(1);
        expect(state.offset.value).toBe(0);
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

    it('should not write a page that would not read back', () => {
        const { store, calls } = createStore();
        const state = usePaginationState(store, { limit: 10 });

        state.set(Infinity);
        state.set(1e21);
        expect(calls).toEqual([{ page: '' }, { page: '' }]);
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

    it('should clear the page in the same patch as a filter write through its store', () => {
        const {
            store,
            values,
            calls,
        } = createStore({ page: '3', q: 'a' });
        const state = usePaginationState(store, { limit: 10 });

        state.store.set({ q: 'b' });

        expect(calls).toEqual([{ q: 'b', page: '' }]);
        expect(values.value).toEqual({ q: 'b' });
        expect(state.page.value).toBe(1);
    });

    it('should clear the page when a write through its store removes a key', () => {
        const { store, calls } = createStore({ page: '3', q: 'a' });
        const state = usePaginationState(store, { limit: 10 });

        state.store.set({ q: null });

        expect(calls).toEqual([{ q: null, page: '' }]);
    });

    it('should keep the page when a write through its store changes nothing', () => {
        const { store, calls } = createStore({ page: '3', q: 'a' });
        const state = usePaginationState(store, { limit: 10 });

        state.store.set({ q: 'a', role: '' });
        state.store.set({ role: undefined });

        expect(calls).toEqual([{ q: 'a', role: '' }, { role: undefined }]);
        expect(state.page.value).toBe(3);
    });

    it('should pass a patch that sets the page through unchanged', () => {
        const { store, calls } = createStore({ page: '3', q: 'a' });
        const state = usePaginationState(store, { limit: 10 });

        state.store.set({ q: 'b', page: '2' });

        expect(calls).toEqual([{ q: 'b', page: '2' }]);
        expect(state.page.value).toBe(2);
    });

    it('should clear the page even when the values show none, as a page write may still be on its way', () => {
        const { store, calls } = createStore({ q: 'a' });
        const state = usePaginationState(store, { limit: 10 });

        state.store.set({ q: 'b' });

        expect(calls).toEqual([{ q: 'b', page: '' }]);
    });

    it('should read the values of the given store through its store', () => {
        const { store, values } = createStore({ page: '3' });
        const state = usePaginationState(store, { limit: 10 });

        expect(state.store.values).toBe(values);
    });

    it('should return to page 1 when a filter state over its store changes or resets', () => {
        const store = createMemoryFilterStore({ q: 'a', page: '4' });
        const state = usePaginationState(store, { limit: 10 });
        const filters = useFilterState(state.store, ['q'] as const);

        expect(filters.active.value).toBe(true);

        filters.reset();

        expect(store.values.value).toEqual({});
        expect(state.page.value).toBe(1);

        state.set(2);
        filters.set({ q: 'b' });

        expect(store.values.value).toEqual({ q: 'b' });
    });
});
