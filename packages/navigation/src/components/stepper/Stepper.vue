<script lang="ts">
import { defineComponent, h, mergeProps } from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import { StepperRoot } from 'reka-ui';
import { useComponentTheme } from '@vuecs/core';
import type { ThemeClassesOverride, VariantValues } from '@vuecs/core';
import { provideStepperContext } from './context';
import { stepperThemeDefaults } from './theme';
import type { StepperThemeClasses } from './types';
import { TranslationsProvider } from '../../translations';

const stepperProps = {
    /** Active step (1-based). v-modeled. */
    modelValue: { type: Number, default: undefined },
    /** Initial active step for uncontrolled usage. */
    defaultValue: { type: Number, default: 1 },
    /** Layout direction. */
    orientation: { type: String as PropType<'horizontal' | 'vertical'>, default: 'horizontal' },
    /** Reading direction. Falls back to the ConfigManager's `dir` value when omitted. */
    dir: { type: String as PropType<'ltr' | 'rtl'>, default: undefined },
    /** When `true`, steps must be completed in order — Reka blocks navigation past the next incomplete step. */
    linear: { type: Boolean, default: true },
    /**
     * Live-region announcement for step changes, given the active step's 1-based position and the
     * step count. `false` turns the built-in live region off; `undefined` keeps Reka's default text.
     */
    announce: { type: [Function, Boolean] as PropType<((step: number, total: number) => string) | false>, default: undefined },
    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<StepperThemeClasses>>, default: undefined },
    /** Theme-variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type StepperProps = ExtractPublicPropTypes<typeof stepperProps>;

export default defineComponent({
    name: 'VCStepper',
    inheritAttrs: false,
    props: stepperProps,
    emits: ['update:modelValue'],
    setup(props, {
        attrs,
        slots,
        emit,
    }) {
        // Propagate theme-class + theme-variant to descendant indicator /
        // title / description / separator / item / trigger parts so a single
        // `<VCStepper :theme-variant="{ size: 'sm' }">` resizes the whole
        // stepper, and `:theme-class="{ indicator: 'ring-2' }">` skins every
        // indicator. Children fall back to their own per-instance values
        // when the consumer wants to override them.
        provideStepperContext({
            themeClass: () => props.themeClass,
            themeVariant: () => props.themeVariant,
        });

        const theme = useComponentTheme('stepper', props, stepperThemeDefaults);

        return () => h(TranslationsProvider, null, {
            default: () => h(
                StepperRoot,
                mergeProps(attrs, {
                    modelValue: props.modelValue,
                    defaultValue: props.defaultValue,
                    orientation: props.orientation,
                    dir: props.dir,
                    linear: props.linear,
                    announce: props.announce,
                    'onUpdate:modelValue': (value: number | undefined) => emit('update:modelValue', value),
                    class: theme.value.root || undefined,
                }),
                { default: () => slots.default?.() },
            ),
        });
    },
});
</script>
