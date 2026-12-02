import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

/** The figure a `<VCStatCard>` shows. `undefined` / `null` / `''` render the placeholder. */
export type StatCardValue = number | string | null | undefined;

export type StatCardThemeClasses = {
    /** Card root — the `as` element / component (variant `interactive: true` with a `to` / `href` attr). */
    root: string;
    /** Small heading above the figure. */
    label: string;
    /** The figure. */
    value: string;
    /** Line under the figure — holds the subtitle text and the `#timestamp` slot. */
    subtitle: string;
    /** Subtitle text (`subtitle` prop or `#subtitle` slot); truncates to one line. */
    subtitleText: string;
    /** Wrapper of the `#timestamp` slot, after the subtitle text. */
    timestamp: string;
};

export type StatCardDefaults = {
    /** Shown in place of the figure while `value` is `undefined` / `null` / `''`. */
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
    /** Replaces the subtitle text; the `#timestamp` slot still renders after it. */
    subtitle?: StatCardSubtitleSlotProps;
    /** Rendered after the subtitle text, e.g. `<VCTimeago :datetime="…" />`. */
    timestamp?: Record<string, never>;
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
