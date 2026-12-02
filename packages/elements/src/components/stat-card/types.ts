import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

/** The figure a `<VCStatCard>` shows. `undefined` / `null` render the placeholder. */
export type StatCardValue = number | string | null | undefined;

export type StatCardThemeClasses = {
    /** Card root — a plain element, or `<VCLink>` when `to` is set (variant `interactive: true`). */
    root: string;
    /** Small heading above the figure. */
    label: string;
    /** The figure. */
    value: string;
    /** Line under the figure — holds the subtitle text and the timestamp. */
    subtitle: string;
    /** Subtitle text (`subtitle` prop or `#subtitle` slot); truncates to one line. */
    subtitleText: string;
    /** Relative-time wrapper (`timestamp` prop, rendered via `<VCTimeago>`). */
    timestamp: string;
};

export type StatCardDefaults = {
    /** Shown in place of the figure while `value` is `undefined` / `null`. */
    placeholder: string;
};

export type StatCardLabelSlotProps = {
    /** The `label` prop. */
    label: string | undefined;
};

export type StatCardValueSlotProps = {
    /** The `value` prop. */
    value: StatCardValue;
    /** The resolved placeholder (prop → global default → `–`). */
    placeholder: string;
};

export type StatCardSubtitleSlotProps = {
    /** The `subtitle` prop. */
    subtitle: string | undefined;
};

export type StatCardSlots = {
    /** Replaces the label text. */
    label?: StatCardLabelSlotProps;
    /** Replaces the figure (and its placeholder). */
    value?: StatCardValueSlotProps;
    /** Replaces the subtitle text; the timestamp still renders after it. */
    subtitle?: StatCardSubtitleSlotProps;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        statCard?: ThemeElementDefinition<StatCardThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        statCard?: ComponentDefaultValues<StatCardDefaults>;
    }
}
