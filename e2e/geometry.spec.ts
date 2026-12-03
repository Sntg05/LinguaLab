import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * La geometría de rasgos (S15) en un navegador de verdad: las pestañas, el
 * constructor completo de un fonema, la comparación entre lenguas, un proceso,
 * los dos ejercicios, el guardado del avance y axe en cada sección.
 */

const WCAG = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

const axeClean = async (page: Page) => {
  const axe = await new AxeBuilder({ page }).include("[data-geo]").withTags(WCAG).analyze();
  expect(axe.violations).toEqual([]);
};

const tab = (page: Page, name: string) => page.getByRole("tab", { name });

test("construye /p/ paso a paso, con un error en el camino", async ({ page }) => {
  await page.goto("/rasgos");
  await expect(tab(page, "Aprende")).toHaveAttribute("aria-selected", "true");
  await axeClean(page);

  await page.getByRole("button", { name: "Construir mi primer árbol" }).click();
  await expect(tab(page, "Construye")).toHaveAttribute("aria-selected", "true");
  const card = page.locator("[data-geo-build-card]");
  await page
    .locator("[data-geo-build-picker]")
    .getByRole("button", { name: /^\/p\// })
    .click();

  // Raíz y laringe: un error primero, que explica el rasgo.
  await card.getByRole("button", { name: "[−consonante]" }).click();
  await expect(card.locator(".geo-feedback--no")).toContainText("No es así.");
  await card.getByRole("button", { name: "[+consonante]" }).click();
  await card.getByRole("button", { name: "[−sonante]" }).click();
  await card.getByRole("button", { name: "[−sonoro]" }).click();
  // Articuladores: solo [labial].
  await card.getByRole("button", { name: "[labial]" }).click();
  await card.getByRole("button", { name: "Comprobar" }).click();
  await expect(card.locator(".geo-feedback--ok")).toContainText("se articula con [labial]");
  await card.getByRole("button", { name: "[−redondeado]" }).click();
  await card.getByRole("button", { name: "oclusiva" }).click();
  await expect(card.locator(".geo-feedback--ok")).toContainText("Las oclusivas llevan [−continuo]");
  await card.getByRole("button", { name: "[−continuo]" }).click();

  await expect(card).toContainText("¡Árbol completo!");
  await expect(card).toContainText("Tuviste 1 error(es)");
  // El árbol terminado no oculta nada.
  await expect(page.locator("[data-geo-build-tree] text", { hasText: "?" })).toHaveCount(0);
  await axeClean(page);

  // El avance se guarda: al volver, /p/ está marcado como hecho.
  await page.reload();
  await tab(page, "Construye").click();
  await expect(
    page.locator("[data-geo-build-picker]").getByRole("button", { name: /^\/p\// }),
  ).toHaveClass(/is-done/);
});

test("compara /ʝ/ del español con /ʒ/ del inglés y descarga el árbol", async ({ page }) => {
  await page.goto("/rasgos");
  await tab(page, "Explora y compara").click();
  await page
    .locator("[data-geo-explore-picker]")
    .getByRole("button", { name: /^\/ʝ\// })
    .click();
  await page.getByLabel("Comparar con otro fonema").check();
  await page.getByLabel("Segundo fonema").selectOption("en:ʒ");
  const card = page.locator("[data-geo-explore-card]");
  await expect(card).toContainText("Cambian 1 rasgo(s).");
  await expect(card.locator("tr.is-diff")).toHaveCount(1);
  await expect(card.locator("tr.is-diff")).toContainText("estridente");
  await expect(page.locator("[data-geo-explore-tree] svg")).toHaveCount(2);
  await axeClean(page);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Descargar SVG" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("rasgos-ʝ.svg");
});

test("dibuja un proceso como propagación de un nodo", async ({ page }) => {
  await page.goto("/rasgos");
  await tab(page, "Procesos").click();
  await page.locator("[data-geo-process]").selectOption("en-cats");
  const card = page.locator("[data-geo-process-card]");
  await expect(card).toContainText("Propagación del nodo laríngeo");
  await expect(card).toContainText("Resultado: [s]");
  await expect(page.locator("[data-geo-process-diagram] line[stroke-dasharray]")).toHaveCount(1);
  await expect(page.locator("[data-geo-process-trees] svg")).toHaveCount(2);
  await axeClean(page);
});

test("practica: completa un árbol y reconoce un fonema", async ({ page }) => {
  await page.goto("/rasgos");
  await tab(page, "Practica").click();
  const area = page.locator("[data-geo-practice-area]");
  await area.getByRole("button", { name: /^\/i\// }).click();
  await area.locator('[data-geo-fill="root.consonantal"]').selectOption("-");
  await area.getByRole("button", { name: "Comprobar" }).click();
  await expect(area.locator(".geo-score")).toContainText("1 de");
  await expect(area.locator('[data-geo-fill="laryngeal.voice"]')).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await axeClean(page);

  await page.getByRole("button", { name: "¿Qué fonema es?" }).click();
  await area.locator("[data-geo-guess]").first().click();
  await expect(area.locator(".geo-feedback")).toContainText("Es /");
  await expect(area.locator(".geo-score")).toContainText("de 1");
  await axeClean(page);
});

test("en inglés, la página usa los fonemas del inglés y sus subsistemas se ocultan", async ({
  page,
}) => {
  await page.goto("/en/rasgos");
  await expect(page.locator("[data-geo-spanish-options]")).toBeHidden();
  await page.getByRole("tab", { name: "Build" }).click();
  const picker = page.locator("[data-geo-build-picker]");
  await expect(picker.getByRole("button", { name: /^\/ɪ\// })).toBeVisible();
  await picker.getByRole("button", { name: /^\/h\// }).click();
  const card = page.locator("[data-geo-build-card]");
  await card.getByRole("button", { name: "[−consonantal]" }).click();
  await card.getByRole("button", { name: "[−sonorant]" }).click();
  await card.getByRole("button", { name: "[−voice]" }).click();
  await card.getByRole("button", { name: "[+spread glottis]" }).click();
  // /h/ no tiene nodo de lugar: se comprueba sin marcar ninguno.
  await card.getByRole("button", { name: "Check" }).click();
  await expect(card.locator(".geo-feedback--ok")).toContainText("has no place node");
  await axeClean(page);
});
