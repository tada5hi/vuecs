<script lang="ts">
import { useComponentTheme, useId } from '@vuecs/core';
import type {
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import type {
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNodeChild,
} from 'vue';
import {
    defineComponent,
    h,
    mergeProps,
    shallowRef,
} from 'vue';
import { ValidationSeverity } from '../constants';
import type { FieldValidation, ValidationMessages } from '../types';
import {
    VCValidationGroup,
    type ValidationGroupDefaultSlotProps,
    type ValidationGroupItemSlotProps,
} from '../validation-group';
import { provideFormGroupContext } from './context';

export type FormGroupThemeClasses = {
    root: string;
    label: string;
    hint: string;
    validationError: string;
    validationWarning: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formGroup?: ThemeElementDefinition<FormGroupThemeClasses>;
    }
}

export const formGroupThemeDefaults: ComponentThemeDefinition<FormGroupThemeClasses> = {
    classes: {
        root: '',
        label: '',
        hint: '',
        validationError: '',
        validationWarning: '',
    },
};

const formGroupProps = {
    /** When `true`/`false`, force-render or hide the label. When `undefined`, label visibility follows slot/content presence. */
    label: { type: Boolean, default: undefined },
    /** HTML tag used for the label element. `for` is only rendered on a `label`. */
    labelTag: { type: String, default: 'label' },
    /**
     * Id of the control the label belongs to. Set it to match a control that
     * carries its own `id`; leave it unset and the group generates one,
     * which a single-field control inside adopts when it has no id of its own.
     */
    for: { type: String, default: undefined },
    /** Default text rendered when no `label` slot is provided. */
    labelContent: { type: String, default: undefined },

    /** When `true`/`false`, force-render or hide the hint. When `undefined`, hint visibility follows slot/content presence. */
    hint: { type: Boolean, default: undefined },
    /** HTML tag used for the hint element. */
    hintTag: { type: String, default: 'div' },
    /** Default text rendered when no `hint` slot is provided. */
    hintContent: { type: String, default: undefined },

    /**
     * Bundle prop accepting a `FieldValidation` (`{ severity, messages }`)
     * — wins over `validationSeverity` + `validationMessages` when set.
     *
     * Canonical use is with `@ilingo/validup-vue`'s `useFieldValidation`:
     * `<VCFormGroup :validation="useFieldValidation($v.fields.email)">`.
     * Structural typing — vuecs and `@ilingo/validup-vue` declare matching
     * shapes without either importing the other.
     *
     * Pass `null` / `undefined` to fall through to the legacy props.
     */
    // `type: [Object, null]` not just `Object` — Vue's runtime prop
    // validator otherwise warns on `:validation="null"`, which the
    // contract documents as the fall-through escape hatch.
    validation: { type: [Object, null] as PropType<FieldValidation | null>, default: undefined },

    /**
     * @deprecated Pass a `FieldValidation` via `:validation` instead.
     * Severity used to colour the validation messages (`error` /
     * `warning`). Ignored when `:validation` is set.
     */
    validationSeverity: { type: String as PropType<`${ValidationSeverity}` | undefined>, default: undefined },

    /**
     * @deprecated Pass a `FieldValidation` via `:validation` instead.
     * Validation messages — keyed object or ordered array of
     * `{ key, value }`. Ignored when `:validation` is set.
     */
    validationMessages: { type: [Object, Array] as PropType<ValidationMessages>, default: undefined },

    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<FormGroupThemeClasses>>, default: undefined },
    /** Theme variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FormGroupProps = ExtractPublicPropTypes<typeof formGroupProps>;

export default defineComponent({
    name: 'VCFormGroup',
    inheritAttrs: false,
    props: formGroupProps,
    slots: Object as SlotsType<{
        default: Record<string, never>;
        label: Record<string, never>;
        hint: Record<string, never>;
        validationGroup: ValidationGroupDefaultSlotProps;
        validationItem: ValidationGroupItemSlotProps;
    }>,
    setup(props, { attrs, slots }) {
        const theme = useComponentTheme('formGroup', props, formGroupThemeDefaults);

        // One SSR-safe id; the label / hint / validation / control ids derive
        // from it. Every "is rendered" check below is computed from props and
        // slot presence — the same checks the render uses — so the context
        // getters agree with the markup before any child sets up (and on the
        // server). Children never report ids back up.
        const id = useId(undefined, 'vc-form-group');
        const labelId = `${id}-label`;
        const hintId = `${id}-hint`;
        const validationId = `${id}-validation`;
        const controlId = () => props.for ?? `${id}-control`;

        // Slot presence is not reactive: a `v-if` on `<template #hint>`
        // re-renders the group but not the controls in its default slot, so
        // the getters below would go stale. The render publishes what it saw
        // into this ref; the context getters read the ref, which re-renders
        // the controls when a slot comes or goes. Seeded from setup so the
        // first render (and SSR) agree before any child sets up.
        type SlotPresence = {
            label: boolean;
            hint: boolean;
            validation: boolean;
        };
        const readSlotPresence = (): SlotPresence => ({
            label: !!slots.label,
            hint: !!slots.hint,
            validation: !!slots.validationGroup || !!slots.validationItem,
        });
        const slotPresence = shallowRef<SlotPresence>(readSlotPresence());
        // Untracked mirror of `slotPresence`, so the render can compare
        // without subscribing to the ref it writes.
        let published = slotPresence.value;

        const isLabelRendered = (presence: SlotPresence) => {
            const show = typeof props.label === 'boolean' ?
                props.label :
                (!!props.labelContent || presence.label);

            return show && (presence.label || !!props.labelContent);
        };

        const isHintRendered = (presence: SlotPresence) => {
            const show = typeof props.hint === 'boolean' ?
                props.hint :
                (!!props.hintContent || presence.hint);

            return show && (presence.hint || !!props.hintContent);
        };

        const resolveValidation = (presence: SlotPresence) => {
            // Bundle precedence — `:validation` (the FieldValidation bundle) wins
            // over the legacy `:validation-severity` + `:validation-messages` props
            // when set. `null` or `undefined` falls through to the legacy props so
            // a consumer can clear the bundle programmatically without juggling
            // both shapes.
            const usingBundle = props.validation != null;
            const severity = usingBundle ? props.validation!.severity : props.validationSeverity;
            const messages: ValidationMessages | undefined = usingBundle ?
                props.validation!.messages :
                props.validationMessages;

            const hasMessages = !!messages && (
                Array.isArray(messages) ?
                    messages.length > 0 :
                    Object.keys(messages).length > 0
            );
            // Slot-driven rendering — consumers providing `#validationGroup` or
            // `#validationItem` can render content from sources other than
            // `messages` (e.g. always-visible status indicators). The slot's
            // presence is enough signal to render the section.
            const hasValidationSlot = presence.validation;

            return {
                usingBundle,
                severity,
                messages,
                hasMessages,
                rendered: hasMessages || hasValidationSlot,
            };
        };

        // Expose the effective severity to descendant inputs via context.
        // Mirrors the render-side `validationClass` computation exactly:
        //
        //   1. Bundle path (`:validation` set): return the bundle's
        //      severity verbatim. Bundle-`undefined` means "pristine /
        //      OK" — no fallback.
        //   2. Legacy path with explicit `:validation-severity`: return
        //      that.
        //   3. Legacy path without severity but with non-empty
        //      `:validation-messages`: fall back to `'error'`. This
        //      matches the pre-bundle behaviour where the FormGroup root
        //      auto-painted red when consumers passed only messages —
        //      child inputs now match that styling instead of staying
        //      neutral while the message goes red.
        //   4. Otherwise: undefined.
        //
        // Inputs read the result and fold it into their own
        // `themeVariant` so the input's border colour tracks validation
        // state without per-instance wiring.
        provideFormGroupContext({
            severity: () => {
                if (props.validation != null) {
                    return props.validation.severity;
                }

                if (props.validationSeverity !== undefined) {
                    return props.validationSeverity;
                }

                const messages = props.validationMessages;
                const hasMessages = !!messages && (
                    Array.isArray(messages) ?
                        messages.length > 0 :
                        Object.keys(messages).length > 0
                );

                return hasMessages ? ValidationSeverity.ERROR : undefined;
            },
            controlId,
            labelId: () => (isLabelRendered(slotPresence.value) ? labelId : undefined),
            describedBy: () => {
                const ids: string[] = [];

                if (resolveValidation(slotPresence.value).rendered) {
                    ids.push(validationId);
                }

                if (isHintRendered(slotPresence.value)) {
                    ids.push(hintId);
                }

                return ids.length > 0 ? ids.join(' ') : undefined;
            },
        });

        return () => {
            const resolved = theme.value;
            const children: VNodeChild[] = [];

            // Render from the live slots; publish a change for the getters
            // (never read the ref here, so the write does not re-trigger
            // this render).
            const presence = readSlotPresence();

            if (
                presence.label !== published.label ||
                presence.hint !== published.hint ||
                presence.validation !== published.validation
            ) {
                published = presence;
                slotPresence.value = presence;
            }

            // Label — `for` only on a real `<label>`; the id lets a radio /
            // checkbox group (or a custom control) reference it through
            // `aria-labelledby`.
            if (isLabelRendered(presence)) {
                const labelAttrs = {
                    id: labelId,
                    for: props.labelTag === 'label' ? controlId() : undefined,
                    class: resolved.label || undefined,
                };

                children.push(h(
                    props.labelTag,
                    labelAttrs,
                    slots.label ? slots.label({}) : [props.labelContent],
                ));
            }

            // Default slot content
            if (slots.default) {
                children.push(slots.default({}));
            }

            const {
                usingBundle,
                severity: effectiveSeverity,
                messages: effectiveMessages,
                hasMessages,
                rendered: shouldRenderValidation,
            } = resolveValidation(presence);

            if (shouldRenderValidation) {
                // `<VCValidationGroup>` renders a fragment (no root to carry
                // an id), so the messages sit in a plain wrapper the
                // control's `aria-describedby` can name. The wrapper stacks
                // the messages and inherits the root's `gap`, so a flex-column
                // theme root (Tailwind's `gap-1`) keeps spacing them apart.
                children.push(h('div', {
                    id: validationId,
                    style: {
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 'inherit',
                    },
                }, [h(VCValidationGroup, {
                    // `<VCValidationGroup>`'s `:severity` accepts the same wider
                    // union as the `FieldValidation` bundle (`error` / `warning` /
                    // `success` / `undefined`), so the bundle's pristine / success
                    // states flow through to slot consumers unchanged.
                    severity: effectiveSeverity,
                    messages: effectiveMessages || {},
                }, {
                    ...(slots.validationGroup ? { default: slots.validationGroup } : {}),
                    ...(slots.validationItem ? { item: slots.validationItem } : {}),
                })]));
            }

            // Hint
            if (isHintRendered(presence)) {
                children.push(h(
                    props.hintTag,
                    { id: hintId, class: resolved.hint || undefined },
                    slots.hint ? slots.hint({}) : [props.hintContent],
                ));
            }

            // Root validation class
            //
            // Asymmetric on purpose: when `effectiveSeverity` is `undefined`, the
            // legacy path defaults to the error class (pre-bundle behaviour kept
            // for back-compat — consumers that don't pass severity expect a red
            // outline). The bundle path treats `undefined` as "field is OK /
            // pristine" and applies no class — that matches the semantic from
            // `@ilingo/validup-vue`'s `useFieldValidation`, where the severity
            // tracks `getSeverity()`'s `error | warning | success | undefined`
            // contract. `'success'` is reserved for forward-compat — vuecs has
            // no `validationSuccess` theme slot yet, so it also resolves to no
            // class today.
            let validationClass: string | undefined;

            if (hasMessages) {
                if (effectiveSeverity === ValidationSeverity.WARNING) {
                    validationClass = resolved.validationWarning;
                } else if (effectiveSeverity === ValidationSeverity.ERROR || !usingBundle) {
                    validationClass = resolved.validationError;
                }
            }

            return h(
                'div',
                mergeProps(attrs, { class: [resolved.root || undefined, validationClass || undefined] }),
                children,
            );
        };
    },
});
</script>
