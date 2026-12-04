# FormCheckbox

Boolean checkbox built on Reka UI's `Checkbox` primitive. `<VCFormCheckbox>` handles the single-value case (`v-model: boolean | 'indeterminate'`); wrap multiple checkboxes in `<VCFormCheckboxGroup>` for an array v-model.

For toggle-switch UI, use the dedicated [`<VCFormSwitch>`](/components/form-switch) component instead — Reka splits Checkbox and Switch into separate primitives for a reason (different ARIA semantics).

```bash
npm install @vuecs/forms
```

## Basic usage

<Playground name="form-checkbox">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCFormCheckbox, VCFormCheckboxGroup } from '@vuecs/forms';
import { ref } from 'vue';

const accepted = ref(false);
const indeterminateState = ref<boolean | 'indeterminate'>('indeterminate');
const selected = ref<string[]>(['a']);
</script>

<template>
    <VCFormCheckbox v-model="accepted" label-content="I accept the terms" />

    <VCFormCheckbox
        v-model="indeterminateState"
        label-content="Indeterminate (tri-state)"
    />

    <VCFormCheckboxGroup v-model="selected">
        <VCFormCheckbox value="a" label-content="Apples" />
        <VCFormCheckbox value="b" label-content="Bananas" />
        <VCFormCheckbox value="c" label-content="Cherries" />
    </VCFormCheckboxGroup>
</template>
```

```css [CSS]
/* Tailwind v4 + design tokens */
@import "tailwindcss";
@import "@vuecs/design";

/*
 * Structural CSS for the checkbox box + group container ships in
 * @vuecs/forms. The checkmark itself is rendered by the component, but
 * without this import the size helpers + group layout are missing.
 */
@import "@vuecs/forms";

/* Class-based dark mode (optional — pairs with the tokens) */
@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

## Custom label markup

Use the named `#label` slot to render the label as markup. The slot receives `class` (the resolved label class) and `id` (matching the checkbox's `for`):

```vue
<VCFormCheckbox v-model="accepted">
    <template #label="{ class: labelClass, id }">
        <label :class="labelClass" :for="id">
            I accept the <a href="/terms">terms</a>
        </label>
    </template>
</VCFormCheckbox>
```

## Default glyph (checkmark / indeterminate dash)

A checked box renders a check mark, and `'indeterminate'` renders a dash, **out of the box** — `<VCFormCheckbox>` paints both as an inline `<svg>` stroked in `currentColor`, so no icon package, theme, stylesheet import or slot wiring is needed. Themes colour the glyph through the `indicator` slot class they already ship (`text-current` on top of the root's `text-on-primary` in `@vuecs/theme-tailwind`, `text-white` in `@vuecs/theme-bootstrap`).

Importing `@vuecs/forms`' structural CSS is still recommended — it carries the checkbox box sizing, the `sm`/`lg` size helpers (which scale the glyph to match), the switch track/thumb structure and the slider rails:

```css
@import "@vuecs/forms"; /* → dist/style.css */
```

See [Installation](/getting-started/installation).

## Custom indicator (checkmark)

Replace the built-in glyph via the `#indicator` slot. It receives the resolved `indicator` theme class plus the current `state` (`true` or `'indeterminate'`), so a custom indicator can distinguish the two:

```vue
<VCFormCheckbox v-model="accepted">
    <template #indicator="{ class: indicatorClass, state }">
        <span :class="indicatorClass">{{ state === 'indeterminate' ? '–' : '✔' }}</span>
    </template>
</VCFormCheckbox>
```

An empty slot (a `v-if` that renders nothing) falls back to the built-in glyph rather than blanking the box.

## Group v-model

`<VCFormCheckboxGroup>` wraps Reka's `CheckboxGroupRoot`. Each child `<VCFormCheckbox value="...">` automatically syncs with the group's array `v-model`; you don't need to thread `update:modelValue` manually.

```vue
<VCFormCheckboxGroup v-model="selected" orientation="horizontal">
    <VCFormCheckbox value="a" label-content="A" />
    <VCFormCheckbox value="b" label-content="B" />
</VCFormCheckboxGroup>
```

The group also enables roving focus (arrow keys to move between children) by default.

## Select all (parent checkbox)

Pass the group every value a "select all" box should control as `allValues`, and mark one child `parent`. The parent shows the combined state — checked when every value is selected, the indeterminate dash when only some are — and checks or unchecks them all. Disabled children keep their value; the parent submits no value of its own.

```vue
<VCFormCheckboxGroup v-model="selected" :all-values="['read', 'write', 'delete']">
    <VCFormCheckbox parent label-content="All permissions" />
    <VCFormCheckbox value="read" label-content="Read" />
    <VCFormCheckbox value="write" label-content="Write" />
    <VCFormCheckbox value="delete" label-content="Delete" />
</VCFormCheckboxGroup>
```

## Options

Pass `options` instead of children to render one `<VCFormCheckbox>` per option (`value`, `label`, `disabled`):

```vue
<VCFormCheckboxGroup
    v-model="selected"
    :options="[
        { value: 'read', label: 'Read' },
        { value: 'write', label: 'Write' },
        { value: 'delete', label: 'Delete', disabled: true },
    ]"
/>
```

## Segmented

Set `segmented` on the group to render it as a bar of toggle buttons — the multi-select counterpart of the [segmented radio group](/components/form-radio#segmented), with the same look. Each item keeps the `checkbox` role, so every segment toggles independently and the model stays an array.

```vue
<VCFormCheckboxGroup
    v-model="scopes"
    segmented
    aria-label="Scopes"
    :theme-variant="{ size: 'sm' }"
    :options="[
        { value: 'identity', label: 'Identity' },
        { value: 'entity', label: 'Entity' },
        { value: 'system', label: 'System' },
    ]"
/>
```

- Each `<VCFormCheckbox>` (from `:options` or the default slot) renders its label **inside** the Reka checkbox button — no indicator, no sibling `<label>`. A `#label` slot becomes the segment content.
- A checked button gets the `segment` + `segmentActive` theme classes, and a partly checked `parent` button (some of the group's values selected) gets `segment` + `segmentIndeterminate`; the root uses the `formCheckboxGroup` **`segmented`** theme class *instead of* `root` and carries a `data-segmented` attribute.
- `segmented` forces `orientation="horizontal"`. Give the bar an accessible name with `aria-label` (or `aria-labelledby`).
- In a segmented group, `themeVariant.size` on the group flows down to every item's `formCheckbox` size variant; an item's own `themeVariant.size` wins.

| Theme | `formCheckboxGroup.segmented` | `formCheckbox.segment` | `formCheckbox.segmentActive` | `formCheckbox.segmentIndeterminate` |
|-------|--------------------------|-----------|-----------------|---|
| Tailwind | muted pill bar | text button | raised `bg-bg` pill | dashed outline |
| Bootstrap | `.btn-group` | `.btn.btn-outline-primary` | `.active` | `.bg-primary-subtle` |
| Bulma | `.buttons.has-addons` | `.button` | `.is-primary.is-selected` | `.is-primary.is-light` |

## Behavioral defaults

| Key | Default | Description |
|-----|---------|-------------|
| `labelContent` | `'Input'` | Label text when neither `label-content` prop nor `#label` slot is provided |

## Props (`<VCFormCheckbox>`)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `boolean \| 'indeterminate' \| null` | `undefined` | Checked state. Pass `'indeterminate'` for tri-state. |
| `value` | `AcceptableValue` | `'on'` | Value pushed onto the parent `<VCFormCheckboxGroup>`'s array v-model |
| `parent` | `boolean` | `false` | Inside a `<VCFormCheckboxGroup>`: act as the "select all" box for the group's `allValues` — checked when all are selected, indeterminate when some are. Submits no value of its own. |
| `disabled` | `boolean` | `false` | Disables interaction; reflected as `data-disabled` |
| `required` | `boolean` | `false` | Native form-required attribute |
| `name` | `string` | `undefined` | Form-submission name |
| `id` | `string` | (auto) | Override the auto-generated id |
| `label` | `boolean` | `true` | Render the label wrapper. Set `false` for the bare checkbox (ignored inside a segmented group) |
| `labelContent` | `string` | (defaults system) | Inline label text — bypasses the `#label` slot |
| `themeClass` | `Partial<FormCheckboxThemeClasses>` | `undefined` | Per-instance theme overrides |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values |

## Props (`<VCFormCheckboxGroup>`)

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `unknown[]` | `undefined` | Selected values |
| `options` | `FormOption[]` | `undefined` | Render one checkbox per option instead of the default slot |
| `segmented` | `boolean` | `false` | Render as a segmented bar of toggle buttons (forces horizontal orientation) |
| `allValues` | `unknown[]` | `undefined` | Every value a `parent` checkbox in the group controls |
| `orientation` | `'vertical' \| 'horizontal'` | `'vertical'` | Layout + arrow-key direction |
| `loop` | `boolean` | `true` | Wrap arrow-key focus from last to first child |
| `rovingFocus` | `boolean` | `true` | Enable arrow-key roving focus across children |
| `disabled` | `boolean` | `false` | Disable every child |
| `required` | `boolean` | `false` | Form-required attribute |
| `name` | `string` | `undefined` | Form-submission name |
| `themeClass` | `Partial<FormCheckboxGroupThemeClasses>` | `undefined` | Per-instance theme overrides (`root`, `segmented`) |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values (`size` reaches segmented items) |

## Slots (`<VCFormCheckbox>`)

| Slot | Slot props | Description |
|------|------------|-------------|
| `label` | `{ class, id }` | Custom label markup. `class` is the resolved `label` theme class; `id` matches the checkbox's `for` target. Replaces the default `<label>`; inside a segmented group it is the segment content |
| `indicator` | `{ class, state }` | Custom checkmark content, replacing the built-in glyph. `class` is the resolved `indicator` theme class; `state` is `true` or `'indeterminate'`. Empty slot content falls back to the built-in glyph |

## See also

- [`<VCFormSwitch>`](/components/form-switch) — toggle switch (Reka `Switch` primitive)
- [Theme System](/guide/theme-system)
