import type {
    ComponentDefaultValues,
    CoreOptions,
    KeyValueStore,
    ThemeElementDefinition,
} from '@vuecs/core';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';

export type PaginationMeta = {
    busy?: boolean;
    total: number;
    limit: number;
    offset: number;
    page: number;
};

export type PaginationThemeClasses = {
    root: string;
    item: string;
    link: string;
    linkActive: string;
    ellipsis: string;
};

export type PaginationDefaults = {
    firstIcon: string;
    prevIcon: string;
    nextIcon: string;
    lastIcon: string;
    firstLabel: string;
    prevLabel: string;
    nextLabel: string;
    lastLabel: string;
    pageLabel: (page: number) => string;
    /** Accessible name of the root when it renders as `<nav>`. */
    label: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        pagination?: ThemeElementDefinition<PaginationThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        pagination?: ComponentDefaultValues<PaginationDefaults>;
    }
}

/** Options of `usePaginationState`. */
export type PaginationStateOptions = {
    /** The store key the page is kept under. Defaults to `'page'`. */
    key?: string;
    /**
     * Items per page; a ref or getter is followed. A change returns to
     * page 1. A value that is not positive and finite reads as 0: one page.
     */
    limit: MaybeRefOrGetter<number>;
};

/** Return value of `usePaginationState`; bind it as `<VCPagination :state>`. */
export type PaginationState = {
    /** The 1-based page; a missing or malformed value reads as 1. */
    page: ComputedRef<number>;
    /** The item offset of `page`. */
    offset: ComputedRef<number>;
    /** Items per page; 0 when the given limit is not positive and finite. */
    limit: ComputedRef<number>;
    /** Write a page; page 1 (or less) removes the key. */
    set(page: number): void | Promise<void>;
    /**
     * The given store, wrapped: a patch that changes another key also clears
     * the page in the same patch. Pass it to `useFilterState` / `useTableSortState`.
     */
    store: KeyValueStore;
};

export type Options = CoreOptions;
