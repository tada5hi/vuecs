<script lang="ts">
import { defineComponent, h } from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import type { VariantValues } from '@vuecs/core';
import { useComponentDefaults } from '@vuecs/core';
import type { FormOption } from '@vuecs/forms';
import { VCFormRadioGroup } from '@vuecs/forms';
import { FILTER_ANY_VALUE } from '../../constants';
import type { FilterChoiceDefaults } from './types';

const filterChoiceProps = {
    /** Selected value; `''` means "any". */
    modelValue: { type: String, default: '' },
    /** The selectable options; values are stringified. */
    options: { type: Array as PropType<FormOption[]>, required: true as const },
    /** Accessible name of the group. */
    label: { type: String, required: true as const },
    /** Label of the "any" option. Falls back to the `filterChoice` defaults (`Any`). */
    anyLabel: { type: String, default: undefined },
    /** Theme variant values forwarded to the radio group (`size` sizes the segmented buttons). */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FilterChoiceProps = ExtractPublicPropTypes<typeof filterChoiceProps>;

const filterChoiceBehavioralDefaults: FilterChoiceDefaults = { anyLabel: 'Any' };

/**
 * `<VCFilterChoice>`: a segmented "any / a / b" switch for a filter with few
 * values. "Any" travels as a sentinel inside the control and as `''` outside.
 */
export default defineComponent({
    name: 'VCFilterChoice',
    props: filterChoiceProps,
    emits: { 'update:modelValue': (value: string) => typeof value === 'string' },
    setup(props, { emit }) {
        const defaults = useComponentDefaults('filterChoice', props, filterChoiceBehavioralDefaults);

        return () => h(VCFormRadioGroup, {
            segmented: true,
            themeVariant: props.themeVariant,
            modelValue: props.modelValue || FILTER_ANY_VALUE,
            options: [
                { value: FILTER_ANY_VALUE, label: props.anyLabel ?? defaults.value.anyLabel },
                ...props.options.map((option) => ({ ...option, value: String(option.value) })),
            ],
            'aria-label': props.label,
            'onUpdate:modelValue': (next: unknown) => emit(
                'update:modelValue',
                next === FILTER_ANY_VALUE ? '' : String(next),
            ),
        });
    },
});
</script>
