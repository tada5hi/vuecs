<script lang="ts">
import { useComponentDefaults, useComponentTheme } from '@vuecs/core';
import type { ComponentThemeDefinition, ThemeClassesOverride, VariantValues } from '@vuecs/core';
import { VCIcon } from '@vuecs/icon';
import {
    PaginationEllipsis,
    PaginationFirst,
    PaginationLast,
    PaginationList,
    PaginationListItem,
    PaginationNext,
    PaginationPrev,
    PaginationRoot,
} from 'reka-ui';
import {
    computed,
    defineComponent,
    nextTick,
    watch,
} from 'vue';
import type { Component, ExtractPublicPropTypes, PropType } from 'vue';
import type {
    PaginationDefaults,
    PaginationMeta,
    PaginationState,
    PaginationThemeClasses,
} from './types';
import {
    calculateOffset,
    calculatePage,
    calculatePagesTotal,
} from './utils';

const paginationProps = {
    /** Total number of items to paginate. Forwarded to Reka `total`. */
    total: { type: Number, default: 0 },
    /** Items per page. Vuecs convention: semantic rename of Reka `itemsPerPage`; mapped via `limit || 1`. */
    limit: { type: Number, default: 0 },
    /** Current offset (item index). Vuecs internal — drives computed currentPage; not a Reka prop. */
    offset: { type: Number, default: 0 },
    /** Disable interaction and emission. Vuecs convention: semantic rename of Reka `disabled`. */
    busy: { type: Boolean, default: false },
    /** Root element / component to render as. Vuecs convention: defaults to `ul` (overrides Reka's `nav`) for list-style markup. */
    as: { type: [String, Object, Function] as PropType<string | Component>, default: 'ul' },
    /** Per-item element / component to render as. Drives `<component :is>`; no Reka equivalent. */
    itemAs: { type: [String, Object, Function] as PropType<string | Component>, default: 'li' },
    /** @deprecated Use `as` instead. Non-breaking alias — takes precedence over `as` when set. */
    tag: { type: [String, Object, Function] as PropType<string | Component>, default: undefined },
    /** @deprecated Use `itemAs` instead. Non-breaking alias — takes precedence over `itemAs` when set. */
    itemTag: { type: [String, Object, Function] as PropType<string | Component>, default: undefined },
    /** Theme slot-class overrides. Vuecs theme concern, never forwarded to Reka. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<PaginationThemeClasses>>, default: undefined },
    /** Theme variant values. Vuecs theme concern, never forwarded to Reka. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
    /** When true, edge controls are unrendered (vs rendered-disabled) at page boundaries. Does not apply to `busy`. */
    hideDisabled: { type: Boolean, default: true },
    /**
     * Forces the resolved label string (First / Previous / Next / Last)
     * to render as visible text next to each edge button.
     *
     * When `false` (default), the per-button behaviour depends on
     * whether an icon resolves for that button:
     * - icon configured (via `firstIcon` / `prevIcon` / … or an icon
     *   preset) → icon-only, no visible label;
     * - no icon → falls back to the resolved label so the button
     *   isn't empty.
     *
     * Set `withText: true` to render text alongside the icon. The
     * resolved label is also bound as each button's `aria-label`, so
     * icon-only buttons keep a (localizable) accessible name either
     * way; a label resolved to `''` falls back to Reka's English
     * `aria-label` ("First Page" etc.). No effect on a button when a
     * named slot (`#first`, `#prev`, `#next`, `#last`) replaces its
     * content.
     */
    withText: { type: Boolean, default: false },
    /**
     * Number of sibling page items on either side of the current
     * page in the rendered range. Forwarded to Reka `siblingCount`.
     */
    siblingCount: { type: Number, default: 1 },
    /** When true, renders First / Last edge buttons. Forwarded to Reka `showEdges`. */
    showEdges: { type: Boolean, default: true },
    /**
     * When true, an `offset` past the last page (e.g. after `total` shrinks)
     * emits one `load` for the last valid page. Forwarded to Reka `clampPage`.
     * A correction that arrives while `busy` is held and emitted once `busy`
     * ends, if the `offset` is still out of range. Keep the previous `total`
     * while loading: an interim smaller (non-zero) `total` triggers a
     * correction. A `total` of `0` never does.
     */
    clampPage: { type: Boolean, default: false },
    /** Icon name (Iconify format) for the First button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    firstIcon: { type: String, default: undefined },
    /** Icon name (Iconify format) for the Previous button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    prevIcon: { type: String, default: undefined },
    /** Icon name (Iconify format) for the Next button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    nextIcon: { type: String, default: undefined },
    /** Icon name (Iconify format) for the Last button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    lastIcon: { type: String, default: undefined },
    /** Text label for the First button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    firstLabel: { type: String, default: undefined },
    /** Text label for the Previous button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    prevLabel: { type: String, default: undefined },
    /** Text label for the Next button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    nextLabel: { type: String, default: undefined },
    /** Text label for the Last button. `undefined` falls through to the DefaultsManager; `''` suppresses. */
    lastLabel: { type: String, default: undefined },
    /**
     * Builds each page button's accessible name (`aria-label`), e.g.
     * `(page) => \`Seite ${page}\``. `undefined` falls through to the DefaultsManager;
     * `null` keeps Reka's English `Page N`.
     */
    pageLabel: { type: Function as PropType<(page: number) => string>, default: undefined },
    /**
     * Accessible name of the root when it renders as `<nav>`. `undefined` falls through to the
     * DefaultsManager; `''` keeps Reka's English `pagination`. An `aria-label` attr still wins.
     */
    label: { type: String, default: undefined },
    /**
     * Page state from `usePaginationState`. When set, offset and limit are read
     * from it (over the `offset` / `limit` props) and a page change is written to it.
     */
    state: { type: Object as PropType<PaginationState>, default: undefined },
};

export type PaginationProps = ExtractPublicPropTypes<typeof paginationProps>;

const behavioralDefaults: PaginationDefaults = {
    firstIcon: '',
    prevIcon: '',
    nextIcon: '',
    lastIcon: '',
    firstLabel: 'First',
    prevLabel: 'Previous',
    nextLabel: 'Next',
    lastLabel: 'Last',
    pageLabel: (page: number) => `Page ${page}`,
    label: 'Pagination',
};

export const paginationThemeDefaults: ComponentThemeDefinition<PaginationThemeClasses> = {
    classes: {
        root: 'vc-pagination',
        item: 'vc-pagination-item',
        link: 'vc-pagination-link',
        linkActive: 'active',
        ellipsis: 'vc-pagination-ellipsis',
    },
};

export default defineComponent({
    name: 'VCPagination',
    components: {
        PaginationEllipsis,
        PaginationFirst,
        PaginationLast,
        PaginationList,
        PaginationListItem,
        PaginationNext,
        PaginationPrev,
        PaginationRoot,
        VCIcon,
    },
    props: paginationProps,
    emits: ['load'],
    setup(props, { emit }) {
        const theme = useComponentTheme('pagination', props, paginationThemeDefaults);

        const defaults = useComponentDefaults('pagination', props, behavioralDefaults);

        // Guard against unrealistically-small `limit` values. The
        // previous `limit || 1` mapping forwarded `1` to Reka when
        // limit was 0/negative — Reka then computes
        // `Math.ceil(total / 1) = total` pages and renders every
        // page item, which is a render-time loop spike for moderate
        // totals. Clamp to a sane floor of 1 when `limit` is unset
        // or non-positive. ALL internal math + emitted-meta paths
        // read from this normalized value so rendered pagination
        // and the `load` event payload stay consistent.
        const limit = computed(() => (props.state ? props.state.limit.value : props.limit));
        const offset = computed(() => (props.state ? props.state.offset.value : props.offset));

        const effectiveLimit = computed(() => (
            limit.value && limit.value > 0 ? limit.value : Math.max(props.total, 1)
        ));

        const currentPage = computed(() => (
            props.total > 0 ?
                calculatePage({ limit: effectiveLimit.value, offset: offset.value }) :
                1
        ));

        const pageCount = computed(() => (
            props.total > 0 ?
                calculatePagesTotal({ limit: effectiveLimit.value, total: props.total }) :
                1
        ));

        const showStartControls = computed(() => !props.hideDisabled || currentPage.value > 1);
        const showEndControls = computed(() => !props.hideDisabled || currentPage.value < pageCount.value);

        // `tag` / `itemTag` are deprecated aliases that win over `as` /
        // `itemAs` when explicitly set (#1642).
        const renderAs = computed(() => props.tag ?? props.as);
        const renderItemAs = computed(() => props.itemTag ?? props.itemAs);

        const pageItemClass = (active: boolean): string | undefined => {
            const parts: string[] = [];

            if (theme.value.link) {
                parts.push(theme.value.link);
            }

            if (active && theme.value.linkActive) {
                parts.push(theme.value.linkActive);
            }

            return parts.length ? parts.join(' ') : undefined;
        };

        const ellipsisClass = computed<string | undefined>(() => {
            const parts: string[] = [];

            if (theme.value.link) {
                parts.push(theme.value.link);
            }

            if (theme.value.ellipsis) {
                parts.push(theme.value.ellipsis);
            }

            return parts.length ? parts.join(' ') : undefined;
        });

        // Edge-button accessible name. The key must be OMITTED (not set
        // to `undefined`) when the label resolves to `''`: fall-through
        // attrs are merged over Reka's own `aria-label="First Page"`, and
        // an explicit `undefined` would strip it instead of falling back.
        const ariaLabelAttrs = (label: string | undefined): Record<string, string> => (
            label ? { 'aria-label': label } : {}
        );

        // A non-function `pageLabel` (e.g. an explicit `null`, which the
        // defaults resolver keeps) leaves Reka's English `Page N` in place.
        const pageAriaLabel = (page: number): string | undefined => (
            typeof defaults.value.pageLabel === 'function' ? defaults.value.pageLabel(page) : undefined
        );

        // A clamp correction Reka emits while `busy` is remembered instead
        // of dropped: Reka emits it only once, so it would otherwise be lost
        // when `busy` ends without a further page-count change.
        let pendingClamp = false;
        const isOutOfRange = () => props.clampPage && currentPage.value > pageCount.value;

        const onPageUpdate = (newPage: number) => {
            if (props.busy) {
                if (isOutOfRange()) {
                    pendingClamp = true;
                }

                return;
            }

            if (newPage === currentPage.value) {
                return;
            }

            pendingClamp = false;

            const meta: PaginationMeta = {
                page: newPage,
                offset: calculateOffset({ page: newPage, limit: effectiveLimit.value }),
                limit: effectiveLimit.value,
                total: pageCount.value,
            };

            props.state?.set(newPage);

            emit('load', meta);
        };

        // Deferred to `nextTick`: when `busy` ends in the same flush as a
        // page-count change, Reka emits the correction itself (clearing
        // `pendingClamp`) and this must not emit it a second time.
        watch(() => props.busy, (busy) => {
            if (busy || !pendingClamp) {
                return;
            }

            nextTick(() => {
                if (!pendingClamp || props.busy) {
                    return;
                }

                pendingClamp = false;

                if (isOutOfRange()) {
                    onPageUpdate(pageCount.value);
                }
            });
        });

        // Mirrors Reka's own condition: it only names the root when it renders as `<nav>`.
        const rootAriaLabelAttrs = computed(() => (
            renderAs.value === 'nav' ? ariaLabelAttrs(defaults.value.label) : {}
        ));

        return {
            rootAriaLabelAttrs,
            theme,
            defaults,
            currentPage,
            effectiveLimit,
            showStartControls,
            showEndControls,
            pageItemClass,
            ellipsisClass,
            ariaLabelAttrs,
            pageAriaLabel,
            onPageUpdate,
            renderAs,
            renderItemAs,
        };
    },
});
</script>

<template>
    <PaginationRoot
        v-bind="rootAriaLabelAttrs"
        :as="renderAs"
        :total="total"
        :items-per-page="effectiveLimit"
        :sibling-count="siblingCount"
        :show-edges="showEdges"
        :clamp-page="clampPage"
        :page="currentPage"
        :disabled="busy"
        :class="theme.root || undefined"
        @update:page="onPageUpdate"
    >
        <template #default="{ page: rekaPage }">
            <component
                :is="renderItemAs"
                v-if="showStartControls"
                :class="theme.item || undefined"
            >
                <PaginationFirst
                    :class="theme.link || undefined"
                    v-bind="ariaLabelAttrs(defaults.firstLabel)"
                >
                    <!-- Native slot fallback: Vue treats an empty
                         consumer `#first` slot as no-content (only
                         comment vnodes / empty array) and renders the
                         fallback, suppressing Reka's
                         `<slot>First page</slot>` even when a consumer
                         passes `<template #first></template>`. -->
                    <slot name="first">
                        <VCIcon
                            v-if="defaults.firstIcon"
                            :name="defaults.firstIcon"
                        />
                        <!-- Label shows when either `withText` is forced
                             on OR no icon resolved (text fallback so the
                             button isn't visually empty). -->
                        <span v-if="(withText || !defaults.firstIcon) && defaults.firstLabel">{{ defaults.firstLabel }}</span>
                        <!-- Placeholder fills Reka's default slot when
                             both icon and label are suppressed, so Reka's
                             `<slot>First page</slot>` fallback doesn't
                             leak into the DOM. Reka's
                             `aria-label="First Page"` (used when the
                             label resolves to `''`) keeps the button
                             accessible. -->
                        <span
                            v-if="!defaults.firstIcon && !defaults.firstLabel"
                            aria-hidden="true"
                        />
                    </slot>
                </PaginationFirst>
            </component>
            <component
                :is="renderItemAs"
                v-if="showStartControls"
                :class="theme.item || undefined"
            >
                <PaginationPrev
                    :class="theme.link || undefined"
                    v-bind="ariaLabelAttrs(defaults.prevLabel)"
                >
                    <slot name="prev">
                        <VCIcon
                            v-if="defaults.prevIcon"
                            :name="defaults.prevIcon"
                        />
                        <span v-if="(withText || !defaults.prevIcon) && defaults.prevLabel">{{ defaults.prevLabel }}</span>
                        <span
                            v-if="!defaults.prevIcon && !defaults.prevLabel"
                            aria-hidden="true"
                        />
                    </slot>
                </PaginationPrev>
            </component>
            <PaginationList
                v-slot="{ items }"
                as-child
            >
                <!-- One consistent root element (the itemTag) per
                     iteration. Switching between PaginationListItem and
                     PaginationEllipsis at the OUTER level (v-if/v-else on
                     the wrapper component) interacts badly with reka-ui's
                     Slot: Slot clones the "first non-comment child" and
                     when that child's type changes between renders Vue's
                     reconciliation can leak stale DOM from the previous
                     branch (reproducible by jumping page 1 → last page
                     and seeing duplicate page numbers). Keeping the
                     wrapper uniform and switching INSIDE keeps Slot
                     stable.

                     Stable per-item key: page items key by their value
                     (so "page 5" follows the same DOM node across renders
                     even when the visible window shifts); ellipses key by
                     iteration index (no stable identity). -->
                <component
                    :is="renderItemAs"
                    v-for="(item, idx) in items"
                    :key="item.type === 'page' ? `p${item.value}` : `e${idx}`"
                    :class="theme.item || undefined"
                >
                    <PaginationListItem
                        v-if="item.type === 'page'"
                        :value="item.value"
                        :class="pageItemClass(item.value === rekaPage)"
                        v-bind="ariaLabelAttrs(pageAriaLabel(item.value))"
                    >
                        {{ item.value }}
                    </PaginationListItem>
                    <!-- Compose link + ellipsis classes so the ellipsis
                         inherits the button's size/border/spacing while
                         theme.ellipsis carries any ellipsis-specific
                         overrides (e.g. muted text, no hover). -->
                    <PaginationEllipsis
                        v-else
                        :class="ellipsisClass"
                    />
                </component>
            </PaginationList>
            <component
                :is="renderItemAs"
                v-if="showEndControls"
                :class="theme.item || undefined"
            >
                <PaginationNext
                    :class="theme.link || undefined"
                    v-bind="ariaLabelAttrs(defaults.nextLabel)"
                >
                    <slot name="next">
                        <VCIcon
                            v-if="defaults.nextIcon"
                            :name="defaults.nextIcon"
                        />
                        <span v-if="(withText || !defaults.nextIcon) && defaults.nextLabel">{{ defaults.nextLabel }}</span>
                        <span
                            v-if="!defaults.nextIcon && !defaults.nextLabel"
                            aria-hidden="true"
                        />
                    </slot>
                </PaginationNext>
            </component>
            <component
                :is="renderItemAs"
                v-if="showEndControls"
                :class="theme.item || undefined"
            >
                <PaginationLast
                    :class="theme.link || undefined"
                    v-bind="ariaLabelAttrs(defaults.lastLabel)"
                >
                    <slot name="last">
                        <VCIcon
                            v-if="defaults.lastIcon"
                            :name="defaults.lastIcon"
                        />
                        <span v-if="(withText || !defaults.lastIcon) && defaults.lastLabel">{{ defaults.lastLabel }}</span>
                        <span
                            v-if="!defaults.lastIcon && !defaults.lastLabel"
                            aria-hidden="true"
                        />
                    </slot>
                </PaginationLast>
            </component>
        </template>
    </PaginationRoot>
</template>
