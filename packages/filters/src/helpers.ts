import { FILTER_ANY_VALUE, FILTER_VALUE_SEPARATOR } from './constants';

/**
 * The in-control value of the "any" option: {@link FILTER_ANY_VALUE}, extended
 * until no supplied option value equals it.
 */
export function resolveAnyValue(values: readonly string[]): string {
    let value: string = FILTER_ANY_VALUE;

    while (values.includes(value)) {
        value += '_';
    }

    return value;
}

/**
 * Split the stored value of a multiple-choice filter into its values.
 * Empty entries are dropped, so `''` yields `[]` ("any"). Entries are not
 * trimmed: `'a, b'` yields `['a', ' b']`.
 */
export function splitFilterValues(value: string, separator: string = FILTER_VALUE_SEPARATOR): string[] {
    if (!value) {
        return [];
    }

    return value.split(separator).filter((entry) => entry !== '');
}

/**
 * Join the values of a multiple-choice filter into the stored string.
 * Empty values are dropped, so `[]` yields `''` ("any").
 */
export function joinFilterValues(values: readonly string[], separator: string = FILTER_VALUE_SEPARATOR): string {
    return values.filter((entry) => entry !== '').join(separator);
}

/**
 * The selection a multiple-choice control shows for `value`: its entries in
 * option order, or `undefined` when an entry is not one of `options` (e.g. it
 * carries a query-syntax marker such as `!a`), so the control shows nothing
 * selected rather than a partial, wrong selection.
 */
export function resolveFilterSelection(
    value: string,
    options: readonly string[],
    separator: string,
): string[] | undefined {
    const entries = splitFilterValues(value, separator);

    const unshowable = entries.some((entry) => !options.includes(entry));

    if (unshowable) {
        return undefined;
    }

    return options.filter((option) => entries.includes(option));
}

/**
 * The stored value of a picked selection: the picked option values in option
 * order, joined by `separator`.
 */
export function serializeFilterSelection(
    picked: readonly unknown[],
    options: readonly string[],
    separator: string,
): string {
    const values = picked.map(String);

    return joinFilterValues(options.filter((option) => values.includes(option)), separator);
}
