import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { app } from "../server/app";
import { isSafeUrl, isTerminal } from "../server/terminal";
import { strip, widthOf } from "../server/terminal/ansi";
import { read } from "../server/terminal/read";
import { decode, encode } from "../src/day/code";
import { advance, type Day, goTo, newDay, type Step, steps } from "../src/day/day";
import { epilogue } from "../src/day/epilogue";
import { storiesFor } from "../src/gil/lines";

const HOST = "https://nuit-info-cockpit.vercel.app";
const curl = { "User-Agent": "curl/8.5.0", Accept: "*/*" };

async function get(path: string, answer?: string) {
  const post = answer === undefined ? {} : { method: "POST", body: answer };
  const res = await app.request(HOST + path, { headers: curl, ...post });
  const text = await res.text();
  return { res, text, plain: strip(text), flat: strip(text).replace(/[│\s]+/g, " ") };
}

/** Toutes les parties qu'on peut atteindre en répondant, avec du vent le lendemain, ou sans. */
function reachable(): Map<string, Day> {
  const found = new Map<string, Day>();
  for (const seed of [0, 1]) {
    const todo: Day[] = [seed ? { ...newDay, seed } : newDay];
    for (let day = todo.pop(); day; day = todo.pop()) {
      if (found.has(encode(day))) continue;
      found.set(encode(day), day);
      if (day.step !== "end") todo.push(...read(day).answers.map((answer) => answer.next()));
    }
  }
  return found;
}
const days = reachable();

describe("reconnaître un terminal", () => {
  // Vercel trie avec sa propre règle, dans vercel.json : elle doit dire la même chose
  const { rewrites, buildCommand } = JSON.parse(readFileSync("vercel.json", "utf8"));
  const onVercel = new RegExp(`^${rewrites[1].has[0].value}$`);

  it.each([
    ["curl/8.5.0", true],
    ["Wget/1.21.4", true],
    ["HTTPie/3.2.2", true],
    ["xh/0.22", true],
    ["curlie/1.0", false],
    ["Mozilla/5.0 (X11; Linux x86_64)", false],
  ])("%s : %s", (ua, expected) => {
    expect(isTerminal(ua, "*/*")).toBe(expected);
    expect(onVercel.test(ua)).toBe(expected);
  });

  it("laisse le site aux navigateurs, et les vrais fichiers à curl", async () => {
    expect(isTerminal("curl/8.5.0", "text/html")).toBe(false);
    expect(isTerminal()).toBe(false);
    for (const path of ["/gil.svg", "/assets/index.js", "/api/rien"])
      expect((await get(path)).text).toBe("404 Not Found");
    const web = await app.request(HOST, { headers: { "User-Agent": "Mozilla/5.0" } });
    expect(web.status).toBe(404); // le site statique prend la suite
  });

  it("sur Vercel, l'accueil ne passe plus par un fichier index.html", () => {
    expect(buildCommand).toContain("mv dist/client/index.html dist/client/app.html");
    expect(rewrites.at(-1).destination).toBe("/app.html");
  });
});

describe("les écrans", () => {
  it("tiennent dans 80 colonnes, sans balise, dans toutes les branches", async () => {
    expect(days.size).toBeGreaterThan(500);
    const others = ["/", "/15h", "/capteur", "/equipe", "/gil", "/sources", "/rien", "/journee/x"];
    const paths = [
      ...others,
      ...["desert", "corps", "aventure"].map((name) => `/sources/${name}`),
      ...[...days.keys()].map((code) => `/journee/${code}`),
      ...[...days.keys()]
        .filter((_, i) => i % 7 === 0)
        .flatMap((code) => ["equipe", "capteur", "gil"].map((page) => `/${page}/${code}`)),
    ];
    for (const path of paths) {
      const { res, plain } = await get(path);
      expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
      expect(plain, path).not.toMatch(/<\/?[a-z]|undefined|NaN|\[object/);
      for (const line of plain.split("\n")) expect(widthOf(line), line).toBeLessThanOrEqual(80);
    }
  }, 120_000);

  it("l'accueil donne le nom, le propos et les commandes, qui marchent toutes", async () => {
    const { plain } = await get("/");
    expect(plain).toContain("COCKPIT");
    const commands = [...plain.matchAll(/curl (?:-d (\S+) )?https:\/\/[^/\s]+(\S+)/g)];
    expect(commands.length).toBeGreaterThanOrEqual(8);
    for (const [line, answer, path = ""] of commands)
      expect((await get(path, answer)).res.status, line).toBe(200);
  });

  it("épuisé, il reste une consigne et une commande, en un kilo-octet environ", async () => {
    const { text, plain } = await get("/15h");
    expect(new TextEncoder().encode(text).length).toBeLessThan(1000);
    for (const step of ["wet", "drink", "storm"] as const) {
      const longest = (await get(`/journee/${encode(goTo(newDay, step))}`)).text;
      expect(new TextEncoder().encode(longest).length, step).toBeLessThan(1500);
    }
    expect(plain.match(/curl/g)).toHaveLength(1);
    expect(plain).toContain("À l'ombre. Sous la bâche. Asseyez-vous.");
  });

  it("/brut n'a aucun code de couleur, et ses commandes y restent", async () => {
    for (const path of ["/brut", "/brut/journee", "/brut/15h", "/brut/capteur", "/brut/rien"]) {
      const { text } = await get(path);
      expect(text, path).not.toContain("\x1b");
      for (const [, next] of text.matchAll(/curl .*(https\S+)/g)) expect(next).toContain("/brut");
    }
  });

  it("ne recopie jamais ce que tape le visiteur", async () => {
    for (const path of ["/%1b%5b31mpiege", "/journee/%1b%5b31mpiege", "/?partie=%1b%5b31mpiege"]) {
      const { res, text } = await get(path);
      expect(res.status).toBe(404);
      expect(text).not.toContain("piege");
    }
    const { res, text } = await get("/journee/6", "reponse=\x1b[31mpiege");
    expect(res.status).toBe(400);
    expect(text).not.toContain("piege");
    expect(text).toContain("Cette réponse n'existe pas.");
  });

  it("refuse une adresse piégée", () => {
    expect(isSafeUrl("https://mon_site.fr:8080")).toBe(true);
    for (const url of ["https://a.fr';rm -rf ~;'", "https://a.fr/$(id)", "javascript://a"])
      expect(isSafeUrl(url), url).toBe(false);
  });
});

describe("la partie dans l'adresse", () => {
  it("s'écrit et se relit sans rien perdre, dans toutes les branches", () => {
    for (const [code, day] of days) {
      expect(decode(code)).toEqual(day);
      expect(code.length).toBeLessThanOrEqual(13);
    }
  });

  it("refuse une partie abîmée ou impossible", () => {
    const impossible = encode({ step: "signs", stayed: true });
    const codes = ["", "0", "99", "06", "6z", "6cr", "6rR", "6-0", "6-1234567", "6m", impossible];
    for (const code of codes) expect(decode(code), code).toBeUndefined();
  });

  it("un choix fait la même chose que sur le web", () => {
    const at = (step: Step) => goTo(newDay, step);
    const choose = (day: Day, i: number) => read(day).answers[i]?.next();
    expect(choose(at("beacon"), 1)).toEqual(advance(at("beacon"), { stayed: true }));
    expect(choose(at("radio"), 1)).toEqual(advance(at("radio"), { radio: "rationed" }));
    expect(choose(at("decision"), 1)).toEqual(advance(at("decision"), { raid: "postpone" }));
    expect(choose(at("reflex"), 0)).toEqual(advance(at("reflex")));
    expect(choose(at("blurred"), 0)).toEqual(at("blurred"));
    expect(choose(at("blurred"), 2)).toEqual(at("shade"));
  });

  it("toutes les étapes ont leur écran", () => {
    expect(new Set([...days.values()].map((day) => day.step))).toEqual(new Set(steps));
  });

  it("curl -d change la partie, et donne le lien qui ouvre la même sur le web", async () => {
    const next = encode(advance(goTo(newDay, "beacon"), { stayed: true }));
    const { plain } = await get("/journee/6", "reponse=2");
    expect(plain).toContain("Vous avez répondu : Finir les mesures");
    expect(plain).toMatch(/Vent du lendemain\s+inconnu → tempête à midi/);
    expect(plain).toContain(`${HOST}/?partie=${next}`);
    for (const answer of ["2", "b", "reponse=B"])
      expect((await get("/journee/6", answer)).plain).toBe(plain);
    expect((await get("/journee/6/2")).plain).toBe(plain);
    // le lien du navigateur marche aussi avec curl
    expect((await get(`/?partie=${next}`)).plain).toContain("Les mesures sont finies.");
  });

  it("la fin raconte les choix, et Gil s'en souvient", async () => {
    const day: Day = { ...newDay, radio: "rationed", stayed: false, step: "end", raid: "leave" };
    const { flat } = await get(`/journee/${encode(day)}`);
    expect(flat).toContain(epilogue(day).title);
    expect(flat).toContain("J'éteindrai la radio.");
    const [story] = storiesFor(day);
    expect((await get(`/gil/${encode(day)}`)).flat).toContain(story?.text);
  });
});
