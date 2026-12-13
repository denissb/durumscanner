import { config as baseConfig } from "@tamagui/config";
import { createTamagui } from "tamagui";

const config = createTamagui({
  ...baseConfig,
  defaultTheme: "dark",
  themeClassNameOnRoot: false,
  // Web-first typography: the web app loads the Inter @font-face CSS and the
  // expo app registers Inter via `useFonts` — both keyed off this shared config.
  fonts: {
    ...baseConfig.fonts,
    body: {
      ...baseConfig.fonts.body,
      family: "Inter",
    },
    heading: {
      ...baseConfig.fonts.heading,
      family: "Inter",
    },
  },
  settings: {
    ...baseConfig.settings,
    // keep the fixed dark theme; don't auto-switch with system preference
    shouldAddPrefersColorThemes: false,
  },
});

export type AppConfig = typeof config;

declare module "tamagui" {
  // overrides TamaguiCustomConfig so your custom types
  // work everywhere you import `tamagui`
  interface TamaguiCustomConfig extends AppConfig {}
}

export default config;