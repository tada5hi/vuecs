# Assignments

`@vuecs/assignments` renders the assign/unassign screen of a many-to-many relation (#1825). It stays out of `@vuecs/data`, which holds composables only.

## Adapter boundary

The components reach the backend only through `AssignmentAdapter<Row, Candidate>`. Do not add a prop that takes an HTTP client, a URL or an entity name: a second backend must stay a second adapter. `Row` is the assigned entry (often the junction record), `Candidate` the assignable entity; both are inferred from `:adapter` through the generic facade.

## Loading

Both lists are `defineDataCollection` sources behind one internal composable (`src/components/source.ts`, not exported), so a superseded search never overwrites a newer one. Do not add a second request outside the loader. The offset, search and sort the card shows come from the collection's `meta`, which commits only when a load succeeds; the local `search` ref is the input text only. A reload after a write passes `quiet`, so the card keeps its rows instead of showing the skeleton.

The components reload only when the adapter object changes (or `limit`, or an incoming `sort` that differs from the last requested one). Consumers keep one adapter per record — `computed(() => createAdapter(props.id))` — never an inline template literal. An adapter change also clears the dialog's selection. The dialog calls `listCandidates` and `resolveAssigned` inside one load and stores `{ key, candidate, assigned }` entries, so a page and its assigned state always come from the same load. `search` and `sort` are left out of an `AssignmentQuery` when empty.

## Writes

`assign` runs sequentially over the selection, one candidate at a time, through the adapter the submit started with, and a failure does not stop the run. A failed candidate stays selected for a retry; a selected candidate that a load resolves as assigned leaves the selection. Writes call the adapter directly. A successful `unassign` hides the row and reloads the page (stepping back one page when it held the last row), so later rows move up.

## Errors and permissions

Neither component displays an error: loads and writes report through `failed`. `canAssign`, `canUnassign` and `canSearch` only gate UI; the backend still enforces permissions.
