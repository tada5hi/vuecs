// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import {
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import vuecsButton, { VCButton } from '../../src';

// VCButton merges `attrs` into its root by hand, so Vue must not apply
// them a second time as fallthrough attributes (#1802).
describe('VCButton fallthrough attrs', () => {
    it('applies a passed class once', () => {
        const wrapper = mount(VCButton, {
            attrs: { class: 'x' },
            global: { plugins: [[vuecsButton, {}]] },
        });

        const classes = wrapper.element.className.split(/\s+/);

        expect(classes.filter((c) => c === 'x')).toHaveLength(1);
    });

    // Guard only: `mergeProps` already skips an identical handler, so this
    // also passed before #1802. The class assertion above is the regression.
    it('calls a passed click listener once per click', async () => {
        const spy = vi.fn();
        const wrapper = mount(VCButton, {
            attrs: { onClick: spy },
            global: { plugins: [[vuecsButton, {}]] },
        });

        await wrapper.trigger('click');

        expect(spy).toHaveBeenCalledTimes(1);
    });
});
