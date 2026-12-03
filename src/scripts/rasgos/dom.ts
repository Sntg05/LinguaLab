/* ============================================================
   LinguaLab — geometría de rasgos: piezas de DOM

   Un ayudante para crear elementos con su texto como nodo de texto (nunca
   `innerHTML` con datos), y el pintado SVG de una disposición de `layout.ts`.

   Los colores van como atributos con `var(--…)`: el SVG se ve igual en la página
   (claro y oscuro) y, al descargarlo, `svgString` de ArborLab cambia cada
   variable por su color, así el archivo se abre bien en cualquier programa. Sin
   atributos `style`: la CSP los bloquea.
   ============================================================ */

import type { LabelState, TreeLayout } from "./layout";

type Child = Node | string | null | undefined | false;

export const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | boolean | undefined>> = {},
  ...children: readonly Child[]
): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === false) continue;
    element.setAttribute(name, value === true ? "" : value);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return element;
};

const SVG_NS = "http://www.w3.org/2000/svg";

const svg = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number>>,
): SVGElementTagNameMap[K] => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
};

const FONT = { l: 17, m: 15, s: 13 } as const;

const FILL: Readonly<Record<LabelState, string>> = {
  plain: "var(--ink)",
  hidden: "var(--accent)",
  now: "var(--accent)",
  diff: "var(--accent)",
  good: "var(--ok)",
  wrong: "var(--warn)",
  selected: "var(--accent)",
  faded: "var(--ink-muted)",
};

/** Además del color, una marca que no depende de él (WCAG 1.4.1). */
const EMPHASIS: Readonly<Partial<Record<LabelState, Record<string, string>>>> = {
  now: { "font-weight": "700", "text-decoration": "underline" },
  diff: { "font-weight": "700" },
  wrong: { "font-weight": "700", "text-decoration": "underline" },
  selected: { "font-weight": "700", "text-decoration": "underline" },
  faded: { "text-decoration": "line-through" },
};

export interface PaintOptions {
  /** Lo que lee un lector de pantalla del dibujo entero. */
  readonly label: string;
  /** Rótulos con `part` pulsables (esquema general). */
  readonly interactive?: boolean;
}

export const paintTree = (layout: TreeLayout, options: PaintOptions): SVGSVGElement => {
  const root = svg("svg", {
    viewBox: `0 0 ${layout.width} ${layout.height}`,
    width: layout.width,
    height: layout.height,
    class: "geo-svg",
    role: options.interactive ? "group" : "img",
    "aria-label": options.label,
  });
  root.append(svg("rect", { width: "100%", height: "100%", fill: "var(--surface)" }));

  for (const item of layout.items) {
    if (item.kind === "line" || item.kind === "path") {
      const stroke =
        item.kind === "line" && item.tone === "spread"
          ? "var(--accent)"
          : item.kind === "line" && item.tone === "cut"
            ? "var(--warn)"
            : item.dashed || (item.kind === "line" && item.tone === "faded")
              ? "var(--line-strong)"
              : "var(--ink)";
      const attributes: Record<string, string | number> = {
        fill: "none",
        stroke,
        "stroke-width": item.kind === "line" && (item.tone === "spread" || item.tone === "cut") ? 2.2 : 1.3,
      };
      if (item.dashed) attributes["stroke-dasharray"] = "6 5";
      root.append(
        item.kind === "line"
          ? svg("line", { ...attributes, x1: item.x1, y1: item.y1, x2: item.x2, y2: item.y2 })
          : svg("path", { ...attributes, d: item.d }),
      );
      continue;
    }
    const text = svg("text", {
      x: item.x,
      y: item.y,
      "text-anchor": item.anchor,
      "font-family": "var(--font-ipa)",
      "font-size": FONT[item.size],
      fill: FILL[item.state],
      ...(EMPHASIS[item.state] ?? {}),
    });
    text.append(document.createTextNode(item.text));
    if (item.sub !== undefined) {
      const sub = svg("tspan", { dy: 5, "font-size": 11 });
      sub.append(document.createTextNode(item.sub));
      text.append(sub);
    }
    if (item.key !== undefined) text.setAttribute("data-geo-key", item.key);
    if (options.interactive && item.part !== undefined) {
      text.setAttribute("data-geo-part", item.part);
      text.setAttribute("tabindex", "0");
      text.setAttribute("role", "button");
      text.setAttribute("aria-pressed", item.state === "selected" ? "true" : "false");
      text.setAttribute("class", "geo-part");
    }
    root.append(text);
  }
  return root;
};
