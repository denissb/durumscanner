module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      // Only inline the env vars we actually need at runtime.
      // Do NOT glob all env vars — that stomps on Expo's internal process.env.EXPO_OS.
      [
        "transform-inline-environment-variables",
        {
          include: ["API_BASE_URL", "API_KEY", "GOOGLE_WEB_MAPS_API_KEY"],
        },
      ],
      // NOTE: this is optional, you don't *need* the compiler
      [
        "@tamagui/babel-plugin",
        {
          components: ["tamagui"],
          config: "../../packages/ui/src/tamagui.config.ts",
          logTimings: true,
        },
      ],
    ],
  };
};