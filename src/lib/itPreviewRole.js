import {
  canAccessCoordinatorPanel,
  canAccessItPanel,
  canAccessStaffBuzon,
  canAccessStaffTasks,
  canAccessSupportPanel,
  isAdminRole,
  isItRole,
  isMarketingRole,
  isTeacherRole,
  normalizeRoleName,
} from '@/utils/authRoles';
import { canViewPlacementAndTraining, canAccessStaffPanelsHub } from '@/config/appNavMenu';
import { canViewPricing } from '@/utils/pricingAccess';
import { isPublicPath } from '@/utils/publicRoutes';
import {
  buildAppNavModel,
  NAV_LINK_CONTACT,
} from '@/config/appNavMenu';

export const IT_PREVIEW_ROLE_PARAM = 'itPreviewRole';
export const IT_PREVIEW_RELOAD_PARAM = '_itPreview';
export const IT_PREVIEW_APP_PARAM = 'itPreviewApp';
export const IT_PREVIEW_PLATFORM_PARAM = 'itPreviewPlatform';
export const IT_PREVIEW_PLAN_PARAM = 'itPreviewPlan';

/** Roles disponibles en el panel informático (solo UI; no cambia permisos reales). */
export const IT_PREVIEW_ROLE_OPTIONS = [
  { id: 'guest', label: 'Visitante (sin sesión)', roleName: 'guest', simulatesSession: false },
  { id: 'student', label: 'Alumno', roleName: 'student', simulatesSession: true },
  { id: 'teacher', label: 'Profesor', roleName: 'teacher', simulatesSession: true },
  { id: 'coordinator', label: 'Coordinador', roleName: 'coordinador', simulatesSession: true },
  { id: 'support', label: 'Soporte', roleName: 'soporte', simulatesSession: true },
  { id: 'informatico', label: 'Informático', roleName: 'informatico', simulatesSession: true },
  { id: 'marketing', label: 'Resp. marketing', roleName: 'Resp.marketing', simulatesSession: true },
  { id: 'admin', label: 'Administrador', roleName: 'admin', simulatesSession: true },
];

const PRESET_ROUTES = [
  { label: 'Inicio', path: '/', roles: ['guest', 'student', 'teacher', 'coordinator', 'support', 'informatico', 'admin'] },
  { label: 'Login', path: '/login', roles: ['guest'] },
  { label: 'Perfil', path: '/profile', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Exam Strategies', path: '/exam-strategies', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Hub exámenes', path: '/exam-practice/b2', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Modo examen', path: '/exam-practice/b2/exam-mode', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Reading', path: '/exam-practice/b2/exam-reading', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Writing', path: '/exam-practice/b2/exam-writing', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Listening', path: '/exam-practice/b2/exam-listening', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'B2 — Speaking', path: '/exam-practice/b2/exam-speaking', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Tests', path: '/prueba-nivel', roles: ['admin'] },
  { label: 'Placement Test', path: '/prueba-nivel/placement', roles: ['admin'] },
  { label: 'Quick Test', path: '/prueba-nivel/quick', roles: ['admin'] },
  { label: 'Training', path: '/training', roles: ['student', 'teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Planes / Pricing', path: '/precios', roles: ['admin'] },
  { label: 'Dralo AI', path: '/dralo-ai', roles: ['teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Contacto', path: '/contacto', roles: ['guest', 'student', 'teacher', 'coordinator', 'support', 'informatico', 'admin'] },
  { label: 'Panel profesor', path: '/teacher', roles: ['teacher'] },
  { label: 'Calendario profesor', path: '/teacher/calendario', roles: ['teacher'] },
  { label: 'Panel profesor (admin)', path: '/admin/profesor', roles: ['admin', 'coordinator'] },
  { label: 'Panel coordinador', path: '/coordinador', roles: ['coordinator'] },
  { label: 'Panel soporte', path: '/soporte', roles: ['support', 'admin'] },
  { label: 'Panel informático', path: '/informatico', roles: ['informatico', 'admin'] },
  { label: 'Panel tareas', path: '/tareas', roles: ['teacher', 'coordinator', 'support', 'informatico', 'admin'] },
  { label: 'Buzón y reuniones', path: '/buzon', roles: ['teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Blog (admin)', path: '/admin/blog', roles: ['coordinator', 'marketing', 'admin'] },
  { label: 'Plan de marketing', path: '/admin/plan-marketing', roles: ['marketing', 'admin'] },
  { label: 'Permisos', path: '/admin/configuracion', roles: ['admin'] },
  { label: 'Facturación', path: '/admin/finanzas/facturacion', roles: ['admin'] },
  { label: 'Contabilidad', path: '/admin/finanzas/contabilidad', roles: ['admin'] },
  { label: 'Tesorería', path: '/admin/finanzas/tesoreria', roles: ['admin'] },
  { label: 'Hub paneles', path: '/paneles', roles: ['teacher', 'coordinator', 'support', 'informatico', 'marketing', 'admin'] },
  { label: 'Panel administración', path: '/admin', roles: ['admin'] },
];

export function canApplyItPreviewRoleOverride(realRole = '') {
  return canAccessItPanel(realRole);
}

export function findItPreviewRoleOption(roleId = '') {
  const id = String(roleId || '').trim().toLowerCase();
  if (!id) return null;
  return IT_PREVIEW_ROLE_OPTIONS.find((option) => option.id === id) || null;
}

/** Rol efectivo para menús (visitante → student en helpers de nav). */
export function getItPreviewNavRoleName(option) {
  if (!option || option.id === 'guest') return 'student';
  return option.roleName;
}

export function resolveItPreviewState(requestedRoleId, realRole, realSession, { embedded = false } = {}) {
  const option = findItPreviewRoleOption(requestedRoleId);
  const allowed = option && (embedded || canApplyItPreviewRoleOverride(realRole));

  if (!allowed) {
    return {
      isActive: false,
      option: null,
      userRole: realRole,
      session: realSession,
    };
  }

  const navRole = getItPreviewNavRoleName(option);
  return {
    isActive: true,
    option,
    userRole: navRole,
    session: option.simulatesSession ? realSession : null,
  };
}

export function getItPreviewPresetsForRole(roleId = 'student') {
  return PRESET_ROUTES.filter((route) => route.roles.includes(roleId));
}

export function isItPreviewPathAccessible(path, roleId = 'student') {
  const normalized = String(path || '/').split('#')[0];
  const pathname = normalized.split('?')[0] || '/';

  if (roleId === 'guest') {
    return isPublicPath(pathname);
  }

  if (pathname.startsWith('/admin') && !isAdminRole(roleId) && roleId !== 'coordinador') {
    if (roleId === 'coordinator' && pathname === '/admin/profesor') return true;
    if (roleId === 'coordinador' && pathname.startsWith('/admin/plan-objetivos')) return true;
    if (
      (roleId === 'coordinator' || roleId === 'coordinador' || roleId === 'marketing' || isMarketingRole(roleId)) &&
      pathname.startsWith('/admin/blog')
    ) {
      return true;
    }
    return false;
  }

  if (pathname === '/tareas' && !canAccessStaffTasks(roleId)) return false;
  if (pathname === '/paneles' && !canAccessStaffPanelsHub(roleId)) return false;
  if (pathname === '/buzon' && !canAccessStaffBuzon(roleId)) return false;
  if ((pathname === '/teacher' || pathname.startsWith('/teacher/')) && !isTeacherRole(roleId)) {
    return false;
  }
  if (pathname === '/coordinador' && !canAccessCoordinatorPanel(roleId)) return false;
  if (pathname === '/soporte' && !canAccessSupportPanel(roleId)) return false;
  if (pathname === '/informatico' && !canAccessItPanel(roleId)) return false;
  if (pathname === '/precios' && !canViewPricing(roleId)) return false;
  if (pathname.startsWith('/prueba-nivel') && !canViewPlacementAndTraining(roleId)) {
    return false;
  }
  return true;
}

export function getDefaultItPreviewPathForRole(roleId = 'student') {
  if (roleId === 'guest') return '/';
  if (roleId === 'admin' || roleId === 'informatico') return '/niveles/b2';
  const presets = getItPreviewPresetsForRole(roleId);
  return presets.find((p) => p.path.startsWith('/niveles'))?.path || presets[0]?.path || '/';
}

/** Etiquetas de menú visibles (barra + drawer móvil / menú lateral home). */
export function getItPreviewNavSummary(roleId = 'student') {
  const option = findItPreviewRoleOption(roleId);
  const navRole = getItPreviewNavRoleName(option || { id: roleId, roleName: roleId });
  const session = option?.simulatesSession ? { user: { id: 'preview' } } : null;
  const model = buildAppNavModel(navRole, session);
  const items = [];

  if (model.showPrimaryNav) {
    model.sectionLinks.forEach((link) => {
      if (!items.includes(link.label)) items.push(link.label);
      if (link.menuId === 'practice') {
        link.menuItems?.forEach((sub) => {
          if (!items.includes(sub.label)) items.push(sub.label);
        });
      }
      if (link.label === 'Exam Strategies' && model.examStrategiesLocked) {
        items.push('(Coming soon)');
      }
    });
  }

  if (model.showDralo) {
    items.push('Dralo AI');
    if (model.draloLocked) items.push('(Coming soon)');
  }
  if (model.showPlacement) {
    items.push('Tests');
    items.push('Placement Test');
    items.push('Quick Test');
  }

  if (model.showPricing) items.push('Pricing');
  if (model.showContact) items.push(NAV_LINK_CONTACT.label);

  if (model.showStaffDropdown) items.push('Paneles');
  if (model.showStaffSingleLink) {
    model.staffItems.forEach((panel) => items.push(panel.label));
  }

  if (model.showProfile) items.push('Profile');
  if (model.showLogout) items.push('Logout');
  if (model.showLogin) items.push('Login');

  return items;
}

export function normalizeItPreviewPlan(value = '') {
  const raw = String(value || '').trim().toLowerCase();
  if (raw === 'free') return 'free';
  if (raw === 'plus' || raw === 'premium') return 'plus';
  return '';
}

/** Inside a device preview, put the plan back on the URL before the page paints. */
export const IT_PREVIEW_RESTORE_SCRIPT = `(function(){try{
  var embedded=false;
  try{embedded=window.self!==window.top;}catch(e){embedded=true;}
  if(!embedded)return;
  var KEY='dralo_it_preview_query';
  var names=['_itPreview','itPreviewRole','itPreviewApp','itPreviewPlatform','itPreviewPlan'];
  var cur=new URLSearchParams(location.search);
  if(cur.get('itPreviewPlan')||cur.get('_itPreview')){
    var keep=new URLSearchParams();
    names.forEach(function(name){var value=cur.get(name);if(value)keep.set(name,value);});
    try{sessionStorage.setItem(KEY,keep.toString());}catch(e){}
    return;
  }
  var raw='';
  try{raw=sessionStorage.getItem(KEY)||'';}catch(e){return;}
  if(!raw)return;
  var saved=new URLSearchParams(raw);
  if(!saved.get('itPreviewPlan'))return;
  names.forEach(function(name){var value=saved.get(name);if(value&&!cur.get(name))cur.set(name,value);});
  location.replace(location.pathname+'?'+cur.toString()+location.hash);
}catch(e){}})();`;

export function appendItPreviewParams(url, { roleId, reloadToken = 0, app = false, platform = '', plan = '' } = {}) {
  const base = String(url || '');
  const sep = base.includes('?') ? '&' : '?';
  const parts = [`${IT_PREVIEW_RELOAD_PARAM}=${reloadToken}`];
  if (roleId) parts.push(`${IT_PREVIEW_ROLE_PARAM}=${encodeURIComponent(roleId)}`);
  if (app) parts.push(`${IT_PREVIEW_APP_PARAM}=1`);
  if (app && (platform === 'ios' || platform === 'android')) {
    parts.push(`${IT_PREVIEW_PLATFORM_PARAM}=${platform}`);
  }
  const previewPlan = normalizeItPreviewPlan(plan);
  if (previewPlan) parts.push(`${IT_PREVIEW_PLAN_PARAM}=${previewPlan}`);
  return `${base}${sep}${parts.join('&')}`;
}
