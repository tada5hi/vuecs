# Filters

A filter panel for a collection page: a layout that places the panel beside the content or in a drawer, a panel with a reset button, and search, select and segmented-choice controls. The values live in a store, held in memory or in the route query, and `useFilterState` reads and writes them.

```bash
npm install @vuecs/filters @vuecs/forms @vuecs/button @vuecs/overlays
```

`vue-router` is an optional peer; it is only needed for `@vuecs/filters/router`.

<Playground name="filters" component="VCFilterLayout">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { storeParam } from '@vuecs/core';
import {
    VCFilterChoice,
    VCFilterField,
    VCFilterLayout,
    VCFilterPanel,
    VCFilterSearch,
    VCFilterSelect,
    createMemoryFilterStore,
    useFilterState,
} from '@vuecs/filters';
import { computed } from 'vue';

const filters = useFilterState(createMemoryFilterStore(), {
    q: storeParam.string(),
    in: storeParam.enum(['name', 'email']),
    active: storeParam.boolean(),
    role: storeParam.enum(['admin', 'viewer']),
});
const users = [
    { id: 1, name: 'Alice Johnson', email: 'alice@example.com', role: 'admin', active: true },
    { id: 2, name: 'Bob Smith', email: 'bob@example.com', role: 'viewer', active: false },
];
const visibleUsers = computed(() => {
    // q: string, in: 'name' | 'email' | undefined, active: boolean | undefined, role: 'admin' | 'viewer' | undefined
    const { q, in: field, active, role } = filters.values.value;
    const term = q.toLowerCase();

    return users.filter((user) => {
        const haystack = field ? user[field] : `${user.name} ${user.email}`;

        return haystack.toLowerCase().includes(term) &&
            (active === undefined || user.active === active) &&
            (!role || user.role === role);
    });
});
</script>

<template>
    <VCFilterLayout placement="right">
        <ul>
            <li v-for="user in visibleUsers" :key="user.id">{{ user.name }}</li>
        </ul>

        <template #filters>
            <VCFilterPanel :active="filters.active.value" @reset="filters.reset()">
                <VCFilterField label="Search">
                    <VCFilterSearch
                        v-bind="filters.bind('q')"
                        :field="filters.bind('in').modelValue"
                        :fields="[{ value: 'name', label: 'Name' }, { value: 'email', label: 'Email' }]"
                        @update:field="filters.bind('in')['onUpdate:modelValue']"
                    />
                </VCFilterField>
                <VCFilterField label="Status">
                    <VCFilterChoice
                        v-bind="filters.bind('active')"
                        :options="[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }]"
                        label="Status"
                    />
                </VCFilterField>
                <VCFilterField label="Role">
                    <VCFilterSelect
                        v-bind="filters.bind('role')"
                        :options="[{ value: 'admin', label: 'Admin' }, { value: 'viewer', label: 'Viewer' }]"
                        label="Role"
                    />
                </VCFilterField>
            </VCFilterPanel>
        </template>
    </VCFilterLayout>
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";
@import "@vuecs/filters";
@import "@vuecs/forms";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

The components render nothing you must style structurally beyond the imported CSS: below `64rem` the layout stacks the panel above the content, and the panel is `18rem` wide beside it.

## Stores and state

A store is `KeyValueStore` from `@vuecs/core` (`FilterStore` is an alias): `values` is a readonly ref of the non-empty values by key, and `set(patch)` applies a patch, where a key written as `''`, `null` or `undefined` is removed. A store holds strings only, like a URL query: an array query value (`?status=a&status=b`) is not read. Typed values are parsed by the state on top of it. The same store type backs [`useTableSortState`](/components/table#sort-in-the-url) and [`usePaginationState`](/components/pagination#page-in-the-url), so one store carries the filters, the sort and the page.

| Store | Import | Held in |
|---|---|---|
| `createMemoryFilterStore(initial?)` | `@vuecs/filters` | memory |
| `createRouteFilterStore(router)` | `@vuecs/filters/router` | the route query |

`useFilterState(store, schema, { extra? })` takes a param per key from `storeParam` in `@vuecs/core`:

```ts
import { storeParam } from '@vuecs/core';
import { useFilterState } from '@vuecs/filters';

const filters = useFilterState(store, {
    q: storeParam.string(), // string, '' when unset
    archived: storeParam.boolean(), // boolean | undefined ('true' / 'false')
    minAge: storeParam.number(), // number | undefined
    role: storeParam.enum(['admin', 'editor']), // 'admin' | 'editor' | undefined
    status: storeParam.array(), // string[], joined by ','
    size: storeParam.number({ default: 20 }), // number; 20 is stored as no key
});

filters.values.value.archived; // boolean | undefined
await filters.set('archived', true);
await filters.set({ role: 'admin', status: ['a', 'b'] }); // one store write
```

| Param | Value | Unset or invalid reads as |
|---|---|---|
| `storeParam.string()` | `string` | `''` |
| `storeParam.number({ default? })` | `number` (finite) | `undefined`, or `default` |
| `storeParam.boolean()` | `boolean` (`'true'` / `'false'`) | `undefined` |
| `storeParam.enum(values)` | one of `values` | `undefined` |
| `storeParam.array({ separator? })` | `string[]` (default separator `','`) | `[]` |

A param's empty value (`''`, `undefined`, `[]`, or the `default`) is written as no key, so the URL stays clean. Malformed input (`?minAge=abc`) reads as unset rather than throwing. For another type, pass any `{ parse(raw: string): T, serialize(value: T): string }`.

A list of keys is the shorthand for string params: `useFilterState(store, ['q', 'role'])` types every value as `string`.

It returns:

| Member | Description |
|---|---|
| `values` | A computed, readonly record with every declared key, parsed by its param. |
| `set(key, value)` / `set(patch)` | Write one key or several in one store write. Keys outside the state are ignored. |
| `unset(...keys)` | Remove keys in one store write. |
| `reset()` | Clear the declared keys and the `extra` keys, and nothing else. |
| `active` | Whether any declared or `extra` key is set. |
| `bind(key)` | `{ modelValue, 'onUpdate:modelValue' }` over the raw store string, for `v-bind` on a control. |

`set`, `unset` and `reset` return a promise that settles once the store applied the write: right away for a memory store, after the navigation (or once the write is known lost) for a route store (see below). It never rejects. Await it before reading `values` or loading from the query.

`bind` hands a control the raw string the store holds, which is what the controls take: `<VCFilterSelect v-bind="filters.bind('status')" multiple />` binds a `storeParam.array()` key, since the control joins its selection with the same `,` separator. Call it in the template, not once in setup: it reads the store when called.

`extra` names keys another composable writes (a table's `sort`, for example): reset clears them and they count towards `active`, but they never appear in `values`.

Keep the page out of the schema and `extra`: it is not a filter, so it must not count towards `active`. [`usePaginationState`](/components/pagination#page-in-the-url) returns a wrapped `store`; pass that to `useFilterState`, and every filter write (including `reset()`) clears the page in the same patch, so `reset()` never needs to know the page key and a route store navigates once.

```ts
import { createRouteFilterStore } from '@vuecs/filters/router';
import { useFilterState } from '@vuecs/filters';
import { useRouter } from 'vue-router';

const store = createRouteFilterStore(useRouter());
const filters = useFilterState(store, ['q', 'role'], { extra: ['sort'] });
```

### Route query

Writes to a route store made in one tick become one `router.replace`, and a write made while a navigation is pending builds on it. Stores created for the same router share that batch, so a filter store and [`useTableSortState`](/components/table#sort-in-the-url) over the same router never drop each other's keys. `set` returns a promise that settles once `values` holds the write, or once the write is known lost (the navigation was aborted, redirected or failed, or the visitor is leaving the page). A write whose navigation is superseded by a later write settles with the later navigation, which carries its keys. While a navigation to another path is in flight, the store drops writes: a debounced search that fires after the visitor clicked a link would otherwise replace the outgoing route and cancel that navigation. It accepts writes again once the navigation completes, is aborted, is cancelled or fails with an error. To see the last case, the store registers a `router.onError` listener; vue-router only prints unexpected navigation errors to the console while no such listener exists, so register your own `router.onError` to report them. Do not write the same query with `router.replace` yourself while a route store is in use.

## Layout

`<VCFilterLayout>` renders the default slot as the content and the `filters` slot as the filters.

| `placement` | Result |
|---|---|
| `right` (default) | Panel beside the content, on the right. |
| `left` | Panel beside the content, on the left. |
| `drawer` | Filters in a [`VCDrawer`](/components/drawer) behind a toggle button, at every width; no panel beside the content. |
| `none` | No filters rendered. |

With `drawer`, `v-model:open` controls the drawer (unbound, it manages itself), `drawerSide` picks the edge (`right` or `left`) and `toggleLabel` names the toggle button. The `toggle` slot replaces the button label and receives `{ open }`. The drawer's position and sizing come from the theme.

### Layout props and slots

| Prop | Type | Default | Description |
|---|---|---|---|
| `placement` | `'right' \| 'left' \| 'drawer' \| 'none'` | `'right'` | Where the filters sit. |
| `open` | `boolean` | — | Drawer open state (`drawer` only). Use `v-model:open`. |
| `drawerSide` | `'right' \| 'left'` | `'right'` | Edge the drawer docks to. |
| `toggleLabel` | `string` | `'Filters'` | Toggle button label and drawer title. |

| Slot | Props | Description |
|---|---|---|
| `default` | — | The content beside the filters. |
| `filters` | — | The panel for `right` / `left`, the drawer body for `drawer`. |
| `toggle` | `{ open }` | Replaces the toggle button label. |

## Panel and field

`<VCFilterPanel>` is an `<aside>` with a header (title and reset button) and a body in which every direct child becomes one ruled section. Wrap each control in `<VCFilterField label>` to group and name it.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | `'Filters'` | Heading and accessible name. |
| `resetLabel` | `string` | `'Reset'` | Reset button label. |
| `active` | `boolean` | `false` | The reset button is disabled while `false`. |
| `titleAs` | `string` | `'h2'` | Element the title renders as. |

The panel emits `reset`. `<VCFilterField>` takes a required `label` and renders its default slot. The slot receives `labelId`, the id of the label, so a control without a label of its own can name itself with `aria-labelledby`.

## Controls

All three bind `modelValue` and emit `update:modelValue`; the empty string means "no filter".

### `<VCFilterSelect>`

A select with an "any" option. The select refuses an option valued `''`, so "any" travels inside the control as the sentinel `FILTER_ANY_VALUE` (`'__any'`) and leaves it as `''`.

| Prop | Type | Default | Description |
|---|---|---|---|
| `modelValue` | `string` | `''` | Selected value. |
| `options` | `FormOption[]` | required | The selectable options. |
| `label` | `string` | required | Accessible name. |
| `anyLabel` | `string` | `'Any'` | Label of the "any" option. |
| `withAny` | `boolean` | `true` | Offer the "any" option. Ignored with `multiple`. |
| `multiple` | `boolean` | `false` | Select several values (see [Multiple values](#multiple-values)). |
| `separator` | `string` | `','` | With `multiple`: separator between the values in the model. A single character; an option value must not contain it. |

With `multiple`, the control is a searchable multi-select (`<VCFormSelectSearch>` with an array model). An empty selection is "any", so there is no "any" option; `anyLabel` is the placeholder while the model is `''`.

### `<VCFilterChoice>`

A segmented control with an "any" segment first. Props: `modelValue`, `options`, `label`, `anyLabel`, `multiple` and `separator` as on the select, plus `themeVariant`, which is forwarded to the radio or checkbox group (`{ size: 'sm' }` sizes the segments).

With `multiple`, the segments are toggle buttons (a segmented `<VCFormCheckboxGroup>`) with the same look. Picking "any" clears the selection; picking a value while "any" is active deselects "any"; deselecting the last value selects "any" again.

### Multiple values

`multiple` keeps the model a string, so a store (memory or route query) holds it like any other filter: the selected values in option order, joined by `separator`, and `''` for "any".

```vue
<script setup lang="ts">
const filters = useFilterState(store, { scope: storeParam.array() });
// filters.values.value.scope: string[]
</script>

<template>
    <VCFilterChoice
        v-bind="filters.bind('scope')"
        :options="scopeOptions"
        label="Scope"
        multiple
    />
    <!-- stored as 'identity,entity' -->
</template>
```

With `storeParam.array()` the state reads the value as a list. Without typed state, read it back with the helpers the controls use, so a query builder sees the same values the control writes:

```ts
import { joinFilterValues, splitFilterValues } from '@vuecs/filters';

splitFilterValues('identity,entity'); // ['identity', 'entity']
splitFilterValues(''); // []
joinFilterValues(['identity', 'entity'], ';'); // 'identity;entity'
```

`splitFilterValues(value, separator = ',')` drops empty entries and does not trim; `joinFilterValues(values, separator = ',')` drops empty values. An option value must not contain the separator.

A model value the control cannot show as a list of its options — an entry that is not an option value, such as one carrying a query-syntax marker (`!identity`) or a value written by another writer — shows nothing selected (not even "any") rather than a partial selection. The next pick replaces the whole value.

### `<VCFilterSearch>`

A search input with an optional "search in" field select. Use it for a term the store carries (it debounces and survives a route round trip); `VCTableCard`'s built-in search filters only the table it belongs to.

| Prop | Type | Default | Description |
|---|---|---|---|
| `modelValue` | `string` | `''` | The committed term. |
| `field` | `string` | `''` | The field the term matches; `''` is the default search. Use `v-model:field`. |
| `fields` | `FormOption[]` | `[]` | Fields offered by the select; none hides it. |
| `defaultFieldLabel` | `string` | `'All fields'` | Label of the default option. |
| `placeholder` | `string` | `'Search'` | Placeholder and accessible name. |
| `searchInLabel` | `string` | `'Search in'` | Accessible name of the field select. |
| `debounce` | `number` | `300` | Milliseconds a typed term settles before it is emitted. |

The input keeps the visitor's draft: when the consumer navigates on every term, the echo of a term the input already emitted never overwrites what was typed since. Any other value (a reset, a back navigation) replaces the draft.

## Theme keys

`filterLayout` (`root`, `content`, `panel`, `toggle`), `filterPanel` (`root`, `header`, `title`, `reset`, `body`), `filterField` (`root`, `label`), `filterSearch` (`root`) and `drawer`.

## Behavioral defaults

| Key | Defaults |
|---|---|
| `filterLayout` | `toggleLabel: 'Filters'` |
| `filterPanel` | `title: 'Filters'`, `resetLabel: 'Reset'` |
| `filterSelect` | `anyLabel: 'Any'` |
| `filterChoice` | `anyLabel: 'Any'` |
| `filterSearch` | `placeholder: 'Search'`, `searchInLabel: 'Search in'`, `allFieldsLabel: 'All fields'` |
| `drawer` | `closeLabel: 'Close'` |
