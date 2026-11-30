# Component Rendering

Components use TypeScript render functions (not `.vue` SFCs) via `defineComponent` + `h()`. This avoids the Vue template compiler dependency in most packages. The `@vitejs/plugin-vue` plugin is only enabled for packages that contain `.vue` files (forms, pagination, overlays).

A component whose render function merges `attrs` onto its root itself (`mergeProps(…, attrs)`, or into an `asChild` clone) must declare `inheritAttrs: false`. Otherwise Vue applies the same attrs again as fallthrough, and classes come out doubled (#1802).
