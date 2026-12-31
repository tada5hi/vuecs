import type { App } from 'vue';
import { inject, provide } from '../utils';
import type { HydrationStore } from './types';

const HYDRATION_STORE_SYMBOL = Symbol.for('VCHydrationStore');

/** Provide the store app-wide. An already provided store is kept. */
export function provideHydrationStore(store: HydrationStore, app?: App): void {
    provide(HYDRATION_STORE_SYMBOL, store, app);
}

export function injectHydrationStore(app?: App): HydrationStore | undefined {
    return inject<HydrationStore>(HYDRATION_STORE_SYMBOL, app);
}
