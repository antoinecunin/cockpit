import { encode } from "../../src/day/code";
import {
  activities,
  at,
  bodyPeak,
  chapters,
  clock,
  type Day,
  dayNumber,
  departure,
  goTo,
  hourOf,
  isAway,
  isTomorrow,
  knowsWind,
  leakLitres,
  newDay,
  steps,
  weather,
} from "../../src/day/day";
import { degrees, litres } from "../../src/day/parts";
import { tones } from "../../src/day/Screen";
import { story } from "../../src/day/story";
import { helpFor, remarksFor, storiesFor } from "../../src/gil/lines";
import { BODY_ALERT } from "../../src/mission/body";
import { DURATION, water } from "../../src/mission/stock";
import {
  doing,
  effort,
  PITCH,
  reading,
  type Sensor,
  start,
  state,
} from "../../src/pages/sensor/simulation";
import { adventure, body, desert, type Fact } from "../../src/pages/sources/facts";
import {
  LEAD,
  moments,
  notStarted,
  sampleDay,
  silence,
  situation,
} from "../../src/pages/team/watch";
import { boardOf, whatIf } from "../../src/recap/board";
import {
  asIs,
  bold,
  box,
  columns,
  hot,
  muted,
  type Paint,
  pad,
  pairs,
  ROOM,
  sand,
  sky,
  spread,
  WIDTH,
  widthOf,
  wrap,
} from "./ansi";
import { type Answer, read, textOf, type View } from "./read";
import { paint, shout } from "./scene";

/** Où sont les commandes : avec `/brut`, elles y restent. */
export interface Site {
  url: string;
  plain: boolean;
}

const indent = (lines: readonly string[]) => lines.map((line) => (line ? `  ${line}` : ""));
const heading = (text: string) => sand(bold(text.toUpperCase()));
const base = ({ url, plain }: Site) => url + (plain ? "/brut" : "");

/** Des commandes entières, à copier, et ce qu'elles font. Une adresse n'est jamais coupée. */
function commands(site: Site, list: readonly [path: string, label: string][]): string[] {
  const lines = list.map(([path]) => `curl ${base(site)}${path}`);
  const width = Math.max(...lines.map(widthOf)) + 2;
  const fits = list.every(([, label]) => width + widthOf(label) <= ROOM);
  return list.flatMap(([, label], i) => {
    const line = sky(lines[i] ?? "");
    return fits ? [pad(line, width) + muted(label)] : [muted(label), line];
  });
}

function answerCommand(site: Site, day: Day, answer: string): string {
  const url = `${base(site)}/journee/${encode(day)}`;
  const full = `curl -d reponse=${answer} ${url}`;
  // les deux formes marchent : la courte sert aux adresses très longues
  return widthOf(full) <= WIDTH - 2 ? full : `curl -d ${answer} ${url}`;
}

const picture = (day: Day, site: Site, name?: string) => (site.plain ? [] : paint(day, name));

// --- la journée

/** « Matin · Sortie · … », le moment présent en évidence. */
function ribbon(day: Day): string {
  const here = chapters.findLast((c) => steps.indexOf(c.from) <= steps.indexOf(day.step));
  return chapters
    .map((c) => (c === here ? bold(sand(`[${c.label}]`)) : muted(c.label)))
    .join(muted(" · "));
}

/** Ce que les décisions changent, en clair. Les mêmes calculs que sur le site. */
function ledger(day: Day): [label: string, value: string][] {
  const { wind } = weather(day);
  const lost = day.pump ? leakLitres[day.pump] : 0;
  const rest = day.raid === "postpone" ? water.litresPerDay : 0;
  const rows: [string, string][] = [
    ["Corps, au plus chaud aujourd'hui", degrees(bodyPeak(day), 1)],
    ["Eau au camp", litres(water.left - lost - rest)],
    ["Départ pour la station météo", at(departure(day))],
    [
      "Vent du lendemain",
      !knowsWind(day) ? "inconnu" : wind === undefined ? "aucun" : `tempête à ${at(wind)}`,
    ],
    [
      "Radio pendant le voyage",
      day.radio ? (day.radio === "panel" ? "allumée, 4 jours" : "2 h par jour") : "à décider",
    ],
    ["Départ en voyage", day.raid ? (isAway(day) ? "demain" : "après-demain") : "à décider"],
  ];
  return rows;
}

/** Ce que la réponse vient de changer. */
function changes(before: Day, after: Day): string[] {
  const old = ledger(before);
  return ledger(after).flatMap(([label, value], i) => {
    const was = old[i]?.[1] ?? "";
    return was === value ? [] : [`  ${pad(label, 34)}${muted(was)} → ${bold(value)}`];
  });
}

/** La réponse donnée, rappelée au-dessus de l'écran suivant. */
export interface Given {
  before: Day;
  answer?: Answer;
}

function receipt({ before, answer }: Given, after: Day): string[] {
  if (!answer)
    return [hot("Cette réponse n'existe pas. Choisissez un des numéros ci-dessous."), ""];
  if (answer.next().step === before.step)
    return [hot(`${answer.title} ? Non, pas maintenant.`), ""];
  // une nouvelle partie commence : il n'y a rien à comparer
  const list = after.step === "dawn" ? [] : changes(before, after);
  return [`${sky("✓")} Vous avez répondu : ${bold(answer.title)}`, ...list, ""];
}

function figures(view: View): string[] {
  const { figures: list } = view;
  if (list.length === 0) return [];
  const cells = list.map(({ value, label, alert }) => {
    const [top = "", bottom = ""] = [wrap(value)[0], wrap(label)[0]];
    const width = Math.max(widthOf(top), widthOf(bottom)) + 4;
    return [pad((alert ? hot : asIs)(bold(top)), width), pad(muted(bottom), width)];
  });
  return [
    "",
    ...[0, 1].map((row) =>
      cells
        .map((cell) => cell[row])
        .join("")
        .trimEnd(),
    ),
  ];
}

const route = [
  "",
  `${bold("Camp")} ${sand("/\\")} ${muted("· · · · · · ·")} ${sand("●")} ${muted("· · · · · · ·")} ${sky("┴")} ${bold("Station météo")}   ${muted("1,5 km")}`,
];

/** Épuisé, il ne voit plus que des morceaux de mots. */
const blur = (text: string) =>
  [...text].map((c, i) => (/\w/.test(c) && (i * 7 + text.length) % 5 < 2 ? "░" : c)).join("");

function phone(day: Day, view: View): string[] {
  const inner = ROOM - 4;
  const tired = day.step === "blurred";
  const see = tired ? blur : (text: string) => text;
  const alone = view.answers.length === 1;
  const lines = [
    ...(view.title ? [bold(view.title)] : []),
    ...(tired ? [] : view.texts.flatMap((text) => wrap(text, inner))),
    ...figures({
      ...view,
      figures: view.figures.map((f) => ({ ...f, value: see(f.value), label: see(f.label) })),
    }),
    ...(view.route ? route : []),
    ...(view.checks
      ? ["", ...view.checks.items.map(([label, ok]) => `${ok ? sky("✓") : hot("✗")} ${label}`)]
      : []),
    ...view.answers.flatMap(({ title, cost }, i) => [
      ...(i === 0 || cost ? [""] : []),
      `${sand(bold(`${i + 1}`))}  ${(tired ? muted : bold)(see(title))}`,
      ...(cost ? wrap(cost, inner - 3).map((line) => `   ${muted(line)}`) : []),
    ]),
  ];
  const paintOf: Partial<Record<string, Paint>> = { hot, night: hot };
  return box(lines[0] === "" ? lines.slice(1) : lines, {
    title: alone || view.answers.length === 0 ? "Son téléphone" : "Son téléphone demande",
    note: view.link ?? "",
    paint: paintOf[tones[day.step] ?? ""] ?? sand,
  });
}

/** La planche de BD, en cases de texte. */
function board(day: Day): string[] {
  const { title, subtitle, cases, figures: list, note } = boardOf(day);
  const width = (ROOM - 2) / 2;
  const content = cases.map((c) => [
    ...wrap(c.title, width - 4).map(bold),
    ...wrap(c.text, width - 4),
  ]);
  const blocks = cases.map((c, i) => {
    // deux cases voisines ont la même hauteur
    const other = content[i % 2 ? i - 1 : i + 1] ?? [];
    const lines = [...(content[i] ?? [])];
    while (lines.length < other.length) lines.push("");
    const noise = c.sound ? c.sound.text.replaceAll(" ", " ") : "";
    return box(lines, { width, title: c.hour.replaceAll(" ", " "), note: noise });
  });
  return [
    `${heading(`BD : ${title}`)}`,
    muted(subtitle),
    ...pairs(blocks, width),
    ...list.map((f) => `${bold(pad(f.value, 10))}${f.label}`),
    muted(note),
  ].map((line) => line.replaceAll(" ", " "));
}

/** Les commandes qui suivent, et la même partie dans un navigateur. */
function controls(day: Day, site: Site, view: View): string[] {
  const code = encode(day);
  const answers =
    day.step === "blurred"
      ? [sky(answerCommand(site, day, "N"))]
      : view.answers.map((_, i) => sky(answerCommand(site, day, String(i + 1))));
  return [
    heading(
      day.step === "blurred"
        ? "Répondre (N : un numéro)"
        : answers.length > 1
          ? "Répondre (copiez une ligne)"
          : "Continuer",
    ),
    ...answers,
    "",
    heading("La même partie, dans un navigateur"),
    sky(`${site.url}/?partie=${code}`),
    // un trajet avance tout seul sur le web ; chez l'équipe, la décision reste écrite
    ...(notStarted(day) ? [] : [sky(`${site.url}/?partie=${code}#equipe`)]),
    "",
    ...commands(site, [
      [`/gil/${code}`, "le corbeau"],
      [`/equipe/${code}`, "l'équipe"],
      [`/capteur/${code}`, "le capteur"],
    ]),
  ];
}

export function journey(day: Day, site: Site, given?: Given): string[] {
  const view = read(day);
  if (view.order) {
    // épuisé, ou dans la tempête : une consigne, une commande, rien d'autre
    const [answer] = view.answers;
    const error = given && !given.answer ? ["", ...indent(receipt(given, day).slice(0, 1))] : [];
    return [
      ...error,
      "",
      ...(site.plain ? [] : shout(view.title, 208)),
      "",
      ...indent([`${bold(view.title)}. ${view.texts.join(" ")}`.replaceAll("‑", "-")]),
      "",
      "",
      ...indent([`${answer?.title} :`, sky(answerCommand(site, day, "1"))]),
    ];
  }
  const { text } = story(day);
  const over = day.step === "recap" || day.step === "end";
  const [remark] = day.step === "blurred" ? [] : remarksFor(day);
  return [
    ...picture(day, site),
    "",
    ...indent([
      spread(bold(`Jour ${dayNumber(day)}, ${clock(hourOf(day))}`), ribbon(day)),
      "",
      ...(given ? receipt(given, day) : []),
      ...(day.step === "blurred"
        ? view.texts.flatMap((t) => wrap(t)).map(bold)
        : wrap(`« ${textOf(text)} »`)),
      "",
      ...(over ? [...board(day), ""] : []),
      ...phone(day, view),
      ...(day.step === "end" ? ["", ...wrap(whatIf(day)).map(sand)] : []),
      ...(remark ? ["", ...gilSays(remark.text)] : []),
      "",
      ...controls(day, site, view),
    ]),
  ];
}

const gilSays = (text: string) =>
  wrap(`Gil : « ${text.replace(/«\s?/g, "“").replace(/\s?»/g, "”")} »`).map((line, i) =>
    i === 0 ? line.replace(/^Gil/, bold("Gil")) : `  ${line}`,
  );

const back = (day: Day, site: Site) =>
  commands(site, [
    [day.step === "dawn" ? "/journee" : `/journee/${encode(day)}`, "revenir à la journée"],
  ]);

// --- les autres écrans

export function home(site: Site): string[] {
  const beacon = goTo(newDay, "beacon");
  const { texts, answers } = read(beacon);
  return [
    ...picture(goTo(newDay, "evening"), site, "Cockpit"),
    "",
    ...indent([
      `${bold("COCKPIT")}  ${muted("version terminal")}`,
      `Un explorateur vit seul ${DURATION} jours dans le désert du Namib.`,
      "Son téléphone veille sur lui. Vous décidez pour lui, et demain en dépend.",
      "Plus il va mal, moins l'écran en affiche.",
      "",
      ...wrap(
        "Au fond du désert, la liaison est trop faible pour une page web. Ici, la même aide tient en quelques kilo-octets. Quand il est épuisé, une seule consigne suffit.",
      ).map(muted),
      "",
      heading("Les commandes"),
      ...commands(site, [
        ["/journee", "jouer la journée"],
        ["/15h", "quand il est épuisé"],
        ["/equipe", "vu par son équipe"],
        ["/capteur", "dans son corps"],
        ["/gil", "parler au corbeau"],
        ["/sources", "ce qui est vrai"],
        ...(site.plain ? [] : [["/brut", "sans couleur ni dessin"] as [string, string]]),
      ]),
      "",
      heading("Décider à sa place"),
      ...wrap(`${clock(hourOf(beacon))}, à la station météo. ${texts.join(" ")}`),
      ...answers.map(({ title }, i) => `${sand(bold(String(i + 1)))}  ${bold(title)}`),
      sky(answerCommand(site, beacon, "2")),
      muted("Chaque réponse donne aussi le lien qui ouvre la même partie sur le web."),
    ]),
  ];
}

export function gil(day: Day, site: Site): string[] {
  return indent([
    "",
    ...gilSays(helpFor(day)),
    "",
    ...storiesFor(day)
      .slice(0, 3)
      .flatMap(({ text, more = "" }) => [...gilSays(`${text} ${more}`.trim()), ""]),
    ...back(day, site),
  ]);
}

const bullets = (items: string[], width: number) =>
  items.flatMap((item) => wrap(item, width - 2).map((line, i) => `${i ? " " : "-"} ${line}`));

export function team(played: Day, site: Site): string[] {
  const sample = notStarted(played);
  const day = sample ? sampleDay : played;
  const now = situation(day);
  const width = (ROOM - 6) / 2;
  const known = [bold("On sait"), ...bullets(now.known, width)];
  const unknown = [bold("On ne sait pas"), ...bullets(now.unknown, width)];
  const widths = [8, 33, 31];
  return indent([
    "",
    heading("Pendant ce temps, l'équipe"),
    ...wrap(LEAD),
    ...(sample
      ? wrap(
          `Votre journée n'a pas commencé. Voici une journée d'exemple, arrêtée à ${at(hourOf(day))}.`,
        ).map(muted)
      : []),
    "",
    ...box(
      [
        (now.alert ? hot : asIs)(bold(now.title)),
        ...wrap(now.text, ROOM - 4),
        "",
        ...pairs([known, unknown], width),
        "",
        ...wrap(`À faire : ${now.todo}`, ROOM - 4).map(sand),
      ],
      {
        title: `Jour ${dayNumber(day)}, ${clock(hourOf(day))}`,
        paint: now.alert ? hot : sky,
      },
    ),
    "",
    heading("La journée, vue des deux côtés"),
    ...columns([["Heure", "L'équipe reçoit", "Sur place"]], widths, [bold, bold, bold]),
    ...moments(day).flatMap(({ hour, team: received, there, alert }) => [
      muted("─".repeat(ROOM)),
      ...columns([[clock(hour), received ?? silence(day), there]], widths, [
        bold,
        received ? (alert ? hot : asIs) : muted,
      ]),
    ]),
    "",
    ...back(played, site),
    ...(sample ? [] : [muted("Sur le web :"), sky(`${site.url}/?partie=${encode(played)}#equipe`)]),
  ]);
}

const BLOCKS = " ▁▂▃▄▅▆▇█";

/** La température du corps depuis minuit, une colonne toutes les vingt minutes. */
function curve({ history }: Sensor): string[] {
  const rows = 8;
  const [min, max] = [36.8, 38.8];
  const points = Array.from({ length: 72 }, (_, x) =>
    history.filter((p) => p.hour * 3 >= x && p.hour * 3 < x + 1),
  );
  const values = points.map((all) => Math.max(...all.map((p) => p.body)));
  return Array.from({ length: rows }, (_, row) => {
    const floor = min + ((rows - 1 - row) * (max - min)) / rows;
    const limit = floor <= BODY_ALERT + 1e-9 && floor + (max - min) / rows > BODY_ALERT + 1e-9;
    const line = values
      .map((value) => {
        const level = Math.round(((value - floor) / (max - min)) * rows * 8);
        const char = BLOCKS[Math.max(0, Math.min(8, level))] ?? " ";
        if (char === " ") return limit ? muted("▁") : " ";
        return (value >= BODY_ALERT ? hot : sand)(char);
      })
      .join("");
    return `${limit ? hot("38°") : "   "} ${line}`.trimEnd();
  });
}

export function sensor(played: Day, site: Site): string[] {
  const day = notStarted(played) ? sampleDay : played;
  const today = activities(day);
  // le capteur raconte le jour 37 : le lendemain, sa journée est complète
  const hour = isTomorrow(day) ? 23.9 : hourOf(day);
  const now = start(today, hour);
  const values = reading(now);
  const { level, label } = state(now);
  const alarm = level === "hot" ? hot : asIs;
  const axis = ["minuit", "6 h", "midi", "18 h"].map((h) => pad(h, 18)).join("");
  return indent([
    "",
    heading("Grelot"),
    ...wrap(PITCH),
    "",
    ...box(
      [
        alarm(bold(label)),
        "",
        ...columns(
          [
            [
              degrees(values.body, 1),
              String(values.heart),
              degrees(values.air),
              effort(values.watts),
            ],
          ],
          [17, 22, 12, 12],
          [(t) => alarm(bold(t)), bold, bold, bold],
        ),
        ...columns(
          [["dans le corps", "battements par minute", "dans l'air", "effort"]],
          [17, 22, 12, 12],
          [muted, muted, muted, muted],
        ),
      ],
      {
        title: `Jour 37, ${clock(hour)}`,
        note: doing(now, today).label,
        paint: alarm === hot ? hot : sky,
      },
    ),
    "",
    bold("Température de son corps, depuis minuit"),
    ...curve(now),
    `    ${muted(axis.trimEnd())}`,
    muted(`À ${BODY_ALERT} °C, Grelot vibre et prévient l'équipe.`),
    "",
    heading("Ce que reçoit l'équipe"),
    ...(now.messages.length === 0
      ? ["Rien pour l'instant. Grelot n'écrit que s'il y a une raison."]
      : now.messages.map((m) => `${bold(pad(clock(m.at), 9))} ${(m.alert ? hot : asIs)(m.text)}`)),
    "",
    muted("Mesures simulées. Ce n'est pas un outil médical."),
    ...back(played, site),
  ]).map((line) => line.replaceAll(" ", " "));
}

const groups: Record<string, { title: string; facts: Fact[] }> = {
  desert: { title: "Le désert", facts: desert },
  corps: { title: "Son corps", facts: body },
  aventure: { title: "Son aventure", facts: adventure },
};

export function sources(site: Site, name?: string): string[] | undefined {
  if (name === undefined) {
    return indent([
      "",
      heading("Tiré du réel"),
      "Ce dont l'histoire s'inspire.",
      ...Object.entries(groups).flatMap(([slug, { title, facts }]) => [
        "",
        bold(title),
        ...facts.map(({ story: what, verdict }) =>
          spread(
            `${verdict === "Vrai" ? sky("●") : sand("○")} ${wrap(what)[0]}`,
            (verdict === "Vrai" ? sky : sand)(verdict),
          ),
        ),
        ...commands(site, [[`/sources/${slug}`, "le détail"]]),
      ]),
    ]);
  }
  const group = Object.hasOwn(groups, name) ? groups[name] : undefined;
  if (!group) return undefined;
  return indent([
    "",
    heading(group.title),
    ...group.facts.flatMap(({ story: what, verdict, truth, sources: list }) => [
      "",
      ...wrap(`${what} : ${verdict.toLowerCase()}`).map(bold),
      ...wrap(truth),
      ...list.flatMap((s) =>
        wrap(`${s.title} (${s.publisher})`, ROOM - 2).map((l, i) =>
          muted(`${i ? "  " : "> "}${l}`),
        ),
      ),
    ]),
    "",
    muted("Les liens vers chaque source :"),
    sky(`${site.url}/#sources`),
    ...commands(site, [["/sources", "les autres sujets"]]),
  ]);
}

/** Adresse inconnue. On ne recopie pas ce que le visiteur a tapé : ce pourrait être un piège. */
export function lost(site: Site, reason: string): string[] {
  return indent([
    "",
    bold(reason),
    "Même le corbeau ne connaît pas.",
    "",
    ...commands(site, [
      ["/journee", "jouer la journée"],
      ["", "toutes les commandes"],
    ]),
  ]);
}

export const exhausted = () => goTo(newDay, "shade");
