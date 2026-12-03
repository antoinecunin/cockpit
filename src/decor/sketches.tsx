import type { ReactNode } from "react";

const cream = "#fffaf0";
const orange = "#e8743b";
const teal = "#2f9c94";
const blue = "#3d5a9e";
const water = "#79b8d8";
const sun = "#ffd63d";
const wood = "#7a4a38";
const sand = "#f1b878";
const ink = "#1b1a2e";

const thin = { strokeWidth: 2.5 };
/** Hachures et petits traits, comme au stylo. */
const pen = (d: string) => <path d={d} strokeWidth={2} />;
const ground = (
  <path d="M8 158c30-3 52 3 84 0s60-3 84 0 40-1 56 0M40 169h34M150 170h40" strokeWidth={2.5} />
);

const wheel = (x: number, y: number, r: number) => (
  <g key={x}>
    <circle cx={x} cy={y} r={r} fill={ink} />
    <circle cx={x} cy={y} r={r * 0.5} fill={cream} />
    <circle cx={x} cy={y} r={r * 0.12} fill={ink} />
  </g>
);

const tank = (x: number, level: number) => (
  <g key={x} transform={`translate(${x} 50)`}>
    <path d="M0 0h88v92H0z" fill={cream} />
    <path d={`M2 ${level}c14-5 28 4 42 0s28-4 42 0v${90 - level}H2z`} fill={water} {...thin} />
    <path d="M0 0h88v92H0zM22 0v92M44 0v92M66 0v92M0 31h88M0 62h88" />
    <path d="M32 0v-9h24v9" fill={ink} />
    <path d="M-4 92h96v12H-4z" fill={wood} />
    <path d="M44 80v10M36 78h16M44 84h10v7" stroke="#c93d20" />
  </g>
);

/** Le croquis de chaque objet, dans un cadre de 240 × 180. */
export const sketches: Record<string, ReactNode> = {
  dune: (
    <>
      <circle cx="52" cy="46" r="22" fill={sun} />
      <path d="M6 158C50 138 82 92 128 40c10-10 18-12 26-6 22 26 46 78 80 124z" fill={sand} />
      <path
        d="M132 36c14 22-8 38 6 60s-12 36 2 62h94C200 112 176 60 154 34c-8-6-15-5-22 2z"
        fill={orange}
      />
      {pen("M152 52l12 14M154 70l22 24M156 90l32 34M154 110l34 36M158 132l20 22")}
      {pen("M108 76l-18 30M92 108l-20 24M112 100l-14 24M120 124l-12 20M60 142l-14 8")}
      <path d="M20 128l5-8 5 8zM25 120v-4" fill={cream} {...thin} />
      {pen("M34 152c4-2 5-2 8-5M48 146c4-2 5-3 8-6M62 136c3-2 4-4 6-7M74 122l5-7M86 108l5-7")}
    </>
  ),
  water: (
    <>
      {tank(22, 4)}
      {tank(128, 40)}
      <path d="M4 30C60 44 176 46 236 22l-12-14C170 26 70 24 16 12z" fill={orange} />
      <path d="M8 30v128M232 24v134" />
      {ground}
    </>
  ),
  antenna: (
    <>
      <path d="M62 94l96-46 26 34-96 48z" fill={cream} />
      <path d="M62 94v8l26 36v-8zM88 130v8l96-48v-8z" fill={orange} />
      {pen("M78 94l74-35M86 106l74-35M94 118l74-35M94 80l24 34M118 69l24 34M142 57l24 34")}
      <path d="M126 119v22M126 141l-40 18M126 141l42 17M126 141l2 24" strokeWidth={5} />
      <path d="M62 60c-8-16 0-32 16-38M76 62c-4-9 0-18 9-21" />
      <path
        d="M196 14l14 8-8 14-14-8zM190 12l-18-10-8 12 20 12M210 36l18 10 6-12-20-11"
        fill={blue}
        {...thin}
      />
      {ground}
    </>
  ),
  tent: (
    <>
      <path d="M26 158C30 78 70 34 120 34s90 44 94 124z" fill={cream} />
      <path d="M120 34c30 22 46 62 48 124h46C210 78 170 34 120 34z" fill={sand} />
      <path
        d="M120 34C88 56 74 96 72 158M120 34c32 22 46 62 48 124"
        stroke={orange}
        strokeWidth={6}
      />
      <path d="M26 158C30 78 70 34 120 34s90 44 94 124" />
      <path d="M86 158c0-36 12-58 34-58s34 22 34 58z" fill={orange} />
      <path d="M96 158c0-28 8-44 24-44s24 16 24 44z" fill={sun} />
      <path d="M120 114v44" {...thin} />
      <path d="M36 104L6 156M204 104l30 52" {...thin} />
      {pen("M182 92l18 22M180 108l24 28M182 126l20 24M184 144l8 10")}
      {ground}
    </>
  ),
  panels: (
    <>
      <circle cx="196" cy="34" r="18" fill={sun} />
      {pen("M196 6v-4M222 20l5-4M226 42h6M166 24l-6-4M164 44l-6 2")}
      <path d="M72 66v90M196 66v90M46 122v36M170 122v36" strokeWidth={5} />
      <path d="M56 58h148l-24 68H26z" fill={blue} />
      <path
        d="M93 58l-27 68M130 58l-27 68M167 58l-27 68M44 92h148"
        stroke={cream}
        strokeWidth={3}
      />
      <path d="M28 120c24-18 34-6 56-14s30 6 52 0 30 4 48 4l-4 16H26z" fill={sand} {...thin} />
      <path d="M56 58h148l-24 68H26z" />
      {pen("M60 118l2 1M84 114l2 1M108 118l2 1M134 115l2 1M158 119l2 1")}
      {ground}
    </>
  ),
  truck: (
    <>
      <path d="M96 96l6-58h44l14 54" />
      <path d="M92 32h62v9H92z" fill={blue} />
      <path d="M124 32v-9h14v9z" fill={ink} />
      <path d="M100 38L90 4" {...thin} />
      <circle cx="90" cy="4" r="3" fill="#c93d20" />
      <path d="M104 92l-6-38h12l6 28h24v12z" fill="#a08cb0" />
      <path d="M14 92h94v22H14z" fill={teal} />
      <path d="M60 64h40v28H60z" fill={orange} />
      <path d="M20 58h15v34H20zM38 58h15v34H38z" fill={water} />
      {pen("M60 73h40M24 58v-5h7v5M42 58v-5h7v5")}
      <path d="M108 100l46-12h48c12 2 20 10 22 30H108z" fill={cream} />
      <path d="M108 112h114v8H108z" fill={orange} {...thin} />
      <circle cx="214" cy="102" r="6" fill={sun} {...thin} />
      <path d="M22 116h186v10H22z" fill={ink} />
      {wheel(54, 134, 25)}
      {wheel(180, 134, 25)}
      {ground}
    </>
  ),
  guard: (
    <>
      <path d="M62 78L54 22" {...thin} />
      <circle cx="54" cy="20" r="4" fill="#c93d20" />
      <path d="M112 78l62-50" strokeWidth={5} />
      <rect
        x="150"
        y="14"
        width="62"
        height="20"
        rx="9"
        fill={orange}
        transform="rotate(8 181 24)"
      />
      {pen("M158 32v7M168 34v7M178 35v7M188 37v7M198 38v7")}
      <rect x="34" y="78" width="164" height="46" rx="12" fill={cream} />
      <path d="M34 106h164v10c0 5-5 8-12 8H46c-8 0-12-3-12-8z" fill={orange} />
      <path d="M126 78V62c0-5 4-8 10-8h22c6 0 10 3 10 8v16z" fill={ink} />
      <path d="M132 64h30" stroke="#8ff0e0" strokeWidth={7} />
      {wheel(72, 134, 24)}
      {wheel(162, 134, 24)}
      {ground}
    </>
  ),
  tree: (
    <>
      <path
        d="M100 160c8-30 6-48-6-64C82 82 60 80 40 66l4-7c20 10 40 12 54 20-4-20-18-32-22-54l8-2c6 18 16 28 22 44 6-18 4-34 12-56l8 2c-6 22-2 40-8 62 14-10 22-24 40-34l26-20 5 6-24 22c-18 14-30 30-42 46-8 14-8 32 5 65z"
        fill={wood}
      />
      <path
        d="M156 46c4-12 2-20 8-32M60 70c-8 4-14 4-24 14M184 32c10 0 16-4 24-4M80 40c-6-2-12-8-20-10"
        strokeWidth={5}
      />
      {pen("M108 150c4-16 4-28 0-42M116 152c2-14 2-24 2-34M108 92c-2-6-5-9-10-12M128 92l14-16")}
      <path d="M72 160c14-8 24-4 28 0M128 160c8-6 18-5 28 1" />
      {ground}
    </>
  ),
  station: (
    <>
      <path d="M120 116l-44 44M120 116l46 42M120 116l4 50" strokeWidth={5} />
      <path d="M120 22v96" strokeWidth={6} />
      <path d="M78 24h84" />
      <path d="M78 14a10 10 0 0 1 0 20z" fill={orange} />
      <path d="M162 14a10 10 0 0 0 0 20z" fill={cream} />
      <path d="M102 44h56l14 24h-58z" fill={blue} />
      <path d="M121 44l12 24M140 44l13 24M108 56h57" stroke={cream} strokeWidth={2.5} />
      <path d="M98 78h46v42H98z" fill={cream} />
      <path d="M128 84h10v10h-10z" fill="#c93d20" {...thin} />
      {pen("M104 88h16M104 96h16M104 104h28M104 112h20")}
      {pen(
        "M10 40c16-8 26 6 42-2M18 56c12-6 20 4 32-2M184 36c14-8 24 6 42-2M190 52c10-5 16 3 28-2",
      )}
      {ground}
    </>
  ),
  backpack: (
    <>
      <rect x="62" y="136" width="116" height="24" rx="12" fill={sun} />
      {pen("M70 148c0-5 8-5 8 0s-5 5-5 1")}
      <path
        d="M70 46c0-8 6-12 14-12h72c8 0 14 4 14 12v80c0 8-5 12-14 12H84c-9 0-14-4-14-12z"
        fill={teal}
      />
      <path
        d="M64 48c0-20 14-30 56-30s56 10 56 30c0 6-4 10-10 10H74c-6 0-10-4-10-10z"
        fill={orange}
      />
      <rect x="84" y="84" width="72" height="42" rx="8" fill={orange} />
      <path d="M84 98h72M100 58v20M140 58v20" />
      <path d="M95 72h10v10H95zM135 72h10v10h-10z" fill={cream} {...thin} />
      <path d="M108 18c0-12 24-12 24 0" />
      <path d="M170 70h14c4 0 6 2 6 6v42c0 4-2 6-6 6h-14z" fill={water} />
      <path d="M174 70v-8h10v8" fill={ink} />
      {pen("M76 120l0-40M92 108h20M92 116h12")}
      {ground}
    </>
  ),
};
