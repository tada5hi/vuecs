# Changelog

## [2.2.1](https://github.com/tada5hi/vuecs/compare/table-v2.2.0...table-v2.2.1) (2026-12-31)


### Bug Fixes

* **deps:** bump all dependencies to their latest versions ([3e03322](https://github.com/tada5hi/vuecs/commit/3e03322de1ad2707089367072b2d4bdc42d8b82b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/placeholder bumped from ^1.1.6 to ^1.1.7
  * peerDependencies
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/placeholder bumped from ^1.1.6 to ^1.1.7

## [2.2.0](https://github.com/tada5hi/vuecs/compare/table-v2.1.0...table-v2.2.0) (2026-12-14)


### Features

* localizable labels and form label/control association ([#1875](https://github.com/tada5hi/vuecs/issues/1875)) ([ca41e06](https://github.com/tada5hi/vuecs/commit/ca41e06ec2ad8f9e99558f1628203cc991937883))

## [2.1.0](https://github.com/tada5hi/vuecs/compare/table-v2.0.0...table-v2.1.0) (2026-12-08)


### Features

* switch-row label slot, sort glyph slot prop, strict nuxt example type-check ([#1868](https://github.com/tada5hi/vuecs/issues/1868)) ([9e35f3d](https://github.com/tada5hi/vuecs/commit/9e35f3de5aa4bcddc1bc19012b6d035138049686))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0
    * @vuecs/placeholder bumped from ^1.1.5 to ^1.1.6
  * peerDependencies
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0
    * @vuecs/placeholder bumped from ^1.1.5 to ^1.1.6

## [2.0.0](https://github.com/tada5hi/vuecs/compare/table-v1.7.1...table-v2.0.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* FilterState.set/unset/reset return a Promise; FilterStore is now an alias of @vuecs/core KeyValueStore.

### Features

* share a typed KeyValueStore across filters, table and pagination ([#1859](https://github.com/tada5hi/vuecs/issues/1859)) ([dfc2a1b](https://github.com/tada5hi/vuecs/commit/dfc2a1b91722984df2ee054cda6d68a2798b2632))


### Bug Fixes

* guard dev-only warnings with isDevEnvironment() ([#1860](https://github.com/tada5hi/vuecs/issues/1860)) ([eddf834](https://github.com/tada5hi/vuecs/commit/eddf834898dc1fdf7ab760f9255ce0c9dd827cb9)), closes [#1856](https://github.com/tada5hi/vuecs/issues/1856)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0
    * @vuecs/placeholder bumped from ^1.1.4 to ^1.1.5
  * peerDependencies
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0
    * @vuecs/placeholder bumped from ^1.1.4 to ^1.1.5

## [1.7.1](https://github.com/tada5hi/vuecs/compare/table-v1.7.0...table-v1.7.1) (2026-12-01)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1
    * @vuecs/placeholder bumped from ^1.1.3 to ^1.1.4
  * peerDependencies
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1
    * @vuecs/placeholder bumped from ^1.1.3 to ^1.1.4

## [1.7.0](https://github.com/tada5hi/vuecs/compare/table-v1.6.3...table-v1.7.0) (2026-12-01)


### Features

* add @vuecs/filters, VCDrawer and table sort state ([#1804](https://github.com/tada5hi/vuecs/issues/1804)) ([a26ea67](https://github.com/tada5hi/vuecs/commit/a26ea6750ac89fc48d74f35335270811d6586737))
* sortable head-cell variant, sort-icon slot, attrs and bulma overlay fixes ([#1809](https://github.com/tada5hi/vuecs/issues/1809)) ([5dedda1](https://github.com/tada5hi/vuecs/commit/5dedda121dc7aa2c4baa393010df9641586df95e)), closes [#1803](https://github.com/tada5hi/vuecs/issues/1803)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 23 updates ([#1807](https://github.com/tada5hi/vuecs/issues/1807)) ([ff5207d](https://github.com/tada5hi/vuecs/commit/ff5207d5e36d2152e67908d26380d2e7fa349b91))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/placeholder bumped from ^1.1.2 to ^1.1.3
  * peerDependencies
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/placeholder bumped from ^1.1.2 to ^1.1.3

## [1.6.3](https://github.com/tada5hi/vuecs/compare/table-v1.6.2...table-v1.6.3) (2026-10-27)


### Bug Fixes

* **deps:** bump dependencies and allow @vueuse/core v15 ([aabaa13](https://github.com/tada5hi/vuecs/commit/aabaa13fc9cc89c1d417ef66732cf253bf6c5176))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.6.0 to ^3.6.1
    * @vuecs/placeholder bumped from ^1.1.1 to ^1.1.2
  * peerDependencies
    * @vuecs/core bumped from ^3.6.0 to ^3.6.1
    * @vuecs/placeholder bumped from ^1.1.1 to ^1.1.2

## [1.6.2](https://github.com/tada5hi/vuecs/compare/table-v1.6.1...table-v1.6.2) (2026-09-21)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 25 updates ([#1732](https://github.com/tada5hi/vuecs/issues/1732)) ([ab59865](https://github.com/tada5hi/vuecs/commit/ab5986543397cbb9e5d9b2e4b7b52e450c4d6a17))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.5.0 to ^3.6.0
    * @vuecs/placeholder bumped from ^1.1.0 to ^1.1.1
  * peerDependencies
    * @vuecs/core bumped from ^3.5.0 to ^3.6.0
    * @vuecs/placeholder bumped from ^1.1.0 to ^1.1.1

## [1.6.1](https://github.com/tada5hi/vuecs/compare/table-v1.6.0...table-v1.6.1) (2026-08-04)


### Bug Fixes

* nameable generic facade types ([#1704](https://github.com/tada5hi/vuecs/issues/1704)) + derived LinkProps ([#1705](https://github.com/tada5hi/vuecs/issues/1705)) ([#1709](https://github.com/tada5hi/vuecs/issues/1709)) ([9fc508d](https://github.com/tada5hi/vuecs/commit/9fc508d75a4492ed81d3100f2bcb16ea2ca05f3f))

## [1.6.0](https://github.com/tada5hi/vuecs/compare/table-v1.5.0...table-v1.6.0) (2026-07-29)


### Features

* adaptive on-* tokens, colorBlindSafePalette, package sideEffects ([#1681](https://github.com/tada5hi/vuecs/issues/1681)) ([a606693](https://github.com/tada5hi/vuecs/commit/a606693fdd88daf7b795a43756bf47acc54e2457))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 20 updates ([#1693](https://github.com/tada5hi/vuecs/issues/1693)) ([d3f81c7](https://github.com/tada5hi/vuecs/commit/d3f81c752f5a7af058942b0c91fe2eef056fd18b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.4.0 to ^3.5.0
    * @vuecs/placeholder bumped from ^1.0.8 to ^1.1.0
  * peerDependencies
    * @vuecs/core bumped from ^3.4.0 to ^3.5.0
    * @vuecs/placeholder bumped from ^1.0.8 to ^1.1.0

## [1.5.0](https://github.com/tada5hi/vuecs/compare/table-v1.4.0...table-v1.5.0) (2026-07-01)


### Features

* **elements:** override VCAlert leading icon via #icon slot ([#1672](https://github.com/tada5hi/vuecs/issues/1672)) ([#1678](https://github.com/tada5hi/vuecs/issues/1678)) ([ad0daf5](https://github.com/tada5hi/vuecs/commit/ad0daf56582c8c6eef2f80da0871c87d4229ef01))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1674](https://github.com/tada5hi/vuecs/issues/1674)) ([f6a6955](https://github.com/tada5hi/vuecs/commit/f6a695597a7e4aeee7a6365af7997376efc37d4c))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.3.0 to ^3.4.0
    * @vuecs/placeholder bumped from ^1.0.7 to ^1.0.8
  * peerDependencies
    * @vuecs/core bumped from ^3.3.0 to ^3.4.0
    * @vuecs/placeholder bumped from ^1.0.7 to ^1.0.8

## [1.4.0](https://github.com/tada5hi/vuecs/compare/table-v1.3.0...table-v1.4.0) (2026-06-26)


### Features

* **list:** make VCList/VCListItem generic over item type ([#1660](https://github.com/tada5hi/vuecs/issues/1660)) ([#1664](https://github.com/tada5hi/vuecs/issues/1664)) ([2673a9f](https://github.com/tada5hi/vuecs/commit/2673a9fc4e8de8537aa5d006bccbb248b000074b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.2 to ^3.3.0
    * @vuecs/placeholder bumped from ^1.0.6 to ^1.0.7
  * peerDependencies
    * @vuecs/core bumped from ^3.2.2 to ^3.3.0
    * @vuecs/placeholder bumped from ^1.0.6 to ^1.0.7

## [1.3.0](https://github.com/tada5hi/vuecs/compare/table-v1.2.3...table-v1.3.0) (2026-06-25)


### Features

* **table:** make VCTable/VCTableLite generic over Row ([#1601](https://github.com/tada5hi/vuecs/issues/1601)) ([#1658](https://github.com/tada5hi/vuecs/issues/1658)) ([bfe9987](https://github.com/tada5hi/vuecs/commit/bfe9987c774ab2983e563e2c3771ce14768fc630))

## [1.2.3](https://github.com/tada5hi/vuecs/compare/table-v1.2.2...table-v1.2.3) (2026-06-23)


### Bug Fixes

* build declarations under strict so polymorphic as/tag prop types survive ([#1650](https://github.com/tada5hi/vuecs/issues/1650)) ([5f6838e](https://github.com/tada5hi/vuecs/commit/5f6838e81444b219d6e2fe81217fbfd3291966d3))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.1 to ^3.2.2
    * @vuecs/placeholder bumped from ^1.0.5 to ^1.0.6
  * peerDependencies
    * @vuecs/core bumped from ^3.2.1 to ^3.2.2
    * @vuecs/placeholder bumped from ^1.0.5 to ^1.0.6

## [1.2.2](https://github.com/tada5hi/vuecs/compare/table-v1.2.1...table-v1.2.2) (2026-06-23)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 12 updates ([#1639](https://github.com/tada5hi/vuecs/issues/1639)) ([4a8386c](https://github.com/tada5hi/vuecs/commit/4a8386c855b8af460f1f2a8228eb464c502ee242))
* restore @vuecs/table type build and drop redundant vue override ([#1648](https://github.com/tada5hi/vuecs/issues/1648)) ([b101f04](https://github.com/tada5hi/vuecs/commit/b101f046ca24287604b9a4f792a68a4cdfc61a85))
* restore build and tests under vue 3.5.38 / reka-ui 2.10.0 bump ([#1646](https://github.com/tada5hi/vuecs/issues/1646)) ([d490404](https://github.com/tada5hi/vuecs/commit/d490404d152172b454c70475dfa996d6d445c84f))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.0 to ^3.2.1
    * @vuecs/placeholder bumped from ^1.0.4 to ^1.0.5
  * peerDependencies
    * @vuecs/core bumped from ^3.2.0 to ^3.2.1
    * @vuecs/placeholder bumped from ^1.0.4 to ^1.0.5

## [1.2.1](https://github.com/tada5hi/vuecs/compare/table-v1.2.0...table-v1.2.1) (2026-06-08)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.2 to ^3.2.0
    * @vuecs/placeholder bumped from ^1.0.3 to ^1.0.4
  * peerDependencies
    * @vuecs/core bumped from ^3.1.2 to ^3.2.0
    * @vuecs/placeholder bumped from ^1.0.3 to ^1.0.4

## [1.2.0](https://github.com/tada5hi/vuecs/compare/table-v1.1.2...table-v1.2.0) (2026-06-08)


### Features

* **table:** expandable rows + #expansion slot (plan 038) ([#1621](https://github.com/tada5hi/vuecs/issues/1621)) ([79904ac](https://github.com/tada5hi/vuecs/commit/79904ac20d12bcf436c372c55484e5b184e7f735))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 14 updates ([#1616](https://github.com/tada5hi/vuecs/issues/1616)) ([cce3b23](https://github.com/tada5hi/vuecs/commit/cce3b2350619a4e6e30ca6c0d5fae4ca3d24d810))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.1 to ^3.1.2
    * @vuecs/placeholder bumped from ^1.0.2 to ^1.0.3
  * peerDependencies
    * @vuecs/core bumped from ^3.1.1 to ^3.1.2
    * @vuecs/placeholder bumped from ^1.0.2 to ^1.0.3

## [1.1.2](https://github.com/tada5hi/vuecs/compare/table-v1.1.1...table-v1.1.2) (2026-06-02)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1604](https://github.com/tada5hi/vuecs/issues/1604)) ([aa834bb](https://github.com/tada5hi/vuecs/commit/aa834bb90e29d9adbc43aa784ccf6e2fd958c048))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.0 to ^3.1.1
    * @vuecs/placeholder bumped from ^1.0.1 to ^1.0.2
  * peerDependencies
    * @vuecs/core bumped from ^3.1.0 to ^3.1.1
    * @vuecs/placeholder bumped from ^1.0.1 to ^1.0.2

## [1.1.1](https://github.com/tada5hi/vuecs/compare/table-v1.1.0...table-v1.1.1) (2026-05-25)


### Bug Fixes

* **table:** dispatch #cell-&lt;key&gt; / #header-<key> slots in auto-render (closes [#1592](https://github.com/tada5hi/vuecs/issues/1592)) ([#1594](https://github.com/tada5hi/vuecs/issues/1594)) ([db1af1c](https://github.com/tada5hi/vuecs/commit/db1af1c0d0933a7d2858f19bbb2313810d34566c))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.0.0 to ^3.1.0
    * @vuecs/placeholder bumped from ^1.0.0 to ^1.0.1
  * peerDependencies
    * @vuecs/core bumped from ^3.0.0 to ^3.1.0
    * @vuecs/placeholder bumped from ^1.0.0 to ^1.0.1

## [1.1.0](https://github.com/tada5hi/vuecs/compare/table-v1.0.0...table-v1.1.0) (2026-05-20)


### Features

* **placeholder:** add @vuecs/placeholder skeleton loading package (closes [#1476](https://github.com/tada5hi/vuecs/issues/1476)) ([#1583](https://github.com/tada5hi/vuecs/issues/1583)) ([965facf](https://github.com/tada5hi/vuecs/commit/965facf33489176bfc6ab89e0d3e288cc4c5f7ee))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/placeholder bumped from ^0.0.0 to ^1.0.0
  * peerDependencies
    * @vuecs/placeholder bumped from ^0.0.0 to ^1.0.0

## 1.0.0 (2026-05-20)


### ⚠ BREAKING CHANGES

* **table:** select-all column + shared selection machine in @vuecs/core ([#1577](https://github.com/tada5hi/vuecs/issues/1577))
* **table:** client-sort + multi-column + custom comparators (plan 033 v1.x-B) ([#1575](https://github.com/tada5hi/vuecs/issues/1575))

### Features

* **table:** client-sort + multi-column + custom comparators (plan 033 v1.x-B) ([#1575](https://github.com/tada5hi/vuecs/issues/1575)) ([1ff51f6](https://github.com/tada5hi/vuecs/commit/1ff51f6461bc0ca9791cd94a7b29b4fb447c2745))
* **table:** default cell renderer via accessor + formatter (plan 033 v0.2-A) ([#1572](https://github.com/tada5hi/vuecs/issues/1572)) ([6116740](https://github.com/tada5hi/vuecs/commit/61167401918d967a767e06e1ae4f43e837a1f209))
* **table:** plan 033 v0.2-B + v0.2-C + v0.2-D (auto-render, Lite, responsive) ([#1573](https://github.com/tada5hi/vuecs/issues/1573)) ([3c5c0ae](https://github.com/tada5hi/vuecs/commit/3c5c0ae9bd397af61b12db7a2c3f333727489a70))
* **table:** row selection v-model + ARIA grid (plan 033 v1.x-A) ([#1574](https://github.com/tada5hi/vuecs/issues/1574)) ([f9aab3e](https://github.com/tada5hi/vuecs/commit/f9aab3e12912e3f25d5fcab74740268f6de6af5f))
* **table:** select-all column + shared selection machine in @vuecs/core ([#1577](https://github.com/tada5hi/vuecs/issues/1577)) ([9b99d59](https://github.com/tada5hi/vuecs/commit/9b99d59f415cb812ba1ebe43c25cc2124e7a5bf8))
* **table:** semantic-HTML compound + columns driver (plan 028) ([#1567](https://github.com/tada5hi/vuecs/issues/1567)) ([507bd6b](https://github.com/tada5hi/vuecs/commit/507bd6b9878c4c27e822b3c6e9b682bd5218b726))


### Bug Fixes

* pre-release audit batch (items 1-19) ([#1578](https://github.com/tada5hi/vuecs/issues/1578)) ([ee21e19](https://github.com/tada5hi/vuecs/commit/ee21e1958712fccdaac695ff4e3d8f79adc4a297))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^2.0.0 to ^3.0.0
  * peerDependencies
    * @vuecs/core bumped from ^2.0.0 to ^3.0.0

## Changelog
