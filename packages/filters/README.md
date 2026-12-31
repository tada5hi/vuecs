<div align="center">

<a href="https://github.com/tada5hi/vuecs">
  <img src="https://raw.githubusercontent.com/tada5hi/vuecs/master/packages/filters/assets/logo.svg" alt="vuecs" width="100" height="100">
</a>

# @vuecs/filters

</div>

Filter panel and filter state for [vuecs](https://github.com/tada5hi/vuecs): layout, panel, field, search, select and segmented choice, with state in memory or the route query.

Full reference and live demos: **[vuecs.dev/components/filters](https://vuecs.dev/components/filters)**

## Installation

```bash
npm install @vuecs/filters
```

## Usage

```ts
import { storeParam } from '@vuecs/core';
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';

const store = createMemoryFilterStore();
const filters = useFilterState(store, {
    q: storeParam.string(),
    archived: storeParam.boolean(),
    status: storeParam.array(),
});

await filters.set({ q: 'alice', status: ['open', 'closed'] });
filters.values.value.status; // ['open', 'closed']
filters.active.value; // true
await filters.reset();
```

The store (`KeyValueStore` from `@vuecs/core`) holds strings, as a URL query does; `useFilterState` parses each key through its param. `useFilterState(store, ['q', 'status'])` is the shorthand for string keys.

## License

Apache-2.0
