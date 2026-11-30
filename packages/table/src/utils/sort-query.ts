import type { TableColumn, TableSortState } from '../types';

/**
 * Read a `-createdAt,name` sort value as sort descriptors. A leading `-`
 * means descending. Empty, disallowed and repeated keys are dropped (the
 * first occurrence wins), so only keys in `allowed` come out.
 */
export function parseTableSort(value: string, allowed: readonly string[]): TableSortState {
    const output: TableSortState = [];

    for (const part of value.split(',')) {
        const raw = part.trim();
        const key = raw.startsWith('-') ? raw.slice(1) : raw;

        const repeated = output.some((item) => item.key === key);

        if (repeated || !key || !allowed.includes(key)) {
            continue;
        }

        output.push({ key, direction: raw.startsWith('-') ? 'desc' : 'asc' });
    }

    return output;
}

/**
 * Write sort descriptors as a `-createdAt,name` value. The inverse of
 * {@link parseTableSort}; no descriptors give an empty string.
 */
export function serializeTableSort(state: TableSortState): string {
    return state
        .map((item) => (item.direction === 'desc' ? `-${item.key}` : item.key))
        .join(',');
}

/**
 * Mark the columns whose key is in `allowed` as sortable. Other columns
 * are returned untouched.
 */
export function withSortableColumns<T>(
    columns: TableColumn<T>[],
    allowed: readonly string[],
): TableColumn<T>[] {
    return columns.map((column) => (allowed.includes(String(column.key)) ?
        { ...column, sortable: true } :
        column));
}
