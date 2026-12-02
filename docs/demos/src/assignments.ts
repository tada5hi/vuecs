import assignments from '@vuecs/assignments';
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
    },
    {
        canAssign: true,
        canUnassign: true,
        canSearch: true,
    },
);

installIframeBridge();
