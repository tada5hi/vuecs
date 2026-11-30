<script lang="ts">
import {
    defineComponent,
    h,
    ref,
    watch,
} from 'vue';
import type { ExtractPublicPropTypes, PropType, SlotsType } from 'vue';
import {
    DialogClose,
    DialogContent,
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
    /** Edge the drawer docks to. Exposed as `data-side` on the content. */
    side: { type: String as PropType<DrawerSide>, default: 'right' },
    /** Heading text. Replaced by the `#title` slot. */
    title: { type: String, default: undefined },
    /** Accessible label of the close button. Falls back to the `drawer` defaults (`Close`). */
    closeLabel: { type: String, default: undefined },
    /** Modal mode: disables interaction with outside elements while open. */
    modal: { type: Boolean, default: true },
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
    props: drawerProps,
    emits: { 'update:open': (value: boolean) => typeof value === 'boolean' },
    slots: Object as SlotsType<DrawerSlots>,
    setup(props, { slots, emit }) {
        const theme = useComponentTheme('drawer', props, drawerThemeDefaults);
        const defaults = useComponentDefaults('drawer', props, drawerBehavioralDefaults);

        const isOpen = ref(props.open ?? false);

        watch(() => props.open, (value) => {
            if (typeof value === 'boolean') {
                isOpen.value = value;
            }
        });

        const setOpen = (value: boolean) => {
            // The trigger's own toggle and the slot's `open()` can both fire for one click.
            if (value === isOpen.value) {
                return;
            }

            isOpen.value = value;
            emit('update:open', value);
        };

        return () => {
            const classes = theme.value;
            const title = slots.title?.() ?? props.title;
            const footer = slots.footer?.();

            return h(
                DialogRoot,
                {
                    open: isOpen.value,
                    modal: props.modal,
                    'onUpdate:open': setOpen,
                },
                {
                    default: () => [
                        slots.trigger ?
                            h(DialogTrigger, { asChild: true }, { default: () => slots.trigger?.({ open: () => setOpen(true) }) }) :
                            null,
                        h(DialogPortal, null, {
                            default: () => [
                                h(DialogOverlay, { class: classes.overlay || undefined }),
                                h(
                                    DialogContent,
                                    {
                                        class: classes.content || undefined,
                                        'data-side': props.side,
                                    },
                                    {
                                        default: () => [
                                            h('div', { class: classes.header || undefined }, [
                                                h(DialogTitle, { class: classes.title || undefined }, { default: () => title }),
                                                h(
                                                    DialogClose,
                                                    {
                                                        class: classes.close || undefined,
                                                        'aria-label': defaults.value.closeLabel,
                                                    },
                                                    { default: () => '×' },
                                                ),
                                            ]),
                                            h('div', { class: classes.body || undefined }, slots.default?.()),
                                            footer ?
                                                h('div', { class: classes.footer || undefined }, footer) :
                                                null,
                                        ],
                                    },
                                ),
                            ],
                        }),
                    ],
                },
            );
        };
    },
});
</script>
