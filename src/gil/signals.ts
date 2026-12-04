/** Ce que l'écran de l'outil et Gil se font savoir. */
export const signals = new EventTarget();

/** Le visiteur, épuisé, a touché le mauvais bouton. */
export const signalMistake = () => signals.dispatchEvent(new Event("mistake"));

/** Gil crie. */
export const signalCaw = () => signals.dispatchEvent(new Event("caw"));
