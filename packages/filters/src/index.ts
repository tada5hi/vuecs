import type { App, Plugin } from 'vue';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { Options } from './types';

export * from './state';
export * from './store';
export * from './types';

export function install(app: App, options: Options = {}): void {
    installThemeManager(app, options);
    installDefaultsManager(app, options);
}

export default { install } satisfies Plugin<[Options?]>;
