import { objects, type Source } from "../../decor/objects";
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
  text: string;
  verdict: Verdict;
  /** Position, en pourcentage de l'image. */
  at: [x: number, y: number];
  /** Ce que montre le trait. */
  to?: [x: number, y: number];
  /** Hors du cadre sur un téléphone. */
  wide?: boolean;
}

const labels: Label[] = [
  { text: "Dune\u00a0: vraie", verdict: "Vrai", at: [58.5, 22] },
  { text: "Arbres morts\u00a0: vrais", verdict: "Vrai", at: [81, 64], to: [71.8, 62], wide: true },
  { text: "Corbeau\u00a0: vrai", verdict: "Vrai", at: [62, 92], to: [48.6, 84] },
  { text: "Tente\u00a0: inventée", verdict: "Inventé", at: [17.5, 46], to: [20, 57], wide: true },
  { text: "Explorateur\u00a0: inventé", verdict: "Inventé", at: [34, 49], to: [36.4, 73] },
  { text: "4x4\u00a0: inventé", verdict: "Inventé", at: [54.5, 51], to: [51.5, 67] },
  {
    text: "Petit robot\u00a0: inventé",
    verdict: "Inventé",
    at: [27.5, 92.5],
    to: [18.6, 88],
    wide: true,
  },
];

const verdictClass: Record<Verdict, string> = {
  Vrai: "sources-true",
  "En partie": "sources-partly",
  Inventé: "sources-invented",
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
          <h1>Vrai ou inventé&nbsp;?</h1>
          <p>
            En couleurs, ce qui existe.
            <br />
            Au crayon bleu, ce que nous avons inventé.
          </p>
        </div>
        <div className="sources-picture">
          <div>
            <img src={campImage} width="1920" height="640" alt="" />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {labels.map(({ text, verdict, at, to, wide }) => (
                <path
                  key={text}
                  className={`${verdictClass[verdict]} ${wide ? "sources-wide" : ""}`}
                  d={to && `M${at}L${to}`}
                />
              ))}
            </svg>
            <ul aria-label="Dans l'image">
              {labels.map(({ text, verdict, at: [x, y], wide }) => (
                <li
                  key={text}
                  className={`${verdictClass[verdict]} ${wide ? "sources-wide" : ""}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                >
                  {text}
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

        <footer className="sources-end">
          <section aria-labelledby="liste-sources">
            <h2 id="liste-sources">
              Les sources <small>(en)&nbsp;: page en anglais</small>
            </h2>
            <ol>
              {[...cited.values()].map(({ source, objects: names }) => (
                <li key={source.url}>
                  {names.length > 0 && `${names.join(", ")}\u00a0: `}
                  <a href={source.url}>{source.title}</a>, {short(source.publisher)}
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby="credits">
            <h2 id="credits">Les crédits</h2>
            <p>
              Corps et gestes de l'explorateur&nbsp;:{" "}
              <a href="https://github.com/microsoft/Microsoft-Rocketbox">Microsoft Rocketbox</a>,
              allégés et recolorés, <a href="/modeles/LICENCE-explorateur.txt">licence MIT</a>.
              Police Barlow Condensed&nbsp;:{" "}
              <a href="https://github.com/jpt/barlow">Jeremy Tribby</a>, licence SIL Open Font 1.1.
              Moteur 3D&nbsp;: <a href="https://threejs.org">three.js</a>, licence MIT. Le reste du
              décor, les robots et le dessin à l'encre ont été faits pour ce site.
            </p>
          </section>
        </footer>
      </div>
    </main>
  );
}
