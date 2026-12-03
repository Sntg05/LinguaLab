/**
 * Los fonemas del español y del inglés como árboles de rasgos.
 *
 * ESPAÑOL
 *
 * Los 24 fonemas y los valores del artifact «Árboles de rasgos del español» del
 * dueño, que sigue los esquemas por clase de su curso de fonología: cada clase
 * especifica solo sus rasgos de modo (las oclusivas [−continuo]; las fricativas
 * [+continuo] y [±estridente]; la africada el contorno; las laterales y las
 * róticas [lateral], y las róticas además [−nasal]). Dos subsistemas cambian el
 * inventario: el seseante, sin /θ/ y con /s/ predorsal [+distribuido], y el
 * yeísta, sin /ʎ/.
 *
 * INGLÉS
 *
 * Inglés general estadounidense: 24 consonantes y 11 vocales, con la misma
 * convención por clase para que los árboles de las dos lenguas se puedan
 * comparar rasgo a rasgo. Los valores siguen las tablas de Hayes (2009) y Odden
 * (2005); los que dependen del análisis llevan la marca `review`.
 *
 * `review` lista las claves de `flattenTree` cuyo valor conviene confirmar en
 * clase; la página explica cada una.
 */
import type { FeatureTree } from "./geometry";

export const MANNER_CLASSES = [
  "vowel",
  "glide",
  "stop",
  "fricative",
  "affricate",
  "nasal",
  "lateral",
  "rhotic",
  "glottal",
] as const;

export type MannerClass = (typeof MANNER_CLASSES)[number];

export type InventoryLanguage = "es" | "en";

export interface Segment {
  /** Único dentro de su lengua; sirve de clave para los textos de la página. */
  readonly id: string;
  readonly ipa: string;
  readonly mannerClass: MannerClass;
  readonly tree: FeatureTree;
  /** Una palabra donde se oye, en la ortografía de la lengua. */
  readonly example: string;
  readonly review: readonly string[];
}

export interface InventoryOptions {
  /** Subsistema seseante: sin /θ/, y /s/ predorsal. */
  readonly seseo?: boolean;
  /** Subsistema yeísta: sin /ʎ/. */
  readonly yeismo?: boolean;
}

type Spec = Omit<Segment, "review"> & { readonly review?: readonly string[] };

const seg = (spec: Spec): Segment => ({ ...spec, review: spec.review ?? [] });

/* Las piezas que se repiten, con nombre: así cada fonema se lee como su descripción. */
const VOWEL = { consonantal: "-", sonorant: "+", voice: "+", continuant: "+" } as const;
const OBSTRUENT = { consonantal: "+", sonorant: "-" } as const;
const SONORANT_C = { consonantal: "+", sonorant: "+", voice: "+" } as const;
const BILABIAL = { labial: { round: "-" } } as const;
const ALVEOLAR = { coronal: { anterior: "+", distributed: "-" } } as const;
const PALATAL = { coronal: { anterior: "-", distributed: "+" } } as const;
const VELAR = { dorsal: { high: "+", back: "+" } } as const;
const STOP = { continuant: "-" } as const;

const spanishBase = (seseo: boolean): Segment[] => [
  seg({
    id: "i",
    ipa: "i",
    mannerClass: "vowel",
    example: "mil",
    tree: { ...VOWEL, place: { dorsal: { high: "+", low: "-", back: "-" } } },
  }),
  seg({
    id: "e",
    ipa: "e",
    mannerClass: "vowel",
    example: "mes",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "-", back: "-" } } },
  }),
  seg({
    id: "a",
    ipa: "a",
    mannerClass: "vowel",
    example: "mar",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "+", back: "+" } } },
    review: ["dorsal.back"],
  }),
  seg({
    id: "o",
    ipa: "o",
    mannerClass: "vowel",
    example: "sol",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "-", low: "-", back: "+" } },
    },
  }),
  seg({
    id: "u",
    ipa: "u",
    mannerClass: "vowel",
    example: "luz",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "+", low: "-", back: "+" } },
    },
  }),
  seg({
    id: "p",
    ipa: "p",
    mannerClass: "stop",
    example: "pan",
    tree: { ...OBSTRUENT, voice: "-", place: BILABIAL, ...STOP },
  }),
  seg({
    id: "b",
    ipa: "b",
    mannerClass: "stop",
    example: "van",
    tree: { ...OBSTRUENT, voice: "+", place: BILABIAL, ...STOP },
  }),
  seg({
    id: "t",
    ipa: "t",
    mannerClass: "stop",
    example: "tan",
    tree: { ...OBSTRUENT, voice: "-", place: ALVEOLAR, ...STOP },
    review: ["coronal.distributed"],
  }),
  seg({
    id: "d",
    ipa: "d",
    mannerClass: "stop",
    example: "dan",
    tree: { ...OBSTRUENT, voice: "+", place: ALVEOLAR, ...STOP },
    review: ["coronal.distributed"],
  }),
  seg({
    id: "k",
    ipa: "k",
    mannerClass: "stop",
    example: "can",
    tree: { ...OBSTRUENT, voice: "-", place: VELAR, ...STOP },
  }),
  seg({
    id: "g",
    ipa: "g",
    mannerClass: "stop",
    example: "gato",
    tree: { ...OBSTRUENT, voice: "+", place: VELAR, ...STOP },
  }),
  seg({
    id: "f",
    ipa: "f",
    mannerClass: "fricative",
    example: "fe",
    tree: { ...OBSTRUENT, voice: "-", place: BILABIAL, continuant: "+", strident: "+" },
  }),
  seg({
    id: "θ",
    ipa: "θ",
    mannerClass: "fricative",
    example: "caza",
    tree: {
      ...OBSTRUENT,
      voice: "-",
      place: { coronal: { anterior: "+", distributed: "+" } },
      continuant: "+",
      strident: "-",
    },
  }),
  seg({
    id: "s",
    ipa: "s",
    mannerClass: "fricative",
    example: "casa",
    tree: {
      ...OBSTRUENT,
      voice: "-",
      place: { coronal: { anterior: "+", distributed: seseo ? "+" : "-" } },
      continuant: "+",
      strident: "+",
    },
  }),
  seg({
    id: "ʝ",
    ipa: "ʝ",
    mannerClass: "fricative",
    example: "mayo",
    tree: { ...OBSTRUENT, voice: "+", place: PALATAL, continuant: "+", strident: "-" },
    review: ["place.coronal", "manner.strident"],
  }),
  seg({
    id: "x",
    ipa: "x",
    mannerClass: "fricative",
    example: "jota",
    tree: { ...OBSTRUENT, voice: "-", place: VELAR, continuant: "+", strident: "-" },
  }),
  seg({
    id: "tʃ",
    ipa: "t͡ʃ",
    mannerClass: "affricate",
    example: "chico",
    tree: {
      ...OBSTRUENT,
      voice: "-",
      place: { coronal: { anterior: "-", distributed: "-" } },
      continuant: "contour",
    },
    review: ["coronal.distributed"],
  }),
  seg({
    id: "m",
    ipa: "m",
    mannerClass: "nasal",
    example: "mapa",
    tree: { ...SONORANT_C, place: BILABIAL, ...STOP, nasal: "+" },
  }),
  seg({
    id: "n",
    ipa: "n",
    mannerClass: "nasal",
    example: "nido",
    tree: { ...SONORANT_C, place: ALVEOLAR, ...STOP, nasal: "+" },
  }),
  seg({
    id: "ɲ",
    ipa: "ɲ",
    mannerClass: "nasal",
    example: "cuña",
    tree: { ...SONORANT_C, place: PALATAL, ...STOP, nasal: "+" },
  }),
  seg({
    id: "l",
    ipa: "l",
    mannerClass: "lateral",
    example: "pala",
    tree: { ...SONORANT_C, place: ALVEOLAR, ...STOP, lateral: "+" },
  }),
  seg({
    id: "ʎ",
    ipa: "ʎ",
    mannerClass: "lateral",
    example: "calle",
    tree: { ...SONORANT_C, place: PALATAL, ...STOP, lateral: "+" },
  }),
  seg({
    id: "ɾ",
    ipa: "ɾ",
    mannerClass: "rhotic",
    example: "para",
    tree: { ...SONORANT_C, place: ALVEOLAR, continuant: "-", lateral: "-", nasal: "-" },
    review: ["manner.continuant"],
  }),
  seg({
    id: "r",
    ipa: "r",
    mannerClass: "rhotic",
    example: "perro",
    tree: { ...SONORANT_C, place: ALVEOLAR, continuant: "+", lateral: "-", nasal: "-" },
    review: ["manner.continuant"],
  }),
];

export const spanishInventory = (options: InventoryOptions = {}): Segment[] =>
  spanishBase(options.seseo === true).filter(
    (segment) =>
      !(options.seseo === true && segment.id === "θ") &&
      !(options.yeismo === true && segment.id === "ʎ"),
  );

const PALATO_ALVEOLAR = { coronal: { anterior: "-", distributed: "+" } } as const;
const DENTAL = { coronal: { anterior: "+", distributed: "+" } } as const;

const ENGLISH: readonly Segment[] = [
  seg({
    id: "i",
    ipa: "i",
    mannerClass: "vowel",
    example: "beet",
    tree: { ...VOWEL, place: { dorsal: { high: "+", low: "-", back: "-", tense: "+" } } },
  }),
  seg({
    id: "ɪ",
    ipa: "ɪ",
    mannerClass: "vowel",
    example: "bit",
    tree: { ...VOWEL, place: { dorsal: { high: "+", low: "-", back: "-", tense: "-" } } },
  }),
  seg({
    id: "e",
    ipa: "e",
    mannerClass: "vowel",
    example: "bait",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "-", back: "-", tense: "+" } } },
  }),
  seg({
    id: "ɛ",
    ipa: "ɛ",
    mannerClass: "vowel",
    example: "bet",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "-", back: "-", tense: "-" } } },
  }),
  seg({
    id: "æ",
    ipa: "æ",
    mannerClass: "vowel",
    example: "bat",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "+", back: "-" } } },
  }),
  seg({
    id: "ɑ",
    ipa: "ɑ",
    mannerClass: "vowel",
    example: "father",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "+", back: "+" } } },
  }),
  seg({
    id: "ʌ",
    ipa: "ʌ",
    mannerClass: "vowel",
    example: "but",
    tree: { ...VOWEL, place: { dorsal: { high: "-", low: "-", back: "+", tense: "-" } } },
  }),
  seg({
    id: "ɔ",
    ipa: "ɔ",
    mannerClass: "vowel",
    example: "caught",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "-", low: "-", back: "+", tense: "-" } },
    },
    review: ["dorsal.low"],
  }),
  seg({
    id: "o",
    ipa: "o",
    mannerClass: "vowel",
    example: "boat",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "-", low: "-", back: "+", tense: "+" } },
    },
  }),
  seg({
    id: "ʊ",
    ipa: "ʊ",
    mannerClass: "vowel",
    example: "book",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "+", low: "-", back: "+", tense: "-" } },
    },
  }),
  seg({
    id: "u",
    ipa: "u",
    mannerClass: "vowel",
    example: "boot",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "+", low: "-", back: "+", tense: "+" } },
    },
  }),
  seg({
    id: "p",
    ipa: "p",
    mannerClass: "stop",
    example: "pin",
    tree: { ...OBSTRUENT, voice: "-", place: BILABIAL, ...STOP },
  }),
  seg({
    id: "b",
    ipa: "b",
    mannerClass: "stop",
    example: "bin",
    tree: { ...OBSTRUENT, voice: "+", place: BILABIAL, ...STOP },
  }),
  seg({
    id: "t",
    ipa: "t",
    mannerClass: "stop",
    example: "tin",
    tree: { ...OBSTRUENT, voice: "-", place: ALVEOLAR, ...STOP },
  }),
  seg({
    id: "d",
    ipa: "d",
    mannerClass: "stop",
    example: "din",
    tree: { ...OBSTRUENT, voice: "+", place: ALVEOLAR, ...STOP },
  }),
  seg({
    id: "k",
    ipa: "k",
    mannerClass: "stop",
    example: "kin",
    tree: { ...OBSTRUENT, voice: "-", place: VELAR, ...STOP },
  }),
  seg({
    id: "g",
    ipa: "g",
    mannerClass: "stop",
    example: "go",
    tree: { ...OBSTRUENT, voice: "+", place: VELAR, ...STOP },
  }),
  seg({
    id: "f",
    ipa: "f",
    mannerClass: "fricative",
    example: "fan",
    tree: { ...OBSTRUENT, voice: "-", place: BILABIAL, continuant: "+", strident: "+" },
  }),
  seg({
    id: "v",
    ipa: "v",
    mannerClass: "fricative",
    example: "van",
    tree: { ...OBSTRUENT, voice: "+", place: BILABIAL, continuant: "+", strident: "+" },
  }),
  seg({
    id: "θ",
    ipa: "θ",
    mannerClass: "fricative",
    example: "thin",
    tree: { ...OBSTRUENT, voice: "-", place: DENTAL, continuant: "+", strident: "-" },
  }),
  seg({
    id: "ð",
    ipa: "ð",
    mannerClass: "fricative",
    example: "this",
    tree: { ...OBSTRUENT, voice: "+", place: DENTAL, continuant: "+", strident: "-" },
  }),
  seg({
    id: "s",
    ipa: "s",
    mannerClass: "fricative",
    example: "sip",
    tree: { ...OBSTRUENT, voice: "-", place: ALVEOLAR, continuant: "+", strident: "+" },
  }),
  seg({
    id: "z",
    ipa: "z",
    mannerClass: "fricative",
    example: "zip",
    tree: { ...OBSTRUENT, voice: "+", place: ALVEOLAR, continuant: "+", strident: "+" },
  }),
  seg({
    id: "ʃ",
    ipa: "ʃ",
    mannerClass: "fricative",
    example: "ship",
    tree: { ...OBSTRUENT, voice: "-", place: PALATO_ALVEOLAR, continuant: "+", strident: "+" },
  }),
  seg({
    id: "ʒ",
    ipa: "ʒ",
    mannerClass: "fricative",
    example: "measure",
    tree: { ...OBSTRUENT, voice: "+", place: PALATO_ALVEOLAR, continuant: "+", strident: "+" },
  }),
  seg({
    id: "h",
    ipa: "h",
    mannerClass: "glottal",
    example: "hat",
    tree: {
      consonantal: "-",
      sonorant: "-",
      voice: "-",
      spreadGlottis: "+",
      place: {},
      continuant: "+",
    },
    review: ["root.sonorant", "laryngeal.spreadGlottis"],
  }),
  seg({
    id: "tʃ",
    ipa: "t͡ʃ",
    mannerClass: "affricate",
    example: "chin",
    tree: { ...OBSTRUENT, voice: "-", place: PALATO_ALVEOLAR, continuant: "contour" },
  }),
  seg({
    id: "dʒ",
    ipa: "d͡ʒ",
    mannerClass: "affricate",
    example: "gin",
    tree: { ...OBSTRUENT, voice: "+", place: PALATO_ALVEOLAR, continuant: "contour" },
  }),
  seg({
    id: "m",
    ipa: "m",
    mannerClass: "nasal",
    example: "map",
    tree: { ...SONORANT_C, place: BILABIAL, ...STOP, nasal: "+" },
  }),
  seg({
    id: "n",
    ipa: "n",
    mannerClass: "nasal",
    example: "nap",
    tree: { ...SONORANT_C, place: ALVEOLAR, ...STOP, nasal: "+" },
  }),
  seg({
    id: "ŋ",
    ipa: "ŋ",
    mannerClass: "nasal",
    example: "sing",
    tree: { ...SONORANT_C, place: VELAR, ...STOP, nasal: "+" },
  }),
  seg({
    id: "l",
    ipa: "l",
    mannerClass: "lateral",
    example: "lip",
    tree: { ...SONORANT_C, place: ALVEOLAR, ...STOP, lateral: "+" },
  }),
  seg({
    id: "ɹ",
    ipa: "ɹ",
    mannerClass: "rhotic",
    example: "red",
    tree: {
      ...SONORANT_C,
      place: { coronal: { anterior: "-", distributed: "-" } },
      continuant: "+",
      lateral: "-",
      nasal: "-",
    },
    review: ["root.consonantal", "coronal.anterior"],
  }),
  seg({
    id: "j",
    ipa: "j",
    mannerClass: "glide",
    example: "yes",
    tree: { ...VOWEL, place: { dorsal: { high: "+", low: "-", back: "-" } } },
  }),
  seg({
    id: "w",
    ipa: "w",
    mannerClass: "glide",
    example: "wet",
    tree: {
      ...VOWEL,
      place: { labial: { round: "+" }, dorsal: { high: "+", low: "-", back: "+" } },
    },
  }),
];

export const englishInventory = (): Segment[] => [...ENGLISH];

export const inventory = (
  language: InventoryLanguage,
  options: InventoryOptions = {},
): Segment[] => (language === "es" ? spanishInventory(options) : englishInventory());
