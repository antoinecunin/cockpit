import { Children, type ComponentProps, isValidElement, type ReactNode } from "react";
import { advance, type Choices, type Day } from "../../src/day/day";
import { epilogue, eve, nextLabel } from "../../src/day/epilogue";
import { Checks, Choice, Figure, Order, Route, Status } from "../../src/day/parts";
import { Reflex, SKIP } from "../../src/day/Reflex";
import { crowded, firstOrder, screens } from "../../src/day/Screen";

/**
 * Lit l'écran du site web sans l'afficher : les textes ne sont écrits qu'une fois, dans `src/day`.
 * Choisir une réponse appelle le bouton du site : la suite est donc la même des deux côtés.
 */
export interface View {
  title: string;
  texts: string[];
  link?: string | undefined;
  figures: ComponentProps<typeof Figure>[];
  checks?: ComponentProps<typeof Checks>;
  route?: boolean;
  /** Épuisé ou dans la tempête : une seule consigne. */
  order?: boolean;
  answers: Answer[];
}

export interface Answer {
  title: string;
  cost?: string;
  /** La partie après cette réponse. La même partie si la réponse était mauvaise. */
  next: () => Day;
}

/** Les mots d'un morceau d'écran. */
export function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => {
      if (!isValidElement<{ children?: ReactNode }>(child)) return String(child);
      return textOf(child.props.children);
    })
    .join("");
}

export function read(day: Day): View {
  const view: View = { title: "", texts: [], figures: [], answers: [] };
  const after = (choices?: Choices) => advance(day, choices);
  /** Ce que donne un clic sur ce bouton. */
  const click = (press: (() => void) | undefined) => () => {
    captured = day;
    press?.();
    return captured;
  };
  let captured = day;
  const onNext = (choices?: Choices) => {
    captured = after(choices);
  };

  // les écrans qui se jouent dans le temps : le site les mesure, pas le terminal
  switch (day.step) {
    case "recap":
      view.title = "Et demain ?";
      view.texts.push(eve(day));
      view.answers.push({ title: nextLabel(day), next: after });
      return view;
    case "end": {
      const { title, text, lesson } = epilogue(day);
      view.title = title;
      view.texts.push(text, lesson);
      view.answers.push({ title: nextLabel(day), next: after });
      return view;
    }
    case "blurred":
      view.texts.push(crowded.notice);
      view.figures = crowded.figures(day).map(([value, label]) => ({ value, label }));
      view.answers = crowded.menu.map((title) => ({
        title,
        next: () => (title === crowded.answer ? after() : day),
      }));
      return view;
    case "shade":
      view.title = firstOrder.title;
      view.texts.push(firstOrder.text);
      view.order = true;
      view.answers.push({ title: firstOrder.action, next: after });
      return view;
  }

  const walk = (node: ReactNode): void => {
    for (const child of Children.toArray(node)) {
      if (!isValidElement<Record<string, never>>(child)) continue;
      const { type } = child;
      const props = child.props as unknown;
      if (type === Status) {
        view.link = (props as ComponentProps<typeof Status>).link ?? "Réseau OK";
      } else if (type === Figure) {
        view.figures.push(props as ComponentProps<typeof Figure>);
      } else if (type === Checks) {
        view.checks = props as ComponentProps<typeof Checks>;
      } else if (type === Route) {
        view.route = true;
      } else if (type === Choice) {
        const { title, cost, onClick } = props as ComponentProps<typeof Choice>;
        view.answers.push({ title, cost, next: click(onClick) });
      } else if (type === Order) {
        const { title, text, action, onDone } = props as ComponentProps<typeof Order>;
        view.title = title;
        view.texts.push(text);
        view.order = true;
        view.answers.push({ title: action, next: click(onDone) });
      } else if (type === Reflex) {
        const { title, note, onDone } = props as ComponentProps<typeof Reflex>;
        view.title = title;
        view.texts.push(`Ce test mesure vos réflexes : il se fait au doigt, sur le web. ${note}`);
        view.answers.push({ title: SKIP, next: click(() => onDone()) });
      } else if (type === "h2") {
        view.title = textOf(child.props.children);
      } else if (type === "p") {
        view.texts.push(textOf(child.props.children));
      } else if (type === "button") {
        const { children, onClick } = props as ComponentProps<"button">;
        const press = onClick as (() => void) | undefined;
        view.answers.push({ title: textOf(children), next: click(press) });
      } else if (typeof type === "string" || typeof type === "symbol") {
        walk(child.props.children);
      } else {
        throw new Error(`Écran « ${day.step} » : un élément n'a pas de version terminal.`);
      }
    }
  };
  walk(screens[day.step]({ day, onNext }));
  return view;
}
