import type { ComponentThemeDefinition } from '@vuecs/core';
import type { FilterFieldThemeClasses } from './types';

export const filterFieldThemeDefaults: ComponentThemeDefinition<FilterFieldThemeClasses> = {
    classes: {
        root: 'vc-filter-field',
        label: 'vc-filter-field-label',
    },
};
