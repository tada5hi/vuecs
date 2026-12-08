<script lang="ts">
import {
    isDevEnvironment,
    isMeaningfulSlotContent,
    themableProps,
    useComponentTheme,
    useId,
} from '@vuecs/core';
import type { ComponentThemeDefinition, ThemeElementDefinition } from '@vuecs/core';
import type {
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNodeChild,
} from 'vue';
import { defineComponent, h, mergeProps } from 'vue';
import FormSwitch from '../form-switch/FormSwitch.vue';
import type { FormSwitchRowSlots, FormSwitchRowThemeClasses } from './types';

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formSwitchRow?: ThemeElementDefinition<FormSwitchRowThemeClasses>;
    }
}

export const formSwitchRowThemeDefaults: ComponentThemeDefinition<FormSwitchRowThemeClasses> = {
    classes: {
        row: 'vc-form-switch-row',
        label: 'vc-form-switch-row-label',
        hint: 'vc-form-switch-row-hint',
    },
};

const formSwitchRowProps = {
    /** Controlled checked state. `null` is accepted as the documented "unset" value. */
    modelValue: { type: [Boolean, null] as PropType<boolean | null | undefined>, default: undefined },
    /** The option's label. Optional when the `#label` slot names the switch instead. */
    label: { type: String, default: undefined },
    /** One line explaining the option; wired as the switch's description (`aria-describedby`). */
    hint: { type: String, default: undefined },
    /** When `true`, prevents the user from toggling the switch. */
    disabled: { type: Boolean, default: false },
    ...themableProps<FormSwitchRowThemeClasses>(),
};

export type FormSwitchRowProps = ExtractPublicPropTypes<typeof formSwitchRowProps>;

/**
 * `<VCFormSwitchRow>`: a boolean option as a row — label and hint beside a
 * `<VCFormSwitch>`. Spans every column of a `<VCFormSection>`.
 */
export default defineComponent({
    name: 'VCFormSwitchRow',
    inheritAttrs: false,
    props: formSwitchRowProps,
    emits: { 'update:modelValue': (value: boolean) => typeof value === 'boolean' },
    slots: Object as SlotsType<FormSwitchRowSlots>,
    setup(props, {
        attrs,
        emit,
        slots,
    }) {
        const theme = useComponentTheme('formSwitchRow', props, formSwitchRowThemeDefaults);
        const baseId = useId(undefined, 'vc-form-switch-row');
        const controlId = `${baseId}-control`;
        const hintId = `${baseId}-hint`;
        let warnedUnlabelled = false;

        return () => {
            const classes = theme.value;

            const labelContent = slots.label?.({ for: controlId });
            const hasLabelSlot = isMeaningfulSlotContent(labelContent);

            if (!hasLabelSlot && !props.label && !warnedUnlabelled && isDevEnvironment()) {
                // An unlabelled switch is an accessibility defect.
                warnedUnlabelled = true;
                console.warn('[VCFormSwitchRow] Pass a `label` prop or a `#label` slot to name the switch.');
            }

            const children: VNodeChild[] = [
                h(
                    'label',
                    { class: classes.label || undefined, for: controlId },
                    hasLabelSlot ? labelContent : props.label,
                ),
            ];

            const hintContent = slots.hint?.({ id: hintId });
            const hasHintSlot = isMeaningfulSlotContent(hintContent);
            const hasHint = hasHintSlot || !!props.hint;

            if (hasHint) {
                children.push(h(
                    'div',
                    { id: hintId, class: classes.hint || undefined },
                    hasHintSlot ? hintContent : props.hint,
                ));
            }

            children.push(h(FormSwitch, {
                id: controlId,
                label: false,
                modelValue: props.modelValue,
                disabled: props.disabled,
                'aria-describedby': hasHint ? hintId : undefined,
                'onUpdate:modelValue': (value: boolean) => emit('update:modelValue', value),
            }));

            return h('div', mergeProps(attrs, { class: classes.row || undefined }), children);
        };
    },
});
</script>
