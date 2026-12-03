# FormPin

PIN / OTP input built on Reka UI's `PinInput` primitive. Renders `length` single-character cells; user can paste a full code or type cell-by-cell. Supports `mask` (password dots), `otp` (mobile autofill from SMS), and a `'number'` type for numeric-only input.

```bash
npm install @vuecs/forms
```

## Basic usage

<Demo name="form-pin">

  <template #code>

::: code-group

```vue [Vue]
<script setup lang="ts">
import { VCFormPin } from '@vuecs/forms';
import { ref } from 'vue';

const code = ref<string[]>([]);
</script>

<template>
    <VCFormPin v-model="code" :length="6" type="number" otp />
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

## Requiring a complete PIN

`required` alone only asks for *some* value — a PIN with two of six cells filled still submits. Add `require-complete` to make the form's native validation reject a partially filled PIN:

```vue
<form @submit.prevent="verify">
    <VCFormPin v-model="code" name="code" :length="6" required require-complete />
    <button type="submit">Verify</button>
</form>
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `modelValue` | `string[] \| number[] \| null` | `undefined` | Bound value array; element type matches `type` prop |
| `length` | `number` | `6` | Number of cells rendered |
| `type` | `'text' \| 'number'` | `'text'` | Input mode + element type of `modelValue` |
| `placeholder` | `string` | `''` | Per-cell placeholder character |
| `mask` | `boolean` | `false` | Render values as `<input type="password">` (dots) |
| `otp` | `boolean` | `false` | Set `autocomplete="one-time-code"` for mobile SMS autofill |
| `disabled` | `boolean` | `false` | Disable interaction |
| `required` | `boolean` | `false` | Form-required attribute |
| `requireComplete` | `boolean` | `false` | With `required`, block form submission until every cell is filled (not just one) |
| `name` | `string` | `undefined` | Form-submission name |
| `id` | `string` | `undefined` | Root id |
| `themeClass` | `Partial<FormPinThemeClasses>` | `undefined` | Per-instance theme override |
| `themeVariant` | `Record<string, string \| boolean>` | `undefined` | Per-instance variant values |

## Events

| Event | Payload | Description |
|-------|---------|-------------|
| `update:modelValue` | `string[] \| number[]` | Emitted on every cell change |
| `complete` | `string[] \| number[]` | Emitted when every cell is filled |
