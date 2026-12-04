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

// Latest wins: a slow response for an older term must not overwrite
// the matches of the term typed after it.
let request = 0;

async function search(term: string) {
    const current = ++request;
    busy.value = true;
    try {
        const users = await api.users.getMany({ filter: { name: `~${term}` }, limit: 50 });
        if (current === request) {
            matches.value = users.map((user) => ({ value: user.id, label: user.name }));
        }
    } finally {
        if (current === request) {
            busy.value = false;
        }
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

The selected value stays rendered by its label when a new term replaces `options`: the component remembers the labels of the options the user picked and of the values in `v-model` (and forgets them once they leave `v-model`). A value set from outside resolves once an option with that value shows up in `options` (preload the selected option with the first batch of matches to render it immediately).

`update:search` fires for typed input, and with `''` at once when focusing the input clears its text, so the dropdown never lists the previous term's matches under an empty input. It does not fire when the component shows the picked label. A pending emit is dropped when focus clears the input or the component unmounts.

Enter picks only an item highlighted with the arrow keys: while a new term is debounced or loading, the listed matches still belong to the previous term. The busy text is announced through a visually hidden live region, also with a custom `#busy` slot.

## When to use this vs FormSelect

| Use | Component |
|-----|-----------|
| Fewer than ~10 options, single select | [`VCFormSelect`](/components/form-select) |
| Long option list, type-to-filter | `VCFormSelectSearch` (this page) |
| Multi-select with toggle UI | `VCFormSelectSearch` with array `v-model` |

## Search semantics

An option with `disabled: true` renders with `aria-disabled` and can't be picked by mouse or keyboard. If the model already holds it, its chip can still remove it.

Without `remote`, filtering matches the `label` field with a case-insensitive `RegExp`. The optional `description` and `meta` fields are not searched today (consumers who need richer matching can pre-filter their `options` array). With `remote`, no local filtering happens at all, and `update:search` fires (it does not fire without `remote`).

## Clearing a single selection

`clearable` lists an "unset" entry first (while no term is typed); picking it clears the selection and emits `null`. It suits a filter that needs an explicit "any" state. Its label comes from the `clearLabel` prop or the `formSelectSearch.clearLabel` behavioral default (`'None'`). Multi-select ignores it: its chips already remove single values.

```vue
<label for="actor">Actor</label>
<VCFormSelectSearch
    id="actor"
    v-model="actorId"
    :options="actors"
    clearable
    clear-label="Any"
/>
```

## Accessibility

The component follows the WAI-ARIA [editable combobox with list autocomplete](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) pattern:

- `class` and `style` go to the root; every other attribute (`id`, `name`, `aria-label`, `aria-labelledby`, `aria-describedby`, listeners) goes to the `<input>`, so `<label for>` and an accessible name reach the combobox.
- The input carries `role="combobox"`, `aria-autocomplete="list"`, `aria-expanded`, `aria-controls` (the list) and `aria-activedescendant` (the highlighted entry). The list is a `role="listbox"` (`aria-multiselectable` in multi mode) of `role="option"` entries with `aria-selected`. The busy row is hidden from it; a live region announces the busy text.
- Arrow keys move the highlight, Enter picks it. Escape closes an open list (without closing an enclosing dialog), and clears the typed term when the list is already closed; the selection stays.
- An entry is picked on `click` (pointer, touch and assistive input); its `mousedown` only keeps the focus on the input, and a click into the input reopens the list.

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
| `searchDebounce` | `number` | `250` | Remote mode: debounce of `update:search`, in ms. `0` emits on every keystroke |
| `busy` | `boolean` | `false` | Show the busy row in the dropdown and set `aria-busy` on the root |
| `busyContent` | `string` | (defaults system) | Text of the busy row |
| `clearable` | `boolean` | `false` | Single select: list an "unset" entry first that emits `null` |
| `clearLabel` | `string` | (defaults system) | Label of the `clearable` entry |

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
| `update:search` | `string` | Remote mode only: the typed term, debounced by `searchDebounce`; `''` at once when focus clears the input |

## Behavioral defaults

| Key | Default | Description |
|-----|---------|-------------|
| `busyContent` | `'Loading...'` | Text of the busy row when neither the `busy-content` prop nor the `#busy` slot is provided |
| `clearLabel` | `'None'` | Label of the `clearable` entry when the `clear-label` prop is unset |

## See also

- [FormSelect](/components/form-select) — simpler dropdown for short lists; same `FormOption` shape
- [Theme System](/guide/theme-system)
