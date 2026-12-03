import { hc } from "hono/client";
import type { AppType } from "../server/app";

/** Client typé de l'API : `api.api.hello.$get({ query: { name } })`. */
export const api = hc<AppType>("/");
