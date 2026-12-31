// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import type { MockInstance } from 'vitest';
import { defineComponent, h } from 'vue';
import vuecsButton, { VCButton } from '../../src';

const LinkStub = defineComponent({
    name: 'LinkStub',
    setup(_, { slots }) {
        return () => h('a', slots.default?.());
    },
});

// An array of children is a non-function default slot for a component
// target, which Vue reports once per rendered button (#1884).
describe('VCButton render target children', () => {
    let warn: MockInstance;

    beforeEach(() => {
        warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        warn.mockRestore();
    });

    it.each([
        ['a string tag', 'a'],
        ['a component', LinkStub],
    ])('renders and updates its content without a Vue warning when `as` is %s', async (_, as) => {
        const wrapper = mount(VCButton, {
            props: { as, label: 'Details' },
            slots: { leading: () => h('i') },
            global: { plugins: [[vuecsButton, {}]] },
        });

        expect(wrapper.element.tagName).toBe('A');
        expect(wrapper.find('.vc-button-leading i').exists()).toBe(true);
        expect(wrapper.text()).toBe('Details');

        await wrapper.setProps({ label: 'Edit' });

        expect(wrapper.text()).toBe('Edit');
        expect(warn).not.toHaveBeenCalled();
    });
});
