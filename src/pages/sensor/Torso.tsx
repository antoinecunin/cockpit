import { type Doing, isNight, type Sensor, state } from "./simulation";

/** L'explorateur, du cou à la taille, avec Grelot sur la poitrine. */
export function Torso({ sensor, now }: { sensor: Sensor; now: Doing }) {
  const { level } = state(sensor);
  const night = isNight(sensor.hour);
  const { shade } = now.activity;
  return (
    <svg
      className="torso"
      data-level={level}
      data-night={night}
      data-walking={now.walking}
      viewBox="-70 16 620 318"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Grelot, un petit boîtier rond tenu par une sangle sur la poitrine de l'explorateur. ${now.label}.`}
    >
      {now.asleep ? (
        // couché sous la tente, vu d'en haut
        <g className="bed">
          <rect className="floor" x="-200" width="880" height="420" />
          <rect className="mat" x="-24" y="-20" width="528" height="460" rx="30" />
          <rect className="pillow" x="96" y="-60" width="288" height="136" rx="34" />
        </g>
      ) : (
        <>
          <rect className="sky" x="-200" width="880" height="420" />
          {night ? (
            <path
              className="stars"
              d="M60 60h.1M120 130h.1M410 50h.1M440 150h.1M30 190h.1M360 100h.1M90 40h.1M-30 90h.1M520 80h.1"
            />
          ) : (
            <circle className="sun" cx="430" cy="96" r="34" />
          )}
          <path className="dune far" d="M-200 290Q-60 190 70 240T330 220T680 280V420H-200z" />
          <path className="dune" d="M-200 350Q-40 250 130 310T420 280T680 340V420H-200z" />
        </>
      )}

      <g className="figure">
        <path className="skin" d="M200 20V76Q240 130 280 76V20z" />
        <path className="skin" d="M172 -40V4Q180 50 240 54Q300 50 308 4V-40z" />
        <path
          className="shirt"
          d="M188 84Q120 96 84 124Q50 152 40 250L30 440H450L440 250Q430 152 396 124Q360 96 292 84L240 260z"
        />
        <path className="skin" d="M190 82Q240 122 290 82L286 150L240 282L194 150z" />
        <path className="fold" d="M94 250Q102 330 92 420M386 250Q378 330 388 420M240 282V420" />
        <path
          className="fold thin"
          d="M122 190q22 12 40 8M358 190q-22 12-40 8M120 330l26-12M360 330l-26-12"
        />
        <path className="button" d="M252 316h.1M252 372h.1" />
        <path
          className="collar"
          d="M188 84L158 106L174 180L208 132zM292 84L322 106L306 180L272 132z"
        />
        <path className="scarf" d="M180 62Q240 108 300 62L306 96Q240 146 174 96z" />
        <path className="fold thin" d="M190 84Q240 122 292 82M204 98l20 18" />
        {now.walking && (
          <path
            className="bag"
            d="M112 106L146 94Q170 220 148 420H112Q136 240 112 106zM368 106L334 94Q310 220 332 420H368Q344 240 368 106z"
          />
        )}
        <path className="strap" d="M47 194Q240 236 433 194L437 222Q240 262 43 222z" />
        {now.asleep && <path className="blanket" d="M-60 292Q90 272 240 290T540 284V440H-60z" />}
        {/* Le boîtier est dessiné après l'ombre : son voyant se voit aussi dans le noir */}
        {(shade || night) && <path className="shadow" d="M-400 -400H900V900H-400z" />}
        <g className="device">
          <circle className="case" cx="240" cy="226" r="46" />
          <circle className="light" cx="240" cy="226" r="30" />
          <path className="grille" d="M224 226h32" />
          <circle className="dot" cx="224" cy="226" r="5" />
          <circle className="dot" cx="256" cy="226" r="5" />
        </g>
      </g>

      {shade && !night && (
        <path
          className="cloth"
          d="M-200 -20H680V36Q560 68 460 40Q350 72 240 42Q130 72 20 40Q-90 68 -200 36z"
        />
      )}
      {level === "hot" && (
        <g className="buzz">
          <path d="M172 180q-24 46 0 92M152 166q-32 60 0 120M308 180q24 46 0 92M328 166q32 60 0 120" />
          <g transform="translate(446 262) rotate(-8)">
            <path
              className="burst"
              d="M-86 -8l22-12-8-24 32 10 12-22 22 18 26-16 4 24 34-2-14 24 24 16-30 8 2 24-30-10-18 18-18-18-30 12 2-24z"
            />
            <text textAnchor="middle" y="14">
              BZZZ
            </text>
          </g>
        </g>
      )}
    </svg>
  );
}
