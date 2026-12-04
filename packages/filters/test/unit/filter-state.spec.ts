import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { storeParam } from '@vuecs/core';
import { flushPromises } from '@vue/test-utils';
import { ref } from 'vue';
import type { FilterStore } from '../../src';
import { createMemoryFilterStore, useFilterState } from '../../src';

describe('useFilterState', () => {
    it('reads every key, empty when the store has none', () => {
        const state = useFilterState(createMemoryFilterStore(), ['q', 'status'] as const);

        expect(state.values.value).toEqual({ q: '', status: '' });
    });

    it('writes a patch through the store', () => {
        const store = createMemoryFilterStore();
        const state = useFilterState(store, ['q', 'status'] as const);

        state.set({ q: 'a' });
        expect(store.values.value).toEqual({ q: 'a' });
        expect(state.values.value).toEqual({ q: 'a', status: '' });
    });

    it('reset clears the keys and the extra keys and nothing else', () => {
        const store = createMemoryFilterStore({
            q: 'a',
            path: 'x',
            sort: 'name',
        });
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, ['q'] as const, { extra: ['path'] });

        state.reset();
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith({ q: '', path: '' });
        expect(store.values.value).toEqual({ sort: 'name' });
    });

    it('active counts the extra keys', () => {
        const store = createMemoryFilterStore({ path: 'x' });

        expect(useFilterState(store, ['q'] as const, { extra: ['path'] }).active.value).toBe(true);
        expect(useFilterState(store, ['q'] as const).active.value).toBe(false);
    });

    it('neither counts nor resets a key it does not declare, such as the page', () => {
        const store = createMemoryFilterStore({ page: '3' });
        const state = useFilterState(store, ['q'] as const);

        expect(state.active.value).toBe(false);

        state.set({ q: 'a' });
        state.reset();
        expect(store.values.value).toEqual({ page: '3' });
    });
});

describe('useFilterState with a schema', () => {
    const schema = {
        archived: storeParam.boolean(),
        age: storeParam.number(),
        role: storeParam.enum(['admin', 'editor']),
        status: storeParam.array(),
        page: storeParam.number({ default: 1 }),
    };

    const createStore = () => createMemoryFilterStore({
        archived: 'true',
        age: 'x',
        role: 'admin',
        status: 'a,b',
    });

    it('reads every key through its param', () => {
        const state = useFilterState(createStore(), schema);

        expect(state.values.value).toEqual({
            archived: true,
            age: undefined,
            role: 'admin',
            status: ['a', 'b'],
            page: 1,
        });
    });

    it('writes one key serialized, the empty value removing it', async () => {
        const store = createMemoryFilterStore({ page: '3' });
        const state = useFilterState(store, schema);

        await state.set('archived', false);
        expect(store.values.value).toEqual({ archived: 'false', page: '3' });

        await state.set('page', 1);
        expect(store.values.value).toEqual({ archived: 'false' });
    });

    it('writes a patch in one store call', async () => {
        const store = createStore();
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, schema);

        await state.set({ archived: true, status: [] });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith({ archived: 'true', status: '' });
    });

    it('ignores a key outside the schema', async () => {
        const store = createStore();
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, ['q']);

        const patch = { q: 'a', other: 'b' };

        await state.set(patch);
        expect(spy).toHaveBeenCalledWith({ q: 'a' });
    });

    it('unsets keys in one store call', async () => {
        const store = createStore();
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, schema);

        await state.unset('status', 'role');
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith({ status: '', role: '' });
        expect(state.values.value.role).toBeUndefined();
    });

    it('reset clears the declared and the extra keys in one store call', async () => {
        const store = createMemoryFilterStore({
            archived: 'true',
            path: 'x',
            sort: 'name',
        });
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, schema, { extra: ['path'] });

        await state.reset();
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith({
            archived: '',
            age: '',
            role: '',
            status: '',
            page: '',
            path: '',
        });
        expect(store.values.value).toEqual({ sort: 'name' });
    });

    it('resolves a write only once the store resolved it', async () => {
        const deferred = Promise.withResolvers<void>();
        const store: FilterStore = {
            values: ref({}),
            set: () => deferred.promise,
        };
        const state = useFilterState(store, schema);
        const settled = vi.fn();

        state.set('archived', true).then(settled);
        state.unset('role').then(settled);
        state.reset().then(settled);
        await flushPromises();
        expect(settled).not.toHaveBeenCalled();

        deferred.resolve();
        await flushPromises();
        expect(settled).toHaveBeenCalledTimes(3);
    });

    it('removes a key written undefined or null without serializing it', async () => {
        const store = createStore();
        const spy = vi.spyOn(store, 'set');
        const state = useFilterState(store, schema);
        const patch: Record<string, unknown> = { status: undefined, role: null };

        await state.set(patch);
        expect(spy).toHaveBeenCalledWith({ status: '', role: '' });
        expect(state.values.value.status).toEqual([]);
    });

    it('binds a key to its raw store string', () => {
        const store = createStore();
        const state = useFilterState(store, schema);
        const binding = state.bind('status');

        expect(binding.modelValue).toBe('a,b');

        binding['onUpdate:modelValue']('c');
        expect(store.values.value.status).toBe('c');
    });
});
