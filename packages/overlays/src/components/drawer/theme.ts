import type { ComponentThemeDefinition } from '@vuecs/core';
import type { DrawerThemeClasses } from './types';

export const drawerThemeDefaults: ComponentThemeDefinition<DrawerThemeClasses> = {
    classes: {
        overlay: 'vc-drawer-overlay',
        content: 'vc-drawer-content',
        header: 'vc-drawer-header',
        title: 'vc-drawer-title',
        description: 'vc-drawer-description',
        close: 'vc-drawer-close',
        body: 'vc-drawer-body',
        footer: 'vc-drawer-footer',
    },
};
