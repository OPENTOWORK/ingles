/** Se inyecta antes de GTM para que el píxel no reciba eventos de analítica. */
export const META_PIXEL_GUARD_SCRIPT = `(function(){
  var ALLOWED={PageView:1,CompleteRegistration:1,Subscribe:1,Purchase:1,ExerciseStarted:1,ExerciseCompleted:1};
  function adsAllowed(){
    if(window.__DRALO_IOS_NATIVE_APP)return false;
    var host=String(location.hostname||'').toLowerCase();
    if(host!=='www.dralo.es'&&host!=='dralo.es'&&host!=='localhost'&&host!=='127.0.0.1')return false;
    try{
      var raw=localStorage.getItem('dralo_cookie_consent');
      if(!raw)return false;
      var parsed=JSON.parse(raw);
      var prefs=parsed&&parsed.preferences;
      if(!prefs)return false;
      if(typeof prefs.marketing==='boolean')return prefs.marketing;
      return parsed.mode==='all';
    }catch(e){return false;}
  }
  function eventName(args){
    var cmd=args[0];
    if(cmd==='trackSingle'||cmd==='trackSingleCustom')return args[2];
    if(cmd==='track'||cmd==='trackCustom')return args[1];
    return '';
  }
  function eventId(args){
    for(var i=args.length-1;i>=1;i--){
      var item=args[i];
      if(item&&typeof item==='object'&&(item.eventID||item.eventId))return String(item.eventID||item.eventId);
    }
    return '';
  }
  function allow(args){
    if(!adsAllowed())return false;
    var cmd=args[0];
    if(cmd!=='track'&&cmd!=='trackCustom'&&cmd!=='trackSingle'&&cmd!=='trackSingleCustom')return true;
    var name=String(eventName(args)||'');
    if(!ALLOWED[name])return false;
    if(name==='PageView')return true;
    return eventId(args).indexOf('dralo-')===0;
  }
  var current=window.fbq;
  function wrap(fn){
    if(typeof fn!=='function'||fn.__draloMetaGuard)return fn;
    var guarded=function(){if(!allow(arguments))return;return fn.apply(this,arguments);};
    guarded.__draloMetaGuard=true;
    try{
      guarded.queue=fn.queue;
      guarded.callMethod=fn.callMethod;
      guarded.push=fn.push;
      guarded.loaded=fn.loaded;
      guarded.version=fn.version;
    }catch(e){}
    return guarded;
  }
  try{
    Object.defineProperty(window,'fbq',{
      configurable:true,
      enumerable:true,
      get:function(){return current;},
      set:function(fn){current=wrap(fn);}
    });
  }catch(e){}
  if(current)current=wrap(current);
})();`;
