import type { ComponentThemeDefinition } from '@vuecs/core';
import type { StatCardThemeClasses } from './types';

export const statCardThemeDefaults: ComponentThemeDefinition<StatCardThemeClasses> = {
    classes: {
        root: 'vc-stat-card',
        label: 'vc-stat-card-label',
        value: 'vc-stat-card-value',
        subtitle: 'vc-stat-card-subtitle',
        subtitleText: 'vc-stat-card-subtitle-text',
        timestamp: 'vc-stat-card-timestamp',
    },
};
