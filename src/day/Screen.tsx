import { type ReactNode, useEffect, useRef, useState } from "react";
import { BODY_ALERT, bodyTemperature } from "../mission/body";
import { airTemperature } from "../mission/climate";
import { DAYS_LEFT, food, raid, water } from "../mission/stock";
import {
  activities,
  advice,
  bodyPeak,
  type Choices,
  clock,
  type Day,
  departure,
  hourOf,
  leakLitres,
  leaveBefore,
  returnHour,
  type Step,
  tomorrow,
} from "./day";
import { Reflex } from "./Reflex";

interface Props {
  day: Day;
  onNext: (choices?: Choices) => void;
}

const litres = (n: number) => `${n.toLocaleString("fr-FR")} L`;
const degrees = (n: number, digits = 0) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })} °C`;
const secondsText = (ms: number) =>
  `${(ms / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} s`;

function Status({ hour, link = "QG relié" }: { hour: number; link?: string }) {
  return (
    <p className="status">
      <span>{clock(hour)}</span>
      <span>{link}</span>
    </p>
  );
}

function Figure({ value, label, alert }: { value: string; label: string; alert?: boolean }) {
  return (
    <div className={alert ? "alert" : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Une décision : deux réponses, avec ce que chacune coûte. */
function Choice({ title, cost, onClick }: { title: string; cost: string; onClick: () => void }) {
  return (
    <button type="button" className="choice" onClick={onClick}>
      <strong>{title}</strong>
      <span>{cost}</span>
    </button>
  );
}

const icons = {
  shade: (
    <>
      <path d="M6 40 40 10l34 30z" fill="#e8743b" />
      <path d="M14 40v32M66 40v32" />
    </>
  ),
  wet: (
    <>
      <circle cx="40" cy="46" r="24" fill="#f7eed9" />
      <path d="M16 40q24-26 48 0l-4 10q-20-12-40 0z" fill="#3f9fd0" />
      <path d="M14 60v12M66 60v12" stroke="#3f9fd0" />
    </>
  ),
  drink: <path d="M40 5c14 22 24 32 24 46a24 24 0 0 1-48 0C16 37 26 27 40 5z" fill="#3f9fd0" />,
};

/** Écran de fatigue : une consigne, un bouton. */
function Order(props: {
  icon: keyof typeof icons;
  title: string;
  text: string;
  action: string;
  onDone: () => void;
}) {
  return (
    <>
      <svg viewBox="0 0 80 80" aria-hidden="true">
        <g
          fill="none"
          stroke="#1b1a2e"
          strokeWidth="5"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          {icons[props.icon]}
        </g>
      </svg>
      <h2>{props.title}</h2>
      <p>{props.text}</p>
      <button type="button" onClick={props.onDone}>
        {props.action}
      </button>
    </>
  );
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
  const others = ["Historique", "Synchroniser", "Carte", "Réglages"];
  return (
    <>
      <p className="notice">Flou simulé. Trouvez comment vous rafraîchir.</p>
      <div className="haze">
        <dl className="figures">
          <Figure value={degrees(airTemperature(15))} label="dans l'air" />
          <Figure value={degrees(body, 1)} label="votre corps" />
          <Figure value={litres(water.left - leakLitres.now)} label="eau au camp" />
          <Figure value={`${food.daysLeft} jours`} label="de vivres" />
        </dl>
        <div className="menu">
          {others.slice(0, 2).map((name) => (
            <button key={name} type="button" onClick={() => setWrong(name)}>
              {name}
            </button>
          ))}
          <button type="button" onClick={() => onNext({ normalScreen: elapsed() })}>
            Aller à l'ombre
          </button>
          {others.slice(2).map((name) => (
            <button key={name} type="button" onClick={() => setWrong(name)}>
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

function Recap({ day, onNext }: Props) {
  return (
    <>
      <h2>Le lendemain</h2>
      <p>{tomorrow(day)}</p>
      <dl className="lines">
        <div>
          <dt>Corps, au plus haut</dt>
          <dd>{degrees(bodyPeak(day), 1)}</dd>
        </div>
        <div>
          <dt>Eau restante au camp</dt>
          <dd>{litres(water.left - leakLitres[day.pump ?? "later"])}</dd>
        </div>
        {day.normalScreen !== undefined && day.simpleScreen !== undefined && (
          <div>
            <dt>Consigne trouvée à 15 h</dt>
            <dd>
              {secondsText(day.normalScreen)}, puis {secondsText(day.simpleScreen)}
            </dd>
          </div>
        )}
        {day.morningReflex !== undefined && day.eveningReflex !== undefined && (
          <div>
            <dt>Réflexes, matin et soir</dt>
            <dd>
              {day.morningReflex} et {day.eveningReflex} ms
            </dd>
          </div>
        )}
      </dl>
      <p className="small">
        Météo et corps simulés. Seuls vos temps de réponse sont mesurés, et ils restent ici.
      </p>
      <button type="button" onClick={() => onNext()}>
        Revivre la journée
      </button>
    </>
  );
}

type Render = (props: Props) => ReactNode;

const screens: Record<Step, Render> = {
  dawn: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Partez avant {clock(leaveBefore)}.</h2>
      <p>La balise est à 1,5 km. Elle mesure le vent sur la route du raid de demain.</p>
      <dl className="figures">
        <Figure value={litres(water.left)} label="eau au camp" />
        <Figure value={`${food.daysLeft} jours`} label={`de vivres, il en faut ${DAYS_LEFT}`} />
        <Figure value="47 °C" label="prévus à 15 h" alert />
        <Figure value="35 min" label="jusqu'à la balise" />
      </dl>
      <button type="button" onClick={() => onNext()}>
        Commencer la journée
      </button>
    </>
  ),
  radio: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Demain, la radio sera trop courte.</h2>
      <p>
        Elle tient 2 jours. Le raid en dure {raid.days}, avec {litres(raid.litres)} d'eau.
      </p>
      <div className="choices">
        <Choice
          title="Emporter un panneau"
          cost="Joignable 4 jours. 1 kg de plus."
          onClick={() => onNext({ radio: "panel" })}
        />
        <Choice
          title="L'allumer 2 h par jour"
          cost="Rien à porter. Injoignable le reste du temps."
          onClick={() => onNext({ radio: "rationed" })}
        />
      </div>
    </>
  ),
  panels: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Du sable sur les panneaux.</h2>
      <p>Ils chargent un tiers moins vite depuis hier.</p>
      <div className="choices">
        <Choice
          title="Envoyer CH2019"
          cost="Il balaie pendant que vous marchez. Départ à 7 h."
          onClick={() => onNext({ cleaner: "guard" })}
        />
        <Choice
          title="Le faire moi-même"
          cost="Une demi-heure. Départ à 7 h 30."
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
        action="Partir à la balise"
        onDone={(ms) => onNext(ms === undefined ? {} : { morningReflex: ms })}
      />
    </>
  ),
  walk: ({ day, onNext }) => (
    <>
      <Status hour={departure(day)} />
      <h2>Cap sur la balise.</h2>
      <p>
        {day.cleaner === "me" ? "Panneaux propres." : "CH2019 balaie les panneaux."} QrX16 porte
        l'eau.
      </p>
      <dl className="figures">
        <Figure value="35 min" label="de marche, 1,5 km" />
        <Figure value={degrees(airTemperature(departure(day)))} label="dans l'air" />
      </dl>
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
        <p>Votre corps atteint le seuil. Il manque la fin du relevé du vent.</p>
        <dl className="figures">
          <Figure value={degrees(BODY_ALERT, 1)} label="votre corps" alert />
          <Figure value={degrees(airTemperature(hour))} label="dans l'air" />
        </dl>
        <div className="choices">
          <Choice
            title="Rentrer"
            cost="35 minutes. Le vent de demain restera inconnu."
            onClick={() => onNext({ stayed: false })}
          />
          <Choice
            title="Finir le relevé"
            cost="Une demi-heure de plus au soleil."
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
      <p>{day.stayed ? "Relevé complet. QrX16 ouvre la route." : "QrX16 ouvre la route."}</p>
      <dl className="figures">
        <Figure
          value={degrees(bodyTemperature(activities(day), returnHour(day)), 1)}
          label="votre corps"
          alert
        />
        <Figure value={degrees(airTemperature(returnHour(day)))} label="dans l'air" />
      </dl>
      <button type="button" onClick={() => onNext()}>
        Arriver
      </button>
    </>
  ),
  pump: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} link="Liaison coupée" />
      <h2>Un réservoir fuit.</h2>
      <p>Le robinet a travaillé avec la chaleur. {degrees(airTemperature(hourOf(day)))} dehors.</p>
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
      title="Mouillez"
      text="Tête, nuque, bras."
      action="C'est fait"
      onDone={() => onNext()}
    />
  ),
  drink: ({ onNext }) => (
    <Order
      icon="drink"
      title="Buvez"
      text="Petites gorgées. Un message court part au QG."
      action="C'est bu"
      onDone={() => onNext()}
    />
  ),
  evening: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <Reflex
        title="Avez-vous récupéré ?"
        action="Voir le conseil"
        onDone={(ms) => onNext(ms === undefined ? {} : { eveningReflex: ms })}
      />
    </>
  ),
  decision: ({ day, onNext }) => {
    const hour = hourOf(day);
    const wait = advice(day) === "postpone";
    return (
      <>
        <Status hour={hour} />
        <h2>{wait ? "Reposez\u2011vous demain." : "Vous pouvez partir."}</h2>
        <p>
          {wait
            ? "Votre corps a trop encaissé aujourd'hui. Le raid peut attendre un jour."
            : day.stayed === false
              ? "Votre corps a récupéré. Le vent de demain, lui, reste inconnu."
              : "Votre corps a récupéré. Le raid peut commencer à l'aube."}
        </p>
        <dl className="figures">
          <Figure value={degrees(bodyPeak(day), 1)} label="au plus haut" alert={wait} />
          <Figure value={degrees(bodyTemperature(activities(day), hour), 1)} label="maintenant" />
          <Figure
            value={day.stayed ? "Midi" : "Inconnu"}
            label={day.stayed ? "vent de sable demain" : "vent de demain"}
            alert={!day.stayed}
          />
          <Figure value={day.radio === "panel" ? "4 jours" : "2 h/jour"} label="de radio" />
        </dl>
        <div className="choices">
          <Choice
            title="Partir demain"
            cost={`${raid.days} jours de marche avec QrX16.`}
            onClick={() => onNext({ raid: "leave" })}
          />
          <Choice
            title="Repousser d'un jour"
            cost={`${litres(water.litresPerDay)} d'eau de plus au camp.`}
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
      <p>CH2019 éclaire une vipère à 6 m.</p>
      <div className="choices">
        <Choice
          title="La suivre de loin"
          cost="Elle part quand elle veut."
          onClick={() => onNext({ snake: "watch" })}
        />
        <Choice
          title="La chasser"
          cost="Plus rapide. Où ira-t-elle ?"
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
          : "Elle est repartie vers la dune. CH2019 reprend sa ronde."}
      </p>
      <button type="button" onClick={() => onNext()}>
        Bonne nuit
      </button>
    </>
  ),
  recap: (props) => <Recap {...props} />,
};

const tones: Partial<Record<Step, string>> = {
  beacon: "hot",
  shade: "tired",
  wet: "tired",
  drink: "tired",
  snake: "night",
  sleep: "night",
};

/** L'écran de l'outil à l'étape en cours. */
export function Screen({ day, onNext }: Props) {
  const render = screens[day.step];
  return (
    <div className={`screen ${tones[day.step] ?? ""}`} key={day.step}>
      {render({ day, onNext })}
    </div>
  );
}
