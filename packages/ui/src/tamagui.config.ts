import { config as baseConfig } from "@tamagui/config";
import { createTamagui } from "tamagui";

const config = createTamagui({
  ...baseConfig,
  defaultTheme: "dark",
  themeClassNameOnRoot: false,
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