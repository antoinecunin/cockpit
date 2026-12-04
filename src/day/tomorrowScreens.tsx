import { BODY_ALERT } from "../mission/body";
import { airTemperature } from "../mission/climate";
import { raid } from "../mission/stock";
import { Recap } from "../recap/Recap";
import {
  at,
  type Day,
  decided,
  hourOf,
  isAway,
  isSheltered,
  knowsWind,
  type Step,
  weather,
} from "./day";
import { Choice, degrees, Figure, Order, Status } from "./parts";
import type { Render } from "./Screen";
import {
  EVENING,
  extraKm,
  isCampSandy,
  isTired,
  kilometres,
  stormEnd,
  tarpReady,
  trekBody,
} from "./tomorrow";

const km = (n: number) => `${n.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km`;

/** En voyage, la radio économisée reste éteinte jusqu'au soir. */
const linkOf = (day: Day) =>
  isAway(day) ? (decided(day).radio === "panel" ? "Radio allumée" : "Radio éteinte") : "Réseau OK";

function stopCost(day: Day): string {
  const ready = tarpReady(day);
  const body = trekBody(day, ready);
  return `Abri prêt à ${at(ready)}. Votre corps : ${degrees(body, 1)}${body >= BODY_ALERT ? ", trop chaud" : ""}.`;
}

/** Les écrans du jour 38. */
export const tomorrowScreens = {
  sunrise: ({ day, onNext }) => {
    const { wind } = weather(day);
    return (
      <>
        <Status hour={hourOf(day)} link={linkOf(day)} />
        <h2>{isTired(day) ? "Allez doucement." : "Bonne route."}</h2>
        <p>
          {!knowsWind(day)
            ? "On ne sait pas s'il y aura du vent. Surveillez l'horizon."
            : wind === undefined
              ? "Pas de vent prévu. Votre seul ennemi, c'est la chaleur."
              : `Tempête de sable à ${at(wind)}. Votre téléphone vibrera bien avant.`}
        </p>
        <dl className="figures extra">
          <Figure value={`${raid.days} jours`} label="de marche" />
          <Figure value={`${raid.litres} L`} label="d'eau sur le 4x4" />
          <Figure value={degrees(airTemperature(hourOf(day)))} label="dans l'air" />
          <Figure
            value={knowsWind(day) ? (wind === undefined ? "Aucun" : `À ${at(wind)}`) : "Inconnu"}
            label="vent fort"
            alert={!knowsWind(day)}
          />
        </dl>
        <button type="button" onClick={() => onNext()}>
          Marcher
        </button>
      </>
    );
  },
  stop: ({ day, onNext }) => {
    const { wind } = weather(day);
    return (
      <>
        <Status hour={hourOf(day)} link={linkOf(day)} />
        <h2>Arrêtez-vous ici.</h2>
        <p>
          {wind === undefined
            ? "Il n'y aura pas de vent. Mais il va faire trop chaud pour marcher."
            : `La tempête arrive à ${at(wind)}. Il faut une demi-heure pour monter l'abri.`}
        </p>
        <dl className="figures extra">
          <Figure value={km(kilometres(day, hourOf(day)))} label="déjà faits" />
          <Figure value={degrees(airTemperature(hourOf(day)))} label="dans l'air" />
        </dl>
        <div className="choices">
          <Choice
            title="M'arrêter"
            cost={stopCost({ ...day, push: false })}
            onClick={() => onNext({ push: false })}
          />
          <Choice
            title="Marcher encore une heure"
            cost={`${km(extraKm(day))} de plus. ${stopCost({ ...day, push: true })}`}
            onClick={() => onNext({ push: true })}
          />
        </div>
      </>
    );
  },
  signs: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} link={linkOf(day)} />
      <h2>Tempête ? Pas sûr.</h2>
      <p>
        Un nuage de sable barre l'horizon. Il peut aussi passer à côté.{" "}
        {decided(day).radio === "panel"
          ? "À la radio, l'équipe hésite aussi."
          : "Sans les mesures d'hier, on ne peut que deviner."}
      </p>
      <div className="choices">
        <Choice
          title="Monter l'abri"
          cost={`Une demi-heure d'effort par ${degrees(airTemperature(hourOf(day)))}. Peut-être pour rien.`}
          onClick={() => onNext({ tarp: true })}
        />
        <Choice
          title="M'asseoir contre le 4x4"
          cost="Aucun effort. Mais si la tempête vient, vous serez en plein dedans."
          onClick={() => onNext({ tarp: false })}
        />
      </div>
    </>
  ),
  measures: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Finir les mesures ?</h2>
      <p>Hier, vous êtes rentré avant de connaître le vent. Ce matin, il fait bon.</p>
      <dl className="figures extra">
        <Figure value={degrees(airTemperature(hourOf(day)))} label="dans l'air" />
        <Figure value="35 min" label="de marche" />
      </dl>
      <div className="choices">
        <Choice
          title="Y retourner"
          cost="De retour avant 8 h. Vous saurez si le vent se lève aujourd'hui."
          onClick={() => onNext({ measured: true })}
        />
        <Choice
          title="Me recoucher"
          cost="Vous récupérez mieux. Le vent, vous le verrez bien."
          onClick={() => onNext({ measured: false })}
        />
      </div>
    </>
  ),
  reading: ({ day, onNext }) => {
    const { wind } = weather(day);
    return (
      <>
        <Status hour={hourOf(day)} />
        <h2>{wind === undefined ? "Pas de vent." : `Tempête à ${at(wind)}.`}</h2>
        <p>
          {wind === undefined
            ? "Rien ne bougera aujourd'hui. Vous pouvez dormir tranquille."
            : "Vous serez au camp bien avant. Couvrez les panneaux, attachez les caisses."}
        </p>
        <button type="button" onClick={() => onNext()}>
          Rentrer
        </button>
      </>
    );
  },
  crates: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>N'y mettez pas la main.</h2>
      <p>La vipère dort entre deux caisses de nourriture. Le petit robot la voit.</p>
      <div className="choices">
        <Choice
          title="Attendre qu'elle parte"
          cost="Le robot la surveille. Vous mangerez plus tard."
          onClick={() => onNext({ breakfast: "wait" })}
        />
        <Choice
          title="Manger les biscuits du voyage"
          cost="Tout de suite. Il y en aura moins sur la route."
          onClick={() => onNext({ breakfast: "rations" })}
        />
      </div>
    </>
  ),
  tidy: ({ day, onNext }) => {
    const { wind } = weather(day);
    const calm = wind === undefined;
    return (
      <>
        <Status hour={hourOf(day)} />
        <h2>{calm ? "Rien ne presse." : `Tempête à ${at(wind)}.`}</h2>
        <p>
          {calm
            ? "Vos mesures le disent : pas de vent aujourd'hui."
            : "Vous le savez depuis hier. La tente est solide, les panneaux moins."}
        </p>
        <div className="choices">
          <Choice
            title={calm ? "Préparer le voyage" : "Protéger le camp"}
            cost={
              calm
                ? "Une demi-heure. Demain, il n'y aura plus qu'à partir."
                : "Une demi-heure pour couvrir les panneaux et attacher les caisses."
            }
            onClick={() => onNext({ tidied: true })}
          />
          <Choice
            title="Dormir"
            cost={
              calm
                ? "Vous récupérez mieux. Le sac attendra ce soir."
                : "Vous récupérez mieux. Il faudra balayer après."
            }
            onClick={() => onNext({ tidied: false })}
          />
        </div>
      </>
    );
  },
  storm: ({ day, onNext }) =>
    isAway(day) && !isSheltered(day) ? (
      <Order
        icon="cover"
        title="Tête baissée"
        text="Dos au 4x4. Un foulard sur la bouche."
        action="C'est fait"
        onDone={() => onNext()}
      />
    ) : (
      <Order
        icon="stay"
        title="Restez là"
        text={isAway(day) ? "Assis, sous la bâche." : "La tente est fermée. Elle tiendra."}
        action="Je reste"
        onDone={() => onNext()}
      />
    ),
  voice: ({ day, onNext }) =>
    decided(day).radio === "panel" ? (
      <>
        <Status hour={hourOf(day)} link="Radio allumée" />
        <h2>« On est là. »</h2>
        <p>C'est l'équipe, à la radio. Elle n'a rien à vous demander. Elle reste en ligne.</p>
        <button type="button" onClick={() => onNext()}>
          Rester en ligne
        </button>
      </>
    ) : (
      <>
        <Status hour={hourOf(day)} link="Radio éteinte" />
        <h2>L'équipe ne sait rien.</h2>
        <p>Elle voit la tempête, pas vous. Votre rendez-vous radio est ce soir, à 19 h.</p>
        <div className="choices">
          <Choice
            title="Allumer la radio"
            cost="Deux mots, et tout le monde respire. Moins de batterie pour la suite."
            onClick={() => onNext({ call: "now" })}
          />
          <Choice
            title="Attendre ce soir"
            cost={`La batterie est gardée. L'équipe s'inquiète ${Math.floor(EVENING - hourOf(day))} h de plus.`}
            onClick={() => onNext({ call: "evening" })}
          />
        </div>
      </>
    ),
  calm: ({ day, onNext }) => (
    <>
      <Status hour={stormEnd(day)} link={isAway(day) ? linkOf(day) : "Pas de réseau"} />
      <h2>Rien à signaler.</h2>
      <p>
        {isCampSandy(day)
          ? "Il y a du sable sur les panneaux. Ça attendra demain."
          : "Vous allez bien. Rangez ce téléphone, et regardez dehors."}
      </p>
      <button type="button" onClick={() => onNext()}>
        Le ranger
      </button>
    </>
  ),
  end: ({ day, onNext }) => <Recap day={day} onNext={() => onNext()} />,
} satisfies Partial<Record<Step, Render>>;
