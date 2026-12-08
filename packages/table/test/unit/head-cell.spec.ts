// @vitest-environment jsdom
import {
    afterEach,
    describe,
    expect,
    it,
} from 'vitest';
import { defineComponent, h } from 'vue';
import { mount } from '@vue/test-utils';
import vuecsTable, { VCTable } from '../../src';
import type { TableSortIndicatorSlotProps, TableSortState } from '../../src';

type User = { id: number; name: string };

const data: User[] = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];
const columns = [
    { key: 'id', sortable: true },
    { key: 'name', sortable: true },
    { key: 'email' },
];

function mountTable(
    sort: TableSortState,
    options: {
        slots?: Record<string, (props: TableSortIndicatorSlotProps) => unknown>;
        pluginOptions?: Record<string, unknown>;
    } = {},
) {
    return mount(defineComponent({
        setup() {
            return () => h(
                VCTable as never,
                {
                    columns,
                    data,
                    sort,
                },
                options.slots ?? {},
            );
        },
    }), { global: { plugins: [[vuecsTable, options.pluginOptions ?? {}]] } });
}

describe('<VCTableHeadCell> sortable variant (#1799)', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('lets a theme style sortable headers apart from plain ones', () => {
        const wrapper = mountTable([], {
            pluginOptions: {
                themes: [{
                    elements: {
                        tableHeadCell: {
                            variants: {
                                sortable: {
                                    true: { root: 'is-sortable' },
                                    false: { root: 'is-plain' },
                                },
                            },
                        },
                    },
                }],
            },
        });

        const heads = wrapper.findAll('th');

        expect(heads[0].classes()).toContain('is-sortable');
        expect(heads[1].classes()).toContain('is-sortable');
        expect(heads[2].classes()).toContain('is-plain');
        expect(heads[2].classes()).not.toContain('is-sortable');
    });
});

describe('<VCTableHeadCell> sort indicator (#1800)', () => {
    afterEach(() => {
        document.body.innerHTML = '';
    });

    it('renders the default arrows', () => {
        const wrapper = mountTable([{ key: 'id', direction: 'asc' }, { key: 'name', direction: 'desc' }]);
        const icons = wrapper.findAll('.vc-table-head-cell-sort-icon');

        expect(icons.map((i) => i.text())).toEqual(['↑', '↓']);
    });

    it('reads arrowAsc / arrowDesc from tableHeadCell defaults', () => {
        const wrapper = mountTable([{ key: 'id', direction: 'asc' }, { key: 'name', direction: 'desc' }], { pluginOptions: { defaults: { tableHeadCell: { arrowAsc: '▲', arrowDesc: '▼' } } } });
        const icons = wrapper.findAll('.vc-table-head-cell-sort-icon');

        expect(icons.map((i) => i.text())).toEqual(['▲', '▼']);
    });

    it('replaces the glyph through the #sort-indicator slot on <VCTable>', () => {
        const calls: TableSortIndicatorSlotProps[] = [];
        const wrapper = mountTable([{ key: 'name', direction: 'desc' }, { key: 'id', direction: 'asc' }], {
            slots: {
                'sort-indicator': (props) => {
                    calls.push(props);

                    return h('i', { class: `icon-${props.direction}` });
                },
            },
        });

        const icons = wrapper.findAll('.vc-table-head-cell-sort-icon');

        // The theme's span stays as the wrapper; only its content changes.
        expect(icons).toHaveLength(2);
        expect(icons[0].find('i.icon-asc').exists()).toBe(true);
        expect(icons[1].find('i.icon-desc').exists()).toBe(true);
        expect(calls).toEqual([
            {
                key: 'id',
                direction: 'asc',
                index: 2,
                glyph: '↑',
            },
            {
                key: 'name',
                direction: 'desc',
                index: 1,
                glyph: '↓',
            },
        ]);
    });

    it('passes the resolved default glyph to the #sort-indicator slot (#1867)', () => {
        const wrapper = mountTable([{ key: 'name', direction: 'desc' }, { key: 'id', direction: 'asc' }], {
            pluginOptions: { defaults: { tableHeadCell: { arrowAsc: '▲', arrowDesc: '▼' } } },
            slots: { 'sort-indicator': ({ glyph, index }) => [glyph, h('sup', String(index))] },
        });

        const icons = wrapper.findAll('.vc-table-head-cell-sort-icon');

        expect(icons.map((i) => i.text())).toEqual(['▲2', '▼1']);
    });

    it('renders no indicator for unsorted columns, even with the slot', () => {
        const wrapper = mountTable([], { slots: { 'sort-indicator': () => h('i') } });

        expect(wrapper.find('.vc-table-head-cell-sort-icon').exists()).toBe(false);
    });
});
