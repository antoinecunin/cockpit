import { objects, type Source } from "../../decor/objects";
import { Fold } from "../../Fold";
import { adventure, body, desert, type Fact, type Verdict } from "./facts";
import adventureImage from "./images/aventure.webp";
import campImage from "./images/camp.webp";
import bodyImage from "./images/corps.webp";
import desertImage from "./images/desert.webp";
import "./sources.css";

const groups = [
  { id: "desert", title: "Le désert", image: desertImage, facts: desert },
  { id: "corps", title: "Son corps", image: bodyImage, facts: body },
  { id: "aventure", title: "Son aventure", image: adventureImage, facts: adventure },
];

const short = (publisher: string) => publisher.replace(/,? en anglais$/, "\u00a0(en)");

/** Toutes les sources, numérotées dans l'ordre où la page les cite, puis celles des objets du décor. */
const cited = new Map<string, { source: Source; number: number; objects: string[] }>();
function cite(source: Source) {
  const entry = cited.get(source.url) ?? { source, number: cited.size + 1, objects: [] };
  cited.set(source.url, entry);
  return entry;
}
for (const { facts } of groups) {
  for (const fact of facts) fact.sources.forEach(cite);
}
for (const object of objects) {
  for (const source of object.sources) cite(source).objects.push(object.name);
}

interface Label {
  name: string;
  text: string;
  /** Position, en pourcentage de l'image. */
  at: [x: number, y: number];
  /** Ce que montre le trait. */
  to?: [x: number, y: number];
  /** Hors du cadre sur un téléphone. */
  wide?: boolean;
}

const labels: Label[] = [
  { name: "Les dunes", text: "environ 100\u00a0m de haut dans le Namib", at: [64, 10] },
  {
    name: "Les arbres morts",
    text: "ceux de Deadvlei, en Namibie",
    at: [85.5, 62],
    to: [71.8, 62],
    wide: true,
  },
  { name: "Le corbeau pie", text: "il vit bien dans le Namib", at: [62, 92], to: [48.6, 84] },
  { name: "Le 4x4", text: "il roule seul, comme un robot sur Mars", at: [55, 50], to: [51.5, 67] },
  {
    name: "Le petit robot",
    text: "dans le Néguev, ils nettoient des panneaux",
    at: [17, 95],
    to: [17.5, 88],
    wide: true,
  },
  {
    name: "Les panneaux",
    text: "sur Mars, le vent nettoie ceux de la NASA",
    at: [86, 82],
    to: [73, 76],
    wide: true,
  },
];

const verdictClass: Record<Verdict, string> = {
  Vrai: "sources-true",
  "Inspiré du réel": "sources-inspired",
};

function Row({ fact }: { fact: Fact }) {
  return (
    <li className="sources-row">
      <h3>{fact.story}</h3>
      <strong className={`sources-verdict ${verdictClass[fact.verdict]}`}>{fact.verdict}</strong>
      <p>
        {fact.truth}
        <span className="sources-numbers">
          {fact.sources.map((source) => {
            const { number } = cite(source);
            return (
              <a
                key={source.url}
                className="sources-number"
                href={source.url}
                title={`${source.title}, ${source.publisher}`}
                aria-label={`Source ${number}\u00a0: ${source.title}`}
              >
                {number}
              </a>
            );
          })}
        </span>
      </p>
    </li>
  );
}

export default function SourcesPage() {
  return (
    <main className="sources">
      <header className="sources-hero">
        <div className="sources-title">
          <h1>Tiré du réel</h1>
          <p>
            Un personnage de fiction,
            <br />
            dans un désert qui existe.
          </p>
        </div>
        <div className="sources-picture">
          <div>
            <img src={campImage} width="1920" height="640" alt="" />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {labels.map(({ name, at, to, wide }) => (
                <path
                  key={name}
                  className={wide ? "sources-wide" : undefined}
                  d={to && `M${at}L${to}`}
                />
              ))}
            </svg>
            <ul aria-label="Dans l'image">
              {labels.map(({ name, text, at: [x, y], wide }) => (
                <li
                  key={name}
                  className={wide ? "sources-wide" : undefined}
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  <strong>{name}</strong>
                  <span>&nbsp;: {text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </header>

      <div className="sources-body">
        <div className="sources-columns" aria-hidden="true">
          <span>Dans l'histoire</span>
          <span>En vrai</span>
        </div>
        {groups.map(({ id, title, image, facts }) => (
          <section key={id} className="sources-group" aria-labelledby={id}>
            <div className={`sources-panel sources-panel-${id}`}>
              <img src={image} alt="" loading="lazy" />
              <h2 id={id}>{title}</h2>
            </div>
            <ul>
              {facts.map((fact) => (
                <Row key={fact.story} fact={fact} />
              ))}
            </ul>
          </section>
        ))}

        <section className="sources-simulated" aria-labelledby="simule">
          <h2 id="simule">Ce qui est simulé</h2>
          <ul>
            <li>Les mesures du capteur, la météo et les réserves sont calculées par le site.</li>
            <li>
              Les messages de l'équipe et l'appel au secours sont écrits d'avance&nbsp;: personne
              n'est prévenu pour de vrai.
            </li>
            <li>
              Le conseil de repos suit nos propres seuils&nbsp;: 38,35&nbsp;°C dans le corps, ou des
              réflexes ralentis de 20&nbsp;%. Aucun médecin ne les a validés.
            </li>
          </ul>
        </section>

        <footer className="sources-end">
          <section aria-labelledby="liste-sources">
            <h2 id="liste-sources">
              Les sources <small>(en)&nbsp;: page en anglais</small>
            </h2>
            <Fold label={`Voir les ${cited.size} pages citées`}>
              <ol>
                {[...cited.values()].map(({ source, objects: names }) => (
                  <li key={source.url}>
                    {names.length > 0 && `${names.join(", ")}\u00a0: `}
                    <a href={source.url}>{source.title}</a>, {short(source.publisher)}
                  </li>
                ))}
              </ol>
            </Fold>
          </section>
          <section aria-labelledby="credits">
            <h2 id="credits">Les crédits</h2>
            <Fold label="Voir les crédits">
              <p>
                Corps et gestes de l'explorateur&nbsp;:{" "}
                <a href="https://github.com/microsoft/Microsoft-Rocketbox">Microsoft Rocketbox</a>,
                allégés et recolorés, <a href="/modeles/LICENCE-explorateur.txt">licence MIT</a>.
                Police Barlow Condensed&nbsp;:{" "}
                <a href="https://github.com/jpt/barlow">Jeremy Tribby</a>, licence SIL Open Font
                1.1. Moteur 3D&nbsp;: <a href="https://threejs.org">three.js</a>, licence MIT. Le
                reste du décor, les robots et le dessin à l'encre ont été faits pour ce site. Ce
                site est libre lui aussi&nbsp;: code sous licence MIT, textes et images sous licence{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/deed.fr">CC BY 4.0</a>.
              </p>
            </Fold>
          </section>
        </footer>
      </div>
    </main>
  );
}
