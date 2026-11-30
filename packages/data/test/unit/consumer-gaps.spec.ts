import { describe, expect, it } from 'vitest';
import { defineDataCollection } from '../../src';
import type { DataCollectionDefinition } from '../../src';

type Row = {
    id: number, 
    name: string, 
    status?: string 
};
type Meta = {
    pagination: { limit: number, offset: number }, 
    status?: string, 
    sort?: 'asc' | 'desc' 
};

const page = (from: number, count: number) : Row[] => Array.from(
    { length: count },
    (_, i) => ({ id: from + i, name: `r${from + i}` }),
);

describe('insertPosition / capacity', () => {
    const define = (extra: Partial<DataCollectionDefinition<Row, Meta>> = {}) => defineDataCollection<Row, Meta>({
        load: async () => ({ data: page(1, 3), total: 10 }),
        initialMeta: { pagination: { limit: 3, offset: 0 } },
        autoLoad: false,
        capacity: (meta) => meta.pagination.limit,
        ...extra,
    });

    it('should append by default and keep the page within capacity', async () => {
        const source = define();

        await source.load();

        // Past the cap: not held, but counted.
        expect(source.create({ id: 99, name: 'new' })).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2, 3]);
        expect(source.total.value).toEqual(11);
    });

    it('should insert at the start and drop the tail row on overflow', async () => {
        const source = define({ insertPosition: 'start' });

        await source.load();

        expect(source.create({ id: 99, name: 'new' })).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([99, 1, 2]);
        expect(source.total.value).toEqual(11);
    });

    it('should honour a numeric position, clamped, without a capacity', async () => {
        const source = define({ insertPosition: 1, capacity: undefined });

        await source.load();

        source.create({ id: 99, name: 'new' });
        expect(source.data.value.map((r) => r.id)).toEqual([1, 99, 2, 3]);

        const clamped = define({ insertPosition: 50, capacity: undefined });

        await clamped.load();
        clamped.create({ id: 99, name: 'new' });
        expect(clamped.data.value.at(-1)?.id).toEqual(99);
    });

    it('should count but not hold a row insertPosition places on another page', async () => {
        const source = define({
            // Newest-first: a new row belongs on page 1 only.
            insertPosition: (_row, meta) => (meta.pagination.offset === 0 ? 'start' : null),
            capacity: undefined,
        });

        await source.load({ pagination: { limit: 3, offset: 6 } });

        // Page 3 is partial (not full) — it must still not gain the row.
        expect(source.create({ id: 99, name: 'new' })).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2, 3]);
        expect(source.total.value).toEqual(11);

        await source.load({ pagination: { limit: 3, offset: 0 } });
        source.create({ id: 98, name: 'newer' });
        expect(source.data.value[0].id).toEqual(98);
    });

    it('should report noop for a row past the cap when no total is known', async () => {
        const source = define({ load: async () => ({ data: page(1, 3) }) });

        await source.load();

        expect(source.create({ id: 99, name: 'new' })).toEqual('noop');
        expect(source.total.value).toEqual(3);
    });

    it('should still respect dedupCreated', async () => {
        const source = define({ insertPosition: 'start', dedupCreated: true });

        await source.load();

        expect(source.create({ id: 2, name: 'dup' })).toEqual('noop');
        expect(source.total.value).toEqual(10);
    });

    it('should resolve the position against the meta of the load a buffered insert waited for', async () => {
        const gate = Promise.withResolvers<void>();
        const source = define({
            load: async () => {
                await gate.promise;

                return { data: page(1, 3), total: 3 };
            },
            insertPosition: (_row, meta) => (meta.sort === 'desc' ? 'start' : 'end'),
            capacity: undefined,
        });

        const pending = source.load({ sort: 'desc' });

        expect(source.create({ id: 99, name: 'new' })).toEqual('buffered');

        gate.resolve();
        await pending;
        expect(source.data.value[0].id).toEqual(99);
    });
});

describe('accept', () => {
    const define = (extra: Partial<DataCollectionDefinition<Row, Meta>> = {}) => defineDataCollection<Row, Meta>({
        load: async () => ({
            data: [{
                id: 1, 
                name: 'a', 
                status: 'open', 
            }, {
                id: 2, 
                name: 'b', 
                status: 'open', 
            }],
            total: 2,
        }),
        initialMeta: { pagination: { limit: 10, offset: 0 }, status: 'open' },
        autoLoad: false,
        mergeOnUpdated: true,
        accept: (row, meta) => !meta.status || row.status === meta.status,
        ...extra,
    });

    it('should drop a create that does not belong to the result set', async () => {
        const source = define();

        await source.load();

        expect(source.create({
            id: 3, 
            name: 'c', 
            status: 'closed', 
        })).toEqual('noop');
        expect(source.create({
            id: 4, 
            name: 'd', 
            status: 'open', 
        })).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2, 4]);
        expect(source.total.value).toEqual(3);
    });

    it('should remove a held row an update moves out of the result set', async () => {
        const source = define();

        await source.load();

        // Partial patch — accept sees the merged row.
        expect(source.update({ id: 1, status: 'closed' } as Row)).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([2]);
        expect(source.total.value).toEqual(1);

        expect(source.update({ id: 2, name: 'renamed' } as Row)).toEqual('applied');
        expect(source.data.value[0]).toEqual({
            id: 2, 
            name: 'renamed', 
            status: 'open', 
        });
    });

    it('should leave an update of an absent row a noop', async () => {
        const source = define();

        await source.load();

        expect(source.update({
            id: 9, 
            name: 'x', 
            status: 'closed', 
        })).toEqual('noop');
        expect(source.total.value).toEqual(2);
    });

    it('should remove the row in deep mode as well', async () => {
        const source = define({ deep: true, mergeOnUpdated: false });

        await source.load();

        source.update({
            id: 1, 
            name: 'a', 
            status: 'closed', 
        });
        expect(source.data.value.map((r) => r.id)).toEqual([2]);
        expect(source.total.value).toEqual(1);
    });
});

describe('loadMore', () => {
    it('should append pages and replace repeated rows, keeping meta on the query', async () => {
        const seen : number[] = [];
        const source = defineDataCollection<Row, Meta>({
            load: async (meta) => {
                seen.push(meta.pagination.offset);

                return {
                    // Overlap on purpose: a row inserted between requests shifts the offset.
                    data: page(meta.pagination.offset === 0 ? 1 : 3, 3),
                    total: 6,
                    meta: { pagination: meta.pagination },
                };
            },
            initialMeta: { pagination: { limit: 3, offset: 0 } },
            autoLoad: false,
        });

        await source.load();

        const outcome = await source.loadMore({ pagination: { limit: 3, offset: 3 } });

        expect(outcome.status).toEqual('applied');
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2, 3, 4, 5]);
        expect(source.total.value).toEqual(6);
        // Neither the draft nor the page's patch-back committed.
        expect(source.meta.pagination.offset).toEqual(0);

        // refresh() restarts from the query, not from the appended page.
        await source.refresh();
        expect(seen).toEqual([0, 3, 0]);
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2, 3]);
    });

    it('should never let capacity shrink a list loadMore grew', async () => {
        const source = defineDataCollection<Row, Meta>({
            load: async (meta) => ({ data: page(meta.pagination.offset + 1, 3), total: 6 }),
            initialMeta: { pagination: { limit: 3, offset: 0 } },
            autoLoad: false,
            insertPosition: 'start',
            capacity: (meta) => meta.pagination.limit,
        });

        await source.load();
        await source.loadMore({ pagination: { limit: 3, offset: 3 } });

        source.create({ id: 99, name: 'new' });
        expect(source.data.value.map((r) => r.id)).toEqual([99, 1, 2, 3, 4, 5]);
        expect(source.total.value).toEqual(7);
    });

    it('should drain a buffered create after the appended page without truncating it', async () => {
        const gate = Promise.withResolvers<void>();
        const source = defineDataCollection<Row, Meta>({
            load: async (meta) => {
                if (meta.pagination.offset > 0) {
                    await gate.promise;
                }

                return { data: page(meta.pagination.offset + 1, 3), total: 6 };
            },
            initialMeta: { pagination: { limit: 3, offset: 0 } },
            autoLoad: false,
            insertPosition: 'start',
            capacity: (meta) => meta.pagination.limit,
        });

        await source.load();

        const more = source.loadMore({ pagination: { limit: 3, offset: 3 } });

        expect(source.create({ id: 99, name: 'new' })).toEqual('buffered');

        gate.resolve();
        await more;
        expect(source.data.value.map((r) => r.id)).toEqual([99, 1, 2, 3, 4, 5]);
    });

    it('should start nothing during an in-flight load and resolve superseded', async () => {
        let calls = 0;
        const gate = Promise.withResolvers<void>();
        const source = defineDataCollection<Row, Meta>({
            load: async () => {
                calls += 1;
                await gate.promise;

                return { data: page(1, 2), total: 4 };
            },
            initialMeta: { pagination: { limit: 2, offset: 0 } },
            autoLoad: false,
        });

        const first = source.load({ status: 'open' });
        const more = source.loadMore({ pagination: { limit: 2, offset: 2 } });

        gate.resolve();
        expect((await more).status).toEqual('superseded');
        expect((await first).status).toEqual('applied');

        expect(calls).toEqual(1);
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2]);
        expect(source.meta.pagination.offset).toEqual(0);
    });

    it('should not leak an in-flight page offset into a superseding refresh or filter load', async () => {
        const gate = Promise.withResolvers<void>();
        const seen : Meta[] = [];
        const source = defineDataCollection<Row, Meta>({
            load: async (meta) => {
                seen.push(meta);

                if (meta.pagination.offset > 0) {
                    await gate.promise;
                }

                return { data: page(meta.pagination.offset + 1, 2), total: 4 };
            },
            initialMeta: { pagination: { limit: 2, offset: 0 } },
            autoLoad: false,
        });

        await source.load();

        const more = source.loadMore({ pagination: { limit: 2, offset: 2 } });
        const refreshed = source.refresh();

        expect(seen[2].pagination.offset).toEqual(0);

        const more2 = source.loadMore({ pagination: { limit: 2, offset: 2 } });
        const filtered = source.load((current) => ({ ...current, status: 'closed' }));

        expect(seen.at(-1)).toEqual({ pagination: { limit: 2, offset: 0 }, status: 'closed' });

        gate.resolve();
        await Promise.all([more, refreshed, more2, filtered]);
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2]);
        expect(source.meta).toEqual({ pagination: { limit: 2, offset: 0 }, status: 'closed' });
    });

    it('should be superseded by a later load', async () => {
        const gate = Promise.withResolvers<void>();
        const source = defineDataCollection<Row, Meta>({
            load: async (meta) => {
                if (meta.pagination.offset > 0) {
                    await gate.promise;
                }

                return { data: page(meta.pagination.offset + 1, 2), total: 4 };
            },
            initialMeta: { pagination: { limit: 2, offset: 0 } },
            autoLoad: false,
        });

        await source.load();

        const more = source.loadMore({ pagination: { limit: 2, offset: 2 } });
        const reset = source.load({ pagination: { limit: 2, offset: 0 } });

        gate.resolve();
        expect((await more).status).toEqual('superseded');
        await reset;
        expect(source.data.value.map((r) => r.id)).toEqual([1, 2]);
    });
});

