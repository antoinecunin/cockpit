// Entrée de l'API sur Vercel (sur un serveur classique, c'est server/index.ts qui sert).
// En JavaScript et vers le serveur déjà construit : une entrée en TypeScript se construit,
// mais plante au démarrage (imports sans extension).
export { app as default } from "../dist/server/app.js";
