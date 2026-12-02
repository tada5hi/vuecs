/** `true` for a value that renders the placeholder: `undefined`, `null` or `''` (`0` is a real value). */
export function isEmptyValue(value: unknown): value is undefined | null | '' {
    return value === undefined || value === null || value === '';
}
