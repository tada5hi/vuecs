<script lang="ts">
import { useComponentDefaults, useComponentTheme, useId } from '@vuecs/core';
import { mergeIdRefs, useFormInputThemeProps } from '../form-group/context';
import { injectFormRadioGroupContext } from '../form-radio-group/context';
import type {
    ComponentDefaultValues,
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import { RadioGroupIndicator, RadioGroupItem } from 'reka-ui';
import type { AcceptableValue } from 'reka-ui';
import type { ExtractPublicPropTypes, PropType, SlotsType } from 'vue';
import {
    defineComponent,
    h,
    mergeProps,
} from 'vue';

export type FormRadioThemeClasses = {
    root: string;
    indicator: string;
    label: string;
    /** Wrapper around the `description` slot, rendered after the label. */
    description: string;
    group: string;
    /** Segment face (the radio button) inside a segmented `<VCFormRadioGroup>`. */
    segment: string;
    /** Added to `segment` while the segment is checked. */
    segmentActive: string;
};

export type FormRadioDefaults = {
    labelContent: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formRadio?: ThemeElementDefinition<FormRadioThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ComponentDefaults {
        formRadio?: ComponentDefaultValues<FormRadioDefaults>;
    }
}

export const formRadioThemeDefaults: ComponentThemeDefinition<FormRadioThemeClasses> = {
    classes: {
        root: 'vc-form-radio',
        indicator: 'vc-form-radio-indicator',
        label: 'vc-form-radio-label',
        description: 'vc-form-radio-description',
        // `wrapper` (not `group`) — collides with `vc-form-radio-group`
        // used by `<VCFormRadioGroup>` for the multi-radio container,
        // which has `flex-direction: column` and would stack the radio
        // above its label.
        group: 'vc-form-radio-wrapper',
        segment: 'vc-form-radio-segment',
        segmentActive: 'vc-form-radio-segment-active',
    },
};

const behavioralDefaults: FormRadioDefaults = { labelContent: 'Option' };

export type FormRadioLabelSlotProps = {
    class: string;
    id: string;
};

export type FormRadioIndicatorSlotProps = {
    class: string;
};

export type FormRadioDescriptionSlotProps = {
    /** Theme class of the description wrapper. */
    class: string;
    /** Id of the description wrapper — the radio's `aria-describedby` points at it. */
    id: string;
};

export type FormRadioGroupTag = 'div' | 'label';

const formRadioProps = {
    /** Form-submission value identifying this radio option. */
    value: {
        type: [String, Number, Boolean, Object, null] as PropType<AcceptableValue>,
        required: true,
    },
    /** When `true`, prevents the user from interacting with the radio. */
    disabled: { type: Boolean, default: false },
    /** Marks the underlying form field as required. */
    required: { type: Boolean, default: false },
    /** Element id; falls back to an SSR-safe generated id. */
    id: { type: String, default: undefined },
    /**
     * Vuecs convention: render the label by default. Internal control flow, not forwarded to Reka.
     * Ignored inside a segmented group (the label is the segment face).
     */
    label: { type: Boolean, default: true },
    /** Default label text (resolved through DefaultsManager). */
    labelContent: { type: String, default: undefined },
    /**
     * Tag of the wrapper around the radio and its label. `'label'` makes the
     * whole wrapper (padding and gaps included) the radio's label, for option
     * cards; the default label text then renders as a `<span>`.
     * Ignored inside a segmented group and with `:label="false"`.
     */
    groupTag: { type: String as PropType<FormRadioGroupTag>, default: 'div' },
    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<FormRadioThemeClasses>>, default: undefined },
    /** Theme variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FormRadioProps = ExtractPublicPropTypes<typeof formRadioProps>;

export default defineComponent({
    name: 'VCFormRadio',
    inheritAttrs: false,
    props: formRadioProps,
    slots: Object as SlotsType<{
        label: FormRadioLabelSlotProps;
        indicator: FormRadioIndicatorSlotProps;
        description: FormRadioDescriptionSlotProps;
    }>,
    setup(props, { attrs, slots }) {
        const group = injectFormRadioGroupContext();
        // Inherit the group's `size` variant unless this radio sets its own.
        const theme = useComponentTheme('formRadio', useFormInputThemeProps({
            get themeClass() {
                return props.themeClass;
            },
            get themeVariant() {
                const own = props.themeVariant;
                const inherited = group?.size();

                if (inherited === undefined || (own && 'size' in own)) {
                    return own;
                }

                return { ...(own ?? {}), size: inherited };
            },
        }), formRadioThemeDefaults);
        const defaults = useComponentDefaults('formRadio', props, behavioralDefaults);
        // SSR-safe stable id (Vue 3.5's native `useId` under the hood) —
        // see FormCheckbox.vue.
        const fallbackId = useId(undefined, 'vc-form-radio');

        return () => {
            const resolved = theme.value;
            const resolvedDefaults = defaults.value;
            const id = props.id ?? fallbackId;

            if (group?.segmented.value) {
                // Segment face: the Reka radio button carries the label
                // (no indicator, no sibling <label>). `asChild` lets us read
                // Reka's `checked` slot prop to toggle `segmentActive`,
                // since Bootstrap / Bulma can't style off `data-state`.
                return h(
                    RadioGroupItem,
                    {
                        id,
                        value: props.value,
                        disabled: props.disabled,
                        required: props.required,
                        asChild: true,
                    },
                    {
                        default: ({ checked }: { checked: boolean }) => h(
                            'button',
                            mergeProps(attrs, {
                                type: 'button',
                                class: [resolved.segment, checked ? resolved.segmentActive : ''].filter(Boolean).join(' ') || undefined,
                            }),
                            slots.label ?
                                slots.label({ class: resolved.label, id }) :
                                [resolvedDefaults.labelContent],
                        ),
                    },
                );
            }

            const isCard = props.groupTag === 'label';
            const descriptionId = `${id}-description`;
            const labelTextId = `${id}-label`;
            const description = props.label && slots.description ?
                h('div', { id: descriptionId, class: resolved.description || undefined }, slots.description({
                    class: resolved.description,
                    id: descriptionId,
                })) :
                undefined;

            const radio = h(
                RadioGroupItem,
                mergeProps(attrs, {
                    'aria-describedby': mergeIdRefs(attrs['aria-describedby'], description ? descriptionId : undefined),
                    // A `label` wrapper would name the radio by everything it
                    // holds, description included; point the name at the label
                    // text alone. A caller's `aria-label(ledby)` wins.
                    'aria-labelledby': (attrs['aria-labelledby'] as string | undefined) ??
                        (isCard && props.label && attrs['aria-label'] === undefined ? labelTextId : undefined),
                    id,
                    value: props.value,
                    disabled: props.disabled,
                    required: props.required,
                    class: resolved.root || undefined,
                }),
                {
                    default: () => h(
                        RadioGroupIndicator,
                        { class: resolved.indicator || undefined },
                        { default: () => slots.indicator?.({ class: resolved.indicator }) ?? '' },
                    ),
                },
            );

            if (!props.label) {
                return radio;
            }

            // A `label` wrapper already labels the radio, so the default text
            // renders as a `<span>` — no nested `<label>`.
            // In a card the label text carries `labelTextId` (the radio's
            // `aria-labelledby` target); a `#label` slot is wrapped in a
            // `<span>` to carry it.
            let labelNode;

            if (slots.label) {
                const slotOut = slots.label({ class: resolved.label, id });

                labelNode = isCard ? h('span', { id: labelTextId }, slotOut) : slotOut;
            } else {
                labelNode = h(
                    isCard ? 'span' : 'label',
                    {
                        id: isCard ? labelTextId : undefined,
                        class: resolved.label || undefined,
                        for: isCard ? undefined : id,
                    },
                    [resolvedDefaults.labelContent],
                );
            }

            const children = description ? [radio, labelNode, description] : [radio, labelNode];

            return h(
                isCard ? 'label' : 'div',
                { class: resolved.group || undefined, for: isCard ? id : undefined },
                children,
            );
        };
    },
});
</script>
