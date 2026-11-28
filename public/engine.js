/* محرك التحليل: تنظيف النص العربي/الإنجليزي، تصنيف الجوانب والمشاعر بقواعد تفهم اللهجة السعودية،
   ثم الإحصاءات والتوصيات والتنبيهات. يعمل في المتصفح وفي Node (للاختبار). */
var EA=(function(){
'use strict';
const AB='\\u0621-\\u064A\\u0671-\\u06D3';
const AD='٠١٢٣٤٥٦٧٨٩';
function norm(s){return String(s==null?'':s).toLowerCase()
 .replace(/[٠-٩]/g,d=>String(AD.indexOf(d)))
 .replace(/[‘’]/g,"'")
 .replace(/(?<=[a-z])-(?=[a-z])/g,' ')
 .replace(/[ً-ٰٟـ]/g,'')
 .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
 .replace(/([^\d\s])\1{2,}/g,'$1')
 .replace(/[#_]/g,' ').replace(/\s+/g,' ').trim()}
const isLat=t=>/^[a-z0-9' ]+$/.test(t);
const escR=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const rx=t=>{t=norm(t);const e=escR(t).replace(/ /g,'\\s+');return isLat(t)?'(?<![a-z])'+e+'(?![a-z])':e};
const src=l=>l.map(rx).join('|');
const re=(l,f)=>new RegExp(src(l),f||'');
const word=t=>isLat(t)?"(?<![a-z'])"+t+'(?![a-z])':'(?<!['+AB+'])'+t+'(?!['+AB+'])';

/* ---------- الجوانب (أُضيفت: الموظفون والأمن، السلامة، الحيوانات، الجلوس والمشي، التجديد) ---------- */
const ASPECTS={
 wait:{label:'الانتظار والطوابير',verb:'خفّفوا الانتظار',stage:'exp',ease:2,team:'فريق التشغيل',defNeg:true,
  now:'اعرضوا وقت الانتظار المتوقع عند مدخل أكثر التجارب طلبًا، وأضيفوا منظّمًا للطابور وقت الذروة.',
  next:'افتحوا حجز مواعيد للتجارب الأكثر طلبًا قبل الموسم، وصمّموا مسار الطابور بعيدًا عن الممرات.',
  verify:'قيسوا وقت الانتظار الفعلي بالدقائق في أكثر ثلاث تجارب ازدحامًا وقت الذروة.'},
 crowd:{label:'الزحام',verb:'خفّفوا الزحام',stage:'move',ease:2,team:'فريق العمليات',defNeg:true,
  now:'أعلنوا الأوقات الأهدأ (وسط الأسبوع وأول ساعة بعد الافتتاح) في الحساب الرسمي، ونظّموا اتجاه السير في الممرات الضيقة.',
  next:'راجعوا مخطط الممرات والسعة القصوى، وجهّزوا ممرات بديلة للمناطق الأكثر ازدحامًا.',
  verify:'عدّوا الزوار عند أضيق ممر وقت الذروة، وتأكدوا أن الذروة تتكرر في الأيام نفسها.'},
 entry:{label:'الوصول والمواقف',verb:'سهّلوا الوصول والمواقف',stage:'arrive',ease:2,team:'فريق البوابات والمواقف',
  now:'ضعوا لوحات واضحة للمواقف والبوابات، وانشروا أقرب بوابة لكل منطقة وسعر المواقف والنقل الداخلي.',
  next:'انشروا خطة المواقف والنقل الداخلي وأسعارها قبل الافتتاح بأسبوعين.',
  verify:'جرّبوا الوصول بأنفسكم من كل موقف إلى البوابة وسجّلوا الوقت.'},
 booking:{label:'الحجز والتذاكر',verb:'بسّطوا الحجز والتذاكر',stage:'plan',ease:2,team:'فريق التذاكر والتطبيق',
  now:'وضّحوا في صفحة الحجز أن التذاكر قد تنفد، واعرضوا البديل (تجربة تشمل الدخول).',
  next:'بسّطوا خطوات الحجز وجرّبوها مع زوار حقيقيين، واسمحوا باستخدام رصيد الألعاب المتبقي في يوم آخر.',
  verify:'راجعوا سجلات نفاد التذاكر وأخطاء الدفع.'},
 wayfinding:{label:'الإرشاد والخرائط',verb:'وضّحوا الإرشاد',stage:'move',ease:3,team:'فريق المحتوى واللوحات',
  now:'وزّعوا خريطة للتجارب عند المدخل (ورقية ورمز QR)، وأضيفوا لوحات توجيه عند التقاطعات.',
  next:'جهّزوا خريطة موحّدة تشمل المناطق الجديدة وانشروها قبل الافتتاح.',
  verify:'امشوا المسار كزائر جديد وسجّلوا الأماكن التي تتوقفون عندها.'},
 price:{label:'الأسعار',verb:'راجعوا الأسعار',stage:'exp',ease:1,team:'فريق الشراكات والتسعير',
  now:'اعرضوا الأسعار قبل الدخول وفي الإعلانات حتى لا يتفاجأ الزائر، وأبرزوا الخيارات الاقتصادية.',
  next:'اتفقوا مع الشركاء على باقات أوضح وخيار اقتصادي للأكل والماء قبل الموسم.',
  verify:'قارنوا أسعاركم بفعاليات مشابهة، وحددوا ما تملكون تغييره وما يقرره الشركاء.'},
 food:{label:'الأكل والمطاعم',verb:'حسّنوا الأكل',stage:'exp',ease:2,team:'فريق المطاعم والشركاء',
  now:'أبرزوا الأطباق الأكثر مدحًا، وتابعوا مع الشركاء الشكاوى المتكررة عن الجودة.',
  next:'راجعوا تنوع المطاعم وأصالتها لكل منطقة مع الشركاء قبل الموسم.',
  verify:'زوروا المطاعم المشتكى منها وقت الذروة قبل أي قرار.'},
 shows:{label:'العروض والألعاب',verb:'حدّثوا العروض والألعاب',stage:'exp',ease:2,team:'فريق البرامج والعروض',
  now:'انشروا جدول العروض بوضوح عند كل منطقة وفي التطبيق.',
  next:'نوّعوا العروض والألعاب بحسب ما أعجب الزوار فعلًا.',
  verify:'راجعوا الحضور الفعلي لكل عرض قبل تعديل الجدول.'},
 vendors:{label:'إلحاح البائعين',verb:'اضبطوا سلوك البائعين',stage:'exp',ease:2,team:'فريق الشركاء والتشغيل',defNeg:true,
  now:'عمّموا قاعدة «بدون إلحاح ولا مناداة» على البائعين، وراقبوها ميدانيًا كل يوم.',
  next:'أضيفوا بند السلوك وعقوبته إلى عقود البائعين، ونوّعوا المنتجات بين المناطق.',
  verify:'نفّذوا زيارة ميدانية متخفية وقت الذروة.'},
 clean:{label:'النظافة والمرافق',verb:'ارفعوا النظافة',stage:'exp',ease:3,team:'فريق النظافة والمرافق',
  now:'زيدوا جولات النظافة وقت الذروة، خصوصًا في الأيام الأولى بعد الافتتاح.',
  next:'أعيدوا توزيع نقاط النظافة ودورات المياه بحسب خريطة الازدحام.',
  verify:'جولة تفتيش وقت الذروة مع صور.'},
 staff:{label:'تعامل الموظفين والأمن',verb:'حسّنوا تعامل الموظفين والأمن',stage:'arrive',ease:2,team:'فريق الأمن والموارد البشرية',
  now:'ذكّروا فرق الأمن والبوابات بأسلوب التعامل، وضعوا مشرفًا عند البوابات وقت الذروة، ووفّروا موظفين يتكلمون الإنجليزية.',
  next:'درّبوا فرق الأمن والخدمة على الضيافة والتعامل مع زوار من ثقافات مختلفة قبل الموسم.',
  verify:'راجعوا البلاغات وتسجيلات البوابات في الأوقات المذكورة.'},
 safety:{label:'السلامة',verb:'افحصوا السلامة',stage:'exp',ease:3,team:'فريق السلامة والصيانة',defNeg:true,critical:true,
  now:'افحصوا اللعبة أو المكان المذكور فورًا مع الجهة المشغّلة، ووثّقوا نتيجة الفحص.',
  next:'اعتمدوا فحص سلامة مستقلًا ومعلنًا لكل لعبة قبل الافتتاح.',
  verify:'سجلات الفحص والصيانة للعبة أو المكان المذكور.'},
 animals:{label:'الحيوانات',verb:'راجعوا عروض الحيوانات',stage:'exp',ease:1,team:'فريق البرامج والامتثال',critical:true,
  now:'افحصوا ظروف الحيوانات المذكورة (المساحة والإضاءة والضوضاء) مع جهة مختصة.',
  next:'قرّروا هل تستمر عروض الحيوانات أو تُستبدل بتجارب بديلة.',
  verify:'تقرير من جهة مختصة بالرفق بالحيوان.'},
 seating:{label:'الجلوس والمشي',verb:'وفّروا أماكن جلوس واستراحة',stage:'move',ease:3,team:'فريق المرافق',
  now:'أضيفوا جلسات مؤقتة في المسارات الطويلة، وأعلنوا عن عربات التنقل والسكوترات.',
  next:'خطّطوا نقاط استراحة على مسافات ثابتة، خصوصًا لكبار السن والأسر.',
  verify:'قيسوا المسافة بين أماكن الجلوس في المسار الرئيسي.'},
 fresh:{label:'التجديد والتكرار',verb:'جدّدوا التجربة',stage:'exp',ease:1,team:'فريق التصميم والبرامج',
  now:'أبرزوا الجديد هذا الموسم في مقطع قصير، وأصلحوا المجسمات المتضررة.',
  next:'جدّدوا جزءًا من التجارب والمنتجات كل موسم حتى لا يشعر الزائر العائد بالتكرار.',
  verify:'قائمة بما تغيّر فعلًا عن الموسم الماضي.'}
};
const AKEYS=Object.keys(ASPECTS);
const STAGES=[{id:'plan',name:'التخطيط والحجز'},{id:'arrive',name:'الوصول والدخول'},{id:'move',name:'التنقل'},{id:'exp',name:'التجارب والخدمات'},{id:'leave',name:'المغادرة والعودة'}];
const PLAT={gmaps:'قوقل ماب',tiktok:'تيك توك',x:'X (تويتر)',other:'مصدر آخر'};
const PLATS=['gmaps','tiktok','x','other'];
const AREAS=[
 ['it','إيطاليا',['ايطاليا','الايطالي','italy','italian','venice']],['fr','فرنسا',['فرنسا','france','paris','eiffel']],
 ['jp','اليابان',['اليابان','الياباني','japan','tokyo']],['eg','مصر',['مصر','المصري','egypt','egyptian','pyramids','sphinx']],
 ['in','الهند',['الهند','الهندي','india','indian']],['es','إسبانيا',['اسبانيا','الاسباني','spain','spanish']],
 ['us','أمريكا',['امريكا','usa','united states','america']],['gr','اليونان',['اليونان','greece','greek']],
 ['cn','الصين',['الصين','الصيني','china','chinese']],['ma','المغرب',['المغرب','مغربيه','morocco','morroco']],
 ['tr','تركيا',['تركيا','تركي','turkey','turkish']],['sa','السعودية',['السعوديه','saudi zone','ksa']],
 ['af','أفريقيا',['افريقيا','africa']],['kr','كوريا',['كوريا','korea']],['mx','المكسيك',['المكسيك','mexico']],
 ['ir','إيران',['ايران','الايراني','iran']],['lv','الشام',['الشام','levant','syria']],['fm','السوق العائم',['السوق العائم','floating market']],
 ['uk','بريطانيا',['بريطانيا','united kingdom']],['cv','كورشوفيل',['كورشوفيل','courchevel']],['kw','الكويت',['الكويت','kuwait']]
].map(a=>({id:a[0],name:a[1],re:re(a[2])}));

const AKW={
 wait:['انتظار','انتظرنا','ننتظر','طابور','طوابير','تأخير','تأخرنا','queue','queues','wait','waiting','waited','long line','lines'],
 crowd:['زحمه','زحام','مزدحم','ازدحام','مزحوم','crowd','crowded','packed','jammed','congested','busy','rush','lot of people','amount of people','traffic'],
 entry:['موقف','مواقف','بوابه','بوابات','المدخل','مدخل','الهول','parking','entrance','gate','gates','entry','golf cart'],
 booking:['حجز','احجز','حجزنا','حاجز','التطبيق','تطبيق','تذاكر تخلص','booking','book','booked','app','webook','sold out','combo tickets','family tickets','ticket counter'],
 wayfinding:['ضيعنا','ضعنا','ما عرفنا وين','ما عرفت وين','لافته','لافتات','لوحات توجيه','خريطه','اتجاهات','توجيه','lost','signs','signage','directions','map','find our way','where you’re going',"where you're going"],
 price:['غالي','غاليه','اسعار','الاسعار','سعر','رخيص','مبالغ','اغلي','تذكره','تذاكر','التذكره','التذاكر','ريال','expensive','price','prices','cost','costs','overpriced','rip off','ripoff','cheap','pricey','ticket','tickets','fee','riyal','rial','sar','pay','paid','money'],
 food:['اكل','الاكل','مطعم','مطاعم','وجبه','وجبات','قهوه','حلي','اكلات','food','foods','restaurant','restaurants','eat','coffee','dessert','meal','cuisine','cuisines','dishes','ice cream','sweets','drinks'],
 shows:['عرض','عروض','حفل','مسرح','العاب','لعبه','show','shows','performance','performances','parade','fireworks','rides','ride','games','attractions','activities','experiences','roller coaster','rollercoaster','cable car','boat'],
 vendors:['بياع','بياعين','البياعين','بائع','بائعين','البائعين','الحاح','يلحون','تجار','حراج','بالغصب','مبيعات','vendor','vendors','pushy','seller','sellers','salesman','scam','stall'],
 clean:['نظافه','نظيف','نظيفه','وسخ','وسخه','اوساخ','حمامات','دورات مياه','clean','cleaned','dirty','dusty','toilet','toilets','restroom','restrooms','cleanliness','maintained','run down'],
 staff:['موظف','موظفين','الموظفين','الامن','حارس','حراس','الحراس','سكيورتي','staff','security','guard','guards','employee','employees','drivers','people at the entrance','basic english','communicate','hospitality'],
 safety:['سلامه','الامان','خطر','خطير','خطيره','اصابه','safety','unsafe','dangerous','danger','injury','injured','accident'],
 animals:['حيوان','حيوانات','الحيوانات','دلافين','دلفين','الدلافين','اسد','حوض السمك','animal','animals','dolphin','dolphins','lion','aquarium','enclosures','enclosure'],
 seating:['جلوس','كراسي','كرسي','مقاعد','نجلس','استراحه','للمشي','بيمشي','المشي','مشي','sit','seat','seats','seating','bench','benches','walk a lot','walk alot','walking','walk further','elderly','stroller','scooters','comfortable shoes','15k steps'],
 fresh:['نفس الشي','نفس المنتجات','مكرر','تكرار','ما تغير','جديد','الجديد','الجديده','the same','same products','same concept','nothing excites','nothing like it was','cracks','removing some areas','repetitive','new countries','something new','new additions','new interesting','new zones','improved so much']
};
const AK={};for(const a in AKW)AK[a]=re(AKW[a]);
const FRESH_NEG=re(['the same','same products','nothing excites','nothing like it was','cracks','removing some areas','repetitive','مكرر','تكرار','نفس الشي','نفس المنتجات','ما تغير']);
const FRESH_POS=re(['new countries','something new','new additions','new interesting','improved so much','جديد','الجديد','الجديده']);
const NEG_L=['شديد','غالي','غاليه','مبالغ','طويل','سيء','سييء','سيئه','فشل','مزعج','ازعاج','منزعجه','متترفزه','وسخ','خايس','ممل','تعب','متعب','بطيء','خسرنا','ضيعنا','ضعنا','مشكله','اسوا','اسواء','صعب','ضيق','خانق','مرهق','ما عرفنا','ما عرفت','للاسف','لخبطه','لا تنظيم','حراج','بالغصب','ظلام','قافلين','صفر',
 'expensive','overpriced','long','bad','worst','rude','rudeness','pushy','aggressive','dirty','dusty','disappoint','disappointed','poor','waste','terrible','slow','lost','boring','messy','annoying','rip off','ripoff','chaos','chaotic','confusing','difficult','nightmare','exhausting','repetitive','shocking','unacceptable','exploitation','explotation','stuck','scam','shouting','disrespectful','noisy','screaming','crazy','underwhelming','below the average','run down','sorry','trouble','lengthy','disturbing','drawbacks','overhyped','exegerated','exaggerated','pricey','high','huge queue','forced','not many','no much','cannot',"can't",'not great','be careful','inappropriate','problem','negative','sold out','dark','cold','overwhelming'];
const POS_L=['يستاهل','يستحق','حلو','حلوه','رهيب','روعه','رائع','رائعه','ممتع','ممتعه','ممتاز','جميل','احلي','لذيذ','لذيذه','نظيف','منظم','التنظيم','سلس','سريع','معقول','المعقول','مريح','مرتب','مبدع','ابداع','افضل','تحسن','واضح','سهل','سهله','محترم','كويس','متعه','استمتعت','استمتعوا','خيال','مناسب','مبهجه','اعجبتني','مميز',
 'great','amazing','love','loved','beautiful','enjoy','enjoyed','enjoyable','improved','excellent','good','nice','fun','worth','clean','smooth','best','wonderful','awesome','delicious','perfect','short','fast','quick','organized','organised','reasonable','reasonably','cheap','lovely','fantastic','impressive','easy','clear','friendly','respectful','outstanding','phenomenal','superb','magical','incredible','stunning','helpful','welcoming','supportive','top quality','glad','heaven','well managed','free','steal','blast','recommend','recommended','must visit','must-visit','gem','unforgettable','memorable','delightful','vibrant'];
const NEG_R=re(NEG_L,'g'),POS_R=re(POS_L,'g');
const NEGW=['ما','مو','غير','لا','not','no','never','without',"isn't","wasn't","don't","didn't","couldn't","won't","wouldn't","aren't"].map(word).join('|');
const NEGP=new RegExp('(?:'+NEGW+')\\s+(?:\\S+\\s+)?(?:'+src(POS_L)+')','g');
const NEGNEG=new RegExp('(?:'+NEGW+')\\s+(?:\\S+\\s+)?(?:(?:مره|جدا|كثير|ابدا|much|too|so|very)\\s+)?(?:'+src(NEG_L)+')','g');
const WAYCUE=re(['ضيعنا','ضعنا','لقينا','ما عرفنا','ما عرفت','got lost','lost'],'g');
const NEGASP={};
for(const a of AKEYS){if(!ASPECTS[a].defNeg)continue;
 NEGASP[a]=new RegExp('(?:(?<!['+AB+'])(?:ما فيه|ما كان فيه|مافيه|بدون|ما في|ما كان|مافي|ما يكون)(?!['+AB+'])|(?<![a-z])(?:no|not|never|without|less|hardly|barely|wasn\'t|isn\'t|didn\'t|don\'t|doesn\'t|might not)(?![a-z]))\\s+(?:\\S+\\s+){0,3}(?:'+src(AKW[a])+')')}
const VIS=re(['رحنا','رحت','زرت','زرنا','جربنا','جربت','رجعت','رجعنا','كنا','كنت','دخلنا','اكلنا','went','visited','tried','been','we were','i was','just got back']);
const OFFR=re(['احجز تذكرتك','احجزوا تذاكركم','احجز الان','رابط الحجز','link in bio','buy tickets','get your tickets','book now','الحساب الرسمي','official account','sponsored','اعلان']);
const RET=re(['ارجع','راجع','رجعنا','بنرجع','بارجع','برجع','come back','go back','will return','visit again','come again','re visit','revisit','be back','annual tradition','every year','many times','countless times','second visit']);
const NORET=new RegExp('(?:(?<!['+AB+'])(?:ما|مو|لا)(?!['+AB+'])\\s+(?:'+src(['ارجع','بارجع','برجع','راجع'])+')|won\'t (?:be back|return|come back)|never (?:again|coming back|come back)|one time experience|visit it once)');
const CHANCE=re(['بالصدفه','صدفه','ما كنا نعرف','اكتشفنا','اكتشفت','stumbled','by chance','discovered','hidden gem','all of a sudden']);
const CLSPLIT=new RegExp('[.!?؟،,؛;:\\n…]+|(?<!['+AB+'])(?:بس|لكن|ولكن)(?!['+AB+'])|(?<![a-z])(?:but|however|though|although)(?![a-z])');
const BENCH=re(['global village','القريه العالميه','dubai','دبي','epcot','disney','abu dhabi','global city']);
const cnt=(r,t)=>{r.lastIndex=0;return (t.match(r)||[]).length};

function judge(c,a,stars){
 if(a==='fresh')return FRESH_NEG.test(c)?'neg':FRESH_POS.test(c)?'pos':'neu';
 let neg=0,pos=0,t=c;
 if(a!=='wayfinding')t=t.replace(WAYCUE,' ');
 NEGP.lastIndex=0;NEGNEG.lastIndex=0;
 t=t.replace(NEGP,()=>{neg++;return ' '});
 t=t.replace(NEGNEG,()=>{pos++;return ' '});
 pos+=cnt(POS_R,t);neg+=cnt(NEG_R,t);
 if(ASPECTS[a].defNeg){const ng=NEGASP[a].test(c);if(ng&&!neg)return 'pos';if(!pos&&!neg)return (stars!=null&&stars>=4)?'neu':'neg'}
 if(pos>neg)return 'pos';if(neg>pos)return 'neg';if(pos&&neg)return 'mix';return 'neu';
}
function qTopic(t){
 if(/(بوابه|اوصل|entrance|which gate|how to get|parking|موقف)/.test(t))return 'where';
 if(/(اكل|مطعم|مطاعم|restaurant|food)/.test(t))return 'food';
 if(/(كم|سعر|تذكره|تذاكر|price|how much|ticket)/.test(t))return 'price';
 if(/(جديد|(?<![a-z])new(?![a-z]))/.test(t))return 'new';
 if(/(متي|اخر يوم|when)/.test(t))return 'when';
 return 'worth';
}
const TOPIC={where:'الوصول والبوابات',food:'المطاعم',price:'الأسعار والتذاكر',new:'الجديد هذا الموسم',when:'المواعيد والإغلاق',worth:'هل تستاهل الزيارة؟'};
function genSent(t){let n=0,p=0;NEGP.lastIndex=0;NEGNEG.lastIndex=0;const t2=t.replace(NEGP,()=>{n++;return ' '}).replace(NEGNEG,()=>{p++;return ' '});return {pos:cnt(POS_R,t2)+p,neg:n+cnt(NEG_R,t2)}}
function classify(text,stars){
 const t=norm(text).replace(/(?<![a-z])(?:it|this|which|that|also|and|really|clearly)\s+shows(?![a-z])/g,' ');
 const out={aspects:[],intent:'visited',uncertain:false,ret:false,noret:false,chance:false,topic:null,gen:null};
 if(OFFR.test(t)){out.intent='official';return out}
 const isQ=/[؟?]/.test(text)||new RegExp('^(?:وين|كيف|كم|متي|هل|ايش|وش|where|how|when|what|is there)(?![a-z'+AB+'])').test(t);
 if(isQ&&!VIS.test(t)){out.intent='planning';out.topic=qTopic(t);return out}
 const pairs={};
 for(const cl of t.split(CLSPLIT)){const c=cl.trim();if(!c)continue;
  for(const a of AKEYS){if(AK[a].test(c))(pairs[a]=pairs[a]||[]).push(judge(c,a,stars))}}
 for(const a in pairs){const ps=pairs[a],s=new Set(ps.filter(x=>x!=='neu'));let p;
  if(s.size>1||ps.includes('mix'))p='mix';else p=s.size?[...s][0]:'neu';
  if(stars!=null&&stars<=2&&p==='pos')p='neu';
  if(stars!=null&&stars>=4&&p==='mix')p='neu';
  out.aspects.push({a,p})}
 if(out.aspects.length===1&&out.aspects[0].p==='neu'){const g0=genSent(t);if((stars!=null&&stars<=2)||(stars==null&&g0.neg>g0.pos))out.aspects[0].p='neg';else if((stars!=null&&stars>=4)||(stars==null&&g0.pos>g0.neg))out.aspects[0].p='pos'}
 out.noret=NORET.test(t);out.ret=!out.noret&&RET.test(t);out.chance=CHANCE.test(t);
 const g=genSent(t);out.gen=g.neg>g.pos?'neg':g.pos>g.neg?'pos':null;
 if(!out.aspects.length&&!g.pos&&!g.neg&&!out.ret&&!out.noret)out.uncertain=true;
 return out;
}
function sentOf(c,stars){
 if(c.intent==='official'||c.intent==='planning')return null;
 if(stars!=null)return stars>=4?'pos':stars<=2?'neg':'neu';
 let pa=c.aspects.filter(x=>x.p==='pos').length,na=c.aspects.filter(x=>x.p==='neg').length;
 if(c.gen==='pos')pa++;if(c.gen==='neg')na++;
 return pa>na?'pos':na>pa?'neg':'neu';
}
function isTrunc(text,plat){
 if(plat!=='gmaps')return false;const t=String(text).trim();
 return t.length>=110&&!/[.!?؟)\]…»"”'’\u{1F300}-\u{1FAFF}☀-➿]$/u.test(t);
}
function areasOf(t){return AREAS.filter(a=>a.re.test(t)).map(a=>a.id)}

/* ---------- بناء العناصر من الصفوف ---------- */
function build(rows,cfg,lab){
 cfg=cfg||{};lab=lab||{};const ov=lab.ov||{},ai=lab.ai||{};
 const names=(cfg.names||[]).filter(Boolean),ex=(cfg.excl||[]).filter(Boolean);
 const nameRe=names.length?re(names):null,exRe=ex.length?re(ex):null;
 const L={total:0,dup:0,off:0,offWhy:{},official:0,captions:0,trunc:0,undated:0,uncertain:0,mistap:0,questions:0,kept:0,src:{rules:0,ai:0,manual:0}};
 const bump=w=>{L.off++;L.offWhy[w]=(L.offWhy[w]||0)+1};
 const seen=new Set(),items=[];
 for(const r of rows){L.total++;
  const t=norm(r.text),key=t+'|'+(r.platform||'');
  if(seen.has(r.id)||seen.has(key)){L.dup++;continue}seen.add(r.id);seen.add(key);
  if(r.off){bump(r.off);continue}
  const hasName=nameRe?nameRe.test(t):true,m=exRe?t.match(exRe):null;
  if(m&&!hasName){bump('تذكر فعالية أو مكانًا آخر');continue}
  if(r.needName&&!hasName){bump('لا تذكر اسم الفعالية');continue}
  const aiL=ai[r.id];
  if(aiL&&aiL.off&&!ov[r.id]){bump('الذكاء الاصطناعي: لا تخص الفعالية');continue}
  const st=r.mistap?null:r.stars;
  const c=r.official?{aspects:[],intent:'official',uncertain:false,ret:false,noret:false,chance:false,topic:null,gen:null}:classify(r.text,st);
  if(r.platform==='gmaps'&&!r.official){c.intent='visited';c.uncertain=false}
  const rules={s:sentOf(c,st),a:c.aspects.map(x=>({a:x.a,p:x.p==='mix'?'neu':x.p}))};
  let auto=rules,srcL='rules';
  if(aiL&&!r.official&&c.intent!=='planning'){auto={s:aiL.s,a:aiL.a||[]};srcL='ai'}
  const autoSrc=srcL;
  let fin=auto;
  if(ov[r.id]){fin={s:ov[r.id].s,a:ov[r.id].a||[]};srcL='manual'}
  const it=Object.assign({},r,{intent:c.intent,topic:c.topic,ret:c.ret,noret:c.noret,chance:c.chance,gen:c.gen,
   uncertain:srcL==='rules'?c.uncertain:false,auto,autoSrc,sent:fin.s,aspects:fin.a,labelSrc:srcL,
   areas:areasOf(t),trunc:isTrunc(r.text,r.platform),clipId:r.clipId||r.id});
  if(it.intent==='official'){it.sent=null;it.aspects=[]}
  items.push(it);L.kept++;L.src[srcL]++;
  if(it.intent==='official')L.official++;if(it.intent==='planning')L.questions++;
  if(it.kind==='caption')L.captions++;if(it.trunc)L.trunc++;if(!it.date)L.undated++;
  if(it.uncertain)L.uncertain++;if(r.mistap)L.mistap++;
 }
 return {items,log:L};
}
const isOp=i=>i.intent!=='official'&&i.intent!=='planning'&&!i.uncertain&&i.sent!=null;

function stats(items){
 const op=items.filter(isOp);
 const s={all:items.length,N:op.length,official:items.filter(i=>i.intent==='official').length,
  questions:items.filter(i=>i.intent==='planning').length,A:{},negAny:0,posAny:0,ret:0,noret:0,
  sources:new Set(op.map(i=>i.clipId)).size,sent:{pos:0,neu:0,neg:0,n:0}};
 for(const a of AKEYS)s.A[a]={neg:0,pos:0,neu:0,negIds:[],posIds:[],negSrc:new Set(),posSrc:new Set()};
 for(const i of op){
  s.sent[i.sent]++;s.sent.n++;
  let na=false,pa=false;
  for(const x of i.aspects){const y=s.A[x.a];if(!y)continue;
   if(x.p==='neg'){y.neg++;y.negIds.push(i.id);y.negSrc.add(i.clipId);na=true}
   else if(x.p==='pos'){y.pos++;y.posIds.push(i.id);y.posSrc.add(i.clipId);pa=true}else y.neu++}
  if(!i.aspects.length){if(i.sent==='neg')na=true;else if(i.sent==='pos')pa=true}
  if(na)s.negAny++;if(pa)s.posAny++;if(i.ret)s.ret++;if(i.noret)s.noret++;
 }
 return s;
}
function starStats(items){
 const r=items.filter(i=>i.stars!=null&&i.intent!=='official');const dist=[0,0,0,0,0,0];
 r.forEach(i=>dist[i.stars]++);const n=r.length,sum=r.reduce((t,i)=>t+i.stars,0);
 return {n,avg:n?sum/n:null,dist,low:dist[1]+dist[2],high:dist[4]+dist[5]};
}
function zt(a,n1,b,n2){if(!n1||!n2)return 0;const p1=a/n1,p2=b/n2,p=(a+b)/(n1+n2),se=Math.sqrt(p*(1-p)*(1/n1+1/n2));return se?(p1-p2)/se:0}
function pkey(id){const m=String(id).match(/^(\d+)\s*·/);if(m)return 2022+Number(m[1]);const y=String(id).match(/(20\d\d)/);return y?Number(y[1])+.5:9999}
function periods(items){return [...new Set(items.map(i=>i.period))].sort((a,b)=>pkey(a)-pkey(b)||String(a).localeCompare(String(b)))}

/* ---------- التحليل الكامل لنطاق معيّن ---------- */
function analyze(items,ctx){
 ctx=ctx||{};
 const fP=i=>!ctx.plat||ctx.plat==='all'||i.platform===ctx.plat;
 const fA=i=>!ctx.area||ctx.area==='all'||i.areas.includes(ctx.area);
 const fT=i=>!ctx.period||ctx.period==='all'||i.period===ctx.period;
 const scope=items.filter(i=>fP(i)&&fA(i)&&fT(i));
 const cur=stats(scope);
 const plist=periods(items);
 const per=plist.map(id=>({id,s:stats(items.filter(i=>i.period===id&&fP(i)&&fA(i)))}));
 /* اتجاه: آخر فترتين فيها 15 رأيًا على الأقل */
 const ok=per.filter(x=>x.s.N>=15),last=ok[ok.length-1],prev=ok[ok.length-2];
 const trend={};
 if(last&&prev)for(const a of AKEYS){const z=zt(last.s.A[a].neg,last.s.N,prev.s.A[a].neg,prev.s.N),d=last.s.A[a].neg/last.s.N-prev.s.A[a].neg/prev.s.N;
  trend[a]={d,z,flag:Math.abs(z)>=1.96?(d>0?'worse':'better'):'same',last:last.id,prev:prev.id,ln:last.s.A[a].neg,lN:last.s.N,pn:prev.s.A[a].neg,pN:prev.s.N}}
 const N=cur.N||0;
 const issues=AKEYS.map(a=>({a,n:cur.A[a].neg,src:cur.A[a].negSrc.size,share:N?cur.A[a].neg/N:0})).filter(o=>o.n>=3&&o.src>=2).sort((p,q)=>q.n-p.n).slice(0,6);
 const goods=AKEYS.filter(a=>!ASPECTS[a].defNeg).map(a=>({a,n:cur.A[a].pos,src:cur.A[a].posSrc.size,share:N?cur.A[a].pos/N:0})).filter(o=>o.n>=4&&o.src>=3).sort((p,q)=>q.n-p.n).slice(0,4);
 const byId=Object.fromEntries(scope.map(i=>[i.id,i]));
 const topArea=a=>{const c={};cur.A[a].negIds.forEach(id=>{const it=byId[id];if(it&&it.areas.length===1)c[it.areas[0]]=(c[it.areas[0]]||0)+1});const e=Object.entries(c).sort((p,q)=>q[1]-p[1])[0];return e&&e[1]>=2?{id:e[0],n:e[1]}:null};
 const recs=[];
 for(const a of AKEYS){const x=cur.A[a],A=ASPECTS[a];
  if(x.neg<5||x.negSrc.size<3)continue;
  const share=x.neg/N,tr=trend[a]||null,srcN=x.negSrc.size;
  const score=.5*Math.min(srcN,20)/20+.35*Math.min(share*100,40)/40+.15*A.ease/3;
  const prio=A.critical||(share>=.12&&tr&&tr.flag==='worse')||share>=.18?'عاجل':score>=.42?'مهم':'تحسين';
  const conf=srcN>=8&&N>=60?'قوية':srcN>=5&&N>=30?'متوسطة':'مبدئية';
  recs.push({a,label:A.label,verb:A.verb,team:A.team,now:A.now,next:A.next,verify:A.verify,ease:A.ease,
   n:x.neg,N,share,src:srcN,trend:tr,score,prio,conf,area:topArea(a),base:Math.round(share*100),target:Math.max(Math.round(share*100*2/3),2)});
 }
 recs.sort((p,q)=>((q.prio==='عاجل')-(p.prio==='عاجل'))||q.score-p.score);
 const alerts=scope.filter(i=>isOp(i)&&i.aspects.some(x=>ASPECTS[x.a]&&ASPECTS[x.a].critical&&x.p==='neg'))
  .map(i=>({item:i,a:i.aspects.find(x=>ASPECTS[x.a]&&ASPECTS[x.a].critical&&x.p==='neg').a}));
 const plats=PLATS.map(p=>{const it=scope.filter(i=>i.platform===p);if(!it.length)return null;const s=stats(it);
  const top=k=>AKEYS.map(a=>({a,n:s.A[a][k]})).filter(o=>o.n>0).sort((x,y)=>y.n-x.n)[0]||null;
  return {p,n:it.length,s,official:s.official,captions:it.filter(i=>i.kind==='caption').length,negTop:top('neg'),posTop:top('pos')}}).filter(Boolean);
 const ascope=items.filter(i=>fP(i)&&fT(i));
 const areas=AREAS.map(ar=>{const it=ascope.filter(i=>isOp(i)&&i.areas.includes(ar.id));
  return {id:ar.id,name:ar.name,n:it.length,pos:it.filter(i=>i.sent==='pos').length,neg:it.filter(i=>i.sent==='neg'||i.aspects.some(x=>x.p==='neg')).length,solo:it.filter(i=>i.areas.length===1).length}})
  .filter(r=>r.n>=3).sort((p,q)=>q.n-p.n);
 const stg={};for(const a of AKEYS)stg[a]=ASPECTS[a].stage;
 const op=scope.filter(isOp);
 const stages=STAGES.map(s=>{let pos=0,neg=0;
  for(const i of op){if(s.id==='leave'){if(i.ret)pos++;if(i.noret)neg++;continue}
   let p=false,n=false;for(const x of i.aspects){if(stg[x.a]!==s.id)continue;if(x.p==='pos')p=true;if(x.p==='neg')n=true}if(p)pos++;if(n)neg++}
  const t=pos+neg;let st,cls;
  if(t<6){st='بيانات قليلة';cls='mut'}else if(s.id==='leave'){st=pos>=neg?'يرغبون بالعودة':'لا يرغبون بالعودة';cls=pos>=neg?'ok':'bad'}
  else if(neg/t>=.55){st='مشكلة';cls='bad'}else if(pos/t>=.6){st='نقطة قوة';cls='ok'}else{st='آراء مختلطة';cls='warn'}
  return {id:s.id,name:s.name,pos,neg,st,cls}});
 const bench=scope.filter(i=>isOp(i)&&BENCH.test(norm(i.text)));
 const qmap={};scope.filter(i=>i.intent==='planning').forEach(i=>{qmap[i.topic]=(qmap[i.topic]||0)+1});
 const questions=Object.entries(qmap).map(e=>({t:e[0],label:TOPIC[e[0]]||e[0],n:e[1]})).sort((p,q)=>q.n-p.n);
 const ideas=[];
 goods.slice(0,2).forEach(g=>ideas.push({t:'أبرزوا «'+ASPECTS[g.a].label+'» في التسويق',why:g.n+' رأيًا إيجابيًا من '+g.src+' مصدرًا مختلفًا.',test:'انشروا مقطعًا قصيرًا عنه لمدة أسبوع وقارنوا الإشادة قبله وبعده.'}));
 areas.filter(r=>r.n>=5&&r.pos/r.n>=.8).slice(0,1).forEach(r=>ideas.push({t:'اجعلوا '+r.name+' محطة رئيسية في مسار الزيارة',why:r.pos+' من '+r.n+' آراء تذكرها بإيجابية.',test:'ضعوها في «مسار نصف يوم» مقترح وتابعوا الأسئلة عنها.'}));
 questions.filter(q=>q.n>=2).slice(0,1).forEach(q=>ideas.push({t:'محتوى يجاوب على «'+q.label+'»',why:q.n+' منشورات تسأل عنه.',test:'منشور واحد مثبّت يجاوب السؤال، ثم تابعوا تكراره.'}));
 const chance=op.filter(i=>i.chance);
 if(chance.length>=2)ideas.push({t:'دليل «أماكن لا تفوتكم»',why:chance.length+' زوار ذكروا أنهم اكتشفوا أماكن بالصدفة.',test:'لوحة عند المدخل بثلاثة أماكن مخفية.'});
 return {scope,cur,per,trend,last,prev,issues,goods,recs,alerts,plats,areas,stages,bench,questions,ideas,stars:starStats(scope)};
}

/* ---------- الدقة: مقارنة تصنيف الآلة بالمراجعة اليدوية ---------- */
function accuracy(items,ov){
 const rev=items.filter(i=>ov[i.id]&&i.intent!=='official');
 const r={n:rev.length,sentOk:0,sentN:0,asp:{},bySrc:{rules:{n:0,ok:0},ai:{n:0,ok:0}}};
 for(const a of AKEYS)r.asp[a]={tp:0,fp:0,fn:0};
 for(const i of rev){const g=ov[i.id],m=i.auto,ms=i.autoSrc||'rules';
  if(g.s&&m.s){r.sentN++;const ok=g.s===m.s;if(ok)r.sentOk++;const b=r.bySrc[ms]||r.bySrc.rules;b.n++;if(ok)b.ok++}
  const gm={},mm={};(g.a||[]).forEach(x=>gm[x.a]=x.p);(m.a||[]).forEach(x=>mm[x.a]=x.p);
  for(const a of AKEYS){const gp=gm[a],mp=mm[a];
   if(gp&&mp&&gp===mp)r.asp[a].tp++;else{if(mp)r.asp[a].fp++;if(gp)r.asp[a].fn++}}}
 return r;
}

return {AKRE:AK,norm,re,classify,build,stats,starStats,analyze,periods,pkey,accuracy,isOp,ASPECTS,AKEYS,STAGES,PLAT,PLATS,AREAS,TOPIC,zt};
})();
if(typeof module!=='undefined')module.exports=EA;
