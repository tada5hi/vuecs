import type { CoreOptions, ThemeElementDefinition, VNodeClass  } from '@vuecs/core';

import '../assets/index.css';
import './defaults';
import './vue';

// ──────────────────────────────────────────────────────────────────────────
// Column shape (plan 028 §"Column definition shape")
// ──────────────────────────────────────────────────────────────────────────

/**
 * Bare-string shorthand: `'name'` is equivalent to
 * `{ key: 'name', label: startCase('name') }`.
 */
export type TableColumnRaw<Row = unknown, K extends string = string> =    | K |
    TableColumn<Row, K>;

export type TableColumnFormatterCtx<Row, K extends string = string> = {
    value: unknown;
    key: K;
    row: Row;
};

export type TableColumnHeaderAttrsCtx<K extends string = string> = {
    key: K;
    type: 'top' | 'bottom';
};



// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
export interface TableColumn<Row = unknown, K extends string = string> {
    /** Key into the row object. Used as the cell value default and the slot suffix. */
    key: K;

    /** Heading text. Defaults to `startCase(key)`. Override per-column via `#header-<key>` slot. */
    label?: string;

    /** Optional class string applied to BOTH `<th>` AND `<td>` for this column. */
    class?: VNodeClass;

    /** Class concatenated onto the `<th>` (in addition to `class`). Additive, not replacing. */
    headerClass?: VNodeClass;

    /** Class concatenated onto the `<td>` (in addition to `class`). Additive, not replacing. */
    cellClass?: VNodeClass;

    /** Marks the column sortable. Click / Enter / Space cycles sort state and emits `update:sort`. */
    sortable?: boolean;

    /**
     * Value accessor when the row's value isn't `row[key]`.
     * - String: dot-path (e.g. `'profile.email'`) — resolved against `row` at render time.
     * - Function: `(row) => unknown` — full custom resolution.
     */
    accessor?: string | ((row: Row) => unknown);

    /**
     * Default cell renderer when `#cell-<key>` slot isn't provided.
     * Object-arg shape (matches `cellAttrs` / `headerAttrs`).
     */
    formatter?: (ctx: TableColumnFormatterCtx<Row, K>) => string;

    /**
     * Render this column's `<td>` as `<th scope="row">` instead.
     * Highest-leverage a11y switch for entity-name columns: screen readers
     * announce row-header + column-header for every other cell in the row.
     */
    isRowHeader?: boolean;

    /**
     * Per-cell attribute escape hatch — applied to the `<td>` (or `<th>` when
     * `isRowHeader`). Object form is static; function form receives the same
     * ctx as `formatter`. Common uses: `data-testid`, ARIA labels.
     */
    cellAttrs?:
        | Record<string, unknown> |
        ((ctx: TableColumnFormatterCtx<Row, K>) => Record<string, unknown>);

    /**
     * Per-header attribute escape hatch — applied to the `<th>`. Object form
     * is static; function form receives `{ key, type }` where `type` is
     * `'top'` (header band) or `'bottom'` (footer band, when present).
     */
    headerAttrs?:
        | Record<string, unknown> |
        ((ctx: TableColumnHeaderAttrsCtx<K>) => Record<string, unknown>);

    /** Native `<th title="…">`. */
    headerTitle?: string;

    /** Native `<th abbr="…">`. */
    headerAbbr?: string;

    /**
     * `position: sticky; left: 0` on this column's `<th>` + `<td>`. Theme owns
     * the CSS (each shipping theme adds a `stickyColumn` variant axis on
     * `tableCell` / `tableHeadCell`).
     */
    stickyColumn?: boolean;

    /** Default direction when this column is sorted for the first time. Defaults to `'asc'`. */
    initialSortDirection?: 'asc' | 'desc';

    /**
     * Custom comparator for client-side sort (plan 033 v1.x-B). Receives
     * the two resolved values from `accessor` (or `formatter` output when
     * `sortByFormatted: true`) — same ergonomics as
     * `Array.prototype.sort`. Return a negative number when `a` should
     * come first, positive for `b`, zero when equal.
     *
     * Use for semver, IP addresses, locale-aware strings, custom epochs,
     * or any value where the default `<` / `>` ordering is wrong.
     */
    sortFn?: (a: unknown, b: unknown) => number;
    /**
     * When `true`, client-side sort compares the formatter output rather
     * than the raw accessor value. Default `false` — sort by raw value
     * so dates / numbers sort chronologically / numerically even when
     * the cell displays "2 days ago" / "$1,234.56". (plan 033 v1.x-B)
     */
    sortByFormatted?: boolean;
    /**
     * Client-side sort null-handling override. By default, `null` /
     * `undefined` values sort to the END regardless of direction
     * ("missing data lives at the bottom"). Set `true` to float them to
     * the start instead. (plan 033 v1.x-B)
     */
    nullsFirst?: boolean;
}

// ──────────────────────────────────────────────────────────────────────────
// Row-meta convention (plan 028 §"Row-meta escape hatch")
// ──────────────────────────────────────────────────────────────────────────

export type RowVariant =    | 'success' |
    'warning' |
    'error' |
    'info' |
    'neutral' |
    'primary';

/**
 * Row-meta escape hatch. Underscore-prefixed fields on the data row itself
 * control visual state without forcing consumers to wire a function prop or
 * additional column.
 *
 *   const users: WithRowMeta<User>[] = [
 *       { id: 1, name: 'Alice', _rowVariant: 'warning' },
 *       { id: 2, name: 'Bob',   _cellVariants: { email: 'error' } },
 *   ];
 *
 * Underscore prefix prevents collision with real data keys. Consumers that
 * send rows back to a server should strip these client-side fields.
 */
export type WithRowMeta<T> = T & {
    /** Applied to the entire `<tr>` via `tableRow.rowVariant.<value>`. */
    _rowVariant?: RowVariant | null;
    /** Applied per-cell — keyed by column key — via `tableCell.cellVariant.<value>`. */
    _cellVariants?: Partial<Record<keyof T & string, RowVariant>>;
};

// ──────────────────────────────────────────────────────────────────────────
// Sort
// ──────────────────────────────────────────────────────────────────────────

export type SortDirection = 'asc' | 'desc';

/**
 * A single sort step. The array form `SortDescriptor[]` is the public
 * shape of `v-model:sort` from v1.x-B onward — single-column sort
 * becomes an array of length 0 or 1.
 */
export type SortDescriptor = {
    key: string;
    direction: SortDirection;
};

/**
 * Public sort state shape — always an array since v1.x-B (breaking
 * change from v0.1's `{ key, direction } | null`). An empty array
 * means "no sort active". Multi-key sort appends additional descriptors;
 * the first descriptor is the primary key, the second is the
 * tie-breaker, etc.
 */
export type TableSortState = SortDescriptor[];

// ──────────────────────────────────────────────────────────────────────────
// Theme class maps (one per shipping component — 9 total)
// ──────────────────────────────────────────────────────────────────────────

export type TableThemeClasses = {
    /** The outer `<table>` (or its `<div class="scrollContainer">` wrapper when `:scrollable`). */
    root: string;
    /** The overflow wrapper rendered when `:scrollable` is set. */
    scrollContainer: string;
};

export type TableHeaderThemeClasses = {
    /** The `<thead>` band. */
    root: string;
};

export type TableBodyThemeClasses = {
    /** The `<tbody>` band. */
    root: string;
};

export type TableFooterThemeClasses = {
    /** The `<tfoot>` band. */
    root: string;
};

export type TableRowThemeClasses = {
    /** The `<tr>` element. */
    root: string;
};

export type TableCellThemeClasses = {
    /** The `<td>` element. */
    root: string;
};

export type TableHeadCellThemeClasses = {
    /** The `<th>` element. */
    root: string;
    /** The sort-indicator wrapper rendered alongside the label when `sortable`. */
    sortIcon: string;
};

export type TableEmptyThemeClasses = {
    /** The `<tbody>` (or `<td>` child) carrying the empty-state message. */
    root: string;
};

export type TableLoadingThemeClasses = {
    /** The `<tbody>` band (default) OR the overlay `<div>` (when `:overlay`). */
    root: string;
    /** Applied only in overlay mode. */
    overlay: string;
};

export type TablePlaceholderThemeClasses = {
    /** Outer `<table>` element. */
    root: string;
    /** `<thead>` band (when `:showHeader` is on). */
    header: string;
    /** `<tbody>` band. */
    body: string;
    /** `<tfoot>` band (when `:showFooter` is on). */
    footer: string;
    /** Per-row `<tr>` element. */
    row: string;
    /** Per-cell `<td>` / `<th>` wrapper around the bar. */
    cell: string;
};

export type TableRowExpansionThemeClasses = {
    /** The expansion `<tr>` (sibling of the data `<tr>`). */
    root: string;
    /** The `<td colspan="N">` inside the expansion row. */
    cell: string;
    /** The animated wrapper `<div>` (carries `data-state` + inline `height` from the ResizeObserver). */
    panel: string;
    /** The inner content wrapper `<div>` (measured by the ResizeObserver; consumer-supplied slot content lives here). */
    panelInner: string;
};

export type TableExpandTriggerThemeClasses = {
    /** The trigger `<button>` element. */
    root: string;
    /** The auto-injected chevron `<VCIcon>` inside the button (when `chevron === 'auto'`). */
    icon: string;
};

export type TableExpandTriggerCellThemeClasses = {
    /** The auto-injected leading (or trailing) `<td>` wrapping the trigger button. */
    root: string;
};

export type TableSortIndicatorsThemeClasses = {
    /** The bar container `<div>`. */
    root: string;
    /** The leading `"Sort:"` label. */
    label: string;
    /** The empty-state hint shown when no descriptors are active. */
    empty: string;
    /** The chip wrapper `<div>` (non-interactive — holds the two buttons). */
    chip: string;
    /** The toggle `<button>` inside a chip (cycles asc ↔ desc on click). */
    chipToggle: string;
    /** The 1-based position prefix (`1.`, `2.`, …) inside the toggle button. */
    chipPosition: string;
    /** The column label inside the toggle button. */
    chipLabel: string;
    /** The direction arrow inside the toggle button (↑ / ↓). */
    chipArrow: string;
    /** The `×` remove `<button>` at the trailing edge of a chip. */
    chipRemove: string;
    /**
     * Wrapper element around the "Add column" `<select>`. Optional —
     * themes that style the `<select>` directly leave it empty
     * (Tailwind, Bootstrap). Bulma's `.select` is a wrapper pattern,
     * so theme-bulma populates this slot.
     */
    addWrapper: string;
    /** The "Add column" `<select>` element. */
    add: string;
    /** The "Clear all" trigger. */
    clear: string;
};

// ──────────────────────────────────────────────────────────────────────────
// Theme element registry augmentation
// ──────────────────────────────────────────────────────────────────────────

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        table?: ThemeElementDefinition<TableThemeClasses>;
        tableHeader?: ThemeElementDefinition<TableHeaderThemeClasses>;
        tableBody?: ThemeElementDefinition<TableBodyThemeClasses>;
        tableFooter?: ThemeElementDefinition<TableFooterThemeClasses>;
        tableRow?: ThemeElementDefinition<TableRowThemeClasses>;
        tableCell?: ThemeElementDefinition<TableCellThemeClasses>;
        tableHeadCell?: ThemeElementDefinition<TableHeadCellThemeClasses>;
        tableEmpty?: ThemeElementDefinition<TableEmptyThemeClasses>;
        tableLoading?: ThemeElementDefinition<TableLoadingThemeClasses>;
        tablePlaceholder?: ThemeElementDefinition<TablePlaceholderThemeClasses>;
        tableSortIndicators?: ThemeElementDefinition<TableSortIndicatorsThemeClasses>;
        tableRowExpansion?: ThemeElementDefinition<TableRowExpansionThemeClasses>;
        tableExpandTrigger?: ThemeElementDefinition<TableExpandTriggerThemeClasses>;
        tableExpandTriggerCell?: ThemeElementDefinition<TableExpandTriggerCellThemeClasses>;
    }
}

// ──────────────────────────────────────────────────────────────────────────
// Slot-prop types
// ──────────────────────────────────────────────────────────────────────────

export type TableSlotProps<Row = unknown> = {
    data: Row[];
    busy: boolean;
    columns: TableColumn<Row>[];
    sort: TableSortState;
    setSort: (key: string, opts?: { append?: boolean; direction?: SortDirection }) => void;
};

export type TableBodyRowSlotProps<Row = unknown> = {
    row: Row;
    index: number;
};

export type TableCellSlotProps<Row = unknown> = {
    row: Row;
    value: unknown;
    key: string;
    column: TableColumn<Row>;
    index: number;
};

export type TableHeadCellSlotProps<Row = unknown> = {
    column: TableColumn<Row>;
    key: string;
    sort: SortDirection | null;
    setSort: (direction?: SortDirection) => void;
};

/**
 * Props of the `#sort-indicator` slot on `<VCTableHeadCell>` (and passed
 * through `<VCTable>` / `<VCTableLite>`). Only called for a column
 * that is currently sorted.
 */
export type TableSortIndicatorSlotProps = {
    /** Column key of the sorted header. */
    key: string;
    /** Current sort direction of the column. */
    direction: SortDirection;
    /** 1-based position of the column in the sort state (`1` = primary key). */
    index: number;
    /**
     * The glyph the indicator renders without the slot: the resolved
     * `tableHeadCell` `arrowAsc` / `arrowDesc` default for `direction`.
     * Render it to add something next to the default glyph.
     */
    glyph: string;
};

export type TableExpansionSlotProps<Row = unknown> = {
    row: Row;
    index: number;
};

/**
 * Where the auto-injected trigger column lives. `'none'` opts out of
 * the auto-injection entirely — the consumer is expected to place a
 * `<VCTableExpandTrigger>` somewhere inside the row's data cells.
 */
export type TableExpandableTrigger = 'leading' | 'trailing' | 'none';

// ──────────────────────────────────────────────────────────────────────────
// Generic-component facade (issue #1601)
//
// The reusable `GenericComponentShape<Props, Slots>` helper lives in
// `@vuecs/core` since #1660 (so `@vuecs/table`, `@vuecs/list`, and
// third-party libraries share one helper). `<VCTable>` / `<VCTableLite>`
// import it from there — see `Table.vue` / `TableLite.vue`.
// ──────────────────────────────────────────────────────────────────────────



export type TableEmptyDefaults = {
    /** Default text rendered when `data.length === 0 && !busy && !filtered`. */
    content: string;
    /** Default text rendered when `:filtered` is set (empty-after-filter case). */
    filteredContent: string;
};

export type TableLoadingDefaults = {
    /** Default text rendered during the first-load placeholder + overlay variant. */
    content: string;
};

export type TableExpandTriggerDefaults = {
    /** `aria-label` painted on the trigger button while the row is collapsed. */
    expandLabel: string;
    /** `aria-label` painted on the trigger button while the row is expanded. */
    collapseLabel: string;
    /** Iconify name for the auto-injected chevron icon. Usually wired by `@vuecs/icons-lucide`. */
    chevronIcon: string;
};

export type TableHeadCellDefaults = {
    /** Glyph rendered in a sorted header when its direction is `'asc'`. */
    arrowAsc: string;
    /** Glyph rendered in a sorted header when its direction is `'desc'`. */
    arrowDesc: string;
};

export type TableSortIndicatorsDefaults = {
    /** Leading label rendered before the chip list. */
    label: string;
    /** Empty-state message when no columns are sorted yet. */
    emptyContent: string;
    /** Trigger text for the add-column dropdown. */
    addLabel: string;
    /** Trigger text for the clear-all button. */
    clearLabel: string;
    /** `aria-label` for each chip remove button. */
    removeAriaLabel: string;
    /** `aria-label` for the `role="toolbar"` root. */
    toolbarAriaLabel: string;
    /** Per-chip `title` hint when direction is currently asc. */
    toggleAscTitle: string;
    /** Per-chip `title` hint when direction is currently desc. */
    toggleDescTitle: string;
    /** Glyph rendered when a descriptor's direction is `'asc'`. */
    arrowAsc: string;
    /** Glyph rendered when a descriptor's direction is `'desc'`. */
    arrowDesc: string;
    /** Glyph rendered inside the per-chip remove button. */
    removeGlyph: string;
};

export type Options = CoreOptions;
