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

    it('keeps the record when a patch changes nothing', () => {
        const store = createMemoryFilterStore({ a: 'x' });
        const before = store.values.value;

        store.set({ a: 'x', b: '' });
        expect(store.values.value).toBe(before);
    });
});
