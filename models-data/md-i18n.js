(function(){
if(window.kuT)return;
// kube is bilingual: Arabic or English, one language per screen. The other seven dictionaries are still
// in md-i18n-d1/d2 but are not offered anywhere (قرار كريم، ١١ ديسمبر ٢٠٢٦).
const LANGS=[['ar','العربية'],['en','English']];
const D=window.__kuD;
const LS='kk_lang',CODES=LANGS.map(x=>x[0]);
const BCP={ar:'ar',en:'en',es:'es',it:'it',de:'de',fr:'fr',zh:'zh-Hans',ja:'ja',ko:'ko'};
function detect(list){
 list=list||(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'en']);
 for(const raw of list){
  const p=String(raw).toLowerCase().replace(/_/g,'-').split('-'),b=p[0];
  if(b==='zh'){ // Simplified only: zh, zh-cn, zh-sg, zh-hans*. Traditional (hant/tw/hk/mo) is not offered.
   const r=p.slice(1);
   if(r.includes('hant')||r.includes('tw')||r.includes('hk')||r.includes('mo'))continue;
   return 'zh'}
  if(CODES.includes(b))return b}
 return 'ar'}
let cur=null;try{cur=localStorage.getItem(LS)}catch(e){}
let chosen=CODES.includes(cur);if(!chosen)cur='en'; // English is the default (كريم، ١١ ديسمبر ٢٠٢٦); the settings switch changes it
const AR=/[\u0600-\u06FF]/;
const esc=s=>s.replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&');
const rx={};
function rxFor(l){if(rx[l])return rx[l];const d=D[l];const ks=Object.keys(d).sort((a,b)=>b.length-a.length);
 rx[l]=new RegExp('(?<![\\u0600-\\u06FF])(?:'+ks.map(esc).join('|')+')(?![\\u0600-\\u06FF])','g');return rx[l]}
// supplementary entries: XR = english -> target (for text that is english in the source)
// XA = arabic -> target (for arabic source strings the main dictionaries miss)
const XR={
 ar:{"exposure":"تعريض","Device":"الجهاز","60 fps (لو Device يقدر)":"60 إطار/ث (لو الجهاز يقدر)","min ":"أقل ","worst frame":"أسوأ فريم","CPU":"معالج"},
 en:{"60 fps (لو Device يقدر)":"60 fps (if the device can)","Turn شمال":"Turn left","👥 Woman 56 أ":"👥 Woman 56 A","👥 Woman 56 ب":"👥 Woman 56 B"},
 es:{"exposure":"exposición"},it:{"exposure":"esposizione"},de:{"exposure":"Belichtung"},fr:{"exposure":"exposition"},zh:{"exposure":"曝光"},ja:{"exposure":"露出"},ko:{"exposure":"노출"}
};
const XA={en:{"شيل القماش":"Remove cloth","المكونات":"Components","حقوق وتراخيص":"Credits & licences","Turn شمال":"Turn left","👥 Woman 56 أ":"👥 Woman 56 A","👥 Woman 56 ب":"👥 Woman 56 B"},
 es:{"شيل القماش":"Quitar tela","المكونات":"Componentes","حقوق وتراخيص":"Créditos y licencias"},
 it:{"شيل القماش":"Rimuovi stoffa","المكونات":"Componenti","حقوق وتراخيص":"Crediti e licenze"},
 de:{"شيل القماش":"Stoff entfernen","المكونات":"Komponenten","حقوق وتراخيص":"Danksagungen und Lizenzen"},
 fr:{"شيل القماش":"Retirer le tissu","المكونات":"Composants","حقوق وتراخيص":"Crédits et licences"},
 zh:{"شيل القماش":"移除布料","المكونات":"组件","حقوق وتراخيص":"致谢与许可"},
 ja:{"شيل القماش":"布を外す","المكونات":"コンポーネント","حقوق وتراخيص":"クレジットとライセンス"},
 ko:{"شيل القماش":"천 제거","المكونات":"구성 요소","حقوق وتراخيص":"크레딧 및 라이선스"}};
for(const l in XA){D[l]=Object.assign({},D[l]||{},XA[l]);if(rx[l])delete rx[l]}
// نصوص الشِل والإعدادات اللي كانت بتفضل عربي في وضع English: اللي بيبان منها في الشاشة
// الرئيسية، وشريط الأدوات، والتابات، وبانل الإعدادات. الباقي (1199 نص) لسه محتاج ترجمة.
const XS={en:{
 "إنشاء":"Create","أنيميشن":"Animation","الشخصيات":"Characters","قياس":"Measure",
 "مستوى":"Plane","دايرة":"Circle","Sphere أيقو":"Sphere icon","مخروط":"Cone","طارة":"Torus","Mesh مسطحة":"Flat mesh",
 "شخصيات جاهزة":"Ready-made characters","Loop cut ضلوع":"Loop cut edges","Merge النقط القريبة":"Merge nearby points",
 "لحم Points T":"Weld points T","Clear أوجه":"Clear faces","حل الأوجه":"Dissolve faces","حاد":"Sharp",
 "أوتو سموث":"Auto smooth","سبديفيجن":"Subdivision","تقليل ساب":"Decimate","Edit الشبكة":"Edit mesh",
 "Add غرفة":"Add room","وش خارجي":"Outside face","خط الزمن":"Timeline","الفيسات":"Faces",
 "الإضاءة":"Lighting","الجودة":"Quality","الحركة":"Motion","التصدير":"Export",
 "كل الأدوات":"All tools","الكل":"All","المزيد":"More",
 "الإعدادات":"Settings","اللغة":"Language","العربية":"Arabic",
 "الإعدادات واللغة":"Settings & language","فتح ملف":"Open file","تصدير":"Export","إغلاق":"Close",
 "التنبيهات":"Notifications","تنبيهات على الشاشة":"On-screen toasts","تلميحات الأزرار":"Button hints",
 "السناب":"Snap","السناب شغال":"Snap on","الخطوة":"Step",
 "المحاور والتراجع":"Gizmo and undo","حجم المحاور":"Gizmo size","صغير":"Small","وسط":"Medium","كبير":"Large",
 "خطوات التراجع":"Undo steps","تصليح الخامة تلقائيًا":"Auto texture repair",
 "الإضاءة والعرض":"Lighting and display","الإضاءة الرئيسية":"Key light","قوتها":"Strength",
 "خفيفة":"Low","عادية":"Normal","قوية":"High","العرض":"Display",
 "رمادي":"Grey","ملوّن":"Shaded","رندر":"Render","لون التمييز":"Accent colour",
 "الحفظ والحجم":"Save and size","الحفظ التلقائي":"Autosave","كل":"Every",
 "2.5 ث":"2.5 s","5 ث":"5 s","10 ث":"10 s","30 ث":"30 s",
 "مقياس الواجهة":"Interface scale","عادي":"Normal","أكبر 15%":"15% bigger","أكبر 30%":"30% bigger",
 // كلمات بتتبني كأجزاء نص منفصلة في الشِل، فمحتاجة مدخل لوحدها
 "أيقو":"icon","مسطحة":"flat","ضلوع":"edges","أوجه":"faces","النقط القريبة":"nearby points","لحم":"weld",
 "الشبكة":"mesh","غرفة":"room","الرندر":"render","الإضافات":"Add-ons","المعدّلات":"Modifiers",
 "النسخ":"Versions","⤓ نزّل نسخة":"⤓ Download a copy","⤒ رجّع من ملف":"⤒ Restore from a file",
 // دفعة ١: الإضافات، إعدادات العنصر، الطبقات (md-addons, md-item, md-item3, md-layers)
 "افتح":"Open",
 "الإضافة دي مش محمّلة":"This add-on is not loaded",
 "شجرة المشهد: طبقات وأجسام، إظهار وقفل وسحب":"Scene tree: layers and objects, show, lock and drag",
 "عمق ميدان + ألوان وفينييت وحبيبات وتسريب ضوء":"Depth of field + colour, vignette, grain and light leaks",
 "كاميرا بتتبع العربية: خلف/جانب/أمام/فوق":"Camera that follows the car: back, side, front, above",
 "كسر إزاز، رصاص ودم، ثقب أسود، خبطة العربية، طيران الشخصية":"Glass breaking, bullets and blood, black hole, car hit, character flying",
 "مطر وثلج وهوا":"Rain, snow and wind",
 "نص أو صورة ملزوقة على حيطة أو سطح بالمنظور":"Text or image stuck on a wall or surface in perspective",
 "✓ تم":"✓ Done",
 "🌦 طقس":"🌦 Weather",
 "🎞️ سينما":"🎞️ Cinema",
 "🎬 كاميرا تتبع":"🎬 Follow camera",
 "💥 مؤثرات":"💥 Effects",
 "🗂 أوتلاينر":"🗂 Outliner",
 "🧩 إضافات":"🧩 Add-ons",
 "🧩 الإضافات":"🧩 Add-ons",
 "🧹 نضّف":"🧹 Clean up",
 "🪧 نص ولوجو":"🪧 Text and logo",
 "إعدادات العنصر":"Item settings",
 "إعدادات الكاميرا للعرض كله، مش لعنصر واحد.":"Camera settings for the whole view, not one item.",
 "ارتفاع النظر":"Eye height",
 "اسم العنصر":"Item name",
 "اقفل":"Lock",
 "التوهج":"Glow",
 "الصوت":"Sound",
 "العدسة (FOV)":"Lens (FOV)",
 "الفيديو":"Video",
 "الكراكتر":"Character",
 "اللمبة":"Lamp",
 "باقي الإعدادات (الخامات، الفيزيا، الحركة) في المراحل الجاية.":"The rest of the settings (materials, physics, motion) come in later stages.",
 "جسم":"Body",
 "دوس على أي عنصر في المشهد، وبانله هتفتح هنا. كل إعدادات العنصر في مكان واحد.":"Tap any item in the scene and its panel opens here. All of the item's settings in one place.",
 "سطح فاضي":"Empty surface",
 "سطح فيديو":"Video surface",
 "كاميرا المشهد":"Scene camera",
 "كراكتر":"Character",
 "لون التوهج":"Glow colour",
 "مفيش عنصر محدد":"Nothing selected",
 "نص/لوجو":"Text/logo",
 "⏸ وقّف":"⏸ Stop",
 "✨ التوهج شغال — اقفله":"✨ Glow is on — turn it off",
 "✨ خلّيه متوهج":"✨ Make it glow",
 "⟳ لف":"⟳ Rotate",
 "🌚 مقفولة":"🌚 Locked",
 "🎞 شيل الفيديو (السطح يفضل)":"🎞 Remove the video (the surface stays)",
 "🎞 فيديو من جهازك":"🎞 Video from your device",
 "🎥 الكاميرا":"🎥 Camera",
 "🎥 تسجيل الكاميرا":"🎥 Camera recording",
 "🎬 بانل الفيديو الكامل":"🎬 Full video panel",
 "👁 رجّع الشكل":"👁 Show the shape",
 "👁 ظاهر":"👁 Visible",
 "💡 بينور اللي حواليه — اقفله":"💡 Lighting its surroundings — turn it off",
 "💡 خلّيه ينور اللي حواليه":"💡 Make it light its surroundings",
 "💡 شغالة":"💡 On",
 "📦 العنصر":"📦 Item",
 "🔁 تكرار شغال":"🔁 Repeat on",
 "🔁 خلّيه يكرر":"🔁 Make it repeat",
 "🔇 صوت مقفول":"🔇 Sound off",
 "🔊 صوت شغال":"🔊 Sound on",
 "🕹 كاميرا حرة":"🕹 Free camera",
 "🗑 امسح":"🗑 Delete",
 "🗑 امسح السطح":"🗑 Delete the surface",
 "🙂 محرر الفيسات":"🙂 Face editor",
 "🚫 مخفي":"🚫 Hidden",
 "🫥 اخفي الشكل بس":"🫥 Hide the shape only",
 "🧣 شيل القماش":"🧣 Remove the cloth",
 "🧵 القماش والنصوص":"🧵 Cloth and text",
 "إخفاء جزئي للطبقة: يخفي المجسمات ونور المصابيح يفضل شغال":"Partial hide for the layer: hides the objects, the lamps' light stays on",
 "إخفاء جزئي: يخفي المجسم والنور يفضل شغال":"Partial hide: hides the object, the light stays on",
 "اسحب الطبقة جوه طبقة تانية":"Drag the layer into another layer",
 "اسحب لتحريك اللوحة":"Drag to move the panel",
 "اسحب لنقله لطبقة":"Drag to move it to a layer",
 "العين: تخفي المجسم بس والنور يفضل شغال · زرار اللمبة: يقفل النور (مع العين = إخفاء كلي)":"Eye: hides the object only, the light stays on · lamp button: turns the light off (with the eye = fully hidden)",
 "المشهد فاضي — ضيف حاجة":"The scene is empty — add something",
 "بحث…":"Search…",
 "طبقة":"Layer",
 "طبقة 1":"Layer 1",
 "عنصر":"Item",
 "نور الطبقة: اقفله ومع إخفاء الطبقة يبقى إخفاء كلي":"Layer light: turn it off, and with the layer hidden it becomes a full hide",
 "نور اللمبة: اقفله ومع الإخفاء يبقى إخفاء كلي":"Lamp light: turn it off, and with hiding it becomes a full hide",
 "— فاضية":"— empty",
 "— مفيش نتايج":"— no results",
 "⤵ انقل المختار هنا":"⤵ Move the selection here",
 "🌐 المشهد":"🌐 Scene",
 "🗂 الطبقات":"🗂 Layers",
 "🗂 المشهد":"🗂 Scene",
 "🪧 نصوص ولوجوهات":"🪧 Text and logos",
 "＋ طبقة":"＋ Layer",
 "＋ طبقة جواها":"＋ Layer inside it",
 // دفعة ٢: الحركة والكاميرا (md-ak, md-cam, md-cmove)
 "<b>🎞 حركة المجسمات</b>":"<b>🎞 Object motion</b>",
 "اتضاف مفتاح عند":"Key added at",
 "⏮ للأول":"⏮ To start",
 "▶ شغّل":"▶ Play",
 "⠿ اسحب من هنا":"⠿ Drag from here",
 "🎞 حركة":"🎞 Motion",
 "🔁 تكرار: شغال":"🔁 Repeat: on",
 "🔁 تكرار: مقفول":"🔁 Repeat: off",
 "＋ مفتاح للمحدد":"＋ Key the selection",
 "م (بيقف عند الحيطة أو آخر المسافة، دوس الحركة تاني يبدأ من الأول)":"m (stops at the wall or the end of the run; tap the move again to start over)",
 "<b>🎬 حركات جاهزة</b>":"<b>🎬 Ready-made moves</b>",
 "العدسة":"Lens",
 "حرّك الكاميرا ودوس لقطة، وبعدين شغّل.":"Move the camera, tap Shot, then play.",
 "مشيت":"Walked",
 "↔ يمين/شمال":"↔ Left/right",
 "↕ ارتفاع":"↕ Height",
 "↗ قدّام/ورا":"↗ Forward/back",
 "⏸ ثابتة":"⏸ Still",
 "◐ ميل جانبي":"◐ Side tilt",
 "⟲ لف":"⟲ Roll",
 "⤒ ميل فوق/تحت":"⤒ Tilt up/down",
 "🌬 تنفس بطيء":"🌬 Slow breathing",
 "🎞 دولي للأمام (0.8 م/ث)":"🎞 Dolly forward (0.8 m/s)",
 "🎥 شغالة":"🎥 On",
 "🎥 كاميرا حرة":"🎥 Free camera",
 "🎥 مقفولة":"🎥 Off",
 "🏃 جري (3.5 م/ث)":"🏃 Run (3.5 m/s)",
 "💥 هزة قوية":"💥 Hard shake",
 "📍 من الشاشة":"📍 From the screen",
 "🔍 زووم (FOV)":"🔍 Zoom (FOV)",
 "🚁 طيران بطيء (0.6 م/ث)":"🚁 Slow flight (0.6 m/s)",
 "🚶 مشي (1.4 م/ث)":"🚶 Walk (1.4 m/s)",
 "🤲 كاميرا باليد":"🤲 Handheld camera",
 "＋ لقطة":"＋ Shot",
 "أوربت حوالين الهدف":"Orbit around the target",
 "ارتداد خفيف":"Light bounce",
 "ارتفاع الكرين":"Crane height",
 "المدة":"Duration",
 "المقدار (دولي/زوم)":"Amount (dolly/zoom)",
 "حركات جاهزة (من مكان الكاميرا الحالي ناحية المحدد أو نقطة الهدف)":"Ready-made moves (from the camera's current position toward the selection or the target point)",
 "دولي زوم":"Dolly zoom",
 "دولي للخلف":"Dolly back",
 "زاوية الأوربت":"Orbit angle",
 "سلاسة لقطات الكاميرا الحالية":"Smoothing of the camera's current shots",
 "سلس قوي":"Very smooth",
 "كرين لفوق":"Crane up",
 "↩ رجّع اللقطات اللي قبل الحركة الجاهزة":"↩ Restore the shots from before the ready-made move",
 "↺ الأوربت: ناحية الشمال":"↺ Orbit: to the left",
 "↻ الأوربت: ناحية اليمين":"↻ Orbit: to the right",
 "➡ سهولة على المسار كله (من غير وقوف عند كل لقطة)":"➡ Ease across the whole path (no stop at each shot)",
 "➡ سهولة على المسار كله (من غير وقوف عند كل لقطة): شغال":"➡ Ease across the whole path (no stop at each shot): on",
 "➡ سهولة على المسار كله (من غير وقوف عند كل لقطة): مقفول":"➡ Ease across the whole path (no stop at each shot): off",
 "⬆ دولي للأمام":"⬆ Dolly forward",
 "⬇ دولي للخلف":"⬇ Dolly back",
 "🌀 دولي زوم":"🌀 Dolly zoom",
 "🌊 منحنى ناعم بين اللقطات":"🌊 Smooth curve between shots",
 "🌊 منحنى ناعم بين اللقطات: شغال":"🌊 Smooth curve between shots: on",
 "🌊 منحنى ناعم بين اللقطات: مقفول":"🌊 Smooth curve between shots: off",
 "🎥 حركة الكاميرا":"🎥 Camera motion",
 "🏗 كرين لفوق":"🏗 Crane up",
 "🔄 أوربت":"🔄 Orbit",
 // دفعة ٣: البيئة، الخامات، الإضاءة، القياس (md-env, md-fm, md-gi, md-glass, md-lights, md-mat, md-meas)
 "<b>🌤 البيئة</b>":"<b>🌤 Environment</b>",
 "الساعة":"Hour",
 "بتشيل الحيطان والسقف وتحط سما وأرض وشمس بوقت اليوم.":"Removes the walls and ceiling and puts in a sky, ground and sun with a time of day.",
 "ضوء المصابيح والتوهج بيشتغلوا عادي. الظل بيتحسب حوالين الغرفة بس.":"Lamps and glow still work. Shadows are computed around the room only.",
 "☀️ ظهر":"☀️ Noon",
 "☁️ غيم":"☁️ Overcast",
 "☁️ غيم: شغال":"☁️ Overcast: on",
 "🌅 فجر":"🌅 Dawn",
 "🌇 غروب":"🌇 Sunset",
 "🌍 بيئة مفتوحة: شغالة":"🌍 Open environment: on",
 "🌙 ليل":"🌙 Night",
 "🌤 بيئة":"🌤 Environment",
 "🏠 بيئة مفتوحة: مقفولة (جوه الغرفة)":"🏠 Open environment: off (inside the room)",
 "1) اختار فيسات من محرر الفيسات  2) اختار الخامة  3) طبّق":"1) Select faces in the face editor  2) Pick the material  3) Apply",
 "<b>🧱 خامة لكل فيس</b>":"<b>🧱 Material per face</b>",
 "اتحفظت. اختار مجسم":"Saved. Select an object",
 "اتطبقت على":"Applied to",
 "اختار فيسات الأول (نمط فيس)":"Select faces first (face mode)",
 "حط خامة 🎨 على المجسم الأول":"Put a material 🎨 on the object first",
 "صورة من الموبايل أو الكمبيوتر كخامة (بتتصغر 512 بكسل، وبتتحفظ مع الغرفة)":"A photo from your phone or computer as a material (scaled down to 512 px, saved with the room)",
 "صورتي":"My photo",
 "📷 اختار صورة":"📷 Pick an image",
 "🧱 خامة فيس":"🧱 Face material",
 "الإضاءة غير المباشرة (GI): الضوء بيرتد من الأرض والحيطان ويلوّن الغرفة":"Global illumination (GI): light bounces off the floor and walls and tints the room",
 "✅ GI شغال":"✅ GI on",
 "⬜ GI مقفول":"⬜ GI off",
 "اتعلمت عربية":"Learned as a car",
 "علّمها عربية":"Mark it as a car",
 "يعلّم المجسم المستورد إنه عربية عشان الخبطة وتكسير الإزاز يشتغلوا عليه":"Marks the imported object as a car so hits and glass breaking work on it",
 "🚗 عربية":"🚗 Car",
 "<b>💡 أنواع الإضاءة</b>":"<b>💡 Light types</b>",
 "اختار لمبة عشان تعدّل لونها ورعشتها. شدتها وارتفاعها من بانل الإضاءة.":"Pick a lamp to change its colour and flicker. Its strength and height are in the lighting panel.",
 "لف الكشاف بزرار الدوران ⟳ عشان يتحرك اتجاهه.":"Rotate the spotlight with ⟳ to change its direction.",
 "⚙ إعدادات اللمبة":"⚙ Lamp settings",
 "⚪ LED أبيض":"⚪ White LED",
 "⬇ نزّلها لنص الارتفاع":"⬇ Lower it to half the height",
 "🏮 فانوس":"🏮 Lantern",
 "💡 لمبة دافية":"💡 Warm bulb",
 "💡 مصابيح":"💡 Lamps",
 "🔦 كشاف":"🔦 Spotlight",
 "🕯 شمعة":"🕯 Candle",
 "🟣 نيون":"🟣 Neon",
 "<b>🎨 الخامات</b>":"<b>🎨 Materials</b>",
 "اتصلح":"Fixed",
 "اختار مجسم الأول (مش شخصية ولا إضاءة).":"Select an object first (not a character or a light).",
 "صلّح الخامة":"Repair the texture",
 "مش قادر أصلح الخامة":"Can't repair the texture",
 "مفيش حاجة محتاجة تصليح":"Nothing needs repairing",
 "↩ رجوع للخامة الأصلية":"↩ Back to the original texture",
 "🎨 خامات":"🎨 Materials",
 "إيقاف القياس":"Stop measuring",
 "ابدأ القياس":"Start measuring",
 "ادوس واسحب على المشهد، العدسة بتكبّر مكان النقطة، سيب علشان تثبّتها.":"Tap and drag on the scene; the loupe magnifies the point, release to set it.",
 "اسحب لحد النقطة التانية وسيب. العدسة بتكبّر مكان صباعك.":"Drag to the second point and release. The loupe magnifies where your finger is.",
 "اضغط ابدأ، وبعدها اختار نقطتين على المشهد. الوحدة متر.":"Press Start, then pick two points in the scene. The unit is metres.",
 "سناب الزاوية 15°":"Snap angle 15°",
 "سناب النقط":"Snap points",
 // دفعة ٤: الجيزمو، الأداء، المكونات، المسارات (md-gizmo, md-lim, md-outl, md-pa)
 " · المجسم مش متدوّر، فالمحلي زي العام دلوقتي":" · The object isn't rotated, so local is the same as global right now",
 " · المحاور مخفية في وضع التعديل، بترجع لما تخرج":" · The axes are hidden in edit mode; they come back when you leave it",
 "الأداة:":"Tool:",
 "المحاور مخفية":"Axes hidden",
 "المحور:":"Axis:",
 "تحجيم":"Scale",
 "تعديل الشبكة":"Edit mesh",
 "عام":"Global",
 "محلي":"Local",
 " مصباح مطفي فوق الحد":"lamp turned off above the limit",
 "<b>⚙ أداء الجهاز</b>":"<b>⚙ Device performance</b>",
 "أدوات القياس":"Measuring tools",
 "أقصى عدد مصابيح شغالة (الباقي بيتطفي بالترتيب، مش بيتمسح)":"Maximum number of working lamps (the rest are turned off in order, not deleted)",
 "الجهاز:":"Device:",
 "مستوى الأداء (بيحدد حد المصابيح وجودة الظل). تلقائي بيقدّر من الجهاز":"Performance level (sets the lamp limit and shadow quality). Auto estimates from the device",
 "⚙ أداء":"⚙ Performance",
 "✅ الظل شغال":"✅ Shadows on",
 "⬜ الظل مقفول":"⬜ Shadows off",
 "<b>📋 المكونات</b>":"<b>📋 Components</b>",
 "الطبقة مقفولة":"The layer is locked",
 "حيطان، أرضية، سقف":"Walls, floor, ceiling",
 "كل حاجة في المشهد هنا، حتى المخفي. 🚫 يعني مخفي (دوس 👁 يرجّعه).":"Everything in the scene is here, even what's hidden. 🚫 means hidden (tap 👁 to bring it back).",
 "مفيش مكونات":"No components",
 "يخفي اللمبة من المشهد والنور يفضل شغال":"Hides the lamp from the scene and the light stays on",
 "❌ شيل القماش":"❌ Remove the cloth",
 "🏠 افتح الغرفة":"🏠 Open the room",
 "🏠 الغرفة (حيطان وأرضية)":"🏠 The room (walls and floor)",
 "💡 لمبات":"💡 Lamps",
 "📋 المكونات":"📋 Components",
 "📋 شوف كل المكونات":"📋 See all components",
 "📦 حاجات تانية":"📦 Other things",
 "🧍 شخصيات":"🧍 Characters",
 "🧣 القماش":"🧣 Cloth",
 "(اختار حاجة)":"(select something)",
 "<b>🛤 مسار حركة</b>":"<b>🛤 Motion path</b>",
 "اللي بيمشي:":"What moves:",
 "المحدد هو اللي بيمشي على المسار (الكاميرا ثابتة).":"The selection travels along the path (the camera stays still).",
 "↶ آخر نقطة":"↶ Last point",
 "↻ اعكس اتجاه المواجهة":"↻ Flip the facing direction",
 "↻ الاتجاه معكوس":"↻ Direction flipped",
 "▶ شغّل من البداية":"▶ Play from the start",
 "✏️ رسم: شغال (دوس على الأرض)":"✏️ Draw: on (tap the ground)",
 "✏️ رسم: مقفول":"✏️ Draw: off",
 "🎯 خد المحدد حالياً":"🎯 Use the current selection",
 "📍 ابدأ عند رأس التشغيل":"📍 Start at the playhead",
 "🗑 امسح المسار":"🗑 Delete the path",
 "🛤 تتبّع: شغال":"🛤 Follow: on",
 "🛤 تتبّع: مقفول":"🛤 Follow: off",
 "🛤 مسار":"🛤 Path",
 // دفعة ٥: التوهج والإضاءة (md-lit)
 " مصادر ضوء. التوهج شغال من غير إضاءة.":"light sources. Glow works without lighting.",
 " مصادر ضوء. قفّل واحد الأول.":"light sources. Turn one off first.",
 "<b>💡 توهج وضوء</b>":"<b>💡 Glow and light</b>",
 "اختار مجسم أو فيديو.":"Select an object or a video.",
 "افتح بانل المصابيح":"Open the lamps panel",
 "الحد الأقصى":"Maximum",
 "اللمبة ليها بانل خاص بيها.":"The lamp has its own panel.",
 "مصادر الضوء:":"Light sources:",
 "ملحوظة: ده توهج وإضاءة بنقطة ضوء، مش إضاءة غير مباشرة حقيقية (GI).":"Note: this is glow plus a point light, not real global illumination (GI).",
 "✨ توهج: شغال":"✨ Glow: on",
 "✨ خلّي المجسم متوهج":"✨ Make the object glow",
 "💡 بينور اللي حواليه: شغال":"💡 Lighting its surroundings: on",
 "💡 توهج":"💡 Glow",
 "💡 خليه ينور اللي حواليه":"💡 Make it light its surroundings",
 "💡 ضوء من الفيديو: شغال":"💡 Light from the video: on",
 "💡 ضوء من الفيديو: مقفول":"💡 Light from the video: off",
 // دفعة ٦: التشخيص، أسماء الأشكال، منيو الضغط الطويل
 "جاهز":"Ready",
 "تشخيص":"Diagnostics",
 "Eruda وصل ولا يعرّف نفسه":"Eruda loaded but doesn't identify itself",
 "Spector وصل ولا يعرّف نفسه":"Spector loaded but doesn't identify itself",
 "أحمّل Eruda…":"Loading Eruda…",
 "أحمّل Spector…":"Loading Spector…",
 "التقط الطلب ولا رجع إطار":"Captured the request but no frame came back",
 "سياق:":"Context:",
 "فشل الالتقاط:":"Capture failed:",
 "فشل الكونسول:":"Console failed:",
 "لا توجد لوحة رسم":"No canvas",
 "لا يوجد سياق WebGL":"No WebGL context",
 "لم يصل":"did not load",
 "استعادة الشكل الأصلي":"Restore the original shape",
 "شبكة مسطحة":"Flat mesh",
 "كورة أيقو":"Sphere icon",
 "خصائص":"Properties",
 "نسخة":"Duplicate",
 // دفعة ٧: النص واللوجو على الأسطح (md-decal)
 "اكتب هنا":"Type here",
 "الحجم":"Size",
 "الشفافية":"Opacity",
 "خط ثابت":"Fixed font",
 "خط عادي":"Regular font",
 "خط يد":"Handwriting font",
 "دوس على حيطة أو سطح":"Tap a wall or a surface",
 "نص":"Text",
 "▭ خلفية: شغال":"▭ Background: on",
 "▭ خلفية: مقفول":"▭ Background: off",
 "☀ بدون تظليل:":"☀ No shading:",
 "☀ بدون تظليل: شغال":"☀ No shading: on",
 "☀ بدون تظليل: مقفول":"☀ No shading: off",
 "✏ حدّث النص والشكل من فوق":"✏ Update the text and shape above",
 "➕ نص جديد":"➕ New text",
 "🅱 عريض: شغال":"🅱 Bold: on",
 "🅱 عريض: مقفول":"🅱 Bold: off",
 "👆 دوس على حيطة أو سطح عشان تلزقه...":"👆 Tap a wall or surface to stick it...",
 "📍 انقله لمكان تاني":"📍 Move it elsewhere",
 "🖼 لوجو":"🖼 Logo",
 "🖼 لوجو من الصور":"🖼 Logo from your images",
 "🪧 نص ولوجو على الحيطة":"🪧 Text and logo on the wall",
 "🪧 نص/لوجو":"🪧 Text/logo",
}};
for(const l in XS){D[l]=Object.assign({},D[l]||{},XS[l]);if(rx[l])delete rx[l]}
const RV={},RX={};
function revFor(l){
 if(RV[l])return RV[l];
 const r={},en=D['en']||{},tgt=D[l]||{};
 for(const ar in en){const e=en[ar];if(!e||!e.trim())continue;const t=(l==='ar')?ar:tgt[ar];
  if(t&&t!==e&&!AR.test(e))r[e.trim()]=t}
 const X=XR[l]||{};for(const k in X)r[k]=X[k];
 RV[l]=r;return r}
function rxRev(l){if(RX[l])return RX[l];const r=revFor(l),ks=Object.keys(r).sort((a,b)=>b.length-a.length);
 RX[l]=new RegExp('(?<![A-Za-z0-9])(?:'+ks.map(esc).join('|')+')(?![A-Za-z0-9])','g');return RX[l]}
function tr(s,l){l=l||cur;if(!s)return s;let o=s;
 if(l!=='ar'&&D[l]&&AR.test(o))o=o.replace(rxFor(l),m=>D[l][m]!=null?D[l][m]:m);
 const r=revFor(l);if(/[A-Za-z]{2,}/.test(o)&&Object.keys(r).length)o=o.replace(rxRev(l),m=>r[m]!=null?r[m]:m);
 return o}
const TO=new WeakMap(),LAST=new WeakMap(),AO=new WeakMap();
const ATT=['placeholder','title','aria-label'];
function doText(n){
 if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('[data-no-tr]'))return;
 const p=n.parentNode;if(p&&(p.tagName==='SCRIPT'||p.tagName==='STYLE'))return;
 const d=n.data,known=LAST.get(n);
 if(p&&p.tagName==='OPTION'&&!p.hasAttribute('value')&&AR.test(d)&&known===undefined)p.setAttribute('value',d);
 if(known!==undefined&&d===known)return; // our own write
 if(!AR.test(d)){if(TO.has(n)&&d!==known){TO.delete(n);LAST.delete(n)}return}
 TO.set(n,d);const t=tr(d);LAST.set(n,t);if(t!==d)n.data=t}
function doEl(e){if(e.nodeType!==1)return;for(const a of ATT){const v=e.getAttribute(a);if(v==null)continue;let o=AO.get(e);if(!o){o={};AO.set(e,o)}
  if(o[a]&&o[a].t===v)continue;if(!AR.test(v))continue;const t=tr(v);o[a]={o:v,t};if(t!==v)e.setAttribute(a,t)}}
function walk(root){if(!root)return;if(root.nodeType===3){doText(root);return}if(root.nodeType!==1)return;doEl(root);
 const w=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doEl(n)}}
function revert(){ // re-apply for current language from originals
 const w=document.createTreeWalker(document.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;
 while((n=w.nextNode())){if(n.nodeType===3){if(TO.has(n)){const o=TO.get(n),t=tr(o);LAST.set(n,t);if(n.data!==t)n.data=t}}
  else{const o=AO.get(n);if(o)for(const a in o){const t=tr(o[a].o);o[a].t=t;n.setAttribute(a,t)}}}}
const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')doText(m.target);else if(m.type==='attributes'){const o=AO.get(m.target);const v=m.target.getAttribute(m.attributeName);if(!(o&&o[m.attributeName]&&o[m.attributeName].t===v))doEl(m.target)}else m.addedNodes.forEach(walk)}});
function apply(){const h=document.documentElement;h.lang=BCP[cur];h.dir=cur==='ar'?'rtl':'ltr';
 document.body.dataset.lang=cur;document.body.style.fontFamily=(cur==='zh'?'system-ui,"Noto Sans SC","PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Droid Sans Fallback",sans-serif':cur==='ja'?'system-ui,"Noto Sans JP","Hiragino Sans","Yu Gothic","Noto Sans CJK JP","Droid Sans Fallback",sans-serif':cur==='ko'?'system-ui,"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR","Droid Sans Fallback",sans-serif':'');
 revert();window.dispatchEvent(new Event('kk-lang'))}
function set(l){if(!CODES.includes(l))return;cur=l;chosen=true;try{localStorage.setItem(LS,l)}catch(e){}apply()}
['alert','confirm','prompt'].forEach(k=>{const o=window[k];window[k]=function(m,...r){return o.call(window,typeof m==='string'?tr(m):m,...r)}});
const t0=document.title;
window.kuT={LANGS,cur:()=>cur,set,tr,detect,chosen:()=>chosen,
 add(o){for(const l in o){if(!D[l])continue;for(const k in o[l])if(D[l][k]==null)D[l][k]=o[l][k];delete rx[l]}revert()},
 orig(el){let s='';const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))s+=TO.has(n)?TO.get(n):n.data;return s}};
function start(){document.documentElement.dir=cur==='ar'?'rtl':'ltr';mo.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATT});walk(document.body);apply();try{document.title=tr(t0)}catch(e){}}
if(document.body)start();else addEventListener('DOMContentLoaded',start);
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-wx.js";document.body.appendChild(s)})();
