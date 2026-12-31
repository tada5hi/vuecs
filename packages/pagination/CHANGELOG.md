# Changelog

## [3.0.3](https://github.com/tada5hi/vuecs/compare/pagination-v3.0.2...pagination-v3.0.3) (2026-12-31)


### Bug Fixes

* **deps:** bump all dependencies to their latest versions ([3e03322](https://github.com/tada5hi/vuecs/commit/3e03322de1ad2707089367072b2d4bdc42d8b82b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/filters bumped from ^0.2.2 to ^0.2.3
    * @vuecs/icon bumped from ^1.1.4 to ^1.1.5
  * peerDependencies
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/icon bumped from ^1.1.4 to ^1.1.5

## [3.0.2](https://github.com/tada5hi/vuecs/compare/pagination-v3.0.1...pagination-v3.0.2) (2026-12-14)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/filters bumped from ^0.2.1 to ^0.2.2

## [3.0.1](https://github.com/tada5hi/vuecs/compare/pagination-v3.0.0...pagination-v3.0.1) (2026-12-08)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0
    * @vuecs/filters bumped from ^0.2.0 to ^0.2.1
  * peerDependencies
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0

## [3.0.0](https://github.com/tada5hi/vuecs/compare/pagination-v2.4.1...pagination-v3.0.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* FilterState.set/unset/reset return a Promise; FilterStore is now an alias of @vuecs/core KeyValueStore.

### Features

* adopt reka-ui 2.12 features ([#1852](https://github.com/tada5hi/vuecs/issues/1852)) ([6372ea6](https://github.com/tada5hi/vuecs/commit/6372ea6f461f2bfb0536d4d945ee199c1a22552c))
* **pagination:** add usePaginationState over a store ([#1850](https://github.com/tada5hi/vuecs/issues/1850)) ([82eed61](https://github.com/tada5hi/vuecs/commit/82eed61acfb5a2cbda7b0e33c8473cba97d1e6c0))
* share a typed KeyValueStore across filters, table and pagination ([#1859](https://github.com/tada5hi/vuecs/issues/1859)) ([dfc2a1b](https://github.com/tada5hi/vuecs/commit/dfc2a1b91722984df2ee054cda6d68a2798b2632))


### Bug Fixes

* guard dev-only warnings with isDevEnvironment() ([#1860](https://github.com/tada5hi/vuecs/issues/1860)) ([eddf834](https://github.com/tada5hi/vuecs/commit/eddf834898dc1fdf7ab760f9255ce0c9dd827cb9)), closes [#1856](https://github.com/tada5hi/vuecs/issues/1856)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0
    * @vuecs/filters bumped from ^0.1.3 to ^0.2.0
  * peerDependencies
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0

## [2.4.1](https://github.com/tada5hi/vuecs/compare/pagination-v2.4.0...pagination-v2.4.1) (2026-12-01)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1
  * peerDependencies
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1

## [2.4.0](https://github.com/tada5hi/vuecs/compare/pagination-v2.3.0...pagination-v2.4.0) (2026-12-01)


### Features

* adopt reka-ui 2.12 features and bridge Config translations ([#1812](https://github.com/tada5hi/vuecs/issues/1812)) ([6e91096](https://github.com/tada5hi/vuecs/commit/6e91096d1d45a13bde1eef471df79732c227268c))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 23 updates ([#1807](https://github.com/tada5hi/vuecs/issues/1807)) ([ff5207d](https://github.com/tada5hi/vuecs/commit/ff5207d5e36d2152e67908d26380d2e7fa349b91))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/icon bumped from ^1.1.3 to ^1.1.4
  * peerDependencies
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/icon bumped from ^1.1.3 to ^1.1.4

## [2.3.0](https://github.com/tada5hi/vuecs/compare/pagination-v2.2.3...pagination-v2.3.0) (2026-11-30)


### Features

* locale supported list, pagination aria-labels and tailwind theme fixes ([#1798](https://github.com/tada5hi/vuecs/issues/1798)) ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c)), closes [#1792](https://github.com/tada5hi/vuecs/issues/1792) [#1795](https://github.com/tada5hi/vuecs/issues/1795) [#1797](https://github.com/tada5hi/vuecs/issues/1797) [#1794](https://github.com/tada5hi/vuecs/issues/1794) [#1793](https://github.com/tada5hi/vuecs/issues/1793)
* **locale:** restrict auto-detected locales to a supported list ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c))
* **pagination:** localizable aria-labels for edge and page buttons ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c))
* **theme-tailwind:** style the date-range layout without forms/style.css ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c))


### Bug Fixes

* **theme-tailwind:** add cursor and disabled cue to segmented radio ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c))
* **theme-tailwind:** center the narrowed empty-state description ([c753886](https://github.com/tada5hi/vuecs/commit/c753886e51fdfcb56bbb2673f0bf6b4985d5490c))

## [2.2.3](https://github.com/tada5hi/vuecs/compare/pagination-v2.2.2...pagination-v2.2.3) (2026-11-11)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/icon bumped from ^1.1.2 to ^1.1.3
  * peerDependencies
    * @vuecs/icon bumped from ^1.1.2 to ^1.1.3

## [2.2.2](https://github.com/tada5hi/vuecs/compare/pagination-v2.2.1...pagination-v2.2.2) (2026-10-27)


### Bug Fixes

* **deps:** bump dependencies and allow @vueuse/core v15 ([aabaa13](https://github.com/tada5hi/vuecs/commit/aabaa13fc9cc89c1d417ef66732cf253bf6c5176))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.6.0 to ^3.6.1
    * @vuecs/icon bumped from ^1.1.1 to ^1.1.2
  * peerDependencies
    * @vuecs/core bumped from ^3.6.0 to ^3.6.1
    * @vuecs/icon bumped from ^1.1.1 to ^1.1.2

## [2.2.1](https://github.com/tada5hi/vuecs/compare/pagination-v2.2.0...pagination-v2.2.1) (2026-09-21)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 25 updates ([#1732](https://github.com/tada5hi/vuecs/issues/1732)) ([ab59865](https://github.com/tada5hi/vuecs/commit/ab5986543397cbb9e5d9b2e4b7b52e450c4d6a17))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.5.0 to ^3.6.0
    * @vuecs/icon bumped from ^1.1.0 to ^1.1.1
  * peerDependencies
    * @vuecs/core bumped from ^3.5.0 to ^3.6.0
    * @vuecs/icon bumped from ^1.1.0 to ^1.1.1

## [2.2.0](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.7...pagination-v2.2.0) (2026-07-29)


### Features

* adaptive on-* tokens, colorBlindSafePalette, package sideEffects ([#1681](https://github.com/tada5hi/vuecs/issues/1681)) ([a606693](https://github.com/tada5hi/vuecs/commit/a606693fdd88daf7b795a43756bf47acc54e2457))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 20 updates ([#1693](https://github.com/tada5hi/vuecs/issues/1693)) ([d3f81c7](https://github.com/tada5hi/vuecs/commit/d3f81c752f5a7af058942b0c91fe2eef056fd18b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.4.0 to ^3.5.0
    * @vuecs/icon bumped from ^1.0.3 to ^1.1.0
  * peerDependencies
    * @vuecs/core bumped from ^3.4.0 to ^3.5.0
    * @vuecs/icon bumped from ^1.0.3 to ^1.1.0

## [2.1.7](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.6...pagination-v2.1.7) (2026-07-01)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1674](https://github.com/tada5hi/vuecs/issues/1674)) ([f6a6955](https://github.com/tada5hi/vuecs/commit/f6a695597a7e4aeee7a6365af7997376efc37d4c))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.3.0 to ^3.4.0
    * @vuecs/icon bumped from ^1.0.2 to ^1.0.3
  * peerDependencies
    * @vuecs/core bumped from ^3.3.0 to ^3.4.0
    * @vuecs/icon bumped from ^1.0.2 to ^1.0.3

## [2.1.6](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.5...pagination-v2.1.6) (2026-06-26)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.2 to ^3.3.0
  * peerDependencies
    * @vuecs/core bumped from ^3.2.2 to ^3.3.0

## [2.1.5](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.4...pagination-v2.1.5) (2026-06-23)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.1 to ^3.2.2
  * peerDependencies
    * @vuecs/core bumped from ^3.2.1 to ^3.2.2

## [2.1.4](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.3...pagination-v2.1.4) (2026-06-23)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 12 updates ([#1639](https://github.com/tada5hi/vuecs/issues/1639)) ([4a8386c](https://github.com/tada5hi/vuecs/commit/4a8386c855b8af460f1f2a8228eb464c502ee242))
* restore build and tests under vue 3.5.38 / reka-ui 2.10.0 bump ([#1646](https://github.com/tada5hi/vuecs/issues/1646)) ([d490404](https://github.com/tada5hi/vuecs/commit/d490404d152172b454c70475dfa996d6d445c84f))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.2.0 to ^3.2.1
    * @vuecs/icon bumped from ^1.0.1 to ^1.0.2
  * peerDependencies
    * @vuecs/core bumped from ^3.2.0 to ^3.2.1
    * @vuecs/icon bumped from ^1.0.1 to ^1.0.2

## [2.1.3](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.2...pagination-v2.1.3) (2026-06-08)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.2 to ^3.2.0
  * peerDependencies
    * @vuecs/core bumped from ^3.1.2 to ^3.2.0

## [2.1.2](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.1...pagination-v2.1.2) (2026-06-08)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 14 updates ([#1616](https://github.com/tada5hi/vuecs/issues/1616)) ([cce3b23](https://github.com/tada5hi/vuecs/commit/cce3b2350619a4e6e30ca6c0d5fae4ca3d24d810))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.1 to ^3.1.2
  * peerDependencies
    * @vuecs/core bumped from ^3.1.1 to ^3.1.2

## [2.1.1](https://github.com/tada5hi/vuecs/compare/pagination-v2.1.0...pagination-v2.1.1) (2026-06-02)


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 8 updates ([#1604](https://github.com/tada5hi/vuecs/issues/1604)) ([aa834bb](https://github.com/tada5hi/vuecs/commit/aa834bb90e29d9adbc43aa784ccf6e2fd958c048))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.1.0 to ^3.1.1
    * @vuecs/icon bumped from ^1.0.0 to ^1.0.1
  * peerDependencies
    * @vuecs/core bumped from ^3.1.0 to ^3.1.1
    * @vuecs/icon bumped from ^1.0.0 to ^1.0.1

## [2.1.0](https://github.com/tada5hi/vuecs/compare/pagination-v2.0.0...pagination-v2.1.0) (2026-05-25)


### Features

* **pagination:** smart icon/text fallback + hide edge controls at boundaries ([#1593](https://github.com/tada5hi/vuecs/issues/1593)) ([560158d](https://github.com/tada5hi/vuecs/commit/560158d822782e5b7d0c45a59e0c2939d9cea3da))


### Bug Fixes

* **pagination:** switch to native slot fallback, fix limit doc ([8ae5cba](https://github.com/tada5hi/vuecs/commit/8ae5cbab0762e6e5d0217f46964761e3c01691b9))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^3.0.0 to ^3.1.0
  * peerDependencies
    * @vuecs/core bumped from ^3.0.0 to ^3.1.0

## [2.0.0](https://github.com/tada5hi/vuecs/compare/pagination-v1.3.1...pagination-v2.0.0) (2026-05-20)


### ⚠ BREAKING CHANGES

* Replace hardcoded Tailwind palette classes across theme packages with a CSS-variable design-token layer
* Replace hardcoded Tailwind palette classes across theme packages with a CSS-variable design-token layer
* Public api changed
* change architecture

### Features

* add VitePress docs site, switch to Apache 2.0, fix library bugs ([#1512](https://github.com/tada5hi/vuecs/issues/1512)) ([9892980](https://github.com/tada5hi/vuecs/commit/989298063a1184921498e8d5932fa6c95e6abd07))
* **core:** add global behavioral defaults system ([#1507](https://github.com/tada5hi/vuecs/issues/1507)) ([b52f4e5](https://github.com/tada5hi/vuecs/commit/b52f4e5a360d2804279465ada37f3ce6522d37b4))
* **core:** add structured variant system and classes sub-object ([#1497](https://github.com/tada5hi/vuecs/issues/1497)) ([529a5bf](https://github.com/tada5hi/vuecs/commit/529a5bf2afff6874a4b952db5b2c9a4a67d72dae))
* **core:** type-safe theme slots via ThemeElements declaration merging ([#1496](https://github.com/tada5hi/vuecs/issues/1496)) ([f0571c6](https://github.com/tada5hi/vuecs/commit/f0571c69416b1322bb071bb6b3d8f2f65f723885))
* demo/playground split, stepper context, structural-CSS color is… ([#1533](https://github.com/tada5hi/vuecs/issues/1533)) ([4f3b053](https://github.com/tada5hi/vuecs/commit/4f3b0532c5bf334f5d50dd56c0d18d9eb2447fc7))
* design-token layer + runtime palette switcher + Nuxt module ([#1508](https://github.com/tada5hi/vuecs/issues/1508)) ([398fb85](https://github.com/tada5hi/vuecs/commit/398fb8555b4ed16b87c3d2703bfed67e31af38fc))
* drop meta prop in favor of v-bind spread ([e188248](https://github.com/tada5hi/vuecs/commit/e188248691c0c7427c7e433441ab95ef435a97ce))
* export per-component &lt;Name&gt;Props types across all packages ([#1523](https://github.com/tada5hi/vuecs/issues/1523)) ([47d43de](https://github.com/tada5hi/vuecs/commit/47d43de5dd15b41a19db4030bcfb52e91374c17a))
* introduce @vuecs/icon + Iconify presets ([#1524](https://github.com/tada5hi/vuecs/issues/1524)) ([8a13f5d](https://github.com/tada5hi/vuecs/commit/8a13f5dc7898b6ed175ab679b0cdfd716cf513a6))
* **pagination:** swap internals to reka-ui primitives ([0a6ef55](https://github.com/tada5hi/vuecs/commit/0a6ef55ff7e980cec320e33c368516d90b5a2b4d))
* rename @vuecs/form-controls → @vuecs/forms, migrate to Reka pri… ([#1522](https://github.com/tada5hi/vuecs/issues/1522)) ([b633851](https://github.com/tada5hi/vuecs/commit/b633851eadf022facdcd59ee933b5f2031d83b72))
* replace store system with theme resolution engine ([#1492](https://github.com/tada5hi/vuecs/issues/1492)) ([7d586b3](https://github.com/tada5hi/vuecs/commit/7d586b3707d5210970ce0138985e3cc8210264cf))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 14 updates ([#1528](https://github.com/tada5hi/vuecs/issues/1528)) ([68d5e3b](https://github.com/tada5hi/vuecs/commit/68d5e3bbbe53d0c7f4999a989272fd93f886e0e1))
* **deps:** bump the minorandpatch group across 1 directory with 17 updates ([#1558](https://github.com/tada5hi/vuecs/issues/1558)) ([eae87f0](https://github.com/tada5hi/vuecs/commit/eae87f0ac750f521f2d604823c7dfaffcbb680a2))
* pre-release audit batch (items 1-19) ([#1578](https://github.com/tada5hi/vuecs/issues/1578)) ([ee21e19](https://github.com/tada5hi/vuecs/commit/ee21e1958712fccdaac695ff4e3d8f79adc4a297))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^2.0.0 to ^3.0.0
    * @vuecs/icon bumped from ^0.0.0 to ^1.0.0
  * peerDependencies
    * @vuecs/core bumped from ^2.0.0 to ^3.0.0
    * @vuecs/icon bumped from ^0.0.0 to ^1.0.0

## [1.3.1](https://github.com/tada5hi/vuecs/compare/pagination-v1.3.0...pagination-v1.3.1) (2026-02-18)


### Bug Fixes

* **deps:** bump (dev-)dependencies ([31acd65](https://github.com/tada5hi/vuecs/commit/31acd654d3c14eeba8edae6d889c5c3c48b85f63))

## [1.3.0](https://github.com/tada5hi/vuecs/compare/pagination-v1.2.0...pagination-v1.3.0) (2024-10-23)


### Features

* **pagination:** jump button for first & last page ([528a7be](https://github.com/tada5hi/vuecs/commit/528a7be78d3a8e9fa6e26814184d62d32a994a6f))

## [1.2.0](https://github.com/tada5hi/vuecs/compare/pagination-v1.1.1...pagination-v1.2.0) (2024-10-16)


### Features

* css preset for list-controls ([3e7e698](https://github.com/tada5hi/vuecs/commit/3e7e698d515f0c37f811964c72222c8c14e1183c))
* custom css classes for pagination package ([32f13d2](https://github.com/tada5hi/vuecs/commit/32f13d2a9e39ae09f6d16f29cbd143f1f3118cd0))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^1.2.0 to ^2.0.0
  * peerDependencies
    * @vuecs/core bumped from ^1.2.0 to ^2.0.0

## [1.1.1](https://github.com/tada5hi/vuecs/compare/pagination-v1.1.0...pagination-v1.1.1) (2023-12-22)


### Bug Fixes

* core package on custom export path ([44d58fd](https://github.com/tada5hi/vuecs/commit/44d58fd3ca0584575bae5cfe6e833b5dafbf8379))
* fn to apply store manager options ([41836ea](https://github.com/tada5hi/vuecs/commit/41836eae3502b5c1854eacf801d2c64f08fcd650))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^1.1.0 to ^1.2.0
  * peerDependencies
    * @vuecs/core bumped from ^1.1.0 to ^1.2.0

## [1.1.0](https://github.com/tada5hi/vuecs/compare/pagination-v1.0.0...pagination-v1.1.0) (2023-12-21)


### Features

* refactor and enhanced component options management ([e5edb6d](https://github.com/tada5hi/vuecs/commit/e5edb6d354a44f242a952385db85e14c1b0be223))


### Bug Fixes

* options schema for component packages ([33751f8](https://github.com/tada5hi/vuecs/commit/33751f8a0295ef821063cb3243bfa2c08a010fad))
* typing for pagination package ([118229a](https://github.com/tada5hi/vuecs/commit/118229a338101896d85c0756a4516e0f08a08dd3))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^1.0.0 to ^1.1.0
  * peerDependencies
    * @vuecs/core bumped from ^1.0.0 to ^1.1.0

## 1.0.0 (2023-12-19)


### Features

* **pagination:** add default styling + provide utilities ([df7e4c5](https://github.com/tada5hi/vuecs/commit/df7e4c5b29417ea802c0cc049a67d96859ec4621))


### Bug Fixes

* remove copyright & trigger release ([d23f8af](https://github.com/tada5hi/vuecs/commit/d23f8afe5f3f00201017925bbd0c0e8d421aae99))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/core bumped from ^0.0.0 to ^1.0.0
  * peerDependencies
    * @vuecs/core bumped from ^0.0.0 to ^1.0.0
