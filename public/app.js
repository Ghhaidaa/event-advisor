{
'use strict';
/* ================= أدوات صغيرة ================= */
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n||0).toLocaleString('en-US');
const LI='⁦',PI='⁩';
const pc=v=>(v==null||!isFinite(v))?'—':LI+Math.round(v*100)+'%'+PI;
const pn=n=>LI+n+'%'+PI;
const ASP=EA.ASPECTS,AK=EA.AKEYS,PLAT=EA.PLAT;
const rAr=n=>n===0?'لا آراء':n===1?'رأي واحد':n===2?'رأيان':n<=10?n+' آراء':fmt(n)+' رأيًا';
const mAr=n=>n===0?'لا مواد':n===1?'مادة واحدة':n===2?'مادتان':n<=10?n+' مواد':fmt(n)+' مادة';
const srcAr=n=>n===1?'مصدر واحد':n===2?'مصدرين':n<=10?n+' مصادر':fmt(n)+' مصدرًا';
const plabel=id=>id==='all'?'كل الفترات':String(id).replace(/^\d+\s*·\s*/,'');
const isEn=t=>(String(t).match(/[A-Za-z]/g)||[]).length>(String(t).match(/[؀-ۿ]/g)||[]).length;
const today=()=>new Date().toISOString().slice(0,10);
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const MON=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const dAr=s=>{if(!s)return '—';const p=s.split('-').map(Number);return p[2]+' '+MON[p[1]-1]+' '+p[0]};
const chip=(t,c)=>'<span class="chip'+(c?' '+c:'')+'">'+esc(t)+'</span>';
const opt=(v,l,cur)=>'<option value="'+esc(v)+'"'+(v===cur?' selected':'')+'>'+esc(l)+'</option>';
const areaName=id=>(EA.AREAS.find(a=>a.id===id)||{}).name||id;
const SENT={pos:'إيجابي',neu:'محايد',neg:'سلبي'};
const LSRC={rules:'تصنيف بالقواعد',ai:'تصنيف بالذكاء الاصطناعي',manual:'مراجعة يدوية'};
const KIND={review:'تقييم',comment:'تعليق',caption:'عنوان أو نص منشور'};
const WARN='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2 21h20L12 3z" fill="currentColor"/><rect x="11" y="9" width="2" height="6" fill="#fff"/><rect x="11" y="16.5" width="2" height="2" fill="#fff"/></svg>';
let toastT;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),4500)}

/* ================= الحالة ================= */
const KEY='event-advisor-v2';
const NAMES0=['بوليفارد وورلد','بوليفارد ورلد','بوليفارد وورد','البوليفارد','Boulevard World','Blvd World','BLVD World','BlvdWorld','Bolevard World'];
function newEvent(name,names,builtin){return {name,names:names&&names.length?names:[name],excl:builtin?['Boulevard City','Boulevard Runway','بوليفارد سيتي','بوليفارد رنواي']:[],builtin:!!builtin,useBuiltin:!!builtin,rows:[],sources:[],plan:[],ov:{},ai:{},status:'live',lastUpload:null,profile:builtin?{location:'الرياض',mapsUrl:'',hashtags:'#بوليفارد_وورلد، #BoulevardWorld',x:'',tiktok:'blvdworldsa',from:'',to:''}:{location:'',mapsUrl:'',hashtags:'',x:'',tiktok:'',from:'',to:''},syncs:[],tests:{}}}
const UI0={tab:'home',period:'all',plat:'all',area:'all',origin:'all'};
let S={cur:'blvd',events:{blvd:newEvent('بوليفارد وورلد',NAMES0,true)},ui:Object.assign({},UI0)};
try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j&&j.events&&j.events[j.cur]){S=j;S.ui=Object.assign({},UI0,S.ui||{})}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('تعذّر الحفظ في المتصفح.')}}
const E=()=>S.events[S.cur];
const mode=()=>E().status==='ended'?'ended':'live';
let BROWS=null;
function builtinRows(){
 if(BROWS)return BROWS;
 const P=n=>n+' · '+DATA.periods[n];
 BROWS=DATA.G.map((g,i)=>({id:'g'+i,text:g[2],platform:'gmaps',period:P(g[0]),stars:g[1]||null,kind:'review',date:null,origin:'historical',
  off:g[3]==='x'?'نص لا يخص الفعالية (مكان آخر أو كلام غير متعلق)':null,mistap:g[3]==='m',builtin:true}))
  .concat(DATA.S.map((s,i)=>({id:'s'+i,text:s[2],platform:s[0],url:s[1],date:s[3],official:!!s[4],period:P(s[5]),kind:'caption',builtin:true,origin:'historical'})));
 return BROWS;
}
const demo=()=>E().builtin&&E().useBuiltin;
const rowsAll=()=>(demo()?builtinRows():[]).concat(E().rows);
const rows=()=>{const r=rowsAll(),o=S.ui.origin||'all';return o==='all'?r:r.filter(x=>o==='live'?x.origin==='live':x.origin!=='live')};

let B={items:[],log:{}},V=null,SAMPLE=null,DL=null,AIRUN=null;
function compute(){
 const e=E();B=EA.build(rows(),{names:e.names,excl:e.excl},{ov:e.ov,ai:e.ai});
 const ps=EA.periods(B.items);
 if(S.ui.period!=='all'&&!ps.includes(S.ui.period))S.ui.period='all';
 if(S.ui.plat!=='all'&&!B.items.some(i=>i.platform===S.ui.plat))S.ui.plat='all';
 if(S.ui.area!=='all'&&!B.items.some(i=>i.areas.includes(S.ui.area)))S.ui.area='all';
 V=EA.analyze(B.items,S.ui);V.periods=ps;
}

/* ================= الأدلة (أمثلة من الزوار) ================= */
let EVR={},evN=0,D=null,EDIT=null;
function evBtn(title,fn,label){const k='e'+(++evN);EVR[k]={title,fn};return '<button class="btn sm" type="button" data-act="ev" data-k="'+k+'">'+esc(label||'أمثلة من الزوار')+'</button>'}
const aspFn=(a,p)=>i=>EA.isOp(i)&&i.aspects.some(x=>x.a===a&&x.p===p);
function quote(t,n){const s=String(t).replace(/\s+/g,' ');const c=n&&s.length>n?s.slice(0,n)+'…':s;return '<span class="quote'+(isEn(c)?' en':'')+'">'+esc(c)+'</span>'}
function pick(fn,n){const seen=new Set(),out=[];for(const i of V.scope.filter(fn).sort((a,b)=>(b.text.length>60)-(a.text.length>60))){if(seen.has(i.clipId))continue;seen.add(i.clipId);out.push(i);if(out.length>=n)break}return out}

/* ================= نصوص مشتركة ================= */
function trendTxt(a){
 const t=V.trend[a];if(!t||S.ui.period!=='all')return '';
 const l=plabel(t.last),p=plabel(t.prev);
 return t.flag==='worse'?'وزادت الشكوى منها في «'+l+'» مقارنة بـ«'+p+'».':t.flag==='better'?'وقلّت الشكوى منها في «'+l+'» مقارنة بـ«'+p+'».':'ونسبتها في «'+l+'» قريبة من «'+p+'».';
}
function trendChip(a){const t=V.trend[a];if(!t||S.ui.period!=='all'||t.flag==='same')return '';return t.flag==='worse'?chip('زادت مؤخرًا','bad'):chip('قلّت مؤخرًا','ok')}
const prioChip=r=>chip(mode()==='live'?r.prio:(r.prio==='عاجل'?'أولوية عالية':r.prio==='مهم'?'أولوية متوسطة':'تحسين'),r.prio==='عاجل'?'bad':r.prio==='مهم'?'warn':'');
const confChip=r=>chip('الثقة: '+r.conf,r.conf==='قوية'?'ok':r.conf==='متوسطة'?'warn':'');
function whenTxt(r){
 if(mode()==='live')return r.prio==='عاجل'?'خلال ٣ أيام':r.prio==='مهم'?'خلال أسبوع':'خلال أسبوعين';
 return r.ease>=3?'قبل الافتتاح بشهر':r.ease===2?'قبل الافتتاح بشهرين':'ابدؤوا مبكرًا (يحتاج الشركاء)';
}
const actTxt=r=>mode()==='live'?r.now:r.next;
function happened(r){return pc(r.share)+' من آراء الزوار اشتكت من «'+r.label+'» ('+r.n+' من '+r.N+')، من '+srcAr(r.src)+'. '+trendTxt(r.a)+(r.area?' أكثر منطقة تتكرر فيها: '+areaName(r.area.id)+'.':'')}
function kpiTxt(r){return 'نسبة الشكوى من «'+r.label+'» تنزل من '+pn(r.base)+' إلى أقل من '+pn(r.target)+'. '+(mode()==='live'?'ارفعوا بيانات جديدة بعد ٧ أيام من التنفيذ ونقيس الفرق.':'قارنوها بنفس الفترة في الموسم القادم.')}
function headline(){
 const c=V.cur,s=c.sent,top=V.issues[0];
 if(!c.N)return {h:'ما فيه آراء كافية في هذا النطاق.',s:'غيّروا الفترة أو المصدر، أو أضيفوا بيانات.'};
 let h=pc(s.n?s.pos/s.n:0)+' من آراء الزوار إيجابية';
 if(top)h+='، وأكثر ما يزعجهم «'+ASP[top.a].label+'»';
 let sub=V.alerts.length?'وفيه '+(V.alerts.length===1?'تنبيه واحد':V.alerts.length===2?'تنبيهان':V.alerts.length+' تنبيهات')+' عن السلامة أو الحيوانات يحتاج تصرّفًا فوريًا.':(top?trendTxt(top.a).replace(/^و/,''):'');
 if(c.N<30)sub+=(sub?' ':'')+'العينة صغيرة ('+rAr(c.N)+')، فاعتبروها اتجاهًا مبدئيًا.';
 return {h,s:sub};
}
function platNote(){
 const cap=V.plats.filter(x=>x.captions>0);
 return cap.length?'منشورات '+cap.map(x=>PLAT[x.p]).join(' و')+' هنا عناوين ونصوص منشورات (كثير منها من صنّاع محتوى وإعلام)، وليست تعليقات الزوار. اجمعوا التعليقات تحت المنشورات لقراءة أدق.':'المشاعر في قوقل ماب من النجوم حين تتوفر، وإلا من النص.';
}
/* ================= الهوية: الشعار والنجمة والأيقونات ================= */
const SPK='M12 0C12.9 7.6 16.4 11.1 24 12C16.4 12.9 12.9 16.4 12 24C11.1 16.4 7.6 12.9 0 12C7.6 11.1 11.1 7.6 12 0Z';
const BUBBLE='M8 6h28a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H18l-8 7v-7H8a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z';
function spark(s,c){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" aria-hidden="true"><path d="'+SPK+'" fill="'+(c||'#FFBC42')+'"/></svg>'}
function logo(s,bg,cls){return '<svg'+(cls?' class="'+cls+'"':'')+' width="'+s+'" height="'+s+'" viewBox="0 0 48 48" aria-hidden="true"><path d="'+BUBBLE+'" fill="'+(bg||'#6945F5')+'"/><rect x="12" y="23" width="5" height="8" rx="2.5" fill="#fff"/><rect x="20" y="18" width="5" height="13" rx="2.5" fill="#fff"/><rect x="28" y="13" width="5" height="18" rx="2.5" fill="#fff"/><path transform="translate(37 0) scale(.46)" d="'+SPK+'" fill="#FFBC42"/></svg>'}
const MI={what:'<svg width="13" height="13" viewBox="0 0 48 48" aria-hidden="true"><path d="'+BUBBLE+'" fill="#777487"/></svg>',why:'<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="13" width="4" height="8" rx="2" fill="#777487"/><rect x="10" y="8" width="4" height="13" rx="2" fill="#777487"/><rect x="17" y="3" width="4" height="18" rx="2" fill="#777487"/></svg>',doo:spark(13,'#E0A020')};
const think=s=>logo(s,'#6945F5','think');
const DECO='<svg class="deco" viewBox="0 0 1200 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#EDE9F8" stroke-width="2"><path transform="translate(-60 380) scale(6)" d="'+BUBBLE+'"/><path transform="translate(1040 -70) scale(4)" d="'+BUBBLE+'"/></g><g fill="#F3F0FB"><rect x="70" y="520" width="26" height="60" rx="13"/><rect x="110" y="480" width="26" height="100" rx="13"/><rect x="150" y="440" width="26" height="140" rx="13"/></g><path transform="translate(560 40) scale(.9)" d="'+SPK+'" fill="#FFE7B8"/><path transform="translate(1110 560) scale(1.3)" d="'+SPK+'" fill="#FFE7B8"/></svg>';
const IC={
 bubble:c=>'<svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true"><path d="'+BUBBLE+'" fill="'+c+'"/><circle cx="14" cy="21" r="3" fill="#fff"/><circle cx="22" cy="21" r="3" fill="#fff"/><circle cx="30" cy="21" r="3" fill="#fff"/></svg>',
 bars:c=>'<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="13" width="4" height="8" rx="2" fill="'+c+'"/><rect x="10" y="8" width="4" height="13" rx="2" fill="'+c+'"/><rect x="17" y="3" width="4" height="18" rx="2" fill="'+c+'"/></svg>',
 filter:c=>'<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18l-7 8v6l-4 2v-8z" fill="'+c+'"/></svg>',
 spark:c=>spark(24,c),
 warn:c=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 1 21h22L12 2z" fill="'+c+'"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#fff"/><rect x="11" y="16.5" width="2" height="2" rx="1" fill="#fff"/></svg>'
};

/* ================= الرأس: الشعار، الأزرار، رحلة التحليل ================= */
const VIEWS={home:'home',data:'data',results:'results',decisions:'decisions',acc:'accuracy'};
function hashToView(){const h=(location.hash||'').slice(1);for(const k in VIEWS)if(VIEWS[k]===h)return k;return null}
function go(v){if(!VIEWS[v])v='home';S.ui.tab=v;save();try{history.replaceState(null,'','#'+VIEWS[v])}catch(e){}render();window.scrollTo({top:0})}
function renderShell(){
 const t=S.ui.tab,m=mode(),has=B.items.length>0;
 $('topAct').innerHTML=t==='home'
  ?'<span class="evchip"><i class="dot'+(m==='ended'?' end':'')+'"></i>'+esc(E().name)+'</span><button class="btn pri sm" type="button" data-act="go" data-v="'+(has?'results':'data')+'">ادخلوا مساحة العمل</button>'
  :'<span class="evchip" title="'+(m==='live'?'الفعالية قائمة':'الفعالية انتهت')+'"><i class="dot'+(m==='ended'?' end':'')+'"></i>'+esc(E().name)+' · '+(m==='live'?'قائمة':'انتهت')+'</span>'+(has?'<button class="btn sm" type="button" data-act="report">التقرير PDF</button>':'');
 const stops=[['data','١','صوت الزائر','البيانات'],['results','٢','الأنماط','النتائج'],['decisions','٣','القرار','وش نسوي']];
 $('rail').style.display=t==='home'?'none':'';
 $('rail').innerHTML=stops.map((s,i)=>(i?'<span class="link" aria-hidden="true"></span>':'')+'<button type="button" class="stop'+(t===s[0]?' on':'')+((s[0]==='data'&&has&&t!=='data')?' done':'')+'" data-act="go" data-v="'+s[0]+'"'+(t===s[0]?' aria-current="page"':'')+'><span class="n">'+s[1]+'</span><span><b>'+s[2]+'</b><small>'+s[3]+'</small></span></button>').join('')+
  '<button type="button" class="stop extra'+(t==='acc'?' on':'')+'" data-act="go" data-v="acc"'+(t==='acc'?' aria-current="page"':'')+'><span class="n">'+spark(14,t==='acc'?'#fff':'#9A6A00')+'</span><span><b>الدقة والذكاء</b><small>تحقّقوا من التصنيف</small></span></button>';
 for(const k in VIEWS)$('v-'+k).classList.toggle('on',k===t);
 const showF=(t==='results'||t==='decisions')&&has;
 $('filters').style.display=showF?'':'none';
 if(showF){
  const hv=new Set(B.items.map(i=>i.platform));
  $('filters').innerHTML='<label class="fld">الفترة<select id="fP">'+['all'].concat(V.periods).map(p=>opt(p,plabel(p),S.ui.period)).join('')+'</select></label>'+
   '<label class="fld">المصدر<select id="fS">'+opt('all','كل المصادر',S.ui.plat)+EA.PLATS.filter(p=>hv.has(p)).map(p=>opt(p,PLAT[p],S.ui.plat)).join('')+'</select></label>'+
   '<label class="fld">المنطقة<select id="fA">'+opt('all','كل المناطق',S.ui.area)+EA.AREAS.filter(a=>B.items.some(i=>i.areas.includes(a.id))).map(a=>opt(a.id,a.name,S.ui.area)).join('')+'</select></label>'+
   (rowsAll().some(r=>r.origin==='live')&&rowsAll().some(r=>r.origin!=='live')?'<label class="fld">البيانات<select id="fO">'+opt('all','الكل',S.ui.origin||'all')+opt('live','المسحوبة تلقائيًا',S.ui.origin)+opt('hist','التاريخية واليدوية',S.ui.origin)+'</select></label>':'')+
   ((S.ui.period!=='all'||S.ui.plat!=='all'||S.ui.area!=='all'||(S.ui.origin||'all')!=='all')?'<button class="btn sm" type="button" data-act="clearF">إلغاء الفلاتر</button>':'');
 }
 const due=E().plan.filter(p=>p.status==='done'&&p.doneAt&&days(p.doneAt,today())>=7&&(!E().lastUpload||E().lastUpload<=p.doneAt));
 $('reminder').innerHTML=t!=='home'&&due.length?'<div class="note warn"><b>تذكير:</b> مرّ أسبوع على تنفيذ «'+esc(due[0].title)+'»'+(due.length>1?' و'+(due.length-1)+' غيرها':'')+'. أضيفوا آراء جديدة من «صوت الزائر» عشان نقيس الأثر.</div>':'';
}
const pageHead=(step,title,sub,side)=>'<div class="phead"><div><div class="eyebrow">'+spark(12)+esc(step)+'</div><h2>'+esc(title)+'</h2>'+(sub?'<p>'+esc(sub)+'</p>':'')+'</div>'+(side||'')+'</div>';
const emptyEv=()=>'<div class="empty" style="margin-top:28px">'+logo(56)+'<h3>فعالية «'+esc(E().name)+'» ما فيها آراء بعد</h3><p>أضيفوا ملف تقييمات أو تعليقات من قوقل ماب أو تيك توك أو X، أو ألصقوا التعليقات مباشرة.</p><button class="btn pri" type="button" data-act="go" data-v="data">أضيفوا آراء الزوار</button></div>';

/* ================= الصفحة الرئيسية ================= */
function pickFrom(items,fn,n,max){const seen=new Set(),out=[];for(const i of items.filter(fn).filter(i=>i.text.length<=max).sort((a,b)=>b.text.length-a.text.length)){if(seen.has(i.clipId))continue;seen.add(i.clipId);out.push(i);if(out.length>=n)break}return out}
function renderHome(){
 const has=B.items.length>0,H=has?EA.analyze(B.items,{}):null,ev=E().name;
 let left;
 if(H&&H.cur.N){
  const q=[];const top=H.issues[0],good=H.goods[0];
  if(top)q.push(...pickFrom(H.scope,i=>EA.isOp(i)&&i.aspects.some(x=>x.a===top.a&&x.p==='neg'),1,140));
  if(good)q.push(...pickFrom(H.scope,i=>EA.isOp(i)&&i.aspects.some(x=>x.a===good.a&&x.p==='pos')&&!q.includes(i),1,120));
  q.push(...pickFrom(H.scope,i=>EA.isOp(i)&&!isEn(i.text)&&!q.includes(i),1,130));
  const mx=Math.max(...H.issues.slice(0,3).map(o=>o.share),.05),r=H.recs[0];
  left='<div class="canvas"><div class="stage" aria-label="مثال حقيقي من بيانات '+esc(ev)+'"><div class="col"><div class="lbl"><i></i>صوت الزائر</div>'+q.slice(0,3).map((i,k)=>'<div class="bub'+(isEn(i.text)?' en':'')+'" style="animation-delay:'+(.2+k*.35)+'s">'+esc(i.text.length>110?i.text.slice(0,110)+'…':i.text)+'<i>'+esc(PLAT[i.platform])+(i.stars?' · '+i.stars+' من 5':'')+'</i></div>').join('')+'</div>'+
   '<div class="flow" aria-hidden="true"></div><div class="col"><div class="lbl"><i></i>الأنماط</div><div class="sig">'+H.issues.slice(0,3).map((o,k)=>'<div class="sbar"><span>'+esc(ASP[o.a].label)+'</span><span style="text-align:left">'+pc(o.share)+'</span><div class="t" style="grid-column:1/-1"><i style="--w:'+Math.round(o.share/mx*100)+'%;animation-delay:'+(1.3+k*.2)+'s"></i></div></div>').join('')+'<div class="small" style="margin-top:8px">من '+rAr(H.cur.N)+'</div></div></div>'+
   '<div class="flow" aria-hidden="true"></div><div class="col"><div class="lbl"><i style="background:var(--gold)"></i>القرار</div>'+(r?'<div class="dec" style="animation-delay:2.1s"><span class="spk">'+spark(26)+'</span><span class="chip '+(r.prio==='عاجل'?'bad':'gold')+'">'+esc(r.prio)+'</span><h4>'+esc(r.verb)+'</h4><p style="font-size:13px;color:var(--mut)">'+esc(r.now.length>90?r.now.slice(0,90)+'…':r.now)+'</p></div>':'<div class="dec" style="animation-delay:2.1s"><h4>لا قرار عاجل</h4></div>')+'</div></div>'+
   '<p class="foot">'+spark(12)+'آراء وأرقام حقيقية من بيانات «'+esc(ev)+'» الحالية.</p></div>';
 }else left='<div class="canvas"><div class="stage"><div class="col"><div class="lbl"><i></i>صوت الزائر</div><div class="bub" style="animation-delay:.2s">هنا تظهر آراء زوار فعاليتكم</div></div><div class="flow"></div><div class="col"><div class="lbl"><i></i>الأنماط</div><div class="sig small">الشكاوى والإشادات المتكررة</div></div><div class="flow"></div><div class="col"><div class="lbl"><i style="background:var(--gold)"></i>القرار</div><div class="dec" style="animation-delay:.8s"><span class="spk">'+spark(26)+'</span><h4>قرار واضح تنفذونه</h4></div></div></div>';
 const f=H?[[fmt(H.cur.N),'رأي زائر حلّلها الوكيل'],[String(H.plats.length),'منصات: '+H.plats.map(x=>PLAT[x.p]).join('، ')],[String(H.recs.length),'توصيات مرتبة بالأولوية'],[String(H.alerts.length),'تنبيهات تحتاج تصرّفًا فوريًا']]:null;
 $('v-home').innerHTML='<div class="hero">'+DECO+'<div class="wrap heroin"><div><div class="eyebrow">'+spark(13)+'وكيل ذكي لمنظّمي الفعاليات</div><h1>من صوت الزائر<br><em>إلى القرار'+spark(26)+'</em></h1>'+
  '<p class="lead">اكتبوا اسم فعاليتكم بس. الوكيل يتعرف عليها، يلقى مكانها وحساباتها ووسومها، يسحب آراء الزوار من قوقل ماب وX وتيك توك، ويعطيكم قرارات واضحة: وش صار، ليش يهم، ووش تسوون.</p>'+
  '<div class="cta"><button class="btn pri" type="button" data-act="newFromHome">'+spark(16,'#fff')+'ابدأوا بفعالية جديدة</button>'+(has?'<button class="btn" type="button" data-act="runAll">حلّلوا آراء «'+esc(ev)+'»</button>':'')+'</div>'+
  (demo()?'<p class="hnote">«بوليفارد وورلد» محفوظة عندكم ببياناتها السابقة: تقييمات قوقل ماب ومنشورات تيك توك وX، وتقدرون تحدّثونها بآراء جديدة.</p>':'')+'</div>'+left+'</div></div>'+
  '<div class="wrap"><div class="how"><div><span class="ic">'+IC.bubble('#6945F5')+'</span><span><h3>١ · اكتبوا اسم الفعالية</h3><p>بدون روابط ولا وسوم ولا ملفات. الوكيل يسألكم بس إذا فيه أكثر من فعالية بنفس الاسم.</p></span></div>'+
  '<div><span class="ic">'+IC.bars('#6945F5')+'</span><span><h3>٢ · الوكيل يبحث ويسحب ويحلل</h3><p>يلقى المصادر، يسحب الآراء الحقيقية، ينظفها، ويكتشف المتكرر في ١٥ جانبًا مثل الانتظار والأسعار والسلامة.</p></span></div>'+
  '<div><span class="ic">'+spark(26)+'</span><span><h3>٣ · تاخذون القرار</h3><p>توصيات مرتبة: وش تسوون، مين ينفذ، ومتى، وكيف تقيسون النجاح.</p></span></div></div>'+
  '<div class="need"><div><h2>وش تحتاجون عشان تبدأون؟</h2><ul><li>اسم الفعالية. بس.</li><li>كل معلومة يلقاها الوكيل تظهر مع مصدرها، وإذا مصدر ما توفر يقول لكم بوضوح.</li><li>اختياري: تقارير داخلية مثل استبيانات الرضا أو تقارير التشغيل، يضمّها الوكيل للتحليل.</li></ul>'+
  '<div class="row" style="margin-top:18px"><button class="btn pri" type="button" data-act="newFromHome">ابدأوا الحين</button>'+(has?'<button class="btn" type="button" data-act="go" data-v="results">شوفوا النتائج الحالية</button>':'')+'</div></div>'+
  (f?'<div><div class="small" style="margin-bottom:8px">في بيانات «'+esc(ev)+'» الحالية</div><div class="facts">'+f.map(x=>'<div class="fact"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>').join('')+'</div></div>':'<div class="fact"><b>٠</b><span>آراء لهذي الفعالية حتى الآن</span></div>')+'</div></div>';
}

/* ================= تجربة التحليل: خطوات حقيقية بنتائجها ================= */
let RUNT=[];
function runAnalysis(then){
 compute();RUNT.forEach(clearTimeout);RUNT=[];
 const L=B.log,A=EA.analyze(B.items,{}),pl=A.plats.map(x=>PLAT[x.p]).join(' و');
 const steps=[
  [IC.bubble('#6945F5'),'قرأنا آراء الزوار',pl?'من '+pl:'من الملفات المضافة',L.total],
  [IC.filter('#6945F5'),'نظّفنا البيانات','استبعدنا '+(L.dup+L.off)+' مكرر أو لا يخص الفعالية، و'+L.official+' منشورًا رسميًا أو إعلانيًا',L.kept],
  [IC.bars('#6945F5'),'فهمنا المشاعر والجوانب','إيجابي '+A.cur.sent.pos+' · محايد '+A.cur.sent.neu+' · سلبي '+A.cur.sent.neg+(L.src.ai?' · '+L.src.ai+' بالذكاء الاصطناعي':''),A.cur.N],
  [spark(24),'طلّعنا القرارات',A.recs.length+' توصيات مرتبة و'+A.alerts.length+' تنبيهات عاجلة',A.recs.length+A.alerts.length]];
 const el=$('run');
 el.innerHTML='<div class="runin"><div class="row" style="gap:14px">'+think(52)+'<div><h2 id="runT">خلص التحليل</h2><p class="lead">هذي الخطوات اللي سواها الوكيل على بيانات «'+esc(E().name)+'»، ونتيجة كل خطوة.</p></div></div>'+
  '<div class="rsteps">'+steps.map((s,i)=>'<div class="rst" id="rst'+i+'"><span class="ic">'+s[0]+'</span><span><b>'+esc(s[1])+'</b><span>'+esc(s[2])+'</span></span><span class="num">'+fmt(s[3])+'</span></div>').join('')+'</div>'+
  '<div class="row"><button class="btn pri" type="button" id="runGo" data-act="runDone">'+spark(16)+'شوفوا النتائج</button><button class="btn sm" type="button" data-act="runDone">تخطّي</button></div></div>';
 el.classList.add('on');RUN_THEN=then||'results';
 const rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 steps.forEach((s,i)=>{RUNT.push(setTimeout(()=>{const r=$('rst'+i);if(r)r.classList.add('on')},rm?0:250+i*520))});
 setTimeout(()=>{try{$('runGo').focus()}catch(e){}},50);
}
let RUN_THEN='results';
function runDone(){RUNT.forEach(clearTimeout);$('run').classList.remove('on');$('run').innerHTML='';go(RUN_THEN)}

/* ================= ٢. النتائج ================= */
function ring(s){
 const n=s.n||1,R=70,C=2*Math.PI*R;let off=0;
 const seg=(v,col)=>{const L=v/n*C;const o=L>0?'<circle class="seg" r="'+R+'" cx="100" cy="100" fill="none" stroke="'+col+'" stroke-width="24" stroke-dasharray="'+L.toFixed(2)+' '+(C-L).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 100 100)"/>':'';off+=L;return o};
 return '<svg class="ring" viewBox="0 0 200 200" role="img" aria-label="'+esc('إيجابي '+Math.round(s.pos/n*100)+'%، محايد '+Math.round(s.neu/n*100)+'%، سلبي '+Math.round(s.neg/n*100)+'%')+'"><circle r="'+R+'" cx="100" cy="100" fill="none" stroke="var(--lav)" stroke-width="24"/>'+
  seg(s.pos,'var(--pur)')+seg(s.neu,'var(--neu)')+seg(s.neg,'var(--bad)')+
  '<text x="100" y="106" text-anchor="middle" font-size="38" font-weight="700" fill="var(--ink)" font-family="Readex Pro,sans-serif">'+Math.round(s.pos/n*100)+'%</text><text x="100" y="130" text-anchor="middle" font-size="13" fill="var(--mut)">إيجابية</text></svg>';
}
function whyIssue(a,src){
 const A=ASP[a],st=(EA.STAGES.find(s=>s.id===A.stage)||{}).name,t=V.trend[a];
 let w=A.critical?'تمس سلامة الزوار أو سمعة الفعالية، وتأخيرها مكلف':'تأثر على مرحلة «'+st+'» في رحلة الزائر';
 w+='، وما هي حالة فردية: تكررت عند '+srcAr(src);
 if(t&&t.flag==='worse'&&S.ui.period==='all')w+='، وزادت في آخر فترة';
 return w+'.';
}
function findCard(o,good){
 const A=ASP[o.a],r=V.recs.find(x=>x.a===o.a);
 const what=good?pc(o.share)+' من الآراء أشادت بـ«'+A.label+'» ('+o.n+' رأيًا).':pc(o.share)+' من الآراء اشتكت من «'+A.label+'» ('+o.n+' رأيًا). '+trendTxt(o.a);
 const why=good?'هذا من أسباب رضا الزوار ويتكرر عند '+srcAr(o.src)+'، فخسارته تكلّف.':whyIssue(o.a,o.src);
 const doo=good?'حافظوا عليه وأبرزوه في التسويق والمحتوى.':(r?actTxt(r):'راقبوه، فما وصل لحد التوصية بعد (٥ آراء من ٣ مصادر).');
 return '<div class="fcard'+(good?' good':'')+'"><div class="row between">'+chip(good?'نقطة قوة':'تحتاج تحسين',good?'pur':'bad')+'<span class="big">'+pc(o.share)+'</span></div><h4>'+esc(A.label)+'</h4>'+
  '<dl class="qa"><dt>وش صار</dt><dd>'+esc(what)+'</dd><dt>ليش يهم</dt><dd>'+esc(why)+'</dd><dt>وش تسوون</dt><dd>'+esc(doo)+'</dd></dl>'+
  '<div class="row" style="margin-top:auto">'+evBtn(A.label+(good?': ما أعجب الزوار':': ما أزعج الزوار'),aspFn(o.a,good?'pos':'neg'),'أمثلة من الزوار')+(r&&!good?'<button class="btn sm" type="button" data-act="go" data-v="decisions">للقرار ←</button>':'')+'</div></div>';
}
function themes(){
 const c=V.cur,rows=AK.map(a=>({a,p:c.A[a].pos,n:c.A[a].neg})).filter(r=>r.p+r.n>=2).sort((x,y)=>(y.p+y.n)-(x.p+x.n));
 if(!rows.length)return '<div class="empty">ما فيه مواضيع تكررت بما يكفي في هذا النطاق.</div>';
 const mx=Math.max(...rows.map(r=>Math.max(r.p,r.n)),1);
 return '<div class="theme"><div class="drow hd"><span>الموضوع</span><span style="text-align:left">إشادة</span><span>شكوى</span><span></span></div>'+rows.map(r=>{
  const k='e'+(++evN);EVR[k]={title:ASP[r.a].label+': كل ما قاله الزوار',fn:i=>EA.isOp(i)&&i.aspects.some(x=>x.a===r.a)};
  return '<div class="drow" role="button" tabindex="0" data-act="ev" data-k="'+k+'" aria-label="'+esc(ASP[r.a].label+': '+r.p+' إشادة و'+r.n+' شكوى')+'"><span class="l">'+esc(ASP[r.a].label)+'</span><span class="half p"><i style="width:'+(r.p/mx*80).toFixed(1)+'%"></i>'+(r.p||'')+'</span><span class="half n"><i style="width:'+(r.n/mx*80).toFixed(1)+'%"></i>'+(r.n||'')+'</span><span class="go">أمثلة</span></div>'}).join('')+
  '<p class="small" style="margin-top:8px">اضغطوا أي موضوع لتشوفوا كلام الزوار عنه.</p></div>';
}
function platBars(){
 return V.plats.map(x=>{const s=x.s.sent;
  const seg=(cls,v)=>{const w=s.n?v/s.n*100:0;return w>0?'<i class="'+cls+'" style="width:'+w.toFixed(1)+'%">'+(w>=12?Math.round(w)+'%':'')+'</i>':''};
  return '<div class="pr"><div><b>'+esc(PLAT[x.p])+'</b><small>'+mAr(x.n)+(x.official?' · '+x.official+' رسمية أو إعلامية':'')+'</small></div>'+
   (s.n?'<div class="stk" role="img" aria-label="'+esc(PLAT[x.p]+': إيجابي '+s.pos+'، محايد '+s.neu+'، سلبي '+s.neg)+'">'+seg('p',s.pos)+seg('u',s.neu)+seg('g',s.neg)+'</div>':'<span class="small">لا آراء محسومة</span>')+'</div>';
 }).join('')+'<div class="legend" style="justify-content:flex-start;margin-top:6px"><span><i style="background:var(--pur)"></i>إيجابي</span><span><i style="background:var(--neu)"></i>محايد</span><span><i style="background:var(--bad)"></i>سلبي</span></div><p class="small" style="margin-top:6px">'+esc(platNote())+'</p>';
}
function alertSaved(id){return E().plan.some(p=>p.key==='alert:'+id)}
function alertItem(x){return '<div class="it"><div class="chips">'+chip(ASP[x.a].label,'bad')+chip(PLAT[x.item.platform])+chip(plabel(x.item.period))+(x.item.stars?chip(x.item.stars+' من 5'):'')+'</div>'+quote(x.item.text,260)+
  '<div class="row"><button class="btn sm'+(alertSaved(x.item.id)?' on':'')+'" type="button" data-act="saveAlert" data-id="'+esc(x.item.id)+'">'+(alertSaved(x.item.id)?'في الخطة ✓':'أضيفوه للخطة')+'</button><button class="btn sm" type="button" data-act="draftAlert" data-id="'+esc(x.item.id)+'">رسالة للفريق</button></div></div>'}
function attention(){
 if(!V.alerts.length)return '';
 return '<div class="sec attn"><h3>'+IC.warn('#D64A3A')+'يحتاج انتباهكم الحين</h3><p class="why">شكاوى السلامة والحيوانات تظهر هنا حتى لو جاءت من زائر واحد، لأن تأخير التصرف فيها مكلف.</p>'+
  V.alerts.slice(0,2).map(alertItem).join('')+(V.alerts.length>2?'<details><summary>عرض '+(V.alerts.length-2)+' تنبيهات أخرى</summary>'+V.alerts.slice(2).map(alertItem).join('')+'</details>':'')+'</div>';
}
function moreSections(){
 let h='';
 if(V.plats.length)h+='<details class="more"><summary><span>حسب المنصة <small>· كيف تختلف الآراء بين قوقل ماب وتيك توك وX</small></span></summary><div class="in">'+platBars()+'</div></details>';
 const per=V.per.filter(p=>p.s.N>0);
 if(per.length>1){const mx=Math.max(...per.map(p=>p.s.negAny/p.s.N),.1);
  h+='<details class="more"><summary><span>عبر الفترات <small>· هل زادت الشكاوى أو قلّت؟</small></span></summary><div class="in"><div class="cols">'+per.map(p=>{const v=p.s.negAny/p.s.N;
   return '<div class="cl"><b>'+pc(v)+'</b><div class="c'+(p.s.N<15?' dim':'')+'" style="height:'+Math.max(3,Math.round(v/mx*130))+'px"></div><span>'+esc(plabel(p.id))+'<br>'+rAr(p.s.N)+'</span></div>'}).join('')+'</div>'+
   '<p class="small">نسبة الآراء اللي اشتكت من أي شي. العمود الباهت فيه أقل من ١٥ رأيًا. فترات قوقل ماب («قبل سنة») تقريبية، فاقرؤوا الفرق كإشارة لا كحكم.</p></div></details>';}
 if(V.areas.length)h+='<details class="more"><summary><span>المناطق <small>· أكثر المناطق ذكرًا ورأي الزوار فيها</small></span></summary><div class="in"><div class="scroll"><table><thead><tr><th>المنطقة</th><th class="num">ذُكرت في</th><th class="num">إيجابي</th><th class="num">سلبي</th><th></th></tr></thead><tbody>'+
  V.areas.slice(0,10).map(r=>'<tr><td>'+esc(r.name)+'</td><td class="num">'+r.n+'</td><td class="num">'+r.pos+'</td><td class="num">'+r.neg+'</td><td><button class="btn sm" type="button" data-act="area" data-id="'+r.id+'">اعرضوها</button></td></tr>').join('')+
  '</tbody></table></div><p class="small">كثير من التقييمات تعدّد مناطق في جملة وحدة، فالذكر ما يعني دائمًا رأيًا عن المنطقة نفسها.</p></div></details>';
 h+='<details class="more"><summary><span>رحلة الزائر <small>· وين تتركز المشاكل من الحجز للمغادرة</small></span></summary><div class="in"><div class="journey">'+V.stages.map(s=>'<div class="jst"><b>'+esc(s.name)+'</b>'+chip(s.st,s.cls==='ok'?'pur':s.cls==='mut'?'':s.cls)+'<span class="small">'+(s.id==='leave'?'يرجعون '+s.pos+' · ما يرجعون '+s.neg:'أعجبهم '+s.pos+' · أزعجهم '+s.neg)+'</span></div>').join('')+'</div></div></details>';
 const extra=[];
 if(V.bench.length){const p=V.bench.filter(i=>i.sent==='pos').length,n=V.bench.filter(i=>i.sent==='neg').length;
  extra.push('<div><h4>مقارنات يذكرها الزوار</h4><p class="small">'+rAr(V.bench.length)+' تقارن الفعالية بأماكن مثل القرية العالمية في دبي أو EPCOT: '+p+' إيجابية و'+n+' سلبية.</p>'+pick(i=>V.bench.includes(i),1).map(i=>quote(i.text,180)).join('')+'<div style="margin-top:6px">'+evBtn('مقارنات بفعاليات أخرى',i=>V.bench.includes(i),'كل المقارنات')+'</div></div>')}
 if(V.questions.length)extra.push('<div><h4>وش يسألون قبل الزيارة؟</h4><p class="small">'+V.questions.map(q=>esc(q.label)+' ('+q.n+')').join('، ')+'</p></div>');
 if(V.ideas.length)extra.push('<div><h4>أفكار صغيرة تستحق التجربة</h4>'+V.ideas.map(o=>'<p style="margin-bottom:6px"><b>'+esc(o.t)+'</b><br><span class="small">'+esc(o.why)+' أصغر تجربة: '+esc(o.test)+'</span></p>').join('')+'</div>');
 if(extra.length)h+='<details class="more"><summary><span>مقارنات وأسئلة وأفكار <small>· إشارات إضافية من الآراء</small></span></summary><div class="in minis">'+extra.join('')+'</div></details>';
 return h;
}
function renderResults(){
 const el=$('v-results');
 if(!B.items.length){el.innerHTML=emptyEv();return}
 const c=V.cur,hl=headline(),st=V.stars;
 let h=pageHead('٢ · الأنماط','وش يقول الزوار عن «'+E().name+'»؟','الخلاصة أولًا، وكل رقم تقدرون تفتحون أمثلته من كلام الزوار.');
 h+='<div class="exec"><div><div class="chips">'+chip(plabel(S.ui.period),'pur')+(S.ui.plat!=='all'?chip(PLAT[S.ui.plat]):'')+(S.ui.area!=='all'?chip(areaName(S.ui.area)):'')+(demo()?chip('بيانات مجمّعة مسبقًا','gold'):'')+'</div>'+
  '<h2>'+esc(hl.h)+'</h2>'+(hl.s?'<p class="sub">'+esc(hl.s)+'</p>':'')+
  '<div class="kpis"><div class="kpi"><b>'+fmt(c.N)+'</b><span>رأي زائر من '+esc(V.plats.map(x=>PLAT[x.p]).join(' و')||'—')+'</span></div><div class="kpi"><b>'+pc(c.N?c.negAny/c.N:null)+'</b><span>اشتكوا من شي ('+fmt(c.negAny)+')</span></div><div class="kpi"><b>'+(st.n?LI+st.avg.toFixed(1)+PI+'<small style="font-size:15px;color:var(--mut)"> / 5</small>':'—')+'</b><span>'+(st.n?'متوسط النجوم ('+st.n+' تقييمًا)':'لا نجوم في هذا النطاق')+'</span></div></div></div>'+
  '<div class="ringbox">'+ring(c.sent)+'<div class="legend"><span><i style="background:var(--pur)"></i>إيجابي '+fmt(c.sent.pos)+'</span><span><i style="background:var(--neu)"></i>محايد '+fmt(c.sent.neu)+'</span><span><i style="background:var(--bad)"></i>سلبي '+fmt(c.sent.neg)+'</span></div></div></div>';
 h+=attention();
 const fc=V.issues.slice(0,2).map(o=>findCard(o,false)).concat(V.goods.slice(0,1).map(o=>findCard(o,true)));
 h+='<div class="sec"><div class="sech"><h3>'+spark(18)+'أبرز النتائج</h3><p>كل نتيجة تجاوب: وش صار، ليش يهم، ووش تسوون.</p></div>'+(fc.length?'<div class="find">'+fc.join('')+'</div>':'<div class="empty">ما فيه نتيجة تكررت بما يكفي في هذا النطاق.</div>')+'</div>';
 h+='<div class="sec"><div class="sech"><h3>المواضيع المتكررة</h3><p>كل موضوع: كم مرة أشاد فيه الزوار وكم مرة اشتكوا منه.</p></div>'+themes()+'</div>';
 h+=statSection();
 h+=docSection();
 h+='<div class="sec"><div class="sech"><h3>تفاصيل لمن يبيها</h3></div>'+moreSections()+'</div>';
 h+='<div class="sec row between"><p class="small" style="max-width:62ch">الأرقام آراء الزوار كما وردت في البيانات، وليست عدد الحضور أو المبيعات أو وقت الانتظار الفعلي.</p><button class="btn pri" type="button" data-act="go" data-v="decisions">الخطوة الجاية: وش نسوي ←</button></div>';
 el.innerHTML=h;
}

/* ================= ٣. القرار ================= */
const saved=key=>E().plan.some(p=>p.key===key);
const saveBtn=r=>'<button class="btn sm'+(saved(r.a)?' on':'')+'" type="button" data-act="saveRec" data-a="'+r.a+'">'+(saved(r.a)?'في الخطة ✓':'أضيفوها للخطة')+'</button>';
function ticket(r,i,urgent){
 return '<div class="ticket'+(urgent?' urg':'')+'" style="animation-delay:'+(i*.06)+'s">'+(urgent?'<span class="spk">'+spark(18)+'</span>':'')+'<div class="stub"><b>'+(i+1)+'</b><span>'+esc(r.prio)+'</span></div><div class="body">'+
  '<div class="chips">'+prioChip(r)+confChip(r)+(r.area?chip(areaName(r.area.id)):'')+'</div><h4>'+esc(r.verb)+'</h4>'+
  '<div class="three"><div><b>'+MI.what+'وش صار</b>'+esc(pc(r.share)+' من الآراء اشتكت من «'+r.label+'» ('+r.n+' من '+r.N+').')+'</div><div><b>'+MI.why+'ليش يهم</b>'+esc(whyIssue(r.a,r.src))+'</div><div class="do"><b>'+MI.doo+'وش تسوون</b>'+esc(actTxt(r))+'</div></div>'+
  '<div class="meta"><span>المسؤول: '+esc(r.team)+'</span><span>الموعد: '+esc(whenTxt(r))+'</span>'+docMeta(r.a)+'</div>'+
  '<details><summary>كيف نعرف نجحنا؟ وكيف نتأكد ميدانيًا؟</summary><dl><dt>مؤشر النجاح</dt><dd>'+esc(kpiTxt(r))+'</dd><dt>تأكدوا ميدانيًا</dt><dd>'+esc(r.verify)+'</dd>'+(mode()==='live'?'<dt>للموسم القادم</dt><dd>'+esc(r.next)+'</dd>':'')+'</dl></details>'+
  '<div class="row">'+evBtn(r.label+': شكاوى الزوار',aspFn(r.a,'neg'))+saveBtn(r)+'<button class="btn sm" type="button" data-act="draft" data-a="'+r.a+'">رسالة للفريق</button></div></div></div>';
}
function alertTicket(g,i){
 const A=ASP[g.a],x=g.list[0],ids=g.list.map(y=>y.item.id),k='e'+(++evN);EVR[k]={title:A.label+': تنبيهات الزوار',fn:i=>ids.includes(i.id)};
 return '<div class="ticket urg" style="animation-delay:'+(i*.06)+'s"><span class="spk">'+spark(18)+'</span><div class="stub"><b>!</b><span>تنبيه</span></div><div class="body"><div class="chips">'+chip(A.label,'bad')+chip(g.list.length===1?'رأي واحد':g.list.length===2?'رأيان':g.list.length+' آراء')+'</div><h4>'+esc(A.verb)+'</h4>'+
  '<div class="three"><div><b>'+MI.what+'وش صار</b>'+quote(x.item.text,140)+(g.list.length>1?'<span class="small">و'+(g.list.length-1)+' غيره عن نفس الموضوع.</span>':'')+'</div><div><b>'+MI.why+'ليش يهم</b>تمس سلامة الزوار أو سمعة الفعالية، فرأي واحد يكفي للتحقق.</div><div class="do"><b>'+MI.doo+'وش تسوون</b>'+esc(A.now)+'</div></div>'+
  '<div class="meta"><span>المسؤول: '+esc(A.team)+'</span><span>الموعد: اليوم</span></div>'+
  '<div class="row"><button class="btn sm" type="button" data-act="ev" data-k="'+k+'">كل الآراء</button><button class="btn sm'+(alertSaved(x.item.id)?' on':'')+'" type="button" data-act="saveAlert" data-id="'+esc(x.item.id)+'">'+(alertSaved(x.item.id)?'في الخطة ✓':'أضيفوه للخطة')+'</button><button class="btn sm" type="button" data-act="draftAlert" data-id="'+esc(x.item.id)+'">رسالة للفريق</button></div></div></div>';
}
function alertGroups(){const m={};V.alerts.forEach(x=>{(m[x.a]=m[x.a]||{a:x.a,list:[]}).list.push(x)});return Object.values(m).sort((p,q)=>(q.a==='safety')-(p.a==='safety')||q.list.length-p.list.length)}
function measure(p){
 if(!p.a||!p.base)return '';
 const s=EA.stats(B.items),n=s.A[p.a]?s.A[p.a].neg:0,N=s.N,b=p.base.N?p.base.n/p.base.N:0;
 if(N<p.base.N+15)return '<div class="note">قبل التنفيذ: '+pc(b)+' ('+p.base.n+' من '+p.base.N+'). أضيفوا ١٥ رأيًا جديدًا على الأقل بعد التنفيذ ونقيس الفرق.</div>';
 const newN=N-p.base.N,newn=Math.max(0,n-p.base.n),a=newN?newn/newN:0;
 return '<div class="note '+(a<b?'ok':'warn')+'">قبل التنفيذ: '+pc(b)+' · في الآراء الجديدة بعده: '+pc(a)+' ('+newn+' من '+newN+'). هذا فرق في العينة، وليس إثباتًا أن الإجراء هو السبب.</div>';
}
/* ================= سياق المنطقة: إحصاءات الهيئة العامة للترفيه (gea.js) ================= */
const GEA_Y=()=>typeof GEA!=='undefined'&&GEA.years?Object.keys(GEA.years).sort():[];
const GEA_CITY={'جدة':'مكة المكرمة','مكة':'مكة المكرمة','الطائف':'مكة المكرمة','الدمام':'المنطقة الشرقية','الخبر':'المنطقة الشرقية','الظهران':'المنطقة الشرقية','الأحساء':'المنطقة الشرقية','الشرقية':'المنطقة الشرقية','المدينة':'المدينة المنورة','العلا':'المدينة المنورة','ينبع':'المدينة المنورة','أبها':'عسير','خميس مشيط':'عسير','بريدة':'القصيم','عنيزة':'القصيم','عرعر':'الحدود الشمالية','سكاكا':'الجوف','نيوم':'تبوك','الرياض':'الرياض'};
function geaRegions(){const y=GEA_Y();return y.length?[...new Set(GEA.years[y[y.length-1]].map(r=>r[0]))]:[]}
function geaRegion(){const p=profile();if(p.region)return p.region;const L=String(p.location||''),R=geaRegions();
 for(const r of R)if(L.includes(r))return r;for(const k in GEA_CITY)if(L.includes(k)&&R.includes(GEA_CITY[k]))return GEA_CITY[k];return ''}
function geaCtx(reg){
 const Y=GEA_Y();if(!Y.length||!reg)return null;
 const yrs=Y.map(y=>{const all=GEA.years[y],mine=all.filter(r=>r[0]===reg),q={Q1:0,Q2:0,Q3:0,Q4:0,'?':0},t={};
  mine.forEach(r=>{q[r[2]]=(q[r[2]]||0)+r[3];t[r[1]]=(t[r[1]]||0)+r[3]});
  return {y,n:mine.reduce((a,r)=>a+r[3],0),ksa:all.reduce((a,r)=>a+r[3],0),q,t}});
 return yrs[yrs.length-1].n?{reg,yrs}:null;
}
const QN={Q1:'الربع الأول',Q2:'الربع الثاني',Q3:'الربع الثالث',Q4:'الربع الرابع'};
function geaFacts(g){
 const L=g.yrs[g.yrs.length-1],P=g.yrs[g.yrs.length-2],out=[];
 out.push('في '+L.y+' سُجّلت في '+g.reg+' '+fmt(L.n)+' فعالية مرخّصة، أي '+pc(L.n/L.ksa)+' من فعاليات المملكة ('+fmt(L.ksa)+').');
 if(P&&P.n)out.push((L.n>=P.n?'زادت ':'نقصت ')+pc(Math.abs(L.n-P.n)/P.n)+' عن '+P.y+' ('+fmt(P.n)+').');
 const full=g.yrs.filter(x=>!x.q['?']);if(full.length){const z=full[full.length-1],qs=['Q1','Q2','Q3','Q4'].sort((a,b)=>z.q[b]-z.q[a]);out.push('في '+z.y+' كان '+QN[qs[0]]+' الأكثر ازدحامًا بالفعاليات ('+fmt(z.q[qs[0]])+') و'+QN[qs[3]]+' الأقل ('+fmt(z.q[qs[3]])+').')}
 return out;
}
function geaNotes(g){const n=['هذي أعداد فعاليات مرخّصة، وليست عدد زوار أو آراء، ولا تقيس رضا الزوار عن فعاليتكم.'];
 g.yrs.forEach(x=>{if(x.q['?'])n.push('في ملف '+x.y+' فيه '+fmt(x.q['?'])+' فعالية خانة الربع فارغة'+(g.reg?' في '+g.reg:'')+'، فما نوزّعها على الأرباع.')});
 n.push('المصدر: الهيئة العامة للترفيه · تقارير الإحصاءات '+GEA_Y().join(' و')+' (ملفات Excel التي رفعها الفريق).');return n}
function geaSection(){
 const reg=geaRegion();if(!GEA_Y().length)return '';
 let h='<div class="lane gea"><h3>'+spark(20)+'سياق المنطقة: كم فعالية حولكم؟</h3>';
 const g=geaCtx(reg);
 if(!g)return h+'<p>اختاروا «المنطقة الإدارية» في صفحة البيانات، ونعرض لكم عدد الفعاليات المرخّصة في منطقتكم حسب السنة والربع من إحصاءات الهيئة العامة للترفيه. يفيدكم في اختيار توقيت الموسم القادم.</p><button class="btn sm" type="button" data-act="go" data-v="data">اختيار المنطقة</button></div>';
 const mxY=Math.max(...g.yrs.map(x=>x.n)),mxQ=Math.max(...g.yrs.flatMap(x=>['Q1','Q2','Q3','Q4'].map(k=>x.q[k])),1);
 h+='<p>'+geaFacts(g).map(esc).join(' ')+'</p>';
 h+='<div class="geagrid"><div><b class="gt">الفعاليات المرخّصة في '+esc(g.reg)+'</b>'+g.yrs.map(x=>'<div class="gbar"><span>'+x.y+'</span><i><em style="width:'+(x.n/mxY*100).toFixed(1)+'%"></em></i><b>'+fmt(x.n)+'</b></div>').join('')+'</div>'+
  '<div><b class="gt">حسب الربع</b><table class="gq"><thead><tr><th></th>'+['Q1','Q2','Q3','Q4'].map(k=>'<th>'+QN[k].replace('الربع ','')+'</th>').join('')+(g.yrs.some(x=>x.q['?'])?'<th>بدون ربع</th>':'')+'</tr></thead><tbody>'+
  g.yrs.map(x=>'<tr><th>'+x.y+'</th>'+['Q1','Q2','Q3','Q4'].map(k=>'<td style="--a:'+(x.q[k]/mxQ).toFixed(2)+'">'+fmt(x.q[k])+'</td>').join('')+(g.yrs.some(z=>z.q['?'])?'<td class="na">'+(x.q['?']?fmt(x.q['?']):'—')+'</td>':'')+'</tr>').join('')+'</tbody></table></div></div>';
 const L=g.yrs[g.yrs.length-1],ty=Object.entries(L.t).sort((a,b)=>b[1]-a[1]);
 h+='<p class="small" style="margin-top:10px">حسب النوع في '+L.y+': '+ty.map(([k,v])=>esc(k)+' '+fmt(v)).join(' · ')+'.</p>';
 h+='<details><summary>حدود هذي الأرقام ومصدرها</summary><ul class="small">'+geaNotes(g).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></details></div>';
 return h;
}
function renderDecisions(){
 const el=$('v-decisions');
 if(!B.items.length){el.innerHTML=emptyEv();return}
 const m=mode(),plan=E().plan,urg=V.recs.filter(r=>r.prio==='عاجل'),imp=V.recs.filter(r=>r.prio!=='عاجل');
 let h=pageHead('٣ · القرار',m==='live'?'وش تسوون الحين؟':'وش تجهّزون للموسم القادم؟',m==='live'?'قرارات مرتبة بالأولوية، تقدرون تنفذونها خلال أيام وتقيسون أثرها.':'قرارات مبنية على ما حصل فعلًا، للتخطيط قبل الافتتاح الجاي.');
 h+='<div class="modebar"><span>الفعالية الحين: <b>'+(m==='live'?'قائمة':'انتهت')+'</b> <span class="small">· تغيّر نوع التوصيات</span></span><div class="seg" role="group" aria-label="حالة الفعالية"><button type="button" data-act="mode" data-v="live" class="'+(m==='live'?'on':'')+'" aria-pressed="'+(m==='live')+'">قائمة</button><button type="button" data-act="mode" data-v="ended" class="'+(m==='ended'?'on':'')+'" aria-pressed="'+(m==='ended')+'">انتهت</button></div></div>';
 if(V.cur.N<30)h+='<div class="note warn" style="margin-top:12px">العينة صغيرة ('+rAr(V.cur.N)+'). اعتبروا التوصيات اتجاهًا مبدئيًا.</div>';
 let n=0;
 if(V.alerts.length||urg.length)h+='<div class="lane"><h3>'+IC.warn('#D64A3A')+'عاجل</h3><p>تنبيهات السلامة والحيوانات، والمشاكل الكبيرة اللي زادت مؤخرًا.</p>'+alertGroups().map((g,i)=>alertTicket(g,i)).join('')+urg.map(r=>ticket(r,n++,true)).join('')+'</div>';
 h+='<div class="lane"><h3>'+spark(20)+(m==='live'?'فرص تحسين':'تحسينات للموسم القادم')+'</h3><p>مشاكل تكررت عند ٣ مصادر مختلفة على الأقل، مرتبة حسب حجمها وسهولة حلّها.</p>'+(imp.length?imp.map(r=>ticket(r,n++,false)).join(''):'<div class="empty">ما فيه مشكلة تكررت بما يكفي في هذا النطاق.</div>')+'</div>';
 if(m==='live'&&V.recs.length)h+='<div class="lane"><h3>للموسم القادم</h3><p>نفس المشاكل، لكن بحلول تحتاج وقت تجهيز قبل الافتتاح الجاي.</p><div class="nextlist">'+V.recs.map(r=>'<div><b>'+esc(r.label)+'</b><span>'+esc(r.next)+'</span></div>').join('')+'</div></div>';
 h+='<div class="lane"><div class="row between"><h3>خطتكم</h3>'+(plan.length?'<button class="btn sm" type="button" data-act="xlsx">تصدير Excel</button>':'')+'</div><p>اللي أضفتوه من القرارات. بعد التنفيذ نقيس الفرق لما تضيفون آراء جديدة.</p>'+
  (plan.length?'<div class="stack" style="gap:10px">'+plan.map((p,i)=>'<div class="planitem"><div class="row between"><b>'+esc(p.title)+'</b><div class="chips">'+chip(p.prio||'—',p.prio==='عاجل'?'bad':'')+chip(p.status==='done'?'نُفّذت '+dAr(p.doneAt):'مخطط لها',p.status==='done'?'pur':'')+'</div></div>'+
   '<div class="small">'+esc((p.team||'')+' · أُضيفت '+dAr(p.savedAt))+'</div><div>'+esc(p.action||'')+'</div>'+(p.status==='done'?measure(p):'')+
   '<div class="row">'+(p.status!=='done'?'<button class="btn sm" type="button" data-act="done" data-i="'+i+'">نفّذناها</button>':'')+'<button class="btn sm" type="button" data-act="draftPlan" data-i="'+i+'">رسالة للفريق</button><button class="btn sm" type="button" data-act="delPlan" data-i="'+i+'">حذف</button></div></div>').join('')+'</div>'
   :'<div class="empty">ما أضفتوا شي بعد. اضغطوا «أضيفوها للخطة» على أي قرار.</div>')+'</div>';
 h+=geaSection();
 if(V.goods.length)h+='<div class="lane"><h3>'+(m==='live'?'لا تغيّروه':'احتفظوا به')+'</h3><p>'+V.goods.map(o=>esc(ASP[o.a].label)+' ('+pc(o.share)+')').join('، ')+'. هذي أكثر شي يمدحه الزوار.</p></div>';
 h+='<div class="sec row"><button class="btn pri" type="button" data-act="report">'+spark(16,'#fff')+'التقرير PDF</button><button class="btn" type="button" data-act="xlsx">تصدير التوصيات والآراء (Excel)</button></div>';
 el.innerHTML=h;
}

/* ================= الربط بالخادم: الصحة، كلمة المرور، السحب التلقائي ================= */
let API={ok:false,checked:false,auth:false,sources:[],ai:false},SYNC=null;
const SRC_PLAT={google_places:'gmaps',serpapi_maps:'gmaps',x_recent:'x',tiktok_research:'tiktok',serpapi_youtube:'other'};
const ORIGIN={live:'مسحوب تلقائيًا',historical:'بيانات تاريخية',manual:'إضافة يدوية'};
function apiHeaders(){const h={'Content-Type':'application/json'};try{const pw=sessionStorage.getItem('ea-pw');if(pw)h['x-app-password']=encodeURIComponent(pw.trim())}catch(e){}return h}
async function apiFetch(path,body,timeoutMs){
 const ac=timeoutMs?new AbortController():null,tm=ac?setTimeout(()=>ac.abort(),timeoutMs):null;
 let r;try{r=await fetch(path,{method:body?'POST':'GET',headers:apiHeaders(),body:body?JSON.stringify(body):undefined,cache:'no-store',signal:ac?ac.signal:undefined})}
 catch(e){if(e&&e.name==='AbortError')throw Object.assign(new Error('الذكاء الاصطناعي تأخر في الرد'),{code:'timeout'});throw e}finally{if(tm)clearTimeout(tm)}
 const j=await r.json().catch(()=>({}));
 if(r.status===401){if(!$('run').classList.contains('on'))askPassword();throw Object.assign(new Error(j.error||'كلمة المرور مطلوبة'),{code:'auth'})}
 if(!r.ok)throw Object.assign(new Error(j.error||('خطأ '+r.status)),{code:j.code||(r.status===429?'rate_limited':'http'),status:r.status});
 return j;
}
async function checkApi(){
 try{const r=await fetch('api/health',{cache:'no-store'});if(!r.ok)throw 0;const j=await r.json();if(!j||!j.ok)throw 0;
  API={ok:true,checked:true,auth:!!j.auth,asl:!!(j.ai&&j.ai.providers&&j.ai.providers.asl),sources:(j.sources||[]).concat([{id:'asl',label:'أصل | ASL (مساعد المنظّم)',platform:'ai',configured:!!(j.ai&&j.ai.providers&&j.ai.providers.asl)},{id:'ai',label:'الذكاء الاصطناعي للتصنيف والاحتياط ('+(j.ai&&j.ai.providers?[j.ai.providers.anthropic?'Claude':'',j.ai.providers.gemini?'Gemini':''].filter(Boolean).join(' ثم ')||'Claude أو Gemini':'Claude أو Gemini')+')',platform:'ai',configured:!!(j.ai&&j.ai.configured),keyShape:j.ai&&j.ai.keyShape}]),ai:!!(j.ai&&j.ai.configured),version:j.version};
  if(API.ai&&!SAMPLE){SAMPLE=serverSample();chatModeTxt()}
 }catch(e){API={ok:false,checked:true,auth:false,sources:[],ai:false}}
 render();
}
function serverSample(){const f=async(input)=>{const j=await apiFetch('api/ai',{messages:typeof input==='string'?[{role:'user',content:input}]:input,maxTokens:1500,purpose:'chat'},API.asl?170000:25000);if(!String(j.text||'').trim())throw Object.assign(new Error('رد فاضي'),{code:'empty'});return {text:j.text,provider:j.provider,model:j.model,note:j.note}};f.server=true;return f}
function askPassword(){
 openModal('كلمة مرور الموقع','<p>هذا الموقع محمي بكلمة مرور حتى لا يستهلك غيركم رصيد المفاتيح. اكتبوها مرة وحدة لهذي الجلسة.</p><label class="fld">كلمة المرور<input type="text" id="pwIn" autocomplete="current-password" style="-webkit-text-security:disc"></label>','<button class="btn pri" type="button" data-act="pwSave">دخول</button>');
 setTimeout(()=>{try{$('pwIn').focus()}catch(e){}},50);
}
function profile(){const e=E();e.profile=e.profile||{location:'',mapsUrl:'',hashtags:'',x:'',tiktok:'',from:'',to:''};e.syncs=e.syncs||[];e.tests=e.tests||{};return e.profile}
const lastSync=()=>{const s=E().syncs||[];return s[s.length-1]||null};
function timeAgo(iso){if(!iso)return '—';const m=Math.round((Date.now()-Date.parse(iso))/60000);if(m<1)return 'الحين';if(m<60)return 'قبل '+m+' دقيقة';const h=Math.round(m/60);if(h<24)return 'قبل '+h+' ساعة';return dAr(iso.slice(0,10))}
const ST={ok:['يعمل','pur'],error:['فشل','bad'],not_configured:['غير مضاف',''],running:['جارٍ الاتصال…','gold']};
function syncPayload(){
 const e=E(),p=profile(),split=s=>String(s||'').split(/[,،\n]+/).map(x=>x.trim()).filter(Boolean);
 return {name:e.name,keywords:split(p.keywords),location:p.location,placeId:p.placeId||null,dataId:p.dataId||null,placeName:p.placeName||'',lat:p.lat??null,lng:p.lng??null,mapsUrl:p.mapsUrl,hashtags:split(p.hashtags),names:e.names.slice(0,5),accounts:{x:split(p.x),tiktok:split(p.tiktok)},from:p.from||null,to:p.to||null};
}
async function testSource(id){
 const e=E();profile();e.tests[id]={status:'running'};renderData();
 try{const r=await apiFetch('api/test',{source:id});e.tests[id]={status:r.status,message:r.message,at:r.testedAt||new Date().toISOString()}}
 catch(err){e.tests[id]={status:'error',message:err.message,at:new Date().toISOString()}}
 save();renderData();
}
function syncOverlay(){
 const el=$('run'),srcs=API.sources.filter(s=>s.configured&&s.platform!=='ai');
 const res=SYNC&&SYNC.out?SYNC.out.results:null;
 const line=s=>{const r=res&&res.find(x=>x.source===s.id),st=r?r.status:'running',lab=ST[st]||ST.error;
  return '<div class="rst on"><span class="ic">'+(st==='running'?think(28):st==='ok'?IC.bars('#6945F5'):IC.warn('#D64A3A'))+'</span><span><b>'+esc(s.label)+'</b><span>'+esc(r?(r.message+(r.meta&&r.meta.note?' '+r.meta.note:'')):'نطلب الآراء من المصدر…')+'</span></span><span class="num">'+(r?fmt(r.count):'')+'</span></div>'};
 el.innerHTML='<div class="runin"><div class="row" style="gap:14px">'+(res?logo(52):think(52))+'<div><h2 id="runT">'+(res?'خلص السحب':'نسحب آراء الزوار')+'</h2><p class="lead">'+(res?'هذي نتيجة كل مصدر كما رجعت من الخدمة نفسها.':'الوكيل يتصل بالمصادر المفعّلة الحين. هذي الخطوة تاخذ من ثواني إلى دقيقة.')+'</p></div></div>'+
  '<div class="rsteps">'+srcs.map(line).join('')+'</div>'+
  (SYNC&&SYNC.error?(SYNC.auth?pwInline():'<div class="note bad">'+esc(SYNC.error)+'</div>'):'')+
  '<div class="row">'+(res?'<button class="btn pri" type="button" id="runGo" data-act="syncDone">'+spark(16)+(SYNC.added?'حلّلوا الآراء الجديدة ('+fmt(SYNC.added)+')':'رجوع')+'</button>':'')+(res||SYNC&&SYNC.error?'<button class="btn sm" type="button" data-act="syncClose">إغلاق</button>':'')+'</div></div>';
 el.classList.add('on');
}
async function doSync(){
 if(!API.ok||SYNC&&SYNC.running)return;
 const e=E(),p=profile(),payload=syncPayload();
 if(!payload.name&&!payload.mapsUrl){toast('أضيفوا اسم الفعالية أو رابط قوقل ماب.');return}
 if(!API.sources.some(s=>s.configured&&s.platform!=='ai')){toast('ما فيه أي مصدر مضاف في إعدادات الخادم.');return}
 SYNC={running:true};syncOverlay();
 try{
  const out=await apiFetch('api/collect',{event:payload});
  const at=out.finishedAt||new Date().toISOString(),idx=new Map(e.rows.map((r,i)=>[r.id,i]));let added=0,updated=0;
  for(const r of out.results){
   for(const x of r.rows||[]){
    const id='live:'+r.source+':'+x.extId;
    const row={id,text:x.text,url:/^https:\/\//.test(x.url||'')?x.url:'',date:x.date||null,period:seasonOf(x.date)||('مزامنة '+dAr(at.slice(0,10))),platform:SRC_PLAT[r.source]||x.platform||'other',stars:x.stars??null,kind:x.kind||'comment',official:!!x.official,author:x.author||null,likes:x.likes||0,origin:'live',source:r.source,syncedAt:at,needName:false};
    if(idx.has(id)){e.rows[idx.get(id)]=row;updated++}else{idx.set(id,e.rows.length);e.rows.push(row);added++}
   }
  }
  e.syncs.push({at,place:out.place?{name:out.place.name,placeId:out.place.placeId,dataId:out.place.dataId}:null,placeError:out.placeError||null,results:out.results.map(r=>({source:r.source,label:r.label,status:r.status,count:r.count,fetched:r.fetched||0,outOfRange:r.outOfRange||0,message:r.message,meta:r.meta||null}))});
  if(e.syncs.length>20)e.syncs=e.syncs.slice(-20);
  for(const r of out.results)if(r.status!=='not_configured')e.tests[r.source]={status:r.status,message:r.message,at};
  if(added||updated)e.lastUpload=today();
  SYNC={running:false,out,added,updated};save();syncOverlay();
 }catch(err){SYNC={running:false,auth:err.code==='auth',error:err.message};syncOverlay()}
}

/* ================= ١. صوت الزائر (البيانات) ================= */
let PEND=[],UP={docType:'survey',text:'',filter:false,newEv:false};
function qualityLines(){
 const L=B.log,lines=[];
 const add=(t,n,tip)=>lines.push('<div><span><b>'+esc(t)+'</b>'+(tip?'<div class="small">'+esc(tip)+'</div>':'')+'</span><span class="n">'+fmt(n)+'</span></div>');
 add('مواد دخلت التحليل',L.kept,'من أصل '+fmt(L.total)+' صفًا.');
 if(L.off)add('استُبعدت لأنها لا تخص الفعالية',L.off,Object.entries(L.offWhy).map(e=>e[0]+' ('+e[1]+')').join('، '));
 if(L.dup)add('مكررة (ما تنحسب مرتين)',L.dup);
 if(L.official)add('رسمية أو إعلامية أو إعلانية',L.official,'ما تنحسب كرأي زائر.');
 if(L.captions)add('عناوين منشورات وليست تعليقات',L.captions,'التعليقات تحت المنشورات هي رأي الزوار الحقيقي.');
 if(L.trunc)add('تقييمات نصها مقطوع',L.trunc,'كثير من النقد يكون في آخر التقييم.');
 if(L.undated)add('بلا تاريخ نشر دقيق',L.undated,'الفترة هنا تقريبية.');
 if(L.mistap)add('النجوم ما توافق النص',L.mistap,'مثل نجمة وحدة مع كلام إيجابي. اعتمدنا النص في المشاعر.');
 if(L.uncertain)add('غير محسومة',L.uncertain,'صنّفوها بالذكاء الاصطناعي أو راجعوها يدويًا.');
 if(L.questions)add('أسئلة قبل الزيارة',L.questions);
 return lines.join('');
}
function srcRow(s){
 const t=(E().tests||{})[s.id],st=!s.configured?'not_configured':t?t.status:null,lab=st?ST[st]:['لم يُختبر بعد','gold'];
 return '<div><span><b>'+esc(s.label)+'</b>'+(s.keyShape==='unexpected'?'<div class="small" style="color:var(--bad)">شكل المفتاح المحفوظ غير معتاد: مفاتيح Anthropic تبدأ بـ sk-ant-. غالبًا انلصق شي ثاني أو المفتاح ناقص.</div>':'')+'<div class="small">'+esc(!s.configured?'أضيفوا مفتاحه في إعدادات الخادم (راجعوا دليل التشغيل).':t?(t.message||'')+(t.at?' · '+timeAgo(t.at):''):'اضغطوا «اختبار» للتأكد أن المفتاح يعمل مع الخدمة الحقيقية.')+'</div></span><span class="row" style="gap:6px;flex-wrap:nowrap">'+chip(lab[0],lab[1])+(s.configured?'<button class="btn sm" type="button" data-act="testSrc" data-id="'+s.id+'"'+(st==='running'?' disabled':'')+'>اختبار</button>':'')+'</span></div>';
}
function syncHistory(){
 const s=E().syncs||[];if(!s.length)return '<p class="small">ما سويتوا أي سحب لهذي الفعالية بعد.</p>';
 return '<div class="scroll"><table><thead><tr><th>الوقت</th><th>المصدر</th><th>الحالة</th><th class="num">آراء</th></tr></thead><tbody>'+
  s.slice().reverse().slice(0,6).flatMap(x=>x.results.filter(r=>r.status!=='not_configured').map(r=>'<tr><td>'+esc(timeAgo(x.at))+'</td><td>'+esc(r.label)+'</td><td>'+chip((ST[r.status]||ST.error)[0],(ST[r.status]||ST.error)[1])+(r.status==='error'?'<div class="small">'+esc(r.message)+'</div>':'')+'</td><td class="num">'+fmt(r.count)+'</td></tr>')).join('')+'</tbody></table></div>';
}
function renderData(){
 const e=E(),p=profile(),all=rowsAll(),cnt={},org={live:0,historical:0,manual:0};all.forEach(r=>{cnt[r.platform]=(cnt[r.platform]||0)+1;org[r.origin||'manual']=(org[r.origin||'manual']||0)+1});
 const m=mode(),ls=lastSync(),docs=e.docs||[];
 let h=pageHead('١ · صوت الزائر','اكتبوا اسم الفعالية، والباقي على الوكيل','يتعرف عليها، يلقى مكانها وحساباتها ووسومها، يسحب آراء الزوار الحقيقية ويحللها.');
 h+='<div class="evbar"><select id="evSel" aria-label="اختيار الفعالية">'+Object.keys(S.events).map(k=>opt(k,S.events[k].name,S.cur)).join('')+'</select>'+
  (UP.newEv?'':'<button class="btn sm" type="button" data-act="newEvOpen">+ فعالية جديدة</button>')+(!e.builtin?'<button class="btn sm" type="button" data-act="delEv">حذف هذي الفعالية</button>':'')+
  '<div class="seg" role="group" aria-label="حالة الفعالية"><button type="button" data-act="mode" data-v="live" class="'+(m==='live'?'on':'')+'">قائمة</button><button type="button" data-act="mode" data-v="ended" class="'+(m==='ended'?'on':'')+'">انتهت</button></div></div>';
 if(UP.newEv)h+='<div class="namebox"><label for="nvName">'+spark(18)+'وش اسم فعاليتكم؟</label><div class="nrow"><input type="text" id="nvName" autocomplete="off" placeholder="مثال: ونتر وندرلاند الرياض"><button class="btn pri" type="button" data-act="newEv">'+spark(16,'#fff')+'ابدأ</button></div>'+
  '<label class="fld kwf">كلمات بحث إضافية <span class="small">(اختياري، توسّع الوصول)</span><input type="text" id="nvKw" autocomplete="off" placeholder="مثال: Winter Wonderland، ونتر وندرلاند، #ونتر_وندرلاند"></label>'+
  '<p class="small">بس الاسم يكفي. الوكيل يدوّر على المكان والحسابات الرسمية والوسوم ويسحب الآراء بنفسه، وإذا لقى أكثر من فعالية بنفس الاسم يسألكم.</p>'+(Object.keys(S.events).length>1||e.builtin?'<button class="btn sm ghost" type="button" data-act="newEvClose">إلغاء</button>':'')+'</div>';
 h+=discoveryCard();
 h+='<div class="side2"><div class="panel"><h3>البيانات الحالية</h3><div class="ql">'+
  '<div><span><b>'+ORIGIN.live+'</b><div class="small">'+(ls?'آخر سحب '+esc(timeAgo(ls.at)):'من المصادر اللي لقاها الوكيل')+'</div></span><span class="n">'+fmt(org.live)+'</span></div>'+
  (e.builtin?'<div><span><b>'+ORIGIN.historical+'</b><div class="small">جمعها الفريق في '+dAr(DATA.collected)+(e.useBuiltin?' · محفوظة وتدخل التحليل':' · موقوفة')+'</div></span><span class="row" style="gap:6px;flex-wrap:nowrap"><span class="n">'+fmt(org.historical)+'</span><button class="btn sm" type="button" data-act="toggleBuiltin">'+(e.useBuiltin?'إيقافها':'تشغيلها')+'</button></span></div>':'')+
  (org.manual?'<div><span><b>من مستنداتكم</b><div class="small">استبيانات وملاحظات الفريق</div></span><span class="n">'+fmt(org.manual)+'</span></div>':'')+
  (docs.length?'<div><span><b>مستندات داعمة</b><div class="small">'+fmt(docs.reduce((s,d)=>s+d.paras.length,0))+' فقرة · ما تنحسب آراء زوار</div></span><span class="n">'+fmt(docs.length)+'</span></div>':'')+'</div>'+
  '<div class="chips" style="margin-top:10px">'+['gmaps','tiktok','x','other'].filter(k=>cnt[k]).map(k=>chip(PLAT[k]+' '+fmt(cnt[k]))).join('')+'</div>'+
  (all.length?'<div class="row" style="margin-top:12px"><button class="btn sm" type="button" data-act="runAll">'+spark(14)+'حلّلوا البيانات الحالية</button></div>':'')+'</div>'+
  (B.log.total?'<div class="panel"><h3>جودة البيانات</h3><div class="ql">'+qualityLines()+'</div></div>':'')+'</div>';
 if(API.ok)h+='<details class="more"><summary><span>حالة المصادر وسجل السحب <small>· '+API.sources.filter(s=>s.configured).length+' من '+API.sources.length+' مصادر مفعّلة</small></span></summary><div class="in"><div class="ql">'+API.sources.map(srcRow).join('')+'</div><h4 style="margin-top:16px;font-size:15px">سجل السحب</h4>'+syncHistory()+'</div></details>';
 h+='<details class="more" id="supDocs"'+(UP.docsOpen?' open':'')+'><summary><span>إضافة تقارير ومستندات داعمة (اختياري) <small>· لمعلومات داخلية ما تنشر على الإنترنت</small></span></summary><div class="in stack" style="gap:12px">'+
  '<p class="small" style="margin:0">التحليل ما يحتاج أي ملف. استخدموا هذا فقط إذا عندكم معلومات داخلية: استبيانات رضا، تقارير تشغيل أو حضور، تقارير مواسم سابقة، أو ملاحظات جمعها فريقكم. الوكيل يضمّها للتحليل مع الآراء اللي سحبها.</p>'+
  '<label class="fld">نوع المستند<select id="upDoc">'+Object.keys(DOCT).map(k=>opt(k,DOCT[k]+(VOICE[k]?' (يُحسب آراء زوار)':' (سياق داعم)'),UP.docType)).join('')+'</select></label>'+
  '<label class="drop" id="drop">'+logo(36)+'<input type="file" id="fFile" multiple accept=".pdf,.docx,.xlsx,.csv,.json,.txt"><b>اختاروا ملفات أو اسحبوها هنا</b><span class="small">PDF أو Word أو Excel أو CSV أو نص</span></label>'+
  '<label class="fld">أو الصقوا النص<textarea id="upText" placeholder="'+(VOICE[UP.docType]?'سطر لكل رأي':'الصقوا نص التقرير')+'">'+esc(UP.text)+'</textarea></label>'+
  (PEND.length?'<div class="ql">'+PEND.map((f,i)=>'<div><span><b>'+esc(f.name)+'</b> <span class="small">'+esc(DOCT[f.type])+' · '+fmt(f.rows?f.rows.length:f.paras.length)+(f.rows?' رأيًا':' فقرة')+'</span></span><button class="btn sm" type="button" data-act="rmPend" data-i="'+i+'">إزالة</button></div>').join('')+'</div>':'')+
  (VOICE[UP.docType]?'<label class="chk"><input type="checkbox" id="upFilter"'+(UP.filter?' checked':'')+'> اقبلوا فقط النصوص اللي تذكر اسم الفعالية</label>':'')+
  '<div class="row"><button class="btn" type="button" data-act="analyze">أضيفوها للتحليل</button><span class="small" id="upInfo">إضافة الملف نفسه مرتين ما تضاعف الأعداد.</span></div>'+
  (e.sources.length||docs.length?'<div class="ql">'+e.sources.map(s=>'<div><span><b>'+esc(s.name)+'</b> <span class="small">'+fmt(s.n)+' صفًا · '+esc(s.plat)+' · '+dAr(s.at)+'</span></span><button class="btn sm" type="button" data-act="rmSrc" data-id="'+esc(s.id)+'">حذف</button></div>').join('')+
   docs.map(d=>'<div><span><b>'+esc(d.name)+'</b> <span class="small">'+esc(DOCT[d.type]||'')+' · '+fmt(d.paras.length)+' فقرة · '+dAr(d.at)+'</span></span><button class="btn sm" type="button" data-act="rmDoc" data-id="'+esc(d.id)+'">حذف</button></div>').join('')+'</div>':'')+'</div></details>';
 h+='<details class="more"><summary><span>تعديل ما اكتشفه الوكيل <small>· اختياري، إذا تبون تصححون شي</small></span></summary><div class="in stack" style="gap:10px"><div class="side2" style="margin-top:0">'+
  '<label class="fld">الموقع<input type="text" data-pf="location" value="'+esc(p.location)+'"></label>'+
  '<label class="fld">المنطقة الإدارية<select data-pf="region"><option value="">—</option>'+geaRegions().map(r=>opt(r,r,geaRegion())).join('')+'</select></label>'+
  '<label class="fld">رابط قوقل ماب<input type="text" data-pf="mapsUrl" value="'+esc(p.mapsUrl)+'" dir="ltr"></label>'+
  '<label class="fld">كلمات بحث إضافية<input type="text" data-pf="keywords" value="'+esc(p.keywords||'')+'" placeholder="أسماء أخرى، أماكن، وسوم"></label>'+
  '<label class="fld">الوسوم<input type="text" data-pf="hashtags" value="'+esc(p.hashtags)+'"></label>'+
  '<label class="fld">حسابات X<input type="text" data-pf="x" value="'+esc(p.x)+'" dir="ltr"></label>'+
  '<label class="fld">حسابات تيك توك<input type="text" data-pf="tiktok" value="'+esc(p.tiktok)+'" dir="ltr"></label>'+
  '<div class="row" style="align-items:end"><label class="fld">من تاريخ<input type="date" data-pf="from" value="'+esc(p.from)+'"></label><label class="fld">إلى تاريخ<input type="date" data-pf="to" value="'+esc(p.to)+'"></label></div></div>'+
  '<p class="small" style="margin:0">لو غيّرتوا الرابط، يعتمده الوكيل بدل المكان اللي لقاه.</p>'+
  '<label class="fld">أسماء الفعالية (سطر لكل اسم)<textarea id="sNames">'+esc(e.names.join('\n'))+'</textarea></label>'+
  '<label class="fld">كلمات تستبعد فعاليات أو أماكن ثانية<textarea id="sExcl">'+esc(e.excl.join('\n'))+'</textarea></label>'+
  '<div class="row"><button class="btn pri" type="button" data-act="saveSet">حفظ</button><button class="btn" type="button" data-act="resetAll">مسح كل شي والبدء من جديد</button></div></div></details>';
 $('v-data').innerHTML=h;
 if(UP.newEv)setTimeout(()=>{try{$('nvName').focus()}catch(x){}},30);
}


/* ================= الوكيل يتعرف على الفعالية من اسمها ================= */
let DISC=null;
const DSTEP=[['place','تحديد المكان في قوقل ماب'],['web','البحث في الويب عن الحسابات والوسوم'],['xtags','الوسوم المستخدمة فعلًا في X']];
const DST={ok:['تم','pur'],not_found:['ما لقينا','gold'],not_configured:['غير مضاف',''],error:['فشل','bad'],ambiguous:['يحتاج اختياركم','gold'],running:['جارٍ البحث…','gold']};
const SRCN={google_places:'قوقل ماب',serpapi_maps:'قوقل ماب (SerpApi)',web:'صفحة ويب',x:'منشورات X'};
const splitL=s=>String(s||'').split(/[,،\n]+/).map(x=>x.trim()).filter(Boolean);
const joinU=(a,b)=>{const out=splitL(a),low=out.map(x=>x.toLowerCase());(b||[]).forEach(x=>{if(!low.includes(String(x).toLowerCase())){out.push(x);low.push(String(x).toLowerCase())}});return out.join('، ')};
function regionFrom(txt){const R=geaRegions(),t=String(txt||'');for(const r of R)if(t.includes(r))return r;for(const k in GEA_CITY)if(t.includes(k)&&R.includes(GEA_CITY[k]))return GEA_CITY[k];return ''}
function applyDiscovery(e,d){
 const p=profile(),P=d.profile||{};
 if(P.placeId||P.dataId){p.placeId=P.placeId||'';p.dataId=P.dataId||'';p.placeName=P.placeName||'';p.lat=P.lat??null;p.lng=P.lng??null;if(P.mapsUrl)p.mapsUrl=P.mapsUrl}
 if(P.location&&!p.location)p.location=P.location;
 if(!p.region){const r=regionFrom(P.adminArea)||regionFrom(P.location)||regionFrom(P.city);if(r)p.region=r}
 p.hashtags=joinU(p.hashtags,P.hashtags);
 p.x=joinU(p.x,(P.accounts&&P.accounts.x)||[]);p.tiktok=joinU(p.tiktok,(P.accounts&&P.accounts.tiktok)||[]);p.instagram=joinU(p.instagram,(P.accounts&&P.accounts.instagram)||[]);
 if(P.website)p.website=P.website;if(P.season)p.season=P.season;
 (P.names||[]).forEach(n=>{if(n&&!e.names.some(x=>x.toLowerCase()===String(n).toLowerCase()))e.names.push(n)});
 e.discovery={status:d.status,at:d.at||new Date().toISOString(),query:d.query,steps:d.steps||[],evidence:d.evidence||{}};
}
function hasPw(){try{return !!sessionStorage.getItem('ea-pw')}catch(e){return false}}
function pwInline(){return '<div class="pwbox"><label class="fld">'+(hasPw()?'كلمة المرور غير صحيحة، اكتبوها مرة ثانية':'الموقع محمي بكلمة مرور. اكتبوها مرة وحدة لهذي الجلسة')+'<input type="password" id="pwRun" autocomplete="current-password"></label><button class="btn pri" type="button" data-act="pwRetry">'+spark(16,'#fff')+'دخول وكمّلوا</button></div>'}
function discOverlay(){
 const el=$('run'),d=DISC&&DISC.out,run=DISC&&DISC.running,amb=d&&d.status==='ambiguous';
 const line=([id,lab])=>{const s=d&&d.steps.find(x=>x.id===id),st=s?s.status:run?'running':'not_configured',L=DST[st]||DST.error;
  return '<div class="rst on"><span class="ic">'+(st==='running'?think(28):st==='ok'?spark(22):st==='error'?IC.warn('#D64A3A'):IC.bubble('#6945F5'))+'</span><span><b>'+esc(lab)+'</b><span>'+esc(s?s.message:run?'الوكيل يبحث الحين…':'')+'</span></span><span class="num">'+chip(L[0],L[1])+'</span></div>'};
 const fail=DISC&&DISC.error&&!d;
 let h='<div class="runin"><div class="row" style="gap:14px">'+(run?think(52):logo(52))+'<div><h2 id="runT">'+(fail?(DISC.auth?'نحتاج كلمة مرور الموقع':'ما قدرنا نكمّل'):run?'الوكيل يتعرف على «'+esc(DISC.name)+'»':amb?(d.confirm?'هل هذا مكان «'+esc(DISC.name)+'»؟':'أي فعالية تقصدون؟'):'تعرّفنا على الفعالية')+'</h2><p class="lead">'+(fail?(DISC.auth?'بعدها يكمّل الوكيل البحث عن «'+esc(DISC.name)+'» على طول.':''):run?'يدوّر على مكانها وحساباتها الرسمية ووسومها. ما تحتاجون تسوون شي.':amb?(d.confirm?'قوقل ماب رجّع مكان اسمه يختلف عن اسم الفعالية. إذا هو مكانها اختاروه، وإذا لا كمّلوا بدونه.':'لقينا أكثر من نتيجة بنفس الاسم. اختاروا المقصودة ونكمّل.'):'كل معلومة تحت جايّة من مصدر حقيقي. الحين نسحب آراء الزوار.')+'</p></div></div>';
 if(fail){h+=(DISC.auth?pwInline():'<div class="note bad">'+esc(DISC.error)+'</div>')+'<div class="row"><button class="btn sm" type="button" data-act="discClose">إغلاق</button></div></div>';el.innerHTML=h;el.classList.add('on');setTimeout(()=>{try{$('pwRun').focus()}catch(x){}},30);return}
 h+='<div class="rsteps">'+DSTEP.filter(([id])=>!(amb&&id!=='place'&&!(d.steps||[]).some(s=>s.id===id))).map(line).join('')+'</div>';
 if(amb)h+='<div class="cands">'+d.candidates.map((c,i)=>'<button type="button" class="cand" data-act="pickCand" data-i="'+i+'"><b>'+esc(c.name)+'</b><span>'+esc(c.address||'')+'</span>'+(c.reviews?'<span class="small">'+fmt(c.reviews)+' تقييمًا في قوقل ماب</span>':'')+'</button>').join('')+'</div><div class="row"><button class="btn" type="button" data-act="noPlace">ولا واحد منها، كمّلوا بدون مكان</button></div>';
 if(DISC&&DISC.error)h+='<div class="note bad">'+esc(DISC.error)+'</div>';
 h+='<div class="row">'+(!run?'<button class="btn sm" type="button" data-act="discClose">إغلاق</button>':'')+'</div></div>';
 el.innerHTML=h;el.classList.add('on');
}
async function startAgent(place,noPlace){
 const e=E();
 if(!API.ok){e.discovery={status:'offline',at:new Date().toISOString(),query:e.name,steps:[],evidence:{}};save();render();return}
 DISC={running:true,name:e.name};discOverlay();
 try{
  const kws=splitL(profile().keywords),out=await apiFetch('api/discover',Object.assign({name:e.name,keywords:kws},place?{place}:noPlace?{noPlace:true}:{}));
  DISC={running:false,name:e.name,out};
  if(out.status==='ambiguous'){discOverlay();return}
  applyDiscovery(e,out);save();discOverlay();
  const hasSrc=API.sources.some(s=>s.configured&&s.platform!=='ai');
  if(hasSrc&&out.status!=='unavailable')setTimeout(()=>{if(DISC&&!DISC.running){DISC=null;doSync()}},1100);
 }catch(err){DISC={running:false,name:e.name,place:place||null,noPlace:!!noPlace,auth:err.code==='auth',error:err.message};discOverlay()}
}
function discoveryCard(){
 const e=E(),p=profile(),d=e.discovery;
 const ev=(d&&d.evidence)||{},src=(f)=>{const x=(ev[f]||[])[0];return x?chip(SRCN[x.source]||x.source,''):''};
 const lnk=(v,f)=>{const x=(ev[f]||[]).find(o=>o.value===v||o.value==='@'+v);return x&&x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener" title="'+esc(SRCN[x.source]||'')+'">'+esc(v)+'</a>':esc(v)};
 const rows=[];
 if(p.placeName||p.placeId)rows.push(['المكان في قوقل ماب',lnk(p.placeName||p.location,'place')+(p.location&&p.placeName?'<div class="small">'+esc(p.location)+'</div>':''),src('place')]);
 else if(p.location)rows.push(['الموقع',esc(p.location),src('location')]);
 if(p.region)rows.push(['المنطقة',esc(p.region),'']);
 const kwl=splitL(p.keywords);if(kwl.length)rows.push(['كلمات البحث',kwl.map(k=>'<span class="tagv"><bdi>'+esc(k)+'</bdi></span>').join(' '),chip('منكم','')]);
 const hs=splitL(p.hashtags);if(hs.length)rows.push(['الوسوم',hs.map(h=>{const x=(ev.hashtags||[]).find(o=>o.value===h);return '<span class="tagv">'+(x&&x.url?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener"><bdi>'+esc(h)+'</bdi></a>':'<bdi>'+esc(h)+'</bdi>')+(x&&x.posts?'<small> · '+x.posts+' منشورات في X</small>':'')+'</span>'}).join(' '),'']);
 [['x','حسابات X'],['tiktok','حسابات تيك توك'],['instagram','حسابات إنستقرام']].forEach(([k,l])=>{const a=splitL(p[k]);if(a.length)rows.push([l,a.map(v=>'<span class="tagv" dir="ltr">'+lnk(v.replace(/^@/,''),k).replace(/^/,'@')+'</span>').join(' '),src(k)])});
 if(p.season&&p.season.from)rows.push(['الموسم حسب المصادر',esc(dAr(p.season.from)+(p.season.to?' ← '+dAr(p.season.to):'')),src('season')]);
 let h='<div class="agent"><div class="ahead"><span class="aico">'+logo(34)+'</span><div><h3>ما اكتشفه الوكيل عن «'+esc(e.name)+'»</h3><p class="small">'+(d&&d.at&&d.status!=='offline'?'آخر بحث '+esc(timeAgo(d.at))+' · كل معلومة مربوطة بمصدرها':e.builtin?'معلومات أدخلها الفريق سابقًا لهذي الفعالية':'')+'</p></div></div>';
 if(rows.length)h+='<div class="facts2">'+rows.map(r=>'<div><span class="k">'+esc(r[0])+'</span><span class="v">'+r[1]+'</span><span>'+(r[2]||'')+'</span></div>').join('')+'</div>';
 if(d&&d.steps&&d.steps.length){const miss=d.steps.filter(s=>s.status!=='ok');if(miss.length)h+='<div class="ql" style="margin-top:10px">'+miss.map(s=>'<div><span><b>'+esc(s.label)+'</b><div class="small">'+esc(s.message||'')+'</div></span>'+chip((DST[s.status]||DST.error)[0],(DST[s.status]||DST.error)[1])+'</div>').join('')+'</div>'}
 if(!API.checked)h+='<div class="loading" style="padding:12px">'+think(30)+'<span>نتحقق من الخادم…</span></div>';
 else if(!API.ok)h+='<div class="note" style="margin-top:12px">البحث عن الفعالية وسحب الآراء يشتغل من نسخة الموقع المنشورة على الخادم، لأن مفاتيح المصادر محفوظة هناك. هذي الصفحة معاينة بدون خادم'+(rowsAll().length?'، والتحليل تحت مبني على البيانات الموجودة.':'، فما نقدر نجيب آراء لهذي الفعالية من هنا.')+'</div>';
 else h+='<div class="row" style="margin-top:14px"><button class="btn pri" type="button" data-act="agent">'+spark(16)+(d&&d.status!=='offline'?'حدّثوا: ابحثوا واسحبوا الآراء الجديدة':'خلّوا الوكيل يبحث ويسحب الآراء')+'</button>'+(lastSync()?'<span class="small">آخر سحب: '+esc(timeAgo(lastSync().at))+'</span>':'')+'</div>';
 return h+'</div>';
}

/* ================= تقارير ومستندات داعمة (اختياري) ================= */
const DOCT={survey:'استبيان رضا الزوار',team:'ملاحظات جمعها فريق التنظيم',ops:'تقرير تشغيلي',attendance:'تقرير حضور',prev:'تقرير فعالية سابقة',other:'مستند آخر'};
const VOICE={survey:1,team:1};
let JSZ=null;
function loadJSZip(){if(window.JSZip)return Promise.resolve(window.JSZip);if(JSZ)return JSZ;JSZ=new Promise((res,rej)=>{const s=document.createElement('script');s.src='vendor/jszip.min.js';s.onload=()=>res(window.JSZip);s.onerror=()=>{JSZ=null;rej(new Error('تعذّر تحميل قارئ الملفات'))};document.head.appendChild(s)});return JSZ}
async function loadPDF(){const lib=await import(new URL('vendor/pdf.min.js',location.href).href);lib.GlobalWorkerOptions.workerSrc=new URL('vendor/pdf.worker.min.js',location.href).href;return lib}
const xmlText=s=>s.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
async function readDocx(buf){const z=await (await loadJSZip()).loadAsync(buf),f=z.file('word/document.xml');if(!f)throw new Error('ملف Word غير صالح');
 const x=await f.async('string');return (x.match(/<w:p[ >][\s\S]*?<\/w:p>/g)||[]).map(p=>xmlText((p.match(/<w:t[^>]*>[\s\S]*?<\/w:t>|<w:tab\/>/g)||[]).map(t=>t==='<w:tab/>'?' ':t).join(''))).join('\n')}
async function readXlsx(buf){const z=await (await loadJSZip()).loadAsync(buf);const ss=z.file('xl/sharedStrings.xml'),shared=ss?((await ss.async('string')).match(/<si>[\s\S]*?<\/si>/g)||[]).map(s=>xmlText((s.match(/<t[^>]*>[\s\S]*?<\/t>/g)||[]).join(''))):[];
 const sh=Object.keys(z.files).filter(n=>/^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort((a,b)=>parseInt(a.match(/\d+/))-parseInt(b.match(/\d+/)))[0];if(!sh)throw new Error('ما فيه أوراق');
 const x=await z.file(sh).async('string'),col=r=>{let n=0;for(const ch of r.replace(/\d+/g,''))n=n*26+ch.charCodeAt(0)-64;return n-1};
 return (x.match(/<row[\s\S]*?<\/row>/g)||[]).map(r=>{const out=[];(r.match(/<c [^>]*?(?:\/>|>[\s\S]*?<\/c>)/g)||[]).forEach(c=>{const ref=(c.match(/r="([A-Z]+)\d+"/)||[])[1],t=(c.match(/t="(\w+)"/)||[])[1],v=(c.match(/<v>([\s\S]*?)<\/v>/)||[])[1],is=(c.match(/<is>([\s\S]*?)<\/is>/)||[])[1];
  const val=t==='s'?shared[+v]:t==='inlineStr'?xmlText(is||''):v!=null?xmlText(v):'';if(ref)out[col(ref)]=val});return Array.from(out,v=>v==null?'':String(v))})}
async function readPdf(buf){const lib=await loadPDF(),doc=await lib.getDocument({data:new Uint8Array(buf)}).promise;let t='';
 for(let i=1;i<=Math.min(doc.numPages,60);i++){const c=await (await doc.getPage(i)).getTextContent();t+=c.items.map(it=>it.str+(it.hasEOL?'\n':' ')).join('')+'\n'}return t}
const paras=t=>String(t).split(/\n+/).map(s=>s.replace(/\s+/g,' ').trim()).filter(s=>s.length>=12).slice(0,400).map(s=>s.slice(0,600));
async function readSupport(f,type){
 const n=f.name.toLowerCase(),voice=!!VOICE[type];
 if(/\.(csv|json)$/.test(n)){const txt=await f.text();if(voice)return {rows:parseFile(f.name,txt)};return {paras:/\.json$/.test(n)?paras(JSON.stringify(JSON.parse(txt),null,1)):paras(parseCSV(txt).map(r=>r.filter(Boolean).join(' · ')).join('\n'))}}
 if(/\.txt$/.test(n)){const txt=await f.text();return voice?{rows:objsToRows(paras(txt).map(t=>({text:t})))}:{paras:paras(txt)}}
 if(/\.xlsx$/.test(n)){const t=await readXlsx(await f.arrayBuffer());if(t.length<1)throw new Error('ما فيه صفوف');
  if(voice){const hd=t[0].slice();if(!hd.some(x=>COLS.text.map(hk).includes(hk(x)))){let bi=0,bl=-1;hd.forEach((x,i)=>{const l=t.slice(1,60).reduce((s,r)=>s+String(r[i]||'').length,0);if(l>bl){bl=l;bi=i}});hd[bi]='text'}
   return {rows:objsToRows(t.slice(1).map(r=>{const o={};hd.forEach((x,i)=>o[x]=r[i]);return o}))}}
  return {paras:paras(t.map(r=>r.filter(Boolean).join(' · ')).join('\n'))}}
 if(/\.docx$/.test(n)){const t=await readDocx(await f.arrayBuffer());return voice?{rows:objsToRows(paras(t).map(x=>({text:x})))}:{paras:paras(t)}}
 if(/\.pdf$/.test(n)){const t=await readPdf(await f.arrayBuffer());if(!paras(t).length)throw new Error('ما فيه نص قابل للقراءة، غالبًا ملف مصوّر');return voice?{rows:objsToRows(paras(t).map(x=>({text:x})))}:{paras:paras(t)}}
 throw new Error('صيغة غير مدعومة');
}
async function addFiles(list){
 const bad=[];$('upInfo').textContent='نقرأ الملفات…';
 for(const f of list){if(f.size>15*1024*1024){bad.push(f.name+' (أكبر من 15MB)');continue}
  try{const r=await readSupport(f,UP.docType);const n=r.rows?r.rows.length:r.paras.length;if(!n)throw new Error('ما فيه نصوص');PEND.push(Object.assign({name:f.name,type:UP.docType},r))}catch(e){bad.push(f.name+' ('+((e&&e.message)||'تعذّرت القراءة')+')')}}
 renderData();
 $('upInfo').textContent=bad.length?'ما قدرنا نقرأ: '+bad.join('، '):'جاهزة: '+PEND.map(f=>f.name+' ('+fmt(f.rows?f.rows.length:f.paras.length)+(f.rows?' رأيًا':' فقرة')+')').join('، ')+'. اضغطوا «أضيفوها للتحليل».';
}
function doImport(){
 const files=PEND.slice(),e=E();e.docs=e.docs||[];
 const txt=UP.text.trim();if(txt)files.push(VOICE[UP.docType]?{name:'نص ملصوق',type:UP.docType,rows:objsToRows(paras(txt).map(l=>({text:l})))}:{name:'نص ملصوق',type:UP.docType,paras:paras(txt)});
 if(!files.length||!files.some(f=>(f.rows||f.paras||[]).length)){toast('اختاروا ملفًا أو الصقوا نصًا أولًا.');return}
 const ex=new Set(e.rows.map(r=>r.id));let added=0,same=0,docs=0;
 for(const f of files){const sid='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  if(f.paras){if(f.paras.length){e.docs.push({id:sid,name:f.name,type:f.type,at:today(),paras:f.paras});docs++}continue}
  let n=0;const pl=new Set();
  for(const r of f.rows){
   const platform=r.platform||(r.stars!=null?'gmaps':'other'),kind=platform==='gmaps'?'review':'comment';
   const period=r.season||seasonOf(r.date)||'مستندات '+dAr(today());
   const id='u'+hash((r.oid||'')+'|'+r.text+'|'+r.date+'|'+r.url);
   if(ex.has(id)){same++;continue}ex.add(id);
   e.rows.push({id,text:r.text,url:r.url,date:r.date||null,period,platform,stars:platform==='gmaps'?r.stars:null,kind,needName:UP.filter,src:sid,origin:'manual',docType:f.type});
   n++;added++;pl.add(PLAT[platform]);
  }
  if(n)e.sources.push({id:sid,name:f.name,n,plat:DOCT[f.type]||[...pl].join('، '),at:today()});
 }
 e.lastUpload=today();PEND=[];UP.text='';save();
 if(added){S.ui.period='all';S.ui.plat='all';S.ui.area='all';save();runAnalysis('results')}else render();
 toast((added?'أُضيف '+added+' رأيًا'+(same?' ('+same+' موجود من قبل)':'')+'. ':'')+(docs?'أُضيف '+docs+' مستند داعم، ويظهر أثره في النتائج والقرارات.':''));
}
/* المستندات الداخلية: نقرأ كل فقرة بنفس مصنّف الجوانب في المحرّك، بدون ما نحسبها آراء زوار */
let DOCI=null;
function docInsights(){
 const ds=E().docs||[],key=ds.map(d=>d.id).join(',');if(DOCI&&DOCI.key===key)return DOCI.v;
 const A={};let n=0;
 ds.forEach(d=>d.paras.forEach(t=>{n++;const c=EA.classify(t,null);(c.aspects||[]).forEach(x=>{if(!ASP[x.a])return;const o=A[x.a]=A[x.a]||{a:x.a,n:0,neg:0,pos:0,ex:[]};o.n++;if(x.p==='neg'||x.p==='mix')o.neg++;if(x.p==='pos')o.pos++;if(o.ex.length<3)o.ex.push({doc:d.name,type:d.type,text:t})})}));
 const v={docs:ds.length,paras:n,aspects:Object.values(A).sort((p,q)=>q.n-p.n)};DOCI={key,v};return v;
}
/* ================= التحليل الإحصائي للعلاقات (χ²) — الحساب في stats.js ================= */
let STR=null;
function statLabels(){const L={};Object.keys(PLAT).forEach(k=>L[k]=PLAT[k]);AK.forEach(a=>L[a]=ASP[a].label);(EA.AREAS||[]).forEach(a=>L[a[0]]=a[1]);V.periods.forEach(p=>L[p]=plabel(p));return L}
function statRun(){
 const sc=B.items.filter(i=>(S.ui.plat==='all'||i.platform===S.ui.plat)&&(S.ui.area==='all'||i.areas.includes(S.ui.area))&&(S.ui.period==='all'||i.period===S.ui.period));
 const key=sc.length+'|'+S.ui.plat+S.ui.area+S.ui.period+'|'+sc.reduce((s,i)=>s+(i.sent||'').length+(i.aspects||[]).length,0);
 if(STR&&STR.key===key)return STR.v;
 const v=STATS.run(sc,{label:statLabels()});STR={key,v};return v;
}
const SFMT=x=>x==null?'—':x<0.001?'< 0.001':x.toFixed(3);
const isBad=k=>k==='neg'||k==='low',isGood=k=>k==='pos'||k==='high';
function statFindTxt(t,f){
 const what=t.id==='stars'?(isBad(f.row)?'رضاهم منخفض':isGood(f.row)?'رضاهم مرتفع':'رضاهم متوسط'):(f.row==='neg'?'سلبية':f.row==='pos'?'إيجابية':'محايدة');
 const dir=f.z>0?'أكثر':'أقل';
 return '«'+f.colLabel+'»: الآراء '+(t.id==='stars'?'اللي ':'ال')+what+' '+dir+' من المتوقع، '+fmt(f.obs)+' من '+fmt(f.colN)+' ('+pc(f.share)+') مقابل '+pc(f.restShare)+' في باقي الفئات.';
}
function statRec(t){
 if(!t.sig)return 'الفروق هنا ممكن تكون صدفة، فلا تبنون عليها قرار. تابعوا المؤشر مع زيادة الآراء.';
 const f=t.findings.find(x=>isBad(x.row)&&x.z>0),g=t.findings.find(x=>isGood(x.row)&&x.z>0);
 if(!f)return g?'«'+g.colLabel+'» نقطة قوة واضحة. حافظوا على اللي تسوونه فيها وانقلوه للفئات الثانية.':'العلاقة موجودة بس بدون فئة سلبية بارزة. راجعوا الجدول لتشوفون مكان الفرق.';
 const head='ابدؤوا بـ«'+f.colLabel+'» لأن السلبي فيها '+pc(f.share)+' مقابل '+pc(f.restShare)+' في الباقي. ';
 if((t.id==='aspect'||t.id==='stars')&&ASP[f.col])return head+ASP[f.col].now;
 if(t.id==='source')return head+'تابعوا هالقناة بشكل خاص: ردّوا على المنشورات فيها، وشوفوا وش يميّز جمهورها أو نوع التجربة اللي يتكلمون عنها.';
 if(t.id==='period')return head+'قارنوا وش اختلف في هالفترة: الازدحام، الأسعار، ساعات التشغيل، أو تجارب جديدة انضافت.';
 if(t.id==='area')return head+'زوروا المنطقة وتحققوا من تجربتها على الأرض، وقارنوها بأحسن منطقة عندكم.';
 return head;
}
function statPlain(t){
 const what=t.id==='stars'?'رضا الزوار (النجوم)':'مشاعر الزوار',by={source:'حسب المصدر',period:'حسب الفترة',aspect:'حسب موضوع الرأي',area:'حسب المنطقة',stars:'حسب موضوع الرأي'}[t.id]||'';
 if(t.sig)return 'نعم، '+what+' تختلف '+by+'، والفرق حقيقي ومو صدفة.';
 return 'لا، الفرق في '+what+' '+by+' صغير، وممكن يكون صدفة.';
}
function statBars(t){
 /* شريط لكل فئة: نسبة السلبي/المحايد/الإيجابي داخلها، مع «الكل» كمرجع فوق */
 const cls={neg:'n',neu:'u',pos:'p',low:'n',mid:'u',high:'p'},ord=['neg','low','neu','mid','pos','high'].filter(k=>t.rowKeys.includes(k));
 const ix=k=>t.rowKeys.indexOf(k);
 const seg=(vals,tot)=>ord.map(k=>{const v=vals[ix(k)],w=tot?v/tot*100:0;return w?'<i class="'+cls[k]+'" style="width:'+w.toFixed(2)+'%" title="'+esc(t.rowLabels[ix(k)]+': '+v+' من '+tot+' ('+Math.round(w)+'%)')+'">'+(w>=9?Math.round(w)+'%':'')+'</i>':''}).join('');
 const badge=j=>{const k=t.colKeys[j],f=t.findings.filter(x=>x.col===k&&x.z>0);if(!t.sig||!f.length)return '';const bad=f.find(x=>isBad(x.row)),good=f.find(x=>isGood(x.row));
  return bad?'<span class="sb bad">سلبي أكثر من المعتاد</span>':good?'<span class="sb good">إيجابي أكثر من المعتاد</span>':'<span class="sb">محايد أكثر من المعتاد</span>'};
 const order=t.colKeys.map((k,j)=>j).sort((a,b)=>{const nb=ix(ord[0]);return (t.table[nb][b]/t.colsTot[b])-(t.table[nb][a]/t.colsTot[a])});
 let h='<div class="sbars"><div class="sbrow all"><span class="sl">الكل <small>'+fmt(t.n)+' رأي</small></span><span class="sbar">'+seg(t.rowsTot,t.n)+'</span><span></span></div>';
 h+=order.map(j=>'<div class="sbrow"><span class="sl">'+esc(t.colLabels[j])+' <small>'+fmt(t.colsTot[j])+' رأي</small></span><span class="sbar">'+seg(t.table.map(r=>r[j]),t.colsTot[j])+'</span>'+badge(j)+'</div>').join('');
 h+='</div><div class="slegend small">'+ord.map(k=>'<span><i class="'+cls[k]+'"></i>'+esc(t.rowLabels[ix(k)])+'</span>').join('')+'<span>الفئات مرتبة من الأكثر سلبية</span></div>';
 return h;
}
function statMeter(t){
 const lv=['ضعيفة جدًا','ضعيفة','متوسطة','قوية'],cur=lv.indexOf(t.strength);
 return '<div class="smeter"><span class="small">قوة العلاقة</span><span class="steps">'+lv.map((l,i)=>'<i class="'+(i<=cur?'on':'')+(i===cur?' cur':'')+'">'+l+'</i>').join('')+'</span></div>';
}
function statSection(){
 if(typeof STATS==='undefined')return '';
 const R=statRun(),T=R.tests,sel=T.find(t=>t.id===S.ui.stat&&t.ok)||T.find(t=>t.ok&&t.sig)||T.find(t=>t.ok)||T[0],view=S.ui.statView||'obs';
 let h='<div class="sec stat"><div class="sech"><h3>'+IC.bars('#6945F5')+'التحليل الإحصائي للعلاقات <small class="en">Statistical Relationship Analysis</small></h3><p>هل آراء الزوار تختلف فعلًا حسب المصدر أو الفترة أو الموضوع، ولا الفروق صدفة؟ فحصنا '+fmt(R.done)+' علاقات، و'+(R.sig?fmt(R.sig)+' منها فرقها حقيقي.':'ولا وحدة منها فرقها حقيقي.')+'</p></div>';
 h+='<div class="schips" role="tablist">'+T.map(t=>'<button type="button" role="tab" class="schip'+(t===sel?' on':'')+(t.ok?'':' off')+'" data-act="statSel" data-v="'+t.id+'"'+(t.ok?'':' title="'+esc(t.why)+'"')+'><b>'+esc(t.name.replace('مشاعر الزائر × ','المشاعر حسب ').replace('مستوى الرضا (النجوم) × ','النجوم حسب '))+'</b>'+(t.ok?(t.sig?chip('فرق حقيقي','gold'):chip('ممكن صدفة','')):chip('بيانات غير كافية',''))+'</button>').join('')+'</div>';
 if(!sel||!sel.ok){h+='<div class="empty">'+esc(sel?sel.why:'ما فيه بيانات كافية لأي اختبار.')+'</div></div>';return h}
 const t=sel;
 h+='<div class="sverd '+(t.sig?'yes':'no')+'">'+(t.sig?spark(20):IC.bubble('#777487'))+'<span><b>'+esc(statPlain(t))+'</b><span class="small">بناءً على '+fmt(t.n)+' رأي. العلاقة ما تعني إن واحد يسبّب الثاني.</span></span></div>';
 h+=statBars(t);
 h+=statMeter(t);
 const F=t.sig?t.findings.filter(f=>f.z>0&&!(f.row==='neu'||f.row==='mid')).slice(0,3):[];
 if(F.length)h+='<div class="sfind"><h4>وش لاحظنا؟</h4><ul>'+F.map(f=>'<li>'+esc(statFindTxt(t,f))+'</li>').join('')+'</ul></div>';
 h+='<div class="srec">'+spark(16)+'<span><b>وش نسوي؟</b> '+esc(statRec(t))+'</span></div>';
 /* الأرقام الإحصائية الكاملة لمن يبيها */
 const mName=t.method==='chi2'?'اختبار χ² للاستقلال'+(t.yates?' مع تصحيح Yates':''):t.method==='fisher'?'اختبار Fisher الدقيق (بديل χ²)':'اختبار التبديل Monte Carlo بـ'+fmt(t.iters)+' تكرار (بديل χ²)';
 const cellTxt=(i,j)=>view==='exp'?t.expected[i][j].toFixed(1):view==='pct'?pc(t.table[i][j]/t.colsTot[j]):fmt(t.table[i][j]);
 const notes=[];if(t.merged.length)notes.push('جمعنا الفئات اللي فيها أقل من ٥ آراء في «أخرى»: '+t.merged.join('، ')+'.');if(t.dropped)notes.push('استبعدنا '+t.dropped+' رأي من فئات قليلة جدًا.');
 if(t.method!=='chi2')notes.push(t.lowE+' من '+t.cells+' خانات المتوقع فيها أقل من ٥، فشرط χ² ما تحقق واستخدمنا '+(t.method==='fisher'?'Fisher الدقيق':'اختبار التبديل')+'.');
 else notes.push('شرط χ² متحقق: كل الخانات المتوقعة ١ أو أكثر، و'+(t.lowE?t.lowE+' بس':'ولا وحدة')+' أقل من ٥.');
 h+='<details class="more"><summary><span>الأرقام الإحصائية <small>· χ² وp-value والجدول، للمختصين</small></span></summary><div class="in">'+
  '<div class="scards"><div><span>χ²</span><b>'+t.chi2.toFixed(2)+'</b><small>df = '+t.df+'</small></div><div><span>p-value</span><b><bdi dir="ltr">'+SFMT(t.pAdj)+'</bdi></b><small>قبل تصحيح Holm: <bdi dir="ltr">'+SFMT(t.p)+'</bdi></small></div><div><span>حجم العينة</span><b>'+fmt(t.n)+'</b><small>رأي</small></div><div><span>Cramér’s V</span><b>'+t.V.toFixed(2)+'</b><small>علاقة '+t.strength+'</small></div></div>'+
  '<div class="shyp"><div><b>H₀</b> '+esc(t.rowName)+' مستقل عن '+esc(t.colName)+'.</div><div><b>H₁</b> '+esc(t.rowName)+' مرتبط بـ'+esc(t.colName)+'.</div><div class="small">الطريقة: '+esc(mName)+' · α = 0.05 · '+(t.sig?'p المصحّح أقل من 0.05: نرفض H₀':'p المصحّح 0.05 أو أكثر: ما نرفض H₀')+' · '+esc(t.note)+'</div></div>'+
  '<div class="sview seg" role="group" aria-label="طريقة العرض">'+[['obs','الأعداد الملاحظة'],['exp','الأعداد المتوقعة'],['pct','النسبة داخل كل فئة']].map(([k,l])=>'<button type="button" data-act="statView" data-v="'+k+'" class="'+(view===k?'on':'')+'">'+l+'</button>').join('')+'</div>'+
  '<div class="sheat"><table><thead><tr><th>'+esc(t.rowName)+' \\ '+esc(t.colName)+'</th>'+t.colLabels.map(c=>'<th>'+esc(c)+'</th>').join('')+'<th>المجموع</th></tr></thead><tbody>'+
  t.table.map((row,i)=>'<tr><th>'+esc(t.rowLabels[i])+'</th>'+row.map((o,j)=>{const z=t.residuals[i][j],a=Math.min(1,Math.abs(z)/4).toFixed(2);
   return '<td class="'+(Math.abs(z)>=1.96?'hi ':'')+(z>0?'up':'dn')+'" style="--a:'+a+'" title="'+esc(t.rowLabels[i]+' × '+t.colLabels[j]+': ملاحظ '+o+' · متوقع '+t.expected[i][j].toFixed(1)+' · الفرق المعياري '+z.toFixed(2))+'" tabindex="0">'+cellTxt(i,j)+'</td>'}).join('')+'<td class="tot">'+fmt(t.rowsTot[i])+'</td></tr>').join('')+
  '<tr class="tot"><th>المجموع</th>'+t.colsTot.map(c=>'<td>'+fmt(c)+'</td>').join('')+'<td>'+fmt(t.n)+'</td></tr></tbody></table></div>'+
  '<div class="slegend small"><span><i class="up"></i>أكثر من المتوقع</span><span><i class="dn"></i>أقل من المتوقع</span><span>الإطار = فرق واضح (|الفرق المعياري| ≥ 1.96)</span></div>'+
  '<ul class="small">'+notes.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></div></details>';
 h+='<details class="more"><summary><span>كيف نعرف إن الفرق حقيقي؟ <small>· شرح بدون مصطلحات</small></span></summary><div class="in small stack" style="gap:8px">'+
  '<p>نقارن اللي صار فعلًا باللي كان بيصير لو '+esc(t.colName)+' ما له أي علاقة بـ'+esc(t.rowName)+'. إذا الفرق بينهم كبير لدرجة إن احتمال يجي بالصدفة أقل من ٥٪، نقول «فرق حقيقي».</p>'+
  '<p>ولأننا فحصنا أكثر من علاقة، شدّدنا الشرط شوي، عشان ما نطلع بنتيجة بالصدفة.</p>'+
  '<p>«قوة العلاقة» تقول لكم قد إيش الفرق مهم، مو بس إذا هو موجود: فرق حقيقي بس ضعيف ما يستاهل أولوية كبيرة.</p>'+
  '<p>والفرق الحقيقي ما يعني سبب. مثلًا، لو الآراء السلبية أكثر في قوقل ماب، هذا ما يعني إن قوقل ماب هو اللي يخلّي الناس يزعلون. ممكن بس إن الزوار اللي عندهم شكوى يكتبون هناك أكثر.</p></div></details>';
 return h+'</div>';
}
/* للتحقق الخارجي (مثل مقارنة النتائج بـ scipy): يرجع نتائج الاختبارات الحالية للقراءة فقط */
window.eaStats=()=>statRun();
function statJSON(){
 if(typeof STATS==='undefined')return null;const R=statRun();
 return {method:'Chi-Square test of independence, alpha=0.05, Holm correction',tests:R.tests.map(t=>t.ok?{name:t.name,n:t.n,test:t.method,chi2:+t.chi2.toFixed(3),df:t.df,p:+t.p.toPrecision(3),p_adjusted:+t.pAdj.toPrecision(3),cramers_v:+t.V.toFixed(3),significant:t.sig,
  findings:t.findings.slice(0,3).map(f=>statFindTxt(t,f)),recommendation:statRec(t)}:{name:t.name,not_run:t.why})};
}
function docMeta(a){const o=docInsights().aspects.find(x=>x.a===a);return o?'<span class="docm">'+spark(13)+'مستنداتكم الداخلية تذكره في '+fmt(o.n)+' فقرة'+(o.neg?' ('+fmt(o.neg)+' سلبية)':'')+'</span>':''}
function docSection(){
 const di=docInsights();if(!di.docs)return '';
 const iss=new Set(V.issues.map(o=>o.a));
 return '<div class="sec"><div class="sech"><h3>'+IC.bubble('#6945F5')+'ما تقوله مستنداتكم الداخلية</h3><p>من '+(di.docs===1?'مستند واحد':fmt(di.docs)+' مستندات')+' أضفتوها ('+fmt(di.paras)+' فقرة). ما تنحسب ضمن آراء الزوار، لكن نقارنها بها.</p></div>'+
  (di.aspects.length?'<div class="ql">'+di.aspects.slice(0,8).map(o=>'<div><span><b>'+esc(ASP[o.a].label)+'</b>'+(iss.has(o.a)?' '+chip('يتفق مع شكاوى الزوار','gold'):'')+'<div class="small">'+esc(o.ex[0].doc)+': «'+esc(o.ex[0].text.slice(0,150))+(o.ex[0].text.length>150?'…':'')+'»</div></span><span class="n">'+fmt(o.n)+'</span></div>').join('')+'</div>':'<div class="empty">المستندات ما ذكرت أي جانب من الجوانب اللي يقيسها الوكيل.</div>')+'</div>';
}

function parseCSV(t){
 t=t.replace(/^﻿/,'');const first=t.split(/\r?\n/)[0]||'',c=ch=>first.split(ch).length-1;
 const dl=c('\t')>c(',')&&c('\t')>c(';')?'\t':c(';')>c(',')?';':',';
 const out=[];let row=[],f='',q=false;
 for(let i=0;i<t.length;i++){const ch=t[i];
  if(q){if(ch==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=ch}
  else if(ch==='"')q=true;else if(ch===dl){row.push(f);f=''}
  else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(f);f='';if(row.some(x=>x!==''))out.push(row);row=[]}
  else f+=ch}
 row.push(f);if(row.some(x=>x!==''))out.push(row);return out;
}
const hk=s=>String(s).toLowerCase().replace(/[^a-z0-9؀-ۿ]/g,'');
const COLS={text:['text','content','comment','review','reviewtext','body','caption','description','message','نص','النص','التعليق','تعليق','التقييم_نص'],
 url:['url','link','videourl','الرابط'],date:['publishedat','date','createtime','createdat','timestamp','التاريخ','تاريخالنشر'],
 season:['season','period','الموسم','الفترة'],platform:['platform','source','المنصة','المصدر'],rating:['rating','stars','star','score','التقييم','النجوم'],id:['id','commentid']};
function toDate(v){v=String(v==null?'':v).trim();if(!v)return '';
 if(/^\d{9,13}$/.test(v)){const n=Number(v);return new Date(v.length>=12?n:n*1000).toISOString().slice(0,10)}
 let m=v.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];
 m=v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
 const t=Date.parse(v);return isNaN(t)?'':new Date(t).toISOString().slice(0,10)}
function normPlat(v){const t=EA.norm(v);if(!t)return '';if(/tiktok|تيك|تك توك/.test(t))return 'tiktok';if(/(?<![a-z])x(?![a-z])|twitter|تويتر|اكس/.test(t))return 'x';if(/google|maps|قوقل|جوجل|خرائط/.test(t))return 'gmaps';return 'other'}
function seasonOf(d){if(!d)return '';const y=+d.slice(0,4),m=+d.slice(5,7);return m>=9?'موسم '+y+'/'+String(y+1).slice(2):'موسم '+(y-1)+'/'+String(y).slice(2)}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function objsToRows(objs){
 const out=[];
 for(const o of objs){const g={};for(const k in o){const nk=hk(k);for(const f in COLS)if(g[f]===undefined&&COLS[f].map(hk).includes(nk))g[f]=o[k]}
  const text=String(g.text==null?'':g.text).trim();if(text.length<3)continue;
  const rt=parseFloat(String(g.rating==null?'':g.rating).replace(',','.'));
  out.push({text,url:/^https:\/\//.test(String(g.url||''))?String(g.url):'',date:toDate(g.date),season:String(g.season||'').trim().slice(0,40),platform:normPlat(g.platform),stars:rt>=1&&rt<=5?Math.round(rt):null,oid:g.id?String(g.id):''})}
 return out;
}
function parseFile(name,text){
 let objs;
 if(/\.txt$/i.test(name))objs=text.split(/\r?\n/).map(l=>({text:l.trim()}));
 else if(/\.json$/i.test(name)||/^\s*[\[{]/.test(text)){const j=JSON.parse(text);objs=Array.isArray(j)?j:(j.items||j.data||j.rows||j.comments||[]);objs=objs.map(o=>typeof o==='string'?{text:o}:o)}
 else{const t=parseCSV(text);if(t.length<2)throw new Error('ما فيه صفوف');const hd=t[0].slice();
  if(!hd.some(x=>COLS.text.map(hk).includes(hk(x)))){let bi=0,bl=-1;hd.forEach((x,i)=>{const l=t.slice(1,60).reduce((s,r)=>s+String(r[i]||'').length,0);if(l>bl){bl=l;bi=i}});hd[bi]='text'}
  objs=t.slice(1).map(r=>{const o={};hd.forEach((x,i)=>o[x]=r[i]);return o})}
 return objsToRows(objs);
}

/* ================= ٤. الدقة والذكاء الاصطناعي ================= */
let REV=null;
function revQueue(){const ov=E().ov;return B.items.filter(i=>i.intent!=='official'&&!ov[i.id]).sort((a,b)=>hash(a.id).localeCompare(hash(b.id)))}
function editorHTML(it,where){
 if(!EDIT||EDIT.id!==it.id)EDIT={id:it.id,where,s:it.sent||'neu',a:Object.fromEntries((it.aspects||[]).map(x=>[x.a,x.p]))};
 return '<div class="edit"><div class="small">المشاعر العامة:</div><div class="row">'+['pos','neu','neg'].map(s=>'<button type="button" class="btn sm'+(EDIT.s===s?' on':'')+'" data-act="eS" data-v="'+s+'">'+SENT[s]+'</button>').join('')+'</div>'+
  '<div class="small">الجوانب المذكورة (اضغطوا للتبديل: غير مذكور ← سلبي ← إيجابي ← محايد):</div><div class="achips">'+AK.map(a=>'<button type="button" class="achip '+(EDIT.a[a]||'')+'" data-act="eA" data-k="'+a+'">'+esc(ASP[a].label)+(EDIT.a[a]?' · '+SENT[EDIT.a[a]]:'')+'</button>').join('')+'</div>'+
  '<div class="row"><button class="btn pri sm" type="button" data-act="eSave">حفظ التصحيح</button>'+(where==='r'?'<button class="btn sm" type="button" data-act="eOk">التصنيف صحيح كما هو</button><button class="btn sm" type="button" data-act="eSkip">تخطي</button>':'<button class="btn sm" type="button" data-act="eCancel">إلغاء</button>')+'</div></div>';
}
function labelLine(it){return chip(SENT[it.sent]||'—',it.sent==='neg'?'bad':it.sent==='pos'?'ok':'')+(it.aspects||[]).map(x=>chip(ASP[x.a]?ASP[x.a].label+' · '+SENT[x.p]:x.a,x.p==='neg'?'bad':x.p==='pos'?'ok':'')).join('')}
function renderAcc(){
 const e=E(),L=B.log,el=$('v-acc');
 if(!B.items.length){el.innerHTML=emptyEv();return}
 const todo=B.items.filter(i=>i.intent!=='official'&&i.intent!=='planning'&&!e.ai[i.id]&&!e.ov[i.id]).length;
 let h=pageHead('الدقة والذكاء','كم نثق في التحليل؟','صنّفوا الآراء بالذكاء الاصطناعي، وراجعوا عيّنة بأنفسكم، ونطلع لكم الدقة بالأرقام.');
 h+='<div class="side2" style="margin-top:0"><div class="panel stack" style="gap:12px"><h3 style="margin:0;display:flex;gap:8px;align-items:center">'+spark(18)+'التصنيف بالذكاء الاصطناعي</h3>'+
  '<p>القواعد الحالية تفهم اللهجة السعودية، لكنها تخطئ في السخرية والجمل المختلطة. الذكاء الاصطناعي (Claude) يقرأ كل رأي ويحدد المشاعر والجوانب، والقواعد تبقى احتياطًا.</p>'+
  '<div class="chips">'+chip(LSRC.rules+': '+fmt(L.src.rules))+chip(LSRC.ai+': '+fmt(L.src.ai),'pur')+chip(LSRC.manual+': '+fmt(L.src.manual),'gold')+'</div>';
 if(AIRUN)h+='<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="'+AIRUN.total+'" aria-valuenow="'+AIRUN.done+'"><i style="width:'+Math.round(AIRUN.done/AIRUN.total*100)+'%"></i></div><div class="row"><span>'+think(26)+'</span><span>صنّفنا '+AIRUN.done+' من '+AIRUN.total+'…</span><button class="btn sm" type="button" data-act="aiStop">إيقاف</button></div>';
 else if(SAMPLE)h+='<div class="row"><button class="btn pri" type="button" data-act="aiRun"'+(todo?'':' disabled')+'>'+(todo?'صنّفوا '+fmt(todo)+' مادة بالذكاء الاصطناعي':'كل المواد مصنّفة')+'</button>'+(L.src.ai?'<button class="btn sm" type="button" data-act="aiClear">ارجعوا للقواعد</button>':'')+'</div><p class="small">'+(SAMPLE.server?'يتم عبر خادمكم بمفتاح Anthropic، والمفتاح ما يوصل للمتصفح.':'أول مرة يطلب منكم Claude الموافقة.')+' ينرسل نص الآراء فقط.</p>';
 else h+='<div class="note">الذكاء الاصطناعي غير مفعّل هنا. في النسخة المنشورة أضيفوا ANTHROPIC_API_KEY في إعدادات الخادم، وفي معاينة Claude يشتغل بعد الموافقة. حاليًا التصنيف بالقواعد.</div>';
 h+='</div>';
 const A=EA.accuracy(B.items,e.ov);
 h+='<div class="panel"><h3>النتيجة</h3>';
 if(A.n<10)h+='<div class="empty">راجعوا ١٠ آراء على الأقل لتظهر الدقة.</div>';
 else{
  const rw=AK.map(a=>{const x=A.asp[a],P=x.tp+x.fp?x.tp/(x.tp+x.fp):null,R=x.tp+x.fn?x.tp/(x.tp+x.fn):null;return {a,x,P,R,sup:x.tp+x.fn}}).filter(r=>r.sup||r.x.fp);
  h+='<div class="row" style="gap:24px;margin-bottom:10px"><div><div class="big" style="color:var(--pur2)">'+pc(A.sentN?A.sentOk/A.sentN:null)+'</div><div class="small">دقة المشاعر العامة ('+A.sentN+' رأيًا)</div></div>'+
   ['rules','ai'].filter(k=>A.bySrc[k].n).map(k=>'<div><div class="big" style="font-size:24px">'+pc(A.bySrc[k].ok/A.bySrc[k].n)+'</div><div class="small">'+LSRC[k]+' ('+A.bySrc[k].n+')</div></div>').join('')+'</div>'+
   '<div class="scroll"><table><thead><tr><th>الجانب</th><th class="num">صحيح</th><th class="num">زائد</th><th class="num">فائت</th><th class="num">الدقة</th><th class="num">الاكتمال</th></tr></thead><tbody>'+
   rw.map(r=>'<tr><td>'+esc(ASP[r.a].label)+'</td><td class="num">'+r.x.tp+'</td><td class="num">'+r.x.fp+'</td><td class="num">'+r.x.fn+'</td><td class="num">'+pc(r.P)+'</td><td class="num">'+pc(r.R)+'</td></tr>').join('')+'</tbody></table></div>'+
   '<p class="small">«الدقة»: من الجوانب اللي حددتها الآلة، كم منها صحيح. «الاكتمال»: من الجوانب الصحيحة، كم التقطت الآلة.</p>';
 }
 h+='<div class="row" style="margin-top:8px"><button class="btn sm" type="button" data-act="xlsx">تصدير المراجعات (Excel)</button></div></div></div>';
 const q=revQueue();if(!REV||!q.some(i=>i.id===REV)){REV=q[0]?q[0].id:null;EDIT=null}
 const it=REV?B.items.find(i=>i.id===REV):null,nRev=Object.keys(e.ov).length,goal=150;
 h+='<div class="panel stack" style="gap:12px;margin-top:16px"><div class="row between"><h3 style="margin:0">راجعوا التصنيف بأنفسكم</h3><span class="small">راجعتم '+fmt(nRev)+' من '+goal+'</span></div><p>صنّفوا ١٥٠ رأيًا يدويًا، ونقارنها بتصنيف الآلة. هذا أول سؤال يسأله أي محكّم.</p>'+
  '<div class="prog"><i style="width:'+Math.min(100,Math.round(nRev/goal*100))+'%"></i></div>'+
  (it?'<div class="ev"><div class="chips">'+chip(PLAT[it.platform])+chip(KIND[it.kind]||'')+(it.stars?chip(it.stars+' من 5'):'')+chip(LSRC[it.autoSrc],'pur')+'</div><div class="tx'+(isEn(it.text)?' en':'')+'">'+esc(it.text)+'</div><div class="small">تصنيف الآلة:</div><div class="chips">'+labelLine(it)+'</div></div>'+editorHTML(it,'r'):'<div class="empty">راجعتم كل المواد.</div>')+'</div>';
 el.innerHTML=h;
}

const AI_HELP=AK.map(k=>k+' = '+ASP[k].label).join('\n');
function aiPrompt(batch){
 return 'أنت مصنّف لآراء زوار فعالية «'+E().name+'». لكل عنصر حدّد:\n'+
  '- s: المشاعر العامة pos أو neu أو neg (إذا فيه نجوم اعتمد عليها إلا إذا النص يناقضها بوضوح).\n'+
  '- a: الجوانب المذكورة فعلًا مع قطبيتها، من هذه المفاتيح فقط:\n'+AI_HELP+'\n'+
  '- off: true إذا النص لا يخص هذه الفعالية أبدًا.\n'+
  'المنشور الخبري أو الإعلاني بدون رأي = neu بدون جوانب. لا تضف جانبًا غير مذكور. افهم اللهجة السعودية والسخرية.\n'+
  'أعد JSON فقط بهذا الشكل بدون أي كلام: [{"i":"المعرّف","s":"neg","a":[{"k":"price","p":"neg"}],"off":false}]\n\nالعناصر:\n'+
  JSON.stringify(batch.map(i=>({i:i.id,stars:i.stars||undefined,src:i.platform,t:String(i.text).slice(0,700)})));
}
function parseAI(text){const a=text.indexOf('['),b=text.lastIndexOf(']');if(a<0||b<a)throw new Error('رد غير مفهوم');return JSON.parse(text.slice(a,b+1))}
async function aiRun(){
 if(!SAMPLE||AIRUN)return;const e=E();
 const todo=B.items.filter(i=>i.intent!=='official'&&i.intent!=='planning'&&!e.ai[i.id]&&!e.ov[i.id]);
 if(!todo.length)return;
 AIRUN={done:0,total:todo.length,ctl:new AbortController()};renderAcc();
 try{
  for(let k=0;k<todo.length;k+=20){
   if(!AIRUN||AIRUN.ctl.signal.aborted)break;
   const batch=todo.slice(k,k+20);let res;
   try{res=await SAMPLE(aiPrompt(batch),{modelTier:'quick',cache:false,signal:AIRUN.ctl.signal})}
   catch(err){if(err&&err.code==='rate_limited'){await new Promise(r=>setTimeout(r,6000));res=await SAMPLE(aiPrompt(batch),{modelTier:'quick',cache:false,signal:AIRUN.ctl.signal})}else throw err}
   const arr=parseAI(res.text||'');
   for(const o of arr){if(!o||!batch.some(i=>i.id===o.i))continue;
    const s=['pos','neu','neg'].includes(o.s)?o.s:'neu';
    const a=(Array.isArray(o.a)?o.a:[]).filter(x=>x&&ASP[x.k]&&['pos','neu','neg'].includes(x.p)).map(x=>({a:x.k,p:x.p}));
    e.ai[o.i]={s,a,off:!!o.off}}
   AIRUN.done=Math.min(todo.length,k+batch.length);save();renderAcc();
  }
  toast('انتهى التصنيف بالذكاء الاصطناعي.');
 }catch(err){toast(err&&err.code==='not_granted'?'ما تمت الموافقة على استخدام الذكاء الاصطناعي.':err&&err.name==='AbortError'?'أُوقف التصنيف.':'تعذّر التصنيف: '+((err&&err.message)||'خطأ'))}
 finally{AIRUN=null;save();render()}
}

/* ================= الأدلة: النافذة الجانبية ================= */
function itemCard(it){
 const link=/^https:\/\//.test(it.url||'')?'<a href="'+esc(it.url)+'" target="_blank" rel="noopener noreferrer">فتح المصدر</a>':'';
 return '<div class="ev"><div class="chips">'+chip(PLAT[it.platform])+chip((ORIGIN[it.origin]||ORIGIN.manual)+(it.origin==='live'&&it.syncedAt?' · '+dAr(it.syncedAt.slice(0,10)):''),it.origin==='live'?'pur':'')+(it.date?chip(dAr(it.date)):chip(plabel(it.period)))+(it.stars?chip(it.stars+' من 5'):'')+(it.trunc?chip('النص مقطوع','warn'):'')+chip(LSRC[it.labelSrc])+'</div>'+
  '<div class="tx'+(isEn(it.text)?' en':'')+'">'+esc(it.text)+'</div>'+(it.author?'<div class="small">'+esc((it.platform==='gmaps'?'تقييم من ':'')+it.author)+(it.platform==='gmaps'&&it.origin==='live'?' · عبر قوقل ماب':'')+'</div>':'')+'<div class="chips">'+labelLine(it)+'</div>'+
  '<div class="row">'+link+'<button class="btn sm" type="button" data-act="fix" data-id="'+esc(it.id)+'">التصنيف غلط؟</button></div>'+
  (EDIT&&EDIT.id===it.id&&EDIT.where==='d'?editorHTML(it,'d'):'')+'</div>';
}
function renderDrawer(){
 const dr=$('drawer');
 if(!D){dr.classList.remove('on');$('scrim').classList.remove('on');return}
 const list=V.scope.filter(D.fn).sort((a,b)=>(b.text.length>80)-(a.text.length>80));
 dr.innerHTML='<div class="dh"><div><h3 style="font-size:17px">'+esc(D.title)+'</h3><div class="small">'+mAr(list.length)+' · '+esc(plabel(S.ui.period))+'</div></div><button class="btn sm" type="button" data-act="evClose">إغلاق</button></div>'+
  '<div class="db">'+(list.length?list.slice(0,D.lim).map(itemCard).join('')+(list.length>D.lim?'<button class="btn sm" type="button" data-act="evMore">عرض المزيد</button>':''):'<div class="empty">ما فيه مواد في هذا النطاق.</div>')+'</div>';
 dr.classList.add('on');$('scrim').classList.add('on');
}

/* ================= رسائل للفريق ================= */
function draftText(o){
 return 'إلى: '+o.team+'\nالموضوع: '+o.title+'\n\nالسلام عليكم،\n\nمن تحليل آراء الزوار في «'+E().name+'»: '+o.fact+(o.quote?'\n\nمثال من زائر: «'+o.quote+'»':'')+
  '\n\nالمطلوب: '+o.action+'\nموعد التنفيذ: '+o.when+(o.kpi?'\nمؤشر النجاح: '+o.kpi:'')+'\n\nنحتاج تأكيدًا ميدانيًا قبل التنفيذ: '+o.verify+'\n\nشكرًا لكم';
}
function draftFromRec(r){const q=pick(aspFn(r.a,'neg'),1)[0];return {team:r.team,title:r.verb,fact:(pc(r.share)+' من الآراء ('+r.n+' من '+r.N+') اشتكت من «'+r.label+'»، وتكررت في '+srcAr(r.src)+'.').replace(/[⁦-⁩]/g,''),quote:q?q.text.slice(0,220):'',action:actTxt(r),when:whenTxt(r),kpi:kpiTxt(r).replace(/[⁦-⁩]/g,''),verify:r.verify}}
function draftFromAlert(it){const a=it.aspects.find(x=>ASP[x.a]&&ASP[x.a].critical&&x.p==='neg').a,A=ASP[a];return {team:A.team,title:'تنبيه عاجل: '+A.label,fact:'وصلنا رأي زائر عن «'+A.label+'» يحتاج تحقق فوري.',quote:it.text.slice(0,300),action:A.now,when:'اليوم',kpi:'',verify:A.verify}}
function openDraft(o){
 const text=draftText(o);
 openModal('رسالة جاهزة للفريق','<textarea id="dTxt" style="min-height:300px" aria-label="نص الرسالة">'+esc(text)+'</textarea><p class="small">عدّلوها كما تبون ثم انسخوها وأرسلوها من بريدكم أو واتساب.</p>',
  '<button class="btn pri" type="button" data-act="copyD">نسخ</button>'+(SAMPLE?'<button class="btn" type="button" data-act="aiDraft">حسّنوا الصياغة بالذكاء الاصطناعي</button>':''));
}
function openModal(title,body,foot,wide){$('mT').textContent=title;$('mB').innerHTML=body;$('mF').innerHTML=foot||'';$('mbox').classList.toggle('wide',!!wide);$('modal').classList.add('on')}
function closeModal(){$('modal').classList.remove('on');$('mB').innerHTML='';if(REP){REP.urls.forEach(u=>URL.revokeObjectURL(u));REP=null}}

/* ================= الخطة: إضافة وحذف ================= */
function addPlanRec(a){
 const r=V.recs.find(x=>x.a===a);if(!r)return;if(saved(a)){toast('موجودة في الخطة.');return}
 const s=EA.stats(B.items);
 E().plan.push({key:a,a,title:r.verb,team:r.team,action:actTxt(r),prio:r.prio,savedAt:today(),status:'planned',base:{n:s.A[a].neg,N:s.N}});
 save();render();toast('أُضيفت للخطة.');
}
function addPlanAlert(id){
 const it=B.items.find(i=>i.id===id);if(!it)return;const key='alert:'+id;if(saved(key)){toast('موجود في الخطة.');return}
 const a=it.aspects.find(x=>ASP[x.a]&&ASP[x.a].critical).a;
 E().plan.unshift({key,a:null,title:'تنبيه: '+ASP[a].label+' («'+it.text.slice(0,50)+'…»)',team:ASP[a].team,action:ASP[a].now,prio:'عاجل',savedAt:today(),status:'planned'});
 save();render();toast('أُضيف للخطة كعاجل.');
}

/* ================= Excel ================= */
let XL=null;
function loadXLSX(){if(window.XLSX)return Promise.resolve(window.XLSX);if(XL)return XL;
 XL=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=()=>res(window.XLSX);s.onerror=()=>{XL=null;rej(new Error('load'))};document.head.appendChild(s)});return XL}
async function getDL(){if(DL)return DL;try{if(window.claude&&window.claude.use)DL=await window.claude.use('downloads')}catch(e){DL=null}return DL}
async function saveFile(name,blob){
 const dl=await getDL();
 if(!dl){try{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);toast('تم تنزيل الملف.')}catch(e){toast('تعذّر التنزيل في هذا المتصفح.')}return}
 try{const r=await dl.save({filename:name,data:blob});toast(r&&r.status==='saved'?'تم حفظ الملف.':'أُرسل الملف للتنزيل.')}
 catch(e){toast(e&&e.code==='declined'?'أُلغي التنزيل.':'تعذّر التنزيل.')}
}
const slug=()=>(E().builtin?'Boulevard-World':(E().name.replace(/[^0-9A-Za-z]+/g,'-').replace(/^-+|-+$/g,'')||'event'));
async function exportXLSX(){
 const strip=t=>String(t).replace(/[⁦-⁩]/g,'');
 const recs=V.recs.map(r=>({'الأولوية':r.prio,'الإجراء':r.verb,'الفريق':r.team,'النسبة':Math.round(r.share*100)+'%','عدد الشكاوى':r.n,'من آراء':r.N,'المصادر':r.src,'الثقة':r.conf,'وش نسوي':actTxt(r),'متى':whenTxt(r),'مؤشر النجاح':strip(kpiTxt(r)),'تأكدوا ميدانيًا':r.verify}));
 const plan=E().plan.map(p=>({'البند':p.title,'الفريق':p.team,'الإجراء':p.action,'الأولوية':p.prio,'الحالة':p.status==='done'?'نُفّذت':'مخطط لها','أُضيفت':p.savedAt,'نُفّذت في':p.doneAt||''}));
 const alerts=V.alerts.map(x=>({'الجانب':ASP[x.a].label,'المنصة':PLAT[x.item.platform],'الفترة':plabel(x.item.period),'النص':x.item.text}));
 const items=B.items.map(i=>({'النص':i.text,'المنصة':PLAT[i.platform],'النوع':KIND[i.kind]||'','الفترة':plabel(i.period),'النجوم':i.stars||'','المشاعر':SENT[i.sent]||(i.intent==='official'?'رسمي':i.intent==='planning'?'سؤال':''),'الجوانب':(i.aspects||[]).map(x=>(ASP[x.a]||{}).label+' ('+SENT[x.p]+')').join('، '),'مصدر التصنيف':LSRC[i.labelSrc],'نوع البيانات':ORIGIN[i.origin]||ORIGIN.manual,'تاريخ النشر':i.date||'','تاريخ السحب':i.syncedAt?i.syncedAt.slice(0,10):'','الرابط':i.url||''}));
 const rev=B.items.filter(i=>E().ov[i.id]).map(i=>({'النص':i.text,'تصنيفكم':SENT[E().ov[i.id].s],'تصنيف الآلة':SENT[i.auto.s]||'','مصدر تصنيف الآلة':LSRC[i.autoSrc]}));
 try{
  const X=await loadXLSX(),wb=X.utils.book_new();
  const add=(rows,name)=>{const ws=X.utils.json_to_sheet(rows.length?rows:[{'':'لا بيانات'}]);ws['!views']=[{RTL:true}];X.utils.book_append_sheet(wb,ws,name)};
  add(recs,'التوصيات');add(plan,'الخطة');add(alerts,'التنبيهات');add(items,'الآراء');add(rev,'المراجعات');
  wb.Workbook={Views:[{RTL:true}]};
  const out=X.write(wb,{type:'array',bookType:'xlsx'});
  await saveFile(slug()+'-plan.xlsx',new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 }catch(e){
  const csv=[Object.keys(items[0]||{}).join(',')].concat(items.map(o=>Object.values(o).map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(','))).join('\n');
  await saveFile(slug()+'-opinions.csv',new Blob(['﻿'+csv],{type:'text/csv'}));
 }
}

/* ================= تقرير PDF (يُرسم على canvas ويُكتب PDF يدويًا) ================= */
let REP=null;
function Doc(){
 const W=794,H=1123,SC=2,M=48,CW=W-2*M,INK='#16123A',MUT='#5E5A7E',ACC='#6945F5',LN='#E4DEF6';
 const pages=[];let c=null,y=0;
 const F=(w,s)=>w+' '+s+'px "IBM Plex Sans Arabic","Segoe UI",Tahoma,Arial,sans-serif';
 const clean=t=>String(t).replace(/[⁦-⁩]/g,'');
 function page(){const cv=document.createElement('canvas');cv.width=W*SC;cv.height=H*SC;c=cv.getContext('2d');c.scale(SC,SC);c.fillStyle='#fff';c.fillRect(0,0,W,H);pages.push(cv);y=M}
 function line(t,x,w,yy,f,col,center){t=clean(t);c.font=f;c.fillStyle=col;
  if(center){c.direction='rtl';c.textAlign='center';c.fillText(t,x+w/2,yy);return}
  if(!/[؀-ۿ]/.test(t)&&/[A-Za-z]/.test(t)){c.direction='ltr';c.textAlign='left';c.fillText(t,x,yy)}else{c.direction='rtl';c.textAlign='right';c.fillText(t,x+w,yy)}}
 function wrap(t,w,f){c.font=f;const out=[];for(const p of clean(t).split('\n')){let ln='';for(const wd of p.split(/\s+/).filter(Boolean)){const tl=ln?ln+' '+wd:wd;if(!ln||c.measureText(tl).width<=w)ln=tl;else{out.push(ln);ln=wd}}out.push(ln)}return out}
 const need=h=>{if(y+h>H-M-24)page()};
 function p(t,o){o=o||{};const s=o.size||13,lh=Math.round(s*1.8),w=o.w||CW,x=o.x==null?M:o.x,f=F(o.b?600:400,s);for(const ln of wrap(t,w,f)){need(lh);line(ln,x,w,y+s,f,o.color||INK,o.center);y+=lh}y+=o.after||0}
 function h2(t){need(110);y+=12;p(t,{size:18,b:1,color:ACC});c.fillStyle=ACC;c.fillRect(M,y-4,CW,1.5);y+=10}
 function box(items,fill,stroke){const pad=12,w=CW-2*pad,LW=118,m=[];let h=pad*2-4;
  for(const it of items){const s=it.size||12.5,lh=Math.round(s*1.8),f=F(it.b?600:400,s),ls=wrap(it.t,it.l?w-LW-10:w,f);m.push({it,ls,s,lh,f,hh:ls.length*lh+3});h+=ls.length*lh+3}
  need(Math.min(h,H-2*M));const x0=M,y0=y;c.beginPath();if(c.roundRect)c.roundRect(x0,y0,CW,h,8);else c.rect(x0,y0,CW,h);c.fillStyle=fill||'#F2EEFC';c.fill();c.strokeStyle=stroke||LN;c.stroke();
  let yy=y0+pad-2;for(const z of m){if(z.it.l){line(z.it.l,x0+pad+w-LW,LW,yy+z.s+1,F(600,z.s),ACC);z.ls.forEach((ln,i)=>line(ln,x0+pad,w-LW-10,yy+z.s+1+i*z.lh,z.f,z.it.c||INK))}else z.ls.forEach((ln,i)=>line(ln,x0+pad,w,yy+z.s+i*z.lh,z.f,z.it.c||INK));yy+=z.hh}
  y=y0+h+10}
 function kpis(arr){const g=10,bw=(CW-g*(arr.length-1))/arr.length,h=80;need(h+8);const y0=y;
  arr.forEach((a,i)=>{const x=M+CW-(i+1)*bw-i*g;c.beginPath();if(c.roundRect)c.roundRect(x,y0,bw,h,8);else c.rect(x,y0,bw,h);c.fillStyle='#F2EEFC';c.fill();
   line(a.l,x+8,bw-16,y0+20,F(400,11.5),MUT);line(a.v,x+8,bw-16,y0+52,F(700,26),a.col||INK);line(a.s,x+8,bw-16,y0+70,F(400,10.5),MUT)});y=y0+h+12}
 function bar(label,frac,val,col){const h=30;need(h);const bx=M+150,bw=CW-150-160;line(label,M+CW-155,155,y+15,F(600,12.5),INK);
  c.fillStyle='#E6DFFA';c.fillRect(bx,y+7,bw,9);const fw=Math.max(4,Math.min(1,frac)*bw);c.fillStyle=col;c.fillRect(bx+bw-fw,y+7,fw,9);line(val,M,140,y+15,F(600,12.5),INK);c.fillStyle=LN;c.fillRect(M,y+h-3,CW,1);y+=h}
 function finish(name){const n=pages.length;pages.forEach((cv,i)=>{c=cv.getContext('2d');c.fillStyle=LN;c.fillRect(M,H-40,CW,1);line('مستشار الفعالية · '+name+' · فريق beyond limits',M,CW,H-22,F(400,10.5),MUT);c.direction='ltr';c.textAlign='left';c.font=F(400,10.5);c.fillStyle=MUT;c.fillText((i+1)+' / '+n,M,H-22)})}
 page();
 function logoAt(x,yy,s){c.save();c.translate(x,yy);c.scale(s/48,s/48);c.fillStyle='#6945F5';c.fill(new Path2D(BUBBLE));c.fillStyle='#fff';[[12,23,8],[20,18,13],[28,13,18]].forEach(b=>{c.beginPath();if(c.roundRect)c.roundRect(b[0],b[1],5,b[2],2.5);else c.rect(b[0],b[1],5,b[2]);c.fill()});c.translate(37,0);c.scale(.46,.46);c.fillStyle='#FFBC42';c.fill(new Path2D(SPK));c.restore()}
 return {p,h2,box,kpis,bar,finish,pages,gap:n=>{y+=n},need,newPage:page,logoAt};
}
function buildReport(){
 const d=Doc(),c=V.cur,m=mode(),hl=headline(),st=V.stars,ev=E().name;
 d.logoAt(48,40,44);
 d.p('تقرير المنظّم',{size:13,color:'#5E5A7E'});
 d.p(ev+' — ملخص للإدارة',{size:26,b:1,color:'#6945F5',after:2});
 d.p(plabel(S.ui.period)+(S.ui.plat!=='all'?' · '+PLAT[S.ui.plat]:'')+(S.ui.area!=='all'?' · '+areaName(S.ui.area):'')+' · '+(m==='live'?'الفعالية قائمة':'الفعالية انتهت')+' · '+dAr(today()),{size:12.5,color:'#5E5A7E',after:8});
 d.box([{t:hl.h,b:1,size:16},{t:hl.s||' ',size:12.5,c:'#5E5A7E'}],'#EFEAFF','#CFC2FB');
 d.kpis([{l:'آراء الزوار',v:fmt(c.N),s:'من '+srcAr(c.sources)},{l:'إيجابية',v:pc(c.sent.n?c.sent.pos/c.sent.n:null),s:fmt(c.sent.pos)+' رأيًا',col:'#6945F5'},{l:'اشتكوا من شي',v:pc(c.N?c.negAny/c.N:null),s:fmt(c.negAny)+' رأيًا',col:'#D9483B'},{l:'متوسط النجوم',v:st.n?st.avg.toFixed(1):'—',s:st.n?st.n+' تقييمًا':'لا نجوم'}]);
 if(V.alerts.length)d.box([{t:'تنبيهات تحتاج تصرّفًا فوريًا ('+V.alerts.length+')',b:1,size:14,c:'#D9483B'}].concat(V.alerts.slice(0,4).map(x=>({l:ASP[x.a].label,t:'«'+x.item.text.slice(0,170)+(x.item.text.length>170?'…':'')+'»'}))),'#FDECEA','#F3B9B1');
 d.p(m==='live'?'أهم ٣ أشياء تسوونها الحين':'أهم ٣ أشياء للموسم القادم',{size:16,b:1,color:'#6945F5',after:4});
 if(!V.recs.length)d.p('ما فيه مشكلة تكررت بما يكفي في هذا النطاق.',{size:12.5});
 V.recs.slice(0,3).forEach((r,i)=>d.box([{t:(i+1)+'. '+r.verb+'  ·  '+r.prio+'  ·  الثقة: '+r.conf,b:1,size:14},{l:'ماذا حصل',t:happened(r)},{l:'وش نسوي',t:actTxt(r)},{l:'مين ومتى',t:r.team+' · '+whenTxt(r)},{l:'مؤشر النجاح',t:kpiTxt(r)}],'#fff'));
 {const lv=rowsAll().filter(r=>r.origin==='live').length,ls=lastSync();d.p((lv?'تشمل '+fmt(lv)+' رأيًا مسحوبًا تلقائيًا من مصادرها'+(ls?' (آخر سحب '+dAr(ls.at.slice(0,10))+')':'')+(demo()?' وبيانات تاريخية جمعها الفريق مسبقًا':'')+'. ':demo()?'البيانات تاريخية جمعها الفريق مسبقًا. ':'')+'الأرقام آراء زوار وليست عدد الحضور أو المبيعات.',{size:11.5,color:'#5E5A7E'})}
 d.newPage();
 d.h2('وش أزعج الزوار');
 if(V.issues.length){const mx=Math.max(...V.issues.map(o=>o.share),.05);V.issues.forEach(o=>d.bar(ASP[o.a].label,o.share/mx,pc(o.share)+'  ('+o.n+')','#D9483B'))}else d.p('ما فيه شكوى تكررت بما يكفي.');
 d.h2('وش أعجبهم');
 if(V.goods.length){const mx=Math.max(...V.goods.map(o=>o.share),.05);V.goods.forEach(o=>d.bar(ASP[o.a].label,o.share/mx,pc(o.share)+'  ('+o.n+')','#6945F5'))}else d.p('ما فيه جانب إيجابي تكرر بما يكفي.');
 if(V.plats.length){d.h2('حسب المنصة');V.plats.forEach(x=>{const s=x.s.sent;d.p(PLAT[x.p]+': '+mAr(x.n)+(s.n?' — إيجابي '+pc(s.pos/s.n)+' · محايد '+pc(s.neu/s.n)+' · سلبي '+pc(s.neg/s.n):'')+(x.negTop?' · أكثر شكوى «'+ASP[x.negTop.a].label+'»':''),{size:12.5})});d.p(platNote(),{size:11.5,color:'#5E5A7E'})}
 const per=V.per.filter(p=>p.s.N>0);
 if(per.length>1){d.h2('الشكاوى عبر الفترات');const mx=Math.max(...per.map(p=>p.s.negAny/p.s.N),.1);per.forEach(p=>d.bar(plabel(p.id),p.s.negAny/p.s.N/mx,pc(p.s.negAny/p.s.N)+'  ('+p.s.N+' رأيًا)','#D9483B'));d.p('الفترات تقريبية كما يعرضها قوقل ماب.',{size:11.5,color:'#5E5A7E'})}
 if(V.recs.length>3){d.h2('بقية التوصيات');V.recs.slice(3).forEach(r=>d.p('• '+r.verb+' ('+r.prio+'): '+actTxt(r),{size:12.5,after:2}))}
 if(E().plan.length){d.h2('خطتكم');E().plan.forEach(p=>d.p('• '+p.title+' — '+(p.status==='done'?'نُفّذت '+dAr(p.doneAt):'مخطط لها')+' · '+(p.team||''),{size:12.5,after:2}))}
 if(typeof STATS!=='undefined'){const SR=statRun(),ok=SR.tests.filter(t=>t.ok);if(ok.length){d.h2('التحليل الإحصائي للعلاقات (χ²)');d.p('اختبار الاستقلال عند α = 0.05 مع تصحيح Holm. العلاقة الإحصائية لا تعني سببًا.',{size:11.5,color:'#5E5A7E'});
  ok.forEach(t=>{d.p(t.name+': '+(t.sig?'علاقة دالة':'غير دالة')+' · χ² = '+t.chi2.toFixed(2)+' · df = '+t.df+' · p المصحّح = '+SFMT(t.pAdj)+' · V = '+t.V.toFixed(2)+' · ن = '+t.n,{size:12,after:1});if(t.sig)d.p('التوصية: '+statRec(t),{size:11.5,color:'#5E5A7E'})})}}
 const di=docInsights();
 if(di.docs){d.h2('ما تقوله مستنداتكم الداخلية');d.p('من '+fmt(di.docs)+' مستند ('+fmt(di.paras)+' فقرة). ما تنحسب ضمن آراء الزوار.',{size:12,color:'#5E5A7E'});
  if(di.aspects.length){const mx=Math.max(...di.aspects.map(o=>o.n));di.aspects.slice(0,8).forEach(o=>d.bar(ASP[o.a].label,o.n/mx,fmt(o.n)+' فقرة'+(o.neg?' · '+fmt(o.neg)+' سلبية':''),'#6945F5'))}
  else d.p('المستندات ما ذكرت أي جانب يقيسه الوكيل.',{size:12.5})}
 const gg=geaCtx(geaRegion());
 if(gg){d.h2('سياق المنطقة: الفعاليات المرخّصة في '+gg.reg);const mx=Math.max(...gg.yrs.map(x=>x.n));gg.yrs.forEach(x=>d.bar(x.y,x.n/mx,fmt(x.n)+' فعالية','#FFBC42'));
  gg.yrs.forEach(x=>d.p(x.y+' حسب الربع: '+['Q1','Q2','Q3','Q4'].map(k=>QN[k].replace('الربع ','')+' '+fmt(x.q[k])).join(' · ')+(x.q['?']?' · بدون ربع '+fmt(x.q['?']):''),{size:12,after:1}));
  geaFacts(gg).forEach(t=>d.p(t,{size:12.5}));geaNotes(gg).forEach(t=>d.p('• '+t,{size:11.5,color:'#5E5A7E',after:1}))}
 d.h2('جودة البيانات والدقة');
 const L=B.log,A=EA.accuracy(B.items,E().ov);
 d.p('دخل التحليل '+fmt(L.kept)+' من '+fmt(L.total)+'. استُبعدت '+L.off+' لا تخص الفعالية و'+L.dup+' مكررة. '+L.official+' مادة رسمية أو إعلامية لا تُحسب رأيًا. '+(L.trunc?L.trunc+' تقييمًا نصه مقطوع. ':'')+(L.captions?L.captions+' عناوين منشورات وليست تعليقات. ':''),{size:12.5});
 d.p('مصدر التصنيف: قواعد '+L.src.rules+' · ذكاء اصطناعي '+L.src.ai+' · مراجعة يدوية '+L.src.manual+'.',{size:12.5});
 d.p(A.n>=10&&A.sentN?'دقة المشاعر مقارنة بالمراجعة اليدوية: '+pc(A.sentOk/A.sentN)+' على '+A.sentN+' رأيًا.':'لم تُقَس الدقة بعد (تحتاج ١٠ مراجعات يدوية على الأقل).',{size:12.5});
 d.h2('حدود هذا التقرير');
 ['يقيس آراء من كتب فقط، ومن يكتب يميل لمن عنده رأي قوي.','النجوم والفترات من البيانات المجمّعة، وقد لا تطابق تقييم المكان العام.','التوصيات اقتراحات تحتاج تأكيدًا ميدانيًا قبل التنفيذ.'].forEach(t=>d.p('• '+t,{size:12.5,after:2}));
 d.finish(ev);
 return d.pages;
}
async function pdfBlob(canvases){
 const enc=new TextEncoder(),parts=[],offs=[];let off=0;
 const put=x=>{parts.push(x);off+=x.byteLength!==undefined?x.byteLength:x.length};const s8=s=>enc.encode(s);
 put(new Uint8Array([0x25,0x50,0x44,0x46,0x2D,0x31,0x2E,0x34,0x0A,0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));
 const n=canvases.length,o=(id,body)=>{offs[id]=off;put(s8(id+' 0 obj\n'+body+'\nendobj\n'))};
 o(1,'<< /Type /Catalog /Pages 2 0 R >>');
 o(2,'<< /Type /Pages /Kids ['+canvases.map((_,i)=>(4+3*i)+' 0 R').join(' ')+'] /Count '+n+' >>');
 o(3,'<< /Title ('+slug()+' organizer report) /Producer (Event Advisor) >>');
 for(let i=0;i<n;i++){const cv=canvases[i],blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',0.9)),jpg=new Uint8Array(await blob.arrayBuffer()),pid=4+3*i,cid=5+3*i,iid=6+3*i;
  o(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 '+iid+' 0 R >> >> /Contents '+cid+' 0 R >>');
  const cs='q 595 0 0 842 0 0 cm /Im0 Do Q';o(cid,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  offs[iid]=off;put(s8(iid+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+cv.width+' /Height '+cv.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'));put(jpg);put(s8('\nendstream\nendobj\n'))}
 const total=4+3*n,xo=off;let x='xref\n0 '+total+'\n0000000000 65535 f \n';for(let id=1;id<total;id++)x+=String(offs[id]).padStart(10,'0')+' 00000 n \n';
 x+='trailer\n<< /Size '+total+' /Root 1 0 R /Info 3 0 R >>\nstartxref\n'+xo+'\n%%EOF\n';put(s8(x));
 return new Blob(parts,{type:'application/pdf'});
}
async function openReport(){
 if(!B.items.length){toast('أضيفوا بيانات أولًا.');return}
 openModal('معاينة التقرير','<div class="loading">'+think(56)+'<span>نجهّز صفحات التقرير…</span></div>','',true);
 try{
  try{await Promise.all([document.fonts.load('400 14px "IBM Plex Sans Arabic"'),document.fonts.load('600 14px "IBM Plex Sans Arabic"'),document.fonts.load('700 14px "IBM Plex Sans Arabic"')])}catch(e){}
  const pages=buildReport(),blobs=await Promise.all(pages.map(cv=>new Promise(r=>cv.toBlob(r,'image/jpeg',0.85))));
  REP={pages,urls:blobs.map(b=>URL.createObjectURL(b))};
  $('mB').innerHTML=REP.urls.map((u,i)=>'<img src="'+u+'" alt="صفحة '+(i+1)+' من التقرير"><div class="small" style="text-align:center">صفحة '+(i+1)+' من '+pages.length+'</div>').join('');
  $('mF').innerHTML='<button class="btn pri" type="button" data-act="pdfDl">تنزيل PDF</button><span class="small">الصفحة الأولى ملخص للإدارة. التقرير يتبع الفلاتر الحالية.</span>';
 }catch(e){$('mB').innerHTML='<div class="empty">تعذّر تجهيز التقرير: '+esc((e&&e.message)||e)+'</div>'}
}

/* ================= المساعد ================= */
let CH=[],chatBusy=false;
function chatAdd(kind,html){const el=document.createElement('div');el.className='m '+kind;el.innerHTML=html;$('chatLog').appendChild(el);$('chatLog').scrollTop=1e9;return el}
function md(t){return esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^[-•]\s+(.*)$/gm,'• $1').replace(/\n/g,'<br>')}
const PROVN={asl:'أصل | ASL',anthropic:'Claude',gemini:'Gemini'};
function chatModeTxt(){$('chatMode').textContent=SAMPLE?(API.asl?'يعمل بنموذج أصل | ASL السعودي من بياناتكم':'يجاوب بالذكاء الاصطناعي من بياناتكم'):'يجاوب بالقواعد من بياناتكم (الذكاء الاصطناعي غير متاح هنا)';const t=document.querySelector('#chat .ch b');if(t)t.textContent=API.asl?'أصل | ASL · مساعد المنظّم':'مساعد المنظّم'}
function summaryJSON(){
 const c=V.cur;
 return {event:E().name,status:mode()==='live'?'قائمة':'انتهت',scope:{period:plabel(S.ui.period),platform:S.ui.plat==='all'?'الكل':PLAT[S.ui.plat],area:S.ui.area==='all'?'الكل':areaName(S.ui.area)},
  opinions:c.N,independent_sources:c.sources,sentiment:{pos:c.sent.pos,neu:c.sent.neu,neg:c.sent.neg},complained_any:c.negAny,said_will_return:c.ret,
  stars:V.stars.n?{avg:+V.stars.avg.toFixed(2),count:V.stars.n}:null,
  complaints:V.issues.map(o=>({key:o.a,label:ASP[o.a].label,count:o.n,share_pct:Math.round(o.share*100)})),
  strengths:V.goods.map(o=>({key:o.a,label:ASP[o.a].label,count:o.n,share_pct:Math.round(o.share*100)})),
  urgent_alerts:V.alerts.map(x=>({aspect:ASP[x.a].label,text:x.item.text.slice(0,240)})),
  recommendations:V.recs.map(r=>({title:r.verb,priority:r.prio,confidence:r.conf,count:r.n,of:r.N,team:r.team,action:actTxt(r)})),
  platforms:V.plats.map(x=>({platform:PLAT[x.p],items:x.n,official:x.official,captions_not_comments:x.captions,sentiment:{pos:x.s.sent.pos,neu:x.s.sent.neu,neg:x.s.sent.neg}})),
  periods:V.per.map(p=>({period:plabel(p.id),opinions:p.s.N,complained_pct:p.s.N?Math.round(p.s.negAny/p.s.N*100):null})),
  areas:V.areas.slice(0,8).map(a=>({area:a.name,mentions:a.n,pos:a.pos,neg:a.neg})),
  data_quality:{kept:B.log.kept,excluded_off_topic:B.log.off,truncated:B.log.truncated||B.log.trunc,captions:B.log.captions,labels:B.log.src},
  statistical_relationships:statJSON(),
  internal_documents:(()=>{const di=docInsights();return di.docs?{documents:(E().docs||[]).map(d=>({name:d.name,type:DOCT[d.type]})),aspects:di.aspects.slice(0,8).map(o=>({label:ASP[o.a].label,paragraphs:o.n,negative:o.neg,example:o.ex[0].text.slice(0,200)}))}:null})(),
  note:'آراء الزوار من مصادرها الأصلية (تاريخية مجمّعة سابقًا أو مسحوبة تلقائيًا)، والمستندات الداخلية سياق داعم لا يُحسب رأي زائر. الفترات في قوقل ماب تقريبية.'};
}
function searchItems(x){
 x=x||{};const q=x.query?EA.norm(x.query):'';
 return V.scope.filter(i=>i.intent!=='official'&&(!q||EA.norm(i.text).includes(q))&&(!x.aspect||i.aspects.some(z=>z.a===x.aspect))&&(!x.sentiment||i.sent===x.sentiment)&&(!x.platform||i.platform===x.platform))
  .slice(0,10).map(i=>({text:i.text.slice(0,400),platform:PLAT[i.platform],period:plabel(i.period),stars:i.stars,sentiment:i.sent,aspects:i.aspects.map(z=>z.a+':'+z.p).join(',')}));
}
async function aiAnswer(q,bubble){
 const intro='أنت «مساعد المنظّم» لفعالية «'+E().name+'». تجاوب المنظّمين باللهجة السعودية بشكل مختصر وواضح.\n'+
  'قواعد: خذ الأرقام من الأدوات فقط (get_summary وsearch_reviews) ولا تخترع أي رقم. اذكر حجم العينة. البيانات مجمّعة مسبقًا وليست مباشرة. إذا ما تكفي البيانات قل ذلك بصراحة. اقترح خطوة عملية حين يناسب. مفاتيح الجوانب: '+AK.join(', ')+'.';
 if(SAMPLE.server){
  const seen=new Set(),rel=searchItems({query:q}).concat(searchItems({})).filter(x=>!seen.has(x.text)&&seen.add(x.text)).slice(0,12);
  /* نموذج أصل صغير (4B): نختصر السياق عشان يرد أسرع، بدون ما نغيّر أي رقم */
  const trimJ=(o,n)=>Array.isArray(o)?o.slice(0,n).map(x=>trimJ(x,n)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,trimJ(v,n)])):o;
  const sj=API.asl?trimJ(summaryJSON(),5):summaryJSON(),ex=API.asl?rel.slice(0,6):rel;
  const ctx='بيانات التحليل الحالية (JSON):\n'+JSON.stringify(sj)+'\n\nأمثلة من آراء الزوار:\n'+JSON.stringify(ex);
  CH.push({role:'user',content:(CH.length?'':intro.replace('من الأدوات فقط (get_summary وsearch_reviews)','من البيانات المرفقة فقط')+'\n\n')+ctx+'\n\nسؤال المنظّم: '+q});
  const r=await SAMPLE(CH);bubble.innerHTML=md(r.text||'')+'<div class="aby">'+spark(11)+'أجاب: '+esc(PROVN[r.provider]||r.provider||'الذكاء الاصطناعي')+(r.note?' · '+esc(r.note):'')+'</div>';CH.push({role:'assistant',content:r.text||'—'});
  if(CH.length>8)CH=CH.slice(-6).filter((m,i)=>i>0||m.role==='user');
  return;
 }
 CH.push({role:'user',content:CH.length?q:intro+'\n\nسؤال المنظّم: '+q});
 const tools=[
  {name:'get_summary',description:'ملخص أرقام التحليل للنطاق الحالي: المشاعر، الشكاوى، نقاط القوة، التنبيهات، التوصيات، المنصات، الفترات، المناطق، جودة البيانات.',inputSchema:{type:'object',properties:{}},execute:()=>summaryJSON()},
  {name:'search_reviews',description:'يرجع حتى 10 آراء من البيانات. كلها اختيارية: query نص للبحث، aspect مفتاح جانب، sentiment (pos|neu|neg)، platform (gmaps|tiktok|x).',inputSchema:{type:'object',properties:{query:{type:'string'},aspect:{type:'string'},sentiment:{type:'string'},platform:{type:'string'}}},execute:x=>searchItems(x)}];
 const r=await SAMPLE(CH,{tools,cache:false,onText:({text})=>{if(text)bubble.innerHTML=md(text);$('chatLog').scrollTop=1e9}});
 bubble.innerHTML=md(r.text||'');CH.push({role:'assistant',content:r.text||'—'});
 if(CH.length>16)CH=CH.slice(-12).filter((m,i,a)=>i>0||m.role==='user');
}
function ruleAnswer(q){
 const t=EA.norm(q),has=r=>r.test(t),c=V.cur;
 const asp=AK.filter(a=>EA.AKRE[a].test(t)||t.includes(EA.norm(ASP[a].label)));
 const ar=EA.AREAS.find(a=>a.re.test(t));
 const plat=/تيك|tiktok/.test(t)?'tiktok':/تويتر|twitter|(?<![a-z])x(?![a-z])|اكس/.test(t)?'x':/قوقل|جوجل|google|ماب/.test(t)?'gmaps':null;
 const qs=(fn,n)=>pick(fn,n||2).map(i=>quote(i.text,180)).join('');
 if(!B.items.length)return 'ما فيه بيانات بعد. أضيفوها من قسم البيانات.';
 if(has(/تقرير|pdf|report/)){setTimeout(openReport,200);return 'أجهّز لكم التقرير الحين. الصفحة الأولى ملخص للإدارة.'}
 if(has(/excel|اكسل|تصدير/)){exportXLSX();return 'أصدّر لكم ملف Excel فيه التوصيات والخطة والتنبيهات وكل الآراء.'}
 if(has(/وش تقدر|ايش تقدر|مساعده|help|تسوي ايش/))return 'أقدر أجاوب عن: ملخص الوضع، أكثر ما أزعج الزوار وما أعجبهم، جانب معيّن (الأسعار، الزحام، البائعين، السلامة…)، منطقة، المقارنة بين المنصات والفترات، التوصيات، متوسط النجوم، جودة البيانات، وأطلع لكم تقرير PDF أو Excel.';
 if(has(/سلامه|خطر|امان|safety|تنبيه|عاجل|حيوان|دلافين/))return V.alerts.length?'<b>'+V.alerts.length+' تنبيه يحتاج تصرّف فوري:</b>'+V.alerts.slice(0,3).map(x=>'<div>'+esc(ASP[x.a].label)+'</div>'+quote(x.item.text,180)).join('')+'<div class="small">تظهر حتى لو من رأي واحد، لأنها مكلفة لو تأخرتوا.</div>':'ما فيه شكاوى سلامة أو حيوانات في هذا النطاق.';
 if(has(/دقه|موثوق|accuracy|صح التصنيف/)){const A=EA.accuracy(B.items,E().ov);return A.n>=10&&A.sentN?'دقة المشاعر مقارنة بمراجعتكم: '+pc(A.sentOk/A.sentN)+' على '+A.sentN+' رأيًا. التفاصيل في قسم «الدقة والذكاء».':'ما قسنا الدقة بعد. راجعوا ١٠ آراء على الأقل في قسم «الدقة والذكاء».'}
 if(has(/بيانات|مصدر|مصادر|جوده|عينه/)&&!asp.length)return 'دخل التحليل '+fmt(B.log.kept)+' من '+fmt(B.log.total)+'، منها '+B.log.official+' رسمية أو إعلامية لا تُحسب رأيًا. '+(B.log.trunc?B.log.trunc+' تقييم نصه مقطوع. ':'')+'البيانات مجمّعة مسبقًا وليست ربطًا مباشرًا.';
 if(has(/نجوم|نجمه|متوسط|rating|stars/)){const s=V.stars;return s.n?'متوسط النجوم '+LI+s.avg.toFixed(1)+PI+' من 5 ('+s.n+' تقييمًا). '+pc(s.low/s.n)+' بنجمة أو نجمتين و'+pc(s.high/s.n)+' بأربع أو خمس.':'ما فيه نجوم في هذا النطاق.'}
 if(plat||has(/منص|سوشال|مقارنه بين/)){const ps=plat?V.plats.filter(x=>x.p===plat):V.plats;if(!ps.length)return 'ما فيه مواد من هذي المنصة في النطاق.';
  return '<ul>'+ps.map(x=>{const s=x.s.sent;return '<li><b>'+esc(PLAT[x.p])+'</b>: '+mAr(x.n)+(s.n?'، إيجابي '+pc(s.pos/s.n)+' وسلبي '+pc(s.neg/s.n):'')+(x.negTop?'، أكثر شكوى «'+esc(ASP[x.negTop.a].label)+'»':'')+'</li>'}).join('')+'</ul><div class="small">'+esc(platNote())+'</div>'}
 if(has(/توصي|وش نسوي|ايش نسوي|اقتراح|خطه|قرار/)){const r=V.recs.slice(0,3);return r.length?r.map((x,i)=>'<div><b>'+(i+1)+'. '+esc(x.verb)+'</b> ('+esc(x.prio)+'): '+esc(actTxt(x))+'</div>').join(''):'ما فيه مشكلة تكررت بما يكفي لتوصية في هذا النطاق.'}
 if(asp.length){return asp.slice(0,2).map(a=>{const x=c.A[a];return '<div><b>'+esc(ASP[a].label)+'</b>: اشتكى منه '+x.neg+' وأشاد به '+x.pos+' من '+rAr(c.N)+'. '+esc(trendTxt(a))+'</div>'+qs(i=>EA.isOp(i)&&i.aspects.some(z=>z.a===a&&z.p===(x.neg>=x.pos?'neg':'pos')))+(V.recs.find(r=>r.a===a)?'<div class="small">التوصية: '+esc(actTxt(V.recs.find(r=>r.a===a)))+'</div>':'')}).join('')}
 if(ar){const r=V.areas.find(z=>z.id===ar.id);return r?'<b>'+esc(r.name)+'</b>: ذُكرت في '+rAr(r.n)+'، '+r.pos+' إيجابية و'+r.neg+' سلبية.'+qs(i=>EA.isOp(i)&&i.areas.includes(ar.id)):'ما فيه آراء كافية عن '+esc(ar.name)+'.'}
 if(has(/ازعج|مشاكل|مشكله|شكاوي|اسوا|يزعج/))return V.issues.length?'<ul>'+V.issues.slice(0,4).map(o=>'<li>'+esc(ASP[o.a].label)+': '+pc(o.share)+' ('+o.n+')</li>').join('')+'</ul>':'ما فيه شكوى تكررت بما يكفي.';
 if(has(/اعجب|حلو|قوه|احسن|افضل|ايجابي/))return V.goods.length?'<ul>'+V.goods.map(o=>'<li>'+esc(ASP[o.a].label)+': '+pc(o.share)+' ('+o.n+')</li>').join('')+'</ul>':'ما فيه جانب إيجابي تكرر بما يكفي.';
 if(has(/فتر|موسم|قارن|تغير|السابق|الماضي/))return '<ul>'+V.per.filter(p=>p.s.N).map(p=>'<li>'+esc(plabel(p.id))+': '+rAr(p.s.N)+'، اشتكوا '+pc(p.s.negAny/p.s.N)+'</li>').join('')+'</ul><div class="small">الفترات تقريبية.</div>';
 const h=headline();return '<b>'+esc(h.h)+'</b>'+(h.s?'<div>'+esc(h.s)+'</div>':'')+(V.recs[0]?'<div class="small">أهم إجراء: '+esc(V.recs[0].verb)+'.</div>':'');
}
async function chatSend(q){
 q=String(q||'').trim();if(!q||chatBusy)return;chatBusy=true;$('chatIn').value='';
 chatAdd('u',esc(q));const b=chatAdd('a','<span class="row" style="gap:6px" aria-label="يفكّر">'+think(24)+'<span class="small">يفكّر…</span></span>');
 try{
  if(SAMPLE){try{await aiAnswer(q,b)}catch(e){CH.pop();if(e&&e.code==='not_granted'){SAMPLE=null;chatModeTxt()}b.innerHTML=ruleAnswer(q)+'<div class="small">(جاوبت بالقواعد لأن الذكاء الاصطناعي '+(e&&e.code==='timeout'?(API.asl?'تأخر أكثر من دقيقتين ونص':'تأخر أكثر من ٢٥ ثانية'):'ما اشتغل'+(e&&e.message?': '+esc(String(e.message).slice(0,120)):''))+')</div>'}}
  else b.innerHTML=ruleAnswer(q);
 }finally{chatBusy=false;$('chatLog').scrollTop=1e9}
}
function setChat(on){document.body.classList.toggle('chat-open',on);$('chat').classList.toggle('on',on);if(on)setTimeout(()=>{try{$('chatIn').focus({preventScroll:true})}catch(e){}},50)}

/* ================= الرسم الكامل ================= */
function render(){
 EVR={};compute();if(!VIEWS[S.ui.tab])S.ui.tab='home';renderShell();
 const t=S.ui.tab;
 if(t==='home')renderHome();else if(t==='results')renderResults();else if(t==='decisions')renderDecisions();else if(t==='data')renderData();else renderAcc();
 if(D)renderDrawer();
}

/* ================= الأحداث ================= */
const ACT={
 tab:t=>go(t.dataset.v),
 go:t=>go(t.dataset.v),
 runAll:()=>runAnalysis('results'),
 runDone:()=>runDone(),
 sync:()=>doSync(),
 syncDone:()=>{$('run').classList.remove('on');$('run').innerHTML='';const a=SYNC&&SYNC.added;SYNC=null;S.ui.origin='all';S.ui.period='all';save();if(a)runAnalysis('results');else render()},
 syncClose:()=>{$('run').classList.remove('on');$('run').innerHTML='';SYNC=null;render()},
 testSrc:t=>testSource(t.dataset.id),
 pwSave:()=>{const v=(($('pwIn')||{}).value||'').trim();try{sessionStorage.setItem('ea-pw',v)}catch(e){}closeModal();toast('تم. جرّبوا العملية مرة ثانية.')},
 mode:t=>{E().status=t.dataset.v;save();render();toast(t.dataset.v==='live'?'التوصيات الحين: تحسينات تنفذونها خلال أيام.':'التوصيات الحين: للموسم القادم.')},
 clearF:()=>{S.ui.period='all';S.ui.plat='all';S.ui.area='all';S.ui.origin='all';save();render()},
 area:t=>{S.ui.area=t.dataset.id;go('results');toast('نعرض: '+areaName(t.dataset.id)+'.')},
 ev:t=>{const e=EVR[t.dataset.k];if(!e)return;D={title:e.title,fn:e.fn,lim:8};EDIT=null;renderDrawer()},
 evClose:()=>{D=null;EDIT=null;renderDrawer()},
 evMore:()=>{if(D){D.lim+=10;renderDrawer()}},
 fix:t=>{const it=B.items.find(i=>i.id===t.dataset.id);if(!it)return;EDIT=null;editorHTML(it,'d');EDIT.where='d';renderDrawer()},
 eS:t=>{if(!EDIT)return;EDIT.s=t.dataset.v;rerenderEdit()},
 eA:t=>{if(!EDIT)return;const k=t.dataset.k,cyc={undefined:'neg',neg:'pos',pos:'neu',neu:undefined},nx=cyc[EDIT.a[k]];if(nx)EDIT.a[k]=nx;else delete EDIT.a[k];rerenderEdit()},
 eSave:()=>{if(!EDIT)return;E().ov[EDIT.id]={s:EDIT.s,a:Object.entries(EDIT.a).map(e=>({a:e[0],p:e[1]})),at:today()};const w=EDIT.where;EDIT=null;if(w==='r')REV=null;save();render();toast('حُفظ التصحيح.')},
 eOk:()=>{const it=B.items.find(i=>i.id===REV);if(!it)return;E().ov[it.id]={s:it.auto.s||'neu',a:(it.auto.a||[]).slice(),at:today()};REV=null;EDIT=null;save();render()},
 eSkip:()=>{const q=revQueue(),i=q.findIndex(x=>x.id===REV);REV=q[(i+1)%q.length]?q[(i+1)%q.length].id:null;EDIT=null;renderAcc()},
 eCancel:()=>{EDIT=null;renderDrawer()},
 saveRec:t=>addPlanRec(t.dataset.a),
 saveAlert:t=>addPlanAlert(t.dataset.id),
 done:t=>{const p=E().plan[+t.dataset.i];if(!p)return;p.status='done';p.doneAt=today();if(p.a){const s=EA.stats(B.items);p.base={n:s.A[p.a].neg,N:s.N}}save();render();toast('سُجّل التنفيذ. ارفعوا آراء جديدة بعد أسبوع لنقيس الأثر.')},
 delPlan:t=>{E().plan.splice(+t.dataset.i,1);save();render()},
 draft:t=>{const r=V.recs.find(x=>x.a===t.dataset.a);if(r)openDraft(draftFromRec(r))},
 draftAlert:t=>{const it=B.items.find(i=>i.id===t.dataset.id);if(it)openDraft(draftFromAlert(it))},
 draftPlan:t=>{const p=E().plan[+t.dataset.i];if(!p)return;const r=p.a&&V.recs.find(x=>x.a===p.a);openDraft(r?draftFromRec(r):{team:p.team,title:p.title,fact:'بند في خطة تحسين الفعالية.',quote:'',action:p.action,when:'خلال ٣ أيام',kpi:'',verify:'تأكيد ميداني قبل التنفيذ.'})},
 copyD:async()=>{const v=$('dTxt').value;try{await navigator.clipboard.writeText(v);toast('نُسخت الرسالة.')}catch(e){$('dTxt').select();toast('حدّدنا النص، انسخوه يدويًا.')}},
 aiDraft:async t=>{if(!SAMPLE)return;t.disabled=true;t.textContent='جارٍ التحسين…';
  try{const r=await SAMPLE('حسّن صياغة هذه الرسالة الداخلية لفريق عمل في فعالية سعودية: واضحة ومهذبة ومختصرة، بالعربية الفصحى البسيطة، بدون تغيير أي رقم أو حقيقة، وبدون إضافة معلومات. أعد نص الرسالة فقط.\n\n'+$('dTxt').value,{modelTier:'quick',cache:false});if(r&&r.text)$('dTxt').value=r.text.trim();toast('حُسّنت الصياغة. راجعوها قبل الإرسال.')}
  catch(e){toast('تعذّر التحسين.')}finally{t.disabled=false;t.textContent='حسّنوا الصياغة بالذكاء الاصطناعي'}},
 mClose:()=>closeModal(),
 report:()=>openReport(),
 pdfDl:async t=>{if(!REP)return;t.disabled=true;try{await saveFile(slug()+'-report.pdf',await pdfBlob(REP.pages))}finally{t.disabled=false}},
 xlsx:()=>exportXLSX(),
 analyze:()=>doImport(),
 rmPend:t=>{PEND.splice(+t.dataset.i,1);renderData()},
 rmSrc:t=>{const e=E();e.rows=e.rows.filter(r=>r.src!==t.dataset.id);e.sources=e.sources.filter(s=>s.id!==t.dataset.id);save();render();toast('حُذف الملف.')},
 toggleBuiltin:()=>{E().useBuiltin=!E().useBuiltin;save();render()},
 newEvOpen:()=>{UP.newEv=true;renderData()},newEvClose:()=>{UP.newEv=false;renderData()},
 newEv:()=>{const nm=($('nvName').value||'').trim().replace(/\s+/g,' ');if(nm.length<2){toast('اكتبوا اسم الفعالية.');$('nvName').focus();return}
  const same=Object.keys(S.events).find(k=>S.events[k].name.trim().toLowerCase()===nm.toLowerCase());
  if(same){S.cur=same;UP.newEv=false;S.ui=Object.assign({},UI0,{tab:'data'});save();render();toast('«'+nm+'» موجودة عندكم من قبل. فتحناها.');return}
  const kw=(($('nvKw')||{}).value||'').trim(),id='e'+Date.now().toString(36);S.events[id]=newEvent(nm,[nm],false);if(kw)S.events[id].profile.keywords=kw;S.cur=id;S.ui=Object.assign({},UI0,{tab:'data'});UP.newEv=false;save();render();startAgent()},
 agent:()=>startAgent(),
 statSel:t=>{S.ui.stat=t.dataset.v;save();renderResults()},
 statView:t=>{S.ui.statView=t.dataset.v;save();renderResults()},
 noPlace:()=>{DISC=null;startAgent(null,true)},
 pwRetry:()=>{const v=(($('pwRun')||{}).value||'').trim();if(!v){toast('اكتبوا كلمة المرور.');return}try{sessionStorage.setItem('ea-pw',v)}catch(e){}
  if(DISC){const pl=DISC.place,np=DISC.noPlace;DISC=null;startAgent(pl,np)}else if(SYNC){SYNC=null;doSync()}},
 newFromHome:()=>{UP.newEv=true;go('data')},
 pickCand:t=>{const c=DISC&&DISC.out&&DISC.out.candidates[+t.dataset.i];if(!c)return;if(c.placeId||c.dataId)startAgent(c);else{const e=E();e.names=[c.name].concat(e.names.filter(n=>n!==c.name));if(c.address)profile().location=c.address;e.discovery={status:'found',at:new Date().toISOString(),query:e.name,steps:DISC.out.steps,evidence:DISC.out.evidence||{}};save();DISC=null;doSync()}},
 discClose:()=>{$('run').classList.remove('on');$('run').innerHTML='';DISC=null;render()},
 rmDoc:t=>{const e=E();e.docs=(e.docs||[]).filter(d=>d.id!==t.dataset.id);DOCI=null;save();render();toast('حُذف المستند.')},
 delEv:t=>{if(E().builtin)return;if(!t.dataset.arm){t.dataset.arm='1';t.textContent='اضغطوا مرة ثانية للتأكيد';return}delete S.events[S.cur];S.cur='blvd';save();render()},
 saveSet:()=>{const ln=id=>$(id).value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const n=ln('sNames');if(!n.length){toast('أضيفوا اسمًا واحدًا على الأقل.');return}E().names=n;E().excl=ln('sExcl');save();render();toast('حُفظت الإعدادات.')},
 resetAll:t=>{if(!t.dataset.arm){t.dataset.arm='1';t.textContent='اضغطوا مرة ثانية للتأكيد';return}S={cur:'blvd',events:{blvd:newEvent('بوليفارد وورلد',NAMES0,true)},ui:Object.assign({},UI0)};PEND=[];save();render();toast('رجع كل شي للبداية.')},
 aiRun:()=>aiRun(),aiStop:()=>{if(AIRUN)AIRUN.ctl.abort()},
 aiClear:()=>{E().ai={};save();render();toast('رجعنا لتصنيف القواعد.')},
 chatClose:()=>setChat(false),
 chip:t=>chatSend(t.dataset.q)
};
function rerenderEdit(){if(EDIT.where==='r')renderAcc();else renderDrawer()}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act]');if(t&&ACT[t.dataset.act]){e.preventDefault();ACT[t.dataset.act](t)}
});
document.addEventListener('change',e=>{const t=e.target;
 if(t.id==='fO'){S.ui.origin=t.value;save();render()}else if(t.id==='fP'){S.ui.period=t.value;save();render()}else if(t.id==='fS'){S.ui.plat=t.value;save();render()}else if(t.id==='fA'){S.ui.area=t.value;save();render()}
 else if(t.id==='evSel'){S.cur=t.value;S.ui=Object.assign({},UI0,{tab:'data'});D=null;REV=null;save();render()}
 else if(t.id==='fFile'){const f=[...(t.files||[])];t.value='';addFiles(f)}
 else if(t.id==='upDoc'){UP.docType=t.value;UP.filter=false;PEND=PEND.filter(f=>!!VOICE[f.type]===!!VOICE[t.value]);UP.docsOpen=true;renderData()}else if(t.id==='upFilter')UP.filter=t.checked;
});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset&&t.dataset.pf){const p=profile();p[t.dataset.pf]=t.value;if(t.dataset.pf==='mapsUrl'){p.placeId='';p.dataId='';p.placeName='';p.lat=null;p.lng=null}save();return}if(t.id==='upText')UP.text=t.value});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='supDocs')UP.docsOpen=e.target.open},true);
document.addEventListener('dragover',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d){e.preventDefault();d.classList.add('over')}});
document.addEventListener('dragleave',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d)d.classList.remove('over')});
document.addEventListener('drop',e=>{const d=e.target.closest&&e.target.closest('#drop');if(d){e.preventDefault();d.classList.remove('over');addFiles([...((e.dataTransfer&&e.dataTransfer.files)||[])])}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role=button][data-act]')){e.preventDefault();e.target.click();return}if(e.key==='Enter'&&(e.target.id==='nvName'||e.target.id==='nvKw')){e.preventDefault();ACT.newEv();return}if(e.key==='Enter'&&e.target.id==='pwRun'){e.preventDefault();ACT.pwRetry();return}if(e.key!=='Escape')return;if($('run').classList.contains('on')){if(DISC){if(!DISC.running)ACT.discClose();return}if(SYNC){if(!SYNC.running)ACT.syncClose()}else runDone();return}if($('modal').classList.contains('on'))closeModal();else if(D){D=null;renderDrawer()}else if($('chat').classList.contains('on'))setChat(false)});
$('scrim').addEventListener('click',()=>{D=null;renderDrawer()});
$('modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
$('fab').addEventListener('click',()=>setChat(true));
$('chatForm').addEventListener('submit',e=>{e.preventDefault();chatSend($('chatIn').value)});
$('chatChips').innerHTML=['وش أهم شي نسويه؟','وش أكثر ما أزعج الزوار؟','فيه شي عن السلامة؟','قارن بين المنصات','كيف الأسعار؟','أعطني تقرير'].map(q=>'<button class="chipb" type="button" data-act="chip" data-q="'+esc(q)+'">'+esc(q)+'</button>').join('');

/* ================= التشغيل ================= */
$('logoTop').innerHTML=logo(40);$('logoChat').innerHTML=logo(30);$('logoFab').innerHTML=logo(36);
{const hv=hashToView();if(hv)S.ui.tab=hv;else if(S.ui.tab!=='home')S.ui.tab='home'}
window.addEventListener('hashchange',()=>{const hv=hashToView();if(hv&&hv!==S.ui.tab){S.ui.tab=hv;render();window.scrollTo({top:0})}});
render();
chatModeTxt();
checkApi();
chatAdd('a','أهلًا، أنا مساعد المنظّم. اسألوني عن آراء الزوار: الشكاوى، ما أعجبهم، السلامة، المنصات، أو اطلبوا تقرير. أجاوب من البيانات المجمّعة فقط.');
if(window.claude&&window.claude.use){
 window.claude.use('sample').then(s=>{if(s){SAMPLE=s;chatModeTxt();if(S.ui.tab==='acc')renderAcc()}}).catch(()=>{});
 getDL();
}
}
