// @vitest-environment jsdom
import {
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
    vi,
} from 'vitest';
import {
    defineComponent, 
    h, 
    nextTick, 
    reactive,
} from 'vue';
import type { Component } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import vuecsAssignments, { VCAssignments } from '../../src';
import type { AssignmentPage, AssignmentsRowSlotProps } from '../../src';
import { createAdapter, defer } from './adapter';
import type { RoleAssignment } from './adapter';

const Assignments = VCAssignments as unknown as Component;

let wrapper: VueWrapper | undefined;

const rowSlot = { row: ({ row }: AssignmentsRowSlotProps<RoleAssignment>) => h('span', { 'data-row': row.role.id }, row.role.name) };

const mountAssignments = (props: Record<string, unknown>, slots: Record<string, unknown> = rowSlot) => {
    wrapper = mount(Assignments, {
        props: {
            searchDebounce: 0,
            limit: 5,
            ...props,
        },
        slots: slots as never,
        global: { plugins: [[vuecsAssignments, {}]] },
        attachTo: document.body,
    });

    return wrapper;
};

const rowIds = () => [...document.querySelectorAll('[data-row]')].map((el) => el.getAttribute('data-row'));

const buttonsByText = (text: string) => [...document.querySelectorAll('button')]
    .filter((button) => button.textContent?.trim() === text);

describe('<VCAssignments>', () => {
    beforeAll(() => {
        if (typeof Element === 'undefined' || Element.prototype.hasPointerCapture) {
            return;
        }

        Element.prototype.hasPointerCapture = () => false;
        Element.prototype.setPointerCapture = () => {};
        Element.prototype.releasePointerCapture = () => {};
        Element.prototype.scrollIntoView = () => {};
    });

    afterEach(async () => {
        wrapper?.unmount();
        wrapper = undefined;
        await nextTick();
        document.body.innerHTML = '';
    });

    it('loads and renders the first page of assigned rows on mount', async () => {
        const { adapter } = createAdapter({ assignedCount: 7 });
        const component = mountAssignments({ adapter, title: 'Roles' });

        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenCalledWith({ offset: 0, limit: 5 });
        expect(rowIds()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
        expect(component.text()).toContain('Roles');
        // 7 rows, 5 per page: the pagination renders.
        expect(component.findComponent({ name: 'VCPagination' }).exists()).toBe(true);
    });

    it('falls back to the row key without a `row` slot', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter }, {});

        await flushPromises();

        expect(component.text()).toContain('a-r1');
    });

    it('searches the assigned rows', async () => {
        const { adapter } = createAdapter({ assignedCount: 12 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        const input = component.find('input[type="search"]');

        await input.setValue('Role 1');
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenLastCalledWith({
            search: 'Role 1',
            offset: 0,
            limit: 5,
        });
        expect(rowIds()).toEqual(['r1', 'r10', 'r11', 'r12']);
    });

    it('pages the assigned rows', async () => {
        const { adapter } = createAdapter({ assignedCount: 7 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        component.findComponent({ name: 'VCTableCard' }).vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 7,
            page: 2,
        });
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 5, limit: 5 });
        expect(rowIds()).toEqual(['r6', 'r7']);
    });

    it('sorts by `sortKey` and emits `update:sort`', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter, sortKey: 'name' });

        await flushPromises();

        const header = component.find('th[aria-sort]');

        expect(header.exists()).toBe(true);

        const sort = [{ key: 'name', direction: 'desc' as const }];

        component.findComponent({ name: 'VCTableCard' }).vm.$emit('update:sort', sort);
        await flushPromises();

        expect(component.emitted('update:sort')).toEqual([[sort]]);
        expect(adapter.listAssigned).toHaveBeenLastCalledWith({
            sort,
            offset: 0,
            limit: 5,
        });
        expect(rowIds()).toEqual(['r3', 'r2', 'r1']);
    });

    it('follows a bound `sort`', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter, sortKey: 'name' });

        await flushPromises();

        await component.setProps({ sort: [{ key: 'name', direction: 'asc' }] });
        await flushPromises();

        expect(component.findComponent({ name: 'VCTableCard' }).props('sort'))
            .toEqual([{ key: 'name', direction: 'asc' }]);
    });

    it('unassigns a row', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter });

        await flushPromises();

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(adapter.unassign).toHaveBeenCalledWith({ id: 'a-r1', role: { id: 'r1', name: 'Role 1' } });
        expect(component.emitted('unassigned')).toEqual([[{ id: 'a-r1', role: { id: 'r1', name: 'Role 1' } }]]);
        expect(rowIds()).toEqual(['r2', 'r3']);
    });

    it('ignores a second remove click while the first is in flight', async () => {
        const { adapter } = createAdapter();
        const pending = defer<void>();

        adapter.unassign.mockImplementationOnce(() => pending.promise);

        mountAssignments({ adapter });
        await flushPromises();

        const button = buttonsByText('Remove')[0]!;

        button.click();
        await nextTick();
        expect(button.disabled).toBe(true);
        button.click();

        pending.resolve();
        await flushPromises();

        expect(adapter.unassign).toHaveBeenCalledTimes(1);
    });

    it('hides a row removed while an earlier removal still reloads', async () => {
        const { adapter } = createAdapter({ assignedCount: 4 });
        const reload = defer<void>();

        mountAssignments({ adapter });
        await flushPromises();

        // every reload after a removal stays pending until released
        const listAssigned = adapter.listAssigned.getMockImplementation()!;

        adapter.listAssigned.mockImplementation(async (query) => {
            await reload.promise;

            return listAssigned(query);
        });

        buttonsByText('Remove')[0]!.click();
        await flushPromises();
        expect(rowIds()).toEqual(['r2', 'r3', 'r4']);

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        // r2's unassign succeeded: it is gone and cannot be removed twice
        expect(rowIds()).toEqual(['r3', 'r4']);
        expect(adapter.unassign).toHaveBeenCalledTimes(2);

        reload.resolve();
        await flushPromises();

        expect(rowIds()).toEqual(['r3', 'r4']);
    });

    it('keeps the row and emits `failed` when unassigning fails', async () => {
        const { adapter } = createAdapter();
        const failure = new Error('forbidden');

        adapter.unassign.mockRejectedValueOnce(failure);

        const component = mountAssignments({ adapter });

        await flushPromises();

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(component.emitted('failed')).toEqual([[failure]]);
        expect(component.emitted('unassigned')).toBeUndefined();
        expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
        expect(buttonsByText('Remove')[0]!.disabled).toBe(false);
    });

    it('steps back a page when the last row of a page is removed', async () => {
        const { adapter } = createAdapter({ assignedCount: 6 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        component.findComponent({ name: 'VCTableCard' }).vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 6,
            page: 2,
        });
        await flushPromises();
        expect(rowIds()).toEqual(['r6']);

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
        expect(rowIds()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
    });

    it('pulls the next row up after an unassign on a non-last page', async () => {
        const { adapter } = createAdapter({ assignedCount: 7 });

        mountAssignments({ adapter });
        await flushPromises();

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
        expect(rowIds()).toEqual(['r2', 'r3', 'r4', 'r5', 'r6']);
    });

    it('shows no skeleton while reloading after an unassign', async () => {
        const { adapter } = createAdapter({ assignedCount: 7 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        const slow = defer<AssignmentPage<RoleAssignment>>();

        adapter.listAssigned.mockImplementationOnce(() => slow.promise);

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
        expect(component.findComponent({ name: 'VCTableCard' }).props('busy')).toBe(false);

        slow.resolve({ data: [], total: 0 });
        await flushPromises();
    });

    it('keeps the shown page when loading another page fails', async () => {
        const { adapter } = createAdapter({ assignedCount: 7 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        adapter.listAssigned.mockRejectedValueOnce(new Error('offline'));

        const card = component.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 7,
            page: 2,
        });
        await flushPromises();

        expect(card.props('offset')).toBe(0);
        expect(rowIds()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
    });

    it('reloads when the bound `sort` changes, without a second load for the echo', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter, sortKey: 'name' });

        await flushPromises();

        const sort = [{ key: 'name', direction: 'desc' as const }];

        await component.setProps({ sort });
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
        expect(adapter.listAssigned).toHaveBeenLastCalledWith({
            sort,
            offset: 0,
            limit: 5,
        });
        expect(rowIds()).toEqual(['r3', 'r2', 'r1']);

        // A header click emits `update:sort`; the parent echoes it back.
        const next = [{ key: 'name', direction: 'asc' as const }];

        component.findComponent({ name: 'VCTableCard' }).vm.$emit('update:sort', next);
        await component.setProps({ sort: next.map((item) => ({ ...item })) });
        await flushPromises();

        expect(adapter.listAssigned).toHaveBeenCalledTimes(3);
    });

    it('keeps the row column apart from the actions column when `sortKey` is `actions`', async () => {
        const { adapter } = createAdapter();

        mountAssignments({ adapter, sortKey: 'actions' });
        await flushPromises();

        expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
        expect(buttonsByText('Remove')).toHaveLength(3);
    });

    it('keeps the newest search when an older one resolves last', async () => {
        const { adapter, assigned } = createAdapter({ assignedCount: 12 });
        const slow = defer<AssignmentPage<RoleAssignment>>();

        const component = mountAssignments({ adapter });

        await flushPromises();

        adapter.listAssigned.mockImplementationOnce(() => slow.promise);

        const card = component.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('update:search', 'Role 1');
        await nextTick();
        card.vm.$emit('update:search', 'Role 2');
        await flushPromises();

        expect(rowIds()).toEqual(['r2']);

        slow.resolve({ data: [assigned.get('r10') as RoleAssignment], total: 1 });
        await flushPromises();

        expect(rowIds()).toEqual(['r2']);
    });

    it('emits `failed` when a load fails', async () => {
        const { adapter } = createAdapter();
        const failure = new Error('offline');

        adapter.listAssigned.mockRejectedValueOnce(failure);

        const component = mountAssignments({ adapter });

        await flushPromises();

        expect(component.emitted('failed')).toEqual([[failure]]);
    });

    it('renders the empty state with the default title', async () => {
        const { adapter } = createAdapter({ assignedCount: 0 });
        const component = mountAssignments({ adapter });

        await flushPromises();

        expect(component.text()).toContain('Nothing assigned yet');
    });

    it('resets the search through the no-results action', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter });

        await flushPromises();

        const card = component.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('update:search', 'zzz');
        await flushPromises();
        expect(rowIds()).toEqual([]);

        card.vm.$emit('reset');
        await flushPromises();
        expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
    });

    it('reloads when the adapter changes', async () => {
        const first = createAdapter();
        const second = createAdapter({ assignedCount: 1 });
        const component = mountAssignments({ adapter: first.adapter });

        await flushPromises();

        await component.setProps({ adapter: second.adapter });
        await flushPromises();

        expect(rowIds()).toEqual(['r1']);
        expect(second.adapter.listAssigned).toHaveBeenCalledTimes(1);
    });

    describe('row actions (#1833)', () => {
        it('renders the `row-actions` slot before the remove button', async () => {
            const { adapter } = createAdapter();

            mountAssignments({ adapter }, {
                ...rowSlot,
                'row-actions': ({ row }: AssignmentsRowSlotProps<RoleAssignment>) => h('button', { 'data-edit': row.role.id }, 'Edit'),
            });
            await flushPromises();

            const cell = document.querySelector('[data-edit="r1"]')!.closest('td')!;
            const labels = [...cell.querySelectorAll('button')].map((button) => button.textContent?.trim());

            expect(labels).toEqual(['Edit', 'Remove']);
        });

        it('keeps the actions column for the slot alone without `canUnassign`', async () => {
            const { adapter } = createAdapter();

            mountAssignments({ adapter, canUnassign: false }, {
                ...rowSlot,
                'row-actions': ({ row }: AssignmentsRowSlotProps<RoleAssignment>) => h('button', { 'data-edit': row.role.id }, 'Edit'),
            });
            await flushPromises();

            expect(document.querySelectorAll('[data-edit]')).toHaveLength(3);
            expect(buttonsByText('Remove')).toHaveLength(0);
        });
    });

    describe('confirmUnassign (#1833)', () => {
        it('removes only after the confirmation resolves `true`', async () => {
            const { adapter } = createAdapter();
            const answer = defer<boolean>();
            const confirmUnassign = vi.fn(() => answer.promise);

            mountAssignments({ adapter, confirmUnassign });
            await flushPromises();

            const button = buttonsByText('Remove')[0]!;

            button.click();
            await flushPromises();

            expect(confirmUnassign).toHaveBeenCalledWith({ id: 'a-r1', role: { id: 'r1', name: 'Role 1' } });
            expect(adapter.unassign).not.toHaveBeenCalled();
            // no second question while the first is open
            expect(button.disabled).toBe(true);

            answer.resolve(true);
            await flushPromises();

            expect(adapter.unassign).toHaveBeenCalledTimes(1);
            expect(rowIds()).toEqual(['r2', 'r3']);
        });

        it('keeps the row when the confirmation resolves `false`', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({ adapter, confirmUnassign: () => false });

            await flushPromises();

            buttonsByText('Remove')[0]!.click();
            await flushPromises();

            expect(adapter.unassign).not.toHaveBeenCalled();
            expect(component.emitted('unassigned')).toBeUndefined();
            expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
            expect(buttonsByText('Remove')[0]!.disabled).toBe(false);
        });

        it('emits `failed` and keeps the row when the confirmation throws', async () => {
            const { adapter } = createAdapter();
            const failure = new Error('dialog failed');
            const component = mountAssignments({ adapter, confirmUnassign: () => Promise.reject(failure) });

            await flushPromises();

            buttonsByText('Remove')[0]!.click();
            await flushPromises();

            expect(adapter.unassign).not.toHaveBeenCalled();
            expect(component.emitted('failed')).toEqual([[failure]]);
            expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
        });
    });

    describe('adapter swaps during a removal', () => {
        it('does not send the row to an adapter swapped in while the confirmation is open', async () => {
            const one = createAdapter();
            const two = createAdapter();
            const answer = defer<boolean>();
            const component = mountAssignments({ adapter: one.adapter, confirmUnassign: () => answer.promise });

            await flushPromises();

            buttonsByText('Remove')[0]!.click();
            await flushPromises();

            await component.setProps({ adapter: two.adapter });
            await flushPromises();

            answer.resolve(true);
            await flushPromises();

            expect(one.adapter.unassign).not.toHaveBeenCalled();
            expect(two.adapter.unassign).not.toHaveBeenCalled();
            expect(component.emitted('unassigned')).toBeUndefined();
            expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
        });

        it('keeps the new list untouched when the adapter changes during an unassign', async () => {
            const one = createAdapter();
            const two = createAdapter();
            const pending = defer<void>();

            one.adapter.unassign.mockImplementationOnce(() => pending.promise);

            const component = mountAssignments({ adapter: one.adapter });

            await flushPromises();

            buttonsByText('Remove')[0]!.click();
            await flushPromises();

            await component.setProps({ adapter: two.adapter });
            await flushPromises();

            const loads = two.adapter.listAssigned.mock.calls.length;

            pending.resolve();
            await flushPromises();

            // the old record's removal finished: reported, but the new list
            // neither hides its `a-r1` nor reloads
            expect(component.emitted('unassigned')).toHaveLength(1);
            expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
            expect(two.adapter.listAssigned.mock.calls.length).toBe(loads);
        });
    });

    it('emits `failed` when the confirmation throws synchronously', async () => {
        const { adapter } = createAdapter();
        const failure = new Error('sync');
        const component = mountAssignments({
            adapter,
            confirmUnassign: () => {
                throw failure;
            },
        });

        await flushPromises();

        buttonsByText('Remove')[0]!.click();
        await flushPromises();

        expect(adapter.unassign).not.toHaveBeenCalled();
        expect(component.emitted('failed')).toEqual([[failure]]);
    });

    describe('column keys', () => {
        it('keeps the row column when an extra column sorts by the same key', async () => {
            const { adapter } = createAdapter();

            mountAssignments({
                adapter,
                sortKey: 'name',
                columns: [{
                    key: 'id',
                    label: 'ID',
                    sortKey: 'name',
                }],
            });
            await flushPromises();

            const cells = [...document.querySelector('[data-row="r1"]')!.closest('tr')!.querySelectorAll('td')]
                .map((td) => td.textContent?.trim());

            expect(cells.slice(0, 2)).toEqual(['Role 1', 'a-r1']);
        });

        it('keeps the sort on the header that started it when two columns share a `sortKey`', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({
                adapter,
                sortKey: 'name',
                columns: [{
                    key: 'id',
                    label: 'ID',
                    sortKey: 'name',
                }],
            });

            await flushPromises();

            const card = component.findComponent({ name: 'VCTableCard' });

            card.vm.$emit('update:sort', [{ key: '__column-id', direction: 'asc' }]);
            await flushPromises();

            // after the reload the ID header still shows the sort, so its
            // next click cycles to descending
            expect(card.props('sort')).toEqual([{ key: '__column-id', direction: 'asc' }]);

            card.vm.$emit('update:sort', [{ key: '__column-id', direction: 'desc' }]);
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                sort: [{ key: 'name', direction: 'desc' }],
                offset: 0,
                limit: 5,
            });
        });

        it('renders only primitive fields without a `cell-<key>` slot', async () => {
            const { adapter } = createAdapter();

            mountAssignments({ adapter, columns: [{ key: 'role', label: 'Role' }] });
            await flushPromises();

            const cells = [...document.querySelector('[data-row="r1"]')!.closest('tr')!.querySelectorAll('td')]
                .map((td) => td.textContent?.trim());

            expect(cells[1]).toBe('');
        });

        it('shows the sort of an extra column after a bound `sort` names its `sortKey`', async () => {
            const { adapter } = createAdapter();
            const sort = [{ key: 'created_at', direction: 'asc' as const }];
            const component = mountAssignments({
                adapter,
                sort,
                columns: [{
                    key: 'createdAt',
                    label: 'Created at',
                    sortKey: 'created_at',
                }],
            });

            await flushPromises();

            const card = component.findComponent({ name: 'VCTableCard' });

            expect(card.props('sort')).toEqual([{ key: '__column-createdAt', direction: 'asc' }]);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                sort,
                offset: 0,
                limit: 5,
            });
        });
    });

    describe('columns (#1833)', () => {
        it('renders extra columns through `cell-<key>` slots, falling back to the row field', async () => {
            const { adapter } = createAdapter();

            mountAssignments({
                adapter,
                columns: [
                    { key: 'id', label: 'ID' },
                    { key: 'createdAt', label: 'Created at' },
                ],
            }, {
                ...rowSlot,
                'cell-createdAt': ({ row }: AssignmentsRowSlotProps<RoleAssignment>) => h('time', { 'data-created': row.role.id }, 'today'),
            });
            await flushPromises();

            const headers = [...document.querySelectorAll('th')].map((th) => th.textContent?.trim());

            expect(headers).toEqual(['Name', 'ID', 'Created at', '']);

            const cells = [...document.querySelector('[data-row="r1"]')!.closest('tr')!.querySelectorAll('td')]
                .map((td) => td.textContent?.trim());

            expect(cells.slice(0, 3)).toEqual(['Role 1', 'a-r1', 'today']);
        });

        it('sorts an extra column by its `sortKey`', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({
                adapter,
                columns: [{
                    key: 'createdAt', 
                    label: 'Created at', 
                    sortKey: 'created_at', 
                }], 
            });

            await flushPromises();

            const sort = [{ key: 'created_at', direction: 'desc' as const }];

            // the table sorts by its own column key; the component speaks `sortKey`
            component.findComponent({ name: 'VCTableCard' }).vm.$emit('update:sort', [{ key: '__column-createdAt', direction: 'desc' }]);
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                sort,
                offset: 0,
                limit: 5,
            });
            expect(component.emitted('update:sort')).toEqual([[sort]]);

            const columns = component.findComponent({ name: 'VCTableCard' }).props('columns') as { key: string; sortable?: boolean }[];

            expect(columns.find((column) => column.key === '__column-createdAt')?.sortable).toBe(true);
        });
    });

    it('passes the `candidate-control` slot to the dialog', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter }, {
            ...rowSlot,
            'candidate-control': () => h('button', 'Create'),
        });

        await flushPromises();

        const dialog = component.findComponent({ name: 'VCAssignDialog' });

        expect(Object.keys(dialog.vm.$slots)).toContain('candidate-control');
    });

    it('opens the dialog, re-emits its events and reloads after an assign', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter });

        await flushPromises();

        buttonsByText('Assign')[0]!.click();
        await flushPromises();

        const dialog = component.findComponent({ name: 'VCAssignDialog' });

        expect(dialog.props('open')).toBe(true);
        expect(adapter.listCandidates).toHaveBeenCalledTimes(1);

        const candidate = { id: 'r4', name: 'Role 4' };

        await adapter.assign(candidate);
        dialog.vm.$emit('assigned', candidate);
        await flushPromises();

        expect(component.emitted('assigned')).toEqual([[candidate]]);
        expect(rowIds()).toEqual(['r1', 'r2', 'r3', 'r4']);

        const failure = new Error('nope');

        dialog.vm.$emit('failed', failure);
        expect(component.emitted('failed')).toEqual([[failure]]);

        dialog.vm.$emit('update:open', false);
        await nextTick();
        expect(dialog.props('open')).toBe(false);
    });

    it('forwards the `candidate` slot to the dialog', async () => {
        const { adapter } = createAdapter();

        mountAssignments({ adapter }, {
            ...rowSlot,
            candidate: ({ candidate }: { candidate: { id: string } }) => h('em', { 'data-candidate': candidate.id }),
        });
        await flushPromises();

        buttonsByText('Assign')[0]!.click();
        await flushPromises();

        expect(document.querySelector('[data-candidate="r4"]')).not.toBeNull();
    });

    it('renders the `actions` slot next to the assign button', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({ adapter }, { ...rowSlot, actions: () => h('a', { 'data-extra': '' }, 'Export') });

        await flushPromises();

        expect(component.find('[data-extra]').exists()).toBe(true);
    });

    describe('permissions', () => {
        it('hides the assign button and dialog without `canAssign`', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({ adapter, canAssign: false });

            await flushPromises();

            expect(buttonsByText('Assign')).toHaveLength(0);
            expect(component.findComponent({ name: 'VCAssignDialog' }).exists()).toBe(false);
        });

        it('hides the remove buttons without `canUnassign`', async () => {
            const { adapter } = createAdapter();

            mountAssignments({ adapter, canUnassign: false });
            await flushPromises();

            expect(buttonsByText('Remove')).toHaveLength(0);
            expect(rowIds()).toEqual(['r1', 'r2', 'r3']);
        });

        it('hides the search without `canSearch`', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({ adapter, canSearch: false });

            await flushPromises();

            expect(component.find('input[type="search"]').exists()).toBe(false);
        });
    });

    it('takes labels from props over the behavioral defaults', async () => {
        const { adapter } = createAdapter();
        const component = mountAssignments({
            adapter,
            assignLabel: 'Add role',
            unassignLabel: 'Drop',
            rowLabel: 'Role',
        });

        await flushPromises();

        expect(buttonsByText('Add role')).toHaveLength(1);
        expect(buttonsByText('Drop')).toHaveLength(3);
        expect(component.find('th').text()).toBe('Role');
    });

    it('takes labels from app-level defaults', async () => {
        const { adapter } = createAdapter({ assignedCount: 0 });

        wrapper = mount(Assignments, {
            props: { adapter },
            global: { plugins: [[vuecsAssignments, { defaults: { assignments: { emptyTitle: 'Keine Rollen' } } }]] },
            attachTo: document.body,
        });
        await flushPromises();

        expect(wrapper.text()).toContain('Keine Rollen');
    });

    describe('bound search and offset', () => {
        const card = () => wrapper!.findComponent({ name: 'VCTableCard' });
        const inputValue = () => (wrapper!.find('input[type="search"]').element as HTMLInputElement).value;

        it('loads a deep link once, filtered and at the bound offset', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({
                adapter, 
                search: 'Role', 
                offset: 5, 
            });

            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(1);
            expect(adapter.listAssigned).toHaveBeenCalledWith({
                search: 'Role',
                offset: 5,
                limit: 5,
            });
            expect(inputValue()).toBe('Role');
            expect(card().props('offset')).toBe(5);
            expect(component.emitted('update:search')).toBeUndefined();
            expect(component.emitted('update:offset')).toBeUndefined();
        });

        it('reloads from the first page when the bound `search` changes', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({ adapter, offset: 5 });

            await flushPromises();
            await component.setProps({ search: 'Role 1' });
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role 1',
                offset: 0,
                limit: 5,
            });
            expect(inputValue()).toBe('Role 1');
            expect(component.emitted('update:search')).toBeUndefined();
            expect(component.emitted('update:offset')).toEqual([[0]]);
        });

        it('emits `update:search` and the offset reset when the user searches', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({ adapter, offset: 5 });

            await flushPromises();

            card().vm.$emit('update:search', 'Role 1');
            await component.setProps({ search: 'Role 1', offset: 0 });
            await flushPromises();

            expect(component.emitted('update:search')).toEqual([['Role 1']]);
            expect(component.emitted('update:offset')).toEqual([[0]]);
            // The parent's echo loads nothing more.
            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
        });

        it('emits an empty `update:search` on reset', async () => {
            const { adapter } = createAdapter();
            const component = mountAssignments({ adapter, search: 'zzz' });

            await flushPromises();

            card().vm.$emit('reset');
            await flushPromises();

            expect(component.emitted('update:search')).toEqual([['']]);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
        });

        it('emits `update:offset` when paging, and loads nothing for the echo', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({ adapter, offset: 0 });

            await flushPromises();

            card().vm.$emit('page', {
                offset: 5,
                limit: 5,
                total: 12,
                page: 2,
            });
            await component.setProps({ offset: 5 });
            await flushPromises();

            expect(component.emitted('update:offset')).toEqual([[5]]);
            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
            expect(rowIds()).toEqual(['r6', 'r7', 'r8', 'r9', 'r10']);
        });

        it('loads the bound `offset` when it changes', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({ adapter, offset: 0 });

            await flushPromises();
            await component.setProps({ offset: 10 });
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 10, limit: 5 });
            expect(component.emitted('update:offset')).toBeUndefined();
            expect(rowIds()).toEqual(['r11', 'r12']);
        });

        it('keeps an offset set in the same tick as a search, with one load', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({
                adapter, 
                search: 'Role', 
                offset: 10, 
            });

            await flushPromises();
            // Back / forward navigation: both query params change at once.
            await component.setProps({ search: 'Role 1', offset: 0 });
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role 1',
                offset: 0,
                limit: 5,
            });

            await component.setProps({ search: 'Role', offset: 5 });
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(3);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role',
                offset: 5,
                limit: 5,
            });
            expect(component.emitted('update:offset')).toBeUndefined();
        });

        it('keeps an offset set in the same tick as an adapter swap, with one load', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const { adapter: next } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({ adapter, offset: 10 });

            await flushPromises();
            await component.setProps({ adapter: next, offset: 5 });
            await flushPromises();

            expect(next.listAssigned).toHaveBeenCalledTimes(1);
            expect(next.listAssigned).toHaveBeenCalledWith({ offset: 5, limit: 5 });
            expect(component.emitted('update:offset')).toBeUndefined();
        });

        it('clears the search and offset when the bound values go back to `undefined`', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({
                adapter, 
                search: 'Role 1', 
                offset: 5, 
            });

            await flushPromises();
            await component.setProps({ search: undefined, offset: undefined });
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
            expect(inputValue()).toBe('');
        });

        it('resets the offset on a sort change', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            const component = mountAssignments({
                adapter, 
                sortKey: 'name', 
                offset: 5, 
            });

            await flushPromises();

            card().vm.$emit('update:sort', [{ key: 'name', direction: 'desc' }]);
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                sort: [{ key: 'name', direction: 'desc' }],
                offset: 0,
                limit: 5,
            });
            expect(component.emitted('update:offset')).toEqual([[0]]);
        });

        it('emits the offset it steps back to after removing the last row of a page', async () => {
            const { adapter } = createAdapter({ assignedCount: 6 });
            const component = mountAssignments({ adapter, offset: 5 });

            await flushPromises();
            expect(rowIds()).toEqual(['r6']);

            buttonsByText('Remove')[0]!.click();
            await flushPromises();

            expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
            expect(component.emitted('update:offset')).toEqual([[0]]);
        });

        it('round-trips through a parent that owns the state (v-model)', async () => {
            const { adapter } = createAdapter({ assignedCount: 12 });
            // The host's query state, e.g. mirrored from the route.
            const query = reactive<{ q?: string; offset?: number }>({ q: 'Role', offset: 5 });
            const Host = defineComponent({
                setup: () => () => h(Assignments, {
                    adapter,
                    limit: 5,
                    searchDebounce: 0,
                    search: query.q,
                    offset: query.offset,
                    'onUpdate:search': (value: string) => {
                        query.q = value; 
                    },
                    'onUpdate:offset': (value: number) => {
                        query.offset = value; 
                    },
                }, rowSlot),
            });

            wrapper = mount(Host, { global: { plugins: [[vuecsAssignments, {}]] }, attachTo: document.body });
            await flushPromises();

            // Deep link: one load.
            expect(adapter.listAssigned).toHaveBeenCalledTimes(1);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role', 
                offset: 5, 
                limit: 5, 
            });

            // Paging: one load, the host follows.
            card().vm.$emit('page', {
                offset: 10, 
                limit: 5, 
                total: 12, 
                page: 3,
            });
            await flushPromises();
            expect(query.offset).toBe(10);
            expect(adapter.listAssigned).toHaveBeenCalledTimes(2);

            // Typing: one load from the first page, the host follows.
            await wrapper.find('input[type="search"]').setValue('Role 1');
            await flushPromises();
            expect(query).toEqual({ q: 'Role 1', offset: 0 });
            expect(adapter.listAssigned).toHaveBeenCalledTimes(3);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role 1', 
                offset: 0, 
                limit: 5, 
            });

            // Back navigation: both change at once, one load.
            query.q = 'Role';
            query.offset = 5;
            await flushPromises();
            expect(adapter.listAssigned).toHaveBeenCalledTimes(4);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({
                search: 'Role', 
                offset: 5, 
                limit: 5, 
            });
            expect(query).toEqual({ q: 'Role', offset: 5 });

            // Params removed: cleared, one load.
            query.q = undefined;
            query.offset = undefined;
            await flushPromises();
            expect(adapter.listAssigned).toHaveBeenCalledTimes(5);
            expect(adapter.listAssigned).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
            expect(rowIds()).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
        });
    });
});
