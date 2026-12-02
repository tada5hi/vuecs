# DescriptionList

Read-only facts as "label over value" pairs — who, when, from where. Renders a semantic `<dl>` with one `<div>` per pair holding its `<dt>` / `<dd>`, laid out in an auto-fill grid so a pair never splits across columns. Give separate lists the same `minColumnWidth` and their columns line up across sections.

```bash
npm install @vuecs/elements
```

<Demo name="description-list">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCDescriptionList } from '@vuecs/elements';
import { VCLink } from '@vuecs/link';
import { VCTimeago } from '@vuecs/timeago';
import type { DescriptionListItem } from '@vuecs/elements';

const session = {
    userId: 1,
    userName: 'peter',
    ipAddress: '10.0.4.17',
    expiresAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
};

const items: DescriptionListItem[] = [
    { key: 'subject', label: 'Subject' },
    { key: 'ip', label: 'IP address', value: session.ipAddress },
    { key: 'expires', label: 'Expires at' },
];
</script>

<template>
    <VCDescriptionList :items="items" min-column-width="12rem">
        <template #value-subject>
            <VCLink :to="`/users/${session.userId}`">{{ session.userName }}</VCLink>
        </template>
        <template #value-expires>
            <VCTimeago :datetime="session.expiresAt" />
        </template>
    </VCDescriptionList>
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";
@import "@vuecs/elements";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Demo>

## Items

Each item is `{ key, label, value?, hidden? }`:

- `key` identifies the pair and names its slots.
- `value` (`string | number | null`) is rendered as text. `undefined`, `null` and `''` show the placeholder; `0` is rendered.
- `hidden: true` drops the pair — handy for fields that only apply to some records.

## Slots per pair

`value-<key>` replaces a `<dd>`'s content and `label-<key>` a `<dt>`'s — for links, relative times, badges. Both receive the item:

```vue
<VCDescriptionList
    :items="[
        { key: 'status', label: 'Status', value: 'active' },
        { key: 'ip', label: 'IP address', value: '10.0.4.17' },
    ]"
>
    <template #value-status="{ item, value, placeholder }">
        <VCBadge v-if="value" color="success">{{ value }}</VCBadge>
        <span v-else>{{ placeholder }}</span>
    </template>
    <template #label-ip="{ label }">
        <abbr title="Internet Protocol">{{ label }}</abbr>
    </template>
</VCDescriptionList>
```

## Column width

`minColumnWidth` (any CSS length) sets the `--vc-description-list-min-column-width` custom property; the structural CSS lays the grid out as `repeat(auto-fill, minmax(var(--vc-description-list-min-column-width, 12rem), 1fr))`, capped at the container width. You can also set the variable from your own stylesheet.

## Placeholder

The placeholder is a [behavioral default](/guide/behavioral-defaults) under the `descriptionList` key — override it per instance with the `placeholder` prop or globally:

```ts
app.use(vuecs, {
    defaults: {
        descriptionList: { placeholder: 'n/a' },
    },
});
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `items` | `DescriptionListItem[]` | `[]` | The pairs, in order. |
| `minColumnWidth` | `string` | — (`12rem` via CSS) | Minimum grid column width. |
| `placeholder` | `string` | `descriptionList.placeholder` (`–`) | Shown for an empty value. |
| `themeClass` | `Partial<DescriptionListThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

### Slots

| Slot | Props | Description |
|---|---|---|
| `value-<key>` | `{ item, value, placeholder }` | Replaces the `<dd>` content of the pair with that key. |
| `label-<key>` | `{ item, label }` | Replaces the `<dt>` content of the pair with that key. |

### Theme keys

`descriptionList` — `root` (`<dl>`), `item` (pair `<div>`), `term` (`<dt>`), `description` (`<dd>`).

### Behavioral defaults

`descriptionList` — `placeholder`.
