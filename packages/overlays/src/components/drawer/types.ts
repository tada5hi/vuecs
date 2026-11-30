import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

/** Edge of the viewport the drawer docks to. */
export type DrawerSide = 'right' | 'left';

export type DrawerThemeClasses = {
    /** Backdrop layer behind the drawer. */
    overlay: string;
    /** Drawer panel, fixed to its side (carries `data-side`). */
    content: string;
    /** Header region holding the title and the close button. */
    header: string;
    /** Title element. */
    title: string;
    /** Description element. */
    description: string;
    /** Close button in the header. */
    close: string;
    /** Scrollable body region (default slot). */
    body: string;
    /** Footer region (`footer` slot). */
    footer: string;
};

export type DrawerDefaults = {
    /** Accessible label of the close button when no `closeLabel` is passed. */
    closeLabel: string;
};

export type DrawerTriggerSlotProps = {
    /** Current open state, for aria and visual cues. */
    open: boolean;
};

export type DrawerSlots = {
    /** Drawer body content. */
    default?: Record<string, never>;
    /** Element that opens the drawer. */
    trigger?: DrawerTriggerSlotProps;
    /** Title content, replaces the `title` prop. */
    title?: Record<string, never>;
    /** Description content, replaces the `description` prop. */
    description?: Record<string, never>;
    /** Footer content. The footer region is omitted without it. */
    footer?: Record<string, never>;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        drawer?: ThemeElementDefinition<DrawerThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        drawer?: ComponentDefaultValues<DrawerDefaults>;
    }
}
