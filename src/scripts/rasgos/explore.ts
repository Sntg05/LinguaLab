/* ============================================================
   LinguaLab — geometría de rasgos: «Explora y compara»

   El árbol completo de un fonema con su tabla y sus notas; con la comparación
   activa, dos árboles con lo que cambia resaltado. El segundo fonema puede ser
   de la otra lengua: así se ve que /t/ del español y /t/ del inglés tienen el
   mismo árbol en este modelo, o qué separa /ʝ/ de /ʒ/.
   ============================================================ */

import {
  englishInventory,
  type InventoryLanguage,
  type Segment,
  spanishInventory,
  treeDifferences,
} from "@lingualab/core";
import { copySVG, savePNG, saveSVG } from "../trees/export";
import {
  currentSegments,
  featureName,
  type GeoContext,
  need,
  notesList,
  renderPicker,
  segmentSvg,
  segmentText,
} from "./context";
import { el } from "./dom";
import { comparisonRows } from "./rules";

interface Pick {
  readonly language: InventoryLanguage;
  readonly id: string;
}

export const createExploreSection = (ctx: GeoContext): { render(): void } => {
  const picker = need<HTMLElement>(ctx.root, "[data-geo-explore-picker]");
  const figure = need<HTMLElement>(ctx.root, "[data-geo-explore-tree]");
  const card = need<HTMLElement>(ctx.root, "[data-geo-explore-card]");
  const toggle = need<HTMLInputElement>(ctx.root, "[data-geo-compare]");
  const second = need<HTMLSelectElement>(ctx.root, "[data-geo-second]");
  const status = need<HTMLElement>(ctx.root, "[data-geo-export-status]");
  let first = ctx.prefs().language === "es" ? "e" : "i";
  let other: Pick = { language: ctx.prefs().language, id: "o" };

  const prefsOptions = () => ({ seseo: ctx.prefs().seseo, yeismo: ctx.prefs().yeismo });
  const inventoryOf = (language: InventoryLanguage): Segment[] =>
    language === "es" ? spanishInventory(prefsOptions()) : englishInventory();
  const languageName = (language: InventoryLanguage) =>
    ctx.strings.text(language === "es" ? "geo.inventory.es" : "geo.inventory.en");

  const fillSecond = (): void => {
    const groups = (["es", "en"] as const).map((language) =>
      el(
        "optgroup",
        { label: languageName(language) },
        ...inventoryOf(language).map((segment) =>
          el(
            "option",
            { value: `${language}:${segment.id}`, selected: language === other.language && segment.id === other.id },
            `/${segment.ipa}/ ${segmentText(ctx, language, segment.id).description}`,
          ),
        ),
      ),
    );
    second.replaceChildren(...groups);
  };

  const table = (segments: readonly { segment: Segment; title: string }[]): HTMLElement => {
    const rows = comparisonRows(segments.map((item) => item.segment.tree));
    return el(
      "div",
      { class: "table-scroll" },
      el(
        "table",
        { class: "geo-table" },
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", { scope: "col" }, ctx.strings.text("geo.explore.feature")),
            ...segments.map((item) => el("th", { scope: "col", class: "ipa" }, item.title)),
          ),
        ),
        el(
          "tbody",
          {},
          ...rows.map((row) =>
            el(
              "tr",
              { class: row.differs ? "is-diff" : undefined },
              el(
                "th",
                { scope: "row" },
                row.isNode ? `[${featureName(ctx, row.feature)}] ${ctx.strings.text("geo.explore.node")}` : featureName(ctx, row.feature),
              ),
              ...row.cells.map((cell) => el("td", { class: "ipa" }, cell)),
            ),
          ),
        ),
      ),
    );
  };

  const render = (): void => {
    const language = ctx.prefs().language;
    const segments = currentSegments(ctx);
    const a = segments.find((segment) => segment.id === first) ?? segments[0];
    if (a === undefined) return;
    first = a.id;
    renderPicker(ctx, picker, segments, a.id, (id) => {
      first = id;
      render();
    });
    const textA = segmentText(ctx, language, a.id);
    const compare = toggle.checked;
    second.closest<HTMLElement>("[data-geo-second-field]")?.toggleAttribute("hidden", !compare);
    if (!compare) {
      figure.replaceChildren(
        segmentSvg(ctx, a.tree, a.ipa),
        el("p", { class: "geo-caption" }, ctx.strings.format("geo.explore.caption", { ipa: a.ipa, description: textA.description, example: a.example })),
      );
      card.replaceChildren(
        el("h3", { class: "ipa" }, `/${a.ipa}/`),
        el("p", { class: "geo-muted" }, textA.description),
        table([{ segment: a, title: `/${a.ipa}/` }]),
        el("h4", {}, ctx.strings.text("geo.explore.notes")),
        textA.notes.some((note) => note.kind === "review")
          ? notesList(ctx, textA.notes)
          : el("div", {}, textA.notes.length > 0 ? notesList(ctx, textA.notes) : "", el("p", { class: "geo-muted" }, ctx.strings.text("geo.explore.noNotes"))),
      );
      return;
    }
    const pool = inventoryOf(other.language);
    const b = pool.find((segment) => segment.id === other.id) ?? pool[0];
    if (b === undefined) return;
    other = { language: other.language, id: b.id };
    fillSecond();
    const crossLanguage = other.language !== language;
    const titleA = crossLanguage ? `/${a.ipa}/ (${languageName(language)})` : `/${a.ipa}/`;
    const titleB = crossLanguage ? `/${b.ipa}/ (${languageName(other.language)})` : `/${b.ipa}/`;
    const differences = treeDifferences(a.tree, b.tree);
    const changed = differences.filter((key) => !key.startsWith("place."));
    const nodeChanged = differences.some((key) => key.startsWith("place."));
    const marked = new Set(differences);
    figure.replaceChildren(
      segmentSvg(ctx, a.tree, a.ipa, { differences: marked }),
      segmentSvg(ctx, b.tree, b.ipa, { differences: marked }),
    );
    const textB = segmentText(ctx, other.language, b.id);
    card.replaceChildren(
      el("h3", { class: "ipa" }, `${titleA} → ${titleB}`),
      el(
        "p",
        {},
        differences.length === 0
          ? ctx.strings.text("geo.explore.same")
          : `${ctx.strings.format("geo.explore.changes", { n: changed.length })}${nodeChanged ? ` ${ctx.strings.text("geo.explore.nodeChange")}` : ""}`,
      ),
      table([
        { segment: a, title: titleA },
        { segment: b, title: titleB },
      ]),
      el("h4", {}, ctx.strings.text("geo.explore.notes")),
      notesList(ctx, [...textA.notes, ...textB.notes]),
    );
  };

  toggle.addEventListener("change", render);
  second.addEventListener("change", () => {
    const [language, id] = second.value.split(":");
    if ((language === "es" || language === "en") && id !== undefined) other = { language, id };
    render();
  });

  const svgOf = (): SVGSVGElement | null => figure.querySelector("svg");
  const name = () => `rasgos-${first}`;
  ctx.root.querySelector("[data-geo-export='svg']")?.addEventListener("click", () => {
    const svg = svgOf();
    if (svg) saveSVG(svg, name());
  });
  ctx.root.querySelector("[data-geo-export='png']")?.addEventListener("click", () => {
    const svg = svgOf();
    if (svg) void savePNG(svg, name());
  });
  ctx.root.querySelector("[data-geo-export='copy']")?.addEventListener("click", () => {
    const svg = svgOf();
    if (!svg) return;
    copySVG(svg)
      .then(() => {
        status.textContent = ctx.strings.text("geo.explore.copied");
      })
      .catch(() => {
        status.textContent = ctx.strings.text("geo.explore.copyFailed");
      });
  });

  return { render };
};
