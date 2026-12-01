# Locale

`@vuecs/locale` is a small, browser-language-aware **locale source** for
vuecs. It detects the navigator language, lets you apply an explicit
override (e.g. a backend-saved user preference), and `reset()` back to the
default. The resolved value is bridged into `@vuecs/core`'s cross-cutting
config, so [`useLocale()`](#reading-the-locale) and every locale-aware
component (such as [Timeago](/components/timeago)) read the same value.

It is the locale analog of [color mode](/getting-started/dark-mode): the
source is either an explicit BCP-47 tag or the `'auto'` sentinel (the
counterpart of color-mode's `'system'`), which defers to the browser.

```bash
npm install @vuecs/locale
```

## Setup

```ts
import { createApp } from 'vue';
import vuecs from '@vuecs/core';
import locale from '@vuecs/locale';

const app = createApp(App);
app.use(vuecs);
app.use(locale, {
    initial: 'auto',     // 'auto' detects the browser language
    fallback: 'en-US',   // used when navigator language is unavailable (SSR)
    persist: true,       // remember the source in localStorage
});
```

## Restricting to supported locales

By default `'auto'` resolves to whatever the browser reports — an app that
ships only `en` and `de` gets `fr` for a French browser. Declare the
locales you ship with `supported`, and the resolved value is **always one
of them**, spelled as declared:

```ts
app.use(locale, {
    supported: ['en', 'de'],
    fallback: 'en',
});
```

- **`'auto'`** walks the browser's full preference list in order
  (`navigator.languages`; on the server the q-ranked `Accept-Language`
  header). For each preferred tag, a case-insensitive exact match wins,
  else the first supported entry with the same primary language subtag
  (`de-AT` → `de`; supported `de-DE` also matches a preferred `de`). The
  first preference that matches wins — a browser preferring
  `fr, de;q=0.9` resolves to `de`.
- **An explicit source** (`set()`, a saved cookie / storage value) is
  matched the same way: `set('de-AT')` resolves to `de`.
- **No match** → `fallback`, itself matched against `supported`; if the
  fallback doesn't match either, the first supported entry is used.

Without `supported` (or with an empty list) nothing is matched — the
browser language / explicit tag is used verbatim.

The matcher is exported as a pure function, `matchLocale(preferred,
supported)`, together with `parseAcceptLanguage(header)` (returns the
q-ranked tag list) for custom SSR integrations.

::: tip SSR / Nuxt
The `app.use(locale)` plugin persists to `localStorage`, which is
client-only — fine for SPAs. **For SSR, use [`@vuecs/nuxt`](/nuxt/),
which ships a cookie-backed, SSR-safe locale integration** (see
[below](#ssr-with-nuxt)). Outside Nuxt, pass a cookie-backed `Ref` to
[`bindLocale`](#building-block) yourself.
:::

## Applying and resetting an override

The canonical flow: a user's locale is stored in your backend, applied on
login, and resettable back to the browser default.

```ts
import { useLocaleManager } from '@vuecs/locale';

const { set, reset, source, resolved, isAuto } = useLocaleManager();

// after login — apply the saved preference
set(user.preferences.locale); // e.g. 'de-DE'

// "reset to default" button
reset();                      // source → 'auto' → browser language → fallback

console.log(resolved.value);  // the concrete BCP-47 tag in effect
console.log(isAuto.value);    // true when deferring to the browser
```

## Reading the locale

Component authors should read the locale via `useLocale()` from
`@vuecs/core` — it works whether or not `@vuecs/locale` is installed,
resolving to the config default `en-US` when nothing else is configured:

```ts
import { useLocale } from '@vuecs/core';

const locale = useLocale(); // ComputedRef<string> — falls back to 'en-US'
```

The signature is `useLocale(fallback?: string)`, but note that core
registers `en-US` as a config-level default, so a custom `fallback`
argument only takes effect when that registration is absent — in
practice the resolved value comes from consumer config or the `en-US`
default.

## Without the plugin

You don't need `@vuecs/locale` at all if you already manage locale
elsewhere. `Config['locale']` accepts a `MaybeRef`, so feed it any reactive
source — `vue-i18n`'s locale, your own store, or `@vueuse/core` directly:

```ts
import { useNavigatorLanguage } from '@vueuse/core';

const { language } = useNavigatorLanguage();
app.use(vuecs, { config: { locale: language } });
```

`@vuecs/locale` exists to add the **override + reset + persistence**
machinery on top of that bare wiring.

## SSR with Nuxt

[`@vuecs/nuxt`](/nuxt/) ships a cookie-backed, SSR-safe locale integration —
enabled by default. The cookie is the SSR transport, so a concrete saved
locale renders identically on server and client (no hydration mismatch).
When the source is `'auto'`, the server resolves it from the request's
`Accept-Language` header and the client from `navigator.language` (or the
full `navigator.languages` list when `supported` is set).

```ts
// nuxt.config.ts
export default defineNuxtConfig({
    modules: ['@vuecs/nuxt'],
    vuecs: {
        locale: {
            value: 'auto',
            fallback: 'en',
            supported: ['en', 'de'], // optional — see "Restricting to supported locales"
        }, // or `false` to opt out
    },
});
```

```vue
<script setup lang="ts">
// auto-imported by @vuecs/nuxt
const locale = useLocale();             // ComputedRef<string> (read)
const { set, reset } = useLocaleManager(); // control
</script>
```

The module bridges the resolved locale into `Config['locale']` and emits
`<html lang>` before first paint. Cookie attributes come from
`vuecs.localeCookie` (falling back to `vuecs.cookie`).

## Using with an i18n library (ilingo / vue-i18n)

vuecs ships no translations — it resolves the active **locale value**.
Your i18n library owns the translations. They compose through the shared
`Config['locale']`, and through `Config['translations']` for the few
labels reka-ui renders on its own (see
[Translating built-in labels](#translating-built-in-labels)).

**If your i18n library owns the locale** (the common case — e.g.
[`@ilingo/vue`](https://github.com/tada5hi/ilingo) exposes a reactive
`injectLocale()` ref, as used in
[authup](https://github.com/tada5hi/authup)), feed that ref straight into
vuecs — no `@vuecs/locale` needed:

```ts
import { injectLocale } from '@ilingo/vue';

const locale = injectLocale();            // reactive Ref<string>
app.use(vuecs, { config: { locale } });   // useLocale() now mirrors ilingo
```

That single line replaces a per-component `watch(locale, …)` fan-out:
`@vuecs/timeago` (and any future locale-aware vuecs component) follows the
i18n locale automatically.

**If you want `@vuecs/locale` to own the locale** (browser detection +
reset) and have it drive ilingo, push `resolved` into ilingo's reactive
locale ref:

```ts
import { useLocaleManager } from '@vuecs/locale';
import { injectLocale } from '@ilingo/vue';

const { resolved } = useLocaleManager();
const ilingoLocale = injectLocale();
watch(resolved, (l) => { ilingoLocale.value = l; }, { immediate: true });
```

> Drive `@ilingo/vue`'s reactive ref (`injectLocale().value = l`), **not**
> the core `ilingo.setLocale()` — the Vue adapter tracks the ref, so
> assigning it is what re-renders translations.

Declare [`supported`](#restricting-to-supported-locales) with the locales
your translations cover, so `resolved` never names a language the i18n
library can't render. With it set, `@ilingo/vuecs`'s `syncLocale(app)`
needs no custom `match` — the value it receives is already one of your
supported locales.

## Translating built-in labels

Some components render text that no prop or slot sets: the
`Increase` / `Decrease` labels of `<VCFormNumber>`, the pin-input and
slider labels, the stepper's live announcement (`Step 2 of 3`), the
toast region labels. That text comes
from reka-ui. Translate it with the `translations` config key, keyed by
reka-ui's message keys. A `{name}` placeholder is replaced by that
value; a function receives the values:

```ts
app.use(vuecs, {
    config: {
        translations: {
            numberFieldIncrement: 'Erhöhen',
            numberFieldDecrement: 'Verringern',
            stepperAnnouncement: 'Schritt {step} von {total}',
            toastViewportLabel: ({ hotkey }) => `Benachrichtigungen (${hotkey})`,
        },
    },
});
```

Keys you leave out fall back to the translations of a reka-ui
`ConfigProvider` you rendered above, then to the built-in English text (the full list is
reka-ui's `defaultTranslations` export). Text vuecs owns is localized
through [behavioral defaults](/guide/behavioral-defaults) instead —
`<VCPagination>`'s labels, for example, so the `pagination*` keys are
not read. `translations` accepts a
`MaybeRef` like every config key, so pass a computed that your i18n
library (ilingo, vue-i18n) recomputes on a locale change — the same
locale `@ilingo/vuecs`'s `syncLocale(app)` keeps in step with vuecs — or
scope it to a subtree with
`<VCConfigProvider :config="{ translations }">`. A label set on the
component itself (an `aria-label`, `<VCStepper :announce>`) still wins.

Keys and message values are typed from reka-ui, so a misspelled key or
a function with the wrong parameters fails to compile.

While no translations are set, components render exactly as before. Once
some are, each affected component renders reka-ui's `ConfigProvider`
around its parts and passes through the `dir`, `locale` and `nonce` of
any `ConfigProvider` you rendered above it. A component keeps that
provider once it has one, so swapping or clearing translations later
never remounts it. If your translations arrive after the first render,
set `translations` to `{}` up front: otherwise the components mounted
before they arrive remount once.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `initial` | `string \| 'auto'` | `'auto'` | Initial source; also the target `reset()` returns to |
| `fallback` | `string` | `'en-US'` | Concrete tag used when `'auto'` and no navigator language (or, with `supported`, nothing matches); matched against `supported` too |
| `supported` | `readonly string[]` | — | Locales the app supports; the resolved value is always one of them (see [above](#restricting-to-supported-locales)) |
| `navigatorLanguage` | `Ref<string \| readonly string[] \| undefined>` | `navigator.language` (`navigator.languages` with `supported`) | Browser-language source for `'auto'` — a tag or an ordered preference list; inject one for SSR |
| `persist` | `boolean` | `true` | Persist the source to localStorage |
| `storageKey` | `string` | `'vc-locale'` | localStorage key when `persist` is on |
| `syncLang` | `boolean` | `true` | Mirror the resolved locale onto `<html lang>` |

## Building block

`bindLocale(source, options)` is the lower-level primitive (parallels
`bindColorMode` from `@vuecs/design`). Pass it any `Ref<LocaleSource>` —
for example a cookie-backed ref for SSR-aware persistence — and it returns
the same `{ source, resolved, isAuto, set, reset }` surface without the
plugin's storage or config bridge.

## See also

- [Timeago](/components/timeago) — consumes the active locale
- [Dark mode](/getting-started/dark-mode) — the color-mode analog
