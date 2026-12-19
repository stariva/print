import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
await build({
  root,
  configFile: false,
  envPrefix: "PUBLIC_",
  base: "/print-widget/",
  plugins: [tailwind()],
  build: {
    outDir: "../web/public/print-widget",
    emptyOutDir: true,
    rollupOptions: {
      input: root + "src/widget.tsx",
      output: {
        entryFileNames: "widget.js",
        assetFileNames: (asset) =>
          asset.names[0]?.endsWith(".css")
            ? "widget.css"
            : "assets/[name]-[hash][extname]",
      },
    },
  },
});
