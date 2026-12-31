<div align="center">

<a href="https://github.com/tada5hi/vuecs">
  <img src="https://raw.githubusercontent.com/tada5hi/vuecs/master/packages/data/assets/logo.svg" alt="vuecs" width="100" height="100">
</a>

# @vuecs/data

[![npm version](https://img.shields.io/npm/v/@vuecs/data)](https://www.npmjs.com/package/@vuecs/data)
[![CI](https://github.com/Tada5hi/vuecs/actions/workflows/main.yml/badge.svg)](https://github.com/Tada5hi/vuecs/actions/workflows/main.yml)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)

</div>

Loader-backed data-source composables for [vuecs](https://vuecs.dev):
`defineDataCollection()` (binds to `<VCList :state>` and friends) and
`defineDataRecord()` (single-entity source), sharing one async core
(busy / error / latest-wins loading / hydration).

## 📦 Installation

```sh
npm install @vuecs/data
```

## 🚀 Usage

A paginated collection, bound straight to `<VCList :state>`:

```vue
<script setup lang="ts">
import { defineDataCollection } from '@vuecs/data';

type User = { id: number; name: string };
type UserListMeta = { pagination: { limit: number; offset: number } };

const source = defineDataCollection<User, UserListMeta>({
    initialMeta: { pagination: { limit: 10, offset: 0 } },
    itemKey: 'id',
    load: async (meta) => {
        const { limit, offset } = meta.pagination;
        const response = await fetch(`/api/users?limit=${limit}&offset=${offset}`);
        const body = await response.json() as { data: User[]; total: number };

        return { data: body.data, total: body.total };
    },
});

// next page: source.load({ pagination: { limit: 10, offset: 10 } })
</script>

<template>
    <VCList :state="source">
        <VCListBody>
            <template #item="{ data: user }">
                <!-- VCListBody's #item slot is untyped (`unknown`) — cast to the row type -->
                <VCListItem :data="user">{{ (user as User).name }}</VCListItem>
            </template>
        </VCListBody>
        <VCListEmpty />
        <VCListLoading />
    </VCList>
</template>
```

A single record, fetched only when not already held for that id:

```ts
import { defineDataRecord } from '@vuecs/data';

const user = defineDataRecord<User, Record<string, unknown>, number>({
    autoLoad: false,
    load: async (_meta, id) => ({ data: await fetchUser(id!) }),
});

await user.ensure(1);   // loads
await user.ensure(1);   // { status: 'cached' }
```

Realtime events and infinite scroll on the same collection:

```ts
const tickets = defineDataCollection<Ticket, TicketMeta>({
    initialMeta: { pagination: { limit: 20, offset: 0 }, status: 'open' },
    load: fetchTickets,
    accept: (ticket, meta) => ticket.status === meta.status,   // stays in the filtered view?
    insertPosition: 'start',                                    // newest on top
    capacity: (meta) => meta.pagination.limit,                  // drop the tail row on overflow
});

socket.on('ticket.created', (ticket) => tickets.create(ticket));
socket.on('ticket.updated', (ticket) => tickets.update(ticket));

const onReachEnd = () => {
    const { limit } = tickets.meta.pagination;   // meta keeps the query; the held rows give the offset
    tickets.loadMore({ pagination: { limit, offset: tickets.data.value.length } });   // appends
};
```

## 📚 Documentation

See the [data-source guide](https://vuecs.dev/guide/data-source) for the full API — latest-wins loading, mutator buffering, and SSR hydration.

## License

Made with 💚

Published under [Apache 2.0 License](./LICENSE).
