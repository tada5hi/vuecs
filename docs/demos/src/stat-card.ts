import elements, { VCStatCard } from '@vuecs/elements';
import { createApp, h } from 'vue';
import type { CSSProperties } from 'vue';
import { installIframeBridge } from './iframe-bridge';
import { installVuecs } from './shared';

/*
 * Three tiles side by side: a linked card (hover state via the
 * `interactive` theme variant), a plain card with a subtitle + relative
 * timestamp, and a card still loading its figure (placeholder `–`).
 */
const gridStyle: CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(12rem, 1fr))',
    gap: '1rem',
    maxWidth: '44rem',
};

const app = createApp({
    setup() {
        const lastLogin = new Date(Date.now() - 12 * 60 * 1000);

        return () => h('div', { style: gridStyle }, [
            h(VCStatCard, {
                label: 'Sessions',
                value: 12,
                subtitle: 'Firefox 147 · macOS',
                timestamp: lastLogin,
                to: '/users/1/security/sessions',
            }),
            h(VCStatCard, {
                label: 'Roles',
                value: 4,
                subtitle: 'admin, editor, viewer, auditor',
            }),
            h(VCStatCard, { label: 'Permissions', value: undefined }),
        ]);
    },
});

installVuecs(app);
app.use(elements);
app.mount('#app');

installIframeBridge();
