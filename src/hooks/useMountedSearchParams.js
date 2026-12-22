'use client';

import { useLayoutEffect, useMemo, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';

let historyPatched = false;
let publishedSearch = '';
let publishedReady = false;
const searchListeners = new Set();

function emitSearch() {
  searchListeners.forEach((listener) => listener());
}

function publishMountedSearch(search, ready) {
  if (publishedSearch === search && publishedReady === ready) return;
  publishedSearch = search;
  publishedReady = ready;
  emitSearch();
}

function subscribeMountedSearch(listener) {
  searchListeners.add(listener);
  return () => searchListeners.delete(listener);
}

function notifySearchChange() {
  if (typeof window === 'undefined') return;
  publishMountedSearch(window.location.search.replace(/^\?/, ''), true);
  window.dispatchEvent(new Event('dralo:searchchange'));
}

function ensureHistoryPatch() {
  if (historyPatched || typeof window === 'undefined') return;
  historyPatched = true;
  const { pushState, replaceState } = window.history;
  window.history.pushState = function patchedPushState(...args) {
    const result = pushState.apply(this, args);
    try {
      notifySearchChange();
    } catch {
      /* un listener no debe romper la navegación */
    }
    return result;
  };
  window.history.replaceState = function patchedReplaceState(...args) {
    const result = replaceState.apply(this, args);
    try {
      notifySearchChange();
    } catch {
      /* un listener no debe romper la navegación */
    }
    return result;
  };
}

function readSearch() {
  if (typeof window === 'undefined') return '';
  return window.location.search.replace(/^\?/, '');
}

/**
 * Equivalente a useSearchParams() sin suspender en SSR.
 * Primer render (servidor y cliente) = query vacía; se rellena tras montar.
 */
export function useMountedSearchParams() {
  const pathname = usePathname();
  const search = useSyncExternalStore(subscribeMountedSearch, () => publishedSearch, () => '');

  useLayoutEffect(() => {
    ensureHistoryPatch();
    publishMountedSearch(readSearch(), true);
    const sync = () => publishMountedSearch(readSearch(), true);
    window.addEventListener('popstate', sync);
    window.addEventListener('dralo:searchchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('dralo:searchchange', sync);
    };
  }, [pathname]);

  return useMemo(() => new URLSearchParams(search), [search]);
}

/** False until the client has read window.location.search. */
export function useMountedSearchReady() {
  return useSyncExternalStore(subscribeMountedSearch, () => publishedReady, () => false);
}
