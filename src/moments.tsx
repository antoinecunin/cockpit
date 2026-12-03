import type { ReactNode } from "react";
import { DAYS_LEFT, food, raid, water } from "./mission/stock";

/** Ce que l'outil affiche à un moment de la journée. */
export interface Moment {
  hour: number;
  label: string;
  title: string;
  story: string;
  tone?: "hot" | "tired" | "night";
  screen: ReactNode;
  action: string;
}

const litres = (n: number) => `${n.toLocaleString("fr-FR")} L`;

function Status({ hour }: { hour: string }) {
  return (
    <p className="status">
      <span>{hour}</span>
      <span>QG relié</span>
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

function Drop() {
  return (
    <svg viewBox="0 0 60 80" aria-hidden="true">
      <path
        d="M30 4C44 26 54 38 54 52a24 24 0 0 1-48 0C6 38 16 26 30 4z"
        fill="#3f9fd0"
        stroke="#1b1a2e"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path
        d="M17 52a13 13 0 0 0 11 13"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export const moments: [Moment, ...Moment[]] = [
  {
    hour: 6.35,
    label: "6 h 20",
    title: "Jour 37, 6 h 20",
    story: "Le soleil vient de se lever. Demain, je pars 4 jours.",
    screen: (
      <>
        <Status hour="6 h 20" />
        <h2>Partez avant 8 h.</h2>
        <p>Après, il fera trop chaud pour marcher chargé.</p>
        <dl className="figures">
          <Figure value={litres(water.left)} label="eau au camp" />
          <Figure value={`${food.daysLeft} jours`} label={`de vivres, il en faut ${DAYS_LEFT}`} />
          <Figure value={litres(raid.litres)} label="chargés pour le raid" />
          <Figure value={`2 j sur ${raid.days}`} label="radio trop courte" alert />
        </dl>
      </>
    ),
    action: "Je pars",
  },
  {
    hour: 10.5,
    label: "10 h 30",
    title: "10 h 30, à 1,5 km du camp",
    story: "Le capteur vibre sur ma poitrine.",
    tone: "hot",
    screen: (
      <>
        <Status hour="10 h 30" />
        <h2>Faites demi-tour.</h2>
        <p>Votre corps chauffe plus vite que prévu. Le camp est à 35 minutes.</p>
        <dl className="figures">
          <Figure value="38,4 °C" label="votre corps" alert />
          <Figure value="39 °C" label="dans l'air" />
        </dl>
      </>
    ),
    action: "Ramenez-moi",
  },
  {
    hour: 15,
    label: "15 h",
    title: "15 h, au camp",
    story: "Je lis trois fois la même ligne sans comprendre. Alors l'écran se vide.",
    tone: "tired",
    screen: (
      <>
        <Drop />
        <h2>Buvez</h2>
        <p>Un grand verre, lentement.</p>
      </>
    ),
    action: "C'est bu",
  },
  {
    hour: 19.35,
    label: "19 h 20",
    title: "19 h 20",
    story: "La liaison revient avec la fraîcheur.",
    screen: (
      <>
        <Status hour="19 h 20" />
        <h2>Vous allez mieux.</h2>
        <p>Réflexes revenus à la normale.</p>
        <dl className="figures">
          <Figure value="31 °C" label="ça descend" />
          <Figure value="37,1 °C" label="votre corps" />
        </dl>
        <p>Le QG a tout reçu : 4 h 10 de mesures gardées hors ligne.</p>
      </>
    ),
    action: "Faire le bilan du jour",
  },
  {
    hour: 23,
    label: "23 h",
    title: "23 h",
    story: "Le petit robot tourne autour du camp. Je peux dormir.",
    tone: "night",
    screen: (
      <>
        <Status hour="23 h 00" />
        <h2>Dormez.</h2>
        <p>Rien autour du camp. CH2019 veille et vous réveillera s'il voit un serpent.</p>
      </>
    ),
    action: "Bonne nuit",
  },
];
