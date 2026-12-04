import { dayNumber, decided, hourOf, isAway, isTomorrow } from "../../day/day";
import { Fold } from "../../Fold";
import { raid } from "../../mission/stock";
import type { PageProps } from "../../Root";
import "./team.css";
import { at, CUT, moments, notStarted, sampleDay, situation } from "./watch";

const elsewhere = [
  {
    place: "Une base polaire",
    text: "En hiver, aucun avion ne vient pendant des mois. L'alerte de chaleur devient une alerte de froid, et le test de réflexes surveille la longue nuit.",
    source: "ESA, l'hiver à Concordia (en anglais)",
    url: "https://www.esa.int/Science_Exploration/Human_and_Robotic_Exploration/Concordia/The_long_winter_ahead",
  },
  {
    place: "Un marin seul en course",
    text: "Le médecin est à terre et ne peut que parler. L'outil surveille le sommeil plus que la chaleur, et se lit d'une main, mouillé, dans le noir.",
    source: "Le Quotidien du Médecin, le médecin du Vendée Globe",
    url: "https://www.lequotidiendumedecin.fr/actus-medicales/telemedecine-en-haute-mer-le-medecin-du-vendee-globe-raconte-sa-course-video",
  },
  {
    place: "Un agriculteur en pleine canicule",
    text: "Il travaille dehors, parfois seul, loin des autres. L'heure limite reste ; le message de secours va au voisin le plus proche.",
    source: "INRS, travailler par forte chaleur",
    url: "https://www.inrs.fr/risques/chaleur/periodes-forte-chaleur.html",
  },
];

function List({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export default function TeamPage({ day: played }: PageProps) {
  const sample = notStarted(played);
  const day = sample ? sampleDay : played;
  const now = situation(day);
  const past = moments(day);
  const tomorrow = isTomorrow(day);
  const { radio } = tomorrow ? decided(day) : day;
  const silence = tomorrow && isAway(day) ? "Rien. Radio éteinte." : "Rien. Réseau coupé.";
  return (
    <main className="team">
      <h1>Pendant ce temps, l'équipe</h1>
      <p className="lead">
        Elle est à des milliers de kilomètres. Elle ne voit que ce que le téléphone lui envoie.
      </p>
      {sample && (
        <p className="sample">
          Votre journée n'a pas commencé. Voici une journée d'exemple, arrêtée à {at(hourOf(day))}.
        </p>
      )}

      <section className={now.alert ? "now alert" : "now"} aria-labelledby="situation">
        <p className="when">
          Jour {dayNumber(day)}, {at(hourOf(day))}
        </p>
        <h2 id="situation">{now.title}</h2>
        <p>{now.text}</p>
        <div className="knowledge">
          <List title="On sait" items={now.known} />
          <List title="On ne sait pas" items={now.unknown} />
        </div>
        <p className="todo">
          <strong>À faire</strong> {now.todo}
        </p>
      </section>

      <section aria-labelledby="journee-equipe">
        <h2 id="journee-equipe">La journée, vue des deux côtés</h2>
        <table>
          <thead>
            <tr>
              <th scope="col">Heure</th>
              <th scope="col">L'équipe reçoit</th>
              <th scope="col">Sur place</th>
            </tr>
          </thead>
          <tbody>
            {past.map(({ hour, team, there, alert }) => (
              <tr
                key={hour}
                className={!team || (!tomorrow && hour > CUT && hour < 19) ? "cut" : undefined}
              >
                <th scope="row">{at(hour)}</th>
                <td className={alert ? "received alert" : "received"}>{team ?? silence}</td>
                <td>{there}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {radio && day.raid !== "postpone" && (
        <section aria-labelledby="voyage">
          <h2 id="voyage">
            {tomorrow
              ? `Pendant ses ${raid.days} jours de marche`
              : `${day.raid === "leave" ? "Demain, il part" : "S'il part demain"} pour ${raid.days} jours`}
          </h2>
          <div className={`radio ${radio}`} aria-hidden="true">
            {Array.from({ length: 24 }, (_, hour) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: les heures ne changent pas de place
              <span key={hour} />
            ))}
          </div>
          <p className="scale" aria-hidden="true">
            <span>Minuit</span>
            <span>Midi</span>
            <span>Minuit</span>
          </p>
          <p>
            {radio === "panel"
              ? "Il emporte un panneau solaire. Sa radio reste allumée : l'équipe peut l'appeler à toute heure."
              : "Radio allumée 2 h par jour, le soir. Les 22 autres, l'équipe ne peut pas l'appeler. S'il rate un rendez-vous, il faut attendre le lendemain pour savoir si c'est grave."}
          </p>
        </section>
      )}

      <section aria-labelledby="ailleurs">
        <h2 id="ailleurs">Même outil, autre désert</h2>
        <Fold label="Sur la glace, en mer, aux champs">
          <ul className="elsewhere">
            {elsewhere.map(({ place, text, source, url }) => (
              <li key={place}>
                <h3>{place}</h3>
                <p>{text}</p>
                <a href={url}>{source}</a>
              </li>
            ))}
          </ul>
        </Fold>
      </section>
      <p className="note">
        L'équipe, ses messages et les coupures sont simulés. Personne n'est prévenu pour de vrai.
      </p>
    </main>
  );
}
