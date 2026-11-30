import { B2_RUOE_PAPER_PATH } from '@/data/b2FirstExerciseRoutes';
import { pageMetadata, SEO_PAGE_META } from '@/lib/siteSeo';

export const metadata = pageMetadata({
  title: SEO_PAGE_META.examPracticeB2Reading.title,
  description: SEO_PAGE_META.examPracticeB2Reading.description,
  path: B2_RUOE_PAPER_PATH,
  robots: { index: false, follow: true },
});

export default function Layout({ children }) {
  return children;
}
