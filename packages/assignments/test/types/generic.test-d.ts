import { assertType, expectTypeOf, test } from 'vitest';
import type VCAssignDialog from '../../dist/components/AssignDialog.vue';
import type VCAssignments from '../../dist/components/Assignments.vue';
import type {
    AssignDialogProps,
    AssignDialogPropsGeneric,
    AssignDialogSlots,
    AssignmentAdapter,
    AssignmentQuery,
    AssignmentSort,
    AssignmentsCandidateSlotProps,
    AssignmentsProps,
    AssignmentsPropsGeneric,
    AssignmentsRowSlotProps,
    AssignmentsSlots,
    VCAssignDialogComponent,
    VCAssignmentsComponent,
} from '../../dist';

// Drift guard for the generic-over-`Row` / `Candidate` facade. Both
// components are plain `defineComponent`s at runtime; the generic is a
// hand-written cast, so only the EMITTED declarations show whether the
// types still thread from `:adapter` into slots and handler props. Imports
// `dist` (built by `build:types`, which the package's `test` script runs
// first) and runs under strictNullChecks (`test/tsconfig.json`).

type Role = { id: string; name: string };
type RoleAssignment = { id: string; role: Role };

declare const adapter: AssignmentAdapter<RoleAssignment, Role>;

declare const assignmentsOf: typeof VCAssignments<RoleAssignment, Role>;
type AssignmentsP = Parameters<typeof assignmentsOf>[0];
type AssignmentsS = NonNullable<ReturnType<typeof assignmentsOf>['__ctx']>['slots'];

declare const dialogOf: typeof VCAssignDialog<RoleAssignment, Role>;
type DialogP = Parameters<typeof dialogOf>[0];
type DialogS = NonNullable<ReturnType<typeof dialogOf>['__ctx']>['slots'];

test('the adapter carries Row and Candidate', () => {
    expectTypeOf(adapter.listAssigned).parameter(0).toEqualTypeOf<AssignmentQuery>();
    expectTypeOf<Awaited<ReturnType<typeof adapter.listCandidates>>['data']>().toEqualTypeOf<Role[]>();
    expectTypeOf<NonNullable<AssignmentQuery['sort']>>().toEqualTypeOf<AssignmentSort[]>();
});

test('VCAssignments threads Row / Candidate into its slots', () => {
    expectTypeOf(assignmentsOf).not.toBeAny();
    expectTypeOf<Parameters<NonNullable<AssignmentsS['row']>>[0]>()
        .toEqualTypeOf<AssignmentsRowSlotProps<RoleAssignment>>();
    expectTypeOf<Parameters<NonNullable<AssignmentsS['candidate']>>[0]['candidate']>().toEqualTypeOf<Role>();
    expectTypeOf<AssignmentsS>().toHaveProperty('actions');
});

test('VCAssignments threads Row / Candidate into its handler props', () => {
    expectTypeOf<AssignmentsP['adapter']>().toEqualTypeOf<AssignmentAdapter<RoleAssignment, Role>>();

    // Inline arrows infer their parameter from the facade (a broken key
    // would leave them implicitly `any`).
    const props: AssignmentsP = {
        adapter,
        onAssigned: (candidate) => expectTypeOf(candidate).toEqualTypeOf<Role>(),
        onUnassigned: (row) => expectTypeOf(row).toEqualTypeOf<RoleAssignment>(),
        onFailed: (error) => expectTypeOf(error).toBeUnknown(),
        'onUpdate:sort': (sort) => expectTypeOf(sort).toEqualTypeOf<AssignmentSort[]>(),
        'onUpdate:search': (search) => expectTypeOf(search).toEqualTypeOf<string>(),
        'onUpdate:offset': (offset) => expectTypeOf(offset).toEqualTypeOf<number>(),
    };

    expectTypeOf<AssignmentsP['search']>().toEqualTypeOf<string | undefined>();
    expectTypeOf<AssignmentsP['offset']>().toEqualTypeOf<number | undefined>();

    void props;
});

// Value-level handles for call-site inference: a template compiles to a call
// of the component with NO type arguments, so `Row` / `Candidate` must come
// from `:adapter` alone.
declare const assignmentsComponent: typeof VCAssignments;
declare const dialogComponent: typeof VCAssignDialog;

test('VCAssignments infers Row / Candidate from :adapter at the call site', () => {
    const vnode = assignmentsComponent({
        adapter,
        onUnassigned: (row) => {
            expectTypeOf(row).toEqualTypeOf<RoleAssignment>();
            // @ts-expect-error — `email` is not a `RoleAssignment` field.
            void row.email;
        },
        onAssigned: (candidate) => expectTypeOf(candidate).toEqualTypeOf<Role>(),
    });

    expectTypeOf(vnode).not.toBeAny();

    type Slots = NonNullable<NonNullable<typeof vnode['__ctx']>['slots']>;
    expectTypeOf<Parameters<NonNullable<Slots['row']>>[0]['row']>().toEqualTypeOf<RoleAssignment>();
    expectTypeOf<Parameters<NonNullable<Slots['candidate']>>[0]['candidate']>().toEqualTypeOf<Role>();
});

test('VCAssignDialog infers Candidate from :adapter at the call site', () => {
    const vnode = dialogComponent({
        adapter,
        onAssigned: (candidate) => expectTypeOf(candidate).toEqualTypeOf<Role>(),
    });

    expectTypeOf(vnode).not.toBeAny();

    type Slots = NonNullable<NonNullable<typeof vnode['__ctx']>['slots']>;
    expectTypeOf<Parameters<NonNullable<Slots['candidate']>>[0]['candidate']>().toEqualTypeOf<Role>();
});

test('a wrong row field is rejected', () => {
    const props: AssignmentsP = {
        adapter,
        // @ts-expect-error — `email` is not a `RoleAssignment` field.
        onUnassigned: (row) => row.email,
    };

    void props;
});

test('the adapter is required', () => {
    // @ts-expect-error — `adapter` is missing.
    const props: AssignmentsP = { title: 'Roles' };

    void props;
});

test('VCAssignDialog threads Candidate into its slot and handler props', () => {
    expectTypeOf(dialogOf).not.toBeAny();
    expectTypeOf<Parameters<NonNullable<DialogS['candidate']>>[0]>()
        .toEqualTypeOf<AssignmentsCandidateSlotProps<Role>>();

    const props: DialogP = {
        adapter,
        onAssigned: (candidate) => expectTypeOf(candidate).toEqualTypeOf<Role>(),
        'onUpdate:open': (open) => expectTypeOf(open).toEqualTypeOf<boolean>(),
    };

    void props;
});

test('Omit key lists stay anchored to the real prop types (rename guard)', () => {
    type AssignmentsKeyValid = 'adapter' extends keyof AssignmentsProps ? true : never;
    type DialogKeyValid = 'adapter' extends keyof AssignDialogProps ? true : never;
    assertType<AssignmentsKeyValid>(true);
    assertType<DialogKeyValid>(true);
});

test('the generic facade types stay nameable by consumers (#1704)', () => {
    // TS4023 guard: imported from the barrel on purpose — export-ability is
    // the condition a consumer's declaration emit checks. Do not drop.
    expectTypeOf<VCAssignmentsComponent>().not.toBeAny();
    expectTypeOf<AssignmentsSlots<RoleAssignment, Role>>().not.toBeAny();
    expectTypeOf<AssignmentsPropsGeneric<RoleAssignment, Role>>().not.toBeAny();
    expectTypeOf<VCAssignmentsComponent>().toEqualTypeOf<typeof VCAssignments>();

    expectTypeOf<VCAssignDialogComponent>().not.toBeAny();
    expectTypeOf<AssignDialogSlots<Role>>().not.toBeAny();
    expectTypeOf<AssignDialogPropsGeneric<RoleAssignment, Role>>().not.toBeAny();
    expectTypeOf<VCAssignDialogComponent>().toEqualTypeOf<typeof VCAssignDialog>();
});

test('the #1833 additions carry Row / Candidate at the call site', () => {
    const vnode = assignmentsComponent({
        adapter,
        columns: [{
            key: 'createdAt', 
            label: 'Created at', 
            sortKey: 'created_at', 
        }],
        confirmUnassign: (row) => {
            expectTypeOf(row).toEqualTypeOf<RoleAssignment>();

            return Promise.resolve(true);
        },
    });

    expectTypeOf(vnode).not.toBeAny();

    type Slots = NonNullable<NonNullable<typeof vnode['__ctx']>['slots']>;
    expectTypeOf<Parameters<NonNullable<Slots['row-actions']>>[0]['row']>().toEqualTypeOf<RoleAssignment>();
    expectTypeOf<Parameters<NonNullable<Slots['cell-createdAt']>>[0]['row']>().toEqualTypeOf<RoleAssignment>();

    type Control = Parameters<NonNullable<Slots['candidate-control']>>[0];
    expectTypeOf<Control['candidate']>().toEqualTypeOf<Role>();
    expectTypeOf<Control['assign']>().toEqualTypeOf<(payload?: unknown) => Promise<boolean>>();
});

type Binding = { policyId: string; realmId: string };
declare const bindingAdapter: AssignmentAdapter<RoleAssignment, Role, Binding>;

test('the candidate-control payload type comes from the adapter', () => {
    expectTypeOf(bindingAdapter.assign).parameter(1).toEqualTypeOf<Binding | undefined>();

    const vnode = assignmentsComponent({ adapter: bindingAdapter });

    expectTypeOf(vnode).not.toBeAny();

    type Slots = NonNullable<NonNullable<typeof vnode['__ctx']>['slots']>;
    type Control = Parameters<NonNullable<Slots['candidate-control']>>[0];
    expectTypeOf<Control['assign']>().toEqualTypeOf<(payload?: Binding) => Promise<boolean>>();

    const dialog = dialogComponent({ adapter: bindingAdapter });

    expectTypeOf(dialog).not.toBeAny();

    type DialogSlots = NonNullable<NonNullable<typeof dialog['__ctx']>['slots']>;
    expectTypeOf<Parameters<NonNullable<DialogSlots['candidate-control']>>[0]['assign']>()
        .toEqualTypeOf<(payload?: Binding) => Promise<boolean>>();

    // @ts-expect-error — a payload of the wrong shape is rejected.
    void bindingAdapter.assign({ id: 'r1', name: 'Role 1' }, { policyId: 1 });
});

test('confirmUnassign may answer synchronously; a column needs a label', () => {
    const props: AssignmentsP = {
        adapter,
        confirmUnassign: () => false,
        // @ts-expect-error — an extra column needs a label.
        columns: [{ key: 'createdAt' }],
    };

    void props;
});
