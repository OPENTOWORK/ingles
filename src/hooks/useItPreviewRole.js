'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMountedSearchParams } from '@/hooks/useMountedSearchParams';
import { isDraloAppSurface } from '@/lib/draloAppShell';
import {
  IT_PREVIEW_APP_PARAM,
  IT_PREVIEW_PLAN_PARAM,
  IT_PREVIEW_PLATFORM_PARAM,
  IT_PREVIEW_ROLE_PARAM,
  resolveItPreviewState,
} from '@/lib/itPreviewRole';

const IT_PREVIEW_ROLE_STORAGE_KEY = 'dralo_it_preview_role';
const IT_PREVIEW_QUERY_STORAGE_KEY = 'dralo_it_preview_query';
const IT_PREVIEW_RELOAD_PARAM = '_itPreview';
const PREVIEW_QUERY_KEYS = [
  IT_PREVIEW_RELOAD_PARAM,
  IT_PREVIEW_ROLE_PARAM,
  IT_PREVIEW_APP_PARAM,
  IT_PREVIEW_PLATFORM_PARAM,
  IT_PREVIEW_PLAN_PARAM,
];

function readStoredPreviewParams() {
  try {
    return new URLSearchParams(sessionStorage.getItem(IT_PREVIEW_QUERY_STORAGE_KEY) || '');
  } catch {
    return new URLSearchParams();
  }
}

function rememberPreviewParams(params) {
  const keep = new URLSearchParams();
  PREVIEW_QUERY_KEYS.forEach((key) => {
    const value = params.get(key);
    if (value) keep.set(key, value);
  });
  if (!keep.toString()) return;
  try {
    sessionStorage.setItem(IT_PREVIEW_QUERY_STORAGE_KEY, keep.toString());
    const role = keep.get(IT_PREVIEW_ROLE_PARAM);
    if (role) sessionStorage.setItem(IT_PREVIEW_ROLE_STORAGE_KEY, role);
  } catch {
    /* private mode */
  }
}

function previewPlanToKeep() {
  const current = new URLSearchParams(window.location.search).get(IT_PREVIEW_PLAN_PARAM);
  if (current) return current;
  return readStoredPreviewParams().get(IT_PREVIEW_PLAN_PARAM) || '';
}

function preservePreviewParams(url) {
  const next = new URL(url, window.location.origin);
  if (next.origin !== window.location.origin) return null;
  const current = new URLSearchParams(window.location.search);
  rememberPreviewParams(current);
  const stored = readStoredPreviewParams();
  let role = current.get(IT_PREVIEW_ROLE_PARAM) || stored.get(IT_PREVIEW_ROLE_PARAM);
  try {
    role = role || sessionStorage.getItem(IT_PREVIEW_ROLE_STORAGE_KEY);
  } catch {
    /* private mode */
  }
  const values = {
    [IT_PREVIEW_ROLE_PARAM]: role,
    [IT_PREVIEW_APP_PARAM]: current.get(IT_PREVIEW_APP_PARAM)
      || stored.get(IT_PREVIEW_APP_PARAM)
      || (isDraloAppSurface() ? '1' : ''),
    [IT_PREVIEW_PLATFORM_PARAM]: current.get(IT_PREVIEW_PLATFORM_PARAM) || stored.get(IT_PREVIEW_PLATFORM_PARAM),
    [IT_PREVIEW_PLAN_PARAM]: current.get(IT_PREVIEW_PLAN_PARAM) || stored.get(IT_PREVIEW_PLAN_PARAM),
    [IT_PREVIEW_RELOAD_PARAM]: current.get(IT_PREVIEW_RELOAD_PARAM) || stored.get(IT_PREVIEW_RELOAD_PARAM),
  };
  PREVIEW_QUERY_KEYS.forEach((key) => {
    const value = values[key];
    if (value && !next.searchParams.has(key)) next.searchParams.set(key, value);
  });
  return `${next.pathname}${next.search}${next.hash}`;
}

function assignPreviewUrl(url) {
  const stamped = preservePreviewParams(url);
  if (!stamped || !previewPlanToKeep()) return false;
  const next = new URL(stamped, window.location.origin);
  if (next.searchParams.get(IT_PREVIEW_PLAN_PARAM) === new URL(window.location.href).searchParams.get(IT_PREVIEW_PLAN_PARAM)
    && next.pathname === window.location.pathname
    && next.search === window.location.search) {
    return false;
  }
  const target = new URL(url, window.location.origin);
  if (target.searchParams.get(IT_PREVIEW_PLAN_PARAM) === previewPlanToKeep()) return false;
  window.location.assign(stamped);
  return true;
}

function installPreviewNavigationGuard() {
  if (typeof window === 'undefined' || window.__draloPreviewNavGuard) return;
  if (!isEmbeddedPreviewFrame()) return;
  window.__draloPreviewNavGuard = true;

  const wrap = (original) =>
    function previewHistory(state, title, url) {
      if (url == null) return original.call(this, state, title, url);
      try {
        if (assignPreviewUrl(url)) return;
        const stamped = preservePreviewParams(url);
        return original.call(this, state, title, stamped || url);
      } catch {
        return original.call(this, state, title, url);
      }
    };

  history.pushState = wrap(history.pushState);
  history.replaceState = wrap(history.replaceState);

  const stampLink = (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (!link || link.target === '_blank' || link.hasAttribute('download') || !link.href) return;
    try {
      if (!assignPreviewUrl(link.href)) return;
      event.preventDefault();
      event.stopPropagation();
    } catch {
      /* ignore */
    }
  };
  document.addEventListener('click', stampLink, true);

  try {
    const stamped = preservePreviewParams(window.location.href);
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (stamped && stamped !== current) {
      history.replaceState(history.state, '', stamped);
    }
  } catch {
    /* ignore */
  }
}

function isEmbeddedPreviewFrame() {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function useItPreviewRole(realRole, realSession) {
  const searchParams = useMountedSearchParams();
  const requestedRoleId = searchParams.get(IT_PREVIEW_ROLE_PARAM);
  const [storedRoleId, setStoredRoleId] = useState(null);
  const [embedded, setEmbedded] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      const app = isDraloAppSurface();
      const platform = new URLSearchParams(window.location.search).get(IT_PREVIEW_PLATFORM_PARAM);
      root.classList.toggle('dralo-native-app', app);
      root.classList.toggle('dralo-native-ios', app && platform === 'ios');
      root.classList.toggle('dralo-native-android', app && platform === 'android');
    };
    const keepAppParams = (event) => {
      if (!isDraloAppSurface()) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target === '_blank' || !link.href) return;
      let url;
      try {
        url = new URL(link.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (!url.searchParams.has(IT_PREVIEW_APP_PARAM)) {
        url.searchParams.set(IT_PREVIEW_APP_PARAM, '1');
      }
      const platform = new URLSearchParams(window.location.search).get(IT_PREVIEW_PLATFORM_PARAM);
      if (platform && !url.searchParams.has(IT_PREVIEW_PLATFORM_PARAM)) {
        url.searchParams.set(IT_PREVIEW_PLATFORM_PARAM, platform);
      }
      link.href = `${url.pathname}${url.search}${url.hash}`;
    };
    sync();
    window.addEventListener('dralo:searchchange', sync);
    window.addEventListener('popstate', sync);
    document.addEventListener('click', keepAppParams, true);
    return () => {
      window.removeEventListener('dralo:searchchange', sync);
      window.removeEventListener('popstate', sync);
      document.removeEventListener('click', keepAppParams, true);
    };
  }, []);

  useEffect(() => {
    const inFrame = isEmbeddedPreviewFrame();
    setEmbedded(inFrame);
    if (!inFrame) return undefined;
    installPreviewNavigationGuard();
    if (requestedRoleId) {
      sessionStorage.setItem(IT_PREVIEW_ROLE_STORAGE_KEY, requestedRoleId);
      setStoredRoleId(requestedRoleId);
      return undefined;
    }
    try {
      setStoredRoleId(sessionStorage.getItem(IT_PREVIEW_ROLE_STORAGE_KEY));
    } catch {
      setStoredRoleId(null);
    }
    return undefined;
  }, [requestedRoleId]);

  const effectiveRoleId = requestedRoleId || storedRoleId;

  return useMemo(
    () => resolveItPreviewState(effectiveRoleId, realRole, realSession, { embedded }),
    [effectiveRoleId, realRole, realSession, embedded],
  );
}
