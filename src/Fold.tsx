import { type ReactNode, useState } from "react";

/** Replié sur téléphone, toujours ouvert sur grand écran (voir `.fold` dans `app.css`). */
export function Fold({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="fold" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
      </button>
      <div className="folded">{children}</div>
    </>
  );
}
