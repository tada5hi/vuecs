# FormSection

Long forms are grouped into titled sections, and settings forms show boolean options as rows with a label, a hint and a switch. `<VCFormSection>` is the titled group — heading and a one-line description beside the fields on a wide section, above them on a narrow one — and `<VCFormSwitchRow>` is the boolean row. Both live in `@vuecs/forms`.

```bash
npm install @vuecs/forms
```

## Basic usage

<Playground name="form-section">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import {
    VCFormGroup,
    VCFormInput,
    VCFormSection,
    VCFormSwitchRow,
    VCFormTextarea,
} from '@vuecs/forms';
import { ref } from 'vue';

const name = ref('admin');
const displayName = ref('Administrator');
const bio = ref('');
const active = ref(true);
</script>

<template>
    <VCFormSection title="General" description="Name and display name.">
        <VCFormGroup label-content="Name">
            <VCFormInput v-model="name" />
        </VCFormGroup>
        <VCFormGroup label-content="Display name">
            <VCFormInput v-model="displayName" />
        </VCFormGroup>
        <VCFormGroup class="vc-form-section-full" label-content="Bio">
            <VCFormTextarea v-model="bio" />
        </VCFormGroup>
    </VCFormSection>

    <VCFormSection title="Status" layout="stacked" :columns="1">
        <VCFormSwitchRow
            v-model="active"
            label="Active"
            hint="An inactive user cannot sign in."
        />
    </VCFormSection>
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";

/* Section layout (container queries, columns, full-width spans). */
@import "@vuecs/forms";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

## Layout

The section is its own size container (`container-type: inline-size`), so the layout follows the width the section gets — a narrow card, a side panel — not the viewport. A size container takes no width from its content, so give it a definite width: inside a shrink-to-fit parent (an inline-block, a `width: max-content` box, a flex item that does not stretch) it collapses. Since the root is a `<section>` labelled by its heading, it is a region landmark.

| `layout` | Behaviour |
|---|---|
| `aside` (default) | Heading beside the fields from about 48rem of section width, above them below that |
| `stacked` | Heading always above the fields |

| `columns` | Behaviour |
|---|---|
| `2` (default) | Two field columns from about 32rem of section width |
| `1` | Never splits |

In the `aside` layout the heading takes a third of the section and the fields two thirds. Two custom properties size those columns without restating the selector or the breakpoint (which stays at about 48rem):

| Property | Default | Applies as |
|---|---|---|
| `--vc-form-section-head-width` | `minmax(0, 1fr)` | The heading column's whole track |
| `--vc-form-section-body-width` | `2fr` | The fields column's maximum (`minmax(0, …)`) |

For a fixed heading column with the fields taking the rest (a common settings-page look), set them once on `:root` or on any container of the sections:

```css
:root {
    --vc-form-section-head-width: 13rem;
    --vc-form-section-body-width: 1fr;
}
```

Add the `vc-form-section-full` class to a field to span every column. `<VCFormSwitchRow>` always spans every column.

The root carries the resolved values as `data-layout` / `data-columns`, so a theme or a test can key off them. The layout lives in the structural stylesheet (`@import "@vuecs/forms"`); the typography (heading and hint size, weight, colour) comes only from the theme packages, so a `themeClass` such as `{ title: 'text-xl' }` takes effect. The grid gaps own the spacing: the stylesheet zeroes the block margins of the fields directly in the section body (e.g. Bulma's `.field` bottom margin).

## App-wide layout

`layout` and `columns` resolve through the [behavioral defaults](/guide/behavioral-defaults) (`formSection` key), so a host sets them once for all its forms. An instance prop still wins.

```ts
app.use(vuecs, {
    defaults: {
        formSection: { layout: 'stacked', columns: 1 },
    },
});
```

## VCFormSwitchRow

```vue
<VCFormSwitchRow v-model="active" label="Active" hint="An inactive user cannot sign in." />
```

Renders the label and hint beside a bare [`<VCFormSwitch>`](/components/form-switch). The `<label>` targets the switch, and the hint is wired as the switch's description (`aria-describedby`) through an SSR-safe generated id.

For a label with markup, pass the `#label` slot instead of the `label` prop. A row needs one of the two: in development it warns when neither is given, since an unlabelled switch is an accessibility defect.

```vue
<VCFormSwitchRow v-model="matchAll">
    <template #label>Match <strong>every</strong> realm</template>
</VCFormSwitchRow>
```

## Props

### VCFormSection

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | required | The section heading |
| `description` | `string` | `undefined` | One line under the heading |
| `titleTag` | `string` | `'h3'` | HTML tag of the heading element |
| `layout` | `'aside' \| 'stacked'` | (defaults system: `'aside'`) | Heading beside the fields when wide, or always above them |
| `columns` | `1 \| 2` | (defaults system: `2`) | Field columns when there is room |
| `themeClass` | `Partial<FormSectionThemeClasses>` | `undefined` | Per-instance theme overrides |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values |

### VCFormSwitchRow

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `boolean \| null` | `undefined` | Switch state (`v-model`) |
| `label` | `string` | `undefined` | The option's label; optional when the `label` slot is given |
| `hint` | `string` | `undefined` | One line explaining the option; the switch's `aria-describedby` |
| `disabled` | `boolean` | `false` | Prevents toggling |
| `themeClass` | `Partial<FormSwitchRowThemeClasses>` | `undefined` | Per-instance theme overrides |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values |

`VCFormSwitchRow` emits `update:modelValue` (`boolean`).

## Slots

| Component | Slot | Slot props | Description |
|-----------|------|------------|-------------|
| `VCFormSection` | `default` | — | The fields |
| `VCFormSection` | `title` | — | Replaces the `title` text inside the heading element |
| `VCFormSection` | `description` | — | Replaces the `description` text |
| `VCFormSwitchRow` | `label` | `{ for }` | Replaces the label text; `for` is the switch's id |
| `VCFormSwitchRow` | `hint` | `{ id }` | Replaces the hint text; `id` is the hint element's id |

## Theme keys

| Key | Elements |
|-----|----------|
| `formSection` | `root`, `head`, `title`, `description`, `body` |
| `formSwitchRow` | `row`, `label`, `hint` |

## Behavioral defaults

| Key | Default | Description |
|-----|---------|-------------|
| `formSection.layout` | `'aside'` | Layout when the `layout` prop is unset |
| `formSection.columns` | `2` | Columns when the `columns` prop is unset |

## See also

- [FormSwitch](/components/form-switch)
- [Behavioral defaults](/guide/behavioral-defaults)
- [Theme System](/guide/theme-system)
