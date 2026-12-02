<script lang="ts">
import { defineComponent, h, provide } from 'vue';
import type { ExtractPublicPropTypes, SlotsType } from 'vue';
import { VCButton } from '@vuecs/button';
import { themableProps, useComponentDefaults, useComponentTheme } from '@vuecs/core';
import { FILTER_PANEL_RESET_KEY } from '../../injection';
import { filterPanelThemeDefaults } from './theme';
import type { FilterPanelDefaults, FilterPanelSlots, FilterPanelThemeClasses } from './types';

const filterPanelProps = {
    /** Panel heading and accessible name. Falls back to the `filterPanel` defaults (`Filters`). */
    title: { type: String, default: undefined },
    /** Reset button label. Falls back to the `filterPanel` defaults (`Reset`). */
    resetLabel: { type: String, default: undefined },
    /** Whether any filter is set; the reset button is disabled while false. */
    active: { type: Boolean, default: false },
    /** Element the title renders as. */
    titleAs: { type: String, default: 'h2' },
    ...themableProps<FilterPanelThemeClasses>(),
};

export type FilterPanelProps = ExtractPublicPropTypes<typeof filterPanelProps>;

const filterPanelBehavioralDefaults: FilterPanelDefaults = { title: 'Filters', resetLabel: 'Reset' };

/**
 * `<VCFilterPanel>`: a titled `<aside>` with a reset button and one ruled
 * section per direct child of the default slot.
 */
export default defineComponent({
    name: 'VCFilterPanel',
    props: filterPanelProps,
    emits: { reset: () => true },
    slots: Object as SlotsType<FilterPanelSlots>,
    setup(props, { slots, emit }) {
        const theme = useComponentTheme('filterPanel', props, filterPanelThemeDefaults);
        const defaults = useComponentDefaults('filterPanel', props, filterPanelBehavioralDefaults);

        const listeners = new Set<() => void>();

        provide(FILTER_PANEL_RESET_KEY, (listener) => {
            listeners.add(listener);

            return () => {
                listeners.delete(listener);
            };
        });

        const reset = () => {
            for (const listener of [...listeners]) {
                listener();
            }

            emit('reset');
        };

        return () => {
            const classes = theme.value;
            const title = props.title ?? defaults.value.title;

            return h('aside', { class: classes.root || undefined, 'aria-label': title }, [
                h('div', { class: classes.header || undefined }, [
                    h(props.titleAs, { class: classes.title || undefined }, title),
                    h(
                        VCButton,
                        {
                            class: classes.reset || undefined,
                            size: 'sm',
                            variant: 'link',
                            color: 'primary',
                            disabled: !props.active,
                            'data-action': 'reset',
                            onClick: reset,
                        },
                        { default: () => props.resetLabel ?? defaults.value.resetLabel },
                    ),
                ]),
                h('div', { class: classes.body || undefined }, slots.default?.({})),
            ]);
        };
    },
});
</script>
