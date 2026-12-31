// @vitest-environment jsdom
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import type { MockInstance } from 'vitest';
import {
    createSSRApp,
    defineComponent,
    h,
    useId,
} from 'vue';
import type { App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { flushPromises } from '@vue/test-utils';
import {
    installDefaultsManager,
    installThemeManager,
    provideHydrationStore,
} from '@vuecs/core';
import type { HydrationStore } from '@vuecs/core';
import type { NavigationItem, NavigationResolver } from '../../src';
import { VCNavItems } from '../../src';

const items: NavigationItem[] = [
    { name: 'Overview', url: '/robots' },
    { name: 'Group', children: [{ name: 'Nested', url: '/robots/nested' }] },
];

const delay = () => new Promise((resolve) => {
    setTimeout(resolve, 5);
});

const Probe = defineComponent({
    setup() {
        const id = useId();

        return () => h('i', { id });
    },
});

function buildApp(data: NavigationItem[] | NavigationResolver, store?: HydrationStore): App {
    const app = createSSRApp({
        render: () => h('div', [
            h(VCNavItems, { data }, { item: ({ data: item }: { data: { name: string } }) => h('li', [item.name, h(Probe)]) }),
            h(Probe),
        ]),
    });

    installThemeManager(app, {});
    installDefaultsManager(app, {});

    if (store) {
        provideHydrationStore(store, app);
    }

    return app;
}

/** A store whose entries cross the wire as JSON, like a server payload does. */
function createStore(payload: Record<string, string> = {}): HydrationStore & { payload: Record<string, string> } {
    return {
        payload,
        get: (key) => (key in payload ? JSON.parse(payload[key]) : undefined),
        set: (key, value) => {
            payload[key] = JSON.stringify(value);
        },
    };
}

describe('VCNavItems server render', () => {
    let warn: MockInstance;
    let error: MockInstance;
    let app: App | undefined;

    beforeEach(() => {
        warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        error = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
        app?.unmount();
        app = undefined;
        document.body.innerHTML = '';
        warn.mockRestore();
        error.mockRestore();
    });

    const hydrate = (html: string, data: NavigationItem[] | NavigationResolver, store?: HydrationStore) => {
        const root = document.createElement('div');

        root.innerHTML = html;
        document.body.appendChild(root);
        app = buildApp(data, store);
        app.mount(root);

        return root;
    };

    it('renders the items of an async resolver and hydrates them without a mismatch', async () => {
        const server = createStore();
        const html = await renderToString(buildApp(async () => {
            await delay();

            return items;
        }, server));

        expect(html).toContain('Overview');
        expect(html).toContain('Group');

        const resolver = vi.fn(async () => {
            await delay();

            return [{ name: 'Fresh', url: '/fresh' }];
        });
        const root = hydrate(html, resolver, createStore(server.payload));

        // First render: same markup, ids below the nav included.
        expect(root.innerHTML).toBe(html);
        expect(warn).not.toHaveBeenCalled();
        expect(error).not.toHaveBeenCalled();

        // The resolver still runs in the browser, so its reactive reads are tracked.
        await delay();
        await flushPromises();
        expect(resolver).toHaveBeenCalledTimes(1);
        expect(root.textContent).toBe('Fresh');
    });

    it('hydrates the handed-over items when the browser resolves synchronously', async () => {
        const server = createStore();
        const html = await renderToString(buildApp(async () => items, server));

        // e.g. `() => cachedMenu ?? fetchMenu()` with a warm browser cache.
        const root = hydrate(html, () => [{ name: 'Cached', url: '/cached' }], createStore(server.payload));

        expect(warn).not.toHaveBeenCalled();
        expect(error).not.toHaveBeenCalled();

        await flushPromises();
        expect(root.textContent).toBe('Cached');
    });

    it('reports a resolver that throws synchronously to the app error handler', async () => {
        const fail = () => {
            throw new Error('missing menu');
        };
        const serverApp = buildApp(fail, createStore());
        const onServerError = vi.fn();

        serverApp.config.errorHandler = onServerError;

        const html = await renderToString(serverApp);

        expect(html).toContain('vc-nav-items');
        expect(onServerError).toHaveBeenCalledTimes(1);

        const root = document.createElement('div');
        const onError = vi.fn();

        root.innerHTML = html;
        app = buildApp(fail, createStore());
        app.config.errorHandler = onError;
        app.mount(root);
        await flushPromises();

        expect(onError).toHaveBeenCalledTimes(1);
        expect((onError.mock.calls[0][0] as Error).message).toBe('missing menu');
    });

    it('keeps two navs of one page apart', async () => {
        const store = createStore();
        const build = (target: HydrationStore) => {
            const ssrApp = createSSRApp({ render: () => h('div', ['A', 'B'].map((name) => h(VCNavItems, { data: async () => [{ name, url: `/${name}` }] }))) });

            installThemeManager(ssrApp, {});
            installDefaultsManager(ssrApp, {});
            provideHydrationStore(target, ssrApp);

            return ssrApp;
        };

        await renderToString(build(store));

        expect(Object.values(store.payload).map((entry) => JSON.parse(entry)[0].name)).toEqual(['A', 'B']);
    });

    it('stores nothing for a sync resolver', async () => {
        const store = createStore();
        const html = await renderToString(buildApp(() => items, store));

        expect(html).toContain('Overview');
        expect(store.payload).toEqual({});
    });

    it('renders an empty nav on both sides when the resolver rejects', async () => {
        const store = createStore();
        const reject = async () => {
            throw new Error('nope');
        };
        const html = await renderToString(buildApp(reject, store));

        expect(html).not.toContain('Overview');
        expect(store.payload).toEqual({});

        const root = hydrate(html, reject, store);

        expect(root.innerHTML).toBe(html);
        expect(warn).not.toHaveBeenCalled();
    });

    it('renders an empty nav on both sides when the store cannot take the items', async () => {
        const store: HydrationStore = {
            get: () => undefined,
            set: () => {
                throw new TypeError('not serializable');
            },
        };
        const html = await renderToString(buildApp(async () => items, store));

        expect(html).not.toContain('Overview');
        expect(error).toHaveBeenCalledTimes(1);

        const root = hydrate(html, async () => items, store);

        expect(root.innerHTML).toBe(html);
        expect(warn).not.toHaveBeenCalled();
    });

    it('keeps an async nav empty on both sides without a store', async () => {
        const html = await renderToString(buildApp(async () => items));

        expect(html).not.toContain('Overview');

        const root = hydrate(html, async () => items);

        expect(root.innerHTML).toBe(html);
        expect(warn).not.toHaveBeenCalled();

        await flushPromises();
        expect(root.textContent).toContain('Overview');
    });
});
