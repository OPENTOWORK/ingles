import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import aiCatalog from '../public/.well-known/ai-catalog.json';
import ardManifest from '../public/.well-known/ard.json';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabaseEnv';
import { isPublicPath } from '@/utils/publicRoutes';
import { isStudentProfilePreviewPath } from '@/utils/studentProfilePreview';
import { isWritingV3PreviewPath } from '@/utils/writingV3Preview';
import {
  isSpeakingB2HttpsRequest,
  isSpeakingB2LoopbackRequest,
} from '@/features/speaking-b2-motor/services/lan-access-edge';
import { legacyRuoeRedirectTarget } from '@/data/b2FirstExerciseRoutes';
import { LOGIN_NEXT_COOKIE, sanitizeLoginNext } from '@/lib/loginNext';

/**
 * Manifiestos ARD. Si esta petición pasa por el middleware, no puede ir a /login:
 * el auditor sigue el 307 y lee el HTML de la página de acceso.
 */
function discoveryManifestResponse(pathname: string) {
  let path = pathname || '/';
  try {
    path = decodeURIComponent(path);
  } catch {
    path = pathname || '/';
  }
  path = path.replace(/\/+$/, '') || '/';
  const body =
    path === '/.well-known/ai-catalog.json'
      ? aiCatalog
      : path === '/.well-known/ard.json'
        ? ardManifest
        : null;
  if (!body) return null;
  return NextResponse.json(body, {
    headers: { 'cache-control': 'public, max-age=3600' },
  });
}

/**
 * Server-side auth gate — same rules on mobile, tablet and desktop.
 * Home, contact, login, registration, and guest preview (practice, strategies, training, pricing) are public.
 */
export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  const examFlagRedirect = redirectBareExamFlag(request);
  if (examFlagRedirect) return examFlagRedirect;

  const legacyExercise = legacyRuoeRedirectTarget(pathname, request.nextUrl.searchParams);
  if (legacyExercise) {
    const destination = request.nextUrl.clone();
    const [path, query = ''] = legacyExercise.split('?');
    destination.pathname = path;
    destination.search = query ? `?${query}` : '';
    const previewHop = request.nextUrl.searchParams.has('itPreviewPlan')
      || request.nextUrl.searchParams.has('_itPreview');
    return NextResponse.redirect(destination, previewHop ? 307 : 301);
  }

  const manifest = discoveryManifestResponse(pathname);
  if (manifest) return manifest;

  const isDevLanGate = process.env.NODE_ENV === 'development' && process.env.VERCEL !== '1';
  if (isDevLanGate && !isSpeakingB2LoopbackRequest(request) && !isSpeakingB2HttpsRequest(request)) {
    return new NextResponse('HTTPS is required for this test access.', { status: 403 });
  }

  // Google Search Console (and similar) HTML verification files in /public.
  if (/^\/google[a-z0-9]+\.html\/?$/i.test(pathname)) {
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Writing v3 fixture surface (Phase 8). It renders static fixtures, reaches no
  // database and no model, and exists ONLY outside production: in a production
  // build the route itself refuses to render and this bypass never applies, so it
  // is not a public path and no student can reach it.
  if (isWritingV3PreviewPath(pathname) || isStudentProfilePreviewPath(pathname)) {
    return NextResponse.next();
  }

  // Visualización móvil/tablet. No leer ni refrescar cookies: rotaría el token
  // de la ventana principal. Una pestaña normal (sec-fetch-dest: document) sigue el gate.
  if (isItPreviewFrameRequest(request)) {
    const headers = new Headers(request.headers);
    headers.delete('cookie');
    return NextResponse.next({ request: { headers } });
  }

  let response = NextResponse.next({ request });

  const supabaseUrl = getSupabaseUrl() ?? '';
  const supabaseAnonKey = getSupabaseAnonKey() ?? '';
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const isDev = process.env.NODE_ENV === 'development';
  let user = null;
  if (isDev) {
    const { data: { session } } = await supabase.auth.getSession();
    user = session?.user ?? null;
  } else {
    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  if (!user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = '';
    const redirect = NextResponse.redirect(loginUrl);
    const prefetch = request.headers.get('next-router-prefetch')
      || request.headers.get('purpose') === 'prefetch'
      || request.headers.get('sec-purpose') === 'prefetch';
    const next = prefetch ? '' : sanitizeLoginNext(`${pathname}${request.nextUrl.search}`);
    if (next && !next.startsWith('/resena')) {
      redirect.cookies.set(LOGIN_NEXT_COOKIE, next, {
        path: '/',
        maxAge: 600,
        sameSite: 'lax',
        httpOnly: false,
      });
    }
    return redirect;
  }

  return response;
}

/** Retire bare ?exam-1 (ignored flag) → canonical ?exam=1 on the same paper. */
function redirectBareExamFlag(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, '') || '/';
  if (path !== '/ejercicios-b2-first/reading-and-use-of-english') return null;
  if (!request.nextUrl.searchParams.has('exam-1')) return null;
  const destination = request.nextUrl.clone();
  destination.pathname = '/ejercicios-b2-first/reading-and-use-of-english/';
  destination.searchParams.delete('exam-1');
  destination.searchParams.set('exam', '1');
  return NextResponse.redirect(destination, 301);
}

function requestHasPreviewMark(request: NextRequest) {
  return (
    request.nextUrl.searchParams.has('_itPreview') ||
    request.nextUrl.searchParams.has('itPreviewRole')
  );
}

function refererHasPreviewMark(request: NextRequest) {
  const referer = request.headers.get('referer');
  if (!referer) return false;
  try {
    const url = new URL(referer);
    if (url.origin !== request.nextUrl.origin) return false;
    return url.searchParams.has('_itPreview') || url.searchParams.has('itPreviewRole');
  } catch {
    return false;
  }
}

function isItPreviewFrameRequest(request: NextRequest) {
  const dest = request.headers.get('sec-fetch-dest');
  if (dest === 'document') return false;
  if (dest === 'iframe' && requestHasPreviewMark(request)) return true;
  if (dest === 'empty' && (requestHasPreviewMark(request) || refererHasPreviewMark(request))) {
    return true;
  }
  return false;
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|llms.txt|listening-preview|\\.well-known|manifest\\.webmanifest|manifest.json|offline.html|sw-reset.html|sw.js|google[a-z0-9]+\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp4|webm|woff2?|ttf|eot)$).*)',
  ],
};
