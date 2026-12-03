import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  // en dev, /api est servi par le serveur Hono (pnpm dev lance les deux)
  server: { port: 5173, proxy: { "/api": "http://localhost:8787" } },
  build: { outDir: "dist/client" },
});
