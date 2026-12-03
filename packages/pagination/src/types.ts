import type { ComponentDefaultValues, CoreOptions, ThemeElementDefinition } from '@vuecs/core';
import type {
    ComputedRef,
    MaybeRefOrGetter,
    Ref,
    WatchSource,
} from 'vue';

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

/**
 * The string-valued store `usePaginationState` reads and writes. Structural,
 * so any store of this shape (e.g. a `@vuecs/filters` `FilterStore`) fits.
 */
export type PaginationStore = {
    values: Readonly<Ref<Record<string, string>>>;
    set(patch: Record<string, string | null | undefined>): void;
};

/** Options of `usePaginationState`. */
export type PaginationStateOptions = {
    /** The store key the page is kept under. Defaults to `'page'`. */
    key?: string;
    /** Items per page; a ref or getter is followed. */
    limit: MaybeRefOrGetter<number>;
    /**
     * Returns to page 1 (removes the key) whenever it changes, e.g.
     * `() => [filters.values.value, sort.value]`. A change that carries a
     * new page along (back / forward to another URL) keeps that page.
     */
    resetOn?: WatchSource;
};

/** Return value of `usePaginationState`; bind it as `<VCPagination :state>`. */
export type PaginationState = {
    /** The 1-based page; a missing or malformed value reads as 1. */
    page: ComputedRef<number>;
    /** The item offset of `page`. */
    offset: ComputedRef<number>;
    /** Items per page. */
    limit: ComputedRef<number>;
    /** Write a page; page 1 (or less) removes the key. */
    set(page: number): void;
};

export type Options = CoreOptions;
