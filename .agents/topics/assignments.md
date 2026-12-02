# Assignments

`@vuecs/assignments` renders the assign/unassign screen of a many-to-many relation (#1825). It stays out of `@vuecs/data`, which holds composables only.

## Adapter boundary

The components reach the backend only through `AssignmentAdapter<Row, Candidate>`. Do not add a prop that takes an HTTP client, a URL or an entity name: a second backend must stay a second adapter. `Row` is the assigned entry (often the junction record), `Candidate` the assignable entity; both are inferred from `:adapter` through the generic facade.

## Loading

Both lists are `defineDataCollection` sources, so a superseded search never overwrites a newer one. Do not add a second request outside the loader. The dialog calls `listCandidates` and `resolveAssigned` inside one load and stores `{ key, candidate, assigned }` entries, so a page and its assigned state always come from the same load. `search` and `sort` are left out of an `AssignmentQuery` when empty.

## Writes

`assign` runs sequentially over the selection, one candidate at a time, and a failure does not stop the run. A failed candidate stays selected for a retry. Writes run through the collection's `mutate()`, so `busy` covers them. A successful `unassign` removes the row locally; when that empties a page after the first, the list loads the previous page.

## Errors and permissions

Neither component displays an error: loads and writes report through `failed`. `canAssign`, `canUnassign` and `canSearch` only gate UI; the backend still enforces permissions.
