# Atomic Elements

Atomic, presentation-only UI elements. Each component is small (≤150
LOC), wraps zero or one Reka primitive, ships its own theme key, and
has no relationships with other vuecs packages beyond `@vuecs/core` for
the theme system — except `VCStatCard`, which composes `VCLink`
(`@vuecs/link`) and `VCTimeago` (`@vuecs/timeago`), both Layer-0 peer
dependencies.

```text
@vuecs/elements/
  src/
    components/
      separator/        <- VCSeparator (Reka Separator) — horizontal/vertical, `decorative`
      tag/              <- VCTag (pure CSS) + VCTags (renders chips per items array)
      avatar/           <- VCAvatar (Reka AvatarRoot+Image+Fallback) — `src` + #fallback slot
      aspect-ratio/     <- VCAspectRatio (Reka AspectRatio) — `ratio` prop
      visually-hidden/  <- VCVisuallyHidden (Reka VisuallyHidden) — a11y label slot
      badge/            <- VCBadge (pure CSS) — solid/soft/outline × semantic-color matrix
      card/             <- VCCard + VCCardHeader / Title / Description / Body / Footer
                           Compound surface with provideCardContext() for padding inheritance
      alert/            <- VCAlert + VCAlertTitle / Description / Close
                           Pure-CSS persistent banner; consumer owns visibility (VCAlertClose only emits click).
                           Themes reserve the corner-close gutter only when `.vc-alert-close-icon` is
                           rendered (Tailwind `has-[…]`, Bootstrap bridge `:has()`) — keep that class
                           stable on VCAlertClose's corner form (#1770).
      collapse/         <- VCCollapse + VCCollapseTrigger / VCCollapseContent
                           Reka Collapsible wrapper with auto-chevron + height animation
      empty-state/      <- VCEmptyState (pure CSS) — `empty` / `noResults` variant (also a theme variant).
                           Collection-page composites (#1783) bind its prop / `action` emit / slot names (#1780).
                           `noResults` copy comes from `useComponentDefaults('emptyState')`; `empty` has none.
      stat-card/        <- VCStatCard (pure CSS) — label / value / subtitle + VCTimeago timestamp.
                           `to` renders the root through VCLink and folds `interactive: true` into
                           the theme variants (link hover state); `value` undefined/null -> placeholder
                           (`statCard.placeholder` default, `–`).
      description-list/ <- VCDescriptionList (pure CSS) — `<dl>`, one `<div>` per `<dt>`/`<dd>` pair,
                           `value-<key>` / `label-<key>` slots, `hidden` items skipped; empty values ->
                           placeholder (`descriptionList.placeholder` default, `–`).
    vue.ts              <- GlobalComponents augmentation
    index.ts            <- install() (themes, defaults; registers all VC* components)
  assets/
    separator.css       <- structural defaults per element (sizing, layout)
    tag.css
    avatar.css
    aspect-ratio.css
    badge.css
    card.css            <- structural defaults for card + bands + title / description
    alert.css           <- alert flex layout + absolute corner-close positioning
    collapse.css        <- chevron rotation tied to [data-state="open"]
    empty-state.css     <- centered flex column + gap; themes own border / padding / action
    stat-card.css       <- column layout + one-line truncating subtitle; NO link color reset
                           (unlayered — would beat Tailwind's layered text color; themes reset it)
    description-list.css <- auto-fill grid; column minimum from --vc-description-list-min-column-width
                           (set by `minColumnWidth`, fallback 12rem)
```

### Card compound

A six-part compound for grouping related content into a bounded
panel: `<VCCard>` outer + optional `<VCCardHeader>` /
`<VCCardTitle>` / `<VCCardDescription>` / `<VCCardBody>` /
`<VCCardFooter>`. Pure-CSS, no Reka primitive needed — each part
is a thin themed wrapper over `reka-ui`'s `Primitive` (so the
`asChild` pattern works on every part for render-as-link cases).

Padding is set ONCE on `<VCCard padding="compact|normal|spacious">`
and propagates to every band via `provideCardContext()`. Children
read context via `useCardContext()` and merge it with their
per-instance `themeVariant` (per-instance wins). Per-band padding
overrides are still possible by passing `:theme-variant="{ padding:
'spacious' }"` on the specific band. The context bridge is
optional — children render bare when mounted outside `<VCCard>`
for unit tests / ad-hoc composition.

Theme entries ship in **all three** shipping themes
(`tailwind` / `bootstrap` / `bulma`). Variant axes:

- `card.variant`: `outline` / `soft` / `elevated` — border vs
  tinted bg vs shadow.
- `card.interactive`: hover + focus-within ring; pairs with
  `:as-child` + `<NuxtLink>` for whole-card link rows.
- `cardHeader.padding` / `cardBody.padding` / `cardFooter.padding`:
  `compact` / `normal` / `spacious`.

theme-bulma uses Bulma's `.box` as the host since Bulma's native
`.card` has a different structural ladder; gap-fill helpers in
`themes/bulma/assets/index.css` (`vc-card-outline`,
`vc-card-interactive`, header / body / footer separator borders)
paint the bands. theme-bootstrap maps directly onto `.card` /
`.card-header` / `.card-body` / `.card-footer`. theme-tailwind
emits design-token utilities (`bg-bg`, `border-border`, `text-fg`).

`<VCTag>` and `<VCBadge>` look similar but have distinct semantics:
**Tag** is a removable, value-bound chip (paired with `<VCFormTags>`
for read-only summaries); **Badge** is a static status indicator. They
deliberately stay separate components even though theme strings could
overlap.

`<VCFormTags>` does NOT compose `<VCTag>` internally — it's built on
Reka's `TagsInputItem` / `ItemText` / `ItemDelete` compound (which
provides keyboard handling + per-chip focus ring). Sharing visual style
between the two happens at the *theme* level (`formTags.item` and
`tag.root` in each theme entry), not via cross-package imports.

`TagItem` (the shape `<VCTags :items>` accepts) is structurally
compatible with `@vuecs/forms`' `FormOption` — same `value` / `label` /
`icon` / `disabled` keys — so the same array can drive a select and a
chip summary. The type is duplicated locally rather than imported to
keep `@vuecs/elements` free of cross-package deps.

Theme entries ship in **both** `@vuecs/theme-tailwind` and
`@vuecs/theme-bootstrap`. `badge.root` uses the variant system —
`size: 'sm'|'md'|'lg'` × `variant: 'solid'|'soft'|'outline'` ×
`color: <semantic>`. `compoundVariants` cover every cell of the
3 × 6 matrix in each theme so a `<VCBadge variant="soft" color="error">`
renders correctly in either ecosystem.
