# Building blocks (Reka UI)

Component packages use Reka primitives for focus management, keyboard interaction and edge-aware overlays. Reka is an internal runtime dependency of the packages that wrap it; the public props, emits, classes and slots remain the vuecs contract. See the [upstream mapping](../references/reka-ui.md).

The one unthemed Reka primitive vuecs exposes — `Primitive` (the `as` /
`asChild` building block) — is **ported in-tree** into `@vuecs/core` as
`VCPrimitive` so downstream component libraries that build on top of
vuecs don't have to take a direct `reka-ui` peer-dep just to render a
themed generic element. Same port-don't-depend pattern as the headless
composables section below.

Because it is a port, upstream `Primitive` fixes never arrive with a `reka-ui`
bump; re-diff it on every release (file mapping in the reference). Contracts the
port keeps: an unsafe `as` (malformed or code-running tag name, template-only
object) renders a `div`; a disabled plain non-control gets
`aria-disabled="true"`; `asChild` never mutates the slot child's props, so a
hoisted template `ref` stays bound in every instance.
