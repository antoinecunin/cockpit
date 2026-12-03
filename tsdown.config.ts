import { defineConfig } from "tsdown";

// Construit le serveur Node (dist/server/index.js) ; les dépendances restent externes.
export default defineConfig({
  // index : serveur complet ; app : API seule, pour Vercel (api/index.js)
  entry: ["server/index.ts", "server/app.ts"],
  outDir: "dist/server",
  platform: "node",
  format: "esm",
  fixedExtension: false,
  hash: false,
  clean: true,
});
