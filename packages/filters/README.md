# @vuecs/filters

Filter panel and filter state for [vuecs](https://github.com/tada5hi/vuecs): layout, panel, field, search, select and segmented choice, with state in memory or the route query.

Full reference and live demos: **[vuecs.dev/components/filters](https://vuecs.dev/components/filters)**

## Installation

```bash
npm install @vuecs/filters
```

## Usage

```ts
import { createMemoryFilterStore, useFilterState } from '@vuecs/filters';

const store = createMemoryFilterStore();
const filters = useFilterState(store, ['q', 'status'] as const);

filters.set({ q: 'alice' });
filters.values.value.q; // 'alice'
filters.active.value; // true
filters.reset();
```

## License

Apache-2.0
