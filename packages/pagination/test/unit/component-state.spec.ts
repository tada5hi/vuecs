// @vitest-environment jsdom
import {
    describe,
    expect,
    it,
} from 'vitest';
import { mount } from '@vue/test-utils';
import { installDefaultsManager, installThemeManager } from '@vuecs/core';
import type { App } from 'vue';
import { nextTick, shallowRef } from 'vue';
import { VCPagination, usePaginationState } from '../../src';
import type { FilterStore } from '@vuecs/filters';
import type { PaginationMeta } from '../../src';

const themePlugin = {
    install: (app: App) => {
        installThemeManager(app);
        installDefaultsManager(app);
    },
};

function createStore(initial: Record<string, string> = {}): FilterStore {
    const values = shallowRef<Record<string, string>>(initial);

    return {
        values,
        set(patch) {
            const next = { ...values.value };

            for (const [key, value] of Object.entries(patch)) {
                if (value) {
                    next[key] = value;
                } else {
                    delete next[key];
                }
            }

            values.value = next;
        },
    };
}

const activePage = (wrapper: ReturnType<typeof mount>) => wrapper
    .find('button[data-type="page"][data-selected]')
    .text()
    .trim();

const findPageButton = (wrapper: ReturnType<typeof mount>, page: number) => wrapper
    .findAll('button[data-type="page"]')
    .find((b) => b.text().trim() === String(page));

describe('VCPagination :state', () => {
    it('should read offset and limit from the state', () => {
        const state = usePaginationState(createStore({ page: '3' }), { limit: 10 });
        const wrapper = mount(VCPagination, {
            props: { total: 100, state },
            global: { plugins: [themePlugin] },
        });

        expect(activePage(wrapper)).toBe('3');
    });

    it('should write a page change to the state and still emit load', async () => {
        const store = createStore();
        const state = usePaginationState(store, { limit: 10 });
        const wrapper = mount(VCPagination, {
            props: { total: 100, state },
            global: { plugins: [themePlugin] },
        });

        await findPageButton(wrapper, 2)!.trigger('click');

        expect(store.values.value).toEqual({ page: '2' });

        const meta = wrapper.emitted('load')![0][0] as PaginationMeta;

        expect(meta.page).toBe(2);
        expect(meta.offset).toBe(10);
        expect(meta.limit).toBe(10);

        await nextTick();
        expect(activePage(wrapper)).toBe('2');
    });

    it('should follow a page that arrives in the store from outside', async () => {
        const store = createStore();
        const state = usePaginationState(store, { limit: 10 });
        const wrapper = mount(VCPagination, {
            props: { total: 100, state },
            global: { plugins: [themePlugin] },
        });

        store.set({ page: '5' });
        await nextTick();

        expect(activePage(wrapper)).toBe('5');
    });

    it('should not write when busy', async () => {
        const store = createStore();
        const state = usePaginationState(store, { limit: 10 });
        const wrapper = mount(VCPagination, {
            props: {
                total: 100,
                state,
                busy: true,
            },
            global: { plugins: [themePlugin] },
        });

        await findPageButton(wrapper, 2)!.trigger('click');

        expect(store.values.value).toEqual({});
        expect(wrapper.emitted('load')).toBeFalsy();
    });
});
