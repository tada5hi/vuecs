import { ref } from 'vue';
import { defineDataCollection } from '@vuecs/data';
import type { DataLoadOutcome, DataSourceMetaInput } from '@vuecs/data';
import type { PaginationMeta } from '@vuecs/pagination';
import type { AssignmentPage } from '../types';

type SourceMeta = {
    search: string;
    offset: number;
    limit: number;
};

type SourceOptions<T, Meta extends SourceMeta> = {
    initialMeta: Meta;
    itemId: (item: T) => string;
    load: (meta: Meta) => Promise<AssignmentPage<T>>;
    onFailed: (error: unknown) => void;
    searchDebounce: () => number;
    canSearch: () => boolean;
};

/**
 * Internal (not exported from the package): the paged, searchable
 * collection both components list through, plus the `<VCTableCard>` props
 * that bind it. Offset and search shown by the card come from `meta`, which
 * only commits when a load succeeds — a failed page load leaves the card on
 * the page whose rows it still shows.
 */
export function useAssignmentSource<T, Meta extends SourceMeta>(options: SourceOptions<T, Meta>) {
    const collection = defineDataCollection<T, Meta>({
        autoLoad: false,
        initialMeta: options.initialMeta,
        itemId: options.itemId,
        load: options.load,
    });

    // Text of the search input only; the query lives in `meta`.
    const search = ref(options.initialMeta.search);
    // The latest load refreshes after a write: keep the rows, skip the skeleton.
    const background = ref(false);

    /** Load with `patch` applied onto the latest requested query (latest wins). */
    const run = async (patch: Partial<Meta> = {}, quiet = false) : Promise<DataLoadOutcome> => {
        background.value = quiet;

        const outcome = await collection.load(patch as DataSourceMetaInput<Meta>);

        if (outcome.status === 'failed') {
            options.onFailed(outcome.error);
        }

        return outcome;
    };

    const onSearch = (value: string) => {
        search.value = value;

        return run({ search: value, offset: 0 } as Partial<Meta>);
    };

    const cardProps = () => ({
        searchable: options.canSearch(),
        search: search.value,
        searchDebounce: options.searchDebounce(),
        busy: collection.loading.value && !background.value,
        filtered: collection.meta.search !== '',
        data: collection.data.value,
        total: collection.total.value,
        limit: collection.meta.limit,
        offset: collection.meta.offset,
        getRowKey: options.itemId,
        'onUpdate:search': onSearch,
        onPage: (page: PaginationMeta) => run({ offset: page.offset } as Partial<Meta>),
        onReset: () => onSearch(''),
    });

    return {
        collection,
        search,
        run,
        cardProps,
    };
}
