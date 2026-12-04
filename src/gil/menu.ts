import { levels, type Prefs } from "./prefs";

interface Actions {
  onHelp(): void;
  onChat(): void;
  onPrefs(change: Partial<Prefs>): void;
  onClippy(): void;
}

export function button(label: string, onClick: () => void): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.addEventListener("click", onClick);
  return element;
}

/** Ce qu'on peut demander à Gil, et combien il parle. */
export function createMenu({ onHelp, onChat, onPrefs, onClippy }: Actions) {
  const element = document.createElement("div");
  element.className = "gil-bubble gil-menu";
  element.id = "gil-menu";
  element.hidden = true;
  element.setAttribute("role", "group");
  element.setAttribute("aria-label", "Menu de Gil");

  const help = button("Aide-moi ici", onHelp);
  help.className = "main";
  const chat = button("Raconte", onChat);

  const label = document.createElement("label");
  const slider = document.createElement("input");
  slider.type = "range";
  slider.max = String(levels.length - 1);
  slider.setAttribute("aria-label", "Combien il parle");
  slider.addEventListener("input", () => onPrefs({ level: Number(slider.value), silent: false }));
  const ends = document.createElement("span");
  ends.className = "ends";
  ends.setAttribute("aria-hidden", "true");
  ends.innerHTML = `<span>${levels[0].name}</span><span>${levels[2].name}</span>`;
  label.append(ends, slider);
  const detail = document.createElement("p");

  let silent = false;
  const silence = button("Silence", () => onPrefs({ silent: !silent }));
  const clippy = button("Mode Clippy", onClippy);

  element.append(help, chat, label, detail, silence, clippy);

  return {
    element,
    show(prefs: Prefs, insisting: boolean, narrow: boolean) {
      const level = levels[prefs.level] ?? levels[1];
      silent = prefs.silent;
      const words = narrow ? level.onPhone : level.detail;
      slider.value = String(prefs.level);
      slider.setAttribute("aria-valuetext", `${level.name}. ${words}`);
      detail.textContent = silent ? "Il se tait, sauf si vous l'appelez." : words;
      silence.setAttribute("aria-pressed", String(silent));
      clippy.setAttribute("aria-pressed", String(insisting));
    },
  };
}
