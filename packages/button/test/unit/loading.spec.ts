// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import {
    describe,
    expect,
    it,
} from 'vitest';
import { h } from 'vue';
import vuecsButton, { VCButton } from '../../src';

describe('VCButton loading label (#1872)', () => {
    it('announces "Loading" by default', () => {
        const wrapper = mount(VCButton, {
            props: { loading: true },
            global: { plugins: [[vuecsButton, {}]] },
        });

        expect(wrapper.find('.vc-sr-only').text()).toBe('Loading');
    });

    it('uses the loadingLabel prop', () => {
        const wrapper = mount(VCButton, {
            props: { loading: true, loadingLabel: 'Wird gesendet' },
            global: { plugins: [[vuecsButton, {}]] },
        });

        expect(wrapper.find('.vc-sr-only').text()).toBe('Wird gesendet');
    });

    it('resolves loadingLabel through component defaults', () => {
        const wrapper = mount(VCButton, {
            props: { loading: true },
            global: { plugins: [[vuecsButton, { defaults: { button: { loadingLabel: 'Lädt' } } }]] },
        });

        expect(wrapper.find('.vc-sr-only').text()).toBe('Lädt');
    });

    it('lets the loading slot replace the spinner and label', () => {
        const wrapper = mount(VCButton, {
            props: { loading: true, loadingLabel: 'Sending' },
            slots: { loading: ({ label }: { label: string }) => h('em', { class: 'custom' }, label) },
            global: { plugins: [[vuecsButton, {}]] },
        });

        expect(wrapper.find('.vc-button-spinner').exists()).toBe(false);
        expect(wrapper.find('.vc-sr-only').exists()).toBe(false);
        expect(wrapper.find('.vc-button-leading .custom').text()).toBe('Sending');
    });

    it('ignores the loading slot while not loading', () => {
        const wrapper = mount(VCButton, {
            slots: { loading: () => h('em', { class: 'custom' }, 'x') },
            global: { plugins: [[vuecsButton, {}]] },
        });

        expect(wrapper.find('.custom').exists()).toBe(false);
    });
});
