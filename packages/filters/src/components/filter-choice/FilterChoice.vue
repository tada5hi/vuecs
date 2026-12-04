<script lang="ts">
import { defineComponent, h } from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import type { VariantValues } from '@vuecs/core';
import { useComponentDefaults } from '@vuecs/core';
import type { FormOption } from '@vuecs/forms';
import { VCFormCheckboxGroup, VCFormRadioGroup } from '@vuecs/forms';
import { FILTER_VALUE_SEPARATOR } from '../../constants';
import { resolveAnyValue, resolveFilterSelection, serializeFilterSelection } from '../../helpers';
import type { FilterChoiceDefaults } from './types';

const filterChoiceProps = {
    /** Selected value; `''` means "any". With `multiple`, the selected values joined by `separator`. */
    modelValue: { type: String, default: '' },
    /** The selectable options; values are stringified. */
    options: { type: Array as PropType<FormOption[]>, required: true as const },
    /** Accessible name of the group. */
    label: { type: String, required: true as const },
    /** Label of the "any" option. Falls back to the `filterChoice` defaults (`Any`). */
    anyLabel: { type: String, default: undefined },
    /** Let several options be selected at once (segmented toggle buttons instead of a radio group). */
    multiple: { type: Boolean, default: false },
    /**
     * With `multiple`: the separator between the selected values in the model.
     * A single character, which an option value must not contain; a longer
     * separator can't be told apart from the value next to it (`'a:'` and
     * `'b'` joined by `'::'` read back as `'a'` and `':b'`).
     */
    separator: {
        type: String,
        default: FILTER_VALUE_SEPARATOR,
        validator: (value: string) => value.length === 1,
    },
    /** Theme variant values forwarded to the radio / checkbox group (`size` sizes the segmented buttons). */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FilterChoiceProps = ExtractPublicPropTypes<typeof filterChoiceProps>;

const filterChoiceBehavioralDefaults: FilterChoiceDefaults = { anyLabel: 'Any' };

/**
 * `<VCFilterChoice>`: a segmented "any / a / b" switch for a filter with few
 * values. "Any" travels as a sentinel inside the control and as `''` outside.
 * With `multiple`, the segments toggle and the model joins the selected values.
 */
export default defineComponent({
    name: 'VCFilterChoice',
    props: filterChoiceProps,
    emits: { 'update:modelValue': (value: string) => typeof value === 'string' },
    setup(props, { emit }) {
        const defaults = useComponentDefaults('filterChoice', props, filterChoiceBehavioralDefaults);

        const renderMultiple = (values: string[], items: FormOption[], anyValue: string) => {
            // An unshowable model (an entry that is no option) shows nothing
            // selected, not even "any"; the next pick replaces it.
            const selection = resolveFilterSelection(props.modelValue, values, props.separator);
            let model: string[] = [];

            if (selection) {
                model = selection.length > 0 ? selection : [anyValue];
            }

            return h(VCFormCheckboxGroup, {
                segmented: true,
                themeVariant: props.themeVariant,
                modelValue: model,
                options: items,
                'aria-label': props.label,
                'onUpdate:modelValue': (next: unknown[]) => {
                    // Picking "any" clears the selection; picking a value
                    // while "any" is active drops "any".
                    const picked = next.map(String);
                    const value = picked.includes(anyValue) && !model.includes(anyValue) ?
                        '' :
                        serializeFilterSelection(picked, values, props.separator);

                    if (value !== props.modelValue) {
                        emit('update:modelValue', value);
                    }
                },
            });
        };

        return () => {
            const options = props.options.map((option) => ({ ...option, value: String(option.value) }));
            const values = options.map((option) => option.value);
            const anyValue = resolveAnyValue(values);
            const items = [
                { value: anyValue, label: props.anyLabel ?? defaults.value.anyLabel },
                ...options,
            ];

            if (props.multiple) {
                return renderMultiple(values, items, anyValue);
            }

            return h(VCFormRadioGroup, {
                segmented: true,
                themeVariant: props.themeVariant,
                modelValue: props.modelValue || anyValue,
                options: items,
                'aria-label': props.label,
                'onUpdate:modelValue': (next: unknown) => emit(
                    'update:modelValue',
                    next === anyValue ? '' : String(next),
                ),
            });
        };
    },
});
</script>
