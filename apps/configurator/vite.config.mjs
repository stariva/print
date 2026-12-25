import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { api } from "./api.mjs";

function install(server) {
  server.middlewares.use(api);
}
export default defineConfig({
  envPrefix: "PUBLIC_",
  plugins: [
    tailwindcss(),
    {
      name: "orders",
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
