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
import { themableProps, useComponentDefaults, useComponentTheme } from '@vuecs/core';
import type { GenericComponentShape } from '@vuecs/core';
import { defineDataCollection } from '@vuecs/data';
import type { DataLoadOutcome, DataSourceMetaInput } from '@vuecs/data';
import { VCEmptyState } from '@vuecs/elements';
import type { PaginationMeta } from '@vuecs/pagination';
import { VCTableCard } from '@vuecs/table-card';
import type {
    AssignmentAdapter,
    AssignmentSort,
    AssignmentsCandidateSlotProps,
    AssignmentsDefaults,
    AssignmentsRowSlotProps,
    AssignmentsThemeClasses,
} from '../types';
import VCAssignDialog from './AssignDialog.vue';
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
export interface AssignmentsSlots<Row, Candidate> {
    /** Content of one assigned row. */
    row?: (props: AssignmentsRowSlotProps<Row>) => unknown;
    /** Label of one candidate in the assign dialog. */
    candidate?: (props: AssignmentsCandidateSlotProps<Candidate>) => unknown;
    /** Extra header actions, after the assign button. */
    actions?: () => unknown;
}

/** Public props with the adapter typed and the emit handlers spliced back in. */
export type AssignmentsPropsGeneric<Row, Candidate> = & Omit<AssignmentsProps, 'adapter'> &
    {
        adapter: AssignmentAdapter<Row, Candidate>;
        'onUpdate:sort'?: (value: AssignmentSort[]) => void;
        onAssigned?: (candidate: Candidate) => void;
        onUnassigned?: (row: Row) => void;
        onFailed?: (error: unknown) => void;
    } &
    PublicProps;

/** Generic `<VCAssignments>` type — `Row` / `Candidate` are inferred from `:adapter`. */
export type VCAssignmentsComponent = <Row = Record<string, unknown>, Candidate = Record<string, unknown>>(
    ...args: Parameters<GenericComponentShape<AssignmentsPropsGeneric<Row, Candidate>, AssignmentsSlots<Row, Candidate>>>
) => ReturnType<GenericComponentShape<AssignmentsPropsGeneric<Row, Candidate>, AssignmentsSlots<Row, Candidate>>>;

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
const ACTIONS_COLUMN = 'actions';

/**
 * `<VCAssignments>` — the rows assigned to a record (searchable, sortable,
 * paged `<VCTableCard>`), a remove button per row and an assign button
 * opening `<VCAssignDialog>`. Every read and write goes through `adapter`;
 * errors are emitted (`failed`), never displayed.
 */
const VCAssignments = defineComponent({
    name: 'VCAssignments',
    props: assignmentsProps,
    emits: ['update:sort', 'assigned', 'unassigned', 'failed'],
    slots: Object as SlotsType<{
        row(props: AssignmentsRowSlotProps<unknown>): unknown;
        candidate(props: AssignmentsCandidateSlotProps<unknown>): unknown;
        actions(): unknown;
    }>,
    setup(props, {
        emit, 
        slots, 
        expose, 
    }) {
        const theme = useComponentTheme('assignments', props, assignmentsThemeDefaults);
        const defaults = useComponentDefaults('assignments', props, assignmentsBehavioralDefaults);

        const search = ref('');
        const offset = ref(0);
        const localSort = ref<AssignmentSort[]>(props.sort ?? []);
        const dialogOpen = ref(false);
        // Rows whose unassign is in flight — their remove button is disabled.
        const removing = shallowRef(new Set<string>());

        watch(() => props.sort, (value) => {
            if (value) {
                localSort.value = value;
            }
        });

        const rows = defineDataCollection<unknown, AssignmentsMeta>({
            autoLoad: false,
            initialMeta: {
                search: '',
                sort: [],
                offset: 0,
                limit: props.limit,
            },
            itemId: (row) => props.adapter.rowKey(row),
            load: async (meta) => props.adapter.listAssigned({
                ...(meta.search ? { search: meta.search } : {}),
                ...(meta.sort.length > 0 ? { sort: meta.sort } : {}),
                offset: meta.offset,
                limit: meta.limit,
            }),
        });

        const run = async (next: DataSourceMetaInput<AssignmentsMeta>) : Promise<DataLoadOutcome> => {
            const outcome = await rows.load(next);

            if (outcome.status === 'failed') {
                emit('failed', outcome.error);
            }

            return outcome;
        };

        const reload = () => run({
            search: search.value,
            sort: localSort.value,
            offset: offset.value,
            limit: props.limit,
        });

        onMounted(() => {
            reload();
        });

        watch(() => [props.adapter, props.limit], () => {
            offset.value = 0;
            reload();
        });

        const onSearch = (value: string) => {
            search.value = value;
            offset.value = 0;
            reload();
        };

        const onSort = (value: AssignmentSort[]) => {
            localSort.value = value;
            offset.value = 0;
            emit('update:sort', value);
            reload();
        };

        const onPage = (meta: PaginationMeta) => {
            offset.value = meta.offset;
            reload();
        };

        const remove = async (row: unknown) => {
            const key = props.adapter.rowKey(row);

            if (removing.value.has(key)) {
                return;
            }

            removing.value = new Set(removing.value).add(key);

            try {
                await rows.mutate(() => props.adapter.unassign(row));
            } catch (error) {
                emit('failed', error);

                return;
            } finally {
                const next = new Set(removing.value);

                next.delete(key);
                removing.value = next;
            }

            rows.delete(row);
            emit('unassigned', row);

            // The page emptied: step back to the previous one, if any.
            if (!(rows.data.value.length === 0 && offset.value > 0)) {
                return;
            }

            offset.value = Math.max(0, offset.value - props.limit);
            reload();
        };

        const onAssigned = (candidate: unknown) => {
            emit('assigned', candidate);
            // Latest-wins: several assigns in one dialog run collapse into
            // whichever reload finishes last.
            reload();
        };

        expose({ reload });

        return () => {
            const classes = theme.value;
            const resolved = defaults.value;
            const rowColumn = props.sortKey ?? ROW_COLUMN;

            const columns = [
                {
                    key: rowColumn,
                    label: resolved.rowLabel,
                    sortable: !!props.sortKey,
                },
                ...(props.canUnassign ?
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
                    }, slots.candidate ? { candidate: slots.candidate } : {}) :
                    null,
                slots.actions?.() as VNodeChild,
            ];

            return h(VCTableCard as Component, {
                class: classes.root || undefined,
                title: props.title,
                description: props.description,
                searchable: props.canSearch,
                search: search.value,
                searchDebounce: props.searchDebounce,
                busy: rows.loading.value,
                filtered: search.value !== '',
                data: rows.data.value,
                columns,
                sort: localSort.value,
                total: rows.total.value,
                limit: props.limit,
                offset: offset.value,
                getRowKey: (row: unknown) => props.adapter.rowKey(row),
                'onUpdate:search': onSearch,
                'onUpdate:sort': onSort,
                onPage,
                onReset: () => onSearch(''),
            }, {
                actions,
                empty: () => h(VCEmptyState, { variant: 'empty', title: resolved.emptyTitle }),
                [`cell-${rowColumn}`]: ({ row }: { row: unknown }) => (slots.row ?
                    slots.row({ row }) as VNodeChild :
                    props.adapter.rowKey(row)),
                [`cell-${ACTIONS_COLUMN}`]: ({ row }: { row: unknown }) => h(VCButton, {
                    color: 'error',
                    variant: 'ghost',
                    size: 'sm',
                    disabled: removing.value.has(props.adapter.rowKey(row)),
                    onClick: () => remove(row),
                }, { default: () => resolved.unassignLabel }),
            });
        };
    },
});

export default VCAssignments as unknown as VCAssignmentsComponent;
</script>
