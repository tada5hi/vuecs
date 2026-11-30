<script lang="ts">
import { defineComponent, h } from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import { useComponentDefaults } from '@vuecs/core';
import type { FormOption } from '@vuecs/forms';
import { VCFormSelect } from '@vuecs/forms';
import { resolveAnyValue } from '../../helpers';
import type { FilterSelectDefaults } from './types';

const filterSelectProps = {
    /** Selected value; `''` means "any". */
    modelValue: { type: String, default: '' },
    /** The selectable options. */
    options: { type: Array as PropType<FormOption[]>, required: true as const },
    /** Accessible name of the control. */
    label: { type: String, required: true as const },
    /** Label of the "any" option. Falls back to the `filterSelect` defaults (`Any`). */
    anyLabel: { type: String, default: undefined },
    /** Whether an "any" option is offered. */
    withAny: { type: Boolean, default: true },
};

export type FilterSelectProps = ExtractPublicPropTypes<typeof filterSelectProps>;

const filterSelectBehavioralDefaults: FilterSelectDefaults = { anyLabel: 'Any' };

/**
 * `<VCFilterSelect>`: a select whose empty value means "no filter". The select
 * refuses an option valued `''`, so "any" travels as a sentinel inside the
 * control and as `''` outside it.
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
