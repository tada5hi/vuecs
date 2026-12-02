# Assignments

`@vuecs/assignments` renders the assign/unassign screen of a many-to-many relation (#1825). It stays out of `@vuecs/data`, which holds composables only.

## Adapter boundary

The components reach the backend only through `AssignmentAdapter<Row, Candidate>`. Do not add a prop that takes an HTTP client, a URL or an entity name: a second backend must stay a second adapter. `Row` is the assigned entry (often the junction record), `Candidate` the assignable entity; both are inferred from `:adapter` through the generic facade.

## Loading

Both lists are `defineDataCollection` sources behind one internal composable (`src/components/source.ts`, not exported), so a superseded search never overwrites a newer one. Do not add a second request outside the loader. The offset, search and sort the card shows come from the collection's `meta`, which commits only when a load succeeds; the local `search` ref is the input text only. A reload after a write passes `quiet`, so the card keeps its rows instead of showing the skeleton.

The components reload only when the adapter object changes (or `limit`, or an incoming `sort` that differs from the last requested one). Consumers keep one adapter per record — `computed(() => createAdapter(props.id))` — never an inline template literal. An adapter change also clears the dialog's selection. The dialog calls `listCandidates` and `resolveAssigned` inside one load and stores `{ key, candidate, assigned }` entries, so a page and its assigned state always come from the same load. `search` and `sort` are left out of an `AssignmentQuery` when empty.

## Writes

Every assign goes through one path in the dialog (`assignOne` inside `exclusive`): one write at a time, through the adapter the run started with, emitting `assigned` / `failed` and marking the candidate assigned on the page. The submit runs it sequentially over the selection, and a failure does not stop the run; the `candidate-control` slot's `assign(payload)` runs it for one candidate and resolves `true` only when assigned (`false` for a failure or a skip: another write runs, or `canAssign` is off, both surfaced as the `disabled` slot prop). A payload reaches `adapter.assign(candidate, payload)` (typed by the adapter's third type parameter); without one the adapter gets the candidate alone, so settings never travel through side state. Do not add a second write path. With the `candidate-control` slot the dialog renders no switches and no submit button (slot presence, no `selectable` prop). A failed candidate stays selected for a retry; a selected candidate that a load resolves as assigned leaves the selection. Writes call the adapter directly.

`confirmUnassign` is awaited inside the remove path while the row's key is in `removing`, so the button stays disabled during the question; `false` stops, a rejection emits `failed`. A successful `unassign` hides the row and reloads the page (stepping back one page when it held the last row), so later rows move up.

Extra `columns` are keyed in the table as `__column-<key>`, never by their `sortKey` (it may equal the row column's or another's); `onSort` and the card's `sort` translate between table keys and `sortKey`s, so `listAssigned` and `v-model:sort` only see `sortKey`s. Their cells forward to the consumer's `cell-<key>` slot. `remove` captures the adapter before the confirmation: after a swap it neither calls the new adapter nor touches the new list. Likewise a control's `assign` is bound to the adapter it was rendered for and resolves `false` after a swap. When headers share a `sortKey`, the header that started a sort keeps it (`sortOrigins`), so its next click cycles the direction.

## Errors and permissions

Neither component displays an error: loads and writes report through `failed`. `canAssign`, `canUnassign` and `canSearch` only gate UI; the backend still enforces permissions.
