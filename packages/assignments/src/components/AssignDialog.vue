<script lang="ts">
import {
    defineComponent,
    h,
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
import { VCFormSwitch } from '@vuecs/forms';
import type { FormSwitchLabelSlotProps } from '@vuecs/forms';
import {
    VCModal,
    VCModalContent,
    VCModalTitle,
    modalThemeDefaults,
} from '@vuecs/overlays';
import type { PaginationMeta } from '@vuecs/pagination';
import { VCTableCard } from '@vuecs/table-card';
import type {
    AssignDialogDefaults,
    AssignDialogThemeClasses,
    AssignmentAdapter,
    AssignmentsCandidateSlotProps,
} from '../types';
import { assignDialogThemeDefaults } from './theme';

const assignDialogProps = {
    /** Backend seam: lists candidates, resolves which are assigned, assigns. */
    adapter: { type: Object as PropType<AssignmentAdapter<unknown, unknown>>, required: true as const },
    /** Whether the dialog is open. Bind via `v-model:open`. */
    open: { type: Boolean, default: false },
    /** Heading. Falls back to the `assignDialog` defaults (`Assign`). */
    title: { type: String, default: undefined },
    /** Candidates per page. */
    limit: { type: Number, default: 10 },
    /** Allow selecting and assigning candidates. `false` turns the dialog read-only. */
    canAssign: { type: Boolean, default: true },
    /** Render the candidate search input. */
    canSearch: { type: Boolean, default: true },
    /** Debounce window (ms) of the search input. */
    searchDebounce: { type: Number, default: 300 },
    /** Header of the candidate column. Falls back to the `assignDialog` defaults (`Name`). */
    candidateLabel: { type: String, default: undefined },
    /** Label of the assign button. Falls back to the `assignDialog` defaults. */
    submitLabel: { type: String, default: undefined },
    /** Label of the close button. Falls back to the `assignDialog` defaults (`Close`). */
    closeLabel: { type: String, default: undefined },
    /** Title of the empty state. Falls back to the `assignDialog` defaults. */
    emptyTitle: { type: String, default: undefined },
    /** Skip the portal and render in place (testing / custom mounting). */
    inline: { type: Boolean, default: false },
    ...themableProps<AssignDialogThemeClasses>(),
};

export type AssignDialogProps = ExtractPublicPropTypes<typeof assignDialogProps>;

/** Per-`Candidate` slot map of the generic facade. */
// eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
export interface AssignDialogSlots<Candidate> {
    /** Label of one candidate, next to its switch. */
    candidate?: (props: AssignmentsCandidateSlotProps<Candidate>) => unknown;
}

/** Public props with the adapter typed and the emit handlers spliced back in. */
export type AssignDialogPropsGeneric<Row, Candidate> = & Omit<AssignDialogProps, 'adapter'> &
    {
        adapter: AssignmentAdapter<Row, Candidate>;
        'onUpdate:open'?: (value: boolean) => void;
        onAssigned?: (candidate: Candidate) => void;
        onFailed?: (error: unknown) => void;
    } &
    PublicProps;

/** Generic `<VCAssignDialog>` type — `Row` / `Candidate` are inferred from `:adapter`. */
export type VCAssignDialogComponent = <Row = Record<string, unknown>, Candidate = Record<string, unknown>>(
    ...args: Parameters<GenericComponentShape<AssignDialogPropsGeneric<Row, Candidate>, AssignDialogSlots<Candidate>>>
) => ReturnType<GenericComponentShape<AssignDialogPropsGeneric<Row, Candidate>, AssignDialogSlots<Candidate>>>;

const assignDialogBehavioralDefaults: AssignDialogDefaults = {
    title: 'Assign',
    candidateLabel: 'Name',
    submitLabel: 'Assign selected',
    closeLabel: 'Close',
    emptyTitle: 'Nothing to assign',
};

/** One candidate of the loaded page, with its assigned state resolved. */
type CandidateEntry = {
    key: string;
    candidate: unknown;
    assigned: boolean;
};

type CandidateMeta = {
    search: string;
    offset: number;
    limit: number;
};

const CANDIDATE_COLUMN = 'candidate';

/**
 * `<VCAssignDialog>` — pages and searches the candidates of an adapter,
 * shows the assigned ones switched on and disabled, and assigns the
 * selected ones one by one. A candidate whose assign fails stays selected
 * for a retry. Errors are emitted (`failed`), never displayed.
 */
const VCAssignDialog = defineComponent({
    name: 'VCAssignDialog',
    props: assignDialogProps,
    emits: ['update:open', 'assigned', 'failed'],
    slots: Object as SlotsType<{
        candidate: AssignmentsCandidateSlotProps<unknown>;
    }>,
    setup(props, {
        emit, 
        slots, 
        expose, 
    }) {
        const theme = useComponentTheme('assignDialog', props, assignDialogThemeDefaults);
        const modalTheme = useComponentTheme('modal', {}, modalThemeDefaults);
        const defaults = useComponentDefaults('assignDialog', props, assignDialogBehavioralDefaults);

        const search = ref('');
        const offset = ref(0);
        // Selection survives paging and searching: keyed by `candidateKey`.
        const selection = shallowRef(new Map<string, unknown>());
        const assigning = ref(false);

        const candidates = defineDataCollection<CandidateEntry, CandidateMeta>({
            autoLoad: false,
            initialMeta: {
                search: '',
                offset: 0,
                limit: props.limit,
            },
            itemId: (entry) => entry.key,
            // Candidates and their assigned state resolve inside ONE load, so
            // a superseded search can't pair one page with another's state.
            load: async (meta) => {
                const page = await props.adapter.listCandidates({
                    ...(meta.search ? { search: meta.search } : {}),
                    offset: meta.offset,
                    limit: meta.limit,
                });
                const assigned = page.data.length > 0 ?
                    await props.adapter.resolveAssigned(page.data) :
                    new Set<string>();

                return {
                    data: page.data.map((candidate) => {
                        const key = props.adapter.candidateKey(candidate);

                        return {
                            key,
                            candidate,
                            assigned: assigned.has(key),
                        };
                    }),
                    total: page.total,
                };
            },
        });

        const run = async (next: DataSourceMetaInput<CandidateMeta>) : Promise<DataLoadOutcome> => {
            const outcome = await candidates.load(next);

            if (outcome.status === 'failed') {
                emit('failed', outcome.error);
            }

            return outcome;
        };

        const reload = () => run({
            search: search.value,
            offset: offset.value,
            limit: props.limit,
        });

        const setOpen = (value: boolean) => emit('update:open', value);

        watch(() => props.open, (open) => {
            if (!open) {
                return;
            }

            search.value = '';
            offset.value = 0;
            selection.value = new Map();
            reload();
        }, { immediate: true });

        watch(() => [props.adapter, props.limit], () => {
            if (!props.open) {
                return;
            }

            offset.value = 0;
            reload();
        });

        const onSearch = (value: string) => {
            search.value = value;
            offset.value = 0;
            reload();
        };

        const onPage = (meta: PaginationMeta) => {
            offset.value = meta.offset;
            reload();
        };

        const toggle = (entry: CandidateEntry, value: boolean) => {
            const next = new Map(selection.value);

            if (value) {
                next.set(entry.key, entry.candidate);
            } else {
                next.delete(entry.key);
            }

            selection.value = next;
        };

        const submit = async () => {
            if (assigning.value || !props.canAssign) {
                return;
            }

            assigning.value = true;

            try {
                // Sequential on purpose: a backend may reject parallel writes to
                // one relation, and a failure must not cancel the others.
                for (const [key, candidate] of [...selection.value.entries()]) {
                    try {
                        await candidates.mutate(() => props.adapter.assign(candidate));
                    } catch (error) {
                        emit('failed', error);

                        continue;
                    }

                    const next = new Map(selection.value);

                    next.delete(key);
                    selection.value = next;

                    candidates.update({
                        key,
                        candidate,
                        assigned: true,
                    });

                    emit('assigned', candidate);
                }
            } finally {
                assigning.value = false;
            }
        };

        expose({ reload });

        const renderCandidate = (entry: CandidateEntry) : VNodeChild => {
            const selected = selection.value.has(entry.key);
            const slotProps: AssignmentsCandidateSlotProps<unknown> = {
                candidate: entry.candidate,
                assigned: entry.assigned,
                selected,
            };

            return h(VCFormSwitch, {
                modelValue: entry.assigned || selected,
                disabled: entry.assigned || !props.canAssign || assigning.value,
                'onUpdate:modelValue': (value: boolean) => toggle(entry, value),
            }, {
                label: ({ class: labelClass, id }: FormSwitchLabelSlotProps) => h(
                    'label',
                    { class: labelClass || undefined, for: id },
                    slots.candidate ? slots.candidate(slotProps) : entry.key,
                ),
            });
        };

        return () => {
            const classes = theme.value;
            const modal = modalTheme.value;
            const resolved = defaults.value;
            const count = selection.value.size;

            const card = h(VCTableCard as Component, {
                class: classes.card || undefined,
                searchable: props.canSearch,
                search: search.value,
                searchDebounce: props.searchDebounce,
                busy: candidates.loading.value,
                filtered: search.value !== '',
                data: candidates.data.value,
                columns: [{ key: CANDIDATE_COLUMN, label: resolved.candidateLabel }],
                total: candidates.total.value,
                limit: props.limit,
                offset: offset.value,
                getRowKey: (entry: CandidateEntry) => entry.key,
                'onUpdate:search': onSearch,
                onPage,
                onReset: () => onSearch(''),
            }, {
                [`cell-${CANDIDATE_COLUMN}`]: ({ row }: { row: CandidateEntry }) => renderCandidate(row),
                empty: () => h(VCEmptyState, { variant: 'empty', title: resolved.emptyTitle }),
            });

            return h(VCModal, {
                open: props.open,
                'onUpdate:open': setOpen,
            }, {
                default: () => h(VCModalContent, {
                    class: classes.content || undefined,
                    inline: props.inline,
                    themeVariant: { size: 'lg' },
                    // Reka warns about a dialog without a description; there is none.
                    'aria-describedby': undefined,
                }, {
                    default: () => [
                        h('div', { class: modal.header || undefined }, [
                            h(VCModalTitle, null, { default: () => resolved.title }),
                        ]),
                        h('div', { class: modal.body || undefined }, [card]),
                        h('div', { class: modal.footer || undefined }, [
                            h(VCButton, {
                                variant: 'outline',
                                onClick: () => setOpen(false),
                            }, { default: () => resolved.closeLabel }),
                            props.canAssign ?
                                h(VCButton, {
                                    color: 'primary',
                                    loading: assigning.value,
                                    disabled: count === 0 || assigning.value,
                                    onClick: submit,
                                }, { default: () => resolved.submitLabel }) :
                                null,
                        ]),
                    ],
                }),
            });
        };
    },
});

export default VCAssignDialog as unknown as VCAssignDialogComponent;
</script>
