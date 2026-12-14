<script lang="ts">
import { useComponentTheme } from '@vuecs/core';
import { useFormGroupControlAttrs, useFormInputThemeProps } from '../form-group/context';
import type {
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import {
    NumberFieldDecrement,
    NumberFieldIncrement,
    NumberFieldInput,
    NumberFieldRoot,
} from 'reka-ui';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import {
    defineComponent,
    h,
    mergeProps,
} from 'vue';
import { TranslationsProvider } from '../../translations';

export type FormNumberThemeClasses = {
    root: string;
    input: string;
    decrement: string;
    increment: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formNumber?: ThemeElementDefinition<FormNumberThemeClasses>;
    }
}

export const formNumberThemeDefaults: ComponentThemeDefinition<FormNumberThemeClasses> = {
    classes: {
        root: 'vc-form-number',
        input: 'vc-form-number-input',
        decrement: 'vc-form-number-decrement',
        increment: 'vc-form-number-increment',
    },
};

const formNumberProps = {
    /** Controlled numeric value. `null` is the documented "unset" value. */
    modelValue: { type: [Number, null] as PropType<number | null | undefined>, default: undefined },
    /** Smallest allowed value. */
    min: { type: Number, default: undefined },
    /** Largest allowed value. */
    max: { type: Number, default: undefined },
    /** Increment / decrement step. */
    step: { type: Number, default: 1 },
    /** When `true`, snap typed values to the nearest step. */
    stepSnapping: { type: Boolean, default: true },
    /** When `true`, committing unparsable text (a lone `-` or `.`) keeps the current value instead of clearing it. Empty input still clears. */
    keepValueOnUnparsableInput: { type: Boolean, default: false },
    /** Vuecs convention: do NOT focus the input on programmatic value change (Reka defaults to `true`; this avoids surprising focus jumps). */
    focusOnChange: { type: Boolean, default: false },
    /** `Intl.NumberFormat` options for display + parsing. */
    formatOptions: { type: Object as PropType<Intl.NumberFormatOptions>, default: undefined },
    /** BCP-47 locale used for formatting and currency. */
    locale: { type: String, default: undefined },
    /** When `true`, prevents the user from interacting with the field. */
    disabled: { type: Boolean, default: false },
    /** Marks the underlying form field as required. */
    required: { type: Boolean, default: false },
    /** Form-field name for HTML form submission. */
    name: { type: String, default: undefined },
    /** Id of the number input (Reka forwards the root's id to it). Inside a `<VCFormGroup>` it defaults to the group's control id. */
    id: { type: String, default: undefined },
    /** Vuecs internal: show ± stepper buttons. Drives the in-template render branch; not forwarded to Reka. */
    steppers: { type: Boolean, default: true },
    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<FormNumberThemeClasses>>, default: undefined },
    /** Theme variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FormNumberProps = ExtractPublicPropTypes<typeof formNumberProps>;

export default defineComponent({
    name: 'VCFormNumber',
    inheritAttrs: false,
    props: formNumberProps,
    emits: ['update:modelValue'],
    setup(props, { attrs, emit }) {
        const theme = useComponentTheme('formNumber', useFormInputThemeProps(props), formNumberThemeDefaults);
        const controlAttrs = useFormGroupControlAttrs();

        return () => h(TranslationsProvider, null, {
            default: () => h(
                NumberFieldRoot,
                mergeProps(attrs, {
                    focusOnChange: props.focusOnChange,
                    name: props.name,
                    id: controlAttrs({}, props.id).id,
                    modelValue: props.modelValue,
                    min: props.min,
                    max: props.max,
                    step: props.step,
                    stepSnapping: props.stepSnapping,
                    keepValueOnUnparsableInput: props.keepValueOnUnparsableInput,
                    formatOptions: props.formatOptions,
                    locale: props.locale,
                    disabled: props.disabled,
                    required: props.required,
                    'onUpdate:modelValue': (value: number) => emit('update:modelValue', value),
                    class: theme.value.root || undefined,
                }),
                {
                    default: () => {
                        const children = [];

                        if (props.steppers) {
                            children.push(h(NumberFieldDecrement, { class: theme.value.decrement || undefined }, { default: () => '−' }));
                        }

                        // The group's hint / message ids go on the focusable
                        // input; caller attrs (incl. their own
                        // `aria-describedby`) stay on the root as before.
                        children.push(h(NumberFieldInput, {
                            class: theme.value.input || undefined,
                            'aria-describedby': controlAttrs({})['aria-describedby'],
                        }));

                        if (props.steppers) {
                            children.push(h(NumberFieldIncrement, { class: theme.value.increment || undefined }, { default: () => '+' }));
                        }

                        return children;
                    },
                },
            ),
        });
    },
});
</script>
