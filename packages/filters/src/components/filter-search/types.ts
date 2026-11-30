import type { ComponentDefaultValues, ThemeElementDefinition } from '@vuecs/core';

export type FilterSearchThemeClasses = {
    /** The container holding the input and the optional field select. */
    root: string;
};

export type FilterSearchDefaults = {
    /** Input placeholder and accessible name when no `placeholder` is passed. */
    placeholder: string;
    /** Accessible name of the field select. */
    searchInLabel: string;
    /** Label of the field select's default option when no `defaultFieldLabel` is passed. */
    allFieldsLabel: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ThemeElements {
        filterSearch?: ThemeElementDefinition<FilterSearchThemeClasses>;
    }
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        filterSearch?: ComponentDefaultValues<FilterSearchDefaults>;
    }
}
