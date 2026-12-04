import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { app } from "./app";

/**
 * Serveur Node : l'API, la version terminal, plus (une fois construit) le site statique de dist/client.
 * En développement, Vite sert le site et redirige /api vers ce serveur (port 8787).
 */
const port = Number(process.env.PORT ?? 8787);

const server = new Hono();
// curl s'arrête là : il reçoit le site en texte, à la même adresse que le navigateur
server.route("/", app);
// comme dans vercel.json : le nom d'un fichier de /assets change avec son contenu
server.use("/assets/*", async (c, next) => {
  await next();
  if (c.res.ok) c.header("Cache-Control", "public, max-age=31536000, immutable");
});
server.use("/*", serveStatic({ root: "./dist/client" }));
server.all("/assets/*", (c) => c.notFound());
// application à page unique : toute autre URL renvoie index.html
server.get("*", serveStatic({ path: "./dist/client/index.html" }));

serve({ fetch: server.fetch, port }, (info) => {
  process.stdout.write(`Serveur prêt : http://localhost:${info.port}\n`);
});
