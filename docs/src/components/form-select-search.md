# FormSelectSearch

Searchable select for long option lists — type to filter by `label`, pick one (or many) without scrolling through hundreds of items. Uses the same `FormOption` shape as [`<VCFormSelect>`](/components/form-select). For options behind a paginated API, switch to [remote search](#remote-search): the component emits the typed term and renders the matches you load.

```bash
npm install @vuecs/forms
```

## Basic usage

<Demo name="form-select-search">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import type { FormOption } from '@vuecs/forms';
import { VCFormSelectSearch } from '@vuecs/forms';
import { ref } from 'vue';

const value = ref<number | undefined>(undefined);

const options: FormOption<number>[] = [];
for (let i = 1; i <= 100; i++) {
    options.push({
        value: i,
        label: `Option ${i}`,
        description: i % 5 === 0 ? 'Multiple of 5' : undefined,
    });
}
</script>

<template>
    <VCFormSelectSearch v-model="value" :options="options" />
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";

/*
 * Dropdown panel + item-row structural CSS. Without this import the
 * input renders correctly but the dropdown popover has no styling.
 */
@import "@vuecs/forms";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Demo>

## Multiple selection

Bind an array to `modelValue` to switch into multi-select mode — there is no separate `multiple` prop, the shape of the bound value is what the component reads. In multi-select mode the component emits an array of `value` (the bound type `T`), not whole option objects.

<Demo name="form-select-search-multiple">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import type { FormOption } from '@vuecs/forms';
import { VCFormSelectSearch } from '@vuecs/forms';
import { ref } from 'vue';

const values = ref<number[]>([]);

const options: FormOption<number>[] = [];
for (let i = 1; i <= 50; i++) {
    options.push({ value: i, label: `Option ${i}` });
}
</script>

<template>
    <VCFormSelectSearch v-model="values" :options="options" />
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";

@import "@vuecs/forms";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Demo>

## Remote search

When the options live behind a paginated API (thousands of users, a server-side `limit`), set `remote`. The component then emits the typed term through `update:search` (debounced by `searchDebounce`, 250ms by default), renders `options` exactly as given without filtering them, and shows a busy row while `busy` is `true`.

<Demo name="form-select-search-remote">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import type { FormOption } from '@vuecs/forms';
import { VCFormSelectSearch } from '@vuecs/forms';
import { ref } from 'vue';

const performer = ref<string | null>(null);
const matches = ref<FormOption<string>[]>([]);
const busy = ref(false);

async function search(term: string) {
    busy.value = true;
    try {
        const users = await api.users.getMany({ filter: { name: `~${term}` }, limit: 50 });
        matches.value = users.map((user) => ({ value: user.id, label: user.name }));
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <VCFormSelectSearch
        v-model="performer"
        :options="matches"
        :busy="busy"
        remote
        @update:search="search"
    />
</template>
```

:::

  </template>
</Demo>

The selected value stays rendered by its label when a new term replaces `options`: the component remembers the label of every option it has been given or that the user picked. A value set from outside resolves once an option with that value shows up in `options` (preload the selected option with the first batch of matches to render it immediately).

`update:search` fires only for typed input, not when the component itself rewrites the input (showing the picked label, clearing it on focus). A pending emit is dropped when the component unmounts.

## When to use this vs FormSelect

| Use | Component |
|-----|-----------|
| Fewer than ~10 options, single select | [`VCFormSelect`](/components/form-select) |
| Long option list, type-to-filter | `VCFormSelectSearch` (this page) |
| Multi-select with toggle UI | `VCFormSelectSearch` with array `v-model` |

## Search semantics

Without `remote`, filtering matches the `label` field with a case-insensitive `RegExp`. The optional `description` and `meta` fields are not searched today (consumers who need richer matching can pre-filter their `options` array). `update:search` fires in this mode too, so a consumer can track the term (e.g. for analytics or to highlight matches) without taking over the filtering. With `remote`, no local filtering happens at all.

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `T \| T[] \| null \| undefined` | `undefined` | Bound value (single) or array (multi-select) |
| `options` | `FormOption<T>[]` | `[]` | Option list |
| `placeholder` | `string` | `'...'` | Input placeholder |
| `maxItems` | `number` | `10` | Max items rendered before infinite-scroll kicks in |
| `scrollDistance` | `number` | `10` | Scroll distance threshold for the next page |
| `disabled` | `boolean` | `false` | Disable the input |
| `closeOnSelect` | `boolean \| undefined` | `undefined` (mode-default) | Close the dropdown after a pick. Default: single closes, multi stays open. Set explicitly to override. |
| `remote` | `boolean` | `false` | Skip local filtering; render `options` as given. The caller loads the matches for the term emitted via `update:search` |
| `searchDebounce` | `number` | `250` | Debounce of `update:search`, in ms. `0` emits on every keystroke |
| `busy` | `boolean` | `false` | Show the busy row in the dropdown and set `aria-busy` on the root |
| `busyContent` | `string` | (defaults system) | Text of the busy row |

## Slots

| Slot | Slot props | Description |
|------|------------|-------------|
| `selected` | `{ items, toggle }` | Custom selected-chips markup (rendered in multi-select mode only). `items` is the currently selected `FormOption[]`; invoke `toggle(option)` to deselect an option. Replaces the default removable chip buttons |
| `busy` | `{ class }` | Custom busy-row markup while `busy` is `true`. `class` is the resolved `busy` theme class |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| `update:modelValue` | single: `T \| null` &middot; multi: `T[]` | v-model update — emits values, not option objects |
| `change` | same as above | Emitted whenever the selection changes |
| `update:search` | `string` | The typed term, debounced by `searchDebounce`. Fires with and without `remote` |

## Behavioral defaults

| Key | Default | Description |
|-----|---------|-------------|
| `busyContent` | `'Loading...'` | Text of the busy row when neither the `busy-content` prop nor the `#busy` slot is provided |

## See also

- [FormSelect](/components/form-select) — simpler dropdown for short lists; same `FormOption` shape
- [Theme System](/guide/theme-system)
