/** Rutas públicas de ejercicios B2 First. Sin parámetros de campaña. */

export const B2_FIRST_HUB_PATH = '/ejercicios-b2-first/';
export const B2_RUOE_PAPER_PATH = '/ejercicios-b2-first/reading-and-use-of-english/';

/**
 * Nombres de parte tal como ya aparecen en el producto.
 * Las frases de práctica describen lo que hace Dralo, no el reglamento oficial.
 * TODO editorial: confirmar con el equipo que ninguna frase afirma tiempos,
 * número de preguntas o puntuación oficial del B2 First.
 */
export const B2_RUOE_PARTS = [
  {
    part: 1,
    slug: 'part-1-multiple-choice-cloze',
    name: 'Multiple-choice cloze',
    title: 'B2 First Part 1: Multiple-choice cloze, ejercicios online',
    summary:
      'Eliges la palabra que encaja en cada hueco del texto. En Dralo marcas una opción y revisas la explicación.',
  },
  {
    part: 2,
    slug: 'part-2-open-cloze',
    name: 'Open cloze',
    title: 'B2 First Part 2: Open cloze, ejercicios online',
    summary:
      'Escribes la palabra que falta en cada hueco. En Dralo compruebas la respuesta y ves por qué encaja.',
  },
  {
    part: 3,
    slug: 'part-3-word-formation',
    name: 'Word formation',
    title: 'B2 First Part 3: Word formation, ejercicios online',
    summary:
      'Transformas la palabra dada para completar el hueco. En Dralo revisas la forma y la explicación.',
  },
  {
    part: 4,
    slug: 'part-4-key-word-transformations',
    name: 'Key word transformations',
    title: 'B2 First Part 4: Key word transformations, ejercicios online',
    summary:
      'Reescribes la frase con la palabra dada. En Dralo comparas tu versión con la corrección.',
  },
  {
    part: 5,
    slug: 'part-5-multiple-choice',
    name: 'Multiple choice',
    title: 'B2 First Part 5: Multiple choice, ejercicios online',
    summary:
      'Lees un texto y eliges la opción que responde a cada pregunta. En Dralo ves qué fragmento justifica la respuesta.',
  },
  {
    part: 6,
    slug: 'part-6-gapped-text',
    name: 'Gapped text',
    title: 'B2 First Part 6: Gapped text, ejercicios online',
    summary:
      'Colocas los fragmentos que faltan en el texto. En Dralo compruebas el orden y la explicación.',
  },
  {
    part: 7,
    slug: 'part-7-multiple-matching',
    name: 'Multiple matching',
    title: 'B2 First Part 7: Multiple matching, ejercicios online',
    summary:
      'Relacionas cada pregunta con la sección del texto que corresponde. En Dralo revisas el emparejamiento.',
  },
];

export const B2_FIRST_SKILL_SLOTS = [
  {
    slug: 'reading-and-use-of-english',
    name: 'Reading and Use of English',
    ready: true,
    href: B2_RUOE_PAPER_PATH,
  },
  { slug: 'writing', name: 'Writing', ready: false, href: null },
  { slug: 'listening', name: 'Listening', ready: false, href: null },
  { slug: 'speaking', name: 'Speaking', ready: false, href: null },
];

const PAPER_TITLE = 'Ejercicios Reading and Use of English B2 First online';
const PAPER_DESCRIPTION =
  'Practica el Reading and Use of English del B2 First en formato examen y revisa tus errores con explicaciones claras.';

export function b2RuoePartBySlug(slug) {
  return B2_RUOE_PARTS.find((part) => part.slug === slug) || null;
}

export function b2RuoePartByNumber(partNumber) {
  const n = Number(partNumber);
  return B2_RUOE_PARTS.find((part) => part.part === n) || null;
}

export function b2RuoePartPath(partNumber) {
  const part = b2RuoePartByNumber(partNumber);
  return part ? `${B2_RUOE_PAPER_PATH}${part.slug}/` : B2_RUOE_PAPER_PATH;
}

export function b2FirstExerciseMeta(kind, part = null) {
  if (kind === 'hub') {
    return {
      title: 'Ejercicios B2 First online',
      description:
        'Practica el B2 First en Dralo. Empieza por Reading and Use of English y revisa cada error con una explicación.',
      path: B2_FIRST_HUB_PATH,
    };
  }
  if (kind === 'part' && part) {
    return {
      title: part.title,
      description: `${part.summary} ${PAPER_DESCRIPTION}`,
      path: b2RuoePartPath(part.part),
    };
  }
  return {
    title: PAPER_TITLE,
    description: PAPER_DESCRIPTION,
    path: B2_RUOE_PAPER_PATH,
  };
}

const LEGACY_RUOE_PATHS = new Set([
  '/exam-practice/b2/exam-reading-and-use-of-english',
  '/niveles/b2/exam-reading-and-use-of-english',
  '/b2/exam-reading-and-use-of-english',
  '/level/b2/exam-reading-and-use-of-english',
  '/nivel/b2/exam-reading-and-use-of-english',
]);

const PRESERVED_QUERY_KEYS = new Set([
  'gclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'ttclid',
  'msclkid',
  'examMode',
  'repeatPart',
  'itPreviewPlan',
  'itPreviewRole',
  'itPreviewApp',
  'itPreviewPlatform',
  '_itPreview',
]);

function normalizePathname(pathname = '') {
  const raw = String(pathname || '').split('?')[0].split('#')[0];
  if (!raw || raw === '/') return '/';
  return raw.replace(/\/+$/, '') || '/';
}

/**
 * Destino 301 de la práctica antigua de Reading and Use of English.
 * Conserva la atribución de anuncios y el set (?examen=) si no es el de por defecto.
 * @param {string} pathname
 * @param {URLSearchParams | { entries: () => Iterable<[string, string]> }} searchParams
 * @returns {string | null}
 */
export function legacyRuoeRedirectTarget(pathname, searchParams) {
  const path = normalizePathname(pathname);
  if (!LEGACY_RUOE_PATHS.has(path)) return null;

  const params = searchParams instanceof URLSearchParams
    ? searchParams
    : new URLSearchParams();
  const part = b2RuoePartByNumber(params.get('part'));
  const destination = part ? b2RuoePartPath(part.part) : B2_RUOE_PAPER_PATH;
  const next = new URLSearchParams();

  for (const [key, value] of params.entries()) {
    if (!value || key === 'src' || key === 'part') continue;
    if (key === 'examen') {
      const slot = Number.parseInt(value, 10);
      if (Number.isFinite(slot) && slot >= 2 && slot <= 20) next.set('examen', String(slot));
      continue;
    }
    if (key.startsWith('utm_') || PRESERVED_QUERY_KEYS.has(key)) next.set(key, value);
  }

  const query = next.toString();
  return query ? `${destination}?${query}` : destination;
}
