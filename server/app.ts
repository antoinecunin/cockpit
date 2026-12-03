import { Hono } from "hono";

/** API du site. Toutes les routes sont sous /api. */
export const app = new Hono().basePath("/api").get("/health", (c) => c.json({ ok: true }));
