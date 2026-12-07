// Šablona faktury (A4) a odeslání e-mailem. Návrh 28. 11. 2026, jen v prototypu.
// Vzhled odpovídá S-averu (Poppins, teal, tmavě modrá, zaoblení 8 px, mřížka 8 px), ale bez loga a názvu S-aver:
// nahoře je logo dodavatele z Profilu organizace (dokud ho nenahraje, monogram z názvu firmy).
// Stejná šablona je náhled v detailu faktury, PDF (tisk do PDF) i příloha e-mailu.

const iQr=seed=>{let h=0;for(const ch of String(seed))h=(h*31+ch.charCodeAt(0))>>>0;const n=25,cells=[];
  const fin=(x,y)=>{for(let i=0;i<7;i++)for(let j=0;j<7;j++){const e=i===0||i===6||j===0||j===6||(i>1&&i<5&&j>1&&j<5);if(e)cells.push([x+i,y+j]);}};
  fin(0,0);fin(n-7,0);fin(0,n-7);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){if((x<8&&y<8)||(x>n-9&&y<8)||(x<8&&y>n-9))continue;h=(h*1103515245+12345)>>>0;if((h>>16)&1)cells.push([x,y]);}
  return `<svg viewBox="-2 -2 ${n+4} ${n+4}" width="96" height="96" aria-label="QR Platba"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/>${cells.map(([x,y])=>`<rect x="${x}" y="${y}" width="1" height="1"/>`).join('')}</svg>`;};
const iMono=name=>(String(name||'').replace(/s\.r\.o\.|a\.s\.|z\.s\./g,'').trim().split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('')||'—').toUpperCase();
const iNum=n=>String(n).replace('.',',');

// Částky na faktuře s haléři (zvyk českých faktur)
// 7. 12. 2026 jako ve Figmě (1688:143): celé koruny bez „,00“, haléře jen když částka není celá
const iKc=n=>{const v=Math.round(n*100)/100,d=v%1?2:0;return v.toLocaleString('cs-CZ',{minimumFractionDigits:d,maximumFractionDigits:d})+' Kč';};
// Šablona 1:1 podle Figmy 1660:55185 (29. 11. 2026). Rozměry, písmo a rozestupy odpovídají rámečku ve Figmě:
// A4 794 × 1123, okraje 48/48/32, mezi bloky 40. Linky jsou samostatné prvky se zaoblenými konci.
// Celkem k úhradě je na dvou řádcích (popisek, pod ním částka), aby se vešly i miliony.
// QR Platba ve vlastním sloupci vedle platebních údajů (výška bloku se nemění).
// Logo (monogram) před názvem dodavatele jen když ho klient zapne v Nastavení.
// 7. 12. 2026: podle Figmy 1688:2 a 1688:143. Každá strana je samostatný list A4 (794 × 1123) s hlavičkou a patičkou „Strana k / n“.
// Strana 1: dodavatel, odběratel, data a co nejvíc položek. Další strany: hlavička, znovu záhlaví tabulky a další položky.
// Součty a QR jsou na poslední straně a nikdy tam nezůstanou samy: když se nevejdou, přejdou s nimi aspoň 2 poslední položky.
function iTemplate(i){const o=orgS(),c=contact(i.contact),T=iTot(i),vr=i.vat!=null?i.vat:iVatRate();
  const addr=c&&((c.addresses||[]).find(a=>a.def)||(c.addresses||[])[0]||(c.city?{city:c.city}:null));const vs=i.no?i.no.replace(/\D/g,''):'—';
  const ln=a=>a.filter(Boolean).map(x=>`<div>${x}</div>`).join('');
  const party=(lab,name,lines,ids,ship)=>`<div class="ivp-party"><div class="ivp-lab">${lab}</div><div class="ivp-name">${name}</div><div>${ln(lines)}</div>${ids.some(Boolean)?`<div class="ivp-ids">${ln(ids)}</div>`:''}${ship?`<div class="ivp-ship"><span>Dodací adresa</span>${esc(ship)}</div>`:''}</div>`;
  const logo=pv('org','invLogo',false),note=pv('org','invNote','');
  const dates=[['Datum vystavení',i.issued],['Datum splatnosti',i.due],...(vr?[['DUZP',i.duzp||i.issued]]:[])];const pay=i.pay||'prevod',bank=pay==='prevod';
  // Položka: název tučně, text za pomlčkou jako popis pod ním (např. „Projekt – úkol“)
  const item=x=>{const k=x.d?-1:String(x.t).indexOf(' – ');const t=k>0?x.t.slice(0,k):x.t,sub=x.d||(k>0?x.t.slice(k+3):'');
    return `<tr><td><div class="ivp-it">${esc(t)}</div>${sub?`<div class="ivp-sub">${esc(sub)}</div>`:''}</td><td class="r">${iNum(x.q)} ${x.u}</td><td class="r">${iKc(x.p)}</td>${vr?`<td class="r">${x.vat!=null?x.vat:vr} %</td>`:''}<td class="r">${iKc(x.q*x.p)}</td></tr>`;};
  const row=(l,v)=>`<div class="ivp-row"><span>${l}</span><span>${v}</span></div>`;
  const head=`<header class="ivp-head"><div class="ivp-top"><div class="ivp-from">${logo?`<span class="ivp-mono">${esc(iMono(o.name))}</span>`:''}${esc(o.name||'')}</div><h2 class="ivp-no"><span class="ivp-nt">Faktura<span>${esc(i.no||'(koncept)')}</span></span>${vr?'<small>daňový doklad</small>':''}</h2></div><div class="ivp-rule"></div></header>`;
  const top=`<section class="ivp-parties">${party('Dodavatel',esc(o.name||''),[esc(o.street||''),esc(((o.zip||'')+' '+(o.city||'')).trim())],[o.ico?'IČO: '+esc(o.ico):'',o.dic?'DIČ: '+esc(o.dic):''])}
    ${party('Odběratel',c?esc(c.name):'—',[addr?esc(addr.street||''):'',addr?esc(((addr.zip||'')+' '+(addr.city||'')).trim()):''],[c&&c.ico?'IČO: '+esc(c.ico):'',c&&c.dic?'DIČ: '+esc(c.dic):''],i.ship)}</section>
  <section class="ivp-dates">${(()=>{const cell=([l,v])=>`<div class="ivp-date"><div class="ivp-dl">${l}</div><div class="ivp-dv">${v}</div></div>`;
    // Povinné a doporučené údaje (6. 12. 2026): data, forma úhrady, u převodu účet a VS, číslo objednávky když je vyplněné
    const d=dates.map(([l,x])=>[l,x?fmt(x):'—']),p=[['Forma úhrady',I_PAY[pay]||I_PAY.prevod],...(bank?[['Číslo účtu',esc(pv('org','invBank','2900123456/2010'))],['Variabilní symbol',vs]]:[])],ord=i.ord?['Číslo objednávky',esc(i.ord)]:null;
    let placed=false;if(ord&&d.length<3){d.push(ord);placed=true;}else if(ord&&p.length<3){p.push(ord);placed=true;}const pad=a=>{while(a.length%3)a.push(['','']);return a;};
    return [...pad(d),...pad(p),...(ord&&!placed?pad([ord]):[])].map(cell).join('');})()}</section>`;
  const thead=`<thead><tr><th>Položka</th><th class="r">Množství</th><th class="r">Cena / MJ</th>${vr?'<th class="r">DPH</th>':''}<th class="r">Celkem${vr?' bez DPH':''}</th></tr></thead>`;
  const rows=i.items.map(item),table=r=>`<table class="ivp-items">${thead}<tbody>${r.join('')}</tbody></table>`;
  const sums=`<section class="ivp-pay">${bank?`<figure class="ivp-qr" aria-label="QR Platba">${iQr(vs+T.total)}</figure><i class="ivp-sep"></i>`:''}
    <div class="ivp-sum">${vr?(T.rates.length>1?T.rates.map(x=>row(`Základ daně ${x.r} %`,iKc(x.base))+row(`DPH ${x.r} %`,iKc(x.vat))).join(''):row('Základ daně',iKc(T.base))+row(`DPH ${T.rates[0]?T.rates[0].r:vr} %`,iKc(T.vat)))+'<i class="ivp-hline"></i>':''}<div class="ivp-grand"><span>Celkem k úhradě</span><b>${iKc(T.total)}</b></div></div></section>${note?`<p class="ivp-note">${esc(note)}</p>`:''}`;
  const foot=(k,n)=>`<footer class="ivp-foot"><i class="ivp-hline"></i><div class="ivp-ft"><span>${esc(o.name||'')}${o.ico?'  ·  IČO '+esc(o.ico):''}</span><span>${vr?'Daňový doklad':'Nejsme plátci DPH'}  ·  Strana ${k} / ${n}</span></div></footer>`;
  const page=(k,n,r,last)=>`<article class="ivp${k>1?' ivp-cont':''}" aria-label="Faktura ${esc(iNo(i))}, strana ${k} z ${n}"><div class="ivp-main">${head}<div class="ivp-body">${k===1?top:''}${r.length?table(r):''}${last?sums:''}</div></div>${foot(k,n)}</article>`;
  const P=iSplit(page(1,1,rows,true),rows.length);
  return `<div class="ivp-doc" data-pages="${P.length}">${P.map((p,k)=>page(k+1,P.length,rows.slice(p[0],p[1]),k===P.length-1)).join('')}</div>`;}
// Rozdělení na strany podle skutečně změřených výšek (dlouhý název položky se zalomí a zabere víc místa)
const IVP_H=1123,IVP_PAD=48+32,IVP_GAP=32,IVP_BGAP=24;
function iSplit(html,n){if(!n||!document.body)return [[0,n]];
  const pr=document.createElement('div');pr.className='ivp-probe';pr.innerHTML=html;document.body.appendChild(pr);
  const h=sel=>{const e=pr.querySelector(sel);return e?e.getBoundingClientRect().height:0;};
  const hHead=h('.ivp-head'),hTop=h('.ivp-parties')+IVP_BGAP+h('.ivp-dates'),hTh=h('.ivp-items thead'),hFoot=h('.ivp-foot');
  const rh=[...pr.querySelectorAll('.ivp-items tbody tr')].map(r=>r.getBoundingClientRect().height);
  const note=pr.querySelector('.ivp-note');const hSum=h('.ivp-pay')+(note?IVP_BGAP+note.getBoundingClientRect().height:0);pr.remove();
  const avail=IVP_H-IVP_PAD-hFoot-IVP_GAP-1;
  const pageH=(first,a,b,last)=>{const bl=[];if(first)bl.push(hTop);if(b>a)bl.push(hTh+rh.slice(a,b).reduce((x,y)=>x+y,0));if(last)bl.push(hSum);return hHead+IVP_GAP+bl.reduce((x,y)=>x+y,0)+IVP_BGAP*Math.max(0,bl.length-1);};
  const P=[];let a=0;
  while(P.length<50){const first=!P.length;
    if(pageH(first,a,n,true)<=avail){P.push([a,n]);break;}
    let b=a;while(b<n&&pageH(first,a,b+1,false)<=avail)b++;
    if(b===a)b=Math.min(n,a+1);
    if(n-b<2&&n-a>2)b=n-2;else if(n-b<2)b=Math.max(a+(first?0:1),n-2);
    P.push([a,b]);a=b;}
  return P;}

// PDF: tisk jen šablony (v prohlížeči „Uložit jako PDF“)
// Tiskne se samostatná kopie faktury (všechny strany), nic jiného ze stránky
ACT.ipdf=el=>{const i=inv(el.dataset.id);let r=document.getElementById('iv-print');if(!r){r=document.createElement('div');r.id='iv-print';document.body.appendChild(r);}r.innerHTML=iTemplate(i);document.body.classList.add('iv-printing');toast(`Faktura ${i.no}: v okně tisku zvolte „Uložit jako PDF“`);setTimeout(()=>{try{window.print();}catch(e){}document.body.classList.remove('iv-printing');r.innerHTML='';},50);};

// ---------- Odeslání e-mailem ----------
const I_MAIL_DEF=`Dobrý den,\n\nv příloze posíláme fakturu {cislo} na částku {castka} se splatností {splatnost}.\nPlatbu prosím pošlete na účet {ucet}, variabilní symbol {vs}. Rychlejší je naskenovat QR kód na faktuře.\n\nDěkujeme a přejeme hezký den\n{jmeno}\n{firma}`;
const iMailText=i=>{const o=orgS(),T=iTot(i),u=user(i.by)||me();return (pv('org','invMail','')||I_MAIL_DEF)
  .replace(/\{cislo\}/g,i.no).replace(/\{castka\}/g,bKc(T.total)).replace(/\{splatnost\}/g,fmt(i.due)).replace(/\{ucet\}/g,pv('org','invBank','2900123456/2010')).replace(/\{vs\}/g,i.no.replace(/\D/g,'')).replace(/\{jmeno\}/g,u?u.name:'').replace(/\{firma\}/g,o.name||'');};
function iSendDlg(i,fresh){const c=contact(i.contact),o=orgS(),re=!!i.sent;
  modal(`<h2>${re?'Odeslat fakturu znovu':'Odeslat fakturu'}</h2>${fresh?`<p class="small mute" style="margin-top:8px">Faktura ${esc(i.no)} je vystavená. Můžete ji hned poslat odběrateli.</p>`:''}<div class="stack" style="margin-top:16px">
    <div class="field"><label for="im-to">Komu *</label><input class="inp" id="im-to" type="email" value="${esc(i.sentTo||(c&&c.email)||'')}" placeholder="e-mail odběratele"><div class="err-t" id="im-e"></div></div>
    <div class="field"><label for="im-cc">Kopie</label><input class="inp" id="im-cc" type="email" value="${esc(pv('org','invCc',''))}" placeholder="např. účetní"></div>
    <div class="field"><label for="im-s">Předmět</label><input class="inp" id="im-s" value="Faktura ${esc(i.no)} – ${esc(o.name||'')}"></div>
    <div class="field"><label for="im-t">Zpráva</label><textarea class="inp" id="im-t" rows="9">${esc(iMailText(i))}</textarea></div>
    <div class="row iv-att">${ic('document','s16')}<span class="spacer">${esc(i.no)}.pdf</span><span class="small mute">Příloha</span></div>
    <label class="row"><input type="checkbox" class="cb" id="im-isdoc" ${pv('org','invIsdoc',true)?'checked':''}><span>Přiložit i ISDOC<span class="small mute" style="display:block">Strojově čitelná faktura, odběratel si ji načte do účetnictví.</span></span></label></div>
  <p class="small mute" style="margin-top:16px">${ic('info-circle','s16')} Prototyp nic neodesílá. Ukáže, co by odešlo, a zapíše to do průběhu faktury.</p><div class="ft"><button class="btn" data-close>${fresh?'Odeslat později':'Zrušit'}</button><button class="btn pri" id="im-ok">${ic('sms','s16')}Odeslat</button></div>`);
  document.getElementById('im-ok').onclick=()=>{const to=document.getElementById('im-to').value.trim();if(!/^\S+@\S+\.\S+$/.test(to)){document.getElementById('im-e').textContent='Zadejte e-mail odběratele.';return;}
    i.sent=TODAY;i.sentTo=to;i.mail={to,cc:document.getElementById('im-cc').value.trim(),subj:document.getElementById('im-s').value,text:document.getElementById('im-t').value,att:[i.no+'.pdf',...(document.getElementById('im-isdoc').checked?[i.no+'.isdoc']:[])]};(i.log=i.log||[]).push([TODAY,`Odesláno e-mailem na ${to}`]);save();closeLayer();toast(`Faktura ${i.no} by teď odešla na ${to} (simulace). Najdete ji v průběhu faktury.`);render();};}

// Nastavení > Vydané faktury: vzhled faktury a e-mail s fakturou
{const base=SBODY.faktury;SBODY.faktury=()=>base()
  +sCard('Vzhled faktury',`${swRow('org','invLogo','Logo před názvem firmy na faktuře','Vypnuto: nahoře jen název firmy. Logo se bere z Profilu organizace.',false)}<div class="grid g2" style="margin-top:16px">${sInp('org','invNote','Text na faktuře','','text','Např. zápis v obchodním rejstříku nebo poděkování. Na faktuře je pod součty, na poslední straně. Nevyplněno: nic.')}</div>`)
  +sCard('E-mail s fakturou',`<div class="grid g2">${sInp('org','invCc','Posílat kopii na','','email','Např. účetní.')}</div><div class="field" style="margin-top:16px"><label for="s-invMail">Text e-mailu</label><textarea class="inp" id="s-invMail" rows="9" data-a="sset" data-on="change" data-s="org" data-k="invMail">${esc(pv('org','invMail','')||I_MAIL_DEF)}</textarea><div class="small mute set-hint">Doplní se: {cislo}, {castka}, {splatnost}, {ucet}, {vs}, {jmeno}, {firma}.</div></div><div class="field" style="margin-top:16px"><label for="s-invRemindText">Text upomínky</label><textarea class="inp" id="s-invRemindText" rows="8" data-a="sset" data-on="change" data-s="org" data-k="invRemindText">${esc(pv('org','invRemindText','')||I_REMIND_DEF)}</textarea></div>${swRow('org','invIsdoc','Přikládat ISDOC','Strojově čitelná faktura pro účetnictví odběratele.',true)}`);}

// ---------- Náhled faktury: celá faktura přes celou obrazovku ----------
// Ze seznamu faktur (ikona oka, menu), z detailu (klik na fakturu), z okna Vyfakturovat a ze stránky Nová faktura.
function iPreview(i,opt={}){const st=i.id?iSt(i):'draft';
  const acts=opt.back?`<button class="btn" id="pv-back">${ic('arrow-left-2','s16')}Zpět</button>`
    :`${st!=='draft'?`<button class="btn" data-a="ipdf" data-id="${i.id}">${ic('document-download','s16')}PDF</button>`:''}${st==='send'?`<button class="btn" data-a="iact" data-v="send" data-id="${i.id}">${ic('sms','s16')}Odeslat</button>`:''}${location.hash!=='#/faktura/'+i.id?`<button class="btn" id="pv-open">Detail faktury</button>`:''}`;
  layer().innerHTML=`<div class="ivv" role="dialog" aria-modal="true" aria-label="Náhled faktury"><div class="ivv-bar"><b class="spacer">${i.no?'Faktura '+esc(i.no):'Náhled faktury'}${i.no?'':'<span class="small" style="font-weight:400;opacity:.72;margin-left:8px">číslo dostane při vystavení</span>'}</b>${acts}<button class="ivv-x" data-close aria-label="Zavřít">${ic('close-circle','s20')}</button></div><div class="ivv-body">${iTemplate(i)}</div></div>`;
  const b=document.getElementById('pv-back');if(b)b.onclick=opt.back;
  const o=document.getElementById('pv-open');if(o)o.onclick=()=>{closeLayer();go('#/faktura/'+i.id);};
  document.querySelectorAll('.ivv [data-close]').forEach(x=>x.onclick=()=>closeLayer());}
ACT.iprev=el=>iPreview(inv(el.dataset.id));
// Dočasná faktura pro náhled před vystavením
const iTmp=(c,items,dueDays)=>({no:'',contact:c,items,issued:TODAY,due:addDays(TODAY,+dueDays||14),by:ME,state:'draft'});


// ---------- Průběh faktury: co se stalo a co se stane automaticky ----------
// Prototyp nic neodesílá, ale ukazuje všechno, co by systém udělal: odeslání, upozornění, upomínky, zastavení po úhradě.
const I_REMIND_DEF=`Dobrý den,\n\nrádi bychom připomněli fakturu {cislo} na částku {castka}, která byla splatná {splatnost}. Pokud jste ji už uhradili, děkujeme a tento e-mail prosím ignorujte.\n\nPlatbu pošlete na účet {ucet}, variabilní symbol {vs}.\n\nDěkujeme\n{jmeno}\n{firma}`;
function iFlowCard(i){const st=iSt(i);if(st==='draft')return '';const c=contact(i.contact),rem=pv('org','invRemind',false),rd=+pv('org','invRemindDays',7),nl=pv('org','invNotifyLate',true),u=user(i.by);
  const S=[];const add=(d,t,k,act)=>S.push({d,t,k,act});
  add(i.issued,`Vystaveno${u?' · '+esc(u.name):''}`,'done');
  if(i.sent)add(i.sent,`Odesláno e-mailem na ${esc(i.sentTo||(c&&c.email)||'odběratele')} · ${(i.mail&&i.mail.att||[i.no+'.pdf']).join(', ')}`,'done',`<button class="btn-link" data-a="imailpv" data-id="${i.id}" data-v="inv">Zobrazit e-mail</button>`);
  else add('',`Čeká na odeslání. Odběratel o faktuře zatím neví.`,'todo',`<button class="btn-link" data-a="iact" data-v="send" data-id="${i.id}">Odeslat</button>`);
  if(i.state==='storno'){add('','Stornováno. Upomínky ani upozornění se neposílají a čas z faktury je znovu k fakturaci.','off');}
  else if(i.paid){add(i.paid,'Uhrazeno. Upomínky a upozornění se zastavily.','done');}
  else{add(i.due,'Splatnost',i.due<=TODAY?'done':'plan');
    if(nl){const d=addDays(i.due,1);add(d,'Upozornění v notifikacích pro toho, kdo fakturu vystavil, že není uhrazená',d<=TODAY?'done':'plan');}
    const rdt=addDays(i.due,rd);
    if(rem)add(rdt,`Automatická upomínka odběrateli (${rd} dní po splatnosti)`,rdt<=TODAY&&i.sent?'done':'plan',`<button class="btn-link" data-a="imailpv" data-id="${i.id}" data-v="rem">${rdt<=TODAY&&i.sent?'Zobrazit e-mail':'Ukázat e-mail'}</button>`);
    else add('','Automatické upomínky jsou vypnuté.','off',isAdmin()?'<a class="btn-link" href="#/nastaveni/faktury">Zapnout</a>':'');}
  if(i.remind)add(i.remind,'Ručně poslaná upomínka','done',`<button class="btn-link" data-a="imailpv" data-id="${i.id}" data-v="rem">Zobrazit e-mail</button>`);
  const ICN={done:['tick-circle','grn'],plan:['clock','tea'],todo:['danger','amb'],off:['minus','mute']};
  S.sort((a,b)=>(a.d||'9999').localeCompare(b.d||'9999'));
  return `<section class="card"><div class="card-head"><h3 class="sec-t" style="margin:0">Průběh</h3><div class="r small mute">Prototyp nic neodesílá, jen ukazuje, co se děje.</div></div><ol class="iv-flow">${S.map(x=>`<li class="${x.k}"><span class="iv-fi ${ICN[x.k][1]}">${ic(ICN[x.k][0],'s16')}</span><span class="iv-fd small mute">${x.d?fmt(x.d):''}</span><span class="spacer">${x.t}${x.k==='plan'?' <span class="small mute">· naplánováno</span>':''}</span>${x.act||''}</li>`).join('')}</ol></section>`;}
ACT.imailpv=el=>{const i=inv(el.dataset.id),rem=el.dataset.v==='rem',c=contact(i.contact),o=orgS(),T=iTot(i),u=user(i.by)||me();
  const fill=t=>t.replace(/\{cislo\}/g,i.no).replace(/\{castka\}/g,bKc(T.total)).replace(/\{splatnost\}/g,fmt(i.due)).replace(/\{ucet\}/g,pv('org','invBank','2900123456/2010')).replace(/\{vs\}/g,i.no.replace(/\D/g,'')).replace(/\{jmeno\}/g,u?u.name:'').replace(/\{firma\}/g,o.name||'');
  const m=rem?{to:i.sentTo||(c&&c.email)||'',cc:'',subj:`Upomínka: faktura ${i.no} – ${o.name||''}`,text:fill(pv('org','invRemindText','')||I_REMIND_DEF),att:[i.no+'.pdf']}:(i.mail||{to:i.sentTo||(c&&c.email)||'',cc:'',subj:`Faktura ${i.no} – ${o.name||''}`,text:iMailText(i),att:[i.no+'.pdf']});
  modal(`<h2>${rem?'Upomínka':'Odeslaný e-mail'}</h2><p class="small mute" style="margin-top:8px">Takhle e-mail uvidí odběratel. V prototypu se nic neodesílá.</p><div class="iv-mail"><div><span class="mute">Od:</span> ${esc(o.name||'')} &lt;${esc(o.mail||'')}&gt;</div><div><span class="mute">Komu:</span> ${esc(m.to)}</div>${m.cc?`<div><span class="mute">Kopie:</span> ${esc(m.cc)}</div>`:''}<div><span class="mute">Předmět:</span> <b>${esc(m.subj)}</b></div><pre>${esc(m.text)}</pre><div class="row" style="gap:8px;flex-wrap:wrap">${m.att.map(a=>`<span class="iv-att row">${ic('document','s16')}${esc(a)}</span>`).join('')}</div></div><div class="ft"><button class="btn pri" data-close>Zavřít</button></div>`);};
