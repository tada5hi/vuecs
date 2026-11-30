import type {
    VCFilterChoice,
    VCFilterField,
    VCFilterLayout,
    VCFilterPanel,
    VCFilterSearch,
    VCFilterSelect,
} from './components';

declare module 'vue' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
    export interface GlobalComponents {
        VCFilterChoice: typeof VCFilterChoice;
        VCFilterField: typeof VCFilterField;
        VCFilterLayout: typeof VCFilterLayout;
        VCFilterPanel: typeof VCFilterPanel;
        VCFilterSearch: typeof VCFilterSearch;
        VCFilterSelect: typeof VCFilterSelect;
    }
}
