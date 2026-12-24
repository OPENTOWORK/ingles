import {
  PLUS_ANNUAL_BF_END_DATE,
  PLUS_ANNUAL_REGULAR_PRICE,
  formatEuroAmount,
  plusBlackFridayAccessCopy,
} from '@/data/financialPlanConfig';
import { projectCalendarEvents } from '@/lib/projectRoadmap';

/** Fechas de campaña para el calendario de marketing. España, con picos comerciales internacionales. */

export const MARKETING_CATEGORIES = {
  comercial: { id: 'comercial', label: 'Comercial' },
  academia: { id: 'academia', label: 'Academia' },
  proyecto: { id: 'proyecto', label: 'Proyecto' },
};

const MONTHS = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

const WEEKDAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

const FIXED_EVENTS = [
  {
    month: 1,
    day: 1,
    name: 'Año Nuevo',
    category: 'academia',
    note: 'Campaña de propósitos: empezar el año con un plan de inglés.',
  },
  {
    month: 1,
    day: 6,
    name: 'Reyes',
    category: 'comercial',
    note: 'Regalo de Reyes. La promo encaja del 26 de diciembre al 5 de enero.',
  },
  {
    month: 1,
    day: 7,
    name: 'Rebajas de enero',
    category: 'comercial',
    note: 'Inicio habitual de las rebajas de invierno en España.',
  },
  {
    month: 2,
    day: 14,
    name: 'San Valentín',
    category: 'comercial',
    note: 'Regalo en pareja. Conviene lanzar la campaña unos 10 días antes.',
  },
  {
    month: 3,
    day: 19,
    name: 'Día del Padre',
    category: 'comercial',
    note: 'En España es el 19 de marzo. Preparar la oferta la semana anterior.',
  },
  {
    month: 4,
    day: 23,
    name: 'Sant Jordi',
    category: 'academia',
    note: 'Día del Libro. Sirve para contenido y regalos ligados a la lectura.',
  },
  {
    month: 7,
    day: 1,
    name: 'Rebajas de verano',
    category: 'comercial',
    note: 'Inicio habitual de las rebajas de verano.',
  },
  {
    month: 10,
    day: 31,
    name: 'Halloween',
    category: 'comercial',
    note: 'Campaña corta, en la última semana de octubre.',
  },
  {
    month: 12,
    day: 1,
    name: 'Inicio de Navidad',
    category: 'comercial',
    note: 'Arranque de la campaña de regalos de Navidad.',
  },
  {
    month: 12,
    day: 6,
    name: 'Puente de diciembre',
    category: 'comercial',
    note: 'Constitución e Inmaculada. Buen momento para un intensivo corto.',
  },
  {
    month: 12,
    day: 25,
    name: 'Navidad',
    category: 'comercial',
    note: 'Pico de regalos. Conviene cerrar la promo antes del día 24.',
  },
];

/**
 * @param {number} year
 * @returns {{ year: number, month: number, day: number }}
 */
export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { year, month, day };
}

/**
 * @param {number} year
 * @param {number} month 1–12
 * @param {number} weekday 0 domingo … 6 sábado
 * @param {number} n
 */
export function nthWeekdayOfMonth(year, month, weekday, n) {
  const first = new Date(year, month - 1, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  const day = 1 + offset + (n - 1) * 7;
  return { year, month, day };
}

/** Viernes siguiente al cuarto jueves de noviembre. */
export function blackFriday(year) {
  const thanksgiving = nthWeekdayOfMonth(year, 11, 4, 4);
  return addDays(thanksgiving, 1);
}

export function cyberMonday(year) {
  return addDays(blackFriday(year), 3);
}

function addDays(date, days) {
  const next = new Date(date.year, date.month - 1, date.day + days);
  return { year: next.getFullYear(), month: next.getMonth() + 1, day: next.getDate() };
}

/** La oferta de Plus anual tiene fin. El programa de referidos no entra: no caduca. */
function blackFridayOfferEnd(year) {
  const [endYear, month, day] = PLUS_ANNUAL_BF_END_DATE.split('-').map(Number);
  if (year !== endYear) return null;
  return {
    year,
    month,
    day,
    name: 'Fin Black Friday · Plan Plus anual',
    category: 'comercial',
    promoId: 'promo-black-friday-plus-year',
    note: `Último día de la oferta: ${plusBlackFridayAccessCopy()}, en lugar de ${formatEuroAmount(PLUS_ANNUAL_REGULAR_PRICE)}.`,
  };
}

/** Un color por promo, en este orden. La siguiente promo temporal usa el siguiente tono. */
export const PROMO_COLORS = ['green', 'amber', 'blue', 'rose', 'teal', 'violet'];

/**
 * Promos con inicio y fin. El calendario pinta todos los días del tramo, no solo el cierre.
 * El programa de referidos no está: no tiene fecha de fin.
 * El color sale de la posición: no se repite mientras queden tonos libres.
 */
const PROMO_RANGES = [
  {
    id: 'promo-black-friday-plus-year',
    name: 'Black Friday · Plan Plus anual',
    start: '2026-11-18',
    end: PLUS_ANNUAL_BF_END_DATE,
    note: `Del 18 al 30 de noviembre: ${plusBlackFridayAccessCopy()}, en lugar de ${formatEuroAmount(PLUS_ANNUAL_REGULAR_PRICE)}.`,
  },
  {
    id: 'promo-plus-free-month',
    name: 'Te regalamos un mes gratis con tu Plan Plus',
    start: '2026-12-01',
    end: '2026-12-31',
    published: false,
    note: 'Sin publicar. En diciembre, un mes gratis con el Plan Plus.',
  },
];

function splitYmd(value) {
  const [year, month, day] = value.split('-').map(Number);
  return { year, month, day };
}

/**
 * @param {number} year
 * @returns {Array<{ id: string, name: string, category: 'promo', startKey: string, endKey: string, start: { year: number, month: number, day: number }, end: { year: number, month: number, day: number }, note: string }>}
 */
export function getMarketingPromos(year) {
  return PROMO_RANGES.filter((promo) => {
    const start = splitYmd(promo.start);
    const end = splitYmd(promo.end);
    return year >= start.year && year <= end.year;
  }).map((promo) => {
    const index = PROMO_RANGES.findIndex((item) => item.id === promo.id);
    return {
      id: promo.id,
      name: promo.name,
      category: 'promo',
      published: promo.published !== false,
      color: PROMO_COLORS[index % PROMO_COLORS.length],
      startKey: promo.start,
      endKey: promo.end,
      start: splitYmd(promo.start),
      end: splitYmd(promo.end),
      note: promo.note,
    };
  });
}

/** Si dos promos coinciden un día, manda la que empieza más tarde. */
export function promoOnDay(promos, key) {
  return promos
    .filter((promo) => promoIncludesKey(promo, key))
    .sort((a, b) => b.startKey.localeCompare(a.startKey))[0] || null;
}

export function promoIncludesKey(promo, key) {
  return key >= promo.startKey && key <= promo.endKey;
}

function dateKey(date) {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

/**
 * @param {number} year
 */
export function getMarketingEvents(year) {
  const goodFriday = addDays(easterSunday(year), -2);
  const mothersDay = nthWeekdayOfMonth(year, 5, 0, 1);
  const backToSchool = nthWeekdayOfMonth(year, 9, 1, 2);
  const friday = blackFriday(year);
  const monday = cyberMonday(year);
  const schoolEnd = addDays({ year, month: 6, day: 21 }, -((new Date(year, 5, 21).getDay() + 2) % 7));

  const variable = [
    {
      ...goodFriday,
      name: 'Semana Santa',
      category: 'academia',
      note: 'Viernes Santo. La semana suele frenar el estudio; encaja un intensivo corto antes o después.',
    },
    {
      ...mothersDay,
      name: 'Día de la Madre',
      category: 'comercial',
      note: 'Primer domingo de mayo en España. Lanzar la oferta la semana anterior.',
    },
    {
      ...schoolEnd,
      name: 'Fin de curso',
      category: 'academia',
      note: 'Fecha orientativa, alrededor del 21 de junio. Cambia según la comunidad.',
    },
    {
      ...backToSchool,
      name: 'Vuelta al cole',
      category: 'academia',
      note: 'Segunda semana de septiembre. La fecha exacta cambia según la comunidad.',
    },
    {
      ...friday,
      name: 'Black Friday',
      category: 'comercial',
      promoId: 'promo-black-friday-plus-year',
      note: 'Mayor pico de descuento del año. Preparar la oferta en la primera quincena de noviembre.',
    },
    {
      ...monday,
      name: 'Cyber Monday',
      category: 'comercial',
      promoId: 'promo-black-friday-plus-year',
      note: 'Lunes posterior al Black Friday. Sirve para alargar la misma promo un día más.',
    },
  ];

  const offerEnd = blackFridayOfferEnd(year);
  return [
    ...FIXED_EVENTS.map((event) => ({ ...event, year })),
    ...variable,
    ...(offerEnd ? [offerEnd] : []),
    ...projectCalendarEvents(year),
  ]
    .map((event) => ({
      ...event,
      id: `${event.category}-${dateKey(event)}-${event.name}`,
      key: dateKey(event),
      weekday: WEEKDAYS[new Date(event.year, event.month - 1, event.day).getDay()],
      monthLabel: MONTHS[event.month - 1],
    }))
    .sort((a, b) => a.key.localeCompare(b.key) || a.name.localeCompare(b.name));
}

export function formatEventDay(event) {
  return `${event.day} de ${event.monthLabel}`;
}

/**
 * @param {{ year: number, month: number, day: number }} date
 * @param {Date} [today]
 */
export function daysUntil(date, today = new Date()) {
  const target = new Date(date.year, date.month - 1, date.day);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86400000);
}

function promoCountdownLabel(days) {
  if (days === 0) return 'Hoy';
  if (days === 1) return 'Mañana';
  if (days > 1) return `Dentro de ${days} días`;
  if (days === -1) return 'Ayer';
  return `Hace ${Math.abs(days)} días`;
}

/** Un solo estado visible: sin publicar gana a en curso. */
export function promoStatus(promo, today = new Date()) {
  if (promo?.published === false) return 'Sin publicar';
  const untilStart = daysUntil(promo.start, today);
  const untilEnd = daysUntil(promo.end, today);
  if (untilStart > 0) return promoCountdownLabel(untilStart);
  if (untilEnd < 0) return 'Cerrada';
  return 'En curso';
}

export function monthNames() {
  return MONTHS;
}
