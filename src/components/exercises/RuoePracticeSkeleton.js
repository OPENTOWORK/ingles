/** Hueco con la altura del enunciado y de las preguntas, sin salto al cargar. */
export default function RuoePracticeSkeleton() {
  return (
    <div className="ruoe-skeleton" aria-hidden="true">
      <span className="ruoe-skeleton__line ruoe-skeleton__line--title" />
      <span className="ruoe-skeleton__line" />
      <span className="ruoe-skeleton__line" />
      <span className="ruoe-skeleton__block" />
      <span className="ruoe-skeleton__line ruoe-skeleton__line--short" />
      <span className="ruoe-skeleton__line ruoe-skeleton__line--short" />
      <span className="ruoe-skeleton__line ruoe-skeleton__line--short" />
      <style>{`
        .ruoe-skeleton { display: grid; gap: 0.7rem; min-height: 36rem; padding: 1.25rem 1rem 2rem; }
        .ruoe-skeleton__line, .ruoe-skeleton__block { display: block; border-radius: 8px; background: #F1D7FF; }
        .ruoe-skeleton__line { height: 0.9rem; }
        .ruoe-skeleton__line--title { height: 1.6rem; width: 60%; background: #E0B0FF; }
        .ruoe-skeleton__line--short { width: 70%; }
        .ruoe-skeleton__block { height: 16rem; }
      `}</style>
    </div>
  );
}
