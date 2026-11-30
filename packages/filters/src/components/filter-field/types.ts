import type { ThemeElementDefinition } from '@vuecs/core';

export type FilterFieldThemeClasses = {
    /** The group container. */
    root: string;
    /** Label text. */
    label: string;
};

export type FilterFieldSlots = {
    /** The control; `labelId` is the label's id, for the control's `aria-labelledby`. */
    default?: { labelId: string };
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterField?: ThemeElementDefinition<FilterFieldThemeClasses>;
    }
}
