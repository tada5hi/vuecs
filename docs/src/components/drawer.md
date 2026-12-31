# Drawer

Side sheet docked to the right or left edge of the viewport, built on [Reka UI](https://reka-ui.com/)'s Dialog primitives, so focus trap, Escape, overlay click and focus return behave like a [Modal](/components/modal). Unlike the modal's compound parts, `<VCDrawer>` is a single component: title, description, body and footer are props and slots.

```bash
npm install @vuecs/overlays
```

```vue
<script setup lang="ts">
import { VCDrawer } from '@vuecs/overlays';
</script>

<template>
    <VCDrawer title="Settings" description="Changes apply immediately.">
        <template #trigger="{ open }">
            <button type="button" :aria-expanded="open">Open drawer</button>
        </template>

        <p>Drawer body.</p>

        <template #footer>
            <button type="button">Save</button>
        </template>
    </VCDrawer>
</template>
```

## Open state

Without `open` the drawer manages itself: the `#trigger` slot opens it and the close button, Escape (the key press is `preventDefault()`ed) and the overlay close it. Bind `v-model:open` to control it from outside; `defaultOpen` sets the initial state of the uncontrolled form.

```vue
<VCDrawer v-model:open="open" side="left" title="Filters">
    <p>Body.</p>
</VCDrawer>
```

The `#trigger` slot is wrapped in a Reka trigger, so the element you render there opens the drawer without a click handler. It receives `{ open }` for `aria-expanded` and visual cues.

## Props

| Prop | Type | Default | Description |
|---|---|---|---|
| `open` | `boolean` | — | Controlled open state. Use `v-model:open`. |
| `defaultOpen` | `boolean` | `false` | Initial open state when uncontrolled. |
| `side` | `'right' \| 'left'` | `'right'` | Edge the drawer docks to. Exposed as `data-side` on the panel. |
| `title` | `string` | — | Heading and the dialog's accessible name; expected unless the `#title` slot is given. Replaced by the `#title` slot. |
| `description` | `string` | — | Text under the heading. Replaced by the `#description` slot. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button (behavioral default `drawer.closeLabel`). |
| `modal` | `boolean` | `true` | Disable interaction with outside elements while open. |
| `inline` | `boolean` | `false` | Skip the portal and render in place. |
| `themeClass` | `Partial<DrawerThemeClasses>` | — | Per-instance class overrides. |
| `themeVariant` | `VariantValues` | — | Per-instance variant values. |

## Events

| Event | Payload | Description |
|---|---|---|
| `update:open` | `boolean` | The open state changed. |

## Slots

| Slot | Props | Description |
|---|---|---|
| `default` | — | Drawer body (scrollable). |
| `trigger` | `{ open: boolean }` | Element that opens the drawer. |
| `title` | — | Replaces the `title` prop. |
| `description` | — | Replaces the `description` prop. |
| `footer` | — | Footer region; omitted without it. |

## Theme keys

`drawer` — `overlay`, `content`, `header`, `title`, `description`, `close`, `body`, `footer`.

## Behavioral defaults

| Key | Default |
|---|---|
| `closeLabel` | `'Close'` |

[`<VCFilterLayout placement="drawer">`](/components/filters#layout) renders its filters in a drawer.
