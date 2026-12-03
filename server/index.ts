import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { app as api } from "./app";

/**
 * Serveur Node : l'API, plus (une fois construit) le site statique de dist/client.
 * En développement, Vite sert le site et redirige /api vers ce serveur (port 8787).
 */
const port = Number(process.env.PORT ?? 8787);

const server = new Hono();
server.route("/", api);
server.use("/*", serveStatic({ root: "./dist/client" }));
// application à page unique : toute autre URL renvoie index.html
server.get("*", serveStatic({ path: "./dist/client/index.html" }));

serve({ fetch: server.fetch, port }, (info) => {
  process.stdout.write(`Serveur prêt : http://localhost:${info.port}\n`);
});
