import type { ComponentThemeDefinition } from '@vuecs/core';
import type { FilterPanelThemeClasses } from './types';

export const filterPanelThemeDefaults: ComponentThemeDefinition<FilterPanelThemeClasses> = {
    classes: {
        root: 'vc-filter-panel',
        header: 'vc-filter-panel-header',
        title: 'vc-filter-panel-title',
        reset: 'vc-filter-panel-reset',
        body: 'vc-filter-panel-body',
    },
};
