# Components

vuecs ships its components across separate packages — install only what you use. Each package is also a Vue plugin (`app.use(formControls)`) for global registration.

## @vuecs/assignments

| Component | Notes |
|-----------|-------|
| [Assignments](/components/assignments) | Assigned rows of a many-to-many relation (search, sort, pages, Remove) + `VCAssignDialog` to assign candidates; backend-agnostic through an adapter, generic over row and candidate |

## @vuecs/button

| Component | Notes |
|-----------|-------|
| [Button](/components/button) | General-purpose button with color/variant/size and a `useSubmitButton()` create-update helper |

## @vuecs/countdown

| Component | Notes |
|-----------|-------|
| [Countdown](/components/countdown) | Timer countdown with typed slot props |

## @vuecs/elements

| Component | Notes |
|-----------|-------|
| [Alert](/components/alert) | Persistent banner — color × variant × size matrix; severity-derived ARIA role; auto-resolved leading icon |
| [AspectRatio](/components/aspect-ratio) | Responsive media container that maintains a width / height ratio (Reka primitive) |
| [Avatar](/components/avatar) | Image with graceful fallback (initials, icon, slot) — Reka primitive |
| [Badge](/components/badge) | Status pill — `solid` / `soft` / `outline` × semantic color matrix |
| [Card](/components/card) | Compound surface — `<VCCard>` outer + Header / Title / Description / Body / Footer parts; variant + padding via context |
| [Collapse](/components/collapse) | Reka `Collapsible` wrapper — `v-model:open`, auto-chevron, height transition; composes with Alert for dismiss animation |
| [DescriptionList](/components/description-list) | Read-only label / value pairs — semantic `<dl>`, auto-fill grid with a shared `minColumnWidth`, `value-<key>` / `label-<key>` slots |
| [EmptyState](/components/empty-state) | Dashed placeholder card for an empty collection or a no-results search — `empty` / `noResults` variant, i18n-able default copy, `action` emit |
| [Separator](/components/separator) | Horizontal / vertical divider with proper ARIA (Reka primitive) |
| [StatCard](/components/stat-card) | Dashboard tile — label, figure, subtitle + a `#timestamp` slot; `as` renders the whole tile as a link (`VCLink`, `RouterLink`, `<a>`) |
| [Tag](/components/tag) | Removable, value-bound chip + `<VCTags>` list helper |
| [VisuallyHidden](/components/visually-hidden) | Screen-reader-only content (Reka primitive) |

## @vuecs/filters

| Component | Notes |
|-----------|-------|
| [Filters](/components/filters) | Filter layout, panel, field, search, select and segmented choice, plus `useFilterState` over a memory or route-query store |

## @vuecs/forms

| Component | Notes |
|-----------|-------|
| [FormInput](/components/form-input) | Text input with optional debounce |
| [FormNumber](/components/form-number) | Typed numeric input with steppers (Reka primitive) |
| [FormPin](/components/form-pin) | PIN / OTP input (Reka primitive) |
| [FormTextarea](/components/form-textarea) | Multi-line text input |
| [FormSelect](/components/form-select) | Dropdown select with `FormOption` shape + grouping |
| [FormSelectSearch](/components/form-select-search) | Searchable select for long option lists |
| [FormCheckbox](/components/form-checkbox) | Checkbox + group (Reka primitive); supports tri-state |
| [FormSwitch](/components/form-switch) | Toggle switch (Reka primitive) |
| [FormSection](/components/form-section) | Titled field group with container-query layout + `VCFormSwitchRow` for boolean settings |
| [FormRadio](/components/form-radio) | Radio + group with single v-model (Reka primitive) |
| [FormSlider](/components/form-slider) | Single-thumb or range slider; thumb count derives from v-model shape |
| [FormTags](/components/form-tags) | Multi-value chip input (Reka primitive) |
| [FormDateRange](/components/form-date-range) | From/to date pair with presets + query-bound helpers |

## @vuecs/gravatar

| Component | Notes |
|-----------|-------|
| [Gravatar](/components/gravatar) | Gravatar avatar from email address |

## @vuecs/icon

| Component | Notes |
|-----------|-------|
| [Icon](/components/icon) | Iconify-backed icon component used by `VCButton`, `VCPagination`, … |

## @vuecs/link

| Component | Notes |
|-----------|-------|
| [Link](/components/link) | Router-aware anchor (vue-router / nuxt) |

## @vuecs/list

| Component | Notes |
|-----------|-------|
| [List](/components/list) | Compound list (List/Header/Body/Item/Footer/Loading/NoMore) + `useList()` |

## @vuecs/locale

| Composable | Notes |
|-----------|-------|
| [Locale](/components/locale) | Browser-language-aware, resettable locale source — `useLocaleManager()` + `useLocale()`; bridges into core config |

## @vuecs/navigation

| Component | Notes |
|-----------|-------|
| [Breadcrumb](/components/breadcrumb) | Hierarchical trail — `:items` driver / manual compound / registry-derived, ellipsis collapse, push/pop manager + dynamic-`/:id` leaf override |
| [Navigation](/components/navigation) | Multi-level nav with router integration |
| [Stepper](/components/stepper) | Multi-step wizard / checkout / onboarding navigator (Reka primitive) |

## @vuecs/overlays

| Component | Notes |
|-----------|-------|
| [Modal](/components/modal) | Compound dialog (`VCModal*` parts) + `useModal()` view-stack composable |
| [AlertDialog](/components/alert-dialog) | `role="alertdialog"` confirmation compound + imperative `useAlertDialog()` → `Promise<boolean>` |
| [Popover](/components/popover) | Floating panel anchored to a trigger (floating-ui positioning) |
| [HoverCard](/components/hover-card) | Hover-triggered floating panel with grace-area handling |
| [Tooltip](/components/tooltip) | Hover/focus text bubble; app-level `<VCTooltipProvider>` for delays |
| [Toast](/components/toast) | Transient notifications via shared `useToast()` queue; auto-dismiss, swipe-to-close, action button |
| [DropdownMenu](/components/dropdown-menu) | Click-triggered action menu with arrow/typeahead navigation |
| [ContextMenu](/components/context-menu) | Right-click menu (same shape as DropdownMenu, cursor-anchored) |
| [Drawer](/components/drawer) | Side sheet docked to the right or left edge (`VCDrawer`), built on the dialog primitives |
| [Presence](/components/presence) | Low-level exit-animation wrapper (`<VCPresence>`) for custom non-Reka panels |

## @vuecs/pagination

| Component | Notes |
|-----------|-------|
| [Pagination](/components/pagination) | Offset/limit page navigation |

## @vuecs/table

| Component | Notes |
|-----------|-------|
| [Table](/components/table) | Compound table — `<VCTable>` + 8 parts (Header / Body / Footer / Row / Cell / HeadCell / Empty / Loading) with a `:columns :data` driver, controlled sort, row-meta variants, and opt-in row keyboard nav |

## @vuecs/table-card

| Component | Notes |
|-----------|-------|
| [TableCard](/components/table-card) | Card frame around a table — title, search, actions, pagination, `#aside`, and an empty / no-results state that replaces the table; generic over the row type |

## @vuecs/timeago

| Component | Notes |
|-----------|-------|
| [Timeago](/components/timeago) | Relative time display |

## @vuecs/tree

| Component | Notes |
|-----------|-------|
| [Tree](/components/tree) | Tree view that selects rather than navigates — key-based `v-model:selection`, controlled expansion, cascade + indeterminate, lazy children, `parseTreePaths()` |

## Conventions across components

- Every component takes `themeClass` (slot class overrides) and `themeVariant` (variant values) — see [Theme System](/guide/theme-system).
- Components use TypeScript render functions (`defineComponent` + `h()`) — there are no `.vue` SFCs to compile in most packages, except `form-controls`.
- Slot props are typed and exported per component — `ListItemSlotProps`, `NavItemLinkSlotProps`, `CountdownSlotProps`, etc.
