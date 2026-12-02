# Component Rendering

Components use TypeScript render functions (not `.vue` SFCs) via `defineComponent` + `h()`. This avoids the Vue template compiler dependency in most packages. The `@vitejs/plugin-vue` plugin is only enabled for packages that contain `.vue` files (forms, pagination, overlays).

A component whose render function merges `attrs` onto its root itself (`mergeProps(…, attrs)`, or into an `asChild` clone) must declare `inheritAttrs: false`. Otherwise Vue applies the same attrs again as fallthrough, and classes come out doubled (#1802).

`SlotsType<…>` maps declare **required** keys; consumers can still omit any slot. An optional key types the slot props as `X | undefined`, so template destructuring (`#value="{ value }"`) fails vue-tsc (#1837). Propless slots are typed `Record<string, never>` and called as `slots.x?.({})`. Function-valued maps on generic facades (`name?: (props) => unknown`) are unaffected. The `slot-props.test-d.ts` guards pin this.
