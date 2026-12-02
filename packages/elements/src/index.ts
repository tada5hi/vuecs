import type { Options } from './types';
import type { App, Plugin } from 'vue';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';


import '../assets/alert.css';
import '../assets/aspect-ratio.css';
import '../assets/avatar.css';
import '../assets/badge.css';
import '../assets/card.css';
import '../assets/collapse.css';
import '../assets/description-list.css';
import '../assets/empty-state.css';
import '../assets/separator.css';
import '../assets/stat-card.css';
import '../assets/tag.css';
import './vue';

import {
    VCAlert,
    VCAlertClose,
    VCAlertDescription,
    VCAlertTitle,
    VCAspectRatio,
    VCAvatar,
    VCBadge,
    VCCard,
    VCCardBody,
    VCCardDescription,
    VCCardFooter,
    VCCardHeader,
    VCCardPlaceholder,
    VCCardTitle,
    VCCollapse,
    VCCollapseContent,
    VCCollapseTrigger,
    VCDescriptionList,
    VCEmptyState,
    VCSeparator,
    VCStatCard,
    VCTag,
    VCTags,
    VCVisuallyHidden,
} from './components';

export * from './components';

export function install(app: App, options: Options = {}): void {
    installThemeManager(app, options);
    installDefaultsManager(app, options);

    Object.entries({
        VCSeparator,
        VCTag,
        VCTags,
        VCAvatar,
        VCAspectRatio,
        VCVisuallyHidden,
        VCBadge,
        VCCard,
        VCCardHeader,
        VCCardTitle,
        VCCardDescription,
        VCCardBody,
        VCCardFooter,
        VCCardPlaceholder,
        VCCollapse,
        VCCollapseTrigger,
        VCCollapseContent,
        VCAlert,
        VCAlertTitle,
        VCAlertDescription,
        VCAlertClose,
        VCEmptyState,
        VCStatCard,
        VCDescriptionList,
    }).forEach(([name, component]) => {
        app.component(name, component);
    });
}

export default { install } satisfies Plugin<[Options?]>;

export type { Options } from './types';
