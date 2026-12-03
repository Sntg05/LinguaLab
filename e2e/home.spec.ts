import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * El recuadro de la portada: la transcripción y el árbol siguen lo que se
 * escribe. El modelo del etiquetador se pide con la primera tecla, nunca al
 * abrir la página, y una oración fuera de las reglas se explica en vez de
 * dibujarse mal.
 */

test("el árbol de la portada sigue a la frase escrita", async ({ page }) => {
  const models: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/pos/")) models.push(request.url());
  });
  await page.goto("/");
  const tree = page.locator("[data-live-tree]");
  const caption = page.locator("[data-live-tree-caption]");
  await expect(tree.locator("svg")).toHaveAttribute(
    "aria-label",
    /\[S \[SN \[Det la\] \[N lluvia\]\]/,
  );
  expect(models).toEqual([]);

  const input = page.locator("[data-transcriber-input]");
  await input.fill("la niña juega en el parque");
  await expect(page.locator("[data-transcriber-phonemic]")).toContainText("niɲa");
  await expect(caption).toContainText("Constituyentes de «la niña juega en el parque»");
  await expect(tree.locator("svg")).toHaveAttribute(
    "aria-label",
    "Árbol de constituyentes: [S [SN [Det la] [N niña]] [SV [V juega] [SP [P en] [SN [Det el] [N parque]]]]]",
  );
  await expect(tree.locator(".tree__leaves text")).toHaveText([
    "la",
    "niña",
    "juega",
    "en",
    "el",
    "parque",
  ]);
  expect(models).toHaveLength(1);

  // Una coordinación se sale de las reglas: no hay árbol, hay explicación y un enlace.
  await input.fill("la lluvia cae y el viento sopla");
  await expect(caption).toContainText("no llegan hasta «y»");
  await expect(tree.locator("svg")).toBeHidden();
  await expect(tree.getByRole("link", { name: "Dibujarla en ArborLab" })).toBeVisible();
  expect(models).toHaveLength(1);

  const axe = await new AxeBuilder({ page })
    .include("[data-transcriber]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);
});

test("en la portada en inglés, los sintagmas llevan sus rótulos en inglés", async ({ page }) => {
  await page.goto("/en/");
  await page.locator("[data-transcriber-input]").fill("el gato duerme");
  await expect(page.locator("[data-live-tree] svg")).toHaveAttribute(
    "aria-label",
    "Constituency tree: [S [NP [Det el] [N gato]] [VP [V duerme]]]",
  );
});
