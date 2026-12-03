import { describe, expect, it } from "vitest";
import { app } from "../server/app";

describe("API", () => {
  it("répond sur /api/health", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it("salue la personne demandée", async () => {
    const res = await app.request("/api/hello?name=Ada");
    expect(await res.json()).toEqual({ message: "Bonjour, Ada !" });
  });
});
