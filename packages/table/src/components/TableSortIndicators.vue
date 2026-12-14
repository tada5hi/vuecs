<script lang="ts">
import {
    computed,
    defineComponent,
    h,
    mergeProps,
} from 'vue';
import type {
    ExtractPublicPropTypes,
    PropType,
    PublicProps,
    SlotsType,
} from 'vue';
import type { GenericComponentShape } from '@vuecs/core';
import {
    isDevEnvironment,
    themableProps,
    useComponentDefaults,
    useComponentTheme,
    useThemeProps,
} from '@vuecs/core';
import { useTable } from '../composables/context';
import type {
    SortDescriptor,
    TableColumn,
    TableSortIndicatorsThemeClasses,
    TableSortState,
} from '../types';
import type {} from '../defaults';

const tableSortIndicatorsThemeDefaults = {
    classes: {
        root: 'vc-table-sort-indicators',
        label: 'vc-table-sort-indicators-label',
        empty: 'vc-table-sort-indicators-empty',
        chip: 'vc-table-sort-indicators-chip',
        chipToggle: 'vc-table-sort-indicators-chip-toggle',
        chipPosition: 'vc-table-sort-indicators-chip-position',
        chipLabel: 'vc-table-sort-indicators-chip-label',
        chipArrow: 'vc-table-sort-indicators-chip-arrow',
        chipRemove: 'vc-table-sort-indicators-chip-remove',
        addWrapper: '',
        add: 'vc-table-sort-indicators-add',
        clear: 'vc-table-sort-indicators-clear',
    },
};

const behavioralDefaults = {
    label: 'Sort:',
    emptyContent: 'no columns sorted yet',
    addLabel: '+ Add column',
    clearLabel: 'Clear all',
    removeAriaLabel: 'Remove sort key',
    toolbarAriaLabel: 'Active sort columns',
    toggleAscTitle: 'Click to toggle descending',
    toggleDescTitle: 'Click to toggle ascending',
    arrowAsc: '↑',
    arrowDesc: '↓',
    removeGlyph: '×',
};

const tableSortIndicatorsProps = {
    /**
     * Sort state to render. Use `v-model:sort` for two-way binding.
     * `null` is treated as "empty array" so consumers carrying
     * migration-era `ref<TableSortState | null>(null)` don't crash.
     * When BOTH `:sort` and `:columns` are omitted, the component
     * falls back to `useTable()` context — note that with the
     * default `<table>` rendering, slot children render INSIDE the
     * `<table>`, so the v-model path is the recommended placement
     * for chip rows above / below the table.
     */
    sort: { type: Array as PropType<TableSortState | null>, default: undefined },
    /**
     * Columns the sort can reference. Required when using v-model
     * mode (to look up labels + filter the add-column dropdown).
     * Falls back to `useTable()` context when omitted.
     */
    columns: { type: Array as PropType<TableColumn[]>, default: undefined },
    /**
     * Cap on the sort-state array length (mirrors `<VCTable
     * :max-sort-keys>`). `0` = unlimited. When the cap is hit,
     * adding via this component evicts the oldest descriptor.
     * Falls back to `useTable().maxSortKeys` when omitted; defaults
     * to `0` (unlimited) in stand-alone v-model mode without a
     * context.
     */
    maxSortKeys: { type: Number, default: undefined },
    /** Override the leading label text. Falls back to global defaults. */
    label: { type: String, default: undefined },
    /** Override the empty-state copy. Falls back to global defaults. */
    emptyContent: { type: String, default: undefined },
    /** Override the add-column trigger text. Falls back to global defaults. */
    addLabel: { type: String, default: undefined },
    /** Override the clear-all trigger text. Falls back to global defaults. */
    clearLabel: { type: String, default: undefined },
    /** Override the aria-label applied to per-chip remove buttons. */
    removeAriaLabel: { type: String, default: undefined },
    /** Override the aria-label applied to the `role="toolbar"` root. Falls back to global defaults. */
    toolbarAriaLabel: { type: String, default: undefined },
    /** Hide the add-column dropdown (consumer brings their own affordance). */
    hideAdd: { type: Boolean, default: false },
    /** Hide the clear-all button. */
    hideClear: { type: Boolean, default: false },
    ...themableProps<TableSortIndicatorsThemeClasses>(),
};

export type TableSortIndicatorsProps = ExtractPublicPropTypes<typeof tableSortIndicatorsProps>;

export type TableSortIndicatorsChipSlotProps<Row = unknown> = {
    descriptor: SortDescriptor;
    /** 0-based index in the sort array. */
    index: number;
    /** 1-based position (`index + 1`). */
    position: number;
    /** The column the descriptor sorts by; `undefined` when `:columns` has no such key. */
    column: TableColumn<Row> | undefined;
    /** Toggle this descriptor's direction (asc ↔ desc). */
    toggle: () => void;
    /** Remove this descriptor from the sort. */
    remove: () => void;
};

export type TableSortIndicatorsAddSlotProps<Row = unknown> = {
    /** Columns that are `:sortable` but not currently in the sort array. */
    options: TableColumn<Row>[];
    /** Append a column to the sort with `asc` direction. */
    add: (key: string) => void;
};

export type TableSortIndicatorsClearSlotProps = {
    /** Clear the entire sort. */
    clear: () => void;
};

export type TableSortIndicatorsDefaultSlotProps<Row = unknown> = {
    sort: SortDescriptor[];
    chips: TableSortIndicatorsChipSlotProps<Row>[];
    add: TableSortIndicatorsAddSlotProps<Row>;
    clear: TableSortIndicatorsClearSlotProps;
};

// ──────────────────────────────────────────────────────────────────────────
// Generic-over-`Row` facade (#1854). Same mechanism as `<VCTable>`: `Row`
// is inferred from `:columns`, so a strict consumer can pass the
// `TableColumn<User>[]` it hands to `<VCTable>` (a bare `TableColumn[]`
// prop rejects it, since `accessor` / `formatter` take a `Row`), and the
// `#chip` / `#add` / `#default` slot props carry typed columns.
// ──────────────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
export interface TableSortIndicatorsSlots<Row> {
    default?: (props: TableSortIndicatorsDefaultSlotProps<Row>) => unknown;
    label?: () => unknown;
    empty?: () => unknown;
    chip?: (props: TableSortIndicatorsChipSlotProps<Row>) => unknown;
    add?: (props: TableSortIndicatorsAddSlotProps<Row>) => unknown;
    clear?: (props: TableSortIndicatorsClearSlotProps) => unknown;
}

export type TableSortIndicatorsPropsGeneric<Row> = Omit<TableSortIndicatorsProps, 'columns'> &
    {
        columns?: TableColumn<Row>[];
        'onUpdate:sort'?: (value: TableSortState) => void;
    } &
    PublicProps;

/**
 * Generic `<VCTableSortIndicators>` type. `Row` is unconstrained, like
 * `<VCTable>`'s, so interface-typed rows infer cleanly.
 */
export type VCTableSortIndicatorsComponent = <Row = Record<string, unknown>>(
    ...args: Parameters<GenericComponentShape<TableSortIndicatorsPropsGeneric<Row>, TableSortIndicatorsSlots<Row>>>
) => ReturnType<GenericComponentShape<TableSortIndicatorsPropsGeneric<Row>, TableSortIndicatorsSlots<Row>>>;

/**
 * Discoverable, modifier-key-free alternative to Shift-click for
 * managing multi-column sort state. Renders a chip per active
 * `SortDescriptor`, an add-column dropdown for unsorted sortable
 * columns, and a clear-all action.
 *
 * Two wiring modes:
 *
 * 1. **v-model (recommended)** — pass `:sort` + `:columns` and bind
 *    `v-model:sort`. Place the chip row anywhere (above or below
 *    the table). This is the only mode that supports the natural
 *    "chip row above table" layout because `<VCTable>`'s default
 *    slot children render inside `<table>` and a `<div>` there is
 *    invalid HTML.
 *
 *    ```vue
 *    <VCTableSortIndicators v-model:sort="sort" :columns="columns" />
 *    <VCTable v-model:sort="sort" :columns :data ... />
 *    ```
 *
 * 2. **Context fallback** — mount inside a `<VCTable>` and omit
 *    `:sort` / `:columns`. The component reads from `useTable()`
 *    and calls `setSortState`. Only safe in custom layouts where
 *    a `<div>` is legal at the mount point.
 *
 * Slot customization:
 * - `default` — replace the whole layout (slot props include all
 *   chip handlers + add + clear)
 * - `#label` — replace the leading "Sort:" label
 * - `#empty` — replace the empty-state hint
 * - `#chip="{ descriptor, index, position, toggle, remove }"` —
 *   replace per-chip rendering
 * - `#add="{ options, add }"` — replace the add-column trigger
 * - `#clear="{ clear }"` — replace the clear-all trigger
 *
 * Text strings flow through `useComponentDefaults('tableSortIndicators', …)`
 * so consumers can localize via
 * `app.use(vuecs, { defaults: { tableSortIndicators: { … } } })`.
 */
const VCTableSortIndicators = defineComponent({
    name: 'VCTableSortIndicators',
    inheritAttrs: false,
    props: tableSortIndicatorsProps,
    emits: ['update:sort'] as ['update:sort'],
    slots: Object as SlotsType<{
        default(props: TableSortIndicatorsDefaultSlotProps): unknown;
        label(): unknown;
        empty(): unknown;
        chip(props: TableSortIndicatorsChipSlotProps): unknown;
        add(props: TableSortIndicatorsAddSlotProps): unknown;
        clear(props: TableSortIndicatorsClearSlotProps): unknown;
    }>,
    setup(props, {
        attrs,
        emit,
        slots,
    }) {
        const ctx = useTable();
        const defaults = useComponentDefaults('tableSortIndicators', props, behavioralDefaults);
        const theme = useComponentTheme(
            'tableSortIndicators',
            useThemeProps(props),
            tableSortIndicatorsThemeDefaults,
        );

        // Resolved sources. The explicit `:sort` / `:columns` props
        // win over the context — this lets the chip row be placed
        // outside the `<VCTable>` (the recommended path) while
        // still working as a compound child in custom layouts.
        // `null` is treated as "v-model is wired, currently empty" —
        // a consumer holding `ref<TableSortState | null>(null)` keeps
        // the writeback path active. Only `undefined` (= prop not
        // bound at all) falls back to the table context. The `?? []`
        // floor makes `.map` etc safe.
        const sortPropProvided = computed<boolean>(() => props.sort !== undefined);
        const resolvedSort = computed<TableSortState>(() => {
            if (sortPropProvided.value) {
                return (props.sort ?? []) as TableSortState;
            }

            return (ctx?.sort.value ?? []) as TableSortState;
        });
        const resolvedColumns = computed<TableColumn[]>(() => {
            if (props.columns !== undefined) {
                return props.columns;
            }

            return (ctx?.columns.value ?? []) as TableColumn[];
        });

        function commitSort(next: TableSortState): void {
            if (sortPropProvided.value) {
                // v-model mode — emit only; consumer's binding owns
                // the writeback path.
                emit('update:sort', next);

                return;
            }

            // Context-fallback mode — push into the table's machine.
            // No `update:sort` emit here (the table emits its own
            // `update:sort` once the machine state lands), so a
            // double-emit doesn't fire for consumers who happen to
            // listen on the chip row.
            if (!ctx) {
                return;
            }

            if (
                isDevEnvironment() &&
                !ctx.supportsSortMutation
            ) {
                // eslint-disable-next-line no-console
                console.warn(
                    '[VCTableSortIndicators] mounted inside a table context that does not support sort mutation (likely <VCTableLite>). Clicks will be swallowed. Either bind :sort + :columns directly for v-model mode, or use <VCTable> instead of Lite.',
                );
            }

            ctx.setSortState(next);
        }

        const columnByKey = computed(() => {
            const map = new Map<string, TableColumn>();

            for (const col of resolvedColumns.value) {
                map.set(col.key, col);
            }

            return map;
        });

        const unsortedSortable = computed<TableColumn[]>(() => {
            const inSort = new Set(resolvedSort.value.map((s) => s.key));

            return resolvedColumns.value.filter((c) => c.sortable && !inSort.has(c.key));
        });

        function toggleDirection(key: string) {
            commitSort(resolvedSort.value.map((s) => (s.key === key ?
                { ...s, direction: s.direction === 'asc' ? 'desc' : 'asc' as const } :
                s)));
        }

        function removeKey(key: string) {
            commitSort(resolvedSort.value.filter((s) => s.key !== key));
        }

        const resolvedMaxSortKeys = computed<number>(() => {
            if (props.maxSortKeys !== undefined) {
                return props.maxSortKeys;
            }

            return ctx?.maxSortKeys.value ?? 0;
        });

        function appendKey(key: string) {
            if (!key) {
                return;
            }

            // Defense-in-depth: the native `<select>` is already
            // filtered to sortable columns, but slot-prop callers
            // (custom `#add` UIs) may pass any string. Reject:
            //   - unknown keys (no matching column → unrenderable
            //     descriptor; the table can't map it)
            //   - known but non-sortable columns (`sortable` defaults
            //     to `undefined` (= not sortable); only an explicit
            //     `true` opts in)
            const col = columnByKey.value.get(key);

            if (!col || !col.sortable) {
                return;
            }

            // Don't re-add a key that's already in the sort.
            const matchesValue = resolvedSort.value.some((s) => s.key === key);

            if (matchesValue) {
                return;
            }

            const next: TableSortState = [...resolvedSort.value, { key, direction: 'asc' }];
            const cap = resolvedMaxSortKeys.value;
            // Evict from the front (oldest first) to match the
            // sort machine's `appendCapped` semantic. `cap <= 0`
            // means unlimited.
            const capped = cap > 0 && next.length > cap ? next.slice(next.length - cap) : next;

            commitSort(capped);
        }

        function clearAll() {
            commitSort([]);
        }

        const chipSlotProps = computed<TableSortIndicatorsChipSlotProps[]>(() => resolvedSort.value
            .map((descriptor, index) => ({
                descriptor,
                index,
                position: index + 1,
                column: columnByKey.value.get(descriptor.key),
                toggle: () => toggleDirection(descriptor.key),
                remove: () => removeKey(descriptor.key),
            })));

        return () => {
            // Render nothing when we have neither v-model state nor a
            // table context — there's no useful interaction to expose.
            if (!sortPropProvided.value && !ctx) {
                return null;
            }

            const sortState = resolvedSort.value;
            const t = theme.value;
            const d = defaults.value;

            const addSlotProps: TableSortIndicatorsAddSlotProps = {
                options: unsortedSortable.value,
                add: appendKey,
            };
            const clearSlotProps: TableSortIndicatorsClearSlotProps = { clear: clearAll };

            const renderChip = (chip: TableSortIndicatorsChipSlotProps) => {
                if (slots.chip) {
                    return slots.chip(chip);
                }

                const isAsc = chip.descriptor.direction === 'asc';

                // Two real `<button>`s wrapped in a non-interactive
                // `<div>`. Putting a `<button>` inside another
                // `<button>` is invalid HTML (browsers hoist the
                // inner button) and a screen-reader trap (nested
                // role=button announcements). The wrapper carries
                // the chip's visual styling; the two buttons inherit
                // a borderless `chipToggle` / `chipRemove` look.
                return h('div', {
                    key: chip.descriptor.key,
                    class: t.chip || undefined,
                    'data-sort-key': chip.descriptor.key,
                    'data-direction': chip.descriptor.direction,
                }, [
                    h('button', {
                        type: 'button',
                        class: t.chipToggle || undefined,
                        title: isAsc ? d.toggleAscTitle : d.toggleDescTitle,
                        onClick: chip.toggle,
                    }, [
                        h('span', { class: t.chipPosition || undefined }, `${chip.position}.`),
                        h('span', { class: t.chipLabel || undefined }, chip.column?.label ?? chip.descriptor.key),
                        h('span', { class: t.chipArrow || undefined }, isAsc ? d.arrowAsc : d.arrowDesc),
                    ]),
                    h('button', {
                        type: 'button',
                        class: t.chipRemove || undefined,
                        'aria-label': d.removeAriaLabel,
                        onClick: chip.remove,
                    }, d.removeGlyph),
                ]);
            };

            const renderLabel = () => (slots.label ? slots.label() : h(
                'span',
                { class: t.label || undefined },
                d.label,
            ));

            const renderEmpty = () => (slots.empty ? slots.empty() : h(
                'span',
                { class: t.empty || undefined },
                d.emptyContent,
            ));

            const renderAdd = () => {
                if (props.hideAdd || addSlotProps.options.length === 0) {
                    return null;
                }

                if (slots.add) {
                    return slots.add(addSlotProps);
                }

                const selectNode = h('select', {
                    class: t.add || undefined,
                    'aria-label': d.addLabel,
                    onChange: (e: Event) => {
                        const target = e.target as globalThis.HTMLSelectElement;

                        appendKey(target.value);
                        target.value = '';
                    },
                }, [
                    h('option', { value: '' }, d.addLabel),
                    ...addSlotProps.options.map((col) => h(
                        'option',
                        { key: col.key, value: col.key },
                        col.label ?? col.key,
                    )),
                ]);

                // Some themes (Bulma) style a wrapper element rather
                // than the `<select>` itself — `.select` in Bulma 1.x
                // is a wrapper pattern, not a direct-on-select class.
                // Themes that style the select directly (Tailwind,
                // Bootstrap) leave `addWrapper` empty and we render
                // the bare select.
                if (!t.addWrapper) {
                    return selectNode;
                }

                return h('div', { class: t.addWrapper }, [selectNode]);
            };

            const renderClear = () => {
                if (props.hideClear || sortState.length === 0) {
                    return null;
                }

                if (slots.clear) {
                    return slots.clear(clearSlotProps);
                }

                return h('button', {
                    type: 'button',
                    class: t.clear || undefined,
                    onClick: clearAll,
                }, d.clearLabel);
            };

            // Root attrs are identical across both render paths so
            // `#default` overrides keep the toolbar a11y semantics.
            const rootAttrs = {
                class: t.root || undefined,
                role: 'toolbar',
                'aria-label': d.toolbarAriaLabel,
            };

            if (slots.default) {
                return h(
                    'div',
                    mergeProps(attrs, rootAttrs),
                    slots.default({
                        sort: sortState,
                        chips: chipSlotProps.value,
                        add: addSlotProps,
                        clear: clearSlotProps,
                    }) as never,
                );
            }

            const chipsContent = sortState.length === 0 ?
                [renderEmpty()] :
                chipSlotProps.value.map(renderChip);

            return h(
                'div',
                mergeProps(attrs, rootAttrs),
                ([
                    renderLabel(),
                    ...chipsContent,
                    renderAdd(),
                    renderClear(),
                ]) as never,
            );
        };
    },
});

export default VCTableSortIndicators as unknown as VCTableSortIndicatorsComponent;
</script>
