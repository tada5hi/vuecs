import type { ComponentThemeDefinition } from '@vuecs/core';
import type { DescriptionListThemeClasses } from './types';

export const descriptionListThemeDefaults: ComponentThemeDefinition<DescriptionListThemeClasses> = {
    classes: {
        root: 'vc-description-list',
        item: 'vc-description-list-item',
        term: 'vc-description-list-term',
        description: 'vc-description-list-description',
    },
};
