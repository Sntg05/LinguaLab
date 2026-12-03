/* ============================================================
   LinguaLab — geometría de rasgos: disposición del árbol

   Calcula dónde va cada línea y cada rótulo, sin tocar el DOM: así se prueba en
   Node que ningún rótulo se monta sobre otro y que el árbol oculto no deja ver
   un valor. `paint.ts` convierte el resultado en SVG.

   El dibujo sigue la lámina del artifact del dueño: la raíz entre corchetes
   arriba, la zona laríngea a la izquierda, los articuladores debajo con sus
   dependientes, y los rasgos de modo colgando de la raíz por líneas en codo.
   Las posiciones de los nodos se calculan con el ancho estimado de sus
   dependientes, para que [±anterior] y [±distribuido] no se pisen.
   ============================================================ */

import type { Articulator, FeatureSlot, SlotZone } from "@lingualab/core";

/** Un punto del árbol tal como se dibuja: el valor puede ser «±» en el esquema general. */
export interface DisplaySlot {
  readonly key: string;
  readonly zone: SlotZone;
  readonly feature: string;
  readonly node?: Articulator;
  readonly value: FeatureSlot["value"] | "±";
}

export type LabelState =
  | "plain"
  | "hidden"
  | "now"
  | "diff"
  | "good"
  | "wrong"
  | "selected"
  | "faded";

export interface LayoutLine {
  readonly kind: "line";
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly dashed?: boolean;
  /** `spread`: la asociación nueva de un proceso; `faded`: lo que se desasocia; `cut`: el corte «=». */
  readonly tone?: "spread" | "faded" | "cut";
}

export interface LayoutPath {
  readonly kind: "path";
  readonly d: string;
  readonly dashed?: boolean;
}

export interface LayoutLabel {
  readonly kind: "label";
  readonly x: number;
  readonly y: number;
  readonly anchor: "start" | "middle";
  readonly text: string;
  readonly sub?: string;
  readonly size: "l" | "m" | "s";
  readonly state: LabelState;
  /** La clave del punto del árbol que dibuja, si dibuja uno. */
  readonly key?: string;
  /** La parte que explica al pulsarla (solo en el esquema general). */
  readonly part?: string;
}

export type LayoutItem = LayoutLine | LayoutPath | LayoutLabel;

export interface TreeLayout {
  readonly width: number;
  readonly height: number;
  readonly items: readonly LayoutItem[];
}

export interface TreeLayoutOptions {
  /** El nombre de un rasgo o nodo en el idioma de la página. */
  readonly name: (feature: string) => string;
  /** Subíndices de las zonas: ZL y ZA en español, LZ y PZ en inglés. */
  readonly tags: { readonly laryngeal: string; readonly place: string };
  /** Los rótulos de lo que todavía no se construyó. */
  readonly placeholders: { readonly place: string; readonly manner: string };
  readonly title?: string;
  /** Valores ocultos («?») salvo los de `revealed`. */
  readonly hidden?: boolean;
  readonly revealed?: ReadonlySet<string>;
  /** La clave que se pregunta ahora. */
  readonly now?: string;
  readonly marks?: ReadonlyMap<string, "good" | "wrong">;
  readonly differences?: ReadonlySet<string>;
  readonly showPlace?: boolean;
  readonly showManner?: boolean;
  /** Rótulos pulsables con su parte, y la seleccionada. */
  readonly parts?: boolean;
  readonly selected?: string;
}

/* Las medidas de la lámina, en unidades del viewBox. */
const MIN_WIDTH = 720;
const ROOT_X = 400;
const ROOT_TOP = 22;
const ROOT_BOTTOM = 86;
const ROOT_HALF = 86;
const LARYNGEAL_X = 38;
const LARYNGEAL_Y = 170;
const NODE_Y = 222;
const DEPENDENT_Y = 296;
const MANNER_Y = 345;
const LINE_STEP = 28;
const GROUP_GAP = 28;
const DEPENDENT_GAP = 16;
const PLACE_LEFT = 96;

const FONT = { l: 17, m: 15, s: 13 } as const;

/** Ancho estimado de un rótulo: la letra media de la fuente del sitio ronda 0,56 em. */
export const estimateWidth = (text: string, size: LayoutLabel["size"]): number =>
  [...text].length * FONT[size] * 0.56;

const MINUS = "−";

const sign = (value: DisplaySlot["value"]): string =>
  value === "-" ? MINUS : value === "+" || value === "±" ? value : "";

/** El texto de un rasgo con su valor: «[+sonoro]», «[−continuo, +continuo]», «[?alto]». */
export const valueText = (slot: DisplaySlot, name: string, hidden: boolean): string => {
  if (hidden) return `[?${name}]`;
  if (slot.value === "contour") return `[${MINUS}${name}, +${name}]`;
  return `[${sign(slot.value)}${name}]`;
};

interface Ctx {
  readonly options: TreeLayoutOptions;
  readonly items: LayoutItem[];
}

const stateOf = (ctx: Ctx, key: string, part: string | undefined): LabelState => {
  const { options } = ctx;
  if (options.differences?.has(key)) return "diff";
  const mark = options.marks?.get(key);
  if (mark !== undefined) return mark;
  if (options.now === key) return "now";
  if (options.parts && part !== undefined && options.selected === part) return "selected";
  if (options.hidden && !options.revealed?.has(key)) return "hidden";
  return "plain";
};

const isHidden = (ctx: Ctx, key: string): boolean =>
  ctx.options.hidden === true && !ctx.options.revealed?.has(key) && !ctx.options.marks?.has(key);

const label = (
  ctx: Ctx,
  spec: Omit<LayoutLabel, "kind" | "state" | "part"> & { readonly part?: string },
): void => {
  const state = spec.key === undefined ? "plain" : stateOf(ctx, spec.key, spec.part);
  const { part, ...rest } = spec;
  ctx.items.push({
    kind: "label",
    ...rest,
    state,
    ...(ctx.options.parts && part !== undefined ? { part } : {}),
  });
};

interface PlaceGroup {
  readonly node: Articulator;
  readonly dependents: readonly DisplaySlot[];
  readonly size: LayoutLabel["size"];
  readonly widths: readonly number[];
  readonly width: number;
}

const placeGroups = (ctx: Ctx, slots: readonly DisplaySlot[]): PlaceGroup[] =>
  slots
    .filter((slot) => slot.zone === "place" && slot.value === "node")
    .map((nodeSlot) => {
      const node = nodeSlot.feature as Articulator;
      const dependents = slots.filter((slot) => slot.node === node);
      const size: LayoutLabel["size"] = dependents.length > 2 ? "s" : "m";
      const widths = dependents.map((slot) =>
        estimateWidth(valueText(slot, ctx.options.name(slot.feature), false), size),
      );
      const nodeWidth = estimateWidth(`[${ctx.options.name(node)}]`, "l") + 24;
      const width = Math.max(
        nodeWidth,
        widths.reduce((sum, w) => sum + w, 0) + DEPENDENT_GAP * Math.max(0, widths.length - 1),
      );
      return { node, dependents, size, widths, width };
    });

/** Dónde empieza y acaba el bloque de articuladores: centrado un poco a la derecha de la raíz,
    como en la lámina, pero nunca a la izquierda de las líneas de modo. */
const placeStart = (ctx: Ctx, slots: readonly DisplaySlot[], rootX: number) => {
  const groups = placeGroups(ctx, slots);
  const total = groups.reduce((sum, g) => sum + g.width, 0) + GROUP_GAP * Math.max(0, groups.length - 1);
  // Con dos rasgos laríngeos (la /h/, el esquema general), el segundo baja hasta la
  // altura de los nodos: el bloque empieza a su derecha para que la línea a
  // [labial] no lo cruce.
  const laryngeal = slots.filter((slot) => slot.zone === "laryngeal");
  const lowest = laryngeal.length > 1 ? laryngeal[laryngeal.length - 1] : undefined;
  const clear =
    lowest === undefined
      ? PLACE_LEFT
      : LARYNGEAL_X + estimateWidth(valueText(lowest, ctx.options.name(lowest.feature), false), "l") + GROUP_GAP;
  const left = Math.max(PLACE_LEFT, clear, rootX + 50 - total / 2);
  return { groups, left, right: left + total };
};

const drawPlace = (ctx: Ctx, slots: readonly DisplaySlot[], rootX: number): void => {
  const start = placeStart(ctx, slots, rootX);
  const groups = start.groups;
  let left = start.left;
  for (const group of groups) {
    const x = left + group.width / 2;
    ctx.items.push({ kind: "line", x1: rootX, y1: ROOT_BOTTOM, x2: x, y2: NODE_Y - 20 });
    label(ctx, {
      x,
      y: NODE_Y,
      anchor: "middle",
      text: `[${ctx.options.name(group.node)}]`,
      sub: ctx.options.tags.place,
      size: "l",
      key: `place.${group.node}`,
      part: group.node,
    });
    const depsWidth =
      group.widths.reduce((sum, w) => sum + w, 0) + DEPENDENT_GAP * Math.max(0, group.widths.length - 1);
    let cursor = x - depsWidth / 2;
    group.dependents.forEach((slot, index) => {
      const w = group.widths[index] ?? 0;
      const dx = cursor + w / 2;
      cursor += w + DEPENDENT_GAP;
      ctx.items.push({ kind: "line", x1: x, y1: NODE_Y + 10, x2: dx, y2: DEPENDENT_Y - 22 });
      label(ctx, {
        x: dx,
        y: DEPENDENT_Y,
        anchor: "middle",
        text: valueText(slot, ctx.options.name(slot.feature), isHidden(ctx, slot.key)),
        size: group.size,
        key: slot.key,
        part: slot.feature,
      });
    });
    left += group.width + GROUP_GAP;
  }
};

/** El árbol completo. `slots` sale de `flattenTree` (o de `generalSlots`). */
export const layoutTree = (slots: readonly DisplaySlot[], options: TreeLayoutOptions): TreeLayout => {
  const ctx: Ctx = { options, items: [] };
  const manner = slots.filter((slot) => slot.zone === "manner");
  const rootX = ROOT_X;
  const width = Math.max(MIN_WIDTH, Math.ceil(placeStart(ctx, slots, rootX).right + 30));
  const left = rootX - ROOT_HALF;
  const right = rootX + ROOT_HALF;

  if (options.title !== undefined) {
    ctx.items.push({ kind: "label", x: rootX, y: 14, anchor: "middle", text: options.title, size: "l", state: "plain" });
  }

  // Raíz: los corchetes y sus dos rasgos.
  ctx.items.push({
    kind: "path",
    d: `M${left + 8} ${ROOT_TOP} H${left} V${ROOT_BOTTOM} H${left + 8} M${right - 8} ${ROOT_TOP} H${right} V${ROOT_BOTTOM} H${right - 8}`,
  });
  slots
    .filter((slot) => slot.zone === "root")
    .forEach((slot, index) => {
      const shown = valueText(slot, options.name(slot.feature), isHidden(ctx, slot.key));
      label(ctx, {
        x: left + 12,
        y: ROOT_TOP + 26 + index * LINE_STEP,
        anchor: "start",
        // En la raíz los rasgos van sin corchetes: los corchetes son los del nodo.
        text: shown.slice(1, -1),
        size: "l",
        key: slot.key,
        part: "root",
      });
    });

  // Zona laríngea.
  ctx.items.push({ kind: "line", x1: left, y1: ROOT_BOTTOM, x2: 120, y2: LARYNGEAL_Y - 20 });
  slots
    .filter((slot) => slot.zone === "laryngeal")
    .forEach((slot, index) => {
      label(ctx, {
        x: LARYNGEAL_X,
        y: LARYNGEAL_Y + index * 26,
        anchor: "start",
        text: valueText(slot, options.name(slot.feature), isHidden(ctx, slot.key)),
        ...(index === 0 ? { sub: options.tags.laryngeal } : {}),
        size: "l",
        key: slot.key,
        part: slot.feature,
      });
    });

  // Zona articulatoria.
  if (options.showPlace === false) {
    ctx.items.push({ kind: "line", x1: rootX, y1: ROOT_BOTTOM, x2: rootX + 40, y2: NODE_Y - 32, dashed: true });
    ctx.items.push({
      kind: "label",
      x: rootX + 40,
      y: NODE_Y - 10,
      anchor: "middle",
      text: options.placeholders.place,
      sub: options.tags.place,
      size: "l",
      state: "hidden",
    });
  } else {
    drawPlace(ctx, slots, rootX);
  }

  // Modo: una línea en codo por rasgo, de la raíz a la columna de la izquierda.
  const count = Math.max(1, manner.length);
  if (options.showManner === false || manner.length === 0) {
    ctx.items.push({ kind: "path", d: `M${left} ${ROOT_TOP + 8} H14 V${MANNER_Y - 6} H36`, dashed: true });
    ctx.items.push({
      kind: "label",
      x: 40,
      y: MANNER_Y,
      anchor: "start",
      text: options.placeholders.manner,
      size: "l",
      state: "hidden",
    });
  } else {
    manner.forEach((slot, j) => {
      const i = manner.length - 1 - j;
      const y = MANNER_Y + j * LINE_STEP;
      ctx.items.push({ kind: "path", d: `M${left} ${ROOT_TOP + 8 + i * 7} H${14 + i * 7} V${y - 6} H36` });
      label(ctx, {
        x: 40,
        y,
        anchor: "start",
        text: valueText(slot, options.name(slot.feature), isHidden(ctx, slot.key)),
        size: "l",
        key: slot.key,
        part: slot.feature,
      });
    });
  }

  return { width, height: MANNER_Y + count * LINE_STEP, items: ctx.items };
};

/** El esquema general de la lámina: todos los nodos y rasgos, con «±». */
export const generalSlots = (): DisplaySlot[] => {
  const pm = "±" as const;
  return [
    { key: "root.consonantal", zone: "root", feature: "consonantal", value: pm },
    { key: "root.sonorant", zone: "root", feature: "sonorant", value: pm },
    { key: "laryngeal.voice", zone: "laryngeal", feature: "voice", value: pm },
    { key: "laryngeal.spreadGlottis", zone: "laryngeal", feature: "spreadGlottis", value: pm },
    { key: "place.labial", zone: "place", feature: "labial", value: "node" },
    { key: "labial.round", zone: "place", feature: "round", node: "labial", value: pm },
    { key: "place.coronal", zone: "place", feature: "coronal", value: "node" },
    { key: "coronal.anterior", zone: "place", feature: "anterior", node: "coronal", value: pm },
    { key: "coronal.distributed", zone: "place", feature: "distributed", node: "coronal", value: pm },
    { key: "place.dorsal", zone: "place", feature: "dorsal", value: "node" },
    { key: "dorsal.high", zone: "place", feature: "high", node: "dorsal", value: pm },
    { key: "dorsal.low", zone: "place", feature: "low", node: "dorsal", value: pm },
    { key: "dorsal.back", zone: "place", feature: "back", node: "dorsal", value: pm },
    { key: "dorsal.tense", zone: "place", feature: "tense", node: "dorsal", value: pm },
    { key: "manner.continuant", zone: "manner", feature: "continuant", value: pm },
    { key: "manner.strident", zone: "manner", feature: "strident", value: pm },
    { key: "manner.lateral", zone: "manner", feature: "lateral", value: pm },
    { key: "manner.nasal", zone: "manner", feature: "nasal", value: pm },
  ];
};
