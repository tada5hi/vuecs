import button from '@vuecs/button';
import filters from '@vuecs/filters';
import forms from '@vuecs/forms';
import overlays from '@vuecs/overlays';
import Filters from '@vuecs-examples/shared/views/Filters.vue';
import { createApp, h } from 'vue';
import { announceProps, installIframeBridge, propState } from './iframe-bridge';
import { installVuecs } from './shared';

const app = createApp({
    setup() {
        return () => h(Filters, { ...propState.value });
    },
});

installVuecs(app);
app.use(button);
app.use(forms);
app.use(overlays);
app.use(filters);
app.mount('#app');

announceProps(
    {
        placement: {
            type: 'enum',
            options: ['right', 'left', 'drawer', 'none'],
            default: 'right',
            section: 'Layout',
        },
    },
    { placement: 'right' },
);

installIframeBridge();
