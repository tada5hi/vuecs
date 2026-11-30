import { describe, expect, it } from 'vitest';
import { createMemoryFilterStore } from '../../src';

describe('createMemoryFilterStore', () => {
    it('drops empty initial values', () => {
        const store = createMemoryFilterStore({ a: 'x', b: '' });

        expect(store.values.value).toEqual({ a: 'x' });
    });

    it('removes a key written empty, null or undefined', () => {
        const store = createMemoryFilterStore({
            a: 'x', 
            b: 'y', 
            c: 'z', 
        });

        store.set({
            a: '', 
            b: null, 
            c: undefined, 
        });
        expect(store.values.value).toEqual({});
    });

    it('replaces the record on a write', () => {
        const store = createMemoryFilterStore({ a: 'x' });
        const before = store.values.value;

        store.set({ a: 'y' });
        expect(store.values.value).not.toBe(before);
        expect(store.values.value).toEqual({ a: 'y' });
    });

    it('keeps the record when a patch changes nothing', () => {
        const store = createMemoryFilterStore({ a: 'x' });
        const before = store.values.value;

        store.set({ a: 'x', b: '' });
        expect(store.values.value).toBe(before);
    });

    it('does not mutate the initial record', () => {
        const initial = { a: 'x' };
        const store = createMemoryFilterStore(initial);

        store.set({ a: 'y', b: 'z' });
        expect(initial).toEqual({ a: 'x' });
    });
});
