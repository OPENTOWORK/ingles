/**
 * App nativa de iOS. Safari en iPhone no lleva la marca DraloApp ni el puente
 * de Capacitor. Android también usa DraloApp, así que se excluye.
 */
export const AD_CLICK_PARAM_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid', 'msclkid'];

export function isIosNativeAppUserAgent(userAgent = '') {
  const ua = String(userAgent || '');
  if (!ua.includes('DraloApp')) return false;
  return !ua.includes('Android');
}

export function isIosNativeAppClient() {
  if (typeof window === 'undefined') return false;
  if (window.__DRALO_IOS_NATIVE_APP === true) return true;
  try {
    const bridge = window.Capacitor;
    const platform = bridge?.getPlatform?.() || '';
    if (platform === 'android') return false;
    if (bridge?.isNativePlatform?.() === true && platform === 'ios') return true;
  } catch {
    /* un puente a medias no convierte Safari en la app */
  }
  return isIosNativeAppUserAgent(window.navigator?.userAgent || '');
}

export function stripAdClickParams(value) {
  const raw = String(value || '');
  if (!raw || !raw.includes('?')) return raw;
  const hashIndex = raw.indexOf('#');
  const withoutHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf('?');
  if (queryIndex === -1) return raw;
  const params = new URLSearchParams(withoutHash.slice(queryIndex + 1));
  let removed = false;
  for (const key of AD_CLICK_PARAM_KEYS) {
    if (!params.has(key)) continue;
    params.delete(key);
    removed = true;
  }
  if (!removed) return raw;
  const query = params.toString();
  const path = withoutHash.slice(0, queryIndex);
  return query ? `${path}?${query}` : path;
}

export function omitAdClicksFromIosVisit(body, userAgent) {
  if (!isIosNativeAppUserAgent(userAgent) || !body || typeof body !== 'object') return body;
  return {
    ...body,
    gclid: '',
    fbclid: '',
    landingPage: stripAdClickParams(body.landingPage),
  };
}

/** Corre antes que la atribución y que GTM. La build antigua y la nueva lo cumplen. */
export const IOS_NATIVE_APP_BOOT_SCRIPT = `(function(){try{
  var ua=navigator.userAgent||'';
  var cap=window.Capacitor;
  var platform='';
  try{platform=cap&&cap.getPlatform?cap.getPlatform():'';}catch(e){platform='';}
  if(platform==='android')return;
  var nativeIos=false;
  try{nativeIos=!!(cap&&cap.isNativePlatform&&cap.isNativePlatform()===true&&platform==='ios');}catch(e){nativeIos=false;}
  var marker=ua.indexOf('DraloApp')!==-1&&ua.indexOf('Android')===-1;
  if(!nativeIos&&!marker)return;
  window.__DRALO_IOS_NATIVE_APP=true;
  var blocked=/googletagmanager\\.com|google-analytics\\.com|googleadservices\\.com|doubleclick\\.net|connect\\.facebook\\.net|clarity\\.ms/i;
  function bad(url){return blocked.test(String(url||''));}
  var create=document.createElement.bind(document);
  document.createElement=function(tag){
    var el=create(tag);
    var kind=String(tag||'').toLowerCase();
    if(kind==='script'||kind==='iframe'){
      var set=el.setAttribute;
      el.setAttribute=function(name,value){
        if((name==='src'||name==='href')&&bad(value))return;
        return set.call(el,name,value);
      };
    }
    return el;
  };
  var desc=Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype,'src');
  if(desc&&desc.set&&!HTMLScriptElement.prototype.__draloIosSrcGuard){
    Object.defineProperty(HTMLScriptElement.prototype,'src',{
      configurable:true,
      enumerable:desc.enumerable,
      get:desc.get,
      set:function(value){if(bad(value))return;return desc.set.call(this,value);}
    });
    HTMLScriptElement.prototype.__draloIosSrcGuard=true;
  }
}catch(e){}})();`;
