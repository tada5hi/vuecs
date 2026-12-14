# Button

General-purpose button with semantic `color`, `variant`, and `size` variants. The two themes that ship visual class mappings (`@vuecs/theme-tailwind`, `@vuecs/theme-bootstrap`) provide the full color × variant × size matrix; consumers switch looks by changing variant values, not by re-styling per instance.

```bash
# `@vuecs/forms` is only needed for the `useSubmitButton()` helper shown
# below; the button itself ships standalone in `@vuecs/button`.
npm install @vuecs/button @vuecs/forms
```

## Basic usage

<Playground name="button">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCButton } from '@vuecs/button';
import { useSubmitButton } from '@vuecs/forms';
import { ref } from 'vue';

const isEditing = ref(false);
const submit = useSubmitButton({ isEditing: () => isEditing.value });
</script>

<template>
    <!-- Color axis (solid is the default variant). -->
    <VCButton color="primary" label="Primary" />
    <VCButton color="success" label="Success" />
    <VCButton color="warning" label="Warning" />
    <VCButton color="error" label="Danger" />
    <VCButton color="neutral" label="Neutral" />

    <!-- Variant axis (primary is the default color). -->
    <VCButton variant="solid" label="Solid" />
    <VCButton variant="soft" label="Soft" />
    <VCButton variant="outline" label="Outline" />
    <VCButton variant="ghost" label="Ghost" />
    <VCButton variant="link" label="Link" />

    <!-- Size + state axes. `loading` shows the structural busy state
         (cursor: wait + opacity pulse); `disabled` is the inert sibling. -->
    <VCButton size="xs" label="Extra small" />
    <VCButton size="sm" label="Small" />
    <VCButton size="md" label="Medium" />
    <VCButton size="lg" label="Large" />
    <VCButton :loading="true" label="Loading…" />
    <VCButton :disabled="true" label="Disabled" />

    <!-- useSubmitButton() returns a reactive bind-object — label / icon /
         color swap when `isEditing` flips. The DefaultsManager hook in a
         real bind site. -->
    <button @click="isEditing = !isEditing">
        Toggle isEditing ({{ isEditing ? 'on' : 'off' }})
    </button>
    <VCButton v-bind="submit" />
</template>
```

```css [CSS]
@import "tailwindcss";
@import "@vuecs/design";

/*
 * Required for the busy-state animation (vc-button--busy).
 * Without this import the busy button still disables but doesn't
 * pulse / show the wait cursor.
 */
@import "@vuecs/button";

@custom-variant dark (&:where(.dark, .dark *));
```

:::

  </template>
</Playground>

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `color` | `'primary' \| 'neutral' \| 'success' \| 'warning' \| 'error' \| 'info'` | (theme default) | Semantic color — themes map it onto their palette. Tailwind theme defaults to `primary`. |
| `variant` | `'solid' \| 'soft' \| 'outline' \| 'ghost' \| 'link'` | (theme default) | Visual treatment. Tailwind theme defaults to `solid`. |
| `size` | `'xs' \| 'sm' \| 'md' \| 'lg'` | (theme default) | Padding / font-size. Tailwind theme defaults to `md`. |
| `type` | `string` | `'button'` | Forwarded as the native `type` attribute when the rendered element is `'button'` (use `'submit'` inside `<form>`). |
| `as` | `string \| Component` | `'button'` | Element or component to render as. Pass `'a'` to render as a link, or a component (`RouterLink` / `NuxtLink`) for a button-styled navigation link. Extra attrs (`to`, `href`, `target`, …) forward to the rendered element; native `type` / `disabled` apply only for `'button'`, other targets get `aria-disabled` + `tabindex="-1"` + a click guard. |
| `tag` | `string \| Component` | — | **Deprecated** — use `as`. Non-breaking alias; takes precedence over `as` when set. |
| `label` | `string` | — | Inline text. Equivalent to passing the same string as the default slot. |
| `iconLeft` | `string` | — | Iconify name for a leading icon (e.g. `'lucide:plus'`), resolved through `<VCIcon>`. Skipped when empty / undefined. |
| `iconRight` | `string` | — | Iconify name for a trailing icon. Same skip behavior as `iconLeft`. |
| `loading` | `boolean` | `false` | Disables the button and applies `vc-button--busy` (wait cursor + opacity pulse). Also resolves as the `loading` themeVariant. |
| `loadingLabel` | `string` | `'Loading'` | Visually hidden text announced next to the spinner while `loading`. Set it app-wide with the `button.loadingLabel` [behavioral default](/guide/behavioral-defaults). |
| `disabled` | `boolean` | `false` | Disables without the busy state. Enforced on every render target — see [Disabling a button-styled link](#disabling-a-button-styled-link). |
| `themeClass` | `Partial<ButtonThemeClasses>` | — | Per-instance slot class overrides — see [Theme System](/guide/theme-system). |
| `themeVariant` | `Record<string, string \| boolean>` | — | Lower-priority variant overrides; merged with the convenience props above. |

## Slots

| Slot | Slot props | Description |
|------|------------|-------------|
| `default` | `{ loading, disabled }` | Button content. Takes precedence over the `label` prop. |
| `leading` | `{ loading, disabled }` | Custom leading content (replaces the `iconLeft` `<VCIcon>`). |
| `trailing` | `{ loading, disabled }` | Custom trailing content (replaces the `iconRight` `<VCIcon>`). |
| `loading` | `{ label }` | Replaces the spinner and its hidden label while `loading`. `label` is the resolved `loadingLabel`. |

## Localizing the loading label

The hidden label screen readers announce while `loading` is `'Loading'` by default. Set it per button, or once for every button:

```vue
<VCButton :loading="busy" loading-label="Wird gesendet">Bieten</VCButton>
```

```ts
app.use(vuecs, {
    defaults: {
        button: { loadingLabel: t('button.loading') },
    },
});
```

## Submit-button helper

For the create / update / save form-submit pattern previously baked into `VCFormSubmit`, `@vuecs/forms` ships an experimental `useSubmitButton()` composable. It returns a reactive bind-object that swaps `label` / `iconLeft` / `color` based on `isEditing`, with all four customization knobs resolved through the [Behavioral Defaults](/guide/behavioral-defaults) system.

```vue
<script setup lang="ts">
import { VCButton } from '@vuecs/button';
import { useSubmitButton } from '@vuecs/forms';
import { ref } from 'vue';

const isEditing = ref(false);
const loading = ref(false);

const submit = useSubmitButton({
    isEditing: () => isEditing.value,
    loading: () => loading.value,
});
</script>

<template>
    <VCButton v-bind="submit" />
</template>
```

The composable reads from `defaults.submitButton` (DefaultsManager). Wire i18n labels and color choices once at `app.use()` time:

```ts
app.use(vuecs, {
    defaults: {
        submitButton: {
            createText: computed(() => t('actions.create')),
            updateText: computed(() => t('actions.update')),
            createIcon: 'lucide:plus',
            updateIcon: 'lucide:save',
            createColor: 'success',
            updateColor: 'primary',
        },
    },
});
```

::: warning Experimental
The composable's option names, return shape, and defaults key may change in a future minor release. Pin a version if you depend on the exact API.
:::

## Render as a link / component

Use `:as` to render the button as a different element or component while keeping its theming (color / variant / size). This is the way to build a **button-styled navigation link** without hand-rolling `.btn` classes:

```vue
<script setup lang="ts">
import { VCButton } from '@vuecs/button';
import { RouterLink } from 'vue-router';
// In Nuxt: const NuxtLink = resolveComponent('NuxtLink');
</script>

<template>
    <!-- string tag -->
    <VCButton as="a" href="/docs" variant="ghost">Docs</VCButton>

    <!-- vue-router / Nuxt link — extra attrs (:to) forward to the component -->
    <VCButton :as="RouterLink" :to="`/clients/${id}`" color="primary" variant="outline" size="sm">
        Edit
    </VCButton>
</template>
```

Attributes the button doesn't own (`to`, `href`, `target`, `rel`, …) flow straight through to the rendered element. Native `type` / `disabled` attributes are only emitted when the target resolves to `'button'`; every other target gets the equivalent treatment via ARIA + a click guard (see below).

### Disabling a button-styled link

`disabled` is enforced on every render target, not just `<button>`:

```vue
<VCButton :as="RouterLink" :to="`/users/${id}`" :disabled="!canEdit" size="sm">
    details
</VCButton>
```

`<a>`, `RouterLink`, `NuxtLink` and friends don't understand the native
`disabled` attribute, so for those targets the component instead emits
`aria-disabled="true"`, sets `tabindex="-1"` (matching what native
`disabled` does to the tab order), and attaches a **capture-phase click
guard** that `preventDefault()`s and stops propagation. The guard runs
before the target's own click handler, so the link cannot navigate —
including via keyboard, since Enter on a focused link dispatches a click.

The visual cue comes from the theme, keyed off `[aria-disabled="true"]`
— the same split as the native path, where the cue comes from the
theme's `disabled:` utilities. All three shipping themes carry it.

::: tip
You no longer need the old workaround of withholding `:to` when disabled.
:::

## Notes

- Setting `as="a"` (or `:as="RouterLink"` / `:as="NuxtLink"`) renders the button as a link / component. The structural busy class still applies. `loading` implies `disabled`, so an in-flight button-link is guarded too — this is what stops a double-submit from a button rendered as a link.
- The `tag` prop is **deprecated** in favour of `as` (it remains a non-breaking alias and wins over `as` when both are set).
- The `loading` prop is also passed as a `themeVariant` (`loading: true`), so themes can target the busy state via a variant if they want a custom look beyond the structural pulse.
- Themes ship the full color × variant matrix (six colors × five variants). Override individual cells via `app.use(vuecs, { overrides: { elements: { button: { compoundVariants: [...] } } } })` if you need a different shade.
- The `loading` state replaces the leading icon with a spinner and lifts opacity above the framework-disabled value so loading reads distinctly from disabled (the busy class otherwise inherits the framework's `disabled:opacity-*` and the two states would render identically).
