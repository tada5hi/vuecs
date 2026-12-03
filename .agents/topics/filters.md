# Filters

`@vuecs/filters` keeps filter values in a store and renders the panel that edits them. A store is a structural `{ values: Ref<Record<string, string>>, set(patch) }`; `@vuecs/table`'s `useTableSort` accepts the same shape, so one store can carry both the filters and the sort without either package depending on the other.

## Single writer per route

`createRouteFilterStore(router)` is the only writer of the query it manages. Writes made in one tick are merged into one `router.replace`, and a write made while a navigation is pending builds on the query still on its way, not on the current route. Two independent `router.replace({ query: { ...route.query, k } })` calls each spread the query they read, so the second drops the first one's key. The pending state is per router (a `WeakMap`), so a filter store and a table-sort store created over one router share it. A pending write is only built on for the same path: a write for a page the visitor has left must not leak its keys into the page they are on. Rejected: a store that replaces the query on every `set`, which loses keys under concurrent writes. While a navigation to another path is in flight (marked in a `beforeEach` registered once per router, cleared by that navigation's `afterEach` or `onError`; the `onError` listener ends vue-router's default console report), writes are dropped: a flushed `router.replace` would cancel the navigation the visitor asked for (#1819). The mark starts in the store's own `beforeEach` turn, so it covers lazy page components (resolved after every `beforeEach`) but not an async `beforeEach` registered before the first store.

A value that is not a non-empty string (an array, `''`) is not read from the query.

## Echo-safe search

`VCFilterSearch` debounces the typed term and tracks the terms it emitted whose echo has not come back. A consumer that navigates per term can echo `alice` after the visitor typed `alice b`; an echo of an emitted term never overwrites the draft, and any other value (reset, back navigation, a link) replaces it. A clear while an earlier term is in flight is compared with the newest term in flight, not the committed value, so it still sends. Do not simplify this to `watch(modelValue) => text = value`: it drops characters while typing. A reset that leaves the committed value unchanged never reaches that watcher, so `VCFilterPanel` provides a reset registration (`src/injection.ts`) that `VCFilterSearch` injects to cancel the timer and drop the draft. Without a panel the draft is left alone.

## The any sentinel

`VCFormSelect` refuses an option valued `''`. `VCFilterSelect` and `VCFilterChoice` therefore carry "any" as `FILTER_ANY_VALUE` (`'__any'`) inside the control and as `''` outside it, so a consumer never sees the sentinel and a store never holds it. A real option must not use that value.

## Multiple values

`multiple` on `VCFilterChoice` and `VCFilterSelect` keeps the model a string, so the one-string-per-key store contract holds: the selected values in option order, joined by `separator` (default `FILTER_VALUE_SEPARATOR`, `,`), `''` for "any". `splitFilterValues` / `joinFilterValues` are the exported read/write pair a consumer's query builder uses. A model with an entry that is not an option value (a query-syntax marker such as `!a`, a value from another writer) shows nothing selected, not a partial selection, and the next pick replaces the whole value; do not merge a pick into such a value. `VCFilterChoice multiple` renders a segmented `VCFormCheckboxGroup` with the "any" sentinel as its first item: picking it emits `''`, picking a value while it is active drops it. `VCFilterSelect multiple` renders `VCFormSelectSearch` with an array model and no "any" option (`withAny` is ignored). Both drop an update that equals the current model.

## vue-router boundary

`vue-router` is an optional peer. Only `src/router/` imports it, reached through the `@vuecs/filters/router` subpath. The main entry never references `vue-router`, so an app without a router never resolves it.

## Drawer placement

`placement="drawer"` renders the `filters` slot inside `VCDrawer` from `@vuecs/overlays`, with a `VCButton` toggle as its trigger; `overlays`, `button` and `forms` are peers of the package for that reason. `none` renders no filters. `right` and `left` place the panel beside the content, and the layout stacks below `64rem`.

`useFilterState`'s `extra` keys are cleared by `reset()` and count towards `active` but are never read into `values`: they belong to another writer (the table sort), and mirroring them would make this state a second writer of the same key.
