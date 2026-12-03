# Cross-cutting Config

The third manager alongside theme and defaults. Carries cross-cutting state
that vuecs components (and future RTL-aware features) need to read at runtime.

```
@vuecs/core/src/config/
  types.ts       <- Config (augmentable interface), ConfigManagerOptions, Direction
  manager.ts     <- ConfigManager (shallowRef state, withDefaults(), per-instance defaults map)
  install.ts     <- installConfigManager(app, options) / provideConfigManager(manager) / injectConfigManager()
  composable.ts  <- useConfig(key) — reactive ComputedRef<Config[K] | undefined>;
                    useConfig(key, fallback) overload returns NonNullable<Config[K]>
  provider/
    Provider.vue <- <VCConfigProvider> SFC for subtree-scoped config
```

### Federated schema (declaration merging)

`Config` is an empty-by-default augmentable **interface** (mirrors
`ThemeElements` and `ComponentDefaults`). Core declares only the truly
cross-cutting keys:

```ts
// @vuecs/core/src/config/types.ts
export interface Config {
    dir?: Direction;       // 'ltr' | 'rtl'
    locale?: string;       // BCP-47 — read via useLocale(); source-agnostic (MaybeRef)
    translations?: Translations; // augmentable; reka-wrapping packages extend it with Partial<reka-ui Translations>
}
```

`translations` reaches reka-ui through `defineTranslationsProvider()`
(core, reka-free: the provider component and its inject function are
passed in). Each reka-wrapping package defines one internal
`TranslationsProvider` (`src/translations.ts`) and renders it around the
Reka root of every component whose parts render built-in text
(form-number / pin / slider, stepper, toast
provider). Contract: it runs the provider component's `setup()` (which
provides the Reka context) and renders its single child directly, NOT
reka-ui's `ConfigProvider` template — that wraps the slot in a Fragment,
which would make the wrapped component's root a Fragment and break
`$el`, `v-show` and `<Transition>`. Always on, so the tree never changes
shape. It passes through the outer Reka context's `dir`, `locale`,
`scrollBody`, `nonce`, `teleportTo`, `useId` (falling back to Reka's
no-provider values) — a nested Reka `ConfigProvider` otherwise resets
them to its own defaults. The `Translations`
augmentation lives in each package's `src/translations.ts` and must stay
side-effect imported from `index.ts` (`import './translations'`), or it
drops out of the emitted `index.d.ts` and consumers lose the typed keys
(guarded by `packages/forms/test/types/translations.test-d.ts`).

`locale` is consumed today by `useLocale()` (core) and locale-aware
components (`@vuecs/timeago`). See [Locale](locale.md).

Child packages augment via TypeScript declaration merging AND register
runtime defaults via `manager.withDefaults()`:

| Package | Augments | `withDefaults` registers |
|---|---|---|
| `@vuecs/core` | `dir`, `locale` | `dir: 'ltr'`, `locale: 'en-US'` |
| `@vuecs/theme-tailwind` | `nonce` (CSP nonce for `setColorPalette`'s `<style>`) | none — no sensible default |
| `@vuecs/overlays` | `scrollLockTarget` (selector / element receiving scroll-lock) | `scrollLockTarget: 'body'` |

Each augmentation lives in `<package>/src/config.ts`, side-effect imported
from the package's `index.ts` so the augmentation loads whenever the
package is depended on. Augmentations need a type-only anchor import
(`import type {} from '@vuecs/core'`) so TypeScript can resolve the target
module. Each augmenting package adds `@vuecs/core` as a `devDependency`
(type-only — no runtime cost beyond the existing peer dep).
`@vuecs/nuxt` keeps its augmentation in `src/runtime/config.ts`:
nuxt-module-build emits only `module.ts` and `runtime/`, so a file beside
`module.ts` would be missing from `dist`.

### Resolution order

```
1. Consumer config (setConfig / install options / <VCConfigProvider :config>)
2. Registered defaults (withDefaults from child packages + CORE_DEFAULTS)
3. undefined
```

`useConfig(key)` returns `Config[K] | undefined` (honest — augmented keys
may have no default). The overload `useConfig(key, fallback)` returns
`NonNullable<Config[K]>` when a fallback is provided, mirroring how
`useComponentDefaults`'s `hardcoded` arg works.

Values may be `MaybeRef`, so reactive sources (e.g. `useLocale()` from an
i18n integration) unwrap transparently via Vue's `isRef`/`unref` (NOT a
`'value' in raw` heuristic — that would accidentally unwrap any object
with a `.value` property like `HTMLInputElement`).

### Subtree scoping with `<VCConfigProvider>`

Two ways to install config:

```ts
// App-level (most common)
app.use(vuecs, { config: { dir: 'rtl' } });

// Subtree-scoped (for an RTL block in an LTR app, etc.)
<VCConfigProvider :config="{ dir: 'rtl' }">
    <RestOfSubtree />
</VCConfigProvider>
```

`<VCConfigProvider>` creates a child `ConfigManager` and **inherits the
parent's defaults at mount time** (snapshot, not reactive). Calls to
`withDefaults` inside the subtree affect only the local manager — the
parent stays untouched. The component uses Vue's raw `provide` (bypassing
vuecs's `provide` helper, which short-circuits on existing keys) so it
properly overrides the parent inject.

Mirrors Reka UI's `<ConfigProvider>` shape but layered on top of the
manager pattern (you get both the install API for global config AND the
component API for subtree overrides).
