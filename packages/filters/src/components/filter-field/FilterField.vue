<script lang="ts">
import { defineComponent, h } from 'vue';
import type { ExtractPublicPropTypes, SlotsType } from 'vue';
import { themableProps, useComponentTheme, useId } from '@vuecs/core';
import { filterFieldThemeDefaults } from './theme';
import type { FilterFieldSlots, FilterFieldThemeClasses } from './types';

const filterFieldProps = {
    /** Label text; names the group. */
    label: { type: String, required: true as const },
    ...themableProps<FilterFieldThemeClasses>(),
};

export type FilterFieldProps = ExtractPublicPropTypes<typeof filterFieldProps>;

/**
 * `<VCFilterField>`: a labelled group around one filter control. A group,
 * not a fieldset, so the panel's section rule is not overridden.
 */
export default defineComponent({
    name: 'VCFilterField',
    props: filterFieldProps,
    slots: Object as SlotsType<FilterFieldSlots>,
    setup(props, { slots }) {
        const theme = useComponentTheme('filterField', props, filterFieldThemeDefaults);
        const labelId = useId();

        return () => {
            const classes = theme.value;

            return h(
                'div',
                {
                    class: classes.root || undefined,
                    role: 'group',
                    'aria-labelledby': labelId,
                },
                [
                    h('span', { id: labelId, class: classes.label || undefined }, props.label),
                    slots.default?.({ labelId }),
                ],
            );
        };
    },
});
</script>
