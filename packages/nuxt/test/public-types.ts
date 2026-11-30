import type {
    ColorModeOptions,
    ColorPaletteOptions,
    CookieOptions,
    LocaleOptions,
    ModuleOptions,
} from '@vuecs/nuxt';

const cookie: CookieOptions = {};
const colorMode: ColorModeOptions = {};
const colorPalette: ColorPaletteOptions = {};
const locale: LocaleOptions = { supported: ['en', 'de'] };
const options: ModuleOptions = {
    cookie,
    colorMode,
    colorPalette,
    locale,
};

void options;
