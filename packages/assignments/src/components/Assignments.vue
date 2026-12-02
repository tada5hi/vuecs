<script lang="ts">
import {
    defineComponent,
    h,
    onMounted,
    ref,
    shallowRef,
    watch,
} from 'vue';
import type {
    Component,
    ExtractPublicPropTypes,
    PropType,
    PublicProps,
    SlotsType,
    VNodeChild,
} from 'vue';
import { VCButton } from '@vuecs/button';
import {
    isObject,
    themableProps,
    useComponentDefaults,
    useComponentTheme,
} from '@vuecs/core';
import type { GenericComponentShape } from '@vuecs/core';
import { VCEmptyState } from '@vuecs/elements';
import type { PaginationMeta } from '@vuecs/pagination';
import { VCTableCard } from '@vuecs/table-card';
import type {
    AssignmentAdapter,
    AssignmentSort,
    AssignmentsCandidateControlSlotProps,
    AssignmentsCandidateSlotProps,
    AssignmentsColumn,
    AssignmentsDefaults,
    AssignmentsRowSlotProps,
    AssignmentsThemeClasses,
} from '../types';
import VCAssignDialog from './AssignDialog.vue';
import { useAssignmentSource } from './source';
import { assignmentsThemeDefaults } from './theme';

const assignmentsProps = {
    /** Backend seam: lists, assigns and unassigns. */
    adapter: { type: Object as PropType<AssignmentAdapter<unknown, unknown>>, required: true as const },
    /** Card heading. */
    title: { type: String, default: undefined },
    /** Secondary text under the heading. */
    description: { type: String, default: undefined },
    /** Rows per page (also the dialog's page size). */
    limit: { type: Number, default: 10 },
    /** Show the assign button and its dialog. */
    canAssign: { type: Boolean, default: true },
    /** Show the per-row remove button. */
    canUnassign: { type: Boolean, default: true },
    /** Render the search input (in the card and in the dialog). */
    canSearch: { type: Boolean, default: true },
    /** Debounce window (ms) of the search inputs. */
    searchDebounce: { type: Number, default: 300 },
    /**
     * Sort key sent to `listAssigned` when the row column is sorted. Unset,
     * the row column is not sortable.
     */
    sortKey: { type: String, default: undefined },
    /** Sort state. Bind via `v-model:sort`; unbound, the component keeps its own. */
    sort: { type: Array as PropType<AssignmentSort[]>, default: undefined },
    /**
     * Search term. Bind via `v-model:search`; setting it reloads from the
     * first page. Unbound, the component keeps its own.
     */
    search: { type: String, default: undefined },
    /**
     * Offset of the page shown. Bind via `v-model:offset`; a search or sort
     * change resets it to `0`. Unbound, the component keeps its own.
     */
    offset: { type: Number, default: undefined },
    /**
     * Extra columns after the row column, each rendered by its `cell-<key>`
     * slot (falling back to the row's `key` field) and sortable by `sortKey`.
     */
    columns: { type: Array as PropType<AssignmentsColumn[]>, default: () => [] },
    /**
     * Asked before a row is removed (e.g. `useAlertDialog()` from
     * `@vuecs/overlays`); resolving `false` keeps the row. Unset, a click removes.
     */
    confirmUnassign: { type: Function as PropType<(row: unknown) => boolean | Promise<boolean>>, default: undefined },
    /** Header of the row column. Falls back to the `assignments` defaults (`Name`). */
    rowLabel: { type: String, default: undefined },
    /** Label of the assign button. Falls back to the `assignments` defaults (`Assign`). */
    assignLabel: { type: String, default: undefined },
    /** Label of the remove button. Falls back to the `assignments` defaults (`Remove`). */
    unassignLabel: { type: String, default: undefined },
    /** Title of the empty state. Falls back to the `assignments` defaults. */
    emptyTitle: { type: String, default: undefined },
    ...themableProps<AssignmentsThemeClasses>(),
};

export type AssignmentsProps = ExtractPublicPropTypes<typeof assignmentsProps>;

/** Per-`Row` / per-`Candidate` slot map of the generic facade. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
export interface AssignmentsSlots<Row, Candidate, Payload = unknown> {
    /** Content of one assigned row. */
    row?: (props: AssignmentsRowSlotProps<Row>) => unknown;
    /** Label of one candidate in the assign dialog. */
    candidate?: (props: AssignmentsCandidateSlotProps<Candidate>) => unknown;
    /** A candidate's own create control in the assign dialog, in place of the switch. */
    'candidate-control'?: (props: AssignmentsCandidateControlSlotProps<Candidate, Payload>) => unknown;
    /** Per-row actions, before the remove button. */
    'row-actions'?: (props: AssignmentsRowSlotProps<Row>) => unknown;
    /** Extra header actions, after the assign button. */
    actions?: () => unknown;
    /** Cell of an extra column (`columns`), by its `key`. */
    [cell: `cell-${string}`]: ((props: AssignmentsRowSlotProps<Row>) => unknown) | undefined;
}

/** Public props with the adapter typed and the emit handlers spliced back in. */
export type AssignmentsPropsGeneric<Row, Candidate, Payload = unknown> = & Omit<AssignmentsProps, 'adapter' | 'confirmUnassign'> &
    {
        adapter: AssignmentAdapter<Row, Candidate, Payload>;
        confirmUnassign?: (row: Row) => boolean | Promise<boolean>;
        'onUpdate:sort'?: (value: AssignmentSort[]) => void;
        'onUpdate:search'?: (value: string) => void;
        'onUpdate:offset'?: (value: number) => void;
        onAssigned?: (candidate: Candidate) => void;
        onUnassigned?: (row: Row) => void;
        onFailed?: (error: unknown) => void;
    } &
    PublicProps;

/** Generic `<VCAssignments>` type — `Row` / `Candidate` are inferred from `:adapter`. */
export type VCAssignmentsComponent = <Row = Record<string, unknown>, Candidate = Record<string, unknown>, Payload = unknown>(
    ...args: Parameters<GenericComponentShape<AssignmentsPropsGeneric<Row, Candidate, Payload>, AssignmentsSlots<Row, Candidate, Payload>>>
) => ReturnType<GenericComponentShape<AssignmentsPropsGeneric<Row, Candidate, Payload>, AssignmentsSlots<Row, Candidate, Payload>>>;

const assignmentsBehavioralDefaults: AssignmentsDefaults = {
    rowLabel: 'Name',
    assignLabel: 'Assign',
    unassignLabel: 'Remove',
    emptyTitle: 'Nothing assigned yet',
};

type AssignmentsMeta = {
    search: string;
    sort: AssignmentSort[];
    offset: number;
    limit: number;
};

const ROW_COLUMN = 'row';
// Prefixed so a `sortKey` can never collide with it.
const ACTIONS_COLUMN = '__actions';

/**
 * `<VCAssignments>` — the rows assigned to a record (searchable, sortable,
 * paged `<VCTableCard>`), a remove button per row and an assign button
 * opening `<VCAssignDialog>`. Every read and write goes through `adapter`;
 * errors are emitted (`failed`), never displayed.
 */
const VCAssignments = defineComponent({
    name: 'VCAssignments',
    props: assignmentsProps,
    emits: ['update:sort', 'update:search', 'update:offset', 'assigned', 'unassigned', 'failed'],
    slots: Object as SlotsType<{
        row(props: AssignmentsRowSlotProps<unknown>): unknown;
        candidate(props: AssignmentsCandidateSlotProps<unknown>): unknown;
        'candidate-control'(props: AssignmentsCandidateControlSlotProps<unknown>): unknown;
        'row-actions'(props: AssignmentsRowSlotProps<unknown>): unknown;
        actions(): unknown;
        [cell: `cell-${string}`]: (props: AssignmentsRowSlotProps<unknown>) => unknown;
    }>,
    setup(props, {
        emit, 
        slots, 
        expose, 
    }) {
        const theme = useComponentTheme('assignments', props, assignmentsThemeDefaults);
        const defaults = useComponentDefaults('assignments', props, assignmentsBehavioralDefaults);

        const dialogOpen = ref(false);
        // Rows whose unassign is in flight — their remove button is disabled.
        const removing = shallowRef(new Set<string>());
        // Rows unassigned on the server but still in the loaded page: a write
        // made while a load is in flight is buffered by the collection, so
        // they are hidden here until a load comes back without them.
        const removed = shallowRef(new Set<string>());
        // Last sort asked for (header click or bound prop) — what an incoming
        // `sort` prop is compared against, so the parent's echo of our own
        // `update:sort` does not load twice.
        let requestedSort = props.sort ?? [];

        // Last search / offset asked for, like `requestedSort`: the parent's
        // echo of our own `update:*` loads nothing. Seeded from the bound
        // values so a deep link loads once, filtered and on its page.
        let requestedSearch = props.search ?? '';
        let requestedOffset = props.offset ?? 0;

        const source = useAssignmentSource<unknown, AssignmentsMeta>({
            initialMeta: {
                search: requestedSearch,
                sort: requestedSort,
                offset: requestedOffset,
                limit: props.limit,
            },
            itemId: (row) => props.adapter.rowKey(row),
            load: (meta) => props.adapter.listAssigned({
                ...(meta.search ? { search: meta.search } : {}),
                ...(meta.sort.length > 0 ? { sort: meta.sort } : {}),
                offset: meta.offset,
                limit: meta.limit,
            }),
            onFailed: (error) => emit('failed', error),
            searchDebounce: () => props.searchDebounce,
            canSearch: () => props.canSearch,
        });
        const { collection: rows, run } = source;

        // Every load that moves the page goes through here: an offset that
        // differs from the last requested one is emitted.
        const load = (patch: Partial<AssignmentsMeta> = {}, quiet = false) => {
            if (patch.offset !== undefined && patch.offset !== requestedOffset) {
                requestedOffset = patch.offset;
                emit('update:offset', patch.offset);
            }

            return run(patch, quiet);
        };

        const onSearch = (value: string) => {
            source.search.value = value;

            if (value !== requestedSearch) {
                requestedSearch = value;
                emit('update:search', value);
            }

            return load({ search: value, offset: 0 });
        };

        const visibleRows = () => (removed.value.size === 0 ?
            rows.data.value :
            rows.data.value.filter((row) => !removed.value.has(props.adapter.rowKey(row))));

        // A key stays hidden only while the loaded page still carries it.
        watch(() => rows.data.value, (data) => {
            if (removed.value.size === 0) {
                return;
            }

            const present = new Set(data.map((row) => props.adapter.rowKey(row)));
            const next = new Set([...removed.value].filter((key) => present.has(key)));

            if (next.size !== removed.value.size) {
                removed.value = next;
            }
        });

        const reload = () => load();

        onMounted(() => {
            reload();
        });

        const applySort = (value: AssignmentSort[]) => {
            if (JSON.stringify(value) === JSON.stringify(requestedSort)) {
                return false;
            }

            requestedSort = value;
            load({ sort: value, offset: 0 });

            return true;
        };

        // One watcher for every input that reloads, so changes made in the
        // same tick (a route change setting search and offset together)
        // become one load, and a bound offset wins over the reset to `0`
        // that a search, sort, limit or adapter change implies. A bound value
        // going back to `undefined` (a removed query param) clears it.
        watch(
            [
                () => props.adapter,
                () => props.limit,
                () => props.search,
                () => props.sort,
                () => props.offset,
            ],
            ([adapter, limit, search, sort, offset], [prevAdapter, prevLimit, prevSearch, prevSort, prevOffset]) => {
                const patch: Partial<AssignmentsMeta> = {};
                let reset = false;

                if (adapter !== prevAdapter || limit !== prevLimit) {
                    patch.limit = limit;
                    reset = true;
                }

                const nextSearch = search ?? (prevSearch === undefined ? undefined : '');

                if (nextSearch !== undefined && nextSearch !== requestedSearch) {
                    requestedSearch = nextSearch;
                    source.search.value = nextSearch;
                    patch.search = nextSearch;
                    reset = true;
                }

                const nextSort = sort ?? (prevSort === undefined ? undefined : []);

                if (nextSort && JSON.stringify(nextSort) !== JSON.stringify(requestedSort)) {
                    requestedSort = nextSort;
                    patch.sort = nextSort;
                    reset = true;
                }

                const nextOffset = offset ?? (prevOffset === undefined ? undefined : 0);
                const offsetSet = nextOffset !== undefined && offset !== prevOffset;

                // Alone, an offset equal to the requested one is our own echo.
                if (offsetSet && (reset || nextOffset !== requestedOffset)) {
                    // Set by the parent: loaded, not emitted back.
                    requestedOffset = nextOffset;
                    patch.offset = nextOffset;
                } else if (reset) {
                    patch.offset = 0;
                }

                if (Object.keys(patch).length === 0) {
                    return;
                }

                load(patch);
            },
        );

        // Extra columns are keyed in the table by their own key, never by
        // their `sortKey` (it may equal the row column's or another's); the
        // sort state is translated between both at the table boundary.
        const columnKeyOf = (column: AssignmentsColumn) => `__column-${column.key}`;

        // The header a sortKey was last sorted from: several headers may
        // share one sortKey, and the one clicked keeps showing (and cycling)
        // the sort after the reload.
        const sortOrigins = new Map<string, string>();

        const toBackendSort = (value: AssignmentSort[]) : AssignmentSort[] => value.map((entry) => {
            const column = props.columns.find((candidate) => columnKeyOf(candidate) === entry.key);
            const backendKey = column?.sortKey ?? entry.key;

            sortOrigins.set(backendKey, entry.key);

            return backendKey === entry.key ? entry : { ...entry, key: backendKey };
        });

        const toTableSort = (value: AssignmentSort[]) : AssignmentSort[] => value.map((entry) => {
            const origin = sortOrigins.get(entry.key);

            if (origin) {
                return origin === entry.key ? entry : { ...entry, key: origin };
            }

            if (props.sortKey && entry.key === props.sortKey) {
                return entry;
            }

            const column = props.columns.find((candidate) => candidate.sortKey === entry.key);

            return column ? { ...entry, key: columnKeyOf(column) } : entry;
        });

        const onSort = (value: AssignmentSort[]) => {
            const backend = toBackendSort(value);

            if (applySort(backend)) {
                emit('update:sort', backend);
            }
        };

        const remove = async (row: unknown) => {
            // The record the click was made on: a swap during the question or
            // the request must not reach the new adapter or its list.
            const { adapter } = props;
            const key = adapter.rowKey(row);

            if (removing.value.has(key)) {
                return;
            }

            // Held while the confirmation is open too: no second question.
            removing.value = new Set(removing.value).add(key);

            try {
                if (props.confirmUnassign && !(await props.confirmUnassign(row))) {
                    return;
                }

                if (adapter !== props.adapter) {
                    return;
                }

                await adapter.unassign(row);
            } catch (error) {
                emit('failed', error);

                return;
            } finally {
                const next = new Set(removing.value);

                next.delete(key);
                removing.value = next;
            }

            emit('unassigned', row);

            if (adapter !== props.adapter) {
                return;
            }

            // Reload so the next row moves up and the total stays right; the
            // last row of a page steps back one page. Latest-wins covers a
            // load already in flight.
            const { offset, limit } = rows.meta;
            const patch = visibleRows().length <= 1 && offset > 0 ?
                { offset: Math.max(0, offset - limit) } :
                {};

            // Hide the row right away (no second click on it meanwhile).
            removed.value = new Set(removed.value).add(key);
            load(patch, true);
        };

        const onAssigned = (candidate: unknown) => {
            emit('assigned', candidate);
            // Latest-wins: several assigns in one dialog run collapse into
            // whichever reload finishes last.
            run({}, true);
        };

        expose({ reload });

        return () => {
            const classes = theme.value;
            const resolved = defaults.value;
            const rowColumn = props.sortKey ?? ROW_COLUMN;
            const rowActions = slots['row-actions'];
            const hasActions = props.canUnassign || !!rowActions;
            const extraColumns = props.columns.map((column) => ({
                column,
                tableKey: columnKeyOf(column),
            }));

            const columns = [
                {
                    key: rowColumn,
                    label: resolved.rowLabel,
                    sortable: !!props.sortKey,
                },
                ...extraColumns.map(({ column, tableKey }) => ({
                    key: tableKey,
                    label: column.label,
                    sortable: !!column.sortKey,
                })),
                ...(hasActions ?
                    [{
                        key: ACTIONS_COLUMN,
                        label: '',
                        class: classes.actions || undefined,
                    }] :
                    []),
            ];

            const actions = () : VNodeChild[] => [
                props.canAssign ?
                    h(VCButton, {
                        color: 'primary',
                        onClick: () => {
                            dialogOpen.value = true;
                        },
                    }, { default: () => resolved.assignLabel }) :
                    null,
                props.canAssign ?
                    h(VCAssignDialog as Component, {
                        adapter: props.adapter,
                        open: dialogOpen.value,
                        limit: props.limit,
                        canSearch: props.canSearch,
                        searchDebounce: props.searchDebounce,
                        'onUpdate:open': (value: boolean) => {
                            dialogOpen.value = value;
                        },
                        onAssigned,
                        onFailed: (error: unknown) => emit('failed', error),
                    }, {
                        ...(slots.candidate ? { candidate: slots.candidate } : {}),
                        ...(slots['candidate-control'] ? { 'candidate-control': slots['candidate-control'] } : {}),
                    }) :
                    null,
                slots.actions?.() as VNodeChild,
            ];

            return h(VCTableCard as Component, {
                ...source.cardProps(),
                // Replaced so every load of this list passes through `load` (emits).
                'onUpdate:search': onSearch,
                onPage: (page: PaginationMeta) => load({ offset: page.offset }),
                onReset: () => onSearch(''),
                data: visibleRows(),
                total: Math.max(0, rows.total.value - removed.value.size),
                title: props.title,
                description: props.description,
                columns,
                sort: toTableSort(rows.meta.sort),
                'onUpdate:sort': onSort,
            }, {
                actions,
                empty: () => h(VCEmptyState, { variant: 'empty', title: resolved.emptyTitle }),
                [`cell-${rowColumn}`]: ({ row }: { row: unknown }) => (slots.row ?
                    slots.row({ row }) as VNodeChild :
                    props.adapter.rowKey(row)),
                ...Object.fromEntries(extraColumns.map(({ column, tableKey }) => [
                    `cell-${tableKey}`,
                    ({ row }: { row: unknown }) => {
                        const slot = slots[`cell-${column.key}`];

                        if (slot) {
                            return slot({ row }) as VNodeChild;
                        }

                        // Primitives only; anything else needs the `cell-<key>` slot.
                        const value = isObject(row) ? row[column.key] : undefined;

                        return ['string', 'number', 'boolean', 'bigint'].includes(typeof value) ? String(value) : '';
                    },
                ])),
                [`cell-${ACTIONS_COLUMN}`]: ({ row }: { row: unknown }) => h('div', { class: classes.rowActions || undefined }, [
                    rowActions ? rowActions({ row }) as VNodeChild : null,
                    props.canUnassign ?
                        h(VCButton, {
                            color: 'error',
                            variant: 'ghost',
                            size: 'sm',
                            disabled: removing.value.has(props.adapter.rowKey(row)),
                            onClick: () => remove(row),
                        }, { default: () => resolved.unassignLabel }) :
                        null,
                ]),
            });
        };
    },
});

export default VCAssignments as unknown as VCAssignmentsComponent;
</script>
