import { Hono } from "hono";

/**
 * API du défi. Toutes les routes sont sous /api.
 * Le type `AppType` est importé par le client (src/api.ts) : appels typés de bout en bout.
 */
export const app = new Hono()
  .basePath("/api")
  .get("/health", (c) => c.json({ ok: true }))
  .get("/hello", (c) => {
    const name = c.req.query("name")?.trim() || "Nuit de l'Info";
    return c.json({ message: `Bonjour, ${name} !` });
  });

export type AppType = typeof app;
