/**
 * Los textos de la geometría de rasgos, en los dos idiomas de la página.
 *
 * Los rasgos y los árboles viven en el núcleo (`packages/core/src/phonology/`);
 * aquí está solo lo que se lee: nombres de los rasgos, definiciones, preguntas
 * del constructor, descripción y notas de cada fonema, y la explicación de cada
 * proceso. `content.test.ts` comprueba que cada fonema y cada rasgo del núcleo
 * tenga su texto, y que cada marca «revisar» tenga una nota que la explique.
 *
 * Las notas no citan obras que no se pudieron abrir (regla 4 del traspaso): el
 * artifact original nombraba el manual del curso y otras fuentes que no son
 * públicas o no se pudieron verificar, así que aquí se da el razonamiento.
 */
import type {
  Articulator,
  FeatureName,
  InventoryLanguage,
  MannerClass,
  ProcessKind,
} from "@lingualab/core";
import type { Locale } from "../../i18n";

export type Localized = Readonly<Record<Locale, string>>;

const L = (es: string, en: string): Localized => ({ es, en });

export type FeatureKey = FeatureName | Articulator;

export interface FeatureText {
  readonly name: Localized;
  readonly definition: Localized;
  /** De qué cuelga en el árbol. */
  readonly zone: Localized;
  /** La pregunta del constructor; los nodos no la tienen (se eligen juntos). */
  readonly question?: Localized;
}

const ROOT = L("Raíz", "Root");
const LARYNGEAL = L("Zona laríngea", "Laryngeal zone");
const PLACE = L("Zona articulatoria", "Place zone");
const MANNER = L("Modo (cuelga de la raíz)", "Manner (hangs from the root)");
const under = (node: string): Localized => L(`Depende de [${node}]`, `Depends on [${node}]`);

export const FEATURE_TEXT: Readonly<Record<FeatureKey, FeatureText>> = {
  consonantal: {
    name: L("consonante", "consonantal"),
    definition: L(
      "Hay una constricción en la cavidad oral mayor que la de una vocal.",
      "There is a constriction in the oral cavity greater than that of a vowel.",
    ),
    zone: ROOT,
    question: L(
      "¿Hay una constricción en la boca mayor que la de una vocal?",
      "Is there a constriction in the mouth greater than that of a vowel?",
    ),
  },
  sonorant: {
    name: L("sonante", "sonorant"),
    definition: L(
      "El tracto queda lo bastante abierto para que la voz salga sin turbulencia ni explosión. Si hay un obstáculo total o parcial, el segmento es obstruyente, [−sonante].",
      "The tract stays open enough for voicing to flow without turbulence or a burst. With a full or partial obstacle the segment is an obstruent, [−sonorant].",
    ),
    zone: ROOT,
    question: L(
      "¿El aire sale sin obstáculo, de modo que la voz es espontánea (sonante)? ¿O hay un obstáculo total o parcial (obstruyente)?",
      "Does the air flow without an obstacle, so that voicing is spontaneous (sonorant)? Or is there a full or partial obstacle (obstruent)?",
    ),
  },
  voice: {
    name: L("sonoro", "voice"),
    definition: L(
      "Las cuerdas vocales vibran durante la articulación.",
      "The vocal folds vibrate during the articulation.",
    ),
    zone: LARYNGEAL,
    question: L("¿Vibran las cuerdas vocales?", "Do the vocal folds vibrate?"),
  },
  spreadGlottis: {
    name: L("glotis extendida", "spread glottis"),
    definition: L(
      "Las cuerdas vocales se separan y la glotis queda abierta: es la /h/ del inglés y la aspiración de [pʰ tʰ kʰ]. El español no lo necesita para distinguir fonemas.",
      "The vocal folds are spread apart and the glottis stays open: English /h/ and the aspiration of [pʰ tʰ kʰ]. Spanish does not need it to tell phonemes apart.",
    ),
    zone: LARYNGEAL,
    question: L(
      "¿Se abre la glotis, con las cuerdas vocales separadas?",
      "Is the glottis open, with the vocal folds spread apart?",
    ),
  },
  labial: {
    name: L("labial", "labial"),
    definition: L("Nodo articulador: participan los labios.", "Articulator node: the lips take part."),
    zone: PLACE,
  },
  round: {
    name: L("redondeado", "round"),
    definition: L(
      "Los labios se redondean y se proyectan. En este modelo, las consonantes labiales llevan [−redondeado].",
      "The lips are rounded and protruded. In this model, labial consonants carry [−round].",
    ),
    zone: under("labial"),
    question: L("¿Se redondean los labios?", "Are the lips rounded?"),
  },
  coronal: {
    name: L("coronal", "coronal"),
    definition: L(
      "Nodo articulador: participa la parte delantera de la lengua (el ápice o la lámina).",
      "Articulator node: the front of the tongue (tip or blade) takes part.",
    ),
    zone: PLACE,
  },
  anterior: {
    name: L("anterior", "anterior"),
    definition: L(
      "La constricción está en los alvéolos o delante de ellos. Solo lo llevan las coronales.",
      "The constriction is at the alveolar ridge or in front of it. Only coronals carry it.",
    ),
    zone: under("coronal"),
    question: L(
      "¿La constricción está en los alvéolos o delante de ellos?",
      "Is the constriction at the alveolar ridge or in front of it?",
    ),
  },
  distributed: {
    name: L("distribuido", "distributed"),
    definition: L(
      "La constricción se extiende a lo largo de la dirección del aire: se articula con la lámina (laminal). [−distribuido] es apical.",
      "The constriction extends along the direction of the airflow: it is made with the blade (laminal). [−distributed] is apical.",
    ),
    zone: under("coronal"),
    question: L(
      "¿La constricción es laminal (con la lámina, extendida) y no solo apical?",
      "Is the constriction laminal (with the blade, extended) rather than just apical?",
    ),
  },
  dorsal: {
    name: L("dorsal", "dorsal"),
    definition: L(
      "Nodo articulador: participa el cuerpo (dorso) de la lengua. Todas las vocales lo llevan.",
      "Articulator node: the body (dorsum) of the tongue takes part. Every vowel carries it.",
    ),
    zone: PLACE,
  },
  high: {
    name: L("alto", "high"),
    definition: L(
      "El cuerpo de la lengua se eleva por encima de su posición de reposo.",
      "The tongue body is raised above its rest position.",
    ),
    zone: under("dorsal"),
    question: L("¿Se eleva el cuerpo de la lengua?", "Is the tongue body raised?"),
  },
  low: {
    name: L("bajo", "low"),
    definition: L(
      "El cuerpo de la lengua desciende por debajo de su posición de reposo. En este modelo solo lo llevan las vocales y las deslizadas.",
      "The tongue body is lowered below its rest position. In this model only vowels and glides carry it.",
    ),
    zone: under("dorsal"),
    question: L("¿Desciende el cuerpo de la lengua?", "Is the tongue body lowered?"),
  },
  back: {
    name: L("retraído", "back"),
    definition: L(
      "El cuerpo de la lengua se desplaza hacia atrás.",
      "The tongue body is retracted.",
    ),
    zone: under("dorsal"),
    question: L(
      "¿Se retrae el cuerpo de la lengua hacia atrás?",
      "Is the tongue body pulled back?",
    ),
  },
  tense: {
    name: L("tenso", "tense"),
    definition: L(
      "La vocal se articula con más tensión: es más periférica y más larga. Las [−tenso] (laxas) son más centrales y breves. Separa los pares del inglés /i ɪ/, /u ʊ/; el español no lo usa.",
      "The vowel is articulated with more tension: more peripheral and longer. [−tense] (lax) vowels are more central and shorter. It separates English pairs /i ɪ/, /u ʊ/; Spanish does not use it.",
    ),
    zone: under("dorsal"),
    question: L(
      "¿Es una vocal tensa (más periférica y larga) y no laxa?",
      "Is it a tense vowel (more peripheral and longer) rather than a lax one?",
    ),
  },
  continuant: {
    name: L("continuo", "continuant"),
    definition: L(
      "El aire fluye por la cavidad oral sin interrumpirse.",
      "Air flows through the oral cavity without interruption.",
    ),
    zone: MANNER,
    question: L(
      "¿El aire fluye por la boca sin interrupción?",
      "Does the air flow through the mouth without interruption?",
    ),
  },
  strident: {
    name: L("estridente", "strident"),
    definition: L(
      "La fricción produce más ruido turbulento. En este modelo solo se especifica en las fricativas.",
      "The friction produces more turbulent noise. In this model it is only specified on fricatives.",
    ),
    zone: MANNER,
    question: L(
      "¿La fricción es especialmente ruidosa (estridente)?",
      "Is the friction especially noisy (strident)?",
    ),
  },
  lateral: {
    name: L("lateral", "lateral"),
    definition: L(
      "El centro de la boca se cierra y el aire sale por los lados de la lengua.",
      "The middle of the mouth is closed and air escapes along the sides of the tongue.",
    ),
    zone: MANNER,
    question: L(
      "¿El aire sale por los lados de la lengua?",
      "Does the air escape along the sides of the tongue?",
    ),
  },
  nasal: {
    name: L("nasal", "nasal"),
    definition: L(
      "El velo del paladar desciende y el aire sale por la nariz.",
      "The velum is lowered and air escapes through the nose.",
    ),
    zone: MANNER,
    question: L("¿Sale el aire por la nariz?", "Does air escape through the nose?"),
  },
};

export interface ClassText {
  readonly singular: Localized;
  readonly plural: Localized;
  /** Qué rasgos de modo lleva la clase, en la convención de este modelo. */
  readonly manner: Localized;
}

export const CLASS_TEXT: Readonly<Record<MannerClass, ClassText>> = {
  vowel: { singular: L("vocal", "vowel"), plural: L("Vocales", "Vowels"), manner: L("[+continuo]", "[+continuant]") },
  glide: {
    singular: L("deslizada (semivocal)", "glide"),
    plural: L("Deslizadas", "Glides"),
    manner: L("[+continuo], como las vocales", "[+continuant], like vowels"),
  },
  stop: { singular: L("oclusiva", "stop"), plural: L("Oclusivas", "Stops"), manner: L("[−continuo]", "[−continuant]") },
  fricative: {
    singular: L("fricativa", "fricative"),
    plural: L("Fricativas", "Fricatives"),
    manner: L("[+continuo] y [±estridente]", "[+continuant] and [±strident]"),
  },
  affricate: {
    singular: L("africada", "affricate"),
    plural: L("Africadas", "Affricates"),
    manner: L("el rasgo de contorno [−continuo, +continuo]", "the contour [−continuant, +continuant]"),
  },
  nasal: {
    singular: L("nasal", "nasal"),
    plural: L("Nasales", "Nasals"),
    manner: L("[−continuo] y [+nasal]", "[−continuant] and [+nasal]"),
  },
  lateral: {
    singular: L("lateral", "lateral"),
    plural: L("Laterales", "Laterals"),
    manner: L("[−continuo] y [+lateral]", "[−continuant] and [+lateral]"),
  },
  rhotic: {
    singular: L("rótica", "rhotic"),
    plural: L("Róticas", "Rhotics"),
    manner: L("[±continuo], [−lateral] y [−nasal]", "[±continuant], [−lateral] and [−nasal]"),
  },
  glottal: {
    singular: L("glotal", "glottal"),
    plural: L("Glotales", "Glottals"),
    manner: L("[+continuo], y ningún nodo de lugar", "[+continuant], and no place node"),
  },
};

export interface NoteText {
  /** `review`: un valor que conviene confirmar en clase. `info`: una aclaración. */
  readonly kind: "review" | "info";
  readonly text: Localized;
}

export interface SegmentText {
  readonly description: Localized;
  readonly notes?: readonly NoteText[];
}

const info = (es: string, en: string): NoteText => ({ kind: "info", text: L(es, en) });
const review = (es: string, en: string): NoteText => ({ kind: "review", text: L(es, en) });

const DENTAL_DISTRIBUTED = review(
  "[−distribuido] es el valor del esquema de oclusivas de este modelo. Si [+distribuido] se define como articulación laminal, una oclusiva dental laminal sería [+distribuido].",
  "[−distributed] is the value of this model's stop scheme. If [+distributed] is defined as laminal articulation, a laminal dental stop would be [+distributed].",
);
const SPIRANT = (stop: string, approximant: string): NoteText =>
  info(
    `Se realiza como oclusiva [${stop}] o como aproximante [${approximant}] según el contexto (tras pausa o nasal, oclusiva; entre vocales, aproximante). El árbol es el del fonema.`,
    `It surfaces as a stop [${stop}] or as an approximant [${approximant}] depending on context (after a pause or a nasal, a stop; between vowels, an approximant). The tree is the phoneme's.`,
  );

const SPANISH_TEXT: Readonly<Record<string, SegmentText>> = {
  i: { description: L("vocal cerrada anterior", "close front vowel") },
  e: { description: L("vocal media anterior", "mid front vowel") },
  a: {
    description: L("vocal abierta central", "open central vowel"),
    notes: [
      review(
        "El español tiene una sola vocal baja, así que [retraído] no la separa de ninguna otra. Algunos análisis le dan [+retraído] y otros la dejan sin especificar porque es central; este modelo sigue a los primeros.",
        "Spanish has a single low vowel, so [back] does not separate it from any other. Some analyses give it [+back] and others leave it unspecified because it is central; this model follows the former.",
      ),
    ],
  },
  o: { description: L("vocal media posterior redondeada", "mid back rounded vowel") },
  u: { description: L("vocal cerrada posterior redondeada", "close back rounded vowel") },
  p: { description: L("oclusiva bilabial sorda", "voiceless bilabial stop") },
  b: { description: L("oclusiva bilabial sonora", "voiced bilabial stop"), notes: [SPIRANT("b", "β̞")] },
  t: { description: L("oclusiva dental sorda", "voiceless dental stop"), notes: [DENTAL_DISTRIBUTED] },
  d: {
    description: L("oclusiva dental sonora", "voiced dental stop"),
    notes: [DENTAL_DISTRIBUTED, SPIRANT("d", "ð̞")],
  },
  k: { description: L("oclusiva velar sorda", "voiceless velar stop") },
  g: { description: L("oclusiva velar sonora", "voiced velar stop"), notes: [SPIRANT("g", "ɣ̞")] },
  f: {
    description: L("fricativa labiodental sorda", "voiceless labiodental fricative"),
    notes: [
      info(
        "[+estridente]: la fricción de la labiodental es más ruidosa que la de una bilabial.",
        "[+strident]: the friction of the labiodental is noisier than that of a bilabial.",
      ),
    ],
  },
  θ: {
    description: L("fricativa interdental sorda", "voiceless interdental fricative"),
    notes: [
      info(
        "Solo existe en el subsistema distinguidor. Es laminal, [+distribuido], y menos ruidosa que /s/, [−estridente].",
        "It exists only in the distinguishing subsystem. It is laminal, [+distributed], and less noisy than /s/, [−strident].",
      ),
    ],
  },
  s: {
    description: L("fricativa alveolar sorda", "voiceless alveolar fricative"),
    notes: [
      info(
        "Depende del subsistema. Distinguidor: [s̺] apical, [−distribuido]. Seseante: [s̪] predorsal, [+distribuido].",
        "It depends on the subsystem. Distinguishing: apical [s̺], [−distributed]. Seseo: predorsal [s̪], [+distributed].",
      ),
    ],
  },
  ʝ: {
    description: L("fricativa palatal sonora", "voiced palatal fricative"),
    notes: [
      review(
        "Este modelo pone las palatales bajo [coronal] con [−anterior, +distribuido], igual que /ɲ/ y /ʎ/. Otros análisis las tratan como dorsales [+alto, −retraído].",
        "This model places palatals under [coronal] with [−anterior, +distributed], like /ɲ/ and /ʎ/. Other analyses treat them as dorsal [+high, −back].",
      ),
      review(
        "[−estridente]: su fricción es más suave que la de /s/. Es el valor menos firme de la tabla; confírmalo en clase.",
        "[−strident]: its friction is softer than that of /s/. It is the least settled value in the table; check it in class.",
      ),
    ],
  },
  x: { description: L("fricativa velar sorda", "voiceless velar fricative") },
  tʃ: {
    description: L("africada prepalatal sorda", "voiceless prepalatal affricate"),
    notes: [
      info(
        "Lleva el rasgo de contorno [−continuo, +continuo]: empieza como oclusiva y termina como fricativa.",
        "It carries the contour [−continuant, +continuant]: it starts as a stop and ends as a fricative.",
      ),
      review(
        "[−distribuido] es el valor del esquema de la clase. Con la definición laminal de [distribuido], la /t͡ʃ/, que se articula con la lámina, sería [+distribuido], como la /t͡ʃ/ del inglés en este modelo.",
        "[−distributed] is the value of the class scheme. With the laminal definition of [distributed], /t͡ʃ/, made with the blade, would be [+distributed], like English /t͡ʃ/ in this model.",
      ),
    ],
  },
  m: { description: L("nasal bilabial", "bilabial nasal") },
  n: {
    description: L("nasal alveolar", "alveolar nasal"),
    notes: [
      info(
        "Toma el lugar de la consonante que la sigue: un beso [um beso], un gato [uŋ gato]. Lo explica la sección Procesos.",
        "It takes the place of the following consonant: un beso [um beso], un gato [uŋ gato]. The Processes section explains it.",
      ),
    ],
  },
  ɲ: { description: L("nasal palatal", "palatal nasal") },
  l: {
    description: L("lateral alveolar", "alveolar lateral"),
    notes: [
      info(
        "[−continuo]: el centro de la boca está cerrado y el aire sale por los lados.",
        "[−continuant]: the middle of the mouth is closed and air escapes along the sides.",
      ),
    ],
  },
  ʎ: {
    description: L("lateral palatal", "palatal lateral"),
    notes: [
      info(
        "Solo en el subsistema distinguidor; en el yeísta se funde con /ʝ/.",
        "Only in the distinguishing subsystem; with yeísmo it merges with /ʝ/.",
      ),
    ],
  },
  ɾ: {
    description: L("vibrante simple (percusiva) alveolar", "alveolar tap"),
    notes: [
      review(
        "El esquema de clase solo da [±continuo] a las róticas, y las fuentes difieren sobre la percusiva. Aquí /ɾ/ es [−continuo] y /r/ [+continuo]: sin esa diferencia, las dos tendrían el mismo árbol.",
        "The class scheme only gives rhotics [±continuant], and sources differ on the tap. Here /ɾ/ is [−continuant] and /r/ [+continuant]: without that difference both would have the same tree.",
      ),
    ],
  },
  r: {
    description: L("vibrante múltiple alveolar", "alveolar trill"),
    notes: [
      review(
        "[+continuo]: la vibración múltiple se puede sostener. Ver la nota de /ɾ/.",
        "[+continuant]: the trill can be sustained. See the note on /ɾ/.",
      ),
    ],
  },
};

const DIPHTHONG = (core: string, phonetic: string): NoteText =>
  info(
    `Se pronuncia como diptongo, [${phonetic}]; el árbol es el de su núcleo /${core}/.`,
    `It is pronounced as a diphthong, [${phonetic}]; the tree is that of its nucleus /${core}/.`,
  );
const LOW_NO_TENSE = info(
  "Las vocales bajas no llevan [tenso]: en este modelo no forman par tenso/laxo.",
  "Low vowels do not carry [tense]: in this model they do not form a tense/lax pair.",
);
const GLIDE = (vowel: string): NoteText =>
  info(
    `Tiene el árbol de /${vowel}/ sin [tenso]. Lo que separa una deslizada de una vocal es su lugar en la sílaba, no un rasgo del árbol.`,
    `It has the tree of /${vowel}/ without [tense]. What separates a glide from a vowel is its place in the syllable, not a feature of the tree.`,
  );
const PALATO = info(
  "[−anterior, +distribuido], como las palatales del español en este modelo; [+estridente] la separa de la /ʝ/ española.",
  "[−anterior, +distributed], like Spanish palatals in this model; [+strident] separates it from Spanish /ʝ/.",
);
const AFFRICATE = info(
  "Muchas descripciones le dan además [+estridente]; aquí, como en el español, [estridente] solo se especifica en las fricativas.",
  "Many descriptions also give it [+strident]; here, as in Spanish, [strident] is only specified on fricatives.",
);
const INTERDENTAL = info(
  "Laminal, [+distribuido], y menos ruidosa que /s/, [−estridente], como la /θ/ del español distinguidor.",
  "Laminal, [+distributed], and less noisy than /s/, [−strident], like /θ/ in distinguishing Spanish.",
);
const ASPIRATION = (stop: string): NoteText =>
  info(
    `Al inicio de sílaba tónica se aspira: [${stop}ʰ]. La aspiración es [+glotis extendida] en la pronunciación; el fonema no la lleva.`,
    `At the start of a stressed syllable it is aspirated: [${stop}ʰ]. Aspiration is [+spread glottis] in pronunciation; the phoneme does not carry it.`,
  );

const ENGLISH_TEXT: Readonly<Record<string, SegmentText>> = {
  i: {
    description: L("vocal cerrada anterior tensa", "close front tense vowel"),
    notes: [
      info(
        "Aquí [tenso] cuelga de [dorsal] para que el árbol quede simple; en otras geometrías depende de un nodo propio de la raíz de la lengua.",
        "Here [tense] hangs from [dorsal] to keep the tree simple; in other geometries it depends on a node of its own for the tongue root.",
      ),
    ],
  },
  ɪ: {
    description: L("vocal cerrada anterior laxa", "near-close front lax vowel"),
    notes: [
      info(
        "Solo [tenso] la separa de /i/ (bit frente a beet). El español no tiene este contraste: por eso a un hispanohablante le cuesta oírlo.",
        "Only [tense] separates it from /i/ (bit versus beet). Spanish lacks this contrast, which is why Spanish speakers find it hard to hear.",
      ),
    ],
  },
  e: { description: L("vocal media anterior tensa", "mid front tense vowel"), notes: [DIPHTHONG("e", "eɪ")] },
  ɛ: { description: L("vocal media anterior laxa", "mid front lax vowel") },
  æ: { description: L("vocal abierta anterior", "open front vowel"), notes: [LOW_NO_TENSE] },
  ɑ: {
    description: L("vocal abierta posterior", "open back vowel"),
    notes: [
      LOW_NO_TENSE,
      info(
        "Tiene el mismo árbol que la /a/ del español: [−alto, +bajo, +retraído].",
        "It has the same tree as Spanish /a/: [−high, +low, +back].",
      ),
    ],
  },
  ʌ: {
    description: L("vocal media posterior no redondeada laxa", "mid back unrounded lax vowel"),
    notes: [
      info(
        "En muchos acentos es central; con estos rasgos binarios se agrupa con las posteriores no redondeadas.",
        "In many accents it is central; with these binary features it groups with the back unrounded vowels.",
      ),
    ],
  },
  ɔ: {
    description: L("vocal media posterior redondeada laxa", "mid back rounded lax vowel"),
    notes: [
      review(
        "Muchos hablantes estadounidenses no la distinguen de /ɑ/ (caught suena como cot). Aquí es la laxa de /o/, [−bajo]; otros análisis la hacen [+bajo].",
        "Many American speakers do not distinguish it from /ɑ/ (caught sounds like cot). Here it is the lax partner of /o/, [−low]; other analyses make it [+low].",
      ),
    ],
  },
  o: { description: L("vocal media posterior redondeada tensa", "mid back rounded tense vowel"), notes: [DIPHTHONG("o", "oʊ")] },
  ʊ: { description: L("vocal cerrada posterior redondeada laxa", "near-close back rounded lax vowel") },
  u: { description: L("vocal cerrada posterior redondeada tensa", "close back rounded tense vowel") },
  p: { description: L("oclusiva bilabial sorda", "voiceless bilabial stop"), notes: [ASPIRATION("p")] },
  b: { description: L("oclusiva bilabial sonora", "voiced bilabial stop") },
  t: {
    description: L("oclusiva alveolar sorda", "voiceless alveolar stop"),
    notes: [
      ASPIRATION("t"),
      info(
        "Alveolar y apical: [+anterior, −distribuido]. La /t/ del español es dental pero lleva el mismo árbol en este modelo: estos rasgos no separan dental de alveolar.",
        "Alveolar and apical: [+anterior, −distributed]. Spanish /t/ is dental but carries the same tree in this model: these features do not separate dental from alveolar.",
      ),
    ],
  },
  d: { description: L("oclusiva alveolar sonora", "voiced alveolar stop") },
  k: { description: L("oclusiva velar sorda", "voiceless velar stop"), notes: [ASPIRATION("k")] },
  g: { description: L("oclusiva velar sonora", "voiced velar stop") },
  f: { description: L("fricativa labiodental sorda", "voiceless labiodental fricative") },
  v: {
    description: L("fricativa labiodental sonora", "voiced labiodental fricative"),
    notes: [
      info(
        "El español escrito tiene «v», pero no el fonema /v/: «van» y «ban» suenan igual, con /b/.",
        "Written Spanish has «v», but not the phoneme /v/: «van» and «ban» sound the same, with /b/.",
      ),
    ],
  },
  θ: { description: L("fricativa dental sorda", "voiceless dental fricative"), notes: [INTERDENTAL] },
  ð: { description: L("fricativa dental sonora", "voiced dental fricative"), notes: [INTERDENTAL] },
  s: { description: L("fricativa alveolar sorda", "voiceless alveolar fricative") },
  z: { description: L("fricativa alveolar sonora", "voiced alveolar fricative") },
  ʃ: { description: L("fricativa postalveolar sorda", "voiceless postalveolar fricative"), notes: [PALATO] },
  ʒ: { description: L("fricativa postalveolar sonora", "voiced postalveolar fricative"), notes: [PALATO] },
  h: {
    description: L("fricativa glotal sorda", "voiceless glottal fricative"),
    notes: [
      review(
        "No tiene nodo de lugar: la glotis es su única articulación. Las fuentes difieren sobre su valor de [sonante]; aquí es [−sonante], porque es sorda y se comporta como obstruyente.",
        "It has no place node: the glottis is its only articulation. Sources differ on its [sonorant] value; here it is [−sonorant], because it is voiceless and patterns as an obstruent.",
      ),
      review(
        "[+glotis extendida] es la apertura de la glotis, el mismo rasgo de la aspiración de [pʰ tʰ kʰ].",
        "[+spread glottis] is the opening of the glottis, the same feature as the aspiration of [pʰ tʰ kʰ].",
      ),
    ],
  },
  tʃ: { description: L("africada postalveolar sorda", "voiceless postalveolar affricate"), notes: [AFFRICATE] },
  dʒ: { description: L("africada postalveolar sonora", "voiced postalveolar affricate"), notes: [AFFRICATE] },
  m: { description: L("nasal bilabial", "bilabial nasal") },
  n: { description: L("nasal alveolar", "alveolar nasal") },
  ŋ: {
    description: L("nasal velar", "velar nasal"),
    notes: [
      info(
        "Es fonema del inglés (sing frente a sin). En español [ŋ] solo aparece por asimilación ante velar: un gato [uŋ gato].",
        "It is an English phoneme (sing versus sin). In Spanish [ŋ] only appears by assimilation before a velar: un gato [uŋ gato].",
      ),
    ],
  },
  l: {
    description: L("lateral alveolar", "alveolar lateral"),
    notes: [
      info(
        "Al final de sílaba se velariza, [ɫ] (feel); el árbol es el del fonema.",
        "At the end of a syllable it is velarised, [ɫ] (feel); the tree is the phoneme's.",
      ),
    ],
  },
  ɹ: {
    description: L("aproximante alveolar (rótica)", "alveolar approximant (rhotic)"),
    notes: [
      review(
        "Es una aproximante, y hay análisis que la hacen [−consonante]. Aquí sigue la convención de las róticas: [+consonante].",
        "It is an approximant, and some analyses make it [−consonantal]. Here it follows the rhotic convention: [+consonantal].",
      ),
      review(
        "Postalveolar o retrofleja, [−anterior]. En la variante «abultada» (bunched) participa además el dorso de la lengua.",
        "Postalveolar or retroflex, [−anterior]. In the bunched variant the tongue body also takes part.",
      ),
    ],
  },
  j: { description: L("aproximante palatal (deslizada)", "palatal approximant (glide)"), notes: [GLIDE("i")] },
  w: { description: L("aproximante labiovelar (deslizada)", "labial-velar approximant (glide)"), notes: [GLIDE("u")] },
};

export const SEGMENT_TEXT: Readonly<Record<InventoryLanguage, Readonly<Record<string, SegmentText>>>> = {
  es: SPANISH_TEXT,
  en: ENGLISH_TEXT,
};

/** Lo que se explica al pulsar cada parte del esquema general. */
export const GENERAL_PARTS: Readonly<Record<"root" | "laryngeal" | Articulator, { title: Localized; body: Localized }>> = {
  root: {
    title: L("La raíz", "The root"),
    body: L(
      "Abre el árbol. Lleva los rasgos de clase mayor: [±consonante] separa vocales y consonantes; [±sonante] separa las sonantes (vocales, nasales, laterales, róticas) de las obstruyentes (oclusivas, fricativas, africadas). Todo lo demás cuelga de aquí.",
      "It opens the tree. It carries the major-class features: [±consonantal] separates vowels from consonants; [±sonorant] separates sonorants (vowels, nasals, laterals, rhotics) from obstruents (stops, fricatives, affricates). Everything else hangs from it.",
    ),
  },
  laryngeal: {
    title: L("Zona laríngea (ZL)", "Laryngeal zone (LZ)"),
    body: L(
      "Lo que pasa en la glotis. En el español solo importa [±sonoro]: si vibran o no las cuerdas vocales. El inglés añade [glotis extendida] para /h/.",
      "What happens at the glottis. Spanish only needs [±voice]: whether the vocal folds vibrate. English adds [spread glottis] for /h/.",
    ),
  },
  labial: {
    title: L("Nodo [labial]", "[labial] node"),
    body: L(
      "Articulador: los labios. Su único dependiente es [±redondeado]. Lo llevan /p b f m/ y las vocales redondeadas.",
      "Articulator: the lips. Its only dependent is [±round]. /p b f m/ and the rounded vowels carry it.",
    ),
  },
  coronal: {
    title: L("Nodo [coronal]", "[coronal] node"),
    body: L(
      "Articulador: la parte delantera de la lengua. Sus dependientes son [±anterior] (¿en los alvéolos o delante?) y [±distribuido] (¿laminal o apical?).",
      "Articulator: the front of the tongue. Its dependents are [±anterior] (at the alveolar ridge or in front?) and [±distributed] (laminal or apical?).",
    ),
  },
  dorsal: {
    title: L("Nodo [dorsal]", "[dorsal] node"),
    body: L(
      "Articulador: el cuerpo de la lengua. Dependientes: [±alto], [±bajo], [±retraído] y, en inglés, [±tenso]. Lo llevan las velares y todas las vocales.",
      "Articulator: the tongue body. Dependents: [±high], [±low], [±back] and, in English, [±tense]. Velars and every vowel carry it.",
    ),
  },
};

export const TREE_PARTS: readonly { readonly title: Localized; readonly body: Localized }[] = [
  {
    title: L("1. Raíz", "1. Root"),
    body: L(
      "[±consonante] y [±sonante], entre corchetes arriba. Define la clase mayor del segmento.",
      "[±consonantal] and [±sonorant], bracketed at the top. It defines the major class of the segment.",
    ),
  },
  {
    title: L("2. Zona laríngea", "2. Laryngeal zone"),
    body: L(
      "[±sonoro], a la izquierda, con el subíndice ZL. En inglés, /h/ añade [+glotis extendida].",
      "[±voice], on the left, with the subscript LZ. In English, /h/ adds [+spread glottis].",
    ),
  },
  {
    title: L("3. Zona articulatoria", "3. Place zone"),
    body: L(
      "Solo los nodos de los articuladores que intervienen: [labial], [coronal] o [dorsal], con el subíndice ZA, y sus rasgos dependientes debajo.",
      "Only the nodes of the articulators involved: [labial], [coronal] or [dorsal], with the subscript PZ, and their dependent features below.",
    ),
  },
  {
    title: L("4. Rasgos de modo", "4. Manner features"),
    body: L(
      "[continuo], [estridente], [lateral] y [nasal] cuelgan de la raíz por las líneas en codo de la izquierda. Cada clase lleva solo los suyos.",
      "[continuant], [strident], [lateral] and [nasal] hang from the root along the elbowed lines on the left. Each class carries only its own.",
    ),
  },
];

export const COMMON_ERRORS: readonly Localized[] = [
  L(
    "Dibujar los tres nodos articuladores en todos los fonemas. Solo se dibujan los que intervienen: /k/ solo lleva [dorsal]; /o/ lleva [labial] y [dorsal].",
    "Drawing all three articulator nodes for every phoneme. Only the ones involved are drawn: /k/ only has [dorsal]; /o/ has [labial] and [dorsal].",
  ),
  L(
    "Colgar los rasgos de modo de la zona articulatoria. [continuo], [estridente], [lateral] y [nasal] cuelgan de la raíz.",
    "Hanging manner features from the place zone. [continuant], [strident], [lateral] and [nasal] hang from the root.",
  ),
  L(
    "Olvidar [−redondeado] en las consonantes labiales: /p b f m/ llevan [labial] con [−redondeado].",
    "Forgetting [−round] on labial consonants: /p b f m/ carry [labial] with [−round].",
  ),
  L(
    "Poner [±bajo] en las consonantes dorsales: /k g x/ llevan solo [+alto] y [+retraído].",
    "Putting [±low] on dorsal consonants: /k g x/ carry only [+high] and [+back].",
  ),
  L(
    "Olvidar que las vocales llevan [+continuo] y [+sonoro]: también tienen rasgos de modo y de zona laríngea.",
    "Forgetting that vowels carry [+continuant] and [+voice]: they also have manner and laryngeal features.",
  ),
  L(
    "Dar a la africada un solo valor de [continuo]: lleva el contorno [−continuo, +continuo].",
    "Giving the affricate a single [continuant] value: it carries the contour [−continuant, +continuant].",
  ),
  L(
    "Confundir [anterior] con «delante en la boca»: solo se aplica a las coronales. /p/ no lleva [anterior].",
    "Reading [anterior] as “front of the mouth”: it only applies to coronals. /p/ has no [anterior].",
  ),
  L(
    "Poner [tenso] en las vocales del español: sus cinco vocales se distinguen sin él.",
    "Putting [tense] on Spanish vowels: its five vowels are distinguished without it.",
  ),
  L(
    "Dibujar un nodo de lugar para la /h/ del inglés: es glotal, y la glotis está en la zona laríngea.",
    "Drawing a place node for English /h/: it is glottal, and the glottis is in the laryngeal zone.",
  ),
];

export const PROCESS_KIND_TEXT: Readonly<Record<ProcessKind, { name: Localized; rule: Localized }>> = {
  "spread-place": {
    name: L("Propagación del nodo de lugar", "Place node spreading"),
    rule: L(
      "El segmento se asocia a la zona articulatoria del vecino y se desasocia de la suya. Cambian todos los rasgos de lugar a la vez, porque se mueve un solo nodo.",
      "The segment links to its neighbour's place zone and delinks from its own. Every place feature changes at once, because a single node moves.",
    ),
  },
  "spread-laryngeal": {
    name: L("Propagación del nodo laríngeo", "Laryngeal node spreading"),
    rule: L(
      "El segmento se asocia a la zona laríngea del vecino y se desasocia de la suya: toma su sonoridad. El lugar y el modo no se tocan.",
      "The segment links to its neighbour's laryngeal zone and delinks from its own: it takes on its voicing. Place and manner stay untouched.",
    ),
  },
};

export const PROCESS_TEXT: Readonly<Record<string, Localized>> = {
  "es-un-beso": L(
    "La /n/ toma el nodo [labial] de la /b/ y suelta su [coronal]. Cambian [anterior], [distribuido] y aparece [redondeado], pero es un solo cambio.",
    "The /n/ takes the [labial] node of /b/ and releases its [coronal]. [anterior] and [distributed] go and [round] appears, yet it is a single change.",
  ),
  "es-un-gato": L(
    "Ante /g/ la nasal se asocia a su [dorsal]. El resultado, [ŋ], no es un fonema del español, pero sí del inglés (sing).",
    "Before /g/ the nasal links to its [dorsal]. The result, [ŋ], is not a Spanish phoneme, but it is an English one (sing).",
  ),
  "es-mismo": L(
    "La /s/ toma la sonoridad de la /m/ siguiente y se realiza [z]. El lugar y el modo de la /s/ no cambian.",
    "The /s/ takes the voicing of the following /m/ and surfaces as [z]. The place and manner of /s/ do not change.",
  ),
  "en-impossible": L(
    "El prefijo in- toma el lugar de la oclusiva siguiente; la ortografía lo registra: impossible, pero intolerable.",
    "The prefix in- takes the place of the following stop; spelling records it: impossible, but intolerable.",
  ),
  "en-ten-cats": L(
    "En el habla rápida, la /n/ final toma el [dorsal] de la /k/ siguiente: la misma regla que un gato en español.",
    "In fast speech, final /n/ takes the [dorsal] of the following /k/: the same rule as Spanish un gato.",
  ),
  "en-cats": L(
    "El plural /z/ toma la sonoridad de la consonante anterior: cats con [s], pero dogs con [z]. Aquí el desencadenante va antes.",
    "The plural /z/ takes the voicing of the preceding consonant: cats with [s], but dogs with [z]. Here the trigger comes first.",
  ),
  "en-kissed": L(
    "El pasado /d/ se ensordece tras /s/: kissed con [t], pero hugged con [d].",
    "The past /d/ devoices after /s/: kissed with [t], but hugged with [d].",
  ),
};
