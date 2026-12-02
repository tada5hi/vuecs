<script lang="ts">
import { defineComponent, h, mergeProps } from 'vue';
import type {
    Component,
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNode,
    VNodeChild,
} from 'vue';
import {
    isMeaningfulSlotContent,
    themableProps,
    useComponentDefaults,
    useComponentTheme,
} from '@vuecs/core';
import type { UseComponentThemeProps } from '@vuecs/core';
import { VCLink } from '@vuecs/link';
import { VCTimeago } from '@vuecs/timeago';
import { statCardThemeDefaults } from './theme';
import type {
    StatCardDefaults,
    StatCardSlots,
    StatCardThemeClasses,
    StatCardValue,
} from './types';

const statCardProps = {
    /** Small heading above the figure. Replaced by the `#label` slot. */
    label: { type: String, default: undefined },
    /** The figure. `undefined` / `null` render the `placeholder`. Replaced by the `#value` slot. */
    value: { type: [Number, String] as PropType<StatCardValue>, default: undefined },
    /** Text shown for an absent `value`. Falls back to the `statCard.placeholder` behavioral default (`–`). */
    placeholder: { type: String, default: undefined },
    /** One truncated line under the figure. Replaced by the `#subtitle` slot. */
    subtitle: { type: String, default: undefined },
    /** Rendered after the subtitle as a relative time through `<VCTimeago>`. */
    timestamp: { type: [String, Date, Number] as PropType<string | Date | number>, default: undefined },
    /** Route target. When set, the card root renders through `<VCLink>` and the theme variant `interactive` is `true`. */
    to: { type: [String, Object] as PropType<string | Record<string, unknown>>, default: undefined },
    /** Element tag or component to render as the root when no `to` is set. */
    as: { type: [String, Object, Function] as PropType<string | Component>, default: 'div' },
    ...themableProps<StatCardThemeClasses>(),
};

export type StatCardProps = ExtractPublicPropTypes<typeof statCardProps>;

const statCardBehavioralDefaults: StatCardDefaults = { placeholder: '–' };

/**
 * `<VCStatCard>` — dashboard / overview tile: a label, a big figure, an
 * optional subtitle with a relative time, and (with `to`) the whole tile
 * linking somewhere through `<VCLink>`.
 */
export default defineComponent({
    name: 'VCStatCard',
    inheritAttrs: false,
    props: statCardProps,
    slots: Object as SlotsType<StatCardSlots>,
    setup(props, { attrs, slots }) {
        const themeProps: UseComponentThemeProps<StatCardThemeClasses> = {
            get themeClass() {
                return props.themeClass;
            },
            get themeVariant() {
                return { interactive: !!props.to, ...(props.themeVariant ?? {}) };
            },
        };
        const theme = useComponentTheme('statCard', themeProps, statCardThemeDefaults);
        const defaults = useComponentDefaults('statCard', props, statCardBehavioralDefaults);

        return () => {
            const classes = theme.value;

            let labelNode: VNode | null = null;
            const labelSlot = slots.label?.({ label: props.label });

            if (isMeaningfulSlotContent(labelSlot)) {
                labelNode = h('div', { class: classes.label || undefined }, labelSlot);
            } else if (props.label) {
                labelNode = h('div', { class: classes.label || undefined }, props.label);
            }

            const { placeholder } = defaults.value;
            const valueSlot = slots.value?.({ value: props.value, placeholder });
            let valueContent: VNodeChild;

            if (isMeaningfulSlotContent(valueSlot)) {
                valueContent = valueSlot;
            } else if (props.value === undefined || props.value === null) {
                valueContent = placeholder;
            } else {
                valueContent = String(props.value);
            }

            const valueNode = h('div', { class: classes.value || undefined }, valueContent as VNode[] | string);

            let subtitleTextNode: VNode | null = null;
            const subtitleSlot = slots.subtitle?.({ subtitle: props.subtitle });

            if (isMeaningfulSlotContent(subtitleSlot)) {
                subtitleTextNode = h('span', { class: classes.subtitleText || undefined }, subtitleSlot);
            } else if (props.subtitle) {
                subtitleTextNode = h('span', { class: classes.subtitleText || undefined }, props.subtitle);
            }

            let timestampNode: VNode | null = null;

            if (props.timestamp !== undefined && props.timestamp !== null && props.timestamp !== '') {
                timestampNode = h('span', { class: classes.timestamp || undefined }, [
                    h(VCTimeago, { datetime: props.timestamp }),
                ]);
            }

            let subtitleNode: VNode | null = null;

            if (subtitleTextNode || timestampNode) {
                subtitleNode = h('div', { class: classes.subtitle || undefined }, [subtitleTextNode, timestampNode]);
            }

            const children = [labelNode, valueNode, subtitleNode];
            const rootProps = mergeProps(attrs, { class: classes.root || undefined });

            if (props.to) {
                return h(VCLink, mergeProps(rootProps, { to: props.to }), { default: () => children });
            }

            return h(props.as, rootProps, children);
        };
    },
});
</script>
