import type { StoreParam, StoreParamArrayOptions, StoreParamNumberOptions } from './types';

function string(): StoreParam<string> {
    return {
        parse: (raw) => raw,
        serialize: (value) => value,
    };
}

function number(): StoreParam<number | undefined>;
function number(options: StoreParamNumberOptions & { default: number }): StoreParam<number>;
function number(options?: StoreParamNumberOptions): StoreParam<number | undefined>;
function number(options: StoreParamNumberOptions = {}): StoreParam<number | undefined> {
    const fallback = options.default;

    return {
        parse: (raw) => {
            // `Number()` reads `''` and padded input as numbers; a store value
            // is either exactly a number or not one.
            if (raw === '' || raw.trim() !== raw) {
                return fallback;
            }

            const value = Number(raw);

            return Number.isFinite(value) ? value : fallback;
        },
        serialize: (value) => {
            if (value === undefined || !Number.isFinite(value) || value === fallback) {
                return '';
            }

            return String(value);
        },
    };
}

function boolean(): StoreParam<boolean | undefined> {
    return {
        parse: (raw) => {
            if (raw === 'true') {
                return true;
            }

            if (raw === 'false') {
                return false;
            }

            return undefined;
        },
        serialize: (value) => (value === undefined ? '' : String(value)),
    };
}

function enumeration<const V extends string>(values: readonly V[]): StoreParam<V | undefined> {
    return {
        parse: (raw) => values.find((value) => value === raw),
        serialize: (value) => value ?? '',
    };
}

function array(options: StoreParamArrayOptions = {}): StoreParam<string[]> {
    const separator = options.separator ?? ',';

    return {
        parse: (raw) => (raw ? raw.split(separator).filter((entry) => entry !== '') : []),
        serialize: (value) => value.filter((entry) => entry !== '').join(separator),
    };
}

/**
 * Params for the typed value of a store key, for state built on a
 * `KeyValueStore`. Unset and invalid input read as the param's empty value
 * (`''`, `undefined`, `[]` or the given default), which is written as no key.
 */
export const storeParam = {
    /** A string; `''` when unset. */
    string,
    /** A finite number; `undefined` (or the default) when unset or invalid. */
    number,
    /** `'true'` / `'false'`; `undefined` otherwise. */
    boolean,
    /** One of the given values; `undefined` otherwise. */
    enum: enumeration,
    /** Values joined by a separator (`','`); empty entries dropped, not trimmed. */
    array,
};
