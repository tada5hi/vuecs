import { 
    describe, 
    expect, 
    it, 
    vi, 
} from 'vitest';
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

    it('is inactive when no key is set', () => {
        const store = createMemoryFilterStore({ sort: 'name' });
        const state = useFilterState(store, ['q'] as const, { extra: ['path'] });

        expect(state.active.value).toBe(false);
    });
});
