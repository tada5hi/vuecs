import type { StoreParam, StoreParamValue } from '@vuecs/core';
import { readStoreValue, storeParam } from '@vuecs/core';
import { computed } from 'vue';
import type {
    FilterBinding,
    FilterState,
    FilterStateOptions,
    FilterStateSchema,
    FilterStore,
    FilterStorePatch,
} from '../types';

/** `Array.isArray` does not narrow a `readonly` array out of a union. */
function isKeyList(keys: readonly string[] | FilterStateSchema): keys is readonly string[] {
    return Array.isArray(keys);
}

/** The key-list shorthand reads every key as a string. */
function toSchema(keys: readonly string[] | FilterStateSchema): FilterStateSchema {
    if (!isKeyList(keys)) {
        return keys;
    }

    const schema: FilterStateSchema = Object.create(null);

    for (const key of keys) {
        schema[key] = storeParam.string();
    }

    return schema;
}

/**
 * The filter state of one page over a store: the declared keys as values,
 * writes through the store, reset and an `active` flag.
 *
 * The keys are a list (every value a string) or a schema with a
 * `StoreParam` from `@vuecs/core` per key (typed values). Writes return a
 * promise that settles once the store applied them.
 */
export function useFilterState<K extends string>(
    store: FilterStore,
    keys: readonly K[],
    options?: FilterStateOptions,
): FilterState<K>;
export function useFilterState<S extends FilterStateSchema>(
    store: FilterStore,
    schema: S,
    options?: FilterStateOptions,
): FilterState<keyof S & string, { [P in keyof S]: StoreParamValue<S[P]> }>;
export function useFilterState(
    store: FilterStore,
    keys: readonly string[] | FilterStateSchema,
    options: FilterStateOptions = {},
): FilterState<string, Record<string, unknown>> {
    const schema = toSchema(keys);
    const declared = Object.keys(schema);
    const extra = options.extra ?? [];

    const write = async (patch: FilterStorePatch): Promise<void> => {
        await store.set(patch);
    };

    const values = computed(() => {
        const output: Record<string, unknown> = Object.create(null);

        for (const [key, param] of Object.entries(schema)) {
            output[key] = param.parse(readStoreValue(store.values.value, key));
        }

        return output;
    });

    function set(keyOrPatch: string | Record<string, unknown>, value?: unknown): Promise<void> {
        const entries: [string, unknown][] = typeof keyOrPatch === 'string' ?
            [[keyOrPatch, value]] :
            Object.entries(keyOrPatch);
        const patch: FilterStorePatch = Object.create(null);

        for (const [key, entry] of entries) {
            // A key outside the schema is ignored, even one `Object.prototype` has.
            const param: StoreParam<unknown> | undefined = Object.hasOwn(schema, key) ? schema[key] : undefined;

            // `undefined` / `null` remove the key; a param such as
            // `storeParam.array()` cannot serialize them.
            if (param) {
                patch[key] = entry === undefined || entry === null ? '' : param.serialize(entry);
            }
        }

        return write(patch);
    }

    const clear = (list: readonly string[]): Promise<void> => {
        const patch: FilterStorePatch = Object.create(null);

        for (const key of list) {
            patch[key] = '';
        }

        return write(patch);
    };

    const active = computed(() => [...declared, ...extra]
        .some((key) => readStoreValue(store.values.value, key) !== ''));

    const bind = (key: string): FilterBinding => ({
        modelValue: readStoreValue(store.values.value, key),
        'onUpdate:modelValue': (value: string) => {
            void store.set({ [key]: value });
        },
    });

    return {
        values,
        set,
        unset: (...list) => clear(list),
        reset: () => clear([...declared, ...extra]),
        active,
        bind,
    };
}
