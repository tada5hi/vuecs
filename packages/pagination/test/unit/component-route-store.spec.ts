// @vitest-environment jsdom
import {
    describe,
    expect,
    it,
} from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import { createRouteFilterStore } from '@vuecs/filters/router';
import type { App } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { VCPagination, usePaginationState } from '../../src';
import type { PaginationMeta } from '../../src';

const themePlugin = {
    install: (app: App) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

async function setup(initial: string, busy: boolean) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/', component: { template: '<div />' } }],
    });

    await router.push(initial);
    await router.isReady();

    const state = usePaginationState(createRouteFilterStore(router), { limit: 10 });

    const navigations: string[] = [];

    router.afterEach((to) => {
        navigations.push(to.fullPath);
    });

    const wrapper = mount(VCPagination, {
        props: {
            total: 100,
            state,
            busy,
            clampPage: true,
        },
        global: { plugins: [themePlugin] },
    });

    return {
        router,
        wrapper,
        navigations,
    };
}

function settle() {
    return new Promise((resolve) => {
        setTimeout(resolve, 0);
    }).then(() => flushPromises());
}

describe('VCPagination :state + clampPage over a route store', () => {
    it('should write the clamp correction through the state', async () => {
        const {
            router, 
            wrapper, 
            navigations, 
        } = await setup('/?page=10', false);

        await wrapper.setProps({ total: 25 });
        await settle();

        expect(navigations).toEqual(['/?page=3']);
        expect(router.currentRoute.value.fullPath).toBe('/?page=3');

        const loads = wrapper.emitted('load')!;

        expect(loads).toHaveLength(1);
        expect((loads[0][0] as PaginationMeta).page).toBe(3);

        // The corrected page reads back in range: no second correction.
        await settle();
        expect(navigations).toHaveLength(1);
        expect(wrapper.emitted('load')).toHaveLength(1);
    });

    it('should write a correction held while busy once busy ends', async () => {
        const {
            router, 
            wrapper, 
            navigations, 
        } = await setup('/?page=10', true);

        await wrapper.setProps({ total: 25 });
        await settle();

        expect(navigations).toEqual([]);
        expect(wrapper.emitted('load')).toBeFalsy();

        await wrapper.setProps({ busy: false });
        await settle();

        expect(navigations).toEqual(['/?page=3']);
        expect(router.currentRoute.value.fullPath).toBe('/?page=3');
        expect(wrapper.emitted('load')).toHaveLength(1);
    });
});
