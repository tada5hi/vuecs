import type { App, Component, Plugin } from 'vue';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { Options } from './types';

import './vue';

import { VCAssignDialog, VCAssignments } from './components';

export * from './components';
export * from './types';

export function install(app: App, options: Options = {}): void {
    installThemeManager(app, options);
    installDefaultsManager(app, options);

    // Both are exported as generic function types; the runtime values are
    // still Vue components. Cast back for registration.
    app.component('VCAssignments', VCAssignments as Component);
    app.component('VCAssignDialog', VCAssignDialog as Component);
}

export default { install } satisfies Plugin<[Options?]>;
