import type { ComponentDefaultValues } from '@vuecs/core';

export type FilterSelectDefaults = {
    /** Label of the "any" option when no `anyLabel` is passed. */
    anyLabel: string;
};

declare module '@vuecs/core' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public contract.
    interface ComponentDefaults {
        filterSelect?: ComponentDefaultValues<FilterSelectDefaults>;
    }
}
