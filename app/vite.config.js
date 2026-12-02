import { defineConfig } from "vite";
import { sveltekit } from "@sveltejs/kit/vite";
import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import process from "node:process";
const host = process.env.TAURI_DEV_HOST;

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // Tauri has no Node.js server for SSR: adapter-static, falling back to
  // index.html, makes it a single-page app.
  // See https://svelte.dev/docs/kit/single-page-apps and
  // https://v2.tauri.app/start/frontend/sveltekit/
  plugins: [
    sveltekit({
      adapter: adapter({ fallback: "index.html" }),
      preprocess: vitePreprocess(),
      // In development each component's styles go with its code: served as
      // separate files, some came back as the component's whole source
      // instead (a page without its styles). Builds keep them separate.
      compilerOptions: command === "serve" ? { css: "injected" } : undefined,
    }),
  ],

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || "127.0.0.1",
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    // The app's commands for the page in a browser (npm run web).
    proxy: { "/__ipc": "http://127.0.0.1:1422" },
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
