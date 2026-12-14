/* يستقبل دعوات المكالمات في أي صفحة من الموقع (يحتاج sb معرّف قبله) */
(function(){
  let started=false,ch,box,beepT,hideT,ctx;
  function beep(){
    try{
      ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.value=660;g.gain.value=.08;o.connect(g);g.connect(ctx.destination);
      o.start();setTimeout(()=>o.stop(),350);
    }catch(e){}
    try{navigator.vibrate&&navigator.vibrate([300,200,300])}catch(e){}
  }
  function hide(){clearInterval(beepT);clearTimeout(hideT);if(box){box.remove();box=null}}
  function show(type,name){
    hide();
    box=document.createElement('div');
    box.setAttribute('role','alertdialog');
    box.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(13,8,22,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#e9defa;font-family:Tajawal,system-ui,sans-serif;text-align:center;padding:24px';
    const t=document.createElement('div');t.style.cssText='font-size:3.5rem';t.textContent=type==='video'?'🎥':'📞';
    const n=document.createElement('div');n.style.cssText='font-size:1.8rem;font-family:"Reem Kufi",Tajawal,sans-serif';n.textContent=(name||'حبيبي')+' بتتصل بيك';
    const s=document.createElement('div');s.style.cssText='color:#a794c9';s.textContent=type==='video'?'مكالمة فيديو':'مكالمة صوتية';
    const row=document.createElement('div');row.style.cssText='display:flex;gap:40px;margin-top:30px';
    const mk=(txt,bg,fn)=>{const b=document.createElement('button');b.textContent=txt;b.style.cssText='width:76px;height:76px;border-radius:50%;border:0;font-size:2rem;background:'+bg;b.onclick=fn;return b};
    row.appendChild(mk('📵','#dc2626',()=>{try{ch.send({type:'broadcast',event:'decline',payload:{}})}catch(e){}hide()}));
    row.appendChild(mk('📞','#16a34a',()=>{location.href='call.html?role=callee&type='+type}));
    box.append(t,n,s,row);document.body.appendChild(box);
    beep();beepT=setInterval(beep,1800);hideT=setTimeout(hide,50000);
    if(document.hidden&&'Notification' in window&&Notification.permission==='granted'){
      try{new Notification(name||'Our World',{body:'بتتصل بيك',icon:'icon-192.png'})}catch(e){}
    }
  }
  async function start(session){
    if(started||!session)return;started=true;
    const me=session.user.id;
    const {data:ps}=await sb.from('profiles').select('id,display_name');
    const other=(ps||[]).find(p=>p.id!==me);
    if(!other){started=false;return}
    ch=sb.channel('call-'+[me,other.id].sort().join(''),{config:{broadcast:{self:false}}});
    ch.on('broadcast',{event:'invite'},({payload})=>show((payload&&payload.type)||'audio',other.display_name))
      .on('broadcast',{event:'cancel'},hide)
      .subscribe();
  }
  sb.auth.onAuthStateChange((e,s)=>{if(s)start(s)});
})();
