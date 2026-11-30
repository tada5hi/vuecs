import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

/** Where the filters sit relative to the content. */
export type FilterLayoutPlacement = 'right' | 'left' | 'drawer' | 'none';

export type FilterLayoutThemeClasses = {
    /** Outer container (carries `data-placement`). */
    root: string;
    /** Wrapper around the default slot. */
    content: string;
    /** Side panel for `right` and `left` (`filters` slot). */
    panel: string;
    /** Toggle button for `drawer`. */
    toggle: string;
};

export type FilterLayoutDefaults = {
    /** Toggle button label when no `toggleLabel` is passed. */
    toggleLabel: string;
};

export type FilterLayoutToggleSlotProps = {
    /** Whether the drawer is open. */
    open: boolean;
    /** Whether the drawer is open, for an active-state cue. */
    active?: boolean;
};

export type FilterLayoutSlots = {
    /** The content beside the filters. */
    default?: Record<string, never>;
    /** The filters: a panel for `right` / `left`, the drawer body for `drawer`. */
    filters?: Record<string, never>;
    /** Replaces the toggle button label for `drawer`. */
    toggle?: FilterLayoutToggleSlotProps;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterLayout?: ThemeElementDefinition<FilterLayoutThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        filterLayout?: ComponentDefaultValues<FilterLayoutDefaults>;
    }
}
