// @vitest-environment jsdom
import {
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
} from 'vitest';
import { h, nextTick } from 'vue';
import type { Component } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import vuecsAssignments, { VCAssignDialog } from '../../src';
import type { AssignmentPage, AssignmentsCandidateControlSlotProps, AssignmentsCandidateSlotProps } from '../../src';
import { createAdapter, defer } from './adapter';
import type { Role } from './adapter';

const Dialog = VCAssignDialog as unknown as Component;

let wrapper: VueWrapper | undefined;

const mountDialog = (props: Record<string, unknown>, slots: Record<string, unknown> = {}) => {
    wrapper = mount(Dialog, {
        props: {
            open: true,
            inline: true,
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

const switchOf = (id: string) => document.querySelector<HTMLButtonElement>(`[data-candidate="${CSS.escape(id)}"]`)!
    .closest('div')!
    .querySelector<HTMLButtonElement>('button[role="switch"]')!;

const candidateSlot = {
    candidate: ({
        candidate, 
        assigned, 
        selected, 
    }: AssignmentsCandidateSlotProps<Role>) => h('span', {
        'data-candidate': candidate.id,
        'data-assigned': String(assigned),
        'data-selected': String(selected),
    }, candidate.name),
};

const buttonByText = (text: string) => [...document.querySelectorAll('button')]
    .find((button) => button.textContent?.trim() === text);

describe('<VCAssignDialog>', () => {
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

    it('loads the first candidate page on open and marks the assigned ones', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter }, candidateSlot);
        await flushPromises();

        expect(adapter.listCandidates).toHaveBeenCalledWith({ offset: 0, limit: 5 });
        expect(adapter.resolveAssigned).toHaveBeenCalledTimes(1);
        expect(document.querySelectorAll('[data-candidate]')).toHaveLength(5);

        const assignedSwitch = switchOf('r1');

        expect(assignedSwitch.getAttribute('aria-checked')).toBe('true');
        expect(assignedSwitch.disabled).toBe(true);
        expect(document.querySelector('[data-candidate="r1"]')!.getAttribute('data-assigned')).toBe('true');

        const freeSwitch = switchOf('r4');

        expect(freeSwitch.getAttribute('aria-checked')).toBe('false');
        expect(freeSwitch.disabled).toBe(false);
    });

    it('renders the title and labels from the behavioral defaults', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter }, candidateSlot);
        await flushPromises();

        expect(document.body.textContent).toContain('Assign');
        expect(buttonByText('Assign selected')).toBeDefined();
        expect(buttonByText('Close')).toBeDefined();
    });

    it('does not load while closed', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter, open: false });
        await flushPromises();

        expect(adapter.listCandidates).not.toHaveBeenCalled();
    });

    it('loads when opened later and keys the label by candidate without a slot', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter, open: false });

        await dialog.setProps({ open: true });
        await flushPromises();

        expect(adapter.listCandidates).toHaveBeenCalledTimes(1);
        expect(document.body.textContent).toContain('r4');
    });

    it('searches and pages candidates', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        const input = document.querySelector<HTMLInputElement>('input[type="search"]')!;

        input.value = 'Role 1';
        input.dispatchEvent(new Event('input'));
        await flushPromises();

        expect(adapter.listCandidates).toHaveBeenLastCalledWith({
            search: 'Role 1',
            offset: 0,
            limit: 5,
        });
        // Role 1, Role 10, Role 11, Role 12
        expect(document.querySelectorAll('[data-candidate]')).toHaveLength(4);

        input.value = '';
        input.dispatchEvent(new Event('input'));
        await flushPromises();

        dialog.findComponent({ name: 'VCTableCard' }).vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 12,
            page: 2,
        });
        await flushPromises();

        expect(adapter.listCandidates).toHaveBeenLastCalledWith({ offset: 5, limit: 5 });
        expect(document.querySelector('[data-candidate="r6"]')).not.toBeNull();
    });

    it('resets the search through the no-results action', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        const card = dialog.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('update:search', 'zzz');
        await flushPromises();
        expect(document.querySelectorAll('[data-candidate]')).toHaveLength(0);

        card.vm.$emit('reset');
        await flushPromises();
        expect(adapter.listCandidates).toHaveBeenLastCalledWith({ offset: 0, limit: 5 });
        expect(document.querySelectorAll('[data-candidate]')).toHaveLength(5);
    });

    it('assigns the selected candidates one by one and keeps a failed one selected', async () => {
        const { adapter } = createAdapter();
        const failure = new Error('forbidden');
        const order: string[] = [];
        let active = 0;

        adapter.assign.mockImplementation(async (candidate: Role) => {
            active++;
            expect(active).toBe(1);
            order.push(candidate.id);
            await Promise.resolve();
            active--;

            if (candidate.id === 'r5') {
                throw failure;
            }
        });

        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();
        switchOf('r5').click();
        await nextTick();

        expect(document.querySelector('[data-candidate="r4"]')!.getAttribute('data-selected')).toBe('true');

        buttonByText('Assign selected (2)')!.click();
        await flushPromises();

        expect(order).toEqual(['r4', 'r5']);
        expect(dialog.emitted('assigned')).toEqual([[{ id: 'r4', name: 'Role 4' }]]);
        expect(dialog.emitted('failed')).toEqual([[failure]]);

        // r4: assigned now — on and disabled, no longer selected.
        expect(switchOf('r4').disabled).toBe(true);
        expect(switchOf('r4').getAttribute('aria-checked')).toBe('true');
        expect(document.querySelector('[data-candidate="r4"]')!.getAttribute('data-selected')).toBe('false');

        // r5: failed — still selected for a retry, still enabled.
        expect(document.querySelector('[data-candidate="r5"]')!.getAttribute('data-selected')).toBe('true');
        expect(switchOf('r5').disabled).toBe(false);

        // Retry succeeds.
        adapter.assign.mockImplementation(async () => {});
        buttonByText('Assign selected (1)')!.click();
        await flushPromises();

        expect(dialog.emitted('assigned')).toHaveLength(2);
        expect(switchOf('r5').disabled).toBe(true);
    });

    it('assigns a switched candidate without a payload argument', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter }, candidateSlot);
        await flushPromises();

        switchOf('r4').click();
        await nextTick();
        buttonByText('Assign selected (1)')!.click();
        await flushPromises();

        expect(adapter.assign.mock.calls).toEqual([[{ id: 'r4', name: 'Role 4' }]]);
    });

    it('deselects a candidate when its switch is turned off again', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter }, candidateSlot);
        await flushPromises();

        switchOf('r4').click();
        await nextTick();
        switchOf('r4').click();
        await nextTick();

        expect(document.querySelector('[data-candidate="r4"]')!.getAttribute('data-selected')).toBe('false');
        expect(buttonByText('Assign selected')!.disabled).toBe(true);
    });

    it('keeps the selection across pages', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();

        dialog.findComponent({ name: 'VCTableCard' }).vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 12,
            page: 2,
        });
        await flushPromises();

        switchOf('r6').click();
        await nextTick();

        buttonByText('Assign selected (2)')!.click();
        await flushPromises();

        expect(adapter.assign.mock.calls.map(([candidate]) => candidate.id)).toEqual(['r4', 'r6']);
    });

    it('drops a selected candidate that a later page load resolves as assigned', async () => {
        const { adapter, assigned } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();

        // Someone else assigns r4 meanwhile; the next load resolves it.
        assigned.set('r4', { id: 'a-r4', role: { id: 'r4', name: 'Role 4' } });

        const card = dialog.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('update:search', 'Role 4');
        await flushPromises();

        expect(document.querySelector('[data-candidate="r4"]')!.getAttribute('data-selected')).toBe('false');
        expect(buttonByText('Assign selected')!.disabled).toBe(true);
    });

    it('clears the selection when the adapter changes', async () => {
        const first = createAdapter();
        const second = createAdapter();
        const dialog = mountDialog({ adapter: first.adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();

        await dialog.setProps({ adapter: second.adapter });
        await flushPromises();

        buttonByText('Assign selected')!.click();
        await flushPromises();

        expect(second.adapter.assign).not.toHaveBeenCalled();
        expect(first.adapter.assign).not.toHaveBeenCalled();
    });

    it('finishes a running submit through the adapter it started with', async () => {
        const first = createAdapter();
        const second = createAdapter();
        const pending = defer<void>();

        first.adapter.assign.mockImplementationOnce(() => pending.promise);

        const dialog = mountDialog({ adapter: first.adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();
        switchOf('r5').click();
        await nextTick();

        buttonByText('Assign selected (2)')!.click();
        await flushPromises();

        await dialog.setProps({ adapter: second.adapter });
        pending.resolve();
        await flushPromises();

        expect(first.adapter.assign).toHaveBeenCalledTimes(2);
        expect(second.adapter.assign).not.toHaveBeenCalled();
    });

    it('shows the selection size in the submit button', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        switchOf('r4').click();
        await nextTick();

        dialog.findComponent({ name: 'VCTableCard' }).vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 12,
            page: 2,
        });
        await flushPromises();

        switchOf('r6').click();
        await nextTick();

        expect(buttonByText('Assign selected (2)')).toBeDefined();
    });

    it('keeps the shown page when loading another page fails', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        adapter.listCandidates.mockRejectedValueOnce(new Error('offline'));

        const card = dialog.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('page', {
            offset: 5,
            limit: 5,
            total: 12,
            page: 2,
        });
        await flushPromises();

        expect(card.props('offset')).toBe(0);
        expect(document.querySelector('[data-candidate="r1"]')).not.toBeNull();
    });

    it('keeps the newest search when an older one resolves last', async () => {
        const { adapter, roles } = createAdapter();
        const slow = defer<AssignmentPage<Role>>();

        const dialog = mountDialog({ adapter }, candidateSlot);

        await flushPromises();

        adapter.listCandidates.mockImplementationOnce(() => slow.promise);

        const card = dialog.findComponent({ name: 'VCTableCard' });

        card.vm.$emit('update:search', 'Role 1');
        await nextTick();
        card.vm.$emit('update:search', 'Role 2');
        await flushPromises();

        expect(document.querySelector('[data-candidate="r2"]')).not.toBeNull();

        slow.resolve({ data: [roles[9] as Role], total: 1 });
        await flushPromises();

        expect(document.querySelector('[data-candidate="r10"]')).toBeNull();
        expect(document.querySelector('[data-candidate="r2"]')).not.toBeNull();
    });

    it('emits `failed` when a load fails', async () => {
        const { adapter } = createAdapter();
        const failure = new Error('offline');

        adapter.listCandidates.mockRejectedValueOnce(failure);

        const dialog = mountDialog({ adapter });

        await flushPromises();

        expect(dialog.emitted('failed')).toEqual([[failure]]);
    });

    it('skips `resolveAssigned` for an empty page', async () => {
        const { adapter } = createAdapter({ roleCount: 0 });

        mountDialog({ adapter });
        await flushPromises();

        expect(adapter.resolveAssigned).not.toHaveBeenCalled();
        expect(document.body.textContent).toContain('Nothing to assign');
    });

    it('turns read-only without `canAssign`', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter, canAssign: false }, candidateSlot);
        await flushPromises();

        expect(buttonByText('Assign selected')).toBeUndefined();
        expect(switchOf('r4').disabled).toBe(true);
    });

    it('hides the search without `canSearch`', async () => {
        const { adapter } = createAdapter();

        mountDialog({ adapter, canSearch: false });
        await flushPromises();

        expect(document.querySelector('input[type="search"]')).toBeNull();
    });

    it('emits `update:open` from the close button', async () => {
        const { adapter } = createAdapter();
        const dialog = mountDialog({ adapter });

        await flushPromises();

        buttonByText('Close')!.click();
        await nextTick();

        expect(dialog.emitted('update:open')).toEqual([[false]]);
    });

    describe('candidate-control (#1833)', () => {
        const controlSlot = {
            ...candidateSlot,
            'candidate-control': ({
                candidate,
                assigned,
                disabled,
                assign,
            }: AssignmentsCandidateControlSlotProps<Role>) => h('button', {
                'data-control': candidate.id,
                disabled: assigned || disabled,
                onClick: () => assign(),
            }, assigned ? 'Created' : 'Create'),
        };

        it('replaces the switches and the submit button', async () => {
            const { adapter } = createAdapter();

            mountDialog({ adapter }, controlSlot);
            await flushPromises();

            expect(document.querySelectorAll('button[role="switch"]')).toHaveLength(0);
            expect(document.querySelectorAll('[data-control]')).toHaveLength(5);
            expect(buttonByText('Assign selected')).toBeUndefined();
            // the label still renders through the `candidate` slot
            expect(document.querySelector('[data-candidate="r4"]')?.textContent).toBe('Role 4');
            expect(document.querySelector<HTMLButtonElement>('[data-control="r1"]')!.disabled).toBe(true);
        });

        it('assigns through the dialog path', async () => {
            const { adapter } = createAdapter();
            const pending = defer<void>();

            adapter.assign.mockImplementationOnce(() => pending.promise);

            const component = mountDialog({ adapter }, controlSlot);

            await flushPromises();

            document.querySelector<HTMLButtonElement>('[data-control="r4"]')!.click();
            await nextTick();

            // disabled while the assign runs: a second control can't start another
            expect(document.querySelector<HTMLButtonElement>('[data-control="r5"]')!.disabled).toBe(true);

            pending.resolve();
            await flushPromises();

            expect(adapter.assign).toHaveBeenCalledTimes(1);
            expect(component.emitted('assigned')).toEqual([[{ id: 'r4', name: 'Role 4' }]]);

            const control = document.querySelector<HTMLButtonElement>('[data-control="r4"]')!;

            expect(control.textContent).toBe('Created');
            expect(control.disabled).toBe(true);
        });

        it('forwards the payload of `assign(payload)` to `adapter.assign`', async () => {
            const { adapter } = createAdapter();

            mountDialog({ adapter }, {
                'candidate-control': ({ candidate, assign }: AssignmentsCandidateControlSlotProps<Role, { realm: string }>) => h('button', {
                    'data-control': candidate.id,
                    onClick: () => assign({ realm: 'master' }),
                }, 'Create'),
            });
            await flushPromises();

            document.querySelector<HTMLButtonElement>('[data-control="r4"]')!.click();
            await flushPromises();

            expect(adapter.assign).toHaveBeenCalledWith({ id: 'r4', name: 'Role 4' }, { realm: 'master' });
        });

        it('resolves `assign()` with whether the candidate was assigned', async () => {
            const { adapter } = createAdapter();
            const results: boolean[] = [];
            const hold = defer<void>();

            adapter.assign.mockImplementationOnce(() => hold.promise);
            adapter.assign.mockImplementationOnce(() => Promise.reject(new Error('nope')));

            mountDialog({ adapter }, {
                'candidate-control': ({ candidate, assign }: AssignmentsCandidateControlSlotProps<Role>) => h('button', {
                    'data-control': candidate.id,
                    onClick: () => assign().then((ok) => {
                        results.push(ok);
                    }),
                }, 'Create'),
            });
            await flushPromises();

            const click = (id: string) => document.querySelector<HTMLButtonElement>(`[data-control="${CSS.escape(id)}"]`)!.click();

            click('r4');
            await nextTick();
            // skipped: another assign runs
            click('r5');
            await flushPromises();
            expect(results).toEqual([false]);

            hold.resolve();
            await flushPromises();
            expect(results).toEqual([false, true]);

            // the adapter rejects
            click('r5');
            await flushPromises();
            expect(results).toEqual([false, true, false]);
        });

        it('disables the controls and skips `assign()` without `canAssign`', async () => {
            const { adapter } = createAdapter();
            let result: boolean | undefined;

            mountDialog({ adapter, canAssign: false }, {
                'candidate-control': ({
                    candidate,
                    disabled,
                    assign,
                }: AssignmentsCandidateControlSlotProps<Role>) => h('button', {
                    'data-control': candidate.id,
                    'data-disabled': String(disabled),
                    onClick: () => assign().then((ok) => {
                        result = ok;
                    }),
                }, 'Create'),
            });
            await flushPromises();

            const control = document.querySelector<HTMLButtonElement>('[data-control="r4"]')!;

            expect(control.dataset.disabled).toBe('true');

            control.click();
            await flushPromises();

            expect(result).toBe(false);
            expect(adapter.assign).not.toHaveBeenCalled();
        });

        it('rejects a held `assign` after the adapter changed', async () => {
            const one = createAdapter();
            const two = createAdapter();
            let held: ((payload?: unknown) => Promise<boolean>) | undefined;

            const component = mountDialog({ adapter: one.adapter }, {
                'candidate-control': ({ candidate, assign }: AssignmentsCandidateControlSlotProps<Role>) => {
                    if (candidate.id === 'r4') {
                        held = assign;
                    }

                    return h('button', { 'data-control': candidate.id }, 'Create');
                },
            });

            await flushPromises();

            const stale = held!;

            await component.setProps({ adapter: two.adapter });
            await flushPromises();

            // an editor kept the old callback across the swap
            expect(await stale({ realm: 'master' })).toBe(false);
            expect(one.adapter.assign).not.toHaveBeenCalled();
            expect(two.adapter.assign).not.toHaveBeenCalled();
        });

        it('calls `adapter.assign` with the candidate alone without a payload', async () => {
            const { adapter } = createAdapter();

            mountDialog({ adapter }, controlSlot);
            await flushPromises();

            document.querySelector<HTMLButtonElement>('[data-control="r4"]')!.click();
            await flushPromises();

            expect(adapter.assign.mock.calls[0]).toEqual([{ id: 'r4', name: 'Role 4' }]);
        });

        it('emits `failed` and keeps the candidate unassigned when the assign fails', async () => {
            const { adapter } = createAdapter();
            const failure = new Error('nope');

            adapter.assign.mockImplementationOnce(() => Promise.reject(failure));

            const component = mountDialog({ adapter }, controlSlot);

            await flushPromises();

            document.querySelector<HTMLButtonElement>('[data-control="r4"]')!.click();
            await flushPromises();

            expect(component.emitted('failed')).toEqual([[failure]]);
            expect(component.emitted('assigned')).toBeUndefined();
            expect(document.querySelector<HTMLButtonElement>('[data-control="r4"]')!.disabled).toBe(false);
        });
    });

    it('reloads when the adapter changes while open', async () => {
        const first = createAdapter();
        const second = createAdapter({ roleCount: 2 });
        const dialog = mountDialog({ adapter: first.adapter }, candidateSlot);

        await flushPromises();

        await dialog.setProps({ adapter: second.adapter });
        await flushPromises();

        expect(second.adapter.listCandidates).toHaveBeenCalledTimes(1);
        expect(document.querySelectorAll('[data-candidate]')).toHaveLength(2);
    });
});
