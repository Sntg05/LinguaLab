/* ============================================================
   LinguaLab — geometría de rasgos: cableado de la página

   Conecta los ganchos `data-geo-*` del componente con las secciones. Aquí no
   se calcula ni se redacta nada: el modelo está en el núcleo, los textos en
   `src/data/geometry/` y en los mensajes `geo.*`, y cada sección en su archivo.

   Sin JavaScript, la página muestra todas las secciones una debajo de otra
   (Aprende y Fuentes ya escritas desde el servidor). Con JavaScript aparecen las
   pestañas, según el patrón de WAI-ARIA.
   ============================================================ */

import type { GeometryPayload } from "../../data/geometry/payload";
import { safeInit } from "../core/safe";
import { nextTabIndex } from "../tools/tabs";
import { createBuildSection } from "./build";
import type { GeoContext } from "./context";
import { createExploreSection } from "./explore";
import { createLearnSection } from "./learn";
import { browserStorage, type GeometryPrefs, loadPrefs, savePrefs } from "./persistence";
import { createPracticeSection } from "./practice";
import { createProcessesSection } from "./processes";
import { createGeometryStrings } from "./strings";

const initGeometryLab = (): void => {
  const root = document.querySelector<HTMLElement>("[data-geo]");
  if (root === null) return;
  const locale = root.dataset["geoLocale"] === "en" ? "en" : "es";
  const payload = JSON.parse(root.dataset["geoPayload"] ?? "{}") as GeometryPayload;
  const strings = createGeometryStrings(root.dataset["geoStrings"]);
  const storage = browserStorage();
  let prefs: GeometryPrefs = loadPrefs(storage, locale);
  const live = root.querySelector<HTMLElement>("[data-geo-live]");

  const sections: { render(): void }[] = [];
  const renderAll = (): void => {
    for (const section of sections) section.render();
  };

  const ctx: GeoContext = {
    root,
    locale,
    payload,
    strings,
    prefs: () => prefs,
    updatePrefs: (change) => {
      prefs = { ...prefs, ...change };
      savePrefs(storage, prefs);
    },
    announce: (message) => {
      if (live === null) return;
      live.textContent = "";
      // Un cambio en el siguiente cuadro: si el texto se repite, se vuelve a leer.
      requestAnimationFrame(() => {
        live.textContent = message;
      });
    },
  };

  /* ---- Lengua y subsistemas ---- */
  const spanishOnly = root.querySelector<HTMLElement>("[data-geo-spanish-options]");
  const seseo = root.querySelector<HTMLSelectElement>("[data-geo-seseo]");
  const yeismo = root.querySelector<HTMLSelectElement>("[data-geo-yeismo]");
  const syncControls = (): void => {
    for (const radio of root.querySelectorAll<HTMLInputElement>("[data-geo-language]")) {
      radio.checked = radio.value === prefs.language;
    }
    spanishOnly?.toggleAttribute("hidden", prefs.language !== "es");
    if (seseo) seseo.value = prefs.seseo ? "seseo" : "distinction";
    if (yeismo) yeismo.value = prefs.yeismo ? "yeismo" : "lleismo";
  };
  for (const radio of root.querySelectorAll<HTMLInputElement>("[data-geo-language]")) {
    radio.addEventListener("change", () => {
      if (!radio.checked) return;
      ctx.updatePrefs({ language: radio.value === "en" ? "en" : "es" });
      syncControls();
      renderAll();
    });
  }
  seseo?.addEventListener("change", () => {
    ctx.updatePrefs({ seseo: seseo.value === "seseo" });
    renderAll();
  });
  yeismo?.addEventListener("change", () => {
    ctx.updatePrefs({ yeismo: yeismo.value === "yeismo" });
    renderAll();
  });

  /* ---- Pestañas ---- */
  const tablist = root.querySelector<HTMLElement>("[data-geo-tabs]");
  const tabs = [...root.querySelectorAll<HTMLButtonElement>("[data-geo-tab]")];
  const panels = [...root.querySelectorAll<HTMLElement>("[data-geo-panel]")];
  const select = (tab: HTMLButtonElement, focus = false): void => {
    const id = tab.dataset["geoTab"];
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute("aria-selected", selected ? "true" : "false");
      other.tabIndex = selected ? 0 : -1;
    }
    for (const panel of panels) panel.hidden = panel.dataset["geoPanel"] !== id;
    if (focus) tab.focus();
  };
  if (tablist !== null && tabs[0] !== undefined) {
    tablist.hidden = false;
    for (const panel of panels) panel.setAttribute("role", "tabpanel");
    select(tabs[0]);
    tablist.addEventListener("keydown", (event) => {
      const current = tabs.findIndex((tab) => tab === document.activeElement);
      if (current === -1) return;
      const next = nextTabIndex(current, tabs.length, event.key);
      const target = next === null ? undefined : tabs[next];
      if (target === undefined) return;
      event.preventDefault();
      select(target, true);
    });
    for (const tab of tabs) tab.addEventListener("click", () => select(tab));
    for (const link of root.querySelectorAll<HTMLElement>("[data-geo-goto]")) {
      link.addEventListener("click", () => {
        const tab = tabs.find((candidate) => candidate.dataset["geoTab"] === link.dataset["geoGoto"]);
        if (tab !== undefined) select(tab, true);
      });
    }
  }

  sections.push(
    createLearnSection(ctx),
    createBuildSection(ctx),
    createExploreSection(ctx),
    createProcessesSection(ctx),
    createPracticeSection(ctx),
  );
  syncControls();
  renderAll();
  const restored = prefs.done.es.length + prefs.done.en.length > 0;
  if (restored) ctx.announce(strings.text("geo.status.restored"));
};

safeInit("geometry", initGeometryLab);
