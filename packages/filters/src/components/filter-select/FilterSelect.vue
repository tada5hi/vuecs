<script lang="ts">
import { defineComponent, h } from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import { useComponentDefaults } from '@vuecs/core';
import type { FormOption } from '@vuecs/forms';
import { VCFormSelect, VCFormSelectSearch } from '@vuecs/forms';
import { FILTER_VALUE_SEPARATOR } from '../../constants';
import {
    resolveAnyValue,
    resolveFilterSelection,
    serializeFilterSelection,
    splitFilterValues,
} from '../../helpers';
import type { FilterSelectDefaults } from './types';

const filterSelectProps = {
    /** Selected value; `''` means "any". With `multiple`, the selected values joined by `separator`. */
    modelValue: { type: String, default: '' },
    /** The selectable options. */
    options: { type: Array as PropType<FormOption[]>, required: true as const },
    /** Accessible name of the control. */
    label: { type: String, required: true as const },
    /** Label of the "any" option (with `multiple`: the placeholder while the model is empty). Falls back to the `filterSelect` defaults (`Any`). */
    anyLabel: { type: String, default: undefined },
    /** Whether an "any" option is offered. Ignored with `multiple`, where an empty selection is "any". */
    withAny: { type: Boolean, default: true },
    /** Let several options be selected at once (a searchable multi-select). */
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
};

export type FilterSelectProps = ExtractPublicPropTypes<typeof filterSelectProps>;

const filterSelectBehavioralDefaults: FilterSelectDefaults = { anyLabel: 'Any' };

/**
 * `<VCFilterSelect>`: a select whose empty value means "no filter". The select
 * refuses an option valued `''`, so "any" travels as a sentinel inside the
 * control and as `''` outside it. With `multiple`, it renders a searchable
 * multi-select and the model joins the selected values.
 */
export default defineComponent({
    name: 'VCFilterSelect',
    props: filterSelectProps,
    emits: { 'update:modelValue': (value: string) => typeof value === 'string' },
    setup(props, { emit }) {
        const defaults = useComponentDefaults('filterSelect', props, filterSelectBehavioralDefaults);

        return () => {
            // Values are stringified like the model, so a numeric or boolean
            // option still matches the string the store echoes back.
            const options = props.options.map((option) => ({ ...option, value: String(option.value) }));

            if (props.multiple) {
                const values = options.map((option) => option.value);
                // An unshowable model (an entry that is no option) shows
                // nothing selected; the next pick replaces it.
                const selection = resolveFilterSelection(props.modelValue, values, props.separator) ?? [];

                return h(VCFormSelectSearch, {
                    modelValue: selection,
                    options,
                    // "Any" only for an empty model: an unshowable value (or one
                    // whose options are still loading) still filters.
                    placeholder: splitFilterValues(props.modelValue, props.separator).length === 0 ?
                        (props.anyLabel ?? defaults.value.anyLabel) :
                        undefined,
                    'aria-label': props.label,
                    'onUpdate:modelValue': (next: unknown) => {
                        const value = serializeFilterSelection(Array.isArray(next) ? next : [], values, props.separator);

                        if (value !== props.modelValue) {
                            emit('update:modelValue', value);
                        }
                    },
                });
            }

            const anyValue = resolveAnyValue(options.map((option) => option.value));

            return h(VCFormSelect, {
                modelValue: props.modelValue || (props.withAny ? anyValue : ''),
                options: props.withAny ?
                    [{ value: anyValue, label: props.anyLabel ?? defaults.value.anyLabel }, ...options] :
                    options,
                'aria-label': props.label,
                'onUpdate:modelValue': (next: unknown) => emit(
                    'update:modelValue',
                    props.withAny && next === anyValue ? '' : String(next),
                ),
            });
        };
    },
});
</script>
