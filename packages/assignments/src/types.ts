import type {
    ComponentDefaultValues,
    CoreOptions,
    ThemeElementDefinition,
} from '@vuecs/core';

export type AssignmentSortDirection = 'asc' | 'desc';

export type AssignmentSort = {
    /** Column key the backend sorts by. */
    key: string;
    direction: AssignmentSortDirection;
};

/** What the components ask the adapter for: one page of a search. */
export type AssignmentQuery = {
    /** Search term; omitted when the search input is empty. */
    search?: string;
    /** Sort descriptors, most significant first; omitted when unsorted. */
    sort?: AssignmentSort[];
    offset: number;
    limit: number;
};

export type AssignmentPage<T> = {
    data: T[];
    /** Total number of matches across all pages. */
    total: number;
};

/**
 * Backend seam of `<VCAssignments>` / `<VCAssignDialog>`. The components
 * know nothing about the HTTP client or the entities; every read and write
 * goes through this object.
 *
 * - `Row` — one assigned entry (often the junction record).
 * - `Candidate` — one entity that can be assigned.
 * - `Payload` — settings a `candidate-control` creates the assignment with
 *   (`assign(payload)`); the switches assign without one.
 */
export type AssignmentAdapter<Row, Candidate, Payload = unknown> = {
    /** One page of the rows assigned to the record. */
    listAssigned: (query: AssignmentQuery) => Promise<AssignmentPage<Row>>;
    /** One page of the entities that could be assigned. */
    listCandidates: (query: AssignmentQuery) => Promise<AssignmentPage<Candidate>>;
    /** Which of the candidates on a page are assigned already (their `candidateKey`s). */
    resolveAssigned: (candidates: Candidate[]) => Promise<Set<string>>;
    /** `payload` is what a `candidate-control` passed to `assign(payload)`; absent for a switch. */
    assign: (candidate: Candidate, payload?: Payload) => Promise<void>;
    unassign: (row: Row) => Promise<void>;
    /** Stable identity of a candidate. */
    candidateKey: (candidate: Candidate) => string;
    /** Stable identity of an assigned row. */
    rowKey: (row: Row) => string;
};

export type AssignmentsRowSlotProps<Row> = {
    row: Row;
};

export type AssignmentsCandidateSlotProps<Candidate> = {
    candidate: Candidate;
    /** The candidate is assigned already (its switch is on and disabled). */
    assigned: boolean;
    /** The candidate is selected for the next assign run. */
    selected: boolean;
};

/** An extra column of `<VCAssignments>`, next to the row column. */
export type AssignmentsColumn = {
    /** Field of the row, and the name of its `cell-<key>` slot. */
    key: string;
    /** Column header. */
    label: string;
    /** Sort key sent to `listAssigned`; unset, the column is not sortable. */
    sortKey?: string;
};

export type AssignmentsCandidateControlSlotProps<Candidate, Payload = unknown> = {
    candidate: Candidate;
    /** The candidate is assigned already. */
    assigned: boolean;
    /**
     * `assign` is unavailable: another assign of the dialog runs, or
     * `canAssign` is off. Calling it anyway resolves `false`.
     */
    disabled: boolean;
    /**
     * Invoke to assign the candidate through the dialog (`assigned` /
     * `failed` events, list reload); `payload` reaches `adapter.assign`.
     * Resolves `true` once assigned, `false` when it failed or was skipped.
     * It does not check `assigned`: guard the control yourself.
     */
    assign: (payload?: Payload) => Promise<boolean>;
};

export type AssignmentsThemeClasses = {
    /** The actions column (`<th>` + `<td>`) holding the remove button. */
    actions: string;
    /** Wrapper of the `row-actions` slot and the remove button inside an actions cell. */
    rowActions: string;
};

export type AssignmentsDefaults = {
    /** Header of the row column. */
    rowLabel: string;
    /** Label of the button that opens the assign dialog. */
    assignLabel: string;
    /** Label of the per-row remove button. */
    unassignLabel: string;
    /** Title of the empty state (nothing assigned). */
    emptyTitle: string;
};

export type AssignDialogThemeClasses = {
    /** The `<VCModalContent>`. */
    content: string;
    /** The `<VCTableCard>` listing the candidates. */
    card: string;
    /** The control column (`<th>` + `<td>`) of the `candidate-control` slot. */
    control: string;
};

export type AssignDialogDefaults = {
    /** Dialog heading. */
    title: string;
    /** Header of the candidate column. */
    candidateLabel: string;
    /** Label of the button that assigns the selected candidates. */
    submitLabel: string;
    /** Label of the button that closes the dialog. */
    closeLabel: string;
    /** Title of the empty state (no candidates at all). */
    emptyTitle: string;
};

export type Options = CoreOptions;

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        assignments?: ThemeElementDefinition<AssignmentsThemeClasses>;
        assignDialog?: ThemeElementDefinition<AssignDialogThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        assignments?: ComponentDefaultValues<AssignmentsDefaults>;
        assignDialog?: ComponentDefaultValues<AssignDialogDefaults>;
    }
}
