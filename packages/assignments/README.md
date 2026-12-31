<div align="center">

<a href="https://github.com/tada5hi/vuecs">
  <img src="https://raw.githubusercontent.com/tada5hi/vuecs/master/packages/assignments/assets/logo.svg" alt="vuecs" width="100" height="100">
</a>

# @vuecs/assignments

[![npm version](https://img.shields.io/npm/v/@vuecs/assignments)](https://www.npmjs.com/package/@vuecs/assignments)
[![CI](https://github.com/Tada5hi/vuecs/actions/workflows/main.yml/badge.svg)](https://github.com/Tada5hi/vuecs/actions/workflows/main.yml)
[![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](./LICENSE)

</div>

**The assignment screen of [vuecs](https://github.com/tada5hi/vuecs)** — `<VCAssignments>` lists the rows assigned to a record (search, sort, pagination, Remove) and opens `<VCAssignDialog>` to assign more: a paged, searchable candidate list with a switch each, the assigned ones marked. Both read and write through an adapter you write per relation, so they know nothing about your backend. Generic over the row and candidate types.

## 📦 Installation

```bash
npm install @vuecs/assignments @vuecs/data @vuecs/table-card @vuecs/table @vuecs/elements @vuecs/forms @vuecs/pagination @vuecs/placeholder @vuecs/overlays @vuecs/button @vuecs/design
```

## ⚡ Usage

```vue
<VCAssignments
    :adapter="adapter"
    title="Roles"
    @failed="notify"
>
    <template #row="{ row }">{{ row.role.name }}</template>
    <template #candidate="{ candidate }">{{ candidate.name }}</template>
</VCAssignments>
```

## 📚 Documentation

Full reference — the adapter, loading, permissions, translations, theming: **[vuecs.dev/components/assignments](https://vuecs.dev/components/assignments)**

## License

Made with 💚

Published under [Apache 2.0 License](./LICENSE).
