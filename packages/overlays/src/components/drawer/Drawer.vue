<script lang="ts">
import { defineComponent, h, mergeProps } from 'vue';
import type { ExtractPublicPropTypes, PropType, SlotsType } from 'vue';
import {
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogOverlay,
    DialogPortal,
    DialogRoot,
    DialogTitle,
    DialogTrigger,
} from 'reka-ui';
import {
    themableProps,
    useComponentDefaults,
    useComponentTheme,
} from '@vuecs/core';
import { drawerThemeDefaults } from './theme';
import type {
    DrawerDefaults,
    DrawerSide,
    DrawerSlots,
    DrawerThemeClasses,
} from './types';

const drawerProps = {
    /** Controlled open state. Bind via `v-model:open`. */
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    /** Initial open state for uncontrolled usage. */
    defaultOpen: { type: Boolean, default: false },
    /** Edge the drawer docks to. Exposed as `data-side` on the content. */
    side: { type: String as PropType<DrawerSide>, default: 'right' },
    /** Heading text. Replaced by the `#title` slot. */
    title: { type: String, default: undefined },
    /** Supporting text under the title. Replaced by the `#description` slot. */
    description: { type: String, default: undefined },
    /** Accessible label of the close button. Falls back to the `drawer` defaults (`Close`). */
    closeLabel: { type: String, default: undefined },
    /** Modal mode: disables interaction with outside elements while open. */
    modal: { type: Boolean, default: true },
    /** Skip the portal and render in place (testing / custom mounting). */
    inline: { type: Boolean, default: false },
    ...themableProps<DrawerThemeClasses>(),
};

export type DrawerProps = ExtractPublicPropTypes<typeof drawerProps>;

const drawerBehavioralDefaults: DrawerDefaults = { closeLabel: 'Close' };

/**
 * `<VCDrawer>` — side sheet built on the Reka dialog primitives (focus
 * trap, Escape, overlay click and focus return come from Reka). Works
 * controlled (`v-model:open`) and uncontrolled (the `#trigger` slot).
 */
export default defineComponent({
    name: 'VCDrawer',
    inheritAttrs: false,
    props: drawerProps,
    emits: { 'update:open': (value: boolean) => typeof value === 'boolean' },
    slots: Object as SlotsType<DrawerSlots>,
    setup(props, {
        slots,
        emit,
        attrs,
    }) {
        const theme = useComponentTheme('drawer', props, drawerThemeDefaults);
        const defaults = useComponentDefaults('drawer', props, drawerBehavioralDefaults);

        return () => {
            const classes = theme.value;
            const title = slots.title?.({}) ?? props.title;
            const description = slots.description?.({}) ?? props.description;
            const footer = slots.footer?.({});

            const renderContent = () => [
                h(DialogOverlay, { class: classes.overlay || undefined }),
                h(
                    DialogContent,
                    // Reka's root drops attrs, so they land on the dialog here:
                    // an `aria-label` names a drawer that has no title. Without a
                    // title there is no element for `aria-labelledby` to point at.
                    mergeProps(
                        {
                            class: classes.content || undefined,
                            'data-side': props.side,
                            // Reka warns without a Description; an explicit undefined opts out.
                            ...(description ? {} : { 'aria-describedby': undefined }),
                            ...(title ? {} : { 'aria-labelledby': undefined }),
                        },
                        attrs,
                    ),
                    {
                        default: () => [
                            h('div', { class: classes.header || undefined }, [
                                title ?
                                    h(DialogTitle, { class: classes.title || undefined }, { default: () => title }) :
                                    null,
                                h(
                                    DialogClose,
                                    {
                                        class: classes.close || undefined,
                                        'aria-label': defaults.value.closeLabel,
                                    },
                                    { default: () => '×' },
                                ),
                            ]),
                            description ?
                                h(DialogDescription, { class: classes.description || undefined }, { default: () => description }) :
                                null,
                            h('div', { class: classes.body || undefined }, slots.default?.({})),
                            footer ?
                                h('div', { class: classes.footer || undefined }, footer) :
                                null,
                        ],
                    },
                ),
            ];

            return h(
                DialogRoot,
                {
                    open: props.open,
                    defaultOpen: props.defaultOpen,
                    modal: props.modal,
                    'onUpdate:open': (value: boolean) => emit('update:open', value),
                },
                {
                    default: ({ open }: { open: boolean }) => [
                        slots.trigger ?
                            h(DialogTrigger, { asChild: true }, { default: () => slots.trigger?.({ open }) }) :
                            null,
                        props.inline ? renderContent() : h(DialogPortal, null, { default: renderContent }),
                    ],
                },
            );
        };
    },
});
</script>
