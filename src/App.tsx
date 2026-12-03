import { type FormEvent, useEffect, useState } from "react";
import { api } from "./api";

/** Appel typé à l'API Hono (le type de la réponse vient de server/app.ts). */
async function fetchGreeting(name?: string): Promise<string> {
  try {
    const res = await api.api.hello.$get({ query: name ? { name } : {} });
    return (await res.json()).message;
  } catch {
    return "L'API ne répond pas.";
  }
}

/** Page de départ : à remplacer par le défi. */
export function App() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("Chargement…");

  useEffect(() => {
    void fetchGreeting().then(setMessage);
  }, []);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchGreeting(name).then(setMessage);
  };

  return (
    <main>
      <h1>Nuit de l'Info 2026</h1>
      <p className="message" aria-live="polite">
        {message}
      </p>
      <form onSubmit={onSubmit}>
        <label htmlFor="name">Votre prénom</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} />
        <button type="submit">Saluer</button>
      </form>
    </main>
  );
}
