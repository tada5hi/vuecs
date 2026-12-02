<script lang="ts">
import { defineComponent, h, mergeProps } from 'vue';
import type {
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNodeChild,
} from 'vue';
import {
    isMeaningfulSlotContent,
    themableProps,
    useComponentDefaults,
    useComponentTheme,
} from '@vuecs/core';
import { descriptionListThemeDefaults } from './theme';
import type {
    DescriptionListDefaults,
    DescriptionListItem,
    DescriptionListSlots,
    DescriptionListThemeClasses,
} from './types';

const descriptionListProps = {
    /** The label / value pairs, in order. Items with `hidden: true` are skipped. */
    items: { type: Array as PropType<DescriptionListItem[]>, default: () => [] },
    /** Minimum grid column width (any CSS length), so separate lists line up. Feeds `--vc-description-list-min-column-width`. */
    minColumnWidth: { type: String, default: undefined },
    /** Text shown for an empty value. Falls back to the `descriptionList.placeholder` behavioral default (`–`). */
    placeholder: { type: String, default: undefined },
    ...themableProps<DescriptionListThemeClasses>(),
};

export type DescriptionListProps = ExtractPublicPropTypes<typeof descriptionListProps>;

const descriptionListBehavioralDefaults: DescriptionListDefaults = { placeholder: '–' };

const isEmptyValue = (value: DescriptionListItem['value']) => value === undefined || value === null || value === '';

/**
 * `<VCDescriptionList>` — read-only label / value pairs as a semantic
 * `<dl>`, laid out in an auto-fill grid. One `<div>` wraps each
 * `<dt>` / `<dd>` pair so a pair never splits across columns.
 */
export default defineComponent({
    name: 'VCDescriptionList',
    inheritAttrs: false,
    props: descriptionListProps,
    slots: Object as SlotsType<DescriptionListSlots>,
    setup(props, { attrs, slots }) {
        const theme = useComponentTheme('descriptionList', props, descriptionListThemeDefaults);
        const defaults = useComponentDefaults('descriptionList', props, descriptionListBehavioralDefaults);

        return () => {
            const classes = theme.value;
            const { placeholder } = defaults.value;

            const pairs = props.items
                .filter((item) => !item.hidden)
                .map((item) => {
                    const labelSlot = slots[`label-${item.key}`]?.({ item, label: item.label });
                    const valueSlot = slots[`value-${item.key}`]?.({
                        item,
                        value: item.value,
                        placeholder,
                    });

                    let valueContent: VNodeChild;

                    if (isMeaningfulSlotContent(valueSlot)) {
                        valueContent = valueSlot;
                    } else if (isEmptyValue(item.value)) {
                        valueContent = placeholder;
                    } else {
                        valueContent = String(item.value);
                    }

                    return h('div', { key: item.key, class: classes.item || undefined }, [
                        h(
                            'dt',
                            { class: classes.term || undefined },
                            isMeaningfulSlotContent(labelSlot) ? labelSlot : item.label,
                        ),
                        h('dd', { class: classes.description || undefined }, valueContent as string),
                    ]);
                });

            return h('dl', mergeProps(attrs, {
                class: classes.root || undefined,
                style: props.minColumnWidth ?
                    { '--vc-description-list-min-column-width': props.minColumnWidth } :
                    undefined,
            }), pairs);
        };
    },
});
</script>
