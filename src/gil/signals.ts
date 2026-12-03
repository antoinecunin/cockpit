/** Ce que l'écran de l'outil fait savoir à Gil. */
export const signals = new EventTarget();

/** Le visiteur, épuisé, a touché le mauvais bouton. */
export const signalMistake = () => signals.dispatchEvent(new Event("mistake"));
