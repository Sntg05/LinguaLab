/**
 * Los textos de `content.ts` resueltos a un idioma, listos para viajar a la
 * página como JSON (ADR 0004: al navegador solo llega el idioma que se ve).
 */
import type { InventoryLanguage, MannerClass, ProcessKind } from "@lingualab/core";
import type { Locale } from "../../i18n";
import {
  CLASS_TEXT,
  type FeatureKey,
  FEATURE_TEXT,
  GENERAL_PARTS,
  type Localized,
  PROCESS_KIND_TEXT,
  PROCESS_TEXT,
  SEGMENT_TEXT,
} from "./content";

export interface GeometryPayload {
  readonly features: Readonly<
    Record<FeatureKey, { name: string; definition: string; zone: string; question?: string }>
  >;
  readonly classes: Readonly<Record<MannerClass, { singular: string; plural: string; manner: string }>>;
  readonly segments: Readonly<
    Record<
      InventoryLanguage,
      Readonly<Record<string, { description: string; notes: { kind: "review" | "info"; text: string }[] }>>
    >
  >;
  readonly general: Readonly<Record<string, { title: string; body: string }>>;
  readonly processKinds: Readonly<Record<ProcessKind, { name: string; rule: string }>>;
  readonly processes: Readonly<Record<string, string>>;
}

const mapValues = <T, U>(record: Readonly<Record<string, T>>, map: (value: T) => U): Record<string, U> =>
  Object.fromEntries(Object.entries(record).map(([key, value]) => [key, map(value)]));

export const geometryPayload = (locale: Locale): GeometryPayload => {
  const pick = (text: Localized): string => text[locale];
  return {
    features: mapValues(FEATURE_TEXT, (text) => ({
      name: pick(text.name),
      definition: pick(text.definition),
      zone: pick(text.zone),
      ...(text.question === undefined ? {} : { question: pick(text.question) }),
    })) as GeometryPayload["features"],
    classes: mapValues(CLASS_TEXT, (text) => ({
      singular: pick(text.singular),
      plural: pick(text.plural),
      manner: pick(text.manner),
    })) as GeometryPayload["classes"],
    segments: {
      es: mapValues(SEGMENT_TEXT.es, (text) => ({
        description: pick(text.description),
        notes: (text.notes ?? []).map((note) => ({ kind: note.kind, text: pick(note.text) })),
      })),
      en: mapValues(SEGMENT_TEXT.en, (text) => ({
        description: pick(text.description),
        notes: (text.notes ?? []).map((note) => ({ kind: note.kind, text: pick(note.text) })),
      })),
    },
    general: mapValues(GENERAL_PARTS, (part) => ({ title: pick(part.title), body: pick(part.body) })),
    processKinds: mapValues(PROCESS_KIND_TEXT, (kind) => ({
      name: pick(kind.name),
      rule: pick(kind.rule),
    })) as GeometryPayload["processKinds"],
    processes: mapValues(PROCESS_TEXT, pick),
  };
};
