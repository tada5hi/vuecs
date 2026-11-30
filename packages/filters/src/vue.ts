import type { VCFilterField, VCFilterLayout, VCFilterPanel } from './components';

declare module 'vue' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
    export interface GlobalComponents {
        VCFilterField: typeof VCFilterField;
        VCFilterLayout: typeof VCFilterLayout;
        VCFilterPanel: typeof VCFilterPanel;
    }
}
