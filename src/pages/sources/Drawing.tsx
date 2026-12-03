import type { ReactNode } from "react";

const drawings = {
  shade: (
    <>
      <path d="M8 62 50 22l42 40z" fill="#e8743b" />
      <path d="M18 62v26M82 62v26M4 88h92" />
      <path d="M50 66c6 8 9 11 9 15a9 9 0 0 1-18 0c0-4 3-7 9-15z" fill="#3f9fd0" />
    </>
  ),
  screen: (
    <>
      <rect x="26" y="6" width="48" height="88" rx="9" fill="#ffd63d" />
      <path d="M36 34h28" strokeWidth="9" />
      <rect x="35" y="56" width="30" height="27" rx="5" fill="#1b1a2e" />
    </>
  ),
  night: (
    <>
      <rect x="26" y="6" width="48" height="88" rx="9" fill="#120808" />
      <path d="M36 30h28M36 42h18" stroke="#ff6a4d" strokeWidth="6" />
      <rect x="35" y="60" width="30" height="20" rx="4" fill="#2a0f0c" stroke="#ff6a4d" />
    </>
  ),
  tree: (
    <>
      <path d="M2 90q48-9 96 0" />
      <path
        d="M44 88c4-18 2-30-4-40L22 34l-6-16M40 48l-2-28 8-12M46 60l20-18 4-22M66 42l18-8M22 34 8 36"
        strokeWidth="7"
      />
      <path d="M44 88c8-14 6-22 4-30" strokeWidth="9" />
    </>
  ),
  beetle: (
    <>
      <path d="M2 90 98 74" />
      <path d="M60 62 78 74M50 56l-2 25M40 64 28 84M66 46l22 12" />
      <ellipse cx="54" cy="42" rx="17" ry="29" transform="rotate(38 54 42)" fill="#1b1a2e" />
      <circle cx="33" cy="69" r="8" fill="#1b1a2e" />
      <path d="M60 16 40 60" stroke="#f7eed9" strokeWidth="2.5" />
      <g fill="#3f9fd0" strokeWidth="3">
        <circle cx="46" cy="18" r="5" />
        <circle cx="34" cy="36" r="5" />
        <circle cx="22" cy="56" r="5" />
      </g>
    </>
  ),
  viper: (
    <>
      <path d="M2 66q24-12 48-8t48-4v42H2z" fill="#e8a65a" />
      <path d="M27 59c4-15 42-17 46-3" fill="#c98642" />
      <g fill="#ffd63d">
        <circle cx="40" cy="46" r="8" />
        <circle cx="60" cy="45" r="8" />
      </g>
      <path d="M40 41v10M60 40v10" />
      <path d="M12 80q10-6 20 0t20 0M62 86q8-5 16 0" strokeWidth="3" />
    </>
  ),
  crow: (
    <>
      <path d="M2 92h96" />
      <path d="M44 74v18M56 74v18" />
      <path d="M62 20c14 6 14 40 0 54-12 8-28 4-34-4L6 82l14-30c6-16 20-34 42-32z" fill="#1b1a2e" />
      <path d="M66 42c6 8 4 24-6 30-8-6-8-22 6-30z" fill="#fff" />
      <path d="m74 22 20-4-18 11 16 8-20-1z" fill="#1b1a2e" strokeWidth="3" />
      <circle cx="64" cy="27" r="3" fill="#f7eed9" stroke="none" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type DrawingName = keyof typeof drawings;

export function Drawing({ name }: { name: DrawingName }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <g
        fill="none"
        stroke="#1b1a2e"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {drawings[name]}
      </g>
    </svg>
  );
}
