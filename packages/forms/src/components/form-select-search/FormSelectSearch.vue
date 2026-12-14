<script lang="ts">
import { useComponentDefaults, useComponentTheme, useId } from '@vuecs/core';
import { useFormGroupControlAttrs, useFormInputThemeProps } from '../form-group/context';
import type {
    ComponentDefaultValues,
    ComponentThemeDefinition,
    ThemeClassesOverride,
    ThemeElementDefinition,
    VariantValues,
} from '@vuecs/core';
import {
    onClickOutside,
    useInfiniteScroll,
} from '@vueuse/core';
import type { AcceptableValue } from 'reka-ui';
import type { ExtractPublicPropTypes, PropType, SlotsType } from 'vue';
import {
    computed,
    defineComponent,
    onBeforeUnmount,
    ref,
    toRef,
    watch,
} from 'vue';
import type { FormOption } from '../../types/types';
import FormSelectSearchEntry from './FormSelectSearchEntry.vue';
import type {
    FormSelectSearchBusySlotProps,
    FormSelectSearchDefaults,
    FormSelectSearchSelectedSlotProps,
} from './types';

export type FormSelectSearchThemeClasses = {
    root: string;
    input: string;
    content: string;
    item: string;
    itemActive: string;
    itemCurrent: string;
    itemDescription: string;
    selected: string;
    selectedItem: string;
    selectedItemRemove: string;
    busy: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ThemeElements {
        formSelectSearch?: ThemeElementDefinition<FormSelectSearchThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public type name and declaration merging.
    interface ComponentDefaults {
        formSelectSearch?: ComponentDefaultValues<FormSelectSearchDefaults>;
    }
}

export const formSelectSearchThemeDefaults: ComponentThemeDefinition<FormSelectSearchThemeClasses> = {
    classes: {
        root: 'vc-form-select-search',
        input: 'vc-form-select-search-input',
        content: 'vc-form-select-search-content',
        item: 'vc-form-select-search-item',
        itemActive: 'active',
        itemCurrent: 'current',
        itemDescription: 'vc-form-select-search-item-description',
        selected: 'vc-form-select-search-selected',
        selectedItem: 'vc-form-select-search-selected-item',
        selectedItemRemove: 'vc-form-select-search-selected-item-remove',
        busy: 'vc-form-select-search-busy',
    },
};

const behavioralDefaults: FormSelectSearchDefaults = {
    busyContent: 'Loading...',
    clearLabel: 'None',
};

// Inline, so the live region stays hidden without the package stylesheet.
const visuallyHidden = {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: '0',
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
    border: '0',
} as const;

const formSelectSearchProps = {
    /** Controlled selected value(s) — single value or array for multi-select. */
    modelValue: {
        type: [String, Number, Boolean, Object, Array, null] as PropType<
            AcceptableValue | AcceptableValue[] | undefined
        >,
        default: undefined,
    },
    /** Options shown in the dropdown. */
    options: {
        type: Array as PropType<FormOption[]>,
        default: () => [],
    },
    /** Placeholder shown in the search input when empty. */
    placeholder: {
        type: String,
        required: false,
        default: '...',
    },
    /** When `true`, blocks user interaction with the input and chips. */
    disabled: {
        type: Boolean,
        required: false,
        default: false,
    },
    /** Initial page size for the virtualised dropdown list. */
    maxItems: {
        type: Number,
        required: false,
        default: 10,
    },
    /** Number of items to append per infinite-scroll step. */
    scrollDistance: {
        type: Number,
        required: false,
        default: 10,
    },
    /**
     * Whether to close the dropdown after a pick. When unset:
     * - single-select closes (matches the native `<select>` mental model)
     * - multi-select stays open (so the user can pick several without re-opening)
     *
     * Set explicitly (`true` / `false`) to override the mode-default.
     */
    closeOnSelect: {
        type: Boolean as PropType<boolean | undefined>,
        default: undefined,
    },
    /**
     * Remote mode: skip local filtering and render `options` as given. The
     * caller loads the matches for the term emitted via `update:search`.
     */
    remote: {
        type: Boolean,
        default: false,
    },
    /** Remote mode: debounce of `update:search`, in ms. `0` (or less) emits on every keystroke. */
    searchDebounce: {
        type: Number,
        default: 250,
    },
    /** When `true`, shows a busy indicator in the dropdown (e.g. while the caller loads matches). */
    busy: {
        type: Boolean,
        default: false,
    },
    /** Text of the busy indicator (resolved through DefaultsManager; `formSelectSearch.busyContent`). */
    busyContent: {
        type: String,
        default: undefined,
    },
    /**
     * Single-select: list an "unset" entry first (while no term is typed)
     * that clears the selection and emits `null`.
     */
    clearable: {
        type: Boolean,
        default: false,
    },
    /** Label of the `clearable` entry (resolved through DefaultsManager; `formSelectSearch.clearLabel`). */
    clearLabel: {
        type: String,
        default: undefined,
    },
    /** Theme-class overrides for this component instance. */
    themeClass: {
        type: Object as PropType<ThemeClassesOverride<FormSelectSearchThemeClasses>>,
        default: undefined,
    },
    /** Theme variant values for this component instance. */
    themeVariant: {
        type: Object as PropType<VariantValues>,
        default: undefined,
    },
};

export type FormSelectSearchProps = ExtractPublicPropTypes<typeof formSelectSearchProps>;

export default defineComponent({
    components: { FormSelectSearchEntry },
    // `class` / `style` style the root; every other attribute (`id`, `name`,
    // `aria-*`, listeners) reaches the `<input>`, so `<label for>` and an
    // accessible name land on the combobox itself.
    inheritAttrs: false,
    props: formSelectSearchProps,
    emits: {
        'update:modelValue': (value: AcceptableValue | AcceptableValue[] | null) => typeof value !== 'undefined',
        change: (value: AcceptableValue | AcceptableValue[] | null) => typeof value !== 'undefined',
        /** Remote mode: the typed search term, debounced by `searchDebounce`; `''` at once when focus clears the input. */
        'update:search': (term: string) => typeof term === 'string',
    },
    slots: Object as SlotsType<{
        selected: FormSelectSearchSelectedSlotProps;
        busy: FormSelectSearchBusySlotProps;
    }>,
    setup(props, { emit, attrs }) {
        const theme = useComponentTheme('formSelectSearch', useFormInputThemeProps(props), formSelectSearchThemeDefaults);
        const defaults = useComponentDefaults('formSelectSearch', props, behavioralDefaults);

        // Read during render, so attribute changes re-render as usual.
        // A surrounding `<VCFormGroup>` contributes the id its label points
        // at (unless the caller set one) and its hint / message ids.
        const controlAttrs = useFormGroupControlAttrs();
        const inputAttrs = () => ({
            ...Object.fromEntries(Object.entries(attrs)
                .filter(([key]) => key !== 'class' && key !== 'style')),
            ...controlAttrs(attrs),
        });

        const listId = useId(undefined, 'vc-form-select-search');
        const optionId = (index: number) => `${listId}-option-${index}`;

        const listElement = ref<globalThis.HTMLElement | null>(null);
        const inputElement = ref<globalThis.HTMLElement | null>(null);

        const q = ref('');
        const currentIndex = ref(-1);

        const selected = ref<FormOption[]>([]);

        const modelValue = toRef(props, 'modelValue');

        const modelValues = (): AcceptableValue[] => {
            if (Array.isArray(props.modelValue)) {
                return props.modelValue;
            }

            if (typeof props.modelValue === 'undefined' || props.modelValue === null) {
                return [];
            }

            return [props.modelValue];
        };

        // Remote mode only: labels of picked options and of the values in
        // `modelValue`, keyed by value. Remote mode replaces `options` with
        // each new term's matches, so the selection must not depend on the
        // current list to render its label. Values leaving `modelValue` are
        // pruned.
        const labels = new Map<AcceptableValue, FormOption>();
        const remember = (option: FormOption) => {
            if (props.remote) {
                labels.set(option.value, option);
            }
        };
        const syncLabels = () => {
            if (!props.remote) {
                labels.clear();

                return;
            }

            const values = modelValues();

            labels.forEach((_option, value) => {
                if (!values.includes(value)) {
                    labels.delete(value);
                }
            });

            props.options
                .filter((option) => values.includes(option.value))
                .forEach(remember);
        };

        const findOption = (value: AcceptableValue): FormOption | undefined => props.options.find(
            (option) => option.value === value,
        ) ?? (props.remote ? labels.get(value) : undefined);

        const isDisplayed = ref(false);

        // Label of the single selected value, as last resolved by `reset()`.
        let resolvedLabel = '';

        // `syncQuery: false` keeps the input text untouched — used when only
        // the option list changed.
        const reset = (syncQuery = true) => {
            if (Array.isArray(props.modelValue)) {
                selected.value = props.modelValue
                    .map((value) => findOption(value))
                    .filter((option): option is FormOption => option !== undefined);

                return;
            }

            const [value] = modelValues();
            const found = typeof value === 'undefined' ? undefined : findOption(value);

            selected.value = found ? [found] : [];
            resolvedLabel = found ? found.label : '';

            if (syncQuery) {
                q.value = resolvedLabel;
            }
        };

        syncLabels();
        reset();

        watch(modelValue, () => {
            syncLabels();
            reset();
        }, { deep: true });

        // An option list arriving late (async load, a new remote term) can
        // resolve a selected value that had no label yet. Only then is the
        // input text resynced: a new array with the same labels (an inline
        // `:options="list.map(…)"`) leaves typed text alone.
        watch(() => props.options, () => {
            syncLabels();

            const previous = resolvedLabel;

            reset(false);

            if (!isDisplayed.value && resolvedLabel !== previous) {
                q.value = resolvedLabel;
            }
        });

        let searchTimer: ReturnType<typeof setTimeout> | undefined;
        const clearSearchTimer = () => {
            if (!(typeof searchTimer !== 'undefined')) {
                return;
            }

            clearTimeout(searchTimer);
            searchTimer = undefined;
        };

        const onInput = () => {
            clearSearchTimer();

            if (!props.remote) {
                return;
            }

            const term = q.value;

            if (props.searchDebounce <= 0) {
                emit('update:search', term);

                return;
            }

            searchTimer = setTimeout(() => {
                searchTimer = undefined;
                emit('update:search', term);
            }, props.searchDebounce);
        };

        onBeforeUnmount(clearSearchTimer);

        const isMulti = computed(() => Array.isArray(modelValue.value));

        const items = computed(() => {
            if (props.remote || !q.value || q.value.length < 1) {
                return props.options;
            }

            // User input goes straight into a RegExp — escape special
            // chars so typing `(`, `[`, `*`, `+`, `?` etc. doesn't
            // throw SyntaxError and crash the filter mid-render.
            // eslint-disable-next-line unicorn/prefer-regexp-escape -- Preserve the supported runtime/browser baseline.
            const escaped = q.value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const pattern = new RegExp(escaped, 'ig');

            return props.options.filter((option) => option.label.match(pattern));
        });

        // Clamp pagination knobs to a sane minimum: a 0/negative `maxItems`
        // would render nothing on open, and a 0/negative `scrollDistance`
        // would stall infinite-scroll because each load step would advance
        // by zero (or rewind).
        const pageSize = computed(() => Math.max(1, props.maxItems));
        const pageStep = computed(() => Math.max(1, props.scrollDistance));

        const itemsDisplayed = ref<FormOption[]>([]);
        const setItemsDisplayed = () => {
            itemsDisplayed.value = items.value.slice(0, pageSize.value);
        };

        const showMoreItemsDisplayed = () => {
            const startIndex = itemsDisplayed.value.length;
            const endIndex = Math.min(startIndex + pageStep.value, items.value.length);

            if (startIndex >= endIndex) {
                return;
            }

            itemsDisplayed.value.push(...items.value.slice(startIndex, endIndex));
        };

        setItemsDisplayed();

        // Watch the filtered set itself, not just its length — two queries can
        // return the same number of matches but different items, and the
        // length-only watcher would miss the content swap, leaving the
        // dropdown showing the previous query's results.
        //
        // Reset currentIndex to -1 (no item highlighted) instead of 0 — the
        // visual "current" highlight should only appear after the user
        // explicitly arrow-keys. Outside remote mode the Enter handler still
        // falls back to the first item when nothing is highlighted (see
        // selected.length === 0 branch), so keyboard-first selection still
        // works.
        //
        // A new array with the same entries (an inline `:options` mapped on
        // every parent render) keeps the highlight and the loaded page.
        const isSameList = (a: FormOption[], b: FormOption[]) => a.length === b.length && a.every(
            (option, index) => {
                const other = b[index];

                return !!other &&
                    option.value === other.value &&
                    option.label === other.label &&
                    option.description === other.description;
            },
        );

        watch(items, (next, previous) => {
            if (isSameList(next, previous)) {
                itemsDisplayed.value = next.slice(0, itemsDisplayed.value.length);

                return;
            }

            currentIndex.value = -1;
            setItemsDisplayed();
        });

        // The rendered entries: the `clearable` entry (`null`) first, while
        // no term is typed, then the displayed options. `currentIndex`
        // indexes this list.
        const showClear = computed(() => props.clearable && !isMulti.value && q.value === '');
        const rows = computed<(FormOption | null)[]>(() => (showClear.value ?
            [null, ...itemsDisplayed.value] :
            itemsDisplayed.value));

        watch(showClear, () => {
            currentIndex.value = -1;
        });

        const activeDescendant = computed(() => (
            isDisplayed.value && currentIndex.value >= 0 && currentIndex.value < rows.value.length ?
                optionId(currentIndex.value) :
                undefined
        ));

        useInfiniteScroll(() => listElement.value, () => {
            showMoreItemsDisplayed();
        }, {
            canLoadMore() {
                return itemsDisplayed.value.length < items.value.length;
            },
        });

        // `closeOnSelect === undefined` falls back to the mode-default:
        // single-select closes, multi stays open.
        const shouldCloseOnSelect = () => (
            typeof props.closeOnSelect === 'boolean' ? props.closeOnSelect : !isMulti.value
        );

        const toggle = (option: FormOption) => {
            // Disabled-form semantics: a disabled control must not mutate
            // its bound value or emit change events. Mouse picks on dropdown
            // items are gated by `display()` (which short-circuits when
            // disabled), but the multi-select chip-remove buttons render
            // outside the dropdown and were still callable.
            if (props.disabled) {
                return;
            }

            remember(option);

            if (isMulti.value) {
                const index = selected.value.findIndex((el) => el.value === option.value);

                if (index === -1) {
                    selected.value.push(option);
                } else {
                    selected.value.splice(index, 1);
                }

                const values = selected.value.map((el) => el.value);

                emit('update:modelValue', values);
                emit('change', values);

                if (shouldCloseOnSelect()) {
                    isDisplayed.value = false;
                }

                return;
            }

            let isBlank = false;
            const [selectedValue] = selected.value;

            if (selectedValue) {
                if (selectedValue.value === option.value) {
                    q.value = '';
                    selected.value.length = 0;
                    isBlank = true;
                } else {
                    q.value = option.label;
                    selected.value = [option];
                }
            } else {
                q.value = option.label;
                selected.value = [option];
            }

            if (shouldCloseOnSelect()) {
                isDisplayed.value = false;
            }

            if (isBlank) {
                emit('update:modelValue', null);
                emit('change', null);

                return;
            }

            emit('update:modelValue', option.value);
            emit('change', option.value);
        };

        // Nothing chosen: neither a picked option nor a bound value (whose
        // label may not have loaded yet, e.g. in remote mode).
        const isUnset = computed(() => selected.value.length === 0 && modelValues().length === 0);

        /** The `clearable` entry: unset the single selection. */
        const clear = () => {
            if (props.disabled) {
                return;
            }

            const hadSelection = !isUnset.value;

            q.value = '';
            selected.value = [];

            if (shouldCloseOnSelect()) {
                isDisplayed.value = false;
            }

            if (!hadSelection) {
                return;
            }

            emit('update:modelValue', null);
            emit('change', null);
        };

        // A dropdown pick. A disabled option can't be chosen, by mouse or
        // keyboard; `toggle` itself stays open to the selected chips, so a
        // disabled option the model already holds can still be removed.
        const choose = (option: FormOption) => {
            if (option.disabled) {
                return;
            }

            toggle(option);
        };

        const pick = (row: FormOption | null) => (row ? choose(row) : clear());

        const display = () => {
            if (props.disabled) {
                return;
            }

            isDisplayed.value = true;
        };

        const hide = () => {
            const [first] = selected.value;

            if (
                !isMulti.value &&
                selected.value.length === 1 &&
                first
            ) {
                q.value = first.label;
            }

            isDisplayed.value = false;
        };

        onClickOutside(() => listElement.value, () => {
            hide();
        }, { ignore: () => [inputElement.value] });

        const onFocus = () => {
            // Remote mode: the caller's matches belong to the term being
            // cleared, so tell it at once and drop a pending emit.
            if (props.remote && (q.value !== '' || typeof searchTimer !== 'undefined')) {
                clearSearchTimer();
                emit('update:search', '');
            }

            q.value = '';
            display();
        };

        // A pick keeps the focus on the input (`mousedown.prevent`), so a
        // click into it fires no second `focus`: reopen from here. A click
        // that focuses the input finds the list already open.
        const onClick = () => {
            if (!isDisplayed.value) {
                onFocus();
            }
        };

        const onKeyUp = (ev: globalThis.KeyboardEvent) => {
            // Handled on keydown; reopening here would undo it.
            if (ev.key === 'Escape') {
                return;
            }

            if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
                display();

                if (ev.key === 'ArrowUp') {
                    if (currentIndex.value > 0) {
                        currentIndex.value--;
                    }

                    return;
                }

                if (currentIndex.value < rows.value.length - 1) {
                    currentIndex.value++;
                }
            }

            if (ev.key !== 'Enter') {
                display();
            }
        };

        const onKeyDown = (ev: globalThis.KeyboardEvent) => {
            if (ev.key === 'Enter') {
                if (!isDisplayed.value) {
                    return;
                }

                // An explicitly highlighted row (the `clearable` entry
                // included) wins over the shortcuts below.
                const highlighted = currentIndex.value >= 0 ?
                    rows.value[currentIndex.value] :
                    undefined;

                if (highlighted !== undefined) {
                    pick(highlighted);

                    return;
                }

                // Remote mode: the listed matches may still belong to the
                // previous term (debounce / load window), so only an
                // explicitly highlighted item is picked.
                const [firstDisplayed] = itemsDisplayed.value;

                if (!props.remote && itemsDisplayed.value.length === 1 && firstDisplayed) {
                    choose(firstDisplayed);

                    return;
                }

                if (!props.remote && selected.value.length === 0) {
                    if (firstDisplayed) {
                        choose(firstDisplayed);
                    }

                    return;
                }

                hide();

                return;
            }

            if (ev.key === 'Escape') {
                // Open: close the list, and keep the key from an enclosing
                // dialog. Closed: clear the term (the selection stays).
                if (isDisplayed.value) {
                    ev.stopPropagation();
                    hide();

                    return;
                }

                if (props.remote && (q.value !== '' || typeof searchTimer !== 'undefined')) {
                    clearSearchTimer();
                    emit('update:search', '');
                }

                q.value = '';

                return;
            }

            if (ev.key === 'Tab') {
                hide();
            }
        };

        return {
            theme,
            defaults,
            onInput,
            listElement,
            inputElement,

            isMulti,
            toggle,
            choose,
            pick,
            currentIndex,
            q,
            rows,
            selected,
            inputAttrs,
            listId,
            optionId,
            activeDescendant,
            display,
            onFocus,
            onClick,
            isUnset,
            onKeyUp,
            onKeyDown,
            isDisplayed,
            visuallyHidden,
        };
    },
});
</script>
<template>
    <div
        :class="[theme.root, $attrs.class]"
        :style="$attrs.style"
        :aria-busy="busy ? 'true' : undefined"
    >
        <input
            v-bind="inputAttrs()"
            ref="inputElement"
            v-model="q"
            :class="theme.input"
            :disabled="disabled"
            :placeholder="placeholder"
            role="combobox"
            aria-autocomplete="list"
            :aria-expanded="isDisplayed ? 'true' : 'false'"
            :aria-controls="listId"
            :aria-activedescendant="activeDescendant"
            @input="onInput"
            @focus="onFocus"
            @click="onClick"
            @keyup="onKeyUp"
            @keydown="onKeyDown"
        >

        <!-- Always rendered (outside the hidden dropdown) so screen readers announce the busy text. -->
        <span
            role="status"
            aria-live="polite"
            :style="visuallyHidden"
        >{{ busy ? defaults.busyContent : '' }}</span>

        <div
            v-show="isDisplayed"
            :id="listId"
            ref="listElement"
            role="listbox"
            :aria-multiselectable="isMulti ? 'true' : undefined"
            :class="theme.content"
        >
            <!-- Hidden from the listbox (options only); the live region announces it. -->
            <div
                v-if="busy"
                aria-hidden="true"
            >
                <slot
                    name="busy"
                    :class="theme.busy"
                >
                    <div :class="theme.busy">
                        {{ defaults.busyContent }}
                    </div>
                </slot>
            </div>
            <template
                v-for="(option, index) in rows"
                :key="option === null ? '__clear' : String(option.value)"
            >
                <!-- mousedown.prevent keeps the focus on the input; click picks. -->
                <div
                    v-if="option === null"
                    :id="optionId(index)"
                    role="option"
                    :aria-selected="isUnset ? 'true' : 'false'"
                    :class="[
                        theme.item,
                        {
                            [theme.itemActive]: isUnset,
                            [theme.itemCurrent]: index === currentIndex,
                        },
                    ]"
                    @mousedown.prevent
                    @click="pick(null)"
                >
                    {{ defaults.clearLabel }}
                </div>
                <FormSelectSearchEntry
                    v-else
                    :entry="option"
                    :selected="selected"
                >
                    <template #default="{ entry, active }">
                        <div
                            :id="optionId(index)"
                            role="option"
                            :aria-selected="active ? 'true' : 'false'"
                            :aria-disabled="entry.disabled ? 'true' : undefined"
                            :data-disabled="entry.disabled ? '' : undefined"
                            :class="[
                                theme.item,
                                {
                                    [theme.itemActive]: active,
                                    [theme.itemCurrent]: index === currentIndex,
                                },
                            ]"
                            @mousedown.prevent
                            @click="choose(entry)"
                        >
                            {{ entry.label }}
                            <span
                                v-if="entry.description"
                                :class="theme.itemDescription"
                            >
                                {{ entry.description }}
                            </span>
                        </div>
                    </template>
                </FormSelectSearchEntry>
            </template>
        </div>

        <div
            v-if="isMulti"
            :class="theme.selected"
        >
            <slot
                name="selected"
                :items="selected"
                :toggle="toggle"
            >
                <button
                    v-for="item in selected"
                    :key="String(item.value)"
                    type="button"
                    :class="theme.selectedItem"
                    :disabled="disabled"
                    @click="toggle(item)"
                >
                    {{ item.label }}
                    <span
                        :class="theme.selectedItemRemove"
                        aria-hidden="true"
                    >&times;</span>
                </button>
            </slot>
        </div>
    </div>
</template>
