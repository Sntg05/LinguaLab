/* ============================================================
   LinguaLab — geometría de rasgos: el dibujo de un proceso

   Dos segmentos en el orden de la palabra, cada uno con su raíz, su zona
   laríngea y su zona articulatoria. El segmento afectado se asocia (línea
   discontinua) al nodo del vecino y su propio enlace se corta con «=», la
   notación de la fonología autosegmental para la desasociación. Lo que pierde
   queda atenuado: se ve qué se va y qué llega.
   ============================================================ */

import { articulatorsOf, flattenTree, type ProcessKind, type Segment } from "@lingualab/core";
import type { LayoutItem, LayoutLabel, LayoutLine, TreeLayout } from "./layout";
import { valueText } from "./layout";

export interface ProcessLayoutOptions {
  readonly name: (feature: string) => string;
  readonly tags: { readonly laryngeal: string; readonly place: string };
  /** «raíz» o «root». */
  readonly root: string;
}

const WIDTH = 720;
const ROOT_Y = 62;
const LINK_TOP = 72;
const NODE_Y = 136;
const LIST_Y = 168;
const LIST_STEP = 22;
const COLUMNS = [190, 530] as const;
const SPREAD_X = 86;

interface Column {
  readonly segment: Segment;
  readonly cx: number;
  readonly target: boolean;
}

/** El corte «=» sobre una línea: dos trazos cortos perpendiculares en su mitad. */
const delinkMark = (line: LayoutLine): LayoutLine[] => {
  const mx = (line.x1 + line.x2) / 2;
  const my = (line.y1 + line.y2) / 2;
  const length = Math.hypot(line.x2 - line.x1, line.y2 - line.y1) || 1;
  const ux = (line.x2 - line.x1) / length;
  const uy = (line.y2 - line.y1) / length;
  const px = -uy * 9;
  const py = ux * 9;
  return [-4, 4].map((offset) => ({
    kind: "line" as const,
    tone: "cut" as const,
    x1: mx + ux * offset - px,
    y1: my + uy * offset - py,
    x2: mx + ux * offset + px,
    y2: my + uy * offset + py,
  }));
};

export const layoutProcess = (
  kind: ProcessKind,
  target: Segment,
  trigger: Segment,
  triggerFirst: boolean,
  options: ProcessLayoutOptions,
): TreeLayout => {
  const items: LayoutItem[] = [];
  const ordered = triggerFirst ? [trigger, target] : [target, trigger];
  const columns: Column[] = ordered.map((segment, index) => ({
    segment,
    cx: COLUMNS[index] ?? 0,
    target: segment === target,
  }));
  const anchors = new Map<string, { x: number; y: number }>();
  let height = 0;

  for (const column of columns) {
    const { cx, segment } = column;
    const slots = flattenTree(segment.tree);
    const affected = (zone: "laryngeal" | "place"): boolean =>
      column.target && (kind === "spread-place" ? zone === "place" : zone === "laryngeal");
    const state = (zone: "laryngeal" | "place"): LayoutLabel["state"] => (affected(zone) ? "faded" : "plain");

    items.push({ kind: "label", x: cx, y: 22, anchor: "middle", text: `/${segment.ipa}/`, size: "l", state: "plain" });
    items.push({ kind: "label", x: cx, y: ROOT_Y, anchor: "middle", text: options.root, size: "m", state: "plain" });

    // Zona laríngea, a la izquierda.
    const laryngealX = cx - SPREAD_X;
    const laryngealLink: LayoutLine = {
      kind: "line",
      x1: cx,
      y1: LINK_TOP,
      x2: laryngealX,
      y2: NODE_Y - 14,
      ...(affected("laryngeal") ? { tone: "faded" as const } : {}),
    };
    items.push(laryngealLink);
    if (affected("laryngeal")) items.push(...delinkMark(laryngealLink));
    anchors.set(`${segment.id}:laryngeal`, { x: laryngealX, y: NODE_Y - 14 });
    slots
      .filter((slot) => slot.zone === "laryngeal")
      .forEach((slot, index) => {
        items.push({
          kind: "label",
          x: laryngealX,
          y: NODE_Y + index * LIST_STEP,
          anchor: "middle",
          text: valueText(slot, options.name(slot.feature), false),
          ...(index === 0 ? { sub: options.tags.laryngeal } : {}),
          size: "s",
          state: state("laryngeal"),
        });
      });

    // Zona articulatoria, a la derecha: cada nodo con sus dependientes en columna.
    articulatorsOf(segment.tree).forEach((node, nodeIndex) => {
      const x = cx + SPREAD_X + nodeIndex * 96;
      const link: LayoutLine = {
        kind: "line",
        x1: cx,
        y1: LINK_TOP,
        x2: x,
        y2: NODE_Y - 14,
        ...(affected("place") ? { tone: "faded" as const } : {}),
      };
      items.push(link);
      if (affected("place")) items.push(...delinkMark(link));
      if (nodeIndex === 0) anchors.set(`${segment.id}:place`, { x, y: NODE_Y - 14 });
      items.push({
        kind: "label",
        x,
        y: NODE_Y,
        anchor: "middle",
        text: `[${options.name(node)}]`,
        sub: options.tags.place,
        size: "m",
        state: state("place"),
      });
      const dependents = slots.filter((slot) => slot.node === node);
      if (dependents.length > 0) {
        items.push({ kind: "line", x1: x, y1: NODE_Y + 8, x2: x, y2: LIST_Y - 14, ...(affected("place") ? { tone: "faded" as const } : {}) });
      }
      dependents.forEach((slot, index) => {
        const y = LIST_Y + index * LIST_STEP;
        height = Math.max(height, y);
        items.push({
          kind: "label",
          x,
          y,
          anchor: "middle",
          text: valueText(slot, options.name(slot.feature), false),
          size: "s",
          state: state("place"),
        });
      });
    });
  }

  // La asociación nueva: de la raíz del afectado al nodo del desencadenante.
  const targetColumn = columns.find((column) => column.target);
  const zone = kind === "spread-place" ? "place" : "laryngeal";
  const to = anchors.get(`${trigger.id}:${zone}`);
  if (targetColumn !== undefined && to !== undefined) {
    items.push({ kind: "line", x1: targetColumn.cx, y1: LINK_TOP, x2: to.x, y2: to.y, dashed: true, tone: "spread" });
  }

  return { width: WIDTH, height: Math.max(height, NODE_Y + LIST_STEP) + 24, items };
};
