# Assignments

"Show what is assigned to a record, and assign more" is the same screen for every many-to-many relation — the roles of a user, the nodes of a project, the members of a team. `<VCAssignments>` lists the assigned rows (searchable, sortable, paged) with a Remove action per row, and an Assign button that opens `<VCAssignDialog>`: a paged, searchable list of candidates with a switch each, the already assigned ones switched on and disabled.

Neither component knows your backend. Every read and write goes through an **adapter** you write once per relation, so one design serves every relation in every app.

```bash
npm install @vuecs/assignments @vuecs/data @vuecs/table-card @vuecs/table @vuecs/elements @vuecs/forms @vuecs/pagination @vuecs/placeholder @vuecs/overlays @vuecs/button @vuecs/design
```

<Playground name="assignments" component="VCAssignments">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { computed } from 'vue';
import { VCAssignments } from '@vuecs/assignments';
import type { AssignmentAdapter } from '@vuecs/assignments';

const props = defineProps<{ userId: string }>();

const createUserRoleAdapter = (userId: string): AssignmentAdapter<UserRole, Role> => ({
    listAssigned: (query) => api.userRoles.list({ userId, ...query }),
    listCandidates: (query) => api.roles.list(query),
    resolveAssigned: async (roles) => {
        const { data } = await api.userRoles.list({
            userId,
            roleIds: roles.map((role) => role.id),
        });

        return new Set(data.map((row) => row.roleId));
    },
    assign: (role) => api.userRoles.create({ userId, roleId: role.id }),
    unassign: (row) => api.userRoles.delete(row.id),
    candidateKey: (role) => role.id,
    rowKey: (row) => row.id,
});

// One adapter per record: stable while `userId` stays, new when it changes.
const adapter = computed(() => createUserRoleAdapter(props.userId));
</script>

<template>
    <VCAssignments
        :adapter="adapter"
        title="Roles"
        sort-key="name"
        @failed="(error) => toast.add({ title: String(error) })"
    >
        <template #row="{ row }">{{ row.role.name }}</template>
        <template #candidate="{ candidate }">{{ candidate.name }}</template>
    </VCAssignments>
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";
@import "@vuecs/button";
@import "@vuecs/elements";
@import "@vuecs/forms";
@import "@vuecs/pagination";
@import "@vuecs/placeholder";
@import "@vuecs/table";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

`@vuecs/assignments` ships no stylesheet of its own; import the structural CSS of the packages it composes. The components are compositions: the list is a [`<VCTableCard>`](/components/table-card), the dialog a [`<VCModal>`](/components/modal) around another one, the switches [`<VCFormSwitch>`](/components/form-switch), the buttons [`<VCButton>`](/components/button).

## The adapter

```ts
type AssignmentQuery = {
    search?: string,
    sort?: { key: string, direction: 'asc' | 'desc' }[],
    offset: number,
    limit: number,
};

type AssignmentAdapter<Row, Candidate, Payload = unknown> = {
    listAssigned(query: AssignmentQuery): Promise<{ data: Row[], total: number }>,
    listCandidates(query: AssignmentQuery): Promise<{ data: Candidate[], total: number }>,
    /** Which of the candidates on a page are assigned already. */
    resolveAssigned(candidates: Candidate[]): Promise<Set<string>>,
    /** `payload`: what a `candidate-control` passed to `assign(payload)`. */
    assign(candidate: Candidate, payload?: Payload): Promise<void>,
    unassign(row: Row): Promise<void>,
    candidateKey(candidate: Candidate): string,
    rowKey(row: Row): string,
};
```

- `Row` is one assigned entry — often the junction record (`UserRole`), not the entity itself.
- `Candidate` is one entity that can be assigned (`Role`).
- `resolveAssigned` returns the `candidateKey`s of the candidates on a page that are assigned already. It runs once per candidate page, so a backend can answer it with one request.
- `search` and `sort` are left out of the query when empty.

Both components are generic over `Row` and `Candidate`: they are inferred from `:adapter`, so the `#row` / `#candidate` slot props and the `assigned` / `unassigned` payloads are typed.

### One adapter per record

The components reload when the adapter **object** changes — never when what it closes over changes. Keep it stable for one record and create a new one for the next: `const adapter = computed(() => createUserRoleAdapter(props.userId))`, as above. A new adapter starts over: the list goes back to its first page, an open dialog reloads and drops its selection.

::: warning
Don't write the adapter as an object literal in the template (`:adapter="{ listAssigned: … }"`). Every render creates a new object, and every new object reloads the list.
:::

## Loading

Each list is a [`defineDataCollection()`](/guide/data-source) source, so loading is **latest-wins**: when the user types faster than the backend answers, a superseded search never overwrites a newer one. The table shows skeleton rows while a search, page or sort loads; the reload after an assign or a remove keeps the current rows until the new ones arrive. A load that fails leaves the shown page, search result and sort in place. In the dialog, the candidates and their assigned state resolve inside one load, so a page is never paired with another page's state.

## Assigning

The dialog keeps its selection across pages and searches; the Assign button shows its size (**Assign selected (3)**), since selected candidates may sit on another page. A selected candidate that a later load finds assigned already (someone else assigned it meanwhile) leaves the selection. **Assign selected** calls `adapter.assign()` for each selected candidate **one by one**. A candidate that succeeds is switched on and disabled and `assigned` fires; one that fails stays selected — the user can retry — and `failed` fires with the error. The dialog stays open; `<VCAssignments>` reloads its list after each assigned candidate.

### A create control per candidate

Some assignments are created together with their settings, never as a bare row. Give the `candidate-control` slot and each candidate renders your control instead of a switch; the dialog then has no selection and no **Assign selected** button. Call `assign(payload)` from the control: it runs `adapter.assign(candidate, payload)` through the dialog, so `assigned` / `failed` and the list reload behave as above, and resolves `true` once assigned — `false` when the adapter failed or the call was skipped, so the control knows whether to close its editor. The payload carries the settings the assignment is created with, in the same request; its type is the adapter's third type parameter (`AssignmentAdapter<Row, Candidate, Payload>`). A switch never passes one, so declare it optional in `adapter.assign`. `disabled` is `true` while another assign runs or `can-assign` is off; `assign()` then resolves `false` without calling the adapter. It does not check `assigned` — disable the control for an assigned candidate yourself.

```vue
<VCAssignments :adapter="adapter">
    <template #row="{ row }">{{ row.permission.name }}</template>
    <template #candidate="{ candidate }">{{ candidate.name }}</template>
    <template #candidate-control="{ candidate, assigned, disabled, assign }">
        <PolicyBindingButton
            :permission="candidate"
            :disabled="assigned || disabled"
            @save="async (binding) => { if (await assign(binding)) closeEditor(); }"
        />
    </template>
</VCAssignments>
```

## Removing

The Remove button calls `adapter.unassign(row)`. On success the row leaves the list, `unassigned` fires and the page reloads, so the next row moves up and the total stays right; removing the last row of a page past the first steps back a page. On failure the row stays and `failed` fires.

### Confirming first

Pass `confirm-unassign` to ask before removing. It gets the row and returns `boolean` or `Promise<boolean>`; `false` keeps the row, a rejection emits `failed`. The Remove button stays disabled while the question is open. `useAlertDialog()` from `@vuecs/overlays` fits as is:

```vue
<script setup lang="ts">
import { useAlertDialog } from '@vuecs/overlays';

const confirm = useAlertDialog();
const confirmUnassign = (row: RoleAssignment) => confirm({
    title: `Remove assignment '${row.role.name}'?`,
    tone: 'error',
});
</script>

<template>
    <VCAssignments :adapter="adapter" :confirm-unassign="confirmUnassign" />
</template>
```

### Row actions

The `row-actions` slot (`{ row }`) renders in the actions cell before the Remove button, for a row's own settings. The actions column also shows for this slot alone, with `can-unassign` off.

```vue
<VCAssignments :adapter="adapter">
    <template #row-actions="{ row }">
        <VCButton size="sm" variant="ghost" @click="edit(row)">Edit</VCButton>
    </template>
</VCAssignments>
```

## Errors

The components never display an error. Both emit `failed` — for a failed load as well as a failed write — and you decide how to show it (a toast, an alert, a log).

## Permissions

Permissions stay with you; pass what the current user may do:

| Prop | `false` hides |
|---|---|
| `canAssign` | The Assign button and the dialog (on `<VCAssignDialog>`: turns it read-only). |
| `canUnassign` | The Remove column. |
| `canSearch` | The search inputs of the list and the dialog. |

## Columns

`columns` adds columns after the row column: `{ key, label, sortKey? }`. Each renders through its `cell-<key>` slot (`{ row }`), falling back to the row's `key` field when that is a string, number or boolean (anything else renders empty — use the slot); a column with a `sortKey` is sortable, and the sort state (`v-model:sort`, `listAssigned`) carries that `sortKey`.

```vue
<VCAssignments
    :adapter="adapter"
    :columns="[{ key: 'createdAt', label: 'Created at', sortKey: 'created_at' }]"
>
    <template #cell-createdAt="{ row }"><VCTimeago :datetime="row.createdAt" /></template>
</VCAssignments>
```

## Sorting

Set `sort-key` to make the row column sortable; clicking its header sends `sort: [{ key: sortKey, direction }]` to `listAssigned`. An extra column sorts by its `sortKey` the same way. `v-model:sort` binds the state — setting it from outside reloads from the first page; unbound, the component keeps its own.

## Search and page in the URL

`v-model:search` and `v-model:offset` bind the list's search term and page the same way, so a host can keep them in the route query — a shareable `?q=adm&offset=10` that survives a reload:

```vue
<VCAssignments
    :adapter="adapter"
    :limit="10"
    v-model:search="query.q"
    v-model:offset="query.offset"
    v-model:sort="query.sort"
/>
```

- The first load uses the bound values: a deep link loads once, filtered and at its offset.
- Setting `search` from outside reloads from the first page and shows the term in the input; typing emits `update:search` (after `searchDebounce`), the no-results reset emits `''`.
- Setting `offset` loads that page. Whenever the offset changes — paging, or a search, sort, `limit` or adapter change that resets it to `0`, or removing the last row of a page — `update:offset` is emitted.
- The component's own value coming back from the parent loads nothing more.
- Changes made in the same tick (back / forward navigation setting `search` and `offset` together) load once, and an offset set alongside a search, sort or adapter change is kept instead of being reset.
- A bound value that goes back to `undefined` (a removed query param) clears it: no search, offset `0`.

`query` here is parsed state (`offset` a number, not the raw `route.query` string). One user action can emit more than one value (a search emits `update:search` and then `update:offset: 0`), so a host that writes them into the route must merge the writes of one tick into one navigation: two `router.replace` calls in a row each spread the not-yet-updated query, and the second undoes the first. The route store of [`@vuecs/filters`](/components/filters) batches its writes this way.

The offset is in the same unit as `limit` and the adapter's `AssignmentQuery`; a host that shows a page number computes it (`offset / limit + 1`). Unbound, the component keeps its own search and offset, as before. `<VCAssignDialog>`'s search always stays internal.

## The dialog on its own

`<VCAssignDialog>` works without the list — for an "Add members" button somewhere else:

```vue
<VCButton @click="open = true">Add members</VCButton>
<VCAssignDialog
    v-model:open="open"
    :adapter="adapter"
    @assigned="members.refresh()"
    @failed="notify"
>
    <template #candidate="{ candidate }">{{ candidate.email }}</template>
</VCAssignDialog>
```

It loads the first candidate page each time it opens and resets its search and selection. The button label gets the selection size appended (`Assign selected (2)`).

## Translations

Every visible string is a [behavioral default](/guide/behavioral-defaults), overridable per instance through the prop of the same name or app-wide:

```ts
app.use(vuecs, {
    defaults: {
        assignments: {
            rowLabel: 'Name',
            assignLabel: 'Zuweisen',
            unassignLabel: 'Entfernen',
            emptyTitle: 'Noch nichts zugewiesen',
        },
        assignDialog: {
            title: 'Zuweisen',
            candidateLabel: 'Name',
            submitLabel: 'Auswahl zuweisen',
            closeLabel: 'Schließen',
            emptyTitle: 'Nichts zuzuweisen',
        },
        // The search placeholder and the no-results copy belong to the
        // composed components.
        tableCard: { searchPlaceholder: 'Suchen…' },
    },
});
```

## API

### `<VCAssignments>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `adapter` | `AssignmentAdapter<Row, Candidate>` | — (required) | Backend seam. |
| `title` | `string` | — | Card heading. |
| `description` | `string` | — | Secondary text under the heading. |
| `limit` | `number` | `10` | Rows per page (also the dialog's page size). |
| `canAssign` | `boolean` | `true` | Show the Assign button and dialog. |
| `canUnassign` | `boolean` | `true` | Show the Remove column. |
| `canSearch` | `boolean` | `true` | Show the search inputs. |
| `searchDebounce` | `number` | `300` | Debounce window (ms) of the search inputs. |
| `sortKey` | `string` | — | Sort key sent for the row column; unset, the column is not sortable. |
| `sort` | `AssignmentSort[]` | — | Sort state. Use `v-model:sort`. |
| `search` | `string` | — | Search term. Use `v-model:search`. |
| `offset` | `number` | — | Offset of the page shown. Use `v-model:offset`. |
| `columns` | `AssignmentsColumn[]` | `[]` | Extra columns `{ key, label, sortKey? }` after the row column. |
| `confirmUnassign` | `(row: Row) => boolean \| Promise<boolean>` | — | Asked before removing; `false` keeps the row. |
| `rowLabel` | `string` | `'Name'` | Row column header (behavioral default). |
| `assignLabel` | `string` | `'Assign'` | Assign button label (behavioral default). |
| `unassignLabel` | `string` | `'Remove'` | Remove button label (behavioral default). |
| `emptyTitle` | `string` | `'Nothing assigned yet'` | Empty-state title (behavioral default). |
| `themeClass` | `Partial<AssignmentsThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

### `<VCAssignments>` events

| Event | Payload | Description |
|---|---|---|
| `assigned` | `Candidate` | A candidate was assigned in the dialog. |
| `unassigned` | `Row` | A row was removed. |
| `failed` | `unknown` | A load, assign or unassign failed. |
| `update:sort` | `AssignmentSort[]` | A sortable column header was clicked. |
| `update:search` | `string` | The user searched or reset the search. |
| `update:offset` | `number` | The page shown changed (paging, or a reset to the first page). |

### `<VCAssignments>` slots

| Slot | Props | Description |
|---|---|---|
| `row` | `{ row }` | Content of one assigned row. Defaults to its `rowKey`. |
| `candidate` | `{ candidate, assigned, selected }` | Label of one candidate in the dialog. Defaults to its `candidateKey`. |
| `candidate-control` | `{ candidate, assigned, disabled, assign }` | A candidate's own create control in the dialog, in place of the switch. `assign(payload?)` forwards `payload` to `adapter.assign` and resolves whether the candidate was assigned. |
| `row-actions` | `{ row }` | Per-row actions before the Remove button. |
| `cell-<key>` | `{ row }` | Cell of an extra column from `columns`. |
| `actions` | — | Extra header actions after the Assign button. |

### `<VCAssignDialog>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `adapter` | `AssignmentAdapter<Row, Candidate>` | — (required) | Backend seam. |
| `open` | `boolean` | `false` | Open state. Use `v-model:open`. |
| `limit` | `number` | `10` | Candidates per page. |
| `canAssign` | `boolean` | `true` | `false` disables the switches and hides the Assign button. |
| `canSearch` | `boolean` | `true` | Show the search input. |
| `searchDebounce` | `number` | `300` | Debounce window (ms) of the search input. |
| `title` | `string` | `'Assign'` | Heading (behavioral default). |
| `candidateLabel` | `string` | `'Name'` | Candidate column header (behavioral default). |
| `submitLabel` | `string` | `'Assign selected'` | Assign button label (behavioral default). |
| `closeLabel` | `string` | `'Close'` | Close button label (behavioral default). |
| `emptyTitle` | `string` | `'Nothing to assign'` | Empty-state title (behavioral default). |
| `inline` | `boolean` | `false` | Render in place instead of through a portal. |
| `themeClass` | `Partial<AssignDialogThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

Events: `update:open` (`boolean`), `assigned` (`Candidate`), `failed` (`unknown`). Slots: `candidate` (`{ candidate, assigned, selected }`), `candidate-control` (`{ candidate, assigned, disabled, assign }`; given, no switches and no submit button).

### Theme keys

`assignments` — `actions`, `rowActions` (wrapper of the row actions and the Remove button). `assignDialog` — `content`, `card`, `control` (the `candidate-control` column). The dialog's header, body and footer use the `modal` theme's `header` / `body` / `footer` classes.

### Behavioral defaults

`assignments` — `rowLabel`, `assignLabel`, `unassignLabel`, `emptyTitle`. `assignDialog` — `title`, `candidateLabel`, `submitLabel`, `closeLabel`, `emptyTitle`.
