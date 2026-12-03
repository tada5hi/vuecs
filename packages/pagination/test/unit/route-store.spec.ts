import {
    describe,
    expect,
    it,
} from 'vitest';
import { flushPromises } from '@vue/test-utils';
import { useFilterState } from '@vuecs/filters';
import { createRouteFilterStore } from '@vuecs/filters/router';
import { createMemoryHistory, createRouter } from 'vue-router';
import { usePaginationState } from '../../src';

async function setup(initial: string) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
    });

    await router.push(initial);
    await router.isReady();

    const state = usePaginationState(createRouteFilterStore(router), { limit: 10 });
    const filters = useFilterState(state.store, ['q'] as const);

    const navigations: string[] = [];

    router.afterEach((to) => {
        navigations.push(to.fullPath);
    });

    return {
        router,
        state,
        filters,
        navigations,
    };
}

function settle() {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    }).then(() => flushPromises());
}

describe('usePaginationState over a route store', () => {
    it('should read the page from the query', async () => {
        const { state } = await setup('/?page=3');

        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(20);
    });

    it('should write the page and remove it for page 1', async () => {
        const { state, router } = await setup('/?q=a');

        state.set(4);
        await settle();
        expect(router.currentRoute.value.fullPath).toBe('/?q=a&page=4');

        state.set(1);
        await settle();
        expect(router.currentRoute.value.fullPath).toBe('/?q=a');
    });

    it('should change the filter and return to page 1 in one navigation', async () => {
        const {
            filters,
            router,
            navigations,
        } = await setup('/?q=a&page=3');

        filters.set({ q: 'b' });
        await settle();

        expect(navigations).toEqual(['/?q=b']);
        expect(router.currentRoute.value.fullPath).toBe('/?q=b');
    });

    it('should return to page 1 when a filter write follows a page write in one tick', async () => {
        const {
            state,
            filters,
            router,
            navigations,
        } = await setup('/?q=a');

        state.set(3);
        filters.set({ q: 'b' });
        await settle();

        expect(navigations).toEqual(['/?q=b']);
        expect(router.currentRoute.value.fullPath).toBe('/?q=b');
    });

    it('should return to page 1 when a filter write lands while a page navigation is pending', async () => {
        const {
            state,
            filters,
            router,
        } = await setup('/?q=a');

        const gate = Promise.withResolvers<void>();
        const release = () => gate.resolve();
        let hold = true;

        router.beforeEach(() => (hold ? gate.promise : undefined));

        state.set(3);
        await flushPromises();
        hold = false;

        expect(router.currentRoute.value.fullPath).toBe('/?q=a');

        filters.set({ q: 'b' });
        await flushPromises();
        release();
        await settle();

        expect(router.currentRoute.value.fullPath).toBe('/?q=b');
    });

    it('should reset the filters and the page in one navigation', async () => {
        const {
            filters,
            router,
            navigations,
        } = await setup('/?q=a&page=3');

        filters.reset();
        await settle();

        expect(navigations).toEqual(['/']);
        expect(router.currentRoute.value.fullPath).toBe('/');
    });

    it('should keep the page that back / forward restores', async () => {
        const {
            router,
            state,
            navigations,
        } = await setup('/?q=a&page=3');

        await router.push('/?q=b&page=3');
        await router.push('/?q=b');

        router.back();
        await settle();
        expect(router.currentRoute.value.fullPath).toBe('/?q=b&page=3');
        expect(state.page.value).toBe(3);

        router.back();
        await settle();
        expect(router.currentRoute.value.fullPath).toBe('/?q=a&page=3');
        expect(state.page.value).toBe(3);

        expect(navigations).toEqual([
            '/?q=b&page=3',
            '/?q=b',
            '/?q=b&page=3',
            '/?q=a&page=3',
        ]);
    });

    it('should keep the page that back / forward restores with a limit in the route', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/', component: { template: '<div />' } }],
        });

        await router.push('/?limit=20&page=3');
        await router.isReady();

        const store = createRouteFilterStore(router);
        const state = usePaginationState(store, { limit: () => Number(store.values.value.limit ?? 10) });

        await router.push('/?limit=10&page=2');
        await settle();
        expect(state.page.value).toBe(2);

        const navigations: string[] = [];

        router.afterEach((to) => {
            navigations.push(to.fullPath);
        });

        router.back();
        await settle();

        expect(router.currentRoute.value.fullPath).toBe('/?limit=20&page=3');
        expect(navigations).toEqual(['/?limit=20&page=3']);
        expect(state.page.value).toBe(3);
        expect(state.offset.value).toBe(40);
    });

    it('should keep the page that back / forward restores when only the limit differs', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/', component: { template: '<div />' } }],
        });

        await router.push('/?limit=20&page=3');
        await router.isReady();

        const store = createRouteFilterStore(router);
        const state = usePaginationState(store, { limit: () => Number(store.values.value.limit ?? 10) });

        await router.push('/?limit=10&page=3');
        await settle();
        expect(router.currentRoute.value.fullPath).toBe('/?limit=10&page=3');

        const navigations: string[] = [];

        router.afterEach((to) => {
            navigations.push(to.fullPath);
        });

        router.back();
        await settle();

        expect(router.currentRoute.value.fullPath).toBe('/?limit=20&page=3');
        expect(navigations).toEqual(['/?limit=20&page=3']);
        expect(state.offset.value).toBe(40);
    });

    it('should change a limit written through its store and return to page 1 in one navigation', async () => {
        const router = createRouter({
            history: createMemoryHistory(),
            routes: [{ path: '/', component: { template: '<div />' } }],
        });

        await router.push('/?limit=20&page=3');
        await router.isReady();

        const store = createRouteFilterStore(router);
        const state = usePaginationState(store, { limit: () => Number(store.values.value.limit ?? 10) });
        const navigations: string[] = [];

        router.afterEach((to) => {
            navigations.push(to.fullPath);
        });

        state.store.set({ limit: '50' });
        await settle();

        expect(navigations).toEqual(['/?limit=50']);
        expect(state.page.value).toBe(1);
    });
});
