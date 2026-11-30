<script lang="ts">
import {
    computed,
    defineComponent,
    h,
    mergeProps,
    ref,
    toRef,
    watch,
} from 'vue';
import type {
    Component,
    ExtractPublicPropTypes,
    PropType,
    PublicProps,
    SlotsType,
} from 'vue';
import { themableProps, useComponentTheme, useThemeProps } from '@vuecs/core';
import type { GenericComponentShape } from '@vuecs/core';
import {
    provideHeadCellCountContext,
    provideTableContext,
} from '../composables/context';
import { useRowSelectionMachine } from '../composables/selection';
import type { RowSelectionKey } from '../composables/selection';
import type {
    TableCellSlotProps,
    TableColumn,
    TableColumnRaw,
    TableHeadCellSlotProps,
    TableSlotProps,
    TableSortIndicatorSlotProps,
    TableThemeClasses,
} from '../types';
import { composeTableInner } from '../utils/auto-render';
import { normalizeColumns } from '../utils/render-utils';

const tableLiteThemeDefaults = {
    classes: {
        root: 'vc-table',
        scrollContainer: 'vc-table-scroll-container',
    },
};

/**
 * Slim sibling of `<VCTable>` — same columns driver + theme system +
 * auto-render, but with the sort + row-click + keyboard-nav machinery
 * stripped out (plan 033 v0.2-C). Consumers who want their own state
 * plumbing (e.g. tanstack-table on top) import this instead of the
 * full `<VCTable>`. Lite-only consumers tree-shake `useSortMachine`
 * out of their bundle.
 *
 * Provides the same `TableContext` shape so child components
 * (`<VCTableRow>`, `<VCTableHeadCell>`, …) work identically — the
 * sort / row-click hooks are wired to no-ops, so sortable headers and
 * `:row-clickable` rows visually behave as if the consumer hadn't
 * opted in.
 */
const tableLiteProps = {
    /** Row data array. */
    data: { type: Array as PropType<unknown[]>, default: () => [] },
    /** Column definitions (TableColumn or bare-string shorthand). When omitted, columns are derived from `Object.keys(data[0])`. */
    columns: { type: Array as PropType<TableColumnRaw<unknown>[]>, default: undefined },
    /** Busy flag — drives `aria-busy` on the `<table>` and gates the loading-band render. */
    busy: { type: Boolean, default: false },
    /** Render a skeleton body while `:busy` is true. See `<VCTable>` for full semantics. */
    placeholder: { type: Boolean, default: false },
    /** Number of skeleton rows when `:busy && :placeholder` — defaults to `:data.length` (or 5 when empty). */
    placeholderRows: { type: Number, default: undefined },
    /** Wrap the `<table>` in an overflow scroll container. */
    scrollable: { type: Boolean, default: false },
    /** When `:scrollable`, sticks the `<thead>` to the top of the scroll container. */
    stickyHeader: { type: Boolean, default: false },
    /** When `:scrollable`, applied as `max-height` on the scroll container. */
    maxHeight: { type: String, default: undefined },
    /** Stacked responsive mode opt-in. Same shape as `<VCTable :responsive>`. */
    responsive: { type: Boolean, default: false },
    /** Density shorthand for `themeVariant.density`. */
    density: { type: String as PropType<'compact' | 'normal' | 'spacious'>, default: undefined },
    /** Alternating row backgrounds — shorthand for `themeVariant.striped`. */
    striped: { type: Boolean, default: undefined },
    /** Cell borders — shorthand for `themeVariant.bordered`. */
    bordered: { type: Boolean, default: undefined },
    /** Row hover highlight — shorthand for `themeVariant.hover`. */
    hover: { type: Boolean, default: undefined },
    /**
     * Element or component to render as. Defaults to `'table'`. Pass a
     * string tag or a component.
     */
    as: { type: [String, Object, Function] as PropType<string | Component>, default: 'table' },
    /**
     * @deprecated Use `as` instead. Non-breaking alias — takes precedence
     * over `as` when set.
     */
    tag: { type: [String, Object, Function] as PropType<string | Component>, default: undefined },
    ...themableProps<TableThemeClasses>(),
};

export type TableLiteProps = ExtractPublicPropTypes<typeof tableLiteProps>;

// ──────────────────────────────────────────────────────────────────────────
// Generic-over-`Row` facade (issue #1601). Same mechanism as `<VCTable>`
// — see `GenericComponentShape` in `@vuecs/core`. Lite has no emits and no
// expansion slot, so the generic surface is just the row-bearing props
// + the cell / header / default slots.
// ──────────────────────────────────────────────────────────────────────────



// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
export interface TableLiteSlots<Row> {
    default?: (props: TableSlotProps<Row>) => unknown;
    caption?: () => unknown;
    colgroup?: () => unknown;
    [cellSlot: `cell-${string}`]: (props: TableCellSlotProps<Row>) => unknown;
    [headerSlot: `header-${string}`]: (props: TableHeadCellSlotProps<Row>) => unknown;
    'sort-indicator'?: (props: TableSortIndicatorSlotProps) => unknown;
}

export type TableLitePropsGeneric<Row> =    & Omit<TableLiteProps, 'data' | 'columns'> &
    {
        data?: Row[];
        columns?: TableColumnRaw<Row>[];
    } &
    PublicProps;

export type VCTableLiteComponent = <Row = Record<string, unknown>>(
    ...args: Parameters<GenericComponentShape<TableLitePropsGeneric<Row>, TableLiteSlots<Row>>>
) => ReturnType<GenericComponentShape<TableLitePropsGeneric<Row>, TableLiteSlots<Row>>>;

// Sort state is `SortDescriptor[]` since v1.x-B — empty array means
// "no sort", which is the permanent state for Lite.
const NOOP_SORT_STATE = ref([]);

// Lite-shared, perma-disabled selection mode + value refs. Module-level
// singletons are safe here because the values are intentionally
// read-only at the context contract level (selection is a no-op in
// Lite). Sharing avoids allocating one ref pair per VCTableLite mount.
const NOOP_SELECTION_MODE = computed<undefined>(() => undefined);
const NOOP_SELECTION_VALUE = computed<null>(() => null);

const VCTableLite = defineComponent({
    name: 'VCTableLite',
    inheritAttrs: false,
    props: tableLiteProps,
    slots: Object as SlotsType<{
        default(props: TableSlotProps): unknown;
        caption(): unknown;
        colgroup(): unknown;
        /**
         * Per-column cell override. Dispatched by the columns-driver
         * auto-render path; the key suffix matches `TableColumn['key']`.
         * Wins over `<VCTableCell>`'s `accessor` + `formatter` auto-
         * render. (Closes #1592.)
         */
        [cellSlot: `cell-${string}`]: (props: TableCellSlotProps) => unknown;
        /**
         * Per-column header override. Dispatched by the columns-driver
         * auto-render path; key suffix matches `TableColumn['key']`.
         * Wins over the default `col.label` text. (Closes #1592.)
         */
        [headerSlot: `header-${string}`]: (props: TableHeadCellSlotProps) => unknown;
        /**
         * Replaces the sort-direction glyph in every auto-rendered
         * sorted header cell. (#1800)
         */
        'sort-indicator'(props: TableSortIndicatorSlotProps): unknown;
    }>,
    setup(props, { attrs, slots }) {
        const themeProps = useThemeProps(
            props,
            'density',
            'striped',
            'bordered',
            'hover',
            'stickyHeader',
        );
        const theme = useComponentTheme('table', themeProps, tableLiteThemeDefaults);

        const dataRef = toRef(props, 'data');
        const rawColumns = toRef(props, 'columns');
        const columns = computed<TableColumn<unknown>[]>(
            () => normalizeColumns(rawColumns.value, dataRef.value),
        );

        // Same headcell-count provider as `<VCTable>` so Shape B
        // (`<VCTableHeader>` written manually) keeps auto-resolving
        // colspan for `<VCTableEmpty>` / `<VCTableLoading>`.
        const childCellCount = ref(0);

        provideHeadCellCountContext({
            register: () => {
                childCellCount.value += 1;
            },
            unregister: () => {
                childCellCount.value = Math.max(0, childCellCount.value - 1);
            },
        });

        const colspan = computed(() => {
            if (columns.value.length > 0) {
                return columns.value.length;
            }

            return Math.max(1, childCellCount.value);
        });

        watch(
            () => columns.value.length > 0,
            (hasColumns) => {
                if (hasColumns) {
                    childCellCount.value = 0;
                }
            },
        );

        const wrapperEl = ref<globalThis.HTMLElement | null>(null);

        // Build a no-op selection machine. With mode permanently
        // undefined, `isSelected: () => false` and `toggle` is a
        // no-op — child rows behave as if the consumer hadn't opted
        // in to selection.
        const liteSelection = useRowSelectionMachine({
            mode: NOOP_SELECTION_MODE,
            value: NOOP_SELECTION_VALUE,
            emit: () => {},
            keyAt: () => undefined,
        });
        const liteGetRowKey = (row: unknown, index: number): RowSelectionKey => {
            if (row && typeof row === 'object') {
                const { id } = (row as { id?: unknown });

                if (typeof id === 'string' || typeof id === 'number') {
                    return id;
                }
            }

            return index;
        };

        // No-op sort + row-click hooks. `<VCTableHeadCell :sortable>`
        // and `<VCTableRow>` read these from context; with rowClickable
        // permanently false and `sort` permanently null, the
        // descendants visually behave as if the consumer hadn't opted
        // in to either feature.
        provideTableContext({
            data: dataRef,
            busy: toRef(props, 'busy'),
            columns,
            sort: NOOP_SORT_STATE,
            setSort: () => {},
            setSortState: () => {},
            maxSortKeys: ref(0),
            supportsSortMutation: false,
            rowClickable: computed(() => false),
            focusedRow: ref(null),
            setFocusedRow: () => {},
            colspan,
            emitRowClick: () => {},
            wrapperEl,
            selection: liteSelection,
            getRowKey: liteGetRowKey,
            interactiveRows: ref(new Set()),
            registerInteractiveRow: () => {},
            unregisterInteractiveRow: () => {},
            // Lite doesn't ship a table-level expansion machine; rows
            // that want expansion in a Lite host opt in via per-row
            // `:open` controlled mode or rely on the internal-state
            // fallback. (plan 038)
            expandable: computed(() => false),
            expandableTrigger: computed(() => 'leading' as const),
            expansion: undefined,
        });

        const slotProps = computed<TableSlotProps>(() => ({
            data: dataRef.value as unknown[],
            busy: props.busy,
            columns: columns.value,
            sort: NOOP_SORT_STATE.value,
            setSort: () => {},
        }));

        const setWrapperRef = (el: unknown) => {
            wrapperEl.value = (el as globalThis.HTMLElement | null) ?? null;
        };

        return () => {
            // Skeleton-mode integration (issue #1476 follow-on).
            const inPlaceholderMode = props.busy && props.placeholder && columns.value.length > 0;
            const skeletonRowCount = inPlaceholderMode ?
                (props.placeholderRows ?? (props.data.length || 5)) :
                undefined;
            const inner = composeTableInner({
                cols: columns.value,
                slotChildren: slots.default?.(slotProps.value),
                captionSlot: slots.caption,
                colgroupSlot: slots.colgroup,
                slots,
                placeholderRows: skeletonRowCount,
            });

            const tableNode = h(
                props.tag ?? props.as,
                mergeProps(attrs, {
                    class: theme.value.root || undefined,
                    'aria-busy': props.busy ? 'true' : undefined,
                    'data-responsive': props.responsive ? 'true' : undefined,
                }),
                inner as never,
            );

            const wrapper = h(
                'div',
                {
                    ref: setWrapperRef,
                    class: 'vc-table-wrapper',
                    style: { position: 'relative' },
                },
                [tableNode],
            );

            if (!props.scrollable) {
                return wrapper;
            }

            return h(
                'div',
                {
                    class: theme.value.scrollContainer || undefined,
                    style: props.maxHeight ?
                        { maxHeight: props.maxHeight, overflow: 'auto' } :
                        { overflow: 'auto' },
                },
                [wrapper],
            );
        };
    },
});

// Runtime is the `defineComponent` above; the cast only re-types the
// public surface as generic-over-`Row`. Identical at runtime.
export default VCTableLite as unknown as VCTableLiteComponent;
</script>
