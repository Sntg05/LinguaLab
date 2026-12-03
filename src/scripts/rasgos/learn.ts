/* ============================================================
   LinguaLab — geometría de rasgos: «Aprende»

   El esquema general es pulsable: cada parte (la raíz, un nodo o un rasgo)
   explica qué es y qué fonemas del inventario en uso la llevan. El resto de la
   sección (partes, glosario, errores) ya viene escrito desde el servidor.
   ============================================================ */

import { ARTICULATORS } from "@lingualab/core";
import { currentSegments, featureName, type GeoContext, need, baseTreeOptions } from "./context";
import { el, paintTree } from "./dom";
import { generalSlots, layoutTree } from "./layout";
import { featureExamples } from "./rules";

export const createLearnSection = (ctx: GeoContext): { render(): void } => {
  const figure = need<HTMLElement>(ctx.root, "[data-geo-general]");
  const info = need<HTMLElement>(ctx.root, "[data-geo-general-info]");
  let selected = "root";

  const explain = (): HTMLElement[] => {
    const general = ctx.payload.general[selected];
    if (general !== undefined && !(ARTICULATORS as readonly string[]).includes(selected)) {
      return [el("h3", {}, general.title), el("p", {}, general.body)];
    }
    const feature = ctx.payload.features[selected as keyof typeof ctx.payload.features];
    const examples = featureExamples(currentSegments(ctx), selected);
    const list = (items: readonly string[]) =>
      items.length > 0 ? items.join(" ") : ctx.strings.text("geo.learn.none");
    const isNode = (ARTICULATORS as readonly string[]).includes(selected);
    return [
      el("h3", {}, general?.title ?? `[${featureName(ctx, selected)}]`),
      el("p", { class: "geo-muted" }, feature?.zone ?? ""),
      el("p", {}, general?.body ?? feature?.definition ?? ""),
      isNode
        ? el("p", { class: "geo-examples" }, `${ctx.strings.text("geo.learn.with")}: `, el("span", { class: "ipa" }, list(examples.carriers)))
        : el(
            "p",
            { class: "geo-examples" },
            `${ctx.strings.text("geo.learn.withPlus")}: `,
            el("span", { class: "ipa" }, list(examples.plus)),
            el("br"),
            `${ctx.strings.text("geo.learn.withMinus")}: `,
            el("span", { class: "ipa" }, list(examples.minus)),
          ),
    ];
  };

  const render = (focus = false): void => {
    const svg = paintTree(layoutTree(generalSlots(), { ...baseTreeOptions(ctx), parts: true, selected }), {
      label: ctx.strings.text("geo.tree.general"),
      interactive: true,
    });
    figure.replaceChildren(svg);
    info.replaceChildren(...explain());
    if (focus) svg.querySelector<SVGElement>(`[data-geo-part="${CSS.escape(selected)}"]`)?.focus();
  };

  const pick = (target: EventTarget | null): boolean => {
    const part = target instanceof Element ? target.closest("[data-geo-part]")?.getAttribute("data-geo-part") : null;
    if (!part) return false;
    selected = part;
    render(true);
    return true;
  };
  figure.addEventListener("click", (event) => pick(event.target));
  figure.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && pick(event.target)) event.preventDefault();
  });

  return { render: () => render(false) };
};
