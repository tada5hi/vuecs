import type {
    CoreOptions,
    KeyValueStore,
    KeyValueStorePatch,
    StoreParam,
} from '@vuecs/core';
import type { ComputedRef } from 'vue';

/**
 * A write to a filter store. `''`, `null` and `undefined` remove the key.
 * An alias of `KeyValueStorePatch` from `@vuecs/core`.
 */
export type FilterStorePatch = KeyValueStorePatch;

/**
 * Where filter values live (memory, the route query, ...). An alias of
 * `KeyValueStore` from `@vuecs/core`, the store the table's sort and the
 * pagination bind to as well.
 */
export type FilterStore = KeyValueStore;

/**
 * The typed keys of a filter state: a `StoreParam` from `@vuecs/core`
 * (`storeParam.boolean()`, `storeParam.array()`, ...) per key.
 */
export type FilterStateSchema = Record<string, StoreParam<unknown>>;

/**
 * Options of `useFilterState`.
 */
export type FilterStateOptions = {
    /**
     * Keys another composable writes: reset clears them and they count
     * towards `active`, but they are never read into `values`.
     */
    extra?: readonly string[],
};

/**
 * The props binding a filter control to the raw store string of one key.
 */
export type FilterBinding = {
    /**
     * The raw store value, `''` when unset.
     */
    modelValue: string,
    /**
     * Write the raw value through the store as-is.
     */
    'onUpdate:modelValue': (value: string) => void,
};

/**
 * The filter state of one page over a {@link FilterStore}. `V` holds the
 * typed value per key; it defaults to strings (the key-list shorthand).
 */
export type FilterState<K extends string, V extends Record<K, unknown> = Record<K, string>> = {
    /**
     * Every declared key, parsed by its param (`''` for an unset string key).
     */
    values: ComputedRef<Readonly<V>>,
    /**
     * Write one key through the store; its empty value, `null` or
     * `undefined` removes the key.
     * Settles once the store applied the write (see `KeyValueStore.set`).
     */
    set<P extends K>(key: P, value: V[P] | null | undefined): Promise<void>,
    /**
     * Write several keys in one store write; `null` / `undefined` remove a
     * key, keys outside the state are ignored. Settles once the store
     * applied the write.
     */
    set(patch: { [P in K]?: V[P] | null }): Promise<void>,
    /**
     * Remove the given keys in one store write.
     */
    unset(...keys: K[]): Promise<void>,
    /**
     * Clear the declared and the extra keys, and nothing else, in one
     * store write.
     */
    reset(): Promise<void>,
    /**
     * Whether any declared or extra key is set.
     */
    active: ComputedRef<boolean>,
    /**
     * Bind a control (`<VCFilterSelect v-bind="state.bind('status')">`) to
     * the raw store string of a key. Reads the store when called: call it
     * in a template or render function.
     */
    bind(key: K): FilterBinding,
};

/**
 * Options of the plugin `install` function.
 */
export type Options = CoreOptions;
