import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

/** One label / value pair of a `<VCDescriptionList>`. */
export type DescriptionListItem = {
    /** Stable identifier — names the `value-<key>` / `label-<key>` slots. */
    key: string;
    /** Term text (`<dt>`). */
    label: string;
    /** Description text (`<dd>`). `undefined` / `null` / `''` render the placeholder. */
    value?: string | number | null;
    /** Skip the pair entirely. */
    hidden?: boolean;
};

export type DescriptionListThemeClasses = {
    /** The `<dl>` grid. */
    root: string;
    /** Per-pair `<div>` wrapper — keeps a pair in one grid cell. */
    item: string;
    /** The `<dt>` (label). */
    term: string;
    /** The `<dd>` (value). */
    description: string;
};

export type DescriptionListDefaults = {
    /** Shown in a `<dd>` whose value is empty. */
    placeholder: string;
};

export type DescriptionListLabelSlotProps = {
    /** The item being rendered. */
    item: DescriptionListItem;
    /** The item's `label`. */
    label: string;
};

export type DescriptionListValueSlotProps = {
    /** The item being rendered. */
    item: DescriptionListItem;
    /** The item's `value`. */
    value: DescriptionListItem['value'];
    /** The resolved placeholder (prop → global default → `–`). */
    placeholder: string;
};

/**
 * Dynamic per-item slots: `label-<key>` replaces the `<dt>` content,
 * `value-<key>` the `<dd>` content.
 */
export type DescriptionListSlots = {
    [K: `label-${string}`]: DescriptionListLabelSlotProps;
} & {
    [K: `value-${string}`]: DescriptionListValueSlotProps;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        descriptionList?: ThemeElementDefinition<DescriptionListThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        descriptionList?: ComponentDefaultValues<DescriptionListDefaults>;
    }
}
