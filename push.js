/* تفعيل إشعارات الموبايل (Web Push) */
(function(){
  const VAPID='BEBzIP8JIDyx4GphOvkNa1jX3AAcMfLMg_saCL8gT8FBA2Icdv2SeYwMv3o4w2FxCOz-53oLVXs_Z_5goRStfvY';
  const b=document.getElementById('pushbtn');if(!b)return;
  const u8=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(r,c=>c.charCodeAt(0))};
  const supported='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  async function save(sub){
    const j=sub.toJSON();
    await sb.from('push_subscriptions').delete().eq('endpoint',j.endpoint);
    const {error}=await sb.from('push_subscriptions').insert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth});
    return !error;
  }
  async function refresh(){
    if(!supported){b.textContent=ios?'🔔 ثبّت الموقع على الشاشة الرئيسية الأول':'🔔 الإشعارات مش مدعومة في المتصفح ده';return}
    if(Notification.permission==='denied'){b.textContent='🔕 الإشعارات متقفلة من إعدادات المتصفح';return}
    const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.getSubscription();
    if(sub&&Notification.permission==='granted'){await save(sub);b.textContent='🔔 الإشعارات شغالة ✓'}
    else b.textContent='🔔 فعّل الإشعارات';
  }
  b.onclick=async()=>{
    if(!supported){alert(ios?'على iPhone: افتح الموقع في Safari ← Share ← Add to Home Screen، وافتحه من الأيقونة وجرّب تاني.':'المتصفح ده مش بيدعم الإشعارات.');return}
    const p=await Notification.requestPermission();
    if(p!=='granted'){b.textContent='🔕 الإشعارات متقفلة من إعدادات المتصفح';return}
    try{
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(VAPID)});
      b.textContent=(await save(sub))?'🔔 الإشعارات شغالة ✓':'تعذر حفظ الاشتراك، جرّب تاني';
    }catch(e){b.textContent='تعذر تفعيل الإشعارات'}
  };
  sb.auth.onAuthStateChange((e,s)=>{if(s)refresh()});
})();
