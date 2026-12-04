import { type ReactNode, useEffect, useRef, useState } from "react";
import { signalMistake } from "../gil/signals";
import { BODY_ALERT, bodyTemperature } from "../mission/body";
import { airTemperature } from "../mission/climate";
import { DAYS_LEFT, food, raid, water } from "../mission/stock";
import { Recap } from "../recap/Recap";
import {
  activities,
  advice,
  at,
  bodyPeak,
  type Choices,
  clock,
  type Day,
  decided,
  departure,
  hourOf,
  leakLitres,
  leaveBefore,
  returnHour,
  type Step,
  weather,
} from "./day";
import { Checks, Choice, degrees, Figure, litres, Order, Route, Status } from "./parts";
import { Reflex } from "./Reflex";
import { tomorrowScreens } from "./tomorrowScreens";
import { travel } from "./view";

export interface Props {
  day: Day;
  onNext: (choices?: Choices) => void;
}

/** Temps écoulé depuis l'affichage de l'écran. */
function useElapsed(): () => number {
  const start = useRef(0);
  useEffect(() => {
    start.current = performance.now();
  }, []);
  return () => Math.round(performance.now() - start.current);
}

/** L'écran de tous les jours, vu avec les yeux d'une personne épuisée. */
function Blurred({ day, onNext }: Props) {
  const elapsed = useElapsed();
  const [wrong, setWrong] = useState("");
  const body = bodyTemperature(activities(day), 15);
  const mistake = (name: string) => {
    setWrong(name);
    signalMistake();
  };
  const others = ["Historique", "Synchroniser", "Carte", "Réglages"];
  return (
    <>
      <p className="notice">
        Vous êtes épuisé : on simule votre vue. Trouvez comment vous rafraîchir.
      </p>
      <div className="haze">
        <dl className="figures">
          <Figure value={degrees(airTemperature(15))} label="dans l'air" />
          <Figure value={degrees(body, 1)} label="votre corps" />
          <Figure value={litres(water.left - leakLitres.now)} label="eau au camp" />
          <Figure value={`${food.daysLeft} jours`} label="de vivres" />
        </dl>
        <div className="menu">
          {others.slice(0, 2).map((name) => (
            <button key={name} type="button" onClick={() => mistake(name)}>
              {name}
            </button>
          ))}
          <button type="button" onClick={() => onNext({ normalScreen: elapsed() })}>
            Aller à l'ombre
          </button>
          {others.slice(2).map((name) => (
            <button key={name} type="button" onClick={() => mistake(name)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <p role="status">{wrong && `${wrong} ? Non, pas maintenant.`}</p>
    </>
  );
}

function FirstOrder({ onNext }: Pick<Props, "onNext">) {
  const elapsed = useElapsed();
  return (
    <Order
      icon="shade"
      title="À l'ombre"
      text="Sous la bâche. Asseyez-vous."
      action="J'y suis"
      onDone={() => onNext({ simpleScreen: elapsed() })}
    />
  );
}

export type Render = (props: Props) => ReactNode;

const screens: Record<Step, Render> = {
  dawn: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Partez avant {clock(leaveBefore)}.</h2>
      <p>
        Aujourd'hui : aller à la station météo
        <span className="extra">, pour savoir si le vent permet de partir demain</span>.
      </p>
      <dl className="figures">
        <Figure value={litres(water.left)} label="eau au camp" />
        <Figure value={`${food.daysLeft} jours`} label={`de vivres, pour ${DAYS_LEFT}`} extra />
        <Figure value="47 °C" label="cet après-midi" alert />
        <Figure value="35 min" label="de marche" extra />
      </dl>
      <button type="button" onClick={() => onNext()}>
        Commencer la journée
      </button>
    </>
  ),
  radio: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Sac prêt, sauf la radio.</h2>
      <Checks
        title="Le sac du voyage"
        items={[
          [`${raid.litres} L d'eau`, true],
          [`${raid.days} jours de vivres`, true],
          ["Trousse de secours", true],
          ["Téléphone chargé", true],
          ["Radio", false],
        ]}
      />
      <p>Sa batterie dure 2 jours. Votre voyage en dure {raid.days}.</p>
      <div className="choices">
        <Choice
          title="Emporter un panneau solaire"
          cost="Elle marche les 4 jours. 1 kg de plus à porter."
          onClick={() => onNext({ radio: "panel" })}
        />
        <Choice
          title="L'allumer 2 h par jour"
          cost="Rien à porter. Le reste du temps, personne ne peut vous appeler."
          onClick={() => onNext({ radio: "rationed" })}
        />
      </div>
    </>
  ),
  panels: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Du sable couvre les panneaux.</h2>
      <p>Le camp produit moins d'électricité.</p>
      <div className="choices">
        <Choice
          title="Envoyer le petit robot"
          cost="Il nettoie pendant que vous marchez. Départ à 7 h."
          onClick={() => onNext({ cleaner: "guard" })}
        />
        <Choice
          title="Nettoyer moi-même"
          cost="Une demi-heure. Départ à 7 h 30, sous un soleil plus chaud."
          onClick={() => onNext({ cleaner: "me" })}
        />
      </div>
    </>
  ),
  reflex: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <Reflex
        title="Êtes-vous bien réveillé ?"
        note="Ce soir, on comparera."
        action="Partir"
        onDone={(ms) => onNext(ms === undefined ? {} : { morningReflex: ms })}
      />
    </>
  ),
  walk: ({ day, onNext }) => (
    <>
      <Status hour={departure(day)} />
      <h2>En route.</h2>
      <p className="extra">
        {day.cleaner === "me"
          ? "Les panneaux sont propres."
          : "Au camp, le petit robot nettoie les panneaux."}
      </p>
      <dl className="figures">
        <Figure value="35 min" label="pour 1,5 km" />
        <Figure value={degrees(airTemperature(departure(day)))} label="dans l'air" extra />
      </dl>
      <Route seconds={travel.walk} />
      <button type="button" onClick={() => onNext()}>
        Arriver
      </button>
    </>
  ),
  beacon: ({ day, onNext }) => {
    const hour = hourOf(day);
    return (
      <>
        <Status hour={hour} />
        <h2>Rentrez au camp.</h2>
        <p>
          Votre corps est trop chaud.
          <span className="extra"> Mais les mesures du vent ne sont pas finies.</span>
        </p>
        <dl className="figures">
          <Figure value={degrees(BODY_ALERT, 1)} label="votre corps" alert />
          <Figure value={degrees(airTemperature(hour))} label="dans l'air" extra />
        </dl>
        <div className="choices">
          <Choice
            title="Rentrer"
            cost="Vous ne saurez pas s'il y aura du vent demain."
            onClick={() => onNext({ stayed: false })}
          />
          <Choice
            title="Finir les mesures"
            cost="Encore une demi-heure au soleil."
            onClick={() => onNext({ stayed: true })}
          />
        </div>
      </>
    );
  },
  back: ({ day, onNext }) => (
    <>
      <Status hour={returnHour(day)} />
      <h2>Retour au camp.</h2>
      <p>{day.stayed ? "Les mesures sont finies." : "Les mesures attendront."}</p>
      <dl className="figures">
        <Figure
          value={degrees(bodyTemperature(activities(day), returnHour(day)), 1)}
          label="votre corps"
          alert
        />
        <Figure value={degrees(airTemperature(returnHour(day)))} label="dans l'air" extra />
      </dl>
      <Route seconds={travel.back} back />
      <button type="button" onClick={() => onNext()}>
        Arriver
      </button>
    </>
  ),
  pump: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} link="Pas de réseau" />
      <h2>Un réservoir fuit.</h2>
      <p>La chaleur a fendu le robinet. Il fait {degrees(airTemperature(hourOf(day)))}.</p>
      <div className="choices">
        <Choice
          title="Réparer maintenant"
          cost={`Une heure au soleil. ${leakLitres.now} L perdus.`}
          onClick={() => onNext({ pump: "now" })}
        />
        <Choice
          title="Attendre le soir"
          cost={`À l'ombre. ${leakLitres.later} L perdus : une semaine d'eau.`}
          onClick={() => onNext({ pump: "later" })}
        />
      </div>
    </>
  ),
  blurred: (props) => <Blurred {...props} />,
  shade: ({ onNext }) => <FirstOrder onNext={onNext} />,
  wet: ({ onNext }) => (
    <Order
      icon="wet"
      title="Mouillez-vous"
      text="Tête, nuque, bras."
      action="C'est fait"
      onDone={() => onNext()}
    />
  ),
  drink: ({ onNext }) => (
    <Order
      icon="drink"
      title="Buvez"
      text="Petites gorgées. Message de secours envoyé par satellite."
      action="C'est bu"
      onDone={() => onNext()}
    />
  ),
  evening: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <Reflex
        title="Avez-vous récupéré ?"
        note={
          day.morningReflex
            ? `Ce matin : ${day.morningReflex} ms.`
            : "C'est votre temps de réaction."
        }
        action="Voir le conseil"
        onDone={(ms) => onNext(ms === undefined ? {} : { eveningReflex: ms })}
      />
    </>
  ),
  decision: ({ day, onNext }) => {
    const hour = hourOf(day);
    const wait = advice(day) === "postpone";
    const { wind } = weather(day);
    return (
      <>
        <Status hour={hour} />
        <h2>{wait ? "Reposez\u2011vous demain." : "Vous pouvez partir."}</h2>
        <p>
          {wait ? "Vous avez eu trop chaud aujourd'hui." : "Votre corps a récupéré."}
          <span className="extra">
            {wait
              ? " Le voyage peut attendre un jour."
              : day.stayed === false
                ? " Mais on ne sait pas s'il y aura du vent."
                : " Le voyage peut commencer à l'aube."}
          </span>
        </p>
        <dl className="figures">
          <Figure value={degrees(bodyPeak(day), 1)} label="au plus chaud" alert={wait} />
          <Figure
            value={degrees(bodyTemperature(activities(day), hour), 1)}
            label="maintenant"
            extra
          />
          <Figure
            value={day.stayed ? (wind === undefined ? "Aucun" : `À ${at(wind)}`) : "Inconnu"}
            label={day.stayed ? "vent fort demain" : "vent de demain"}
            alert={!day.stayed}
          />
          <Figure
            value={decided(day).radio === "panel" ? "4 jours" : "2 h/jour"}
            label="de radio"
            extra
          />
        </dl>
        <div className="choices">
          <Choice
            title="Partir demain"
            cost={`${raid.days} jours de marche, avec le 4x4.`}
            onClick={() => onNext({ raid: "leave" })}
          />
          <Choice
            title="Attendre un jour"
            cost={`Vous vous reposez. ${litres(water.litresPerDay)} d'eau en moins.`}
            onClick={() => onNext({ raid: "postpone" })}
          />
        </div>
      </>
    );
  },
  snake: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>N'ouvrez pas la tente.</h2>
      <p>Le petit robot a trouvé une vipère à 6 m. Que doit-il faire ?</p>
      <div className="choices">
        <Choice
          title="La surveiller"
          cost="Elle partira toute seule. Ça peut être long."
          onClick={() => onNext({ snake: "watch" })}
        />
        <Choice
          title="La chasser"
          cost="C'est plus rapide. Mais elle peut se cacher."
          onClick={() => onNext({ snake: "chase" })}
        />
      </div>
    </>
  ),
  sleep: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Dormez.</h2>
      <p>
        {day.snake === "chase"
          ? "Elle s'est glissée sous les caisses. Demain, regardez avant d'y mettre la main."
          : "Elle est repartie vers la dune. Le robot reprend sa ronde."}
      </p>
      <Checks
        title="Les tâches du jour"
        items={[
          ["Panneaux nettoyés", true],
          [day.stayed ? "Vent mesuré" : "Vent pas mesuré", day.stayed === true],
          ["Robinet réparé", true],
          [
            day.eveningReflex ? "Réflexes testés" : "Réflexes pas testés",
            day.eveningReflex !== undefined,
          ],
          ["Tour du camp par le robot", true],
        ]}
      />
      <button type="button" onClick={() => onNext()}>
        Bonne nuit
      </button>
    </>
  ),
  recap: ({ day, onNext }) => <Recap day={day} onNext={() => onNext()} />,
  ...tomorrowScreens,
};

const tones: Partial<Record<Step, string>> = {
  beacon: "hot",
  shade: "tired",
  wet: "tired",
  drink: "tired",
  snake: "night",
  sleep: "night",
  storm: "tired",
};

/** Un double-clic ne doit pas répondre à un écran qu'on n'a pas encore lu. */
const UNREAD_MS = 250;

/**
 * Un écran qui vient d'arriver. Il ignore d'abord les clics, et ne colore pas la réponse
 * qui apparaît sous une souris immobile : elle aurait l'air conseillée.
 */
function Fresh({ tone, children }: { tone: string; children: ReactNode }) {
  const [unread, setUnread] = useState(true);
  const [still, setStill] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setUnread(false), UNREAD_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div
      className={["screen", tone, unread && "unread", still && "still"].filter(Boolean).join(" ")}
      onPointerMove={(e) => {
        if (still && (e.movementX || e.movementY)) setStill(false);
      }}
    >
      {children}
    </div>
  );
}

/** L'écran de l'outil à l'étape en cours. */
export function Screen({ day, onNext }: Props) {
  const render = screens[day.step];
  return (
    <Fresh key={day.step} tone={tones[day.step] ?? ""}>
      {render({ day, onNext })}
    </Fresh>
  );
}
