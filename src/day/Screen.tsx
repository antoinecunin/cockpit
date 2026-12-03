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
  leaveBefore,
  returnHour,
  type Step,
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
          <Figure value={litres(water.left)} label="eau au camp" />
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
      <h2>Votre jour 37</h2>
      <dl className="lines">
        <div>
          <dt>Corps, au plus haut</dt>
          <dd>{degrees(bodyPeak(day), 1)}</dd>
        </div>
        <div>
          <dt>Relevé de la balise</dt>
          <dd>{day.stayed ? "complet" : "à finir"}</dd>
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
        <div>
          <dt>Raid de 4 jours</dt>
          <dd>{day.raid === "postpone" ? "repoussé" : "départ demain"}</dd>
        </div>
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
      <p>Après, il fera trop chaud pour marcher chargé.</p>
      <dl className="figures">
        <Figure value={litres(water.left)} label="eau au camp" />
        <Figure value={`${food.daysLeft} jours`} label={`de vivres, il en faut ${DAYS_LEFT}`} />
        <Figure value={litres(raid.litres)} label="chargés pour le raid" />
        <Figure value={`2 j sur ${raid.days}`} label="radio trop courte" alert />
      </dl>
      <button type="button" onClick={() => onNext()}>
        Régler la radio
      </button>
    </>
  ),
  radio: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>La radio lâche au jour 2.</h2>
      <p>Le raid de demain en dure {raid.days}.</p>
      <div className="choices">
        <Choice
          title="Emporter un panneau"
          cost="Elle tient 4 jours. 1 kg de plus."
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
        <h2>Faites demi-tour.</h2>
        <p>Votre corps atteint le seuil. Le camp est à 35 minutes.</p>
        <dl className="figures">
          <Figure value={degrees(BODY_ALERT, 1)} label="votre corps" alert />
          <Figure value={degrees(airTemperature(hour))} label="dans l'air" />
        </dl>
        <div className="choices">
          <Choice
            title="Rentrer"
            cost="Le relevé de la balise attendra."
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
      text="Petites gorgées. Le QG est prévenu."
      action="C'est bu"
      onDone={() => onNext()}
    />
  ),
  evening: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <Reflex
        action="Voir le bilan"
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
            : "Votre corps a récupéré. Le raid peut commencer à l'aube."}
        </p>
        <dl className="figures">
          <Figure value={degrees(bodyPeak(day), 1)} label="au plus haut" alert={wait} />
          <Figure value={degrees(bodyTemperature(activities(day), hour), 1)} label="maintenant" />
        </dl>
        <div className="choices">
          <Choice
            title="Partir demain"
            cost={day.radio === "panel" ? "Joignable les 4 jours." : "Joignable 2 h par jour."}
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
      <p>CH2019 voit un serpent à 6 m. Il l'éclaire et le suit.</p>
      <button type="button" onClick={() => onNext()}>
        Je reste dedans
      </button>
    </>
  ),
  sleep: ({ day, onNext }) => (
    <>
      <Status hour={hourOf(day)} />
      <h2>Dormez.</h2>
      <p>Il est reparti vers la dune. CH2019 veille.</p>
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
