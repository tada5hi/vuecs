import { describe, expect, it } from 'vitest';
import { ref } from 'vue';
import { createHydrationStore } from '../../src/runtime/utils/hydration';

describe('createHydrationStore', () => {
    it('stores a plain JSON clone', () => {
        const state = ref<Record<string, unknown>>({});
        const store = createHydrationStore(state);
        const items = [{ name: 'A', meta: { run: () => {} } }];

        store.set('nav', items);

        expect(store.get('nav')).toEqual([{ name: 'A', meta: {} }]);
        expect(store.get('nav')).not.toBe(items);
        expect(store.get('other')).toBeUndefined();
    });

    it('treats cleared state as empty', () => {
        const state = ref<Record<string, unknown> | undefined>({});
        const store = createHydrationStore(state);

        state.value = undefined;

        expect(store.get('nav')).toBeUndefined();

        store.set('nav', [1]);

        expect(store.get('nav')).toEqual([1]);
    });

    it('throws for a value that cannot be serialized', () => {
        const store = createHydrationStore(ref({}));
        const circular: Record<string, unknown> = {};

        circular.self = circular;

        expect(() => store.set('nav', circular)).toThrow(TypeError);
        expect(store.get('nav')).toBeUndefined();
    });
});
