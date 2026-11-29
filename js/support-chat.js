// Chat s podporou (29. 11. 2026). Neblokující okno vpravo dole: dá se psát a zároveň pracovat v systému.
// Kulaté tlačítko je vpravo dole na každé stránce (vzor e-shopů, např. Alza). Křížek okno sbalí zpět do tlačítka, konverzace zůstává. Z Nápovědy jde chat otevřít i tlačítkem.
// Zpráva automaticky nese odkaz na stránku, odkud uživatel píše (jde odebrat). Odpovědi podpory jsou v prototypu simulované.
const SC_HOURS=()=>{const d=new Date(),w=d.getDay(),h=d.getHours();return w>0&&w<6&&h>=8&&h<17;};
const SC_TOPICS=['Fakturace a faktury','Docházka','Kontakty','Přihlášení a účet','Něco jiného'];
const SC_AGENT={n:'Jana Veselá',i:'JV'};
const scS=()=>{const c=DB.chat||(DB.chat={msgs:[],state:'min',unread:0,ctx:true});if(c.state==='closed')c.state='min';return c;};
const scTime=t=>new Date(t).toLocaleTimeString('cs-CZ',{hour:'numeric',minute:'2-digit'});
const scPage=()=>{const h=document.querySelector('#app h1');return h?h.textContent.trim():'';};
function scRoot(){let r=document.getElementById('sc');if(!r){r=document.createElement('div');r.id='sc';document.body.appendChild(r);}return r;}
function scMsgs(){const s=scS(),on=SC_HOURS();
  const intro=`<div class="sc-m them"><span class="av a32 sc-av">${ic('message-text','s16')}</span><div><div class="sc-b">Dobrý den, s čím vám můžeme pomoct? Vyberte téma nebo rovnou napište dotaz.</div></div></div>${s.msgs.length?'':`<div class="sc-topics">${SC_TOPICS.map(t=>`<button class="sc-topic" data-a="sctopic" data-t="${t}">${t}</button>`).join('')}</div>`}`;
  let last='';const body=s.msgs.map(m=>{const who=m.me?'mine':'them';const same=last===who+(m.a||'');last=who+(m.a||'');
    if(m.sys)return `<div class="sc-sys">${esc(m.t)}</div>`;
    return `<div class="sc-m ${who}${same?' cont':''}">${m.me?'':same?'<span class="sc-sp"></span>':`<span class="av a32">${SC_AGENT.i}</span>`}<div>${m.me||same?'':`<div class="sc-who">${SC_AGENT.n} · podpora</div>`}<div class="sc-b">${esc(m.t).replace(/\n/g,'<br>')}</div>${m.ctx?`<div class="sc-ctxm">${ic('link','s16')}${esc(m.ctx)}</div>`:''}${m.f?`<div class="sc-ctxm">${ic('document','s16')}${esc(m.f)}</div>`:''}<div class="sc-t">${scTime(m.at)}${m.me&&m.seen?' · Přečteno':''}</div></div></div>`;}).join('');
  return `<div class="sc-sys">Dnes</div>${intro}${body}${s.typing?`<div class="sc-m them"><span class="av a32${s.msgs.some(m=>m.a)?'':' sc-av'}">${s.msgs.some(m=>m.a)?SC_AGENT.i:ic('message-text','s16')}</span><div class="sc-b sc-dots" aria-label="Podpora píše"><i></i><i></i><i></i></div></div>`:''}`;}
function scDraw(focus){const s=scS(),r=scRoot(),on=SC_HOURS();
  if(!ME){r.innerHTML='';return;}
  if(s.state==='min'){r.innerHTML=`<button class="sc-fab" data-a="scopen" aria-label="Otevřít chat s podporou${s.unread?', nepřečtené zprávy: '+s.unread:''}" data-tip="Chat s podporou">${ic('message-text','s24')}${s.unread?`<span class="dot">${s.unread}</span>`:''}</button>`;return;}
  const anim=!r.querySelector('.sc-win');const keep=document.getElementById('sc-in'),draft=keep?keep.value:'',pg=scPage();
  r.innerHTML=`<section class="sc-win${anim?' in':''}" role="dialog" aria-label="Chat s podporou">
   <header class="sc-h"><span class="av a40 sc-av">${ic('message-text')}</span><div class="spacer"><div class="sc-ti">Podpora S-aver</div><div class="sc-st ${on?'on':'off'}"><i></i>${on?'Online · odpovídáme do 5 minut':'Mimo pracovní dobu · odpovíme e-mailem'}</div></div>
    <button class="sc-ib" data-a="scmin" aria-label="Sbalit chat" data-tip="Sbalit">${ic('close')}</button></header>
   <div class="sc-log" id="sc-log" role="log" aria-live="polite">${scMsgs()}</div>
   <footer class="sc-f">${s.ctx&&pg?`<div class="sc-ctx">${ic('link','s16')}<span class="spacer">Připojíme odkaz na stránku <b>${esc(pg)}</b></span><button class="sc-ib s24" data-a="scctx" aria-label="Nepřipojovat odkaz" data-tip="Nepřipojovat">${ic('close','s16')}</button></div>`:''}${s.file?`<div class="sc-ctx">${ic('document','s16')}<span class="spacer">${esc(s.file)}</span><button class="sc-ib s24" data-a="scunfile" aria-label="Odebrat přílohu" data-tip="Odebrat">${ic('close','s16')}</button></div>`:''}
    <div class="sc-comp"><button class="sc-ib" data-a="scfile" aria-label="Přiložit soubor nebo snímek obrazovky" data-tip="Přiložit soubor">${ic('document-upload')}</button><textarea id="sc-in" rows="1" placeholder="Napište zprávu…" aria-label="Zpráva pro podporu"></textarea><button class="btn pri sc-send" data-a="scsend" aria-label="Odeslat" data-tip="Odeslat (Enter)">${ic('send')}</button></div>
    <div class="sc-note">Enter odešle, Shift + Enter nový řádek. Přepis chatu vám pošleme e-mailem.</div></footer></section>`;
  const inp=document.getElementById('sc-in');inp.value=draft;scGrow(inp);const log=document.getElementById('sc-log');log.scrollTop=log.scrollHeight;if(focus)inp.focus();}
const scGrow=t=>{t.style.height='auto';t.style.height=Math.min(t.scrollHeight,120)+'px';};
function scReply(){const s=scS();s.typing=true;scDraw();
  setTimeout(()=>{const s=scS();s.msgs.forEach(m=>{if(m.me)m.seen=true;});scDraw();},700);
  setTimeout(()=>{const s=scS();s.typing=false;const first=!s.msgs.some(m=>!m.me&&!m.sys);
    s.msgs.push({a:1,at:Date.now(),t:first?'Dobrý den, jsem Jana z podpory. Děkuji za zprávu, hned se na to podívám. Vidím, ze které stránky píšete, takže nemusíte nic dalšího popisovat.':'Rozumím. Pošlu vám odkaz na návod a zkontroluji to i u vás v účtu. Kdyby to nepomohlo, napište, prosím, sem.'});
    if(s.state==='min')s.unread=(s.unread||0)+1;save();scDraw();},2200);}
function scSend(text){const s=scS(),inp=document.getElementById('sc-in');const t=(text!=null?text:inp?inp.value:'').trim();if(!t&&!s.file){if(inp)inp.focus();return;}
  const pg=scPage(),m={me:1,at:Date.now(),t:t||'Posílám přílohu.'};if(s.ctx&&pg&&!s.msgs.some(x=>x.ctx===pg))m.ctx='Odkaz na stránku '+pg;if(s.file){m.f=s.file;s.file='';}
  s.msgs.push(m);if(inp)inp.value='';save();scDraw(true);scReply();}
ACT.scopen=()=>{const s=scS();s.state='open';s.unread=0;save();scDraw(true);};
ACT.scmin=()=>{scS().state='min';save();scDraw();};

ACT.scctx=()=>{scS().ctx=false;save();scDraw(true);};
ACT.scfile=()=>{scS().file='snimek-obrazovky.png · 240 kB';scDraw(true);};
ACT.scunfile=()=>{scS().file='';scDraw(true);};
ACT.scsend=()=>scSend();
ACT.sctopic=el=>scSend(el.dataset.t);
document.addEventListener('keydown',e=>{if(e.target.id!=='sc-in')return;if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();scSend();}else if(e.key==='Escape'){e.stopPropagation();ACT.scmin();}},true);
document.addEventListener('input',e=>{if(e.target.id==='sc-in')scGrow(e.target);});
// Obnovení po načtení / přepnutí uživatele (okno zůstává mezi stránkami, je mimo #app)
addEventListener('hashchange',()=>setTimeout(()=>{if(!ME){scDraw();return;}const s=scS();if(s.state==='open'){const c=document.querySelector('.sc-ctx b');if(c)c.textContent=scPage();else if(s.ctx&&scPage())scDraw();}else if(!document.querySelector('#sc .sc-fab'))scDraw();},60));
addEventListener('load',()=>setTimeout(()=>{if(typeof DB!=='undefined'&&ME){scS().typing=false;scDraw();}},300));
// Po každém překreslení (i po přepnutí uživatele) zajistit, že tlačítko chatu je na místě
{let lastMe;const _render=render;render=function(){_render.apply(this,arguments);if(ME!==lastMe||!document.querySelector('#sc>*')){lastMe=ME;if(ME)scS().typing=false;scDraw();}};}
