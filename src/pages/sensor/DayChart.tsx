import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { clock } from "../../day/day";
import { BODY_ALERT } from "../../mission/body";
import { SUNRISE, SUNSET } from "../../mission/sun";
import { degrees, effort, type Point, reading, type Sensor } from "./simulation";

const MIN = 36.5;
const MAX = 39.5;
const MAX_WATTS = 540;
const x = (hour: number) => (hour / 24) * 1000;
const y = (body: number) => ((MAX - body) / (MAX - MIN)) * 100;
const across = (hour: number) => `${(hour / 24) * 100}%`;

/** La journée qui se dessine : le corps et son seuil, et dessous l'effort qui l'explique. */
export function DayChart({ sensor }: { sensor: Sensor }) {
  const [hover, setHover] = useState<number>();
  const now = reading(sensor);
  const points: Point[] = [...sensor.history, { hour: sensor.hour, ...now }];
  const line = points.map((p) => `${x(p.hour).toFixed(1)} ${y(p.body).toFixed(2)}`).join("L");
  const work = points
    .map((p) => `${x(p.hour).toFixed(1)} ${(100 - (p.watts / MAX_WATTS) * 100).toFixed(1)}`)
    .join("L");
  const left = x(points[0]?.hour ?? 0);
  const end = x(sensor.hour);
  const shown =
    hover === undefined ? undefined : (points.find((p) => p.hour >= hover) ?? points.at(-1));

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setHover(((e.clientX - box.left) / box.width) * 24);
  };
  const onKey = (e: KeyboardEvent) => {
    const move = { ArrowLeft: -0.25, ArrowRight: 0.25 }[e.key];
    if (!move) return;
    e.preventDefault();
    setHover(Math.min(sensor.hour, Math.max(0, (hover ?? sensor.hour) + move)));
  };

  return (
    <figure className="day-chart">
      <figcaption>Température du corps, estimée</figcaption>
      <div
        className="plot"
        role="slider"
        tabIndex={0}
        aria-label="Lire la courbe de la journée"
        aria-valuemin={0}
        aria-valuemax={24}
        aria-valuenow={Math.round((shown?.hour ?? sensor.hour) * 4) / 4}
        aria-valuetext={`${clock(shown?.hour ?? sensor.hour)} : ${degrees(shown?.body ?? now.body)}, effort ${effort(shown?.watts ?? now.watts).toLowerCase()}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(undefined)}
        onBlur={() => setHover(undefined)}
        onKeyDown={onKey}
      >
        <div className="body">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
            <clipPath id="over">
              <rect width="1000" height={y(BODY_ALERT)} />
            </clipPath>
            <path
              className="night"
              d={`M0 0H${x(SUNRISE)}V100H0zM${x(SUNSET)} 0H1000V100H${x(SUNSET)}z`}
            />
            <path className="grid" d={`M0 ${y(37)}H1000M0 ${y(39)}H1000`} />
            <path
              className="over"
              clipPath="url(#over)"
              d={`M${left} ${y(BODY_ALERT)}L${line}V${y(BODY_ALERT)}z`}
            />
            <path className="limit" d={`M0 ${y(BODY_ALERT)}H1000`} />
            <path className="line" d={`M${line}`} />
          </svg>
          {[37, 39].map((value) => (
            <span key={value} className="tick" style={{ top: `${y(value)}%` }}>
              {value}&nbsp;°C
            </span>
          ))}
          <span className="tick limit" style={{ top: `${y(BODY_ALERT)}%` }}>
            {degrees(BODY_ALERT)}&nbsp;: il vibre
          </span>
          {sensor.surges.map((hour) => (
            <span
              key={hour}
              className="forced"
              style={hour > 18 ? { right: `${100 - (hour / 24) * 100}%` } : { left: across(hour) }}
            >
              forcé
            </span>
          ))}
          <span
            className={sensor.alert ? "pin hot" : "pin"}
            style={{ left: across(sensor.hour), top: `${y(now.body)}%` }}
          />
        </div>
        <div className="work">
          <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={`M${left} 100L${work}L${end} 100z`} />
          </svg>
          <span className="tick">Effort</span>
        </div>
        {shown && (
          <>
            <span className="cursor" style={{ left: across(shown.hour) }} />
            <span
              className="tip"
              aria-hidden="true"
              style={{ left: `clamp(5.5rem, ${across(shown.hour)}, 100% - 5.5rem)` }}
            >
              {clock(shown.hour)}&nbsp;: <strong>{degrees(shown.body)}</strong>
            </span>
          </>
        )}
      </div>
      <p className="hours-axis" aria-hidden="true">
        {["Minuit", "6 h", "Midi", "18 h", "Minuit"].map((label, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: liste fixe, « Minuit » y est deux fois
          <span key={i}>{label}</span>
        ))}
      </p>
    </figure>
  );
}
