import type VCAssignDialog from './components/AssignDialog.vue';
import type VCAssignments from './components/Assignments.vue';

declare module 'vue' {
    // eslint-disable-next-line @typescript-eslint/naming-convention -- Preserve the public name and declaration merging.
    export interface GlobalComponents {
        VCAssignments: typeof VCAssignments;
        VCAssignDialog: typeof VCAssignDialog;
    }
}
