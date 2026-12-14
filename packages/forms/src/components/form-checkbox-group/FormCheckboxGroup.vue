<script lang="ts">
import { isObject, useComponentTheme } from '@vuecs/core';
import { useFormGroupLabelledAttrs, useFormInputThemeProps } from '../form-group/context';
import type {
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import { CheckboxGroupRoot } from 'reka-ui';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import {
    defineComponent,
    h,
    mergeProps,
    toRef,
} from 'vue';
import type { FormOption } from '../../types/types';
import FormCheckbox from '../form-checkbox/FormCheckbox.vue';
import { provideFormCheckboxGroupContext } from './context';

export type FormCheckboxGroupThemeClasses = {
    root: string;
    /**
     * Root classes used INSTEAD of `root` when `segmented` is set (the
     * button bar). A separate slot so the stacked `root` resolves exactly
     * as before for non-segmented groups.
     */
    segmented: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formCheckboxGroup?: ThemeElementDefinition<FormCheckboxGroupThemeClasses>;
    }
}

export const formCheckboxGroupThemeDefaults: ComponentThemeDefinition<FormCheckboxGroupThemeClasses> = {
    classes: {
        root: 'vc-form-checkbox-group',
        segmented: 'vc-form-checkbox-group',
    },
};

export type FormCheckboxGroupOrientation = 'vertical' | 'horizontal';

const formCheckboxGroupProps = {
    /** Controlled array of selected values. */
    modelValue: { type: Array as PropType<unknown[]>, default: undefined },
    /** Optional declarative shorthand — when set, renders one `<VCFormCheckbox>` per option. Mutually exclusive with the default slot. */
    options: { type: Array as PropType<FormOption[]>, default: undefined },
    /** Every value a `<VCFormCheckbox parent>` in this group controls: checked when all are selected, indeterminate when some are. */
    allValues: { type: Array as PropType<unknown[]>, default: undefined },
    /** Disables every checkbox in the group. */
    disabled: { type: Boolean, default: false },
    /** Marks the group as required for native form validation. */
    required: { type: Boolean, default: false },
    /** Form-field name for HTML form submission. */
    name: { type: String, default: undefined },
    /** Vuecs convention: vertical-stacked layout (Reka leaves this unset; the column layout is what `vc-form-checkbox-group` styles for). */
    orientation: {
        type: String as PropType<FormCheckboxGroupOrientation>,
        default: 'vertical',
    },
    /** Vuecs convention: arrow-key navigation wraps (Reka has no default). */
    loop: { type: Boolean, default: true },
    /** When `false`, disables roving focus on group items. */
    rovingFocus: { type: Boolean, default: true },
    /**
     * Vuecs convention: render the options as a segmented bar of toggle buttons
     * (label inside each checkbox, no indicator). Forces a horizontal orientation.
     */
    segmented: { type: Boolean, default: false },
    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<FormCheckboxGroupThemeClasses>>, default: undefined },
    /** Theme variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FormCheckboxGroupProps = ExtractPublicPropTypes<typeof formCheckboxGroupProps>;

export default defineComponent({
    name: 'VCFormCheckboxGroup',
    inheritAttrs: false,
    props: formCheckboxGroupProps,
    emits: ['update:modelValue'],
    setup(props, {
        attrs,
        emit,
        slots,
    }) {
        const theme = useComponentTheme('formCheckboxGroup', useFormInputThemeProps(props), formCheckboxGroupThemeDefaults);

        // Labelled by the surrounding `<VCFormGroup>`'s label; its items
        // must not adopt the group's control id (they would share it).
        const labelledAttrs = useFormGroupLabelledAttrs();

        provideFormCheckboxGroupContext({
            segmented: toRef(props, 'segmented'),
            // Only segmented items inherit the group's size.
            size: () => (props.segmented ? props.themeVariant?.size : undefined),
        });

        return () => h(
            CheckboxGroupRoot,
            mergeProps(attrs, labelledAttrs(attrs), {
                name: props.name,
                orientation: props.segmented ? 'horizontal' : props.orientation,
                loop: props.loop,
                modelValue: props.modelValue,
                allValues: props.allValues,
                disabled: props.disabled,
                required: props.required,
                rovingFocus: props.rovingFocus,
                'onUpdate:modelValue': (value: unknown[]) => emit('update:modelValue', value),
                // Structural hook (`.vc-form-checkbox-group[data-segmented]`)
                // that survives theme variants replacing the root classes.
                'data-segmented': props.segmented ? '' : undefined,
                class: (props.segmented ? theme.value.segmented : theme.value.root) || undefined,
            }),
            {
                default: () => {
                    if (props.options) {
                        return props.options.map((option, index) => h(FormCheckbox, {
                            // Typed, so `1` and `'1'` don't collide; an
                            // object value has no stable string form.
                            key: isObject(option.value) ? index : `${typeof option.value}:${String(option.value)}`,
                            value: option.value,
                            disabled: option.disabled ?? false,
                            labelContent: option.label,
                        }));
                    }

                    return slots.default?.();
                },
            },
        );
    },
});
</script>
