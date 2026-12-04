import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import { createMemoryHistory, createRouter } from 'vue-router';
import { createRouteFilterStore } from '../../src/router';

async function createTestRouter(guard?: () => Promise<void>) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
    });

    if (guard) {
        router.beforeEach(guard);
    }

    await router.push('/');

    return router;
}

function flushMicrotasks() {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    });
}

describe('createRouteFilterStore', () => {
    it('should merge writes made in one tick into one navigation', async () => {
        const router = await createTestRouter();
        const replace = vi.spyOn(router, 'replace');
        const store = createRouteFilterStore(router);

        store.set({ q: 'john' });
        store.set({ sort: '-createdAt' });
        await flushMicrotasks();

        expect(router.currentRoute.value.query).toEqual({ q: 'john', sort: '-createdAt' });
        expect(replace).toHaveBeenCalledTimes(1);
    });

    it('should keep a key written while an earlier navigation is still pending', async () => {
        const gate = Promise.withResolvers<void>();
        const release = () => gate.resolve();
        let hold = false;
        const router = await createTestRouter(() => (hold ? gate.promise : Promise.resolve()));
        const store = createRouteFilterStore(router);

        hold = true;
        store.set({ sort: 'name' });
        await flushMicrotasks();

        // the first navigation waits in its guard; the route still has no `sort`
        expect(router.currentRoute.value.query).toEqual({});

        hold = false;
        store.set({ path: 'sales' });
        await flushMicrotasks();
        release();
        await flushMicrotasks();

        expect(router.currentRoute.value.query).toEqual({ sort: 'name', path: 'sales' });
    });

    it('should not carry a pending write into another page', async () => {
        const gate = Promise.withResolvers<void>();
        let hold = false;
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/a', component: { template: '<div />' } },
                { path: '/b', component: { template: '<div />' } },
            ],
        });

        router.beforeEach(() => (hold ? gate.promise : undefined));
        await router.push('/a');

        const store = createRouteFilterStore(router);

        hold = true;
        store.set({ sort: 'name' });
        await flushMicrotasks();

        hold = false;
        await router.push('/b');
        store.set({ q: 'john' });
        await flushMicrotasks();
        gate.resolve();
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/b');
        expect(router.currentRoute.value.query).toEqual({ q: 'john' });
    });

    it('should drop a write made while a navigation to another page is pending', async () => {
        const gate = Promise.withResolvers<void>();
        let hold = false;
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/a', component: { template: '<div />' } },
                { path: '/b', component: { template: '<div />' } },
            ],
        });

        // Holds the navigation where a lazy page chunk would load: after
        // every `beforeEach` guard.
        router.beforeResolve(() => (hold ? gate.promise : undefined));
        await router.push('/a');

        const store = createRouteFilterStore(router);
        const replace = vi.spyOn(router, 'replace');

        hold = true;

        const leaving = router.push('/b');

        await flushMicrotasks();

        // a debounced search fires while the next page still loads
        store.set({ q: 'john' });
        await flushMicrotasks();
        hold = false;
        gate.resolve();
        await leaving;
        await flushMicrotasks();

        expect(replace).not.toHaveBeenCalled();
        expect(router.currentRoute.value.path).toEqual('/b');
        expect(router.currentRoute.value.query).toEqual({});
    });

    it('should keep dropping writes when a superseded navigation settles before the newer one', async () => {
        const gates: Record<string, PromiseWithResolvers<void>> = {
            '/b': Promise.withResolvers<void>(),
            '/c': Promise.withResolvers<void>(),
        };
        const router = createRouter({
            history: createMemoryHistory(),
            routes: ['/a', '/b', '/c'].map((path) => ({ path, component: { template: '<div />' } })),
        });

        router.beforeResolve((to) => gates[to.path]?.promise);
        await router.push('/a');

        const store = createRouteFilterStore(router);
        const toB = router.push('/b');

        await flushMicrotasks();

        const toC = router.push('/c');

        await flushMicrotasks();

        // the navigation to /b settles (cancelled) while /c still loads
        gates['/b'].resolve();
        await toB;

        store.set({ q: 'john' });
        await flushMicrotasks();
        gates['/c'].resolve();
        await toC;
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/c');
        expect(router.currentRoute.value.query).toEqual({});
    });

    it('should accept writes again once a navigation to another page failed with an error', async () => {
        let fail = false;
        const router = createRouter({
            history: createMemoryHistory(),
            routes: ['/a', '/b'].map((path) => ({ path, component: { template: '<div />' } })),
        });

        router.beforeResolve(() => {
            if (fail) {
                throw new Error('chunk failed');
            }
        });
        router.onError(() => {});
        await router.push('/a');

        const store = createRouteFilterStore(router);

        fail = true;
        await router.push('/b').catch(() => {});
        fail = false;

        store.set({ q: 'john' });
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/a');
        expect(router.currentRoute.value.query).toEqual({ q: 'john' });
    });

    it('should accept writes again once a navigation is redirected back to the current page', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: ['/a', '/b'].map((path) => ({ path, component: { template: '<div />' } })),
        });

        router.beforeResolve((to) => (to.path === '/b' ? '/a' : undefined));
        await router.push('/a');

        const store = createRouteFilterStore(router);

        await router.push('/b');
        store.set({ q: 'john' });
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/a');
        expect(router.currentRoute.value.query).toEqual({ q: 'john' });
    });

    it('should keep dropping writes when a superseded navigation passes the guards after a newer one', async () => {
        const holdB = Promise.withResolvers<void>();
        const holdC = Promise.withResolvers<void>();
        const router = createRouter({
            history: createMemoryHistory(),
            routes: ['/a', '/b', '/c'].map((path) => ({ path, component: { template: '<div />' } })),
        });

        // an app guard registered before the store holds the navigation to /b
        router.beforeEach((to) => (to.path === '/b' ? holdB.promise : undefined));
        router.beforeResolve((to) => (to.path === '/c' ? holdC.promise : undefined));
        await router.push('/a');

        const store = createRouteFilterStore(router);
        const toB = router.push('/b');

        await flushMicrotasks();

        const toC = router.push('/c');

        await flushMicrotasks();

        // /b passes the store's guard after /c did, then is cancelled
        holdB.resolve();
        await toB;

        store.set({ q: 'john' });
        await flushMicrotasks();
        holdC.resolve();
        await toC;
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/c');
        expect(router.currentRoute.value.query).toEqual({});
    });

    it('should accept writes again once a navigation to another page was aborted', async () => {
        let block = false;
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [
                { path: '/a', component: { template: '<div />' } },
                { path: '/b', component: { template: '<div />' } },
            ],
        });

        router.beforeEach(() => !block);
        await router.push('/a');

        const store = createRouteFilterStore(router);

        block = true;
        await router.push('/b');
        block = false;

        store.set({ q: 'john' });
        await flushMicrotasks();

        expect(router.currentRoute.value.path).toEqual('/a');
        expect(router.currentRoute.value.query).toEqual({ q: 'john' });
    });

    it('should remove a key written empty', async () => {
        const router = await createTestRouter();
        const store = createRouteFilterStore(router);

        store.set({ q: 'john', in: 'name' });
        await flushMicrotasks();
        store.set({ q: '', in: null });
        await flushMicrotasks();

        expect(router.currentRoute.value.query).toEqual({});
    });

    it('should share one batch between two stores on one router', async () => {
        const router = await createTestRouter();
        const replace = vi.spyOn(router, 'replace');

        createRouteFilterStore(router).set({ a: '1' });
        createRouteFilterStore(router).set({ b: '2' });
        await flushMicrotasks();

        expect(router.currentRoute.value.query).toEqual({ a: '1', b: '2' });
        expect(replace).toHaveBeenCalledTimes(1);
    });

    it('should read string query values only', async () => {
        const router = await createTestRouter();

        await router.replace('/?a=x&b=1&b=2&c=');

        expect(createRouteFilterStore(router).values.value).toEqual({ a: 'x' });
    });

    it('should keep the hash of the current route', async () => {
        const router = await createTestRouter();
        const store = createRouteFilterStore(router);

        await router.push('/#section');
        store.set({ q: 'john' });
        await flushMicrotasks();

        expect(router.currentRoute.value.query).toEqual({ q: 'john' });
        expect(router.currentRoute.value.hash).toBe('#section');
    });

    it('should resolve a write once the route holds it', async () => {
        const router = await createTestRouter();
        const store = createRouteFilterStore(router);

        await store.set({ q: 'a' });

        expect(store.values.value.q).toBe('a');
    });

    it('should resolve a superseded write only with the navigation that carries it', async () => {
        // each held navigation waits on its own gate
        const gates: PromiseWithResolvers<void>[] = [];
        let hold = false;
        const router = await createTestRouter(() => {
            if (!hold) {
                return Promise.resolve();
            }

            const gate = Promise.withResolvers<void>();

            gates.push(gate);

            return gate.promise;
        });
        const store = createRouteFilterStore(router);
        const query = () => ({ ...router.currentRoute.value.query });
        let seen: Record<string, unknown> | undefined;

        hold = true;

        const p1 = store.set({ q: 'a' });

        Promise.resolve(p1).then(() => {
            seen = query();
        });
        await flushMicrotasks();

        const p2 = store.set({ r: 'b' });

        await flushMicrotasks();
        expect(gates).toHaveLength(2);

        // the first navigation passes its guard and is cancelled by the
        // second, which carries its key and is still held
        gates[0].resolve();
        await flushMicrotasks();

        expect(seen).toBeUndefined();

        gates[1].resolve();
        await p1;
        await p2;

        expect(seen).toEqual({ q: 'a', r: 'b' });
        expect(query()).toEqual({ q: 'a', r: 'b' });
    });

    it.each([
        ['aborted', () => false],
        ['rejected', () => {
            throw new Error('guard failed');
        }],
    ])('should resolve a superseded write whose navigation was %s only with the navigation that carries it', async (_, fail) => {
        // the first held navigation fails in its guard, the second passes
        const gates: PromiseWithResolvers<void>[] = [];
        let hold = false;
        const router = await createTestRouter();

        router.beforeEach(async () => {
            if (!hold) {
                return undefined;
            }

            const gate = Promise.withResolvers<void>();
            const first = gates.length === 0;

            gates.push(gate);
            await gate.promise;

            return first ? fail() : undefined;
        });
        router.onError(() => {});

        const store = createRouteFilterStore(router);
        const query = () => ({ ...router.currentRoute.value.query });
        let seen: Record<string, unknown> | undefined;

        hold = true;

        const p1 = store.set({ q: 'a' });

        Promise.resolve(p1).then(() => {
            seen = query();
        });
        await flushMicrotasks();

        const p2 = store.set({ r: 'b' });

        await flushMicrotasks();
        expect(gates).toHaveLength(2);

        gates[0].resolve();
        await flushMicrotasks();

        expect(seen).toBeUndefined();

        gates[1].resolve();
        await p1;
        await p2;

        expect(seen).toEqual({ q: 'a', r: 'b' });
    });

    it('should resolve a write that router.replace rejects synchronously and accept the next write', async () => {
        const router = await createTestRouter();
        const store = createRouteFilterStore(router);

        // a lone surrogate cannot be URI-encoded: `replace` throws before it returns a promise
        await store.set({ q: '\uD800' });

        expect(router.currentRoute.value.query).toEqual({});

        await store.set({ r: 'b' });

        expect(router.currentRoute.value.query).toEqual({ r: 'b' });
    });

    it('should keep an earlier pending write waiting when a later write throws synchronously', async () => {
        const gate = Promise.withResolvers<void>();
        let hold = false;
        const router = await createTestRouter(() => (hold ? gate.promise : Promise.resolve()));
        const store = createRouteFilterStore(router);
        let settled = false;

        hold = true;

        const p1 = store.set({ a: '1' });

        Promise.resolve(p1).then(() => {
            settled = true;
        });
        await flushMicrotasks();

        hold = false;
        await store.set({ q: '\uD800' });

        expect(settled).toBe(false);

        gate.resolve();
        await p1;

        expect(router.currentRoute.value.query).toEqual({ a: '1' });
    });

    it('should resolve an empty write at once without navigating', async () => {
        const router = await createTestRouter();
        const replace = vi.spyOn(router, 'replace');
        const store = createRouteFilterStore(router);
        const settled = vi.fn();

        Promise.resolve(store.set({})).then(settled);
        await Promise.resolve();
        await Promise.resolve();

        expect(settled).toHaveBeenCalled();

        await flushMicrotasks();
        expect(replace).not.toHaveBeenCalled();
    });

    it('should resolve a write whose navigation a guard aborted', async () => {
        let block = false;
        const router = await createTestRouter();

        router.beforeEach(() => !block);

        const store = createRouteFilterStore(router);

        block = true;
        await store.set({ q: 'a' });

        expect(store.values.value.q).toBeUndefined();
    });

    it('should resolve a write whose navigation a guard failed with an error', async () => {
        let fail = false;
        const router = await createTestRouter();

        router.beforeEach(() => {
            if (fail) {
                throw new Error('guard failed');
            }
        });
        router.onError(() => {});

        const store = createRouteFilterStore(router);

        fail = true;
        await store.set({ q: 'a' });

        expect(store.values.value.q).toBeUndefined();
    });

    it('should resolve a write dropped while leaving the page at once', async () => {
        const gate = Promise.withResolvers<void>();
        const router = createRouter({
            history: createMemoryHistory(),
            routes: ['/a', '/b'].map((path) => ({ path, component: { template: '<div />' } })),
        });

        router.beforeResolve((to) => (to.path === '/b' ? gate.promise : undefined));
        await router.push('/a');

        const store = createRouteFilterStore(router);
        const leaving = router.push('/b');

        await flushMicrotasks();

        const settled = vi.fn();

        Promise.resolve(store.set({ q: 'a' })).then(settled);
        await Promise.resolve();
        await Promise.resolve();

        expect(settled).toHaveBeenCalled();

        gate.resolve();
        await leaving;
    });

    it('should not leave an unhandled rejection when a guard throws', async () => {
        let fail = false;
        const router = await createTestRouter(async () => {
            if (fail) {
                throw new Error('guard failed');
            }
        });
        const store = createRouteFilterStore(router);
        const unhandled = vi.fn();

        router.onError(() => {});
        process.on('unhandledRejection', unhandled);

        fail = true;
        store.set({ q: 'john' });
        await flushMicrotasks();
        await flushMicrotasks();
        process.off('unhandledRejection', unhandled);

        expect(unhandled).not.toHaveBeenCalled();
    });
});
