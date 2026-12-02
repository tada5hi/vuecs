<script lang="ts">
import {
    isMeaningfulSlotContent,
    themableProps,
    useComponentDefaults,
    useComponentTheme,
    useId,
} from '@vuecs/core';
import type {
    ComponentDefaultValues,
    ComponentThemeDefinition,
    ThemeElementDefinition,
} from '@vuecs/core';
import type {
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNodeChild,
} from 'vue';
import { defineComponent, h, mergeProps } from 'vue';
import type {
    FormSectionColumns,
    FormSectionDefaults,
    FormSectionLayout,
    FormSectionSlots,
    FormSectionThemeClasses,
} from './types';

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formSection?: ThemeElementDefinition<FormSectionThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ComponentDefaults {
        formSection?: ComponentDefaultValues<FormSectionDefaults>;
    }
}

export const formSectionThemeDefaults: ComponentThemeDefinition<FormSectionThemeClasses> = {
    classes: {
        root: 'vc-form-section',
        head: 'vc-form-section-head',
        title: 'vc-form-section-title',
        description: 'vc-form-section-description',
        body: 'vc-form-section-body',
    },
};

const behavioralDefaults: FormSectionDefaults = {
    layout: 'aside',
    columns: 2,
};

const formSectionProps = {
    /** The section heading. */
    title: { type: String, required: true as const },
    /** One line under the heading. */
    description: { type: String, default: undefined },
    /** HTML tag of the heading element. */
    titleTag: { type: String, default: 'h3' },
    /**
     * `aside` puts the heading beside the fields once the section is about
     * 48rem wide; `stacked` always puts it above them. Falls back to the
     * `formSection` defaults (`aside`).
     */
    layout: { type: String as PropType<FormSectionLayout>, default: undefined },
    /**
     * Field columns when there is room (two from about 32rem of section
     * width); `1` never splits. Falls back to the `formSection` defaults (`2`).
     */
    columns: { type: Number as PropType<FormSectionColumns>, default: undefined },
    ...themableProps<FormSectionThemeClasses>(),
};

export type FormSectionProps = ExtractPublicPropTypes<typeof formSectionProps>;

/**
 * `<VCFormSection>`: a titled group of form fields. The section is its own
 * size container, so its layout follows the space it gets (a narrow card,
 * a side panel), not the viewport. Add `vc-form-section-full` to a field
 * to span every column.
 */
export default defineComponent({
    name: 'VCFormSection',
    inheritAttrs: false,
    props: formSectionProps,
    slots: Object as SlotsType<FormSectionSlots>,
    setup(props, { attrs, slots }) {
        const theme = useComponentTheme('formSection', props, formSectionThemeDefaults);
        const defaults = useComponentDefaults('formSection', props, behavioralDefaults);
        const titleId = useId(undefined, 'vc-form-section-title');

        return () => {
            const classes = theme.value;
            const resolved = defaults.value;

            const titleContent = slots.title?.({});
            const title = h(
                props.titleTag,
                { id: titleId, class: classes.title || undefined },
                isMeaningfulSlotContent(titleContent) ? titleContent : props.title,
            );

            const head: VNodeChild[] = [title];

            const descriptionContent = slots.description?.({});

            if (isMeaningfulSlotContent(descriptionContent)) {
                head.push(h('p', { class: classes.description || undefined }, descriptionContent));
            } else if (props.description) {
                head.push(h('p', { class: classes.description || undefined }, props.description));
            }

            return h(
                'section',
                // Consumer attrs come last so their `aria-labelledby` wins.
                mergeProps({
                    class: classes.root || undefined,
                    'aria-labelledby': titleId,
                    'data-layout': resolved.layout,
                    'data-columns': String(resolved.columns),
                }, attrs),
                // The inner wrapper carries the head/body grid: a container
                // query only styles descendants of the container, so the
                // root (the container) cannot lay out its own children.
                [h('div', { class: 'vc-form-section-inner' }, [
                    h('div', { class: classes.head || undefined }, head),
                    h('div', { class: classes.body || undefined }, slots.default?.({})),
                ])],
            );
        };
    },
});
</script>
