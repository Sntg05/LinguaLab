/* ============================================================
   LinguaLab — geometría de rasgos: lo que comparten las secciones

   El contexto de la página (textos, preferencias, inventario en uso) y las
   piezas que se repiten: el selector de fonemas, los rótulos de un rasgo y las
   notas de un fonema.
   ============================================================ */

import {
  type FeatureTree,
  flattenTree,
  type InventoryLanguage,
  inventory,
  MANNER_CLASSES,
  type MannerClass,
  type Segment,
} from "@lingualab/core";
import type { GeometryPayload } from "../../data/geometry/payload";
import { el, paintTree } from "./dom";
import { layoutTree, type TreeLayoutOptions } from "./layout";
import type { GeometryPrefs } from "./persistence";
import type { GeometryStrings } from "./strings";

export interface GeoContext {
  readonly root: HTMLElement;
  readonly locale: "es" | "en";
  readonly payload: GeometryPayload;
  readonly strings: GeometryStrings;
  prefs(): GeometryPrefs;
  updatePrefs(change: Partial<GeometryPrefs>): void;
  /** Lo que lee el lector de pantalla tras una acción. */
  announce(message: string): void;
}

export const need = <T extends Element>(root: ParentNode, selector: string): T => {
  const element = root.querySelector<T>(selector);
  if (element === null) throw new Error(`falta ${selector}`);
  return element;
};

/** El inventario que se está usando, con los subsistemas elegidos. */
export const currentSegments = (ctx: GeoContext): Segment[] => {
  const prefs = ctx.prefs();
  return inventory(prefs.language, { seseo: prefs.seseo, yeismo: prefs.yeismo });
};

export const classesOf = (segments: readonly Segment[]): MannerClass[] =>
  MANNER_CLASSES.filter((mannerClass) => segments.some((segment) => segment.mannerClass === mannerClass));

export const featureName = (ctx: GeoContext, feature: string): string =>
  ctx.payload.features[feature as keyof GeometryPayload["features"]]?.name ?? feature;

export const segmentText = (
  ctx: GeoContext,
  language: InventoryLanguage,
  id: string,
): { description: string; notes: { kind: "review" | "info"; text: string }[] } =>
  ctx.payload.segments[language][id] ?? { description: "", notes: [] };

export const baseTreeOptions = (ctx: GeoContext): TreeLayoutOptions => ({
  name: (feature) => featureName(ctx, feature),
  tags: { laryngeal: ctx.strings.text("geo.tags.laryngeal"), place: ctx.strings.text("geo.tags.place") },
  placeholders: { place: ctx.strings.text("geo.placeholder.place"), manner: ctx.strings.text("geo.placeholder.manner") },
});

/** El árbol completo de un fonema, ya pintado. */
export const segmentSvg = (
  ctx: GeoContext,
  tree: FeatureTree,
  ipa: string,
  extra: Partial<TreeLayoutOptions> = {},
): SVGSVGElement =>
  paintTree(layoutTree(flattenTree(tree), { ...baseTreeOptions(ctx), title: `/${ipa}/`, ...extra }), {
    label: ctx.strings.format("geo.tree.label", { ipa }),
  });

/** Los botones de fonemas, agrupados por clase. */
export const renderPicker = (
  ctx: GeoContext,
  container: HTMLElement,
  segments: readonly Segment[],
  current: string,
  onPick: (id: string) => void,
  done: readonly string[] = [],
): void => {
  const language = ctx.prefs().language;
  const groups = classesOf(segments).map((mannerClass) =>
    el(
      "div",
      { class: "geo-picker__group", role: "group", "aria-label": ctx.payload.classes[mannerClass].plural },
      el("span", { class: "geo-picker__label", "aria-hidden": "true" }, ctx.payload.classes[mannerClass].plural),
      el(
        "div",
        { class: "geo-picker__row" },
        ...segments
          .filter((segment) => segment.mannerClass === mannerClass)
          .map((segment) => {
            const text = segmentText(ctx, language, segment.id);
            const button = el(
              "button",
              {
                type: "button",
                class: done.includes(segment.id) ? "geo-ph is-done" : "geo-ph",
                "aria-pressed": segment.id === current ? "true" : "false",
                "aria-label": `/${segment.ipa}/, ${text.description}`,
                title: `${text.description} · ${segment.example}`,
              },
              segment.ipa,
            );
            button.addEventListener("click", () => onPick(segment.id));
            return button;
          }),
      ),
    ),
  );
  container.replaceChildren(...groups);
};

/** Las notas de un fonema, con su etiqueta «revisar» o «nota». */
export const notesList = (ctx: GeoContext, notes: readonly { kind: "review" | "info"; text: string }[]): HTMLElement =>
  el(
    "ul",
    { class: "geo-notes" },
    ...notes.map((note) =>
      el(
        "li",
        {},
        el(
          "span",
          { class: note.kind === "review" ? "geo-tag geo-tag--review" : "geo-tag" },
          ctx.strings.text(note.kind === "review" ? "geo.tag.review" : "geo.tag.info"),
        ),
        " ",
        note.text,
      ),
    ),
  );
