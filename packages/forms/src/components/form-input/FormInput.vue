<script lang="ts">
import { useComponentTheme } from '@vuecs/core';
import type {
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import { useDebounceFn } from '@vueuse/core';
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
    ref,
    watch,
    withDirectives,
} from 'vue';
import { resolveDomValue, vDomValue, withoutValue } from '../../utils/dom-value';
import { useFormGroupControlAttrs, useFormInputThemeProps } from '../form-group/context';

export type FormInputThemeClasses = {
    root: string;
    /** Applied to the `<input>` (in addition to `root`) when a prepend is present — squares the adjacent corner so the group reads as one element. */
    rootGroupStart: string;
    /** Applied to the `<input>` (in addition to `root`) when an append is present — squares the adjacent corner so the group reads as one element. */
    rootGroupEnd: string;
    group: string;
    groupAppend: string;
    groupPrepend: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formInput?: ThemeElementDefinition<FormInputThemeClasses>;
    }
}

export const formInputThemeDefaults: ComponentThemeDefinition<FormInputThemeClasses> = {
    classes: {
        root: 'vc-form-input',
        // Structural corner-squaring is handled positionally by
        // form-input.css (`:first-child` / `:last-child`); these slots stay
        // empty by default and let class-string themes (e.g. theme-tailwind)
        // square the adjacent corner explicitly when no structural CSS loads.
        rootGroupStart: '',
        rootGroupEnd: '',
        group: 'vc-form-input-group',
        groupAppend: 'vc-form-input-group-append',
        groupPrepend: 'vc-form-input-group-prepend',
    },
};

export type FormInputGroupSlotProps = {
    class: string;
    tag: string;
};

const formInputProps = {
    /**
     * Controlled string value (v-model). `null` is the documented "unset" value.
     *
     * No `default` on purpose: vue-tsc strips `null`/`undefined` (via `NonNullable`)
     * when folding a prop default into the emitted `DefaultProps`, which then
     * intersects `$props['modelValue']` back down to `string` and breaks v-model
     * against nullable entity fields (#1613). The render coerces `null`/`undefined`
     * to `''`, so the empty-input behaviour is unchanged.
     */
    modelValue: { type: [String, null] as PropType<string | null | undefined> },
    /** Native `<input type>` attribute. */
    type: { type: String, default: 'text' },
    /** Force-render the input-group wrapper even without prepend/append content. */
    group: { type: Boolean, default: false },
    /** When `true`, render a prepended group element using `groupPrependContent` (or the `groupPrepend` slot). */
    groupPrepend: { type: Boolean, default: false },
    /** Default text/HTML rendered inside the prepend slot. */
    groupPrependContent: { type: String, default: undefined },
    /** When `true`, render an appended group element using `groupAppendContent` (or the `groupAppend` slot). */
    groupAppend: { type: Boolean, default: false },
    /** Default text/HTML rendered inside the append slot. */
    groupAppendContent: { type: String, default: undefined },
    /** Debounce window (ms) for `update:modelValue` emissions. `0` disables debouncing. */
    debounce: { type: Number, default: 0 },
    /** Theme-class overrides for this component instance. */
    themeClass: { type: Object as PropType<ThemeClassesOverride<FormInputThemeClasses>>, default: undefined },
    /** Theme variant values for this component instance. */
    themeVariant: { type: Object as PropType<VariantValues>, default: undefined },
};

export type FormInputProps = ExtractPublicPropTypes<typeof formInputProps>;

export default defineComponent({
    name: 'VCFormInput',
    // attrs are explicitly merged onto the `<input>` below via
    // `mergeProps(..., attrs)`. Without `inheritAttrs: false`, the
    // group-wrapper `<div>` (when rendered) also receives them, so
    // `id` / `disabled` / `placeholder` end up on both elements.
    inheritAttrs: false,
    props: formInputProps,
    emits: ['update:modelValue'],
    slots: Object as SlotsType<{
        groupAppend: FormInputGroupSlotProps;
        groupPrepend: FormInputGroupSlotProps;
    }>,
    setup(props, {
        attrs,
        emit,
        slots,
    }) {
        const theme = useComponentTheme('formInput', useFormInputThemeProps(props), formInputThemeDefaults);
        const controlAttrs = useFormGroupControlAttrs();

        const localValue = ref<string | null | undefined>(props.modelValue);

        watch(() => props.modelValue, (value) => {
            localValue.value = value;
        });

        const emitUpdate = (value: string) => emit('update:modelValue', value);
        const emitUpdateDebounced = useDebounceFn(emitUpdate, () => props.debounce);

        const onInput = ($event: Event) => {
            // Vue patches `composing` onto the target during IME composition;
            // skip the emit until composition ends to avoid duplicate updates.
            const target = $event.target as globalThis.HTMLInputElement & { composing?: boolean };

            if (target.composing) {
                return;
            }

            const { value } = target;

            localValue.value = value;

            if (props.debounce > 0) {
                emitUpdateDebounced(value);
            } else {
                emitUpdate(value);
            }
        };

        return () => {
            const resolved = theme.value;
            const children: VNodeChild[] = [];

            const hasPrepend = !!(slots.groupPrepend || props.groupPrepend);
            const hasAppend = !!(slots.groupAppend || props.groupAppend);

            // Group prepend
            if (slots.groupPrepend) {
                children.push(slots.groupPrepend({ class: resolved.groupPrepend, tag: 'div' }));
            } else if (props.groupPrepend) {
                children.push(h('div', { class: resolved.groupPrepend || undefined }, [props.groupPrependContent]));
            }

            // Input element — square the corner(s) adjacent to a group element
            // so the input reads as one piece with the prepend/append.
            // The value (a forwarded one first) goes through vDomValue, never a
            // `value` prop: Vue would mirror it into the attribute, putting a
            // password in the markup.
            children.push(withDirectives(h('input', mergeProps({
                type: props.type,
                class: [
                    resolved.root,
                    hasPrepend ? resolved.rootGroupStart : undefined,
                    hasAppend ? resolved.rootGroupEnd : undefined,
                ],
                onInput,
            }, withoutValue(attrs), controlAttrs(attrs))), [[vDomValue, resolveDomValue(attrs, localValue.value)]]));

            // Group append
            if (slots.groupAppend) {
                children.push(slots.groupAppend({ class: resolved.groupAppend, tag: 'div' }));
            } else if (props.groupAppend) {
                children.push(h('div', { class: resolved.groupAppend || undefined }, [props.groupAppendContent]));
            }

            // Wrap in group if needed
            if (children.length > 1 || props.group) {
                return h('div', { class: resolved.group || undefined }, children);
            }

            return children[0];
        };
    },
});
</script>
