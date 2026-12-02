<script lang="ts">
import { defineComponent, h } from 'vue';
import type {
    ExtractPublicPropTypes,
    PropType,
    SlotsType,
    VNode,
} from 'vue';
import { VCButton } from '@vuecs/button';
import { themableProps, useComponentDefaults, useComponentTheme } from '@vuecs/core';
import { VCDrawer } from '@vuecs/overlays';
import { filterLayoutThemeDefaults } from './theme';
import type {
    FilterLayoutDefaults,
    FilterLayoutPlacement,
    FilterLayoutSlots,
    FilterLayoutThemeClasses,
} from './types';

const filterLayoutProps = {
    /** Where the filters sit: beside the content, in a drawer, or not at all. */
    placement: { type: String as PropType<FilterLayoutPlacement>, default: 'right' },
    /** Whether the drawer is open (drawer placement only). Bind via `v-model:open`; unbound, the drawer manages itself. */
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    /** Edge the drawer docks to (drawer placement only). */
    drawerSide: { type: String as PropType<'right' | 'left'>, default: 'right' },
    /** Label of the drawer toggle. Falls back to the `filterLayout` defaults (`Filters`). */
    toggleLabel: { type: String, default: undefined },
    ...themableProps<FilterLayoutThemeClasses>(),
};

export type FilterLayoutProps = ExtractPublicPropTypes<typeof filterLayoutProps>;

const filterLayoutBehavioralDefaults: FilterLayoutDefaults = { toggleLabel: 'Filters' };

/**
 * `<VCFilterLayout>`: the content beside a filter panel. The panel sits to
 * the right or left on wide screens and stacks above the content on narrow
 * ones; `drawer` moves it into a side sheet behind a toggle, `none` drops it.
 */
export default defineComponent({
    name: 'VCFilterLayout',
    props: filterLayoutProps,
    emits: { 'update:open': (value: boolean) => typeof value === 'boolean' },
    slots: Object as SlotsType<FilterLayoutSlots>,
    setup(props, { slots, emit }) {
        const theme = useComponentTheme('filterLayout', props, filterLayoutThemeDefaults);
        const defaults = useComponentDefaults('filterLayout', props, filterLayoutBehavioralDefaults);

        return () => {
            const classes = theme.value;
            const content = h('div', { class: classes.content || undefined }, slots.default?.({}));
            const children: VNode[] = [content];

            if (props.placement === 'right' || props.placement === 'left') {
                children.push(h('div', { class: classes.panel || undefined }, slots.filters?.({})));
            } else if (props.placement === 'drawer') {
                const drawer = h(
                    VCDrawer,
                    {
                        side: props.drawerSide,
                        title: props.toggleLabel ?? defaults.value.toggleLabel,
                        open: props.open,
                        'onUpdate:open': (value: boolean) => emit('update:open', value),
                    },
                    {
                        trigger: ({ open }: { open: boolean }) => h(
                            VCButton,
                            { class: classes.toggle || undefined },
                            { default: () => slots.toggle?.({ open }) ?? props.toggleLabel ?? defaults.value.toggleLabel },
                        ),
                        default: () => slots.filters?.({}),
                    },
                );

                children.unshift(drawer);
            }

            const attrs = {
                class: classes.root || undefined,
                'data-placement': props.placement,
                'data-drawer-side': props.placement === 'drawer' ? props.drawerSide : undefined,
            };

            return h(
                'div',
                attrs,
                children,
            );
        };
    },
});
</script>
