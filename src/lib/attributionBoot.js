/** Captura UTM y clics de anuncio antes de hidratar, sin esperar a GTM. */
export const ATTRIBUTION_BOOT_SCRIPT = `(function(){try{var p=new URLSearchParams(location.search);var keys=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','gclid','gbraid','wbraid','fbclid','ttclid','msclkid'];var out={};var found=false;for(var i=0;i<keys.length;i++){var v=p.get(keys[i]);if(v){out[keys[i]]=v.slice(0,256);found=true;}}if(!found)return;out.landing=(location.pathname+location.search).slice(0,500);out.t=Date.now();sessionStorage.setItem('dralo_attribution_v1',JSON.stringify(out));}catch(e){}})();`;

/**
 * Un solo reload si falla un chunk tras un despliegue. La marca se limpia
 * a los 10 s de una página sana para no entrar en bucle.
 */
export const CHUNK_RELOAD_SCRIPT = `(function(){var k='dralo_chunk_reload';function once(msg){if(!/ChunkLoadError|Loading chunk|dynamically imported module/i.test(String(msg||'')))return;try{if(sessionStorage.getItem(k)==='1')return;sessionStorage.setItem(k,'1');}catch(e){return;}location.reload();}window.addEventListener('error',function(e){once(e&&e.message);});window.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;once(r&&(r.message||String(r)));});window.addEventListener('pageshow',function(){setTimeout(function(){try{sessionStorage.removeItem(k);}catch(e){}},10000);});})();`;
