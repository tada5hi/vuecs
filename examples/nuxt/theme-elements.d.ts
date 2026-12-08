/*
 * The tailwind theme (aliased to its source in nuxt.config.ts) styles every
 * vuecs component package, but its source declares no dependency on them —
 * each package augments `ThemeElements` itself. Load every augmentation so
 * the theme type-checks here, including packages no page of this app imports.
 */

import type {} from '@vuecs/assignments';
import type {} from '@vuecs/button';
import type {} from '@vuecs/countdown';
import type {} from '@vuecs/elements';
import type {} from '@vuecs/filters';
import type {} from '@vuecs/forms';
import type {} from '@vuecs/gravatar';
import type {} from '@vuecs/list';
import type {} from '@vuecs/navigation';
import type {} from '@vuecs/overlays';
import type {} from '@vuecs/pagination';
import type {} from '@vuecs/placeholder';
import type {} from '@vuecs/table';
import type {} from '@vuecs/table-card';
import type {} from '@vuecs/timeago';
import type {} from '@vuecs/tree';

export {};
