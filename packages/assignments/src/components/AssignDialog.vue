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
import { VCEmptyState } from '@vuecs/elements';
import { VCFormSwitch } from '@vuecs/forms';
import type { FormSwitchLabelSlotProps } from '@vuecs/forms';
import {
    VCModal,
    VCModalContent,
    VCModalTitle,
    modalThemeDefaults,
} from '@vuecs/overlays';
import { VCTableCard } from '@vuecs/table-card';
import type {
    AssignDialogDefaults,
    AssignDialogThemeClasses,
    AssignmentAdapter,
    AssignmentsCandidateControlSlotProps,
    AssignmentsCandidateSlotProps,
} from '../types';
import { useAssignmentSource } from './source';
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
export interface AssignDialogSlots<Candidate, Payload = unknown> {
    /** Label of one candidate, next to its switch. */
    candidate?: (props: AssignmentsCandidateSlotProps<Candidate>) => unknown;
    /**
     * A candidate's own create control, in place of the switch. Given, the
     * dialog renders no switches and no submit button.
     */
    'candidate-control'?: (props: AssignmentsCandidateControlSlotProps<Candidate, Payload>) => unknown;
}

/** Public props with the adapter typed and the emit handlers spliced back in. */
export type AssignDialogPropsGeneric<Row, Candidate, Payload = unknown> = & Omit<AssignDialogProps, 'adapter'> &
    {
        adapter: AssignmentAdapter<Row, Candidate, Payload>;
        'onUpdate:open'?: (value: boolean) => void;
        onAssigned?: (candidate: Candidate) => void;
        onFailed?: (error: unknown) => void;
    } &
    PublicProps;

/** Generic `<VCAssignDialog>` type — `Row` / `Candidate` are inferred from `:adapter`. */
export type VCAssignDialogComponent = <Row = Record<string, unknown>, Candidate = Record<string, unknown>, Payload = unknown>(
    ...args: Parameters<GenericComponentShape<AssignDialogPropsGeneric<Row, Candidate, Payload>, AssignDialogSlots<Candidate, Payload>>>
) => ReturnType<GenericComponentShape<AssignDialogPropsGeneric<Row, Candidate, Payload>, AssignDialogSlots<Candidate, Payload>>>;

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
// Prefixed like the actions column of `<VCAssignments>`.
const CONTROL_COLUMN = '__control';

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
        'candidate-control': AssignmentsCandidateControlSlotProps<unknown>;
    }>,
    setup(props, {
        emit, 
        slots, 
        expose, 
    }) {
        const theme = useComponentTheme('assignDialog', props, assignDialogThemeDefaults);
        const modalTheme = useComponentTheme('modal', {}, modalThemeDefaults);
        const defaults = useComponentDefaults('assignDialog', props, assignDialogBehavioralDefaults);

        // Selection survives paging and searching: keyed by `candidateKey`.
        const selection = shallowRef(new Map<string, unknown>());
        const assigning = ref(false);

        const source = useAssignmentSource<CandidateEntry, CandidateMeta>({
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
            onFailed: (error) => emit('failed', error),
            searchDebounce: () => props.searchDebounce,
            canSearch: () => props.canSearch,
        });
        const { collection: candidates, run } = source;

        const reload = () => run();

        // A selected candidate a load resolves as assigned can't be assigned
        // (nor deselected — its switch is disabled): drop it.
        watch(candidates.data, (entries) => {
            const next = new Map(selection.value);

            entries.forEach((entry) => {
                if (entry.assigned) {
                    next.delete(entry.key);
                }
            });

            if (next.size !== selection.value.size) {
                selection.value = next;
            }
        });

        const setOpen = (value: boolean) => emit('update:open', value);

        const restart = () => {
            source.search.value = '';
            selection.value = new Map();
            run({
                search: '',
                offset: 0,
                limit: props.limit,
            });
        };

        watch(() => props.open, (open) => {
            if (open) {
                restart();
            }
        }, { immediate: true });

        // Another adapter is another record: its candidates and selection
        // start over.
        watch(() => [props.adapter, props.limit], () => {
            if (props.open) {
                restart();
            } else {
                selection.value = new Map();
            }
        });

        const toggle = (entry: CandidateEntry, value: boolean) => {
            const next = new Map(selection.value);

            if (value) {
                next.set(entry.key, entry.candidate);
            } else {
                next.delete(entry.key);
            }

            selection.value = next;
        };

        /**
         * The one place a candidate is assigned: through `adapter` (the one a
         * run started with), emitting `failed` / `assigned` and marking it
         * assigned on the page. A failed one stays selected for a retry.
         */
        const assignOne = async (
            adapter: AssignmentAdapter<unknown, unknown>,
            key: string,
            candidate: unknown,
            payload?: unknown,
        ) : Promise<boolean> => {
            try {
                // A switch assigns the candidate alone; only a control's
                // `assign(payload)` adds the second argument.
                await (payload === undefined ? adapter.assign(candidate) : adapter.assign(candidate, payload));
            } catch (error) {
                emit('failed', error);

                return false;
            }

            emit('assigned', candidate);

            // Swapped meanwhile: selection and page belong to the new adapter.
            if (adapter !== props.adapter) {
                return true;
            }

            if (selection.value.has(key)) {
                const next = new Map(selection.value);

                next.delete(key);
                selection.value = next;
            }

            candidates.update({
                key,
                candidate,
                assigned: true,
            });

            return true;
        };

        /**
         * Run `work` unless an assign is running already (one write at a
         * time) or assigning is off; a skipped run resolves `false`.
         */
        const exclusive = async (work: (adapter: AssignmentAdapter<unknown, unknown>) => Promise<boolean>) : Promise<boolean> => {
            if (assigning.value || !props.canAssign) {
                return false;
            }

            assigning.value = true;

            try {
                return await work(props.adapter);
            } finally {
                assigning.value = false;
            }
        };

        // Sequential on purpose: a backend may reject parallel writes to one
        // relation, and a failure must not cancel the others.
        const submit = () => exclusive(async (adapter) => {
            for (const [key, candidate] of [...selection.value.entries()]) {
                await assignOne(adapter, key, candidate);
            }

            return true;
        });

        expose({ reload });

        const renderLabel = (entry: CandidateEntry, selected: boolean) : VNodeChild => (slots.candidate ?
            slots.candidate({
                candidate: entry.candidate,
                assigned: entry.assigned,
                selected,
            }) as VNodeChild :
            entry.key);

        const bindAssign = (origin: AssignmentAdapter<unknown, unknown>, entry: CandidateEntry) => (payload?: unknown) => (
            origin === props.adapter ?
                exclusive((adapter) => assignOne(adapter, entry.key, entry.candidate, payload)) :
                Promise.resolve(false)
        );

        const renderControl = (entry: CandidateEntry) : VNodeChild => slots['candidate-control']!({
            candidate: entry.candidate,
            assigned: entry.assigned,
            disabled: assigning.value || !props.canAssign,
            // Bound to the record it was rendered for: a control holding the
            // callback across an adapter swap must not write to the new one.
            assign: bindAssign(props.adapter, entry),
        }) as VNodeChild;

        const renderCandidate = (entry: CandidateEntry) : VNodeChild => {
            const selected = selection.value.has(entry.key);

            return h(VCFormSwitch, {
                modelValue: entry.assigned || selected,
                disabled: entry.assigned || !props.canAssign || assigning.value,
                'onUpdate:modelValue': (value: boolean) => toggle(entry, value),
            }, {
                label: ({ class: labelClass, id }: FormSwitchLabelSlotProps) => h(
                    'label',
                    { class: labelClass || undefined, for: id },
                    [renderLabel(entry, selected)],
                ),
            });
        };

        return () => {
            const classes = theme.value;
            const modal = modalTheme.value;
            const resolved = defaults.value;
            const count = selection.value.size;
            // The consumer's control creates each candidate: no switches, no
            // selection, no submit button.
            const controlled = !!slots['candidate-control'];

            const card = h(VCTableCard as Component, {
                ...source.cardProps(),
                class: classes.card || undefined,
                columns: [
                    { key: CANDIDATE_COLUMN, label: resolved.candidateLabel },
                    ...(controlled ?
                        [{
                            key: CONTROL_COLUMN,
                            label: '',
                            class: classes.control || undefined,
                        }] :
                        []),
                ],
            }, {
                [`cell-${CANDIDATE_COLUMN}`]: ({ row }: { row: CandidateEntry }) => (controlled ?
                    renderLabel(row, false) :
                    renderCandidate(row)),
                ...(controlled ?
                    { [`cell-${CONTROL_COLUMN}`]: ({ row }: { row: CandidateEntry }) => renderControl(row) } :
                    {}),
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
                            props.canAssign && !controlled ?
                                h(VCButton, {
                                    color: 'primary',
                                    loading: assigning.value,
                                    disabled: count === 0 || assigning.value,
                                    onClick: submit,
                                }, { default: () => (count > 0 ? `${resolved.submitLabel} (${count})` : resolved.submitLabel) }) :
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
