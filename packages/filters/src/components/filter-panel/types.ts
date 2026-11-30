import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

export type FilterPanelThemeClasses = {
    /** The `<aside>` container. */
    root: string;
    /** Header strip holding the title and the reset button. */
    header: string;
    /** Title element. */
    title: string;
    /** Reset button. */
    reset: string;
    /** Body holding the filters, one section per child. */
    body: string;
};

export type FilterPanelDefaults = {
    /** Title when no `title` is passed. */
    title: string;
    /** Reset button label when no `resetLabel` is passed. */
    resetLabel: string;
};

export type FilterPanelSlots = {
    /** The filters; each direct child becomes one ruled section. */
    default?: Record<string, never>;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterPanel?: ThemeElementDefinition<FilterPanelThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        filterPanel?: ComponentDefaultValues<FilterPanelDefaults>;
    }
}
