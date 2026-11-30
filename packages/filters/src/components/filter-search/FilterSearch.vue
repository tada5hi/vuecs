<script lang="ts">
import {
    defineComponent,
    h,
    inject,
    onBeforeUnmount,
    ref,
    watch,
} from 'vue';
import type { ExtractPublicPropTypes, PropType } from 'vue';
import { themableProps, useComponentDefaults, useComponentTheme } from '@vuecs/core';
import type { FormOption } from '@vuecs/forms';
import { VCFormInput } from '@vuecs/forms';
import { FILTER_SEARCH_DEBOUNCE } from '../../constants';
import { FILTER_PANEL_RESET_KEY } from '../../injection';
import { VCFilterSelect } from '../filter-select';
import { filterSearchThemeDefaults } from './theme';
import type { FilterSearchDefaults, FilterSearchThemeClasses } from './types';

const filterSearchProps = {
    /** The committed search term. */
    modelValue: { type: String, default: '' },
    /** The field the term matches; `''` means the default search. */
    field: { type: String, default: '' },
    /** The fields offered by the "search in" select; none hides it. */
    fields: { type: Array as PropType<FormOption[]>, default: () => [] },
    /** What the default search covers, when "all fields" overstates it. Falls back to the `filterSearch` defaults (`All fields`). */
    defaultFieldLabel: { type: String, default: undefined },
    /** Input placeholder and accessible name. Falls back to the `filterSearch` defaults (`Search`). */
    placeholder: { type: String, default: undefined },
    /** Accessible name of the "search in" select. Falls back to the `filterSearch` defaults (`Search in`). */
    searchInLabel: { type: String, default: undefined },
    /** Milliseconds a typed term settles before it is emitted. */
    debounce: { type: Number, default: FILTER_SEARCH_DEBOUNCE },
    ...themableProps<FilterSearchThemeClasses>(),
};

export type FilterSearchProps = ExtractPublicPropTypes<typeof filterSearchProps>;

const filterSearchBehavioralDefaults: FilterSearchDefaults = {
    placeholder: 'Search',
    searchInLabel: 'Search in',
    allFieldsLabel: 'All fields',
};

/**
 * `<VCFilterSearch>`: the term, debounced before it is emitted, and which
 * field it matches. `''` as the field means the default search.
 */
export default defineComponent({
    name: 'VCFilterSearch',
    props: filterSearchProps,
    emits: {
        'update:modelValue': (value: string) => typeof value === 'string',
        'update:field': (value: string) => typeof value === 'string',
    },
    setup(props, { emit }) {
        const theme = useComponentTheme('filterSearch', props, filterSearchThemeDefaults);
        const defaults = useComponentDefaults('filterSearch', props, filterSearchBehavioralDefaults);

        const text = ref(props.modelValue);

        // The terms this input emitted whose echo has not arrived yet.
        // A consumer that navigates on every term can echo "alice" back
        // after the visitor already typed "alice b": an echo of its own term
        // must never overwrite the draft. Any other value (a reset, a back
        // navigation, a link) is the consumer's, and wins.
        const emitted: string[] = [];

        watch(() => props.modelValue, (value) => {
            const index = emitted.indexOf(value);

            if (index !== -1) {
                emitted.splice(0, index + 1);

                return;
            }

            emitted.length = 0;

            if (value !== text.value.trim()) {
                text.value = value;
            }
        });

        let timer: ReturnType<typeof setTimeout> | undefined;
        const update = (value: string | null | undefined) => {
            text.value = value ?? '';
            clearTimeout(timer);
            timer = setTimeout(() => {
                const term = text.value.trim();

                // Compared with the newest term still on its way, not only with
                // the committed value: clearing the input while "alice" is in
                // flight must still send the clear.
                const latest = emitted.at(-1) ?? props.modelValue;

                if (term === latest) {
                    return;
                }

                emitted.push(term);
                emit('update:modelValue', term);
            }, props.debounce);
        };

        // A reset that leaves the committed value as it was never reaches the
        // watcher, so the enclosing panel tells the draft itself.
        const unregister = inject(FILTER_PANEL_RESET_KEY, undefined)?.(() => {
            clearTimeout(timer);
            emitted.length = 0;
            text.value = props.modelValue;
        });

        onBeforeUnmount(() => {
            clearTimeout(timer);
            unregister?.();
        });

        return () => {
            const classes = theme.value;
            const placeholder = props.placeholder ?? defaults.value.placeholder;
            // A field the consumer does not offer (a stale link) reads as the default.
            const offered = props.fields.some((option) => option.value === props.field);
            const selectedField = offered ? props.field : '';

            return h('div', { class: classes.root || undefined }, [
                h(VCFormInput, {
                    type: 'search',
                    modelValue: text.value,
                    placeholder,
                    'aria-label': placeholder,
                    'onUpdate:modelValue': update,
                }),
                props.fields.length > 0 ?
                    h(VCFilterSelect, {
                        modelValue: selectedField,
                        options: props.fields,
                        label: props.searchInLabel ?? defaults.value.searchInLabel,
                        anyLabel: props.defaultFieldLabel ?? defaults.value.allFieldsLabel,
                        'onUpdate:modelValue': (next: string) => emit('update:field', next),
                    }) :
                    undefined,
            ]);
        };
    },
});
</script>
