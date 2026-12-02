import forms from '@vuecs/forms';
import FormSection from '@vuecs-examples/shared/views/FormSection.vue';
import { createApp, h } from 'vue';
import { announceProps, installIframeBridge, propState } from './iframe-bridge';
import { installVuecs } from './shared';

const app = createApp({
    setup() {
        // Enum controls carry strings; `columns` is numeric.
        return () => h(FormSection, {
            layout: propState.value.layout,
            columns: Number(propState.value.columns ?? 2),
        });
    },
});

installVuecs(app);
app.use(forms);
app.mount('#app');

announceProps(
    {
        layout: {
            type: 'enum',
            default: 'aside',
            options: ['aside', 'stacked'],
            section: 'Layout',
        },
        columns: {
            type: 'enum',
            default: '2',
            options: ['1', '2'],
            section: 'Layout',
        },
    },
    {
        layout: 'aside',
        columns: '2',
    },
);

installIframeBridge();
