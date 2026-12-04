/**
 * The value of `key` in a store record, `''` when the record does not own
 * it (even when `Object.prototype` has it).
 */
export function readStoreValue(record: Readonly<Record<string, string>>, key: string): string {
    return Object.hasOwn(record, key) ? record[key] ?? '' : '';
}
