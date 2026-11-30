import type { ComponentThemeDefinition } from '@vuecs/core';
import type { FilterLayoutThemeClasses } from './types';

export const filterLayoutThemeDefaults: ComponentThemeDefinition<FilterLayoutThemeClasses> = {
    classes: {
        root: 'vc-filter-layout',
        content: 'vc-filter-layout-content',
        panel: 'vc-filter-layout-panel',
        toggle: 'vc-filter-layout-toggle',
    },
};
