/**
 * Un árbol de constituyentes para oraciones simples del español, a partir de
 * las categorías UPOS que da el etiquetador.
 *
 * MÉTODO
 *
 * Un análisis descendente con unas pocas reglas de estructura de frase, las de
 * un primer curso de sintaxis:
 *
 *   S   → (SN) SV
 *   SN  → Pron | (Det|Num)* Adj* N Adj* SP*    (N: sustantivo o nombre propio)
 *   SP  → P SN
 *   SV  → Adv* Pron* Aux* V (SN | SP | SAdj | Adv)*
 *   SAdj → Adj
 *
 * El sujeto puede faltar (sujeto tácito: «llueve»). Un pronombre átono antes
 * del verbo («lo ha visto») es un clítico del SV; uno tónico al empezar
 * («ella canta»), el sujeto.
 *
 * LO QUE NO HACE
 *
 * No analiza coordinación, subordinación, incisos ni orden marcado (sujeto
 * después del verbo): cuando la oración se sale de las reglas, lo dice con la
 * palabra donde se detuvo, en vez de dibujar un árbol equivocado. Y depende de
 * las etiquetas: si el etiquetador se equivoca, el árbol también.
 */
import { err, ok, type Result } from "../result";

export interface TaggedWord {
  readonly word: string;
  readonly upos: string;
}

export type PhraseLabel = "S" | "NP" | "VP" | "PP" | "AP";

export type WordCategory = "Det" | "Num" | "N" | "Pron" | "Adj" | "Adv" | "P" | "Aux" | "V";

export type Constituent =
  | {
      readonly kind: "phrase";
      readonly label: PhraseLabel;
      readonly children: readonly Constituent[];
    }
  | { readonly kind: "word"; readonly category: WordCategory; readonly word: string };

export type ChunkError =
  | { readonly code: "empty" }
  | { readonly code: "no-verb" }
  /** `index` es la posición de `word` entre las palabras recibidas. */
  | { readonly code: "unsupported"; readonly word: string; readonly index: number };

/** Los pronombres átonos del español: delante del verbo son clíticos, no sujetos. */
const CLITICS = new Set(["me", "te", "se", "lo", "la", "los", "las", "le", "les", "nos", "os"]);

const VERBAL = new Set(["VERB", "AUX"]);

const word = (item: TaggedWord, category: WordCategory): Constituent => ({
  kind: "word",
  category,
  word: item.word,
});

const phrase = (label: PhraseLabel, children: readonly Constituent[]): Constituent => ({
  kind: "phrase",
  label,
  children,
});

type Parse = { readonly node: Constituent; readonly next: number } | null;

class Parser {
  constructor(private readonly words: readonly TaggedWord[]) {}

  private upos(index: number): string | undefined {
    return this.words[index]?.upos;
  }

  private at(index: number): TaggedWord {
    return this.words[index] as TaggedWord;
  }

  private isClitic(index: number): boolean {
    return this.upos(index) === "PRON" && CLITICS.has(this.at(index).word.toLowerCase());
  }

  noun(index: number): Parse {
    const children: Constituent[] = [];
    let i = index;
    if (this.upos(i) === "PRON" && !this.isClitic(i)) {
      return { node: phrase("NP", [word(this.at(i), "Pron")]), next: i + 1 };
    }
    while (this.upos(i) === "DET" || this.upos(i) === "NUM") {
      children.push(word(this.at(i), this.upos(i) === "NUM" ? "Num" : "Det"));
      i += 1;
    }
    while (this.upos(i) === "ADJ") {
      children.push(word(this.at(i), "Adj"));
      i += 1;
    }
    const head = this.upos(i);
    if (head !== "NOUN" && head !== "PROPN") return null;
    while (this.upos(i) === "NOUN" || this.upos(i) === "PROPN") {
      children.push(word(this.at(i), "N"));
      i += 1;
    }
    while (this.upos(i) === "ADJ") {
      children.push(word(this.at(i), "Adj"));
      i += 1;
    }
    for (let pp = this.prepositional(i); pp !== null; pp = this.prepositional(i)) {
      children.push(pp.node);
      i = pp.next;
    }
    return { node: phrase("NP", children), next: i };
  }

  prepositional(index: number): Parse {
    if (this.upos(index) !== "ADP") return null;
    const object = this.noun(index + 1);
    if (object === null) return null;
    return { node: phrase("PP", [word(this.at(index), "P"), object.node]), next: object.next };
  }

  verbal(index: number): Parse {
    const children: Constituent[] = [];
    let i = index;
    while (this.upos(i) === "ADV") {
      children.push(word(this.at(i), "Adv"));
      i += 1;
    }
    while (this.isClitic(i)) {
      children.push(word(this.at(i), "Pron"));
      i += 1;
    }
    if (!VERBAL.has(this.upos(i) ?? "")) return null;
    // Los auxiliares seguidos de otra forma verbal son Aux; la última forma es el verbo.
    while (VERBAL.has(this.upos(i) ?? "")) {
      const last = !VERBAL.has(this.upos(i + 1) ?? "");
      children.push(word(this.at(i), last ? "V" : "Aux"));
      i += 1;
    }
    for (;;) {
      const complement = this.complement(i);
      if (complement === null) break;
      children.push(complement.node);
      i = complement.next;
    }
    return { node: phrase("VP", children), next: i };
  }

  private complement(index: number): Parse {
    const upos = this.upos(index);
    if (upos === "ADV") return { node: word(this.at(index), "Adv"), next: index + 1 };
    if (upos === "ADJ" && !this.startsNoun(index)) {
      return { node: phrase("AP", [word(this.at(index), "Adj")]), next: index + 1 };
    }
    return this.prepositional(index) ?? this.noun(index);
  }

  /** Un adjetivo que abre un SN («buenas noticias») no es un SAdj suelto. */
  private startsNoun(index: number): boolean {
    let i = index;
    while (this.upos(i) === "ADJ") i += 1;
    return this.upos(i) === "NOUN" || this.upos(i) === "PROPN";
  }

  sentence(): Parse {
    const subject = this.noun(0);
    if (subject !== null) {
      const predicate = this.verbal(subject.next);
      if (predicate !== null)
        return { node: phrase("S", [subject.node, predicate.node]), next: predicate.next };
    }
    const predicate = this.verbal(0);
    return predicate === null
      ? null
      : { node: phrase("S", [predicate.node]), next: predicate.next };
  }

  /** Hasta dónde llega el análisis más largo, para decir dónde se detuvo. */
  furthest(): number {
    return Math.max(this.sentence()?.next ?? 0, this.noun(0)?.next ?? 0);
  }
}

export const chunkSentence = (input: readonly TaggedWord[]): Result<Constituent, ChunkError> => {
  // La puntuación final no es parte del árbol; la de dentro sí cuenta (y no se sabe analizar).
  let end = input.length;
  while (end > 0 && input[end - 1]?.upos === "PUNCT") end -= 1;
  const words = input.slice(0, end);
  if (words.length === 0) return err({ code: "empty" });
  if (!words.some((item) => VERBAL.has(item.upos))) return err({ code: "no-verb" });

  const parser = new Parser(words);
  const parsed = parser.sentence();
  if (parsed !== null && parsed.next === words.length) return ok(parsed.node);
  const index = parsed?.next ?? parser.furthest();
  return err({ code: "unsupported", word: words[index]?.word ?? "", index });
};

/** La notación de corchetes de ArborLab, con los rótulos de sintagma del idioma de la página. */
export const toBrackets = (
  node: Constituent,
  labels: Readonly<Record<PhraseLabel, string>>,
): string =>
  node.kind === "word"
    ? `[${node.category} ${node.word}]`
    : `[${labels[node.label]} ${node.children.map((child) => toBrackets(child, labels)).join(" ")}]`;
