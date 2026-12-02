# StatCard

Dashboard and record-overview tile: a small label, a big figure, an optional one-line subtitle followed by a relative time, and — with `to` — the whole tile linking somewhere. While the figure is still loading (`value` is `undefined`) the tile shows a placeholder (`–`).

```bash
npm install @vuecs/elements @vuecs/link @vuecs/timeago date-fns
```

`@vuecs/link` (linked root) and `@vuecs/timeago` (relative timestamp, which needs `date-fns`) are peer dependencies of `@vuecs/elements`.

<Demo name="stat-card">
  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCStatCard } from '@vuecs/elements';
</script>

<template>
    <VCStatCard
        label="Sessions"
        :value="12"
        subtitle="Firefox 147 · macOS"
        :timestamp="latest.at"
        to="/users/1/security/sessions"
    />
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

Without `to`, the root is a plain element (`as`, default `div`). With `to`, the root renders through [`<VCLink>`](/components/link) — a `<RouterLink>` / `<NuxtLink>` when a router is installed, an `<a>` otherwise — and the theme variant `interactive` is `true`, which the shipped themes use for a hover / focus state:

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

## Subtitle and timestamp

`subtitle` is one line under the figure and truncates with an ellipsis. `timestamp` (a `Date`, an ISO string or a millisecond number) renders after it as a relative time through [`<VCTimeago>`](/components/timeago), separated by a `·`. Either can be used alone.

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

`#label`, `#value` and `#subtitle` replace the default rendering of their part; the timestamp still renders after a custom subtitle.

```vue
<VCStatCard label="Status" :value="health">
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
| `value` | `number \| string \| null` | — | The figure. `undefined` / `null` render the placeholder. |
| `placeholder` | `string` | `statCard.placeholder` (`–`) | Text shown for an absent `value`. |
| `subtitle` | `string` | — | One truncated line under the figure. |
| `timestamp` | `string \| Date \| number` | — | Relative time rendered after the subtitle (`@vuecs/timeago`). |
| `to` | `string \| RouteLocation` | — | Renders the root through `<VCLink>`; sets the `interactive` theme variant. |
| `as` | `string \| Component` | `'div'` | Root element when no `to` is set. |
| `themeClass` | `Partial<StatCardThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

### Slots

| Slot | Props | Description |
|---|---|---|
| `label` | `{ label }` | Replaces the label text. |
| `value` | `{ value, placeholder }` | Replaces the figure (and its placeholder). |
| `subtitle` | `{ subtitle }` | Replaces the subtitle text; the timestamp still follows. |

### Theme keys

`statCard` — `root`, `label`, `value`, `subtitle`, `subtitleText`, `timestamp`. Variant axis: `interactive` (`true` when `to` is set).

### Behavioral defaults

`statCard` — `placeholder`.
