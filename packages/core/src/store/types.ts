import type { Ref } from 'vue';

/**
 * A write to a {@link KeyValueStore}. `''`, `null` and `undefined` remove the key.
 */
export type KeyValueStorePatch = Record<string, string | null | undefined>;

/**
 * Where page state such as filters, a sort or a page lives: memory, the
 * route query, ... A store holds strings only, the same as a URL query;
 * typed values are parsed by the state built on it (see {@link StoreParam}).
 */
export type KeyValueStore = {
    /**
     * The current non-empty values by key. Strings only: a store holds what
     * a URL query can.
     */
    values: Readonly<Ref<Readonly<Record<string, string>>>>,
    /**
     * Apply a patch; keys written empty are removed. A store may apply the
     * patch later (a route store: after the navigation); the returned
     * promise then settles once `values` reflects it or the write is known
     * lost. It never rejects.
     */
    set(patch: KeyValueStorePatch): void | Promise<void>,
};

/**
 * Reads and writes the typed value of one store key.
 */
export type StoreParam<T> = {
    /**
     * Read the raw store value (`''` when unset). Invalid input reads as
     * the param's empty value.
     */
    parse(raw: string): T,
    /**
     * Write a value; `''` removes the key.
     */
    serialize(value: T): string,
};

/**
 * The value type of a {@link StoreParam}.
 */
export type StoreParamValue<P> = P extends StoreParam<infer T> ? T : never;

/**
 * Options of `storeParam.number`.
 */
export type StoreParamNumberOptions = {
    /**
     * The value read when the key is unset or invalid. Writing it removes
     * the key, so the default never shows in a URL.
     */
    default?: number,
};

/**
 * Options of `storeParam.array`.
 */
export type StoreParamArrayOptions = {
    /**
     * The separator between the values in the stored string. Defaults to `','`.
     */
    separator?: string,
};
