import elements, { VCBadge, VCDescriptionList } from '@vuecs/elements';
import type { DescriptionListItem } from '@vuecs/elements';
import { VCTimeago } from '@vuecs/timeago';
import { createApp, h } from 'vue';
import type { CSSProperties } from 'vue';
import { installIframeBridge } from './iframe-bridge';
import { installVuecs } from './shared';

/*
 * Two lists sharing `min-column-width`, so their columns line up across
 * the sections. `value-<key>` slots render a badge and a relative time;
 * `hidden` drops a pair, and an empty value shows the `–` placeholder.
 */
const sessionItems: DescriptionListItem[] = [
    {
        key: 'subject',
        label: 'Subject',
        value: 'peter',
    },
    { key: 'status', label: 'Status' },
    {
        key: 'ip',
        label: 'IP address',
        value: '10.0.4.17',
    },
    {
        key: 'agent',
        label: 'User agent',
        value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4) Gecko/20100101 Firefox/147.0',
    },
];

const timeItems: DescriptionListItem[] = [
    { key: 'created', label: 'Created at' },
    { key: 'expires', label: 'Expires at' },
    {
        key: 'revoked',
        label: 'Revoked at',
        value: null,
    },
    {
        key: 'internal',
        label: 'Internal id',
        value: '9f1c…',
        hidden: true,
    },
];

const stackStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '1.5rem',
    maxWidth: '44rem',
};

const app = createApp({
    setup() {
        const created = new Date(Date.now() - 3 * 60 * 60 * 1000);
        const expires = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);

        return () => h('div', { style: stackStyle }, [
            h(VCDescriptionList, { items: sessionItems, minColumnWidth: '12rem' }, { 'value-status': () => h(VCBadge, { color: 'success', variant: 'soft' }, () => 'active') }),
            h(VCDescriptionList, { items: timeItems, minColumnWidth: '12rem' }, {
                'value-created': () => h(VCTimeago, { datetime: created }),
                'value-expires': () => h(VCTimeago, { datetime: expires }),
            }),
        ]);
    },
});

installVuecs(app);
app.use(elements);
app.mount('#app');

installIframeBridge();
