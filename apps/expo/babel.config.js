module.exports = function (api) {
  api.cache(true);

  // Env vars inlined at bundle time. Do NOT glob all env vars — that stomps
  // on Expo's internal process.env.EXPO_OS.
  const include = ["API_BASE_URL", "API_KEY", "GOOGLE_WEB_MAPS_API_KEY", "EMBEDDED_API"];

  // EMBEDDED_API=true bakes the backend's Google Places key into the bundle so
  // the app can run the Places logic in-process on a real device (no deployed
  // backend). The key must NOT ship in normal builds, so it is only inlined
  // when the flag is on. NOTE: Babel config is cached per Metro process —
  // toggle EMBEDDED_API with a fresh `expo start` / `expo run:android`.
  if (process.env.EMBEDDED_API === "true") {
    include.push("GOOGLE_MAPS_API_KEY");
  }

  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "transform-inline-environment-variables",
        { include },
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