import { Hono } from "hono";
import { terminal } from "./terminal";

/** L'API du site, sous /api, et la version terminal, à la même adresse que le site. */
export const app = new Hono().use(terminal).get("/api/health", (c) => c.json({ ok: true }));
