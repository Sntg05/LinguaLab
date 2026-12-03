/* ============================================================
   LinguaLab — portada: cableado del árbol en vivo

   Escucha el mismo campo que el transcriptor y, un momento después de la
   última tecla, etiqueta la frase (pidiendo el modelo solo la primera vez),
   la analiza con `syntax.ts` y redibuja el SVG del recuadro. Las respuestas
   viejas se descartan: si llegan fuera de orden, gana la última frase escrita.
   ============================================================ */

import { lingualab } from "../../composition-root";
import { splitForTagging } from "../pos/rules";
import {
  analyseSentence,
  failureText,
  type HeroTreeLayout,
  heroLayout,
  type LiveTreeStrings,
  PHRASE_LABELS,
} from "./syntax";

const SVG_NS = "http://www.w3.org/2000/svg";
const DELAY_MS = 350;

const svgNode = (tag: string, attributes: Readonly<Record<string, string | number>>): SVGElement => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
};

/** Redibuja el árbol con las mismas clases que el dibujo inicial que escribe el servidor. */
export const paintHeroTree = (svg: SVGSVGElement, layout: HeroTreeLayout, label: string): void => {
  svg.setAttribute("viewBox", `0 0 ${layout.width} ${layout.height}`);
  svg.setAttribute("width", String(layout.width));
  svg.setAttribute("height", String(layout.height));
  svg.setAttribute("aria-label", label);
  const edges = svgNode("g", { class: "tree__edges" });
  for (const edge of layout.edges) {
    edges.append(
      svgNode("path", {
        d: `M${edge.x1} ${edge.y1} L${edge.x2} ${edge.y2}`,
        ...(edge.lexical ? { class: "tree__lex" } : {}),
      }),
    );
  }
  const group = (leaf: boolean) => {
    const g = svgNode("g", { class: leaf ? "tree__leaves" : "tree__nodes", "text-anchor": "middle" });
    for (const item of layout.labels.filter((candidate) => candidate.leaf === leaf)) {
      const text = svgNode("text", { x: item.x, y: item.y });
      text.textContent = item.text;
      g.append(text);
    }
    return g;
  };
  svg.replaceChildren(edges, group(false), group(true));
};

export function initLiveTree(): void {
  const root = document.querySelector<HTMLElement>("[data-transcriber]");
  const input = root?.querySelector<HTMLInputElement>("[data-transcriber-input]");
  const figure = root?.querySelector<HTMLElement>("[data-live-tree]");
  const svg = figure?.querySelector<SVGSVGElement>("svg");
  const caption = figure?.querySelector<HTMLElement>("[data-live-tree-caption]");
  const open = figure?.querySelector<HTMLElement>("[data-live-tree-open]");
  if (!input || !figure || !svg || !caption || !open) return;

  let strings: LiveTreeStrings;
  try {
    strings = JSON.parse(figure.dataset["liveTreeStrings"] ?? "") as LiveTreeStrings;
  } catch {
    return;
  }
  const locale = document.documentElement.lang === "en" ? "en" : "es";
  const treeLabel = figure.dataset["liveTreeLabel"] ?? "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  let request = 0;

  const show = (state: "tree" | "message" | "busy", text: string): void => {
    figure.dataset["state"] = state;
    svg.toggleAttribute("hidden", state === "message");
    open.toggleAttribute("hidden", state !== "message");
    caption.textContent = text;
  };

  const update = async (): Promise<void> => {
    const sentence = input.value.trim();
    const current = ++request;
    const tokens = splitForTagging(sentence, "es");
    if (tokens.length === 0) {
      show("message", strings.empty);
      return;
    }
    show("busy", strings.loading);
    const tags = await lingualab.posTagger.tag(
      tokens.map((token) => token.text),
      "es",
      { requireVerb: true },
    );
    if (current !== request) return;
    if (!tags.ok) {
      show("message", strings.unavailable);
      return;
    }
    const outcome = analyseSentence(tokens, tags.value, PHRASE_LABELS[locale]);
    if (outcome.kind === "failure") {
      show("message", failureText(outcome.error, sentence, strings));
      return;
    }
    paintHeroTree(svg, heroLayout(outcome.brackets), `${treeLabel} ${outcome.brackets}`);
    const notes = outcome.contractions.map((word) => strings.contraction.replace("{word}", word));
    show("tree", [strings.caption.replace("{sentence}", sentence), strings.automatic, ...notes].join(" "));
  };

  input.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => void update(), DELAY_MS);
  });
}
