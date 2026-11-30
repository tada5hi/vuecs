import type { CoreOptions } from '@vuecs/core';
import type { ComputedRef, Ref } from 'vue';

/**
 * A write to a filter store. `''`, `null` and `undefined` remove the key.
 */
export type FilterStorePatch = Record<string, string | null | undefined>;

/**
 * Where filter values live (memory, the route query, ...). Structurally
 * compatible with the table's sort store.
 */
export type FilterStore = {
    /**
     * The current non-empty values by key.
     */
    values: Readonly<Ref<Record<string, string>>>,
    /**
     * Apply a patch; keys written empty are removed.
     */
    set(patch: FilterStorePatch): void,
};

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
 * The filter state of one page over a {@link FilterStore}.
 */
export type FilterState<K extends string> = {
    /**
     * Every declared key, `''` when unset.
     */
    values: ComputedRef<Record<K, string>>,
    /**
     * Write a patch through the store.
     */
    set(patch: Partial<Record<K, string | null | undefined>>): void,
    /**
     * Clear the declared and the extra keys, and nothing else.
     */
    reset(): void,
    /**
     * Whether any declared or extra key is set.
     */
    active: ComputedRef<boolean>,
};

/**
 * Options of the plugin `install` function.
 */
export type Options = CoreOptions;
