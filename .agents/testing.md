# Testing

## Framework

- **Vitest** with the v8 coverage provider, `jsdom` environment for component specs.
- Each tested package/theme has its own `test/vitest.config.ts`.
- Two test flavours: runtime specs (`*.spec.ts`) and type-level drift guards (`*.test-d.ts`, run via Vitest `typecheck`).

## Test boundaries

Package runtime specs cover their behavior and rendering. Type-level checks consume built declarations to catch exported generic and model-value drift. `@vuecs/nuxt` checks all public option-interface imports through the published entry point with `tsc` after its build. Keep both runtime behavior and declaration consumers covered when changing a package API.

## Running Tests

```bash
# All packages via Nx (cached) — this is what CI runs
npm run test                 # → npx nx run-many -t test

# Single package
npm run test --workspace=packages/table --if-present
```

> **Nx cache caveat.** `test` is cached by Nx (see `nx.json`). A green result
> may be a **cache hit** that never re-ran the specs — expected after a no-op
> change, misleading when you're chasing a flaky/env-dependent test. Force a
> real run with `npx nx run-many -t test --skip-nx-cache`, or clear everything
> with `npx nx reset`.

## Type-level tests (drift guards)

The `*.test-d.ts` files assert that the **built `dist` declarations** keep
their generic-over-data / model-value / cross-package structural inference.
They run via each package's Vitest `typecheck` block (its own
`test/tsconfig.json`), not the runtime `.spec.ts` path:

```
packages/table/test/types/generic-row.test-d.ts        # <VCTable>/<VCTableLite>/<VCTableSortIndicators> Row inference
packages/list/test/types/generic-item.test-d.ts        # <VCList>/<VCListItem> Item inference
packages/tree/test/types/generic-item.test-d.ts        # <VCTree>/<VCTreeItem> Item inference
packages/navigation/test/types/breadcrumb.test-d.ts    # <VCBreadcrumb> Item inference
packages/forms/test/types/model-value.test-d.ts        # form model-value typing
packages/forms/test/types/translations.test-d.ts       # Config['translations'] typed by reka-ui keys (augmentation reaches dist)
packages/link/test/types/link-props.test-d.ts          # LinkProps surface + no index signature
packages/data/test/types/list-compat.test-d.ts         # DataCollection assignable to <VCList :state> (ListState & ListMutators)
packages/table-card/test/types/generic-row.test-d.ts   # <VCTableCard> Row inference + handler props
packages/table-card/test/types/data-compat.test-d.ts   # DataCollection data/loading/total bind to <VCTableCard>
packages/assignments/test/types/generic.test-d.ts      # Row + Candidate inference
packages/*/test/types/slot-props.test-d.ts  # SlotsType keys required (#1837)
```

The generic-component guards additionally pin that the facade types
(`*Slots` / `*PropsGeneric` / `VC*Component`) stay **exported from the package
barrel** — the TS4023 condition from #1704, which only ever manifests in a
downstream package's declaration emit. See
[Conventions → Every type in the facade chain MUST be exported](conventions.md#every-type-in-the-facade-chain-must-be-exported-1704).

The generic-component pattern these guard is documented in
[Conventions → Generic-over-data components](conventions.md#generic-over-data-components--definecomponent--cast-not-script-setup-generic) —
don't re-document it here; add a `.test-d.ts` next to any new generic component.

## Component testing with Reka UI primitives (jsdom)

Overlay/select components that wrap Reka's open/close primitives (Select,
Dialog, Popover, Tooltip, DropdownMenu, ContextMenu) **do not open on
`wrapper.trigger('click')`** — Reka handles `pointerdown` and calls pointer-
capture APIs jsdom doesn't implement. Stub them, drive pointer events, and
tear down carefully:

```ts
beforeAll(() => {
    if (typeof Element !== 'undefined' && !Element.prototype.hasPointerCapture) {
        Element.prototype.hasPointerCapture = () => false;
        Element.prototype.setPointerCapture = () => {};
        Element.prototype.releasePointerCapture = () => {};
        Element.prototype.scrollIntoView = () => {};
    }
});
```

- **Open** the primitive by dispatching `pointerdown` + `pointerup` on the
  trigger (NOT `click`). Mount with `attachTo: document.body` so portalled
  content is queryable.
- **Wait with `flushPromises()`, not `nextTick()`**, before asserting on
  opened content: since reka-ui 2.12 Popover / Tooltip / HoverCard load
  their content through `defineAsyncComponent`.
- **Pick an item** by dispatching real `PointerEvent('pointerdown')` +
  `PointerEvent('pointerup')` on it — a bare `new Event('pointerup')` is
  sometimes ignored by Reka's handler.
- **Tear down** with `wrapper.unmount()` + `await nextTick()` **before**
  clearing `document.body.innerHTML` — Reka schedules microtasks (e.g. close-
  on-pick) that `insertBefore` on the teleport target; clearing body first
  crashes the next render.

Reference implementation: `packages/forms/test/unit/components.spec.ts` (the
`VCFormSelect` block).

## Vitest Config

Each tested package has a `test/vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['test/unit/**/*.{test,spec}.{js,ts}'],
        coverage: {
            provider: 'v8',
            include: ['src/**/*.{ts,tsx,js,jsx}'],
            thresholds: { branches: 80, functions: 80, lines: 80, statements: 80 },
        },
    },
});
```

## CI

`main.yml`'s **Test Packages** job runs `npx nx run-many -t test` after the
build job — i.e. **every** package's test target across the Nx graph, not a
single-package matrix. Nx caching means unaffected packages replay from cache.
