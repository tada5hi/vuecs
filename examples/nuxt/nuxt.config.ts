// https://nuxt.com/docs/api/nuxt-config

import { defineNuxtConfig } from 'nuxt/config';
import { createResolver } from 'nuxt/kit';
import tailwindcss from '@tailwindcss/vite';

const { resolve } = createResolver(import.meta.url);

export default defineNuxtConfig({
    css: [
        resolve('assets/css/tailwind.css'),
    ],
    alias: {
        '@vuecs/assignments': resolve('../../packages/assignments/src'),
        '@vuecs/button': resolve('../../packages/button/src'),
        '@vuecs/countdown': resolve('../../packages/countdown/src'),
        '@vuecs/core': resolve('../../packages/core/src'),
        // design-system is resolved via the workspace symlink so that
        // subpath exports (`@vuecs/design/index.css`) work.
        '@vuecs/elements': resolve('../../packages/elements/src'),
        '@vuecs/filters': resolve('../../packages/filters/src'),
        '@vuecs/forms': resolve('../../packages/forms/src'),
        '@vuecs/gravatar': resolve('../../packages/gravatar/src'),
        '@vuecs/icon': resolve('../../packages/icon/src'),
        '@vuecs/list': resolve('../../packages/list/src'),
        '@vuecs/link': resolve('../../packages/link/src'),
        '@vuecs/locale': resolve('../../packages/locale/src'),
        '@vuecs/navigation': resolve('../../packages/navigation/src'),
        '@vuecs/overlays': resolve('../../packages/overlays/src'),
        '@vuecs/pagination': resolve('../../packages/pagination/src'),
        '@vuecs/placeholder': resolve('../../packages/placeholder/src'),
        '@vuecs/table': resolve('../../packages/table/src'),
        '@vuecs/table-card': resolve('../../packages/table-card/src'),
        '@vuecs/theme-tailwind': resolve('../../themes/tailwind/src'),
        '@vuecs/icons-font-awesome': resolve('../../icons/font-awesome/src'),
        '@vuecs/icons-lucide': resolve('../../icons/lucide/src'),
        '@vuecs/timeago': resolve('../../packages/timeago/src'),
        '@vuecs/tree': resolve('../../packages/tree/src'),
    },
    modules: [
        resolve('../../packages/nuxt/src/module'),
    ],
    typescript: { typeCheck: 'dev' },
    vite: { plugins: [tailwindcss()] },
    vuecs: {
        // Tokens are auto-injected by @vuecs/nuxt; we already import @vuecs/design
        // manually inside assets/css/tailwind.css so @theme sees it in-order.
        injectTokens: false,
    },
});
