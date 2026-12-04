import { useEffect, useMemo, useRef, useState } from "react";
import { activities, clock } from "../../day/day";
import { Fold } from "../../Fold";
import type { PageProps } from "../../Root";
import { DayChart } from "./DayChart";
import {
  degrees,
  doing,
  effort,
  isNight,
  minutesPerSecond,
  reading,
  run,
  type Sensor,
  start,
  state,
  surge,
  teamNews,
  toggleNetwork,
  toggleOrder,
} from "./simulation";
import { Torso } from "./Torso";
import "./sensor.css";

const TICK = 200;

/** Vibre pour de vrai sur un téléphone, une fois que le visiteur a touché la page. */
function vibrate() {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([250, 120, 250, 120, 250]);
}

export default function SensorPage({ day }: PageProps) {
  const today = useMemo(() => activities(day), [day]);
  const [sensor, setSensor] = useState(() => start(today));
  const [running, setRunning] = useState(true);
  const alerts = useRef(0);
  const { alert, online, order } = sensor;
  const now = doing(sensor, today);
  const values = reading(sensor);
  const { level, label } = state(sensor);
  const lastAlert = sensor.messages.find((m) => m.alert)?.id ?? 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      // onglet caché : la journée attend
      if (document.hidden) return;
      setSensor((s) => run(s, today, (minutesPerSecond(s) * TICK) / 1000));
    }, TICK);
    return () => clearInterval(timer);
  }, [running, today]);

  useEffect(() => {
    if (lastAlert > alerts.current) vibrate();
    alerts.current = lastAlert;
  }, [lastAlert]);

  const act = (change: (s: Sensor) => Sensor) => {
    setSensor(change);
    setRunning(true);
  };

  return (
    <main className="grelot" data-level={level}>
      <header>
        <h1>Grelot</h1>
        <p>
          Le petit capteur que l'explorateur porte sur la poitrine. Quand son corps chauffe trop, il
          vibre.
        </p>
      </header>

      <section className="live" aria-label="Grelot en direct">
        <div className="picture">
          <Torso sensor={sensor} now={now} />
          <p>{now.label}</p>
        </div>

        <div className="display" data-level={level} key={lastAlert}>
          <p className="when">
            <span>Jour 37, {clock(sensor.hour)}</span>
            <span>{online ? "Réseau OK" : "Pas de réseau"}</span>
          </p>
          {alert ? (
            <Order night={isNight(sensor.hour)} there={now.activity.cooling === true} />
          ) : (
            <h2>{label}</h2>
          )}
          <p className="body-value">
            <strong>{degrees(values.body)}</strong>
            <span>dans le corps, estimé</span>
          </p>
          {alert ? (
            <p className="team">{teamNews(sensor)}</p>
          ) : (
            <dl>
              <div>
                <dt>battements par minute</dt>
                <dd>{values.heart}</dd>
              </div>
              <div>
                <dt>dans l'air</dt>
                <dd>{degrees(values.air, 0)}</dd>
              </div>
              <div>
                <dt>effort</dt>
                <dd>{effort(values.watts)}</dd>
              </div>
            </dl>
          )}
        </div>
      </section>

      <div className="actions">
        <button type="button" className="surge" onClick={() => act(surge)}>
          Simuler un dépassement
        </button>
        <button
          type="button"
          aria-pressed={order?.kind === "shade"}
          onClick={() => act((s) => toggleOrder(s, "shade"))}
        >
          Le mettre à l'ombre
        </button>
        <button
          type="button"
          aria-pressed={order?.kind === "walk"}
          onClick={() => act((s) => toggleOrder(s, "walk"))}
        >
          Le faire marcher
        </button>
        <button type="button" aria-pressed={!online} onClick={() => act(toggleNetwork)}>
          Couper le réseau
        </button>
      </div>

      <div role="alert" className="spoken">
        {alert && (
          <p key={lastAlert}>
            Alerte. Grelot vibre&nbsp;: corps trop chaud.{" "}
            {online ? "L'équipe est prévenue." : "Pas de réseau, le message attend."}
          </p>
        )}
      </div>
      <p role="status" className="spoken">
        {!alert && lastAlert > 0 && "Grelot s'est calmé. Le corps est repassé sous le seuil."}
      </p>

      <section className="today" aria-label="Sa journée">
        <DayChart sensor={sensor} />
        <p className="pace">
          <span>
            Mesures simulées. Ici, une seconde dure{" "}
            {minutesPerSecond(sensor) === 1 ? "une minute" : "cinq minutes"}.
          </span>
          <button type="button" onClick={() => setRunning(!running)}>
            {running ? "Mettre en pause" : "Reprendre"}
          </button>
        </p>
      </section>

      <div className="more">
        <section>
          <h2>Pourquoi lui</h2>
          <Fold label="Où il se porte, ce qu'il mesure">
            <dl>
              <div>
                <dt>Ce qu'il mesure</dt>
                <dd>Les battements du cœur, la température de l'air et les mouvements.</dd>
              </div>
              <div>
                <dt>Où il se porte</dt>
                <dd>Au milieu de la poitrine, sur une sangle, jour et nuit.</dd>
              </div>
              <div>
                <dt>À quoi il sert</dt>
                <dd>
                  Un coup de chaleur embrouille la tête. À deux, l'autre s'en aperçoit. Lui est seul
                  pendant 121 jours.
                </dd>
              </div>
              <div>
                <dt>Pourquoi il vibre</dt>
                <dd>Ça se sent avec un sac, des gants et du vent. Même sans réseau.</dd>
              </div>
            </dl>
          </Fold>
        </section>

        <section>
          <h2>Ce que reçoit l'équipe</h2>
          {sensor.messages.length === 0 ? (
            <p>Rien pour l'instant. Grelot n'écrit que s'il y a une raison.</p>
          ) : (
            <ol>
              {sensor.messages.map((m) => (
                <li key={m.id} data-waiting={m.sentAt === undefined}>
                  <strong>{clock(m.at)}</strong> {m.text}
                  <span>
                    {m.sentAt === undefined ? "En attente du réseau" : `Reçu à ${clock(m.sentAt)}`}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section>
          <h2>Ce qui est vrai</h2>
          <p>
            Grelot n'existe pas encore. Le corps, le cœur et la météo sont calculés, avec la même
            journée que celle que vous jouez.
          </p>
          <Fold label="D'où viennent ses calculs">
            <p>
              Depuis la peau, on ne mesure pas la température à l'intérieur du corps. On peut
              l'estimer à partir du cœur&nbsp;:{" "}
              <a href="https://usariem.health.mil/index.cfm/research/products/cbt_algorithm">
                une méthode de l'armée américaine
              </a>{" "}
              tombe à 0,6&nbsp;°C près la plupart du temps.
            </p>
            <p>
              L'épuisement par la chaleur s'accompagne souvent d'un corps{" "}
              <a href="https://www.osha.gov/otm/section-3-health-hazards/chapter-4">
                entre 38 et 39&nbsp;°C
              </a>
              . Grelot prévient donc dès 38. C'est une aide, pas un diagnostic.
            </p>
          </Fold>
        </section>
      </div>
    </main>
  );
}

/** Alerte : une seule consigne à lire. */
function Order({ night, there }: { night: boolean; there: boolean }) {
  return (
    <>
      <h2>{night ? "Mouillez‑vous" : "À l'ombre"}</h2>
      <p>
        {there
          ? "Restez assis. Buvez à petites gorgées."
          : night
            ? "Asseyez-vous. Buvez."
            : "Arrêtez tout. Asseyez-vous."}
      </p>
    </>
  );
}
