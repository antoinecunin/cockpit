import { Fold } from "../Fold";
import { clock } from "./day";

export const litres = (n: number) => `${n.toLocaleString("fr-FR")} L`;
export const degrees = (n: number, digits = 0) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}\u00a0°C`;

/** Sur téléphone, l'heure est déjà dans le récit : il ne reste que l'absence de liaison. */
export function Status({ hour, link = "Réseau OK" }: { hour: number; link?: string }) {
  const cut = link === "Pas de réseau" || link === "Radio éteinte";
  return (
    <p className="status">
      <span className="extra">{clock(hour)}</span>
      <span className={cut ? undefined : "extra"}>{link}</span>
    </p>
  );
}

interface FigureProps {
  value: string;
  label: string;
  alert?: boolean;
  /** Utile, mais pas pour décider : un téléphone ne l'affiche pas. */
  extra?: boolean;
}
export function Figure({ value, label, alert, extra }: FigureProps) {
  return (
    <div className={[alert && "alert", extra && "extra"].filter(Boolean).join(" ") || undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

/** Ce que l'outil a vérifié tout seul. Sur téléphone, la liste est repliée. */
export function Checks({ title, items }: { title: string; items: [label: string, ok: boolean][] }) {
  return (
    <Fold label={`${title} : ${items.filter(([, ok]) => ok).length} sur ${items.length}`}>
      <ul className="checks" aria-label={title}>
        {items.map(([label, ok]) => (
          <li key={label} className={ok ? undefined : "missing"}>
            <svg viewBox="0 0 20 20" role="img" aria-label={ok ? "Fait" : "Manque"}>
              <path d={ok ? "M3 11l5 5L17 4" : "M4 4l12 12M16 4L4 16"} />
            </svg>
            {label}
          </li>
        ))}
      </ul>
    </Fold>
  );
}

/** Le chemin entre le camp et la station météo, avec sa position qui avance. */
export function Route({ seconds, back }: { seconds: number; back?: boolean }) {
  return (
    <svg
      className="route"
      viewBox="0 0 300 120"
      role="img"
      aria-label="Votre position, entre le camp et la station météo, à 1,5 km"
    >
      <path className="dunes" d="M8 34q60-30 120-8t164-12M120 112q70-38 172-20M20 60q40-18 84-4" />
      <path className="way" d="M44 92C96 84 112 48 158 58S216 66 256 34" />
      <path className="tent" d="M28 92q0-20 16-20t16 20z" />
      <path className="mast" d="M256 34V8M246 12h20M250 8v8M262 8v8" />
      <text x="44" y="111" textAnchor="middle">
        Camp
      </text>
      <text x="274" y="58" textAnchor="middle">
        Station
      </text>
      <circle
        r="8"
        style={{
          animationDuration: `${seconds}s`,
          animationDirection: back ? "reverse" : "normal",
        }}
      />
    </svg>
  );
}

/** Une décision : deux réponses, avec ce que chacune coûte. */
export function Choice({
  title,
  cost,
  onClick,
}: {
  title: string;
  cost: string;
  onClick: () => void;
}) {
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
  // assis au calme, le sable passe au-dessus
  stay: (
    <>
      <path d="M6 12h44M22 24h52M6 36h30" />
      <path d="M8 70c0-34 64-34 64 0z" fill="#e8743b" />
      <path d="M32 70c0-14 16-14 16 0z" fill="#f7eed9" />
    </>
  ),
  // un foulard sur la bouche
  cover: (
    <>
      <circle cx="40" cy="36" r="28" fill="#f7eed9" />
      <path d="M29 30h2M49 30h2" />
      <path d="M12 40q28 8 56 0l-6 18-22 18-22-18z" fill="#e8743b" />
    </>
  ),
  drink: <path d="M40 5c14 22 24 32 24 46a24 24 0 0 1-48 0C16 37 26 27 40 5z" fill="#3f9fd0" />,
};

/** Écran de fatigue : une consigne, un bouton. */
export function Order(props: {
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
