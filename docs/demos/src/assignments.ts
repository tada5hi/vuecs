import assignments from '@vuecs/assignments';
import overlays from '@vuecs/overlays';
import { createApp, h } from 'vue';
import Assignments from './assignments.demo.vue';
import { announceProps, installIframeBridge, propState } from './iframe-bridge';
import { installVuecs } from './shared';

const app = createApp({
    setup() {
        return () => h(Assignments, { ...propState.value });
    },
});

installVuecs(app);
app.use(assignments);
// The alert-dialog manager behind `useAlertDialog()` (confirm remove).
app.use(overlays);
app.mount('#app');

announceProps(
    {
        canAssign: {
            type: 'boolean',
            default: true,
            section: 'Permissions',
        },
        canUnassign: {
            type: 'boolean',
            default: true,
            section: 'Permissions',
        },
        canSearch: {
            type: 'boolean',
            default: true,
            section: 'Permissions',
        },
        confirmRemove: {
            type: 'boolean',
            default: false,
            section: 'Features',
            label: 'confirm remove',
        },
        createControl: {
            type: 'boolean',
            default: false,
            section: 'Features',
            label: 'create control',
        },
    },
    {
        canAssign: true,
        canUnassign: true,
        canSearch: true,
        confirmRemove: false,
        createControl: false,
    },
);

installIframeBridge();
