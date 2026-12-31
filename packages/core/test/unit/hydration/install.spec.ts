import { describe, expect, it } from 'vitest';
import { createSSRApp } from 'vue';
import type { HydrationStore } from '../../../src';
import { injectHydrationStore, provideHydrationStore } from '../../../src';

const createStore = (): HydrationStore => ({ get: () => undefined, set: () => {} });

describe('hydration store', () => {
    it('is undefined unless provided', () => {
        expect(injectHydrationStore(createSSRApp({}))).toBeUndefined();
    });

    it('keeps the first store and scopes it to the app', () => {
        const app = createSSRApp({});
        const store = createStore();

        provideHydrationStore(store, app);
        provideHydrationStore(createStore(), app);

        expect(injectHydrationStore(app)).toBe(store);
        expect(injectHydrationStore(createSSRApp({}))).toBeUndefined();
    });
});
