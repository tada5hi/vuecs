import { shallowRef } from 'vue';
import type { FilterStore, FilterStorePatch } from '../types';

/**
 * A filter store held in memory. The record is replaced, never mutated, and
 * only when a patch changes a key.
 */
export function createMemoryFilterStore(initial: Record<string, string> = {}): FilterStore {
    const record: Record<string, string> = {};

    for (const [key, value] of Object.entries(initial)) {
        if (value !== '') {
            record[key] = value;
        }
    }

    const values = shallowRef<Record<string, string>>(record);

    const set = (patch: FilterStorePatch): void => {
        const next = { ...values.value };
        let changed = false;

        for (const [key, value] of Object.entries(patch)) {
            if (value === '' || value === null || value === undefined) {
                if (key in next) {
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
