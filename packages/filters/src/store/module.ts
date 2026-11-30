import { shallowRef } from 'vue';
import type { FilterStore, FilterStorePatch } from '../types';

/**
 * A filter store held in memory. The record is replaced, never mutated, and
 * only when a patch changes a key.
 */
export function createMemoryFilterStore(initial: Record<string, string> = {}): FilterStore {
    // No prototype: a `__proto__` key is an ordinary own property.
    const record: Record<string, string> = Object.create(null);

    for (const [key, value] of Object.entries(initial)) {
        if (value !== '') {
            record[key] = value;
        }
    }

    const values = shallowRef<Record<string, string>>(record);

    const set = (patch: FilterStorePatch): void => {
        const next: Record<string, string> = Object.assign(Object.create(null), values.value);
        let changed = false;

        for (const [key, value] of Object.entries(patch)) {
            if (value === '' || value === null || value === undefined) {
                if (Object.hasOwn(next, key)) {
                    delete next[key];
                    changed = true;
                }
            } else if (next[key] !== value) {
                next[key] = value;
                changed = true;
            }
        }

        if (changed) {
            values.value = next;
        }
    };

    return { values, set };
}
