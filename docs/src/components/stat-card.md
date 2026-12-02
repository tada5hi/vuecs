# StatCard

Dashboard and record-overview tile: a small label, a big figure, an optional one-line subtitle followed by a `#timestamp` slot, and — rendered through a link via `as` — the whole tile linking somewhere. While the figure is still loading (`value` is `undefined`) the tile shows a placeholder (`–`).

```bash
npm install @vuecs/elements
```

<Demo name="stat-card">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCStatCard } from '@vuecs/elements';
import { VCLink } from '@vuecs/link';
import { VCTimeago } from '@vuecs/timeago';

const lastLogin = new Date(Date.now() - 12 * 60 * 1000);
</script>

<template>
    <VCStatCard
        :as="VCLink"
        to="/users/1/security/sessions"
        label="Sessions"
        :value="12"
        subtitle="Firefox 147 · macOS"
    >
        <template #timestamp>
            <VCTimeago :datetime="lastLogin" />
        </template>
    </VCStatCard>
    <VCStatCard label="Roles" :value="4" subtitle="admin, editor, viewer, auditor" />
    <VCStatCard label="Permissions" :value="undefined" />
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

## Linking

The root renders through `as` (default `div`), and attributes and listeners fall through to it. To make the whole tile a link, pass a link component or an anchor:

```vue
<VCStatCard :as="VCLink" to="/users/1" label="User" :value="1" />
<VCStatCard :as="RouterLink" to="/users/1" label="User" :value="1" />
<VCStatCard as="a" href="https://example.com" label="External" :value="1" />
<VCStatCard as="button" type="button" label="Open" :value="1" @click="open" />
```

`@vuecs/elements` does not depend on [`@vuecs/link`](/components/link) — install it only if you link through `<VCLink>`. When a `to` or `href` attribute is present the theme variant `interactive` is `true` (a `themeVariant` prop still overrides it), which the shipped themes use for a hover / focus state:

```ts
app.use(vuecs, {
    themes: [{
        elements: {
            statCard: {
                variants: { interactive: { true: { root: 'hover:shadow-md' } } },
            },
        },
    }],
});
```

### Accessibility

A linked card's accessible name is all of its text — label, figure, subtitle and timestamp. Pass `aria-label` for a concise name (`aria-label="Sessions: 12"`). Never put interactive content (links, buttons) inside a linked card's slots: interactive elements must not nest.

## Subtitle and timestamp

`subtitle` is one line under the figure and truncates with an ellipsis. The `#timestamp` slot renders after it, separated by a `·` (decorative, hidden from screen readers) — typically a relative time through [`<VCTimeago>`](/components/timeago), which you install yourself. Either can be used alone.

```vue
<VCStatCard label="Sessions" :value="12" subtitle="Firefox 147 · macOS">
    <template #timestamp>
        <VCTimeago :datetime="new Date('2026-01-01T12:00:00Z')" />
    </template>
</VCStatCard>
```

## Placeholder

The placeholder is a [behavioral default](/guide/behavioral-defaults) under the `statCard` key — override it per instance with the `placeholder` prop or globally:

```ts
app.use(vuecs, {
    defaults: {
        statCard: { placeholder: 'n/a' },
    },
});
```

## Slots

`#label`, `#value` and `#subtitle` replace the default rendering of their part; the `#timestamp` slot still renders after a custom subtitle.

```vue
<VCStatCard label="Status" value="healthy">
    <template #value="{ value, placeholder }">
        <VCBadge v-if="value" color="success">{{ value }}</VCBadge>
        <span v-else>{{ placeholder }}</span>
    </template>
</VCStatCard>
```

## API

### Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | — | Small heading above the figure. |
| `value` | `number \| string \| null` | — | The figure. `undefined` / `null` / `''` render the placeholder; `0` is rendered. |
| `placeholder` | `string` | `statCard.placeholder` (`–`) | Text shown for an absent `value`. |
| `subtitle` | `string` | — | One truncated line under the figure. |
| `as` | `string \| Component` | `'div'` | Root element or component; attributes (`to`, `href`, …) and listeners fall through to it. |
| `themeClass` | `Partial<StatCardThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

### Slots

| Slot | Props | Description |
|---|---|---|
| `label` | `{ label }` | Replaces the label text. |
| `value` | `{ value, placeholder }` | Replaces the figure (and its placeholder). |
| `subtitle` | `{ subtitle }` | Replaces the subtitle text; the `#timestamp` slot still follows. |
| `timestamp` | — | Rendered after the subtitle text, e.g. `<VCTimeago>`. |

### Theme keys

`statCard` — `root`, `label`, `value`, `subtitle`, `subtitleText`, `timestamp`. Variant axis: `interactive` (`true` when a `to` or `href` attribute is present).

### Behavioral defaults

`statCard` — `placeholder`.
