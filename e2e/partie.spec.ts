import { expect, test } from "@playwright/test";

const tool = "Outil de l'explorateur";

test("une partie commencée dans un terminal continue dans le navigateur", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const res = await request.post("/journee/6", {
    headers: { "User-Agent": "curl/8.5.0", Accept: "*/*" },
    data: "reponse=2",
  });
  expect(res.headers()["content-type"]).toBe("text/plain; charset=utf-8");
  const link = /\/\?partie=\w+/.exec(await res.text())?.[0] ?? "";
  expect(link).toBe("/?partie=7s");

  // la décision se lit aussi chez l'équipe
  await page.goto(`${link}#equipe`);
  await expect(
    page.getByText("Il reste encore une demi-heure, pour finir ses mesures."),
  ).toBeVisible();
  await page.goto("/");
  await page.goto(link);
  const phone = page.getByRole("region", { name: tool });
  await expect(phone.getByText("Les mesures sont finies.")).toBeVisible();
  // la suite se joue sur le web, et recharger la page ne ramène pas en arrière
  await phone.getByRole("button", { name: "Arriver" }).click();
  await page.reload();
  await expect(phone.getByRole("heading", { name: "Un réservoir fuit." })).toBeVisible();
  // la même adresse que curl marche aussi ; une partie abîmée laisse celle de l'onglet
  await page.goto("/journee/8sp");
  await expect(phone.getByRole("heading", { name: "Un réservoir fuit." })).toBeVisible();
  await page.goto("/?partie=99zz");
  await expect(phone.getByRole("heading", { name: "Un réservoir fuit." })).toBeVisible();
});
