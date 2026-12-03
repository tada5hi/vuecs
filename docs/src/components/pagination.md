# Pagination

Paginates a list by offset/limit, emitting `load` events when the user navigates pages. Built on top of [Reka UI](https://reka-ui.com/)'s headless pagination primitives — accessible by default, with edge-aware rendering (first/last anchors plus ellipses for large page counts).

```bash
npm install @vuecs/pagination
```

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

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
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
