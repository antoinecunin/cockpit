import { clock } from "./day";

export const litres = (n: number) => `${n.toLocaleString("fr-FR")} L`;
export const degrees = (n: number, digits = 0) =>
  `${n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits })}\u00a0°C`;

export function Status({ hour, link = "Réseau OK" }: { hour: number; link?: string }) {
  return (
    <p className="status">
      <span>{clock(hour)}</span>
      <span>{link}</span>
    </p>
  );
}

export function Figure({ value, label, alert }: { value: string; label: string; alert?: boolean }) {
  return (
    <div className={alert ? "alert" : undefined}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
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
