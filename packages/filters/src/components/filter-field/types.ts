import type { ThemeElementDefinition } from '@vuecs/core';

export type FilterFieldThemeClasses = {
    /** The group container. */
    root: string;
    /** Label text. */
    label: string;
};

export type FilterFieldSlots = {
    /** The control. */
    default?: Record<string, never>;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterField?: ThemeElementDefinition<FilterFieldThemeClasses>;
    }
}
