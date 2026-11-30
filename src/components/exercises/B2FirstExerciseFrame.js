import Link from 'next/link';
import { exerciseFont } from '@/components/exercises/exerciseFont';
import {
  B2_FIRST_HUB_PATH,
  B2_RUOE_PAPER_PATH,
  B2_RUOE_PARTS,
  b2RuoePartPath,
} from '@/data/b2FirstExerciseRoutes';
import { canonicalUrl } from '@/lib/siteSeo';

function crumbList(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}

function learningResource(name, description, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LearningResource',
    name,
    description,
    url: canonicalUrl(path),
    inLanguage: 'es',
    learningResourceType: 'ejercicio',
    isAccessibleForFree: true,
    provider: { '@id': 'https://www.dralo.es/#organization' },
  };
}

export default function B2FirstExerciseFrame({
  crumbs,
  title,
  intro,
  children,
  part = null,
  resourceName,
  resourceDescription,
  resourcePath,
}) {
  const breadcrumb = crumbList(crumbs);
  const resource = resourceName
    ? learningResource(resourceName, resourceDescription, resourcePath)
    : null;
  const partIndex = part ? B2_RUOE_PARTS.findIndex((item) => item.part === part.part) : -1;
  const previous = partIndex > 0 ? B2_RUOE_PARTS[partIndex - 1] : null;
  const next = partIndex >= 0 && partIndex < B2_RUOE_PARTS.length - 1
    ? B2_RUOE_PARTS[partIndex + 1]
    : null;

  return (
    <div className={`b2-first-exercises ${exerciseFont.className}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      {resource ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(resource) }} />
      ) : null}
      <nav className="b2-first-exercises__crumbs" aria-label="Migas de pan">
        <ol>
          {crumbs.map((item, index) => (
            <li key={item.path}>
              {index < crumbs.length - 1 ? <Link href={item.path}>{item.name}</Link> : <span>{item.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <header className="b2-first-exercises__intro">
        <h1>{title}</h1>
        {intro ? <p>{intro}</p> : null}
      </header>
      {children}
      {part ? (
        <nav className="b2-first-exercises__pager" aria-label="Partes del Reading and Use of English">
          {previous ? (
            <Link href={b2RuoePartPath(previous.part)}>Parte anterior: {previous.name}</Link>
          ) : <span />}
          <Link href={B2_RUOE_PAPER_PATH}>Todas las partes</Link>
          {next ? (
            <Link href={b2RuoePartPath(next.part)}>Parte siguiente: {next.name}</Link>
          ) : <span />}
        </nav>
      ) : null}
      <style>{`
        .b2-first-exercises { color: #1f1630; background: #fff; }
        .b2-first-exercises__crumbs ol { display: flex; flex-wrap: wrap; gap: 0.35rem 0.5rem; list-style: none; margin: 0 0 1rem; padding: 0.75rem 1rem 0; font-size: 0.9rem; }
        .b2-first-exercises__crumbs li:not(:last-child)::after { content: "/"; margin-left: 0.5rem; color: #734A91; }
        .b2-first-exercises__crumbs a { color: #734A91; text-decoration: underline; text-underline-offset: 0.15em; }
        .b2-first-exercises__intro { padding: 0 1rem 0.5rem; max-width: 46rem; }
        .b2-first-exercises__intro h1 { margin: 0 0 0.6rem; font-size: clamp(1.6rem, 2.4vw, 2.15rem); line-height: 1.2; color: #734A91; }
        .b2-first-exercises__intro p { margin: 0; line-height: 1.55; }
        .b2-first-exercises__list { display: grid; gap: 0.75rem; margin: 0; padding: 0 1rem 1.5rem; list-style: none; }
        .b2-first-exercises__list a { display: block; padding: 0.9rem 1rem; border: 1px solid #E0B0FF; border-radius: 12px; color: #734A91; background: #F1D7FF; text-decoration: none; font-weight: 600; }
        .b2-first-exercises__list a:hover { background: #E0B0FF; }
        .b2-first-exercises__list p { margin: 0.35rem 0 0; color: #1f1630; font-weight: 500; }
        .b2-first-exercises__soon { padding: 0.9rem 1rem; border: 1px dashed #A87BC7; border-radius: 12px; color: #734A91; }
        .b2-first-exercises__pager { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; justify-content: space-between; padding: 1rem; }
        .b2-first-exercises__pager a { color: #734A91; font-weight: 600; }
      `}</style>
    </div>
  );
}

export function exerciseCrumbs(tail = []) {
  return [
    { name: 'Inicio', path: '/' },
    { name: 'Ejercicios B2 First', path: B2_FIRST_HUB_PATH },
    ...tail,
  ];
}

export { B2_RUOE_PAPER_PATH };
