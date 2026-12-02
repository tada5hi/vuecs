import elements, { VCStatCard } from '@vuecs/elements';
import { VCTimeago } from '@vuecs/timeago';
import { createApp, h } from 'vue';
import type { CSSProperties } from 'vue';
import { installIframeBridge } from './iframe-bridge';
import { installVuecs } from './shared';

/*
 * Three tiles side by side: a linked card with a subtitle + relative
 * timestamp (`as="a"` + an in-page `href`, so the iframe never navigates;
 * hover state via the `interactive` theme variant), a plain card with a
 * subtitle, and a card still loading its figure (placeholder `–`).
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
                as: 'a',
                href: '#sessions',
                label: 'Sessions',
                value: 12,
                subtitle: 'Firefox 147 · macOS',
            }, { timestamp: () => h(VCTimeago, { datetime: lastLogin }) }),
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
