import { APP_ROUTES } from '@/config/appRoutes';

const EXAM_PRACTICE_HUB = `${APP_ROUTES.examPracticeDefaultLevel}/`;
const TRAINING_HOME = '/training/';
const NAV_COLLAPSED_MQ = '(max-width: 900px)';

/**
 * `target`: selectores en orden de preferencia; se destaca el primero visible.
 * `route`: página donde vive el destacado. `include`: hijos que también entran
 * en el foco. `reveal`: abre el desplegable del destacado durante el paso.
 * `mobile`: cambios cuando el menú está plegado. `media`: el paso solo existe
 * en las pantallas donde se ve su destacado.
 */
export const TUTORIAL_STEPS = [
  {
    id: 'bienvenida',
    eyebrow: 'Tutorial',
    title: 'Te damos la bienvenida a Dralo',
    body: 'En un minuto te enseñamos a sacarle partido a la práctica: exámenes B2 por partes, writing con corrección, listening, el quiz y el training de gramática.',
    mascot: 'clap',
    nextLabel: 'Empezar',
    skipLabel: 'Ahora no',
  },
  {
    id: 'menu-practice',
    eyebrow: 'Menú',
    title: 'Exam Practice y Training',
    body: 'Exam Practice abre los exámenes tipo B2 First. Training es la entrada de gramática y vocabulario.',
    target: '.app-nav--desktop [data-tour="nav-levels"]',
    padding: 8,
    mobile: {
      target: ['.app-nav__toggle', '.app-side-menu__tab'],
      include: null,
      reveal: false,
      body: 'Abre el menú. Exam Practice y Training están al mismo nivel.',
    },
  },
  {
    id: 'exam-practice',
    eyebrow: 'Exam Practice',
    title: 'Tu zona de examen B2',
    body: 'Aquí preparas el B2 First skill a skill. Elige una tarjeta, practica y comprueba tus respuestas al momento.',
    route: EXAM_PRACTICE_HUB,
    target: [
      '[data-tour="level-exam-practice"] .exam-practice-hub__skills-grid',
      '[data-tour="level-exam-practice"]',
    ],
    placement: 'top',
  },
  {
    id: 'reading',
    eyebrow: 'Exam Practice',
    title: 'Reading and Use of English',
    body: 'Las 7 partes del examen, una a una. Cada parte tiene varios tests que se abren en orden: consigue al menos una estrella en uno para desbloquear el siguiente.',
    route: EXAM_PRACTICE_HUB,
    target: '[data-tour="practice-reading"]',
  },
  {
    id: 'writing',
    eyebrow: 'Exam Practice',
    title: 'Writing',
    body: 'Escribe tu essay, email, artículo, informe o review y pulsa «Check with Dralo»: te devuelve una puntuación y comentarios para mejorar.',
    route: EXAM_PRACTICE_HUB,
    target: '[data-tour="practice-writing"]',
  },
  {
    id: 'listening',
    eyebrow: 'Exam Practice',
    title: 'Listening',
    body: 'Audios como los del examen, en sus 4 partes. Mientras practicas puedes pausar y repetir el audio, y ves al instante si has acertado.',
    route: EXAM_PRACTICE_HUB,
    target: '[data-tour="practice-listening"]',
  },
  {
    id: 'exam-mode',
    eyebrow: 'Exam Practice',
    title: 'Exam mode',
    body: 'El simulacro completo: haces el examen entero con los tiempos oficiales y ves tus resultados al final, como el día del examen.',
    route: EXAM_PRACTICE_HUB,
    target: '[data-tour="practice-exam-mode"]',
    media: '(min-width: 640px)',
  },
  {
    id: 'training',
    eyebrow: 'Training',
    title: 'Gramática y vocabulario',
    body: 'Elige una categoría y abre la subcategoría. Los ejercicios publicados se abren desde ahí. Lo que todavía no tiene ejercicios aparece como coming soon.',
    route: TRAINING_HOME,
    target: '[data-tour="training-catalog"]',
    padding: 12,
  },
  {
    id: 'final',
    eyebrow: 'Tutorial',
    title: '¡Listo para empezar!',
    body: 'Ya conoces la zona de práctica. En Exam Strategies tienes consejos para cada parte del examen y en Profile sigues tu progreso. Puedes repetir este tutorial cuando quieras desde el botón Tutorial de la página de inicio.',
    mascot: 'cheer',
    skipLabel: 'Cerrar',
    cta: { label: 'Empezar a practicar', href: `${APP_ROUTES.examPracticeStudentEntry}/` },
    mobile: {
      body: 'Ya conoces la zona de práctica. En Exam Strategies tienes consejos para cada parte del examen y en Profile sigues tu progreso. Puedes repetir este tutorial cuando quieras desde Tutorial, en el menú de la página de inicio.',
    },
  },
];

/** Por debajo de 900 px la barra de escritorio está oculta y manda el menú del móvil. */
function isDesktopNavCollapsed() {
  const desktopNav = document.querySelector('.app-nav--desktop');
  if (!desktopNav) return window.matchMedia(NAV_COLLAPSED_MQ).matches;
  return window.getComputedStyle(desktopNav).display === 'none';
}

/** Pasos para la pantalla actual: con el menú plegado se señala el botón del menú. */
export function resolveTutorialSteps() {
  if (typeof window === 'undefined') return TUTORIAL_STEPS;
  const navCollapsed = isDesktopNavCollapsed();
  return TUTORIAL_STEPS.filter((step) => !step.media || window.matchMedia(step.media).matches).map(
    ({ mobile, ...step }) => (navCollapsed && mobile ? { ...step, ...mobile } : step),
  );
}
