/* ============================================================
   LinguaLab — cadenas en tiempo de ejecución de la geometría de rasgos

   Solo estas claves viajan al navegador, ya traducidas (ADR 0004). Los textos
   de rasgos y fonemas viajan aparte, en `data-geo-payload`.
   ============================================================ */

import type { MessageKey } from "../../i18n";

export const GEOMETRY_STRING_KEYS = [
  "geo.build.step",
  "geo.build.articulators",
  "geo.build.class",
  "geo.build.under",
  "geo.build.check",
  "geo.build.correct",
  "geo.build.wrong",
  "geo.build.hint",
  "geo.build.done",
  "geo.build.errors",
  "geo.build.noErrors",
  "geo.build.progress",
  "geo.build.next",
  "geo.build.again",
  "geo.build.okNodes",
  "geo.build.okNone",
  "geo.build.okClass",
  "geo.build.okValue",
  "geo.build.noNodes",
  "geo.build.noClass",
  "geo.build.noValue",
  "geo.build.hintNodes",
  "geo.build.hintClass",
  "geo.build.hintValue",
  "geo.build.caption",
  "geo.tag.review",
  "geo.tag.info",
  "geo.explore.changes",
  "geo.explore.nodeChange",
  "geo.explore.same",
  "geo.explore.feature",
  "geo.explore.node",
  "geo.explore.notes",
  "geo.explore.noNotes",
  "geo.explore.copied",
  "geo.explore.copyFailed",
  "geo.explore.caption",
  "geo.proc.output",
  "geo.proc.before",
  "geo.proc.after",
  "geo.proc.changed",
  "geo.proc.root",
  "geo.proc.diagram",
  "geo.practice.random",
  "geo.practice.complete",
  "geo.practice.given",
  "geo.practice.check",
  "geo.practice.clear",
  "geo.practice.score",
  "geo.practice.fix",
  "geo.practice.which",
  "geo.practice.right",
  "geo.practice.wrong",
  "geo.practice.itIs",
  "geo.practice.differs",
  "geo.practice.another",
  "geo.practice.hits",
  "geo.learn.withPlus",
  "geo.learn.withMinus",
  "geo.learn.with",
  "geo.learn.none",
  "geo.tags.laryngeal",
  "geo.tags.place",
  "geo.placeholder.place",
  "geo.placeholder.manner",
  "geo.tree.label",
  "geo.tree.general",
  "geo.status.restored",
  "geo.inventory.es",
  "geo.inventory.en",
] as const satisfies readonly MessageKey[];

export type GeometryStringKey = (typeof GEOMETRY_STRING_KEYS)[number];

export interface GeometryStrings {
  text(key: GeometryStringKey): string;
  format(key: GeometryStringKey, holes: Readonly<Record<string, string | number>>): string;
}

export const createGeometryStrings = (raw: string | undefined): GeometryStrings => {
  let values: Record<string, string> = {};
  try {
    const parsed: unknown = JSON.parse(raw ?? "");
    if (typeof parsed === "object" && parsed !== null) values = parsed as Record<string, string>;
  } catch {
    values = {};
  }
  return {
    text: (key) => values[key] ?? key,
    format: (key, holes) =>
      (values[key] ?? key).replace(/\{(\w+)\}/g, (whole, name: string) => String(holes[name] ?? whole)),
  };
};
