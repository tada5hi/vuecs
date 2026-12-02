import type { ThemeElementDefinition } from '@vuecs/core';

export type FilterFieldThemeClasses = {
    /** The group container. */
    root: string;
    /** Label text. */
    label: string;
};

export type FilterFieldDefaultSlotProps = {
    /** The label's id, for the control's `aria-labelledby`. */
    labelId: string;
};

export type FilterFieldSlots = {
    /** The control. */
    default: FilterFieldDefaultSlotProps;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterField?: ThemeElementDefinition<FilterFieldThemeClasses>;
    }
}
