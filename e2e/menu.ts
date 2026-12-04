import { expect, type Page } from "@playwright/test";

const button = (page: Page) => page.getByRole("button", { name: "Menu", exact: true });

/** Les chapitres sont repliés ; sur téléphone, les pages aussi. */
export async function openMenu(page: Page) {
  await expect(page.locator(".menu-button")).toBeAttached();
  if (await button(page).isVisible()) return button(page).click();
  const jump = page.getByRole("button", { name: "Raccourcis" });
  if ((await jump.getAttribute("aria-expanded")) === "false") await jump.click();
}

export const chapter = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Moments de la journée" })
    .getByRole("button", { name, exact: true });

export async function goTo(page: Page, name: string) {
  await openMenu(page);
  await chapter(page, name).click();
}

/** Sur téléphone, « Chut » n'est pas dans la bulle : on passe par « Silence ». */
export async function hush(page: Page) {
  const quick = page.getByRole("button", { name: "Chut" });
  if (await quick.isVisible()) return quick.click();
  await page.getByRole("button", { name: /^Gil, le corbeau/ }).click();
  await page.getByRole("button", { name: "Silence" }).click();
  await page.keyboard.press("Escape");
}
