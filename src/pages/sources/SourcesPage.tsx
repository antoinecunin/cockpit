import { objects, type Source } from "../../decor/objects";
import { Drawing } from "./Drawing";
import { body, desert, explorer, type Fact, invented, subject } from "./facts";
import "./sources.css";

const alreadyCited = new Set(
  [...body, ...desert]
    .flatMap((fact) => fact.sources)
    .concat(
      invented.flatMap((item) => item.source ?? []),
      explorer,
    )
    .map((source) => source.url),
);

/** Les sources du décor, sans celles que les fiches citent déjà. Un objet peut partager la sienne. */
const decor = new Map<string, { source: Source; names: string[] }>();
for (const object of objects) {
  for (const source of object.sources) {
    if (alreadyCited.has(source.url)) continue;
    const entry = decor.get(source.url) ?? { source, names: [] };
    if (!entry.names.includes(object.name)) entry.names.push(object.name);
    decor.set(source.url, entry);
  }
}

function Reference({ source }: { source: Source }) {
  return (
    <p className="reference">
      <a href={source.url}>{source.title}</a> {source.publisher}
    </p>
  );
}

function Facts({ facts }: { facts: Fact[] }) {
  return (
    <ul className="facts">
      {facts.map(({ mark, title, text, sources }) => (
        <li key={title}>
          <div className="mark">
            {"drawing" in mark ? <Drawing name={mark.drawing} /> : <strong>{mark.figure}</strong>}
          </div>
          <div>
            <h4>{title}</h4>
            <p>{text}</p>
            {sources.map((source) => (
              <Reference key={source.url} source={source} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function SourcesPage() {
  return (
    <main className="sources">
      <h1>Qu'est-ce qui est vrai ?</h1>
      <p className="lead">
        Le désert, les animaux et les limites du corps sont vrais. L'homme, sa journée et ses
        machines sont inventés.
      </p>

      <section className="real" aria-labelledby="vrai">
        <h2 id="vrai">C'est vrai</h2>
        <h3>Le corps</h3>
        <Facts facts={body} />
        <h3>Le désert</h3>
        <Facts facts={desert} />
        {decor.size > 0 && (
          <>
            <h3>Les objets du décor</h3>
            <ul className="decor">
              {[...decor.values()].map(({ source, names }) => (
                <li key={source.url}>
                  <strong>{names.join(", ")}</strong>
                  <Reference source={source} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="made-up" aria-labelledby="invente">
        <h2 id="invente">C'est inventé ou simulé</h2>
        <ul>
          {invented.map(({ title, text, source }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
              {source && <Reference source={source} />}
            </li>
          ))}
        </ul>
      </section>

      <section className="person" aria-labelledby="levin">
        <h2 id="levin">Et Stéphane Lévin ?</h2>
        <p>
          Lui existe. Cet explorateur a passé 121 jours seul dans l'Arctique canadien, en 2002. Il a
          porté le sujet dont ce site s'inspire, et y annonçait une mission dans le Namib. Notre
          histoire n'est pas la sienne : nous n'avons repris ni sa vie, ni ses mots.
        </p>
        <Reference source={explorer} />
        <Reference source={subject} />
      </section>

      <footer>
        <h2>Crédits</h2>
        <ul>
          <li>
            Corps et gestes de l'explorateur :{" "}
            <a href="https://github.com/microsoft/Microsoft-Rocketbox">Microsoft Rocketbox</a>,
            allégés et recolorés. <a href="/modeles/LICENCE-explorateur.txt">Licence MIT</a>.
          </li>
          <li>
            Police Barlow Condensed : <a href="https://github.com/jpt/barlow">Jeremy Tribby</a>.
            Licence SIL Open Font 1.1.
          </li>
          <li>
            Moteur 3D : <a href="https://threejs.org">three.js</a>. Licence MIT.
          </li>
          <li>Le reste du décor, les robots et le dessin à l'encre ont été faits pour ce site.</li>
        </ul>
      </footer>
    </main>
  );
}
