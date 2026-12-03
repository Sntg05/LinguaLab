/* ============================================================
   LinguaLab — geometría de rasgos: «Practica»

   Dos ejercicios con el inventario en uso: completar los valores de un árbol
   (la estructura se da dibujada) y reconocer un fonema por su árbol, con tres
   distractores, dos de ellos de la misma clase.
   ============================================================ */

import { type Segment, treeDifferences } from "@lingualab/core";
import { currentSegments, featureName, type GeoContext, need, notesList, renderPicker, segmentSvg, segmentText } from "./context";
import { el, paintTree } from "./dom";
import { layoutTree } from "./layout";
import { baseTreeOptions } from "./context";
import { cellText, fillKeys, makeGuess, scoreFill } from "./rules";
import { flattenTree } from "@lingualab/core";

type Mode = "fill" | "guess";

export const createPracticeSection = (ctx: GeoContext): { render(): void } => {
  const area = need<HTMLElement>(ctx.root, "[data-geo-practice-area]");
  const modes = [...ctx.root.querySelectorAll<HTMLButtonElement>("[data-geo-practice-mode]")];
  let mode: Mode = "fill";
  let fillId = ctx.prefs().language === "es" ? "e" : "i";
  let answers = new Map<string, string>();
  let checked = false;
  let guess: { target: string; options: string[] } | null = null;
  let chosen: string | null = null;
  let score = { ok: 0, total: 0 };

  const renderFill = (segments: readonly Segment[]): void => {
    const segment = segments.find((candidate) => candidate.id === fillId) ?? segments[0];
    if (segment === undefined) return;
    fillId = segment.id;
    const picker = el("div", { class: "geo-picker" });
    renderPicker(ctx, picker, segments, segment.id, (id) => {
      fillId = id;
      answers = new Map();
      checked = false;
      render();
    });
    const result = scoreFill(segment, answers);
    const marks = checked ? result.marks : new Map<string, "good" | "wrong">();
    const fields = fillKeys(segment).map((slot) => {
      const options = slot.feature === "continuant" ? ["+", "-", "contour"] : ["+", "-"];
      const select = el(
        "select",
        { "data-geo-fill": slot.key, "aria-invalid": checked && marks.get(slot.key) === "wrong" ? "true" : undefined },
        el("option", { value: "" }, "?"),
        ...options.map((value) => el("option", { value, selected: answers.get(slot.key) === value }, cellText(value))),
      );
      select.addEventListener("change", () => {
        answers.set(slot.key, select.value);
        checked = false;
        render();
        area.querySelector<HTMLSelectElement>(`[data-geo-fill="${CSS.escape(slot.key)}"]`)?.focus();
      });
      const state = marks.get(slot.key);
      return el("label", { class: state === undefined ? "geo-fill" : `geo-fill is-${state}` }, el("span", {}, `[${featureName(ctx, slot.feature)}]`), select);
    });
    const check = el("button", { type: "button", class: "btn btn--primary" }, ctx.strings.text("geo.practice.check"));
    check.addEventListener("click", () => {
      checked = true;
      render();
      ctx.announce(ctx.strings.format("geo.practice.score", { ok: result.ok, total: result.total }));
    });
    const clear = el("button", { type: "button", class: "btn btn--quiet" }, ctx.strings.text("geo.practice.clear"));
    clear.addEventListener("click", () => {
      answers = new Map();
      checked = false;
      render();
    });
    const random = el("button", { type: "button", class: "btn btn--quiet" }, ctx.strings.text("geo.practice.random"));
    random.addEventListener("click", () => {
      fillId = segments[Math.floor(Math.random() * segments.length)]?.id ?? fillId;
      answers = new Map();
      checked = false;
      render();
    });
    const text = segmentText(ctx, ctx.prefs().language, segment.id);
    const tree = paintTree(
      layoutTree(flattenTree(segment.tree), { ...baseTreeOptions(ctx), title: `/${segment.ipa}/`, hidden: true, marks }),
      { label: ctx.strings.format("geo.tree.label", { ipa: segment.ipa }) },
    );
    area.replaceChildren(
      el("div", { class: "geo-row" }, random),
      picker,
      el(
        "div",
        { class: "geo-split" },
        el("figure", { class: "geo-figure" }, tree),
        el(
          "div",
          { class: "geo-card" },
          el("h3", {}, ctx.strings.format("geo.practice.complete", { ipa: segment.ipa })),
          el("p", { class: "geo-muted" }, ctx.strings.format("geo.practice.given", { description: text.description })),
          el("div", { class: "geo-fills" }, ...fields),
          el("div", { class: "geo-row" }, check, clear),
          checked ? el("p", { class: "geo-score" }, ctx.strings.format("geo.practice.score", { ok: result.ok, total: result.total })) : "",
          checked && result.ok < result.total ? el("p", { class: "geo-muted" }, ctx.strings.text("geo.practice.fix")) : "",
          checked && text.notes.length > 0 ? notesList(ctx, text.notes) : "",
        ),
      ),
    );
  };

  const renderGuess = (segments: readonly Segment[]): void => {
    if (guess === null || !segments.some((segment) => segment.id === guess?.target)) {
      guess = makeGuess(segments, Math.random);
      chosen = null;
    }
    const current = guess;
    const target = segments.find((segment) => segment.id === current.target);
    if (target === undefined) return;
    const language = ctx.prefs().language;
    const buttons = current.options.map((id) => {
      const option = segments.find((segment) => segment.id === id);
      const button = el(
        "button",
        {
          type: "button",
          class: chosen === id && id !== current.target ? "geo-opt geo-opt--ipa is-wrong" : "geo-opt geo-opt--ipa",
          disabled: chosen !== null,
          "data-geo-guess": id,
        },
        `/${option?.ipa ?? id}/`,
      );
      button.addEventListener("click", () => {
        chosen = id;
        score = { ok: score.ok + (id === current.target ? 1 : 0), total: score.total + 1 };
        render();
        const feedback = area.querySelector(".geo-feedback")?.textContent;
        if (feedback) ctx.announce(feedback);
        area.querySelector<HTMLElement>("[data-geo-another]")?.focus();
      });
      return button;
    });
    let feedback: HTMLElement | string = "";
    if (chosen !== null) {
      const right = chosen === current.target;
      const parts: (string | HTMLElement)[] = [
        el("strong", {}, ctx.strings.text(right ? "geo.practice.right" : "geo.practice.wrong")),
        " ",
        ctx.strings.format("geo.practice.itIs", { ipa: target.ipa, description: segmentText(ctx, language, target.id).description }),
      ];
      const picked = segments.find((segment) => segment.id === chosen);
      if (!right && picked !== undefined) {
        const differences = treeDifferences(target.tree, picked.tree);
        const names = differences.map((key) => {
          const slot = [...flattenTree(target.tree), ...flattenTree(picked.tree)].find((candidate) => candidate.key === key);
          return `[${featureName(ctx, slot?.feature ?? key)}]`;
        });
        parts.push(" ", ctx.strings.format("geo.practice.differs", { other: picked.ipa, n: differences.length, list: [...new Set(names)].join(", ") }));
      }
      const another = el("button", { type: "button", class: "btn btn--primary", "data-geo-another": true }, ctx.strings.text("geo.practice.another"));
      another.addEventListener("click", () => {
        guess = makeGuess(segments, Math.random);
        chosen = null;
        render();
        area.querySelector<HTMLElement>("[data-geo-guess]")?.focus();
      });
      feedback = el("div", {}, el("div", { class: right ? "geo-feedback geo-feedback--ok" : "geo-feedback geo-feedback--no" }, ...parts), el("div", { class: "geo-row" }, another));
    }
    area.replaceChildren(
      el(
        "div",
        { class: "geo-split" },
        el("figure", { class: "geo-figure" }, segmentSvg(ctx, target.tree, "?", { title: "" })),
        el(
          "div",
          { class: "geo-card" },
          el("h3", {}, ctx.strings.text("geo.practice.which")),
          el("div", { class: "geo-options" }, ...buttons),
          feedback,
          el("p", { class: "geo-score" }, ctx.strings.format("geo.practice.hits", score)),
        ),
      ),
    );
  };

  const render = (): void => {
    for (const button of modes) button.setAttribute("aria-pressed", button.dataset["geoPracticeMode"] === mode ? "true" : "false");
    const segments = currentSegments(ctx);
    if (mode === "fill") renderFill(segments);
    else renderGuess(segments);
  };

  for (const button of modes) {
    button.addEventListener("click", () => {
      mode = button.dataset["geoPracticeMode"] === "guess" ? "guess" : "fill";
      render();
    });
  }
  return { render };
};
