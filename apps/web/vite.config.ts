import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
  define: {
    // Expose a __DEV__-style flag for parity with the React Native app.
    __DEV__: JSON.stringify(process.env.NODE_ENV !== "production"),
  },
});