# Pagination

Paginates a list by offset/limit, emitting `load` events when the user navigates pages. Built on top of [Reka UI](https://reka-ui.com/)'s headless pagination primitives — accessible by default, with edge-aware rendering (first/last anchors plus ellipses for large page counts).

```bash
npm install @vuecs/pagination @vuecs/filters @vuecs/forms @vuecs/button @vuecs/overlays
```

`@vuecs/filters` (and its own peers `forms`, `button` and `overlays`) are peer dependencies: `usePaginationState` keeps the page in a filters store.

## Basic usage

<Playground name="pagination">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCPagination } from '@vuecs/pagination';
import { ref } from 'vue';

const meta = ref({ total: 100, offset: 0, limit: 10 });

const load = (next) => {
    meta.value.offset = next.offset;
    // refetch your data with the new offset
};
</script>

<template>
    <VCPagination
        :total="meta.total"
        :offset="meta.offset"
        :limit="meta.limit"
        @load="load"
    />
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";

/* Active-page + ellipsis structural CSS. */
@import "@vuecs/pagination";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

## Icons

Edge-control icons (First / Prev / Next / Last) are Iconify name strings rendered via `<VCIcon>`. The default values are populated by an icon preset — install one and configure it under `icons:` at `app.use(vuecs, …)` time:

```ts
import vuecs from '@vuecs/core';
import lucide from '@vuecs/icons-lucide';

app.use(vuecs, {
    icons: [lucide()],
});
```

This sets `pagination.firstIcon = 'lucide:chevrons-left'`, `prevIcon = 'lucide:chevron-left'`, etc. See [Icons](/getting-started/icons) for the full setup including icon delivery.

Per-instance overrides: pass any of the four icon-name props directly. Pass `''` to suppress an icon.

```vue
<VCPagination
    :total="100" :offset="0" :limit="10"
    prev-icon="lucide:arrow-left"
    next-icon="lucide:arrow-right"
    @load="load"
/>
```

## Labels (i18n)

Edge-button display behaviour depends on whether an icon resolves for the button:

- **Icon resolved** (icon preset installed or `firstIcon` / `prevIcon` / `nextIcon` / `lastIcon` passed) → **icon-only** by default. Pass `with-text` to render the label string alongside the icon.
- **No icon resolved** → falls back to the **label string** so the button isn't visually empty.

The resolved label is also bound as each edge button's `aria-label`, so icon-only buttons announce the localized name to screen readers. When a label resolves to `''`, Reka's English `aria-label` ("First Page" etc.) stays as a fallback.

```vue
<!-- Icon preset installed → icon-only -->
<VCPagination :total="100" :offset="0" :limit="10" @load="load" />

<!-- Icon preset installed → icon + label -->
<VCPagination :total="100" :offset="0" :limit="10" with-text @load="load" />

<!-- No icon preset → label text fallback -->
<VCPagination :total="100" :offset="0" :limit="10" @load="load" />
```

Label defaults: `'First'`, `'Previous'`, `'Next'`, `'Last'`. Override per-instance via `firstLabel` / `prevLabel` / `nextLabel` / `lastLabel`, or globally via the [Behavioral Defaults](/guide/behavioral-defaults) system:

```ts
import { computed } from 'vue';

app.use(vuecs, {
    defaults: {
        pagination: {
            firstLabel: computed(() => t('pagination.first')),
            prevLabel:  computed(() => t('pagination.previous')),
            nextLabel:  computed(() => t('pagination.next')),
            lastLabel:  computed(() => t('pagination.last')),
            // Accessible name of each numbered page button
            pageLabel:  (page: number) => t('pagination.page', { page }),
            // Accessible name of the root when rendered as <nav>
            label:      computed(() => t('pagination.label')),
        },
    },
});
```

Pass `''` to a single label prop (e.g. `:prev-label="''"`) to suppress that one button's text even when `with-text` is enabled.

### Accessible names

Screen readers announce:

- **Edge buttons** — the resolved `firstLabel` / `prevLabel` / `nextLabel` / `lastLabel`, also when the button is icon-only. A label resolved to `''` falls back to Reka's English `aria-label`.
- **Page buttons** — the result of `pageLabel(page)`, `` `Page ${page}` `` by default.
- **The root** — when rendered `as="nav"`, the resolved `label` (`'Pagination'` by default). An `aria-label` attribute on `<VCPagination>` still wins.

These defaults are the only source of pagination text — reka-ui's `pagination*` [translation keys](/components/locale#translating-built-in-labels) are not read.

Set all of them app-wide through `defaults.pagination` (as above), or per instance:

```vue
<VCPagination
    :total="100" :offset="0" :limit="10"
    :page-label="(page) => `Seite ${page}`"
    @load="load"
/>
```

`pageLabel` is a function rather than a string. It is called on every render, so a `t()` call inside it follows locale changes without wrapping it in `computed`.

## Page in the URL

`usePaginationState(store, options)` keeps the page in a string-valued store, such as a route query key. It is the page counterpart of [`useTableSortState`](/components/table#sort-in-the-url): the store is any `KeyValueStore` from `@vuecs/core`, such as a [`@vuecs/filters`](/components/filters#stores-and-state) store (`createRouteFilterStore` or `createMemoryFilterStore`), and one store can carry the filters, the sort and the page. `@vuecs/pagination` does not depend on `@vuecs/filters`; install it for those stores.

| Option | Type | Default | Description |
|---|---|---|---|
| `key` | `string` | `'page'` | The store key the page is kept under. |
| `limit` | `MaybeRefOrGetter<number>` | — | Items per page. A ref or getter is followed; a change returns to page 1. A value that is not positive and finite (`0`, `-5`, `NaN`, `Infinity`) reads as `0`: one page from offset 0, as `<VCPagination>` shows it. |

It returns `{ page, offset, limit, set, store }`:

| Member | Description |
|---|---|
| `page` | Computed 1-based page. A missing or malformed value (`?page=abc`, `?page=0`, `?page=-1`, `?page=1.5`) reads as page 1. |
| `offset` | Computed item offset of `page`: `(page - 1) * limit`. |
| `limit` | Computed items per page; `0` when the given limit is not positive and finite (then `page` reads 1 and `offset` 0). |
| `set(page)` | Write the page. Page 1 (or less) removes the key, so an unpaged view keeps a clean URL. Returns what the store's `set` returns: a route store's promise settles once the page is in the URL, or once the write is known lost (the navigation was aborted or failed, or the visitor is leaving the page). |
| `store` | The given store, wrapped. `values` passes through; a `set(patch)` that changes any other key, and does not set the page itself, also clears the page in the same patch. A patch that changes nothing keeps the page. |

A change of the filters or the order must return to page 1, because an offset past the narrowed set lists nothing. Pass `store` (not the store you started from) to `useFilterState` and `useTableSortState`: their writes then carry the page reset in the same patch, which a route store turns into one navigation, so a consumer that loads on route change loads once.

`page` and `offset` are plain reads of the store, and nothing is written when the store changes from outside, so a page that arrives with back / forward or an edited URL is the page shown.

A change of `limit` also returns to page 1: a watcher clears the page once the limit changes while the store does not (a ref or a prop), so a limit read from the store (back / forward or an edited URL holding both the limit and the page) keeps the page that arrives with it, even when it is the same number. When the limit lives in the store (`?limit=`), write it through `pagination.store`: the page reset then rides in the same patch, one navigation instead of two.

Bind the result to `<VCPagination :state>`: the component reads `offset` / `limit` from it instead of the `offset` / `limit` props, and a page change calls `state.set(page)` before it emits `load`.

```vue
<script setup lang="ts">
import { useFilterState } from '@vuecs/filters';
import { createRouteFilterStore } from '@vuecs/filters/router';
import { VCPagination, usePaginationState } from '@vuecs/pagination';
import { useTableSortState } from '@vuecs/table';
import { useRouter } from 'vue-router';

const pagination = usePaginationState(createRouteFilterStore(useRouter()), { limit: 10 });

// Writes through pagination.store clear the page in the same navigation.
const filters = useFilterState(pagination.store, ['q', 'role'], { extra: ['sort'] });
const sort = useTableSortState(pagination.store, {
    allowed: ['name', 'role'],
    fallback: [{ key: 'name', direction: 'asc' }],
});

// fetch with pagination.offset.value / pagination.limit.value,
// filters.values.value and sort.state.value
</script>

<template>
    <VCPagination :total="total" :state="pagination" />
</template>
```

Leave the page key out of `useFilterState`'s `keys` and `extra`: it is not a filter, so `active` must not count it, and `reset()` does not need it: written through `pagination.store`, the reset clears the page too.

When you wire it up:

- **Always pass `pagination.store`** to `useFilterState` and `useTableSortState`, never the store you started from. The raw store works, so nothing warns, but its writes leave the page alone and a narrowed list can open on an empty page.
- **Create the pagination first.** `useFilterState` and `useTableSortState` take its `store`, so `usePaginationState` has to run before them.
- **Two paginations on one store** (two lists on one page, keys `a` and `b`) need chained wrappers: `const b = usePaginationState(a.store, { key: 'b', limit })`, and the filters write through `b.store`, so a filter write resets both. The chain runs one way: `b`'s page writes go through `a.store` and reset `a`'s page, while `a`'s page writes leave `b`'s page alone.
- **Load from one place.** A page change both writes the store and emits `load`. Fetch either in a `@load` handler or in a watcher on the store (the route), not both, or a page change loads twice. A watcher also covers filter, sort and back / forward changes.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `state` | `PaginationState` | `undefined` | Page state from [`usePaginationState`](#page-in-the-url). When set, `offset` / `limit` are read from it and a page change is written to it. |
| `total` | `number` | `0` | Total number of items |
| `offset` | `number` | `0` | Current offset |
| `limit` | `number` | `0` | Items per page. Values `<= 0` are normalised to `Math.max(total, 1)`, so the component still renders — typically as a single page covering every item. Set `limit > 0` for proper multi-page pagination. |
| `busy` | `boolean` | `false` | Disable controls during loading |
| `hideDisabled` | `boolean` | `true` | When `true`, edge controls (First/Prev at page 1, Next/Last at the last page) are unrendered instead of rendered-disabled. Pass `:hide-disabled="false"` to keep them rendered-disabled. Does not apply to the `busy` state. |
| `withText` | `boolean` | `false` | When `true`, forces the resolved label string (First / Previous / Next / Last) to render as visible text next to each edge button. When `false` (default), edge buttons are icon-only **if an icon resolves** for that button; otherwise the label string is rendered as a fallback so the button isn't empty. |
| `siblingCount` | `number` | `1` | Number of sibling page items shown on either side of the current page; forwarded to Reka `siblingCount`. |
| `showEdges` | `boolean` | `true` | Render First/Last edge buttons; forwarded to Reka `showEdges`. |
| `clampPage` | `boolean` | `false` | When the `offset` points past the last page (e.g. rows were deleted or filtered), emit one `load` for the last valid page; forwarded to Reka `clampPage`. See [Keeping the page in range](#keeping-the-page-in-range). |
| `as` | `string \| Component` | `'ul'` | Root element or component to render as. |
| `itemAs` | `string \| Component` | `'li'` | Per-item element or component to render as. |
| `tag` | `string \| Component` | — | **Deprecated** — use `as`. Non-breaking alias; takes precedence over `as` when set. |
| `itemTag` | `string \| Component` | — | **Deprecated** — use `itemAs`. Non-breaking alias; takes precedence over `itemAs` when set. |
| `firstIcon` | `string` | (preset) | Iconify name for the First-page button. `''` suppresses. |
| `prevIcon` | `string` | (preset) | Iconify name for the Previous-page button. `''` suppresses. |
| `nextIcon` | `string` | (preset) | Iconify name for the Next-page button. `''` suppresses. |
| `lastIcon` | `string` | (preset) | Iconify name for the Last-page button. `''` suppresses. |
| `firstLabel` | `string` | `'First'` | Accessible name (`aria-label`) of the First-page button, and its visible text when `with-text` is enabled or no icon resolves. `''` suppresses the text and falls back to Reka's English `aria-label`. |
| `prevLabel` | `string` | `'Previous'` | Accessible name (`aria-label`) of the Previous-page button, and its visible text when `with-text` is enabled or no icon resolves. `''` suppresses the text and falls back to Reka's English `aria-label`. |
| `nextLabel` | `string` | `'Next'` | Accessible name (`aria-label`) of the Next-page button, and its visible text when `with-text` is enabled or no icon resolves. `''` suppresses the text and falls back to Reka's English `aria-label`. |
| `lastLabel` | `string` | `'Last'` | Accessible name (`aria-label`) of the Last-page button, and its visible text when `with-text` is enabled or no icon resolves. `''` suppresses the text and falls back to Reka's English `aria-label`. |
| `pageLabel` | `(page: number) => string` | `` (page) => `Page ${page}` `` | Accessible name (`aria-label`) of each numbered page button. |
| `label` | `string` | `'Pagination'` | Accessible name (`aria-label`) of the root when it renders `as="nav"`. `''` falls back to Reka's English `pagination`. |
| `themeClass` | `Partial<PaginationThemeClasses>` | `undefined` | Per-instance theme override. |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values. |

## Keeping the page in range

`offset` is owned by the parent, so when `total` shrinks (rows deleted, a filter narrowed the result) it can point past the last page. Opt in with `clamp-page` to have the pagination correct it: it emits a single `load` for the last valid page, which your handler treats like any other navigation.

```vue
<VCPagination
    :total="total"
    :limit="limit"
    :offset="offset"
    :busy="busy"
    clamp-page
    @load="load"
/>
```

- **Keep the previous `total` while loading.** Update `total` from the response, not to a placeholder at request start: an interim smaller total would trigger a correction for a page you didn't ask for.
- **`busy` holds the correction.** A correction that arrives while `busy` is emitted once `busy` ends, and only if the `offset` is still out of range — so a parent that already moved the `offset` while loading gets no extra `load`.
- A `total` of `0` renders a single page and never emits `load`.

## Slots

| Slot | Description |
|------|-------------|
| `first` | Replace the entire First-page button content (overrides `firstIcon` + `firstLabel`). |
| `prev`  | Replace the entire Previous-page button content. |
| `next`  | Replace the entire Next-page button content. |
| `last`  | Replace the entire Last-page button content. |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| `load` | `{ page, offset, limit, total }` (`PaginationMeta`) | Emitted when the user navigates pages, or once when `clampPage` corrects an out-of-range `offset`. **Note:** the emitted `total` is the total **page count** (`Math.ceil(items / limit)`), not the input `total` items. |

## See also

- [Icons](/getting-started/icons) — icon preset setup and delivery
- [Behavioral Defaults](/guide/behavioral-defaults) — global label config (i18n)
- [Theme System](/guide/theme-system)
