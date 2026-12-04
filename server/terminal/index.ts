import type { Context, MiddlewareHandler } from "hono";
import { decode } from "../../src/day/code";
import { type Day, newDay } from "../../src/day/day";
import { strip } from "./ansi";
import { exhausted, gil, home, journey, lost, type Site, sensor, sources, team } from "./pages";
import { read } from "./read";

/**
 * Le site pour un terminal : `curl https://mon-site`. Même adresse que le navigateur, mêmes textes,
 * mêmes calculs. Rien n'est gardé ici : la partie tient dans l'adresse (voir `src/day/code.ts`).
 */

/** Un programme en ligne de commande, et pas un navigateur ni un robot qui veut du HTML. */
export const isTerminal = (userAgent = "", accept = "") =>
  /^(curl|wget|httpie|xh)(\/|$)/i.test(userAgent) && !accept.includes("text/html");

/** L'API et les vrais fichiers (image, police, script) restent ce qu'ils sont. */
const isPage = (path: string) => !/^\/(api|assets)(\/|$)|\.[a-z\d]+$/i.test(path);

const HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  // pour les curieux : curl -I
  "X-Gil": "Vous lisez les en-tetes. Il fait donc si beau dehors ?",
};

/** L'adresse publique se retrouve dans les commandes à copier : un nom de machine, rien d'autre. */
export const isSafeUrl = (url: string) => /^https?:\/\/[\w.-]+(:\d{1,5})?$/i.test(url);

function address(c: Context): string | undefined {
  const { host, protocol } = new URL(c.req.url);
  const forwarded = c.req.header("x-forwarded-proto")?.split(",")[0] ?? protocol.slice(0, -1);
  const url = `${forwarded === "https" ? "https" : "http"}://${host}`;
  return isSafeUrl(url) ? url : undefined;
}

/** Position de la réponse : « reponse=2 », « reponse=b » ou juste « 2 ». */
function answerIn(body: string): number {
  const [, answer = ""] = /^\s*(?:r[eé]ponse=)?([1-9a-i])\s*$/i.exec(body) ?? [];
  return /\d/.test(answer) ? Number(answer) - 1 : answer.toLowerCase().charCodeAt(0) - 97;
}

interface Found {
  lines: string[];
  status?: 400 | 404;
}

/** `body` : ce que le visiteur a répondu, s'il a répondu. */
function find(
  path: string,
  partie: string | undefined,
  body: string | undefined,
  site: Site,
): Found {
  const [, page = "", code = partie, extra] = path.split("/");
  const unknown = { lines: lost(site, "Cette page n'existe pas."), status: 404 } as const;
  const open = (): Day | undefined => (code ? decode(code) : newDay);
  const show = (render: (day: Day, site: Site) => string[]): Found => {
    const day = open();
    if (extra !== undefined) return unknown;
    return day
      ? { lines: render(day, site) }
      : { lines: lost(site, "Cette partie n'existe pas."), status: 404 };
  };

  // l'accueil, sauf si on y répond ou si on y apporte une partie
  if (page === "" && !code && body === undefined) return { lines: home(site) };
  switch (page) {
    case "":
    case "journee":
      return answered(extra ?? body);
    case "15h":
      return code ? unknown : { lines: journey(exhausted(), site) };
    case "equipe":
      return show(team);
    case "capteur":
      return show(sensor);
    case "gil":
      return show(gil);
    case "sources": {
      const lines = extra === undefined && sources(site, path.split("/")[2]);
      return lines ? { lines } : unknown;
    }
    default:
      return unknown;
  }

  function answered(given: string | undefined): Found {
    const day = open();
    if (!day || given === undefined) return { ...show(journey) };
    const answer = read(day).answers[answerIn(given)];
    if (!answer) return { lines: journey(day, site, { before: day }), status: 400 };
    return { lines: journey(answer.next(), site, { before: day, answer }) };
  }
}

/** Répond aux programmes en ligne de commande, laisse passer les navigateurs. */
export const terminal: MiddlewareHandler = async (c, next) => {
  const { path, method } = c.req;
  if (!isPage(path) || !isTerminal(c.req.header("User-Agent"), c.req.header("Accept"))) {
    await next();
    return;
  }
  for (const [name, value] of Object.entries(HEADERS)) c.header(name, value);
  c.header("Vary", "User-Agent, Accept");
  const url = address(c);
  if (!url) return c.body("Adresse refusée.\n", 400);

  const [, plain, rest = ""] =
    /^(\/brut(?=\/|$))?(.*)$/.exec(path.replace(/\/+/g, "/").replace(/\/$/, "")) ?? [];
  const site: Site = { url, plain: plain !== undefined };
  const body = method === "GET" || method === "HEAD" ? undefined : await c.req.text();
  const { lines, status = 200 } = find(rest || "/", c.req.query("partie"), body, site);
  // les espaces et tirets insécables ont fait leur travail : tous les terminaux ne les dessinent pas
  const text = `${lines
    .join("\n")
    .replace(/[\u00a0\u202f]/g, " ")
    .replaceAll("\u2011", "-")}\n\n`;
  return c.body(site.plain ? strip(text) : text, status);
};
