# Changelog

## [2.3.1](https://github.com/tada5hi/vuecs/compare/link-v2.3.0...link-v2.3.1) (2026-12-31)


### Bug Fixes

* **deps:** bump all dependencies to their latest versions ([3e03322](https://github.com/tada5hi/vuecs/commit/3e03322de1ad2707089367072b2d4bdc42d8b82b))

## [2.3.0](https://github.com/tada5hi/vuecs/compare/link-v2.2.0...link-v2.3.0) (2026-12-08)


### Features

* switch-row label slot, sort glyph slot prop, strict nuxt example type-check ([#1868](https://github.com/tada5hi/vuecs/issues/1868)) ([9e35f3d](https://github.com/tada5hi/vuecs/commit/9e35f3de5aa4bcddc1bc19012b6d035138049686))

## [2.2.0](https://github.com/tada5hi/vuecs/compare/link-v2.1.4...link-v2.2.0) (2026-12-02)


### Features

* work off open issues (elements, forms, assignments, fixes) ([#1828](https://github.com/tada5hi/vuecs/issues/1828)) ([e4d5962](https://github.com/tada5hi/vuecs/commit/e4d596247ef563a69e6a037077cd4f5afed27672))

## [2.1.4](https://github.com/tada5hi/vuecs/compare/link-v2.1.3...link-v2.1.4) (2026-12-01)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 23 updates ([#1807](https://github.com/tada5hi/vuecs/issues/1807)) ([ff5207d](https://github.com/tada5hi/vuecs/commit/ff5207d5e36d2152e67908d26380d2e7fa349b91))

## [2.1.3](https://github.com/tada5hi/vuecs/compare/link-v2.1.2...link-v2.1.3) (2026-10-27)


### Bug Fixes

* **deps:** bump dependencies and allow @vueuse/core v15 ([aabaa13](https://github.com/tada5hi/vuecs/commit/aabaa13fc9cc89c1d417ef66732cf253bf6c5176))

## [2.1.2](https://github.com/tada5hi/vuecs/compare/link-v2.1.1...link-v2.1.2) (2026-09-21)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 25 updates ([#1732](https://github.com/tada5hi/vuecs/issues/1732)) ([ab59865](https://github.com/tada5hi/vuecs/commit/ab5986543397cbb9e5d9b2e4b7b52e450c4d6a17))

## [2.1.1](https://github.com/tada5hi/vuecs/compare/link-v2.1.0...link-v2.1.1) (2026-08-04)


### Bug Fixes

* nameable generic facade types ([#1704](https://github.com/tada5hi/vuecs/issues/1704)) + derived LinkProps ([#1705](https://github.com/tada5hi/vuecs/issues/1705)) ([#1709](https://github.com/tada5hi/vuecs/issues/1709)) ([9fc508d](https://github.com/tada5hi/vuecs/commit/9fc508d75a4492ed81d3100f2bcb16ea2ca05f3f))

## [2.1.0](https://github.com/tada5hi/vuecs/compare/link-v2.0.3...link-v2.1.0) (2026-07-29)


### Features

* adaptive on-* tokens, colorBlindSafePalette, package sideEffects ([#1681](https://github.com/tada5hi/vuecs/issues/1681)) ([a606693](https://github.com/tada5hi/vuecs/commit/a606693fdd88daf7b795a43756bf47acc54e2457))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 20 updates ([#1693](https://github.com/tada5hi/vuecs/issues/1693)) ([d3f81c7](https://github.com/tada5hi/vuecs/commit/d3f81c752f5a7af058942b0c91fe2eef056fd18b))

## [2.0.3](https://github.com/tada5hi/vuecs/compare/link-v2.0.2...link-v2.0.3) (2026-07-01)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1674](https://github.com/tada5hi/vuecs/issues/1674)) ([f6a6955](https://github.com/tada5hi/vuecs/commit/f6a695597a7e4aeee7a6365af7997376efc37d4c))

## [2.0.2](https://github.com/tada5hi/vuecs/compare/link-v2.0.1...link-v2.0.2) (2026-06-23)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 12 updates ([#1639](https://github.com/tada5hi/vuecs/issues/1639)) ([4a8386c](https://github.com/tada5hi/vuecs/commit/4a8386c855b8af460f1f2a8228eb464c502ee242))
* restore build and tests under vue 3.5.38 / reka-ui 2.10.0 bump ([#1646](https://github.com/tada5hi/vuecs/issues/1646)) ([d490404](https://github.com/tada5hi/vuecs/commit/d490404d152172b454c70475dfa996d6d445c84f))

## [2.0.1](https://github.com/tada5hi/vuecs/compare/link-v2.0.0...link-v2.0.1) (2026-06-02)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1604](https://github.com/tada5hi/vuecs/issues/1604)) ([aa834bb](https://github.com/tada5hi/vuecs/commit/aa834bb90e29d9adbc43aa784ccf6e2fd958c048))

## [2.0.0](https://github.com/tada5hi/vuecs/compare/link-v1.0.1...link-v2.0.0) (2026-05-20)


### ⚠ BREAKING CHANGES

* VCFormSelect's themeClass.root slot is renamed to themeClass.trigger to reflect the new compound DOM. Consumers passing themeClass={ root: ... } need to migrate to themeClass={ trigger: ... }.
* Replace hardcoded Tailwind palette classes across theme packages with a CSS-variable design-token layer
* change architecture

### Features

* add VitePress docs site, switch to Apache 2.0, fix library bugs ([#1512](https://github.com/tada5hi/vuecs/issues/1512)) ([9892980](https://github.com/tada5hi/vuecs/commit/989298063a1184921498e8d5932fa6c95e6abd07))
* export per-component &lt;Name&gt;Props types across all packages ([#1523](https://github.com/tada5hi/vuecs/issues/1523)) ([47d43de](https://github.com/tada5hi/vuecs/commit/47d43de5dd15b41a19db4030bcfb52e91374c17a))
* migrate VCFormSelect to Reka Select primitives, theme VCFormSelectSearch ([#1527](https://github.com/tada5hi/vuecs/issues/1527)) ([7e10319](https://github.com/tada5hi/vuecs/commit/7e10319bfe6e881382e3e6f999e378ee4900a33b))
* rename @vuecs/form-controls → @vuecs/forms, migrate to Reka pri… ([#1522](https://github.com/tada5hi/vuecs/issues/1522)) ([b633851](https://github.com/tada5hi/vuecs/commit/b633851eadf022facdcd59ee933b5f2031d83b72))
* replace store system with theme resolution engine ([#1492](https://github.com/tada5hi/vuecs/issues/1492)) ([7d586b3](https://github.com/tada5hi/vuecs/commit/7d586b3707d5210970ce0138985e3cc8210264cf))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 14 updates ([#1528](https://github.com/tada5hi/vuecs/issues/1528)) ([68d5e3b](https://github.com/tada5hi/vuecs/commit/68d5e3bbbe53d0c7f4999a989272fd93f886e0e1))
* **deps:** bump the minorandpatch group across 1 directory with 17 updates ([#1558](https://github.com/tada5hi/vuecs/issues/1558)) ([eae87f0](https://github.com/tada5hi/vuecs/commit/eae87f0ac750f521f2d604823c7dfaffcbb680a2))
* pre-release audit batch (items 1-19) ([#1578](https://github.com/tada5hi/vuecs/issues/1578)) ([ee21e19](https://github.com/tada5hi/vuecs/commit/ee21e1958712fccdaac695ff4e3d8f79adc4a297))

## [1.0.1](https://github.com/tada5hi/vuecs/compare/link-v1.0.0...link-v1.0.1) (2026-02-18)


### Bug Fixes

* **deps:** bump (dev-)dependencies ([31acd65](https://github.com/tada5hi/vuecs/commit/31acd654d3c14eeba8edae6d889c5c3c48b85f63))

## 1.0.0 (2023-12-19)


### Features

* enable link to keep current query state ([4f33d18](https://github.com/tada5hi/vuecs/commit/4f33d18b9dcf5701f38ece5532b185312ebffc2c))


### Bug Fixes

* build pipeline ([f47eb86](https://github.com/tada5hi/vuecs/commit/f47eb86e8e883c9cdc720dea35a77c1b002c385a))
* minor enhancement for route interaction ([ab616a3](https://github.com/tada5hi/vuecs/commit/ab616a3c73c9931c523a553eff32cdc299fb2c74))
* remove copyright & trigger release ([d23f8af](https://github.com/tada5hi/vuecs/commit/d23f8afe5f3f00201017925bbd0c0e8d421aae99))
* remove vue-router from package ([6e74c00](https://github.com/tada5hi/vuecs/commit/6e74c00afcaf08fb457152ec9bfbcf580ebb463a))
