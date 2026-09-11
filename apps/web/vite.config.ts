import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Library code (Tamagui et al.) reads process.env.* flags at runtime.
  // Vite only auto-defines process.env.NODE_ENV, so shim the rest to avoid
  // "process is not defined" in the browser. Applied to source files (define)
  // AND pre-bundled dependencies (optimizeDeps.esbuildOptions.define).
  const processShim = {
    "process.env": JSON.stringify({
      NODE_ENV: mode === "production" ? "production" : "development",
      TAMAGUI_DISABLE_MISSING_TOKEN_LOG: "1",
    }),
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
    },
    define: processShim,
    optimizeDeps: {
      esbuildOptions: {
        define: processShim,
      },
    },
  };
});