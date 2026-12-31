# Changelog

## [0.2.3](https://github.com/tada5hi/vuecs/compare/filters-v0.2.2...filters-v0.2.3) (2026-12-31)


### Bug Fixes

* **deps:** bump all dependencies to their latest versions ([3e03322](https://github.com/tada5hi/vuecs/commit/3e03322de1ad2707089367072b2d4bdc42d8b82b))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.6.0 to ^1.7.0
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/forms bumped from ^5.11.0 to ^5.12.0
    * @vuecs/overlays bumped from ^1.6.0 to ^1.6.1
  * peerDependencies
    * @vuecs/button bumped from ^1.6.0 to ^1.7.0
    * @vuecs/core bumped from ^4.1.0 to ^4.2.0
    * @vuecs/forms bumped from ^5.11.0 to ^5.12.0
    * @vuecs/overlays bumped from ^1.6.0 to ^1.6.1

## [0.2.2](https://github.com/tada5hi/vuecs/compare/filters-v0.2.1...filters-v0.2.2) (2026-12-14)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.5.3 to ^1.6.0
    * @vuecs/forms bumped from ^5.10.0 to ^5.11.0
  * peerDependencies
    * @vuecs/button bumped from ^1.5.3 to ^1.6.0
    * @vuecs/forms bumped from ^5.10.0 to ^5.11.0

## [0.2.1](https://github.com/tada5hi/vuecs/compare/filters-v0.2.0...filters-v0.2.1) (2026-12-08)


### Features

* switch-row label slot, sort glyph slot prop, strict nuxt example type-check ([#1868](https://github.com/tada5hi/vuecs/issues/1868)) ([9e35f3d](https://github.com/tada5hi/vuecs/commit/9e35f3de5aa4bcddc1bc19012b6d035138049686))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.5.2 to ^1.5.3
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0
    * @vuecs/forms bumped from ^5.9.0 to ^5.10.0
    * @vuecs/overlays bumped from ^1.5.1 to ^1.6.0
  * peerDependencies
    * @vuecs/button bumped from ^1.5.2 to ^1.5.3
    * @vuecs/core bumped from ^4.0.0 to ^4.1.0
    * @vuecs/forms bumped from ^5.9.0 to ^5.10.0
    * @vuecs/overlays bumped from ^1.5.1 to ^1.6.0

## [0.2.0](https://github.com/tada5hi/vuecs/compare/filters-v0.1.3...filters-v0.2.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* FilterState.set/unset/reset return a Promise; FilterStore is now an alias of @vuecs/core KeyValueStore.

### Features

* **filters:** multiple selection for VCFilterChoice and VCFilterSelect ([#1851](https://github.com/tada5hi/vuecs/issues/1851)) ([ab2ab52](https://github.com/tada5hi/vuecs/commit/ab2ab52e7692176b9c88c11f2a28811b42b380bb))
* **pagination:** add usePaginationState over a store ([#1850](https://github.com/tada5hi/vuecs/issues/1850)) ([82eed61](https://github.com/tada5hi/vuecs/commit/82eed61acfb5a2cbda7b0e33c8473cba97d1e6c0))
* share a typed KeyValueStore across filters, table and pagination ([#1859](https://github.com/tada5hi/vuecs/issues/1859)) ([dfc2a1b](https://github.com/tada5hi/vuecs/commit/dfc2a1b91722984df2ee054cda6d68a2798b2632))


### Bug Fixes

* **deps:** bump the minorandpatch group with 5 updates ([#1847](https://github.com/tada5hi/vuecs/issues/1847)) ([7cde48a](https://github.com/tada5hi/vuecs/commit/7cde48adbbdedcd1b7dadc32dd33282ca66a5c39))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.5.1 to ^1.5.2
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0
    * @vuecs/forms bumped from ^5.8.0 to ^5.9.0
    * @vuecs/overlays bumped from ^1.5.0 to ^1.5.1
  * peerDependencies
    * @vuecs/button bumped from ^1.5.1 to ^1.5.2
    * @vuecs/core bumped from ^3.7.1 to ^4.0.0
    * @vuecs/forms bumped from ^5.8.0 to ^5.9.0
    * @vuecs/overlays bumped from ^1.5.0 to ^1.5.1

## [0.1.3](https://github.com/tada5hi/vuecs/compare/filters-v0.1.2...filters-v0.1.3) (2026-12-02)


### Features

* bind assignments search and offset, size form-section columns, type slot props ([#1838](https://github.com/tada5hi/vuecs/issues/1838)) ([ffc5e22](https://github.com/tada5hi/vuecs/commit/ffc5e224bbb02982100f1c787c666d975f052874)), closes [#1837](https://github.com/tada5hi/vuecs/issues/1837)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/forms bumped from ^5.7.0 to ^5.8.0
    * @vuecs/overlays bumped from ^1.4.1 to ^1.5.0
  * peerDependencies
    * @vuecs/forms bumped from ^5.7.0 to ^5.8.0
    * @vuecs/overlays bumped from ^1.4.1 to ^1.5.0

## [0.1.2](https://github.com/tada5hi/vuecs/compare/filters-v0.1.1...filters-v0.1.2) (2026-12-02)


### Features

* work off open issues (elements, forms, assignments, fixes) ([#1828](https://github.com/tada5hi/vuecs/issues/1828)) ([e4d5962](https://github.com/tada5hi/vuecs/commit/e4d596247ef563a69e6a037077cd4f5afed27672))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/forms bumped from ^5.6.1 to ^5.7.0
  * peerDependencies
    * @vuecs/forms bumped from ^5.6.1 to ^5.7.0

## [0.1.1](https://github.com/tada5hi/vuecs/compare/filters-v0.1.0...filters-v0.1.1) (2026-12-01)


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.5.0 to ^1.5.1
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1
    * @vuecs/forms bumped from ^5.6.0 to ^5.6.1
    * @vuecs/overlays bumped from ^1.4.0 to ^1.4.1
  * peerDependencies
    * @vuecs/button bumped from ^1.5.0 to ^1.5.1
    * @vuecs/core bumped from ^3.7.0 to ^3.7.1
    * @vuecs/forms bumped from ^5.6.0 to ^5.6.1
    * @vuecs/overlays bumped from ^1.4.0 to ^1.4.1

## 0.1.0 (2026-12-01)


### Features

* add @vuecs/filters, VCDrawer and table sort state ([#1804](https://github.com/tada5hi/vuecs/issues/1804)) ([a26ea67](https://github.com/tada5hi/vuecs/commit/a26ea6750ac89fc48d74f35335270811d6586737))


### Bug Fixes

* **deps:** bump the minorandpatch group across 1 directory with 23 updates ([#1807](https://github.com/tada5hi/vuecs/issues/1807)) ([ff5207d](https://github.com/tada5hi/vuecs/commit/ff5207d5e36d2152e67908d26380d2e7fa349b91))


### Dependencies

* The following workspace dependencies were updated
  * devDependencies
    * @vuecs/button bumped from ^1.4.4 to ^1.5.0
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/forms bumped from ^5.5.0 to ^5.6.0
    * @vuecs/overlays bumped from ^1.3.2 to ^1.4.0
  * peerDependencies
    * @vuecs/button bumped from ^1.4.4 to ^1.5.0
    * @vuecs/core bumped from ^3.6.1 to ^3.7.0
    * @vuecs/forms bumped from ^5.5.0 to ^5.6.0
    * @vuecs/overlays bumped from ^1.3.2 to ^1.4.0
