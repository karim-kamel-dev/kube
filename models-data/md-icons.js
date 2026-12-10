// 🎛️ المرحلة 2ب: إيموجي → أيقونات خطية في كل القوايم والبانلات. النص الأصلي محفوظ مخفي عشان البحث القديم يفضل شغال. محلي
(function(){
if(window.kiApi)return;
const P={
 cube:'<path d="M12 2.6 3.6 7v10L12 21.4 20.4 17V7L12 2.6Z"/><path d="M3.6 7 12 11.4 20.4 7M12 11.4v10"/>',
 diamond:'<path d="m12 3.4 8.6 8.6L12 20.6 3.4 12 12 3.4Z"/>',
 car:'<path d="M4 16.6v-3.4l1.9-4.3A2 2 0 0 1 7.7 7.6h8.6a2 2 0 0 1 1.8 1.3L20 13.2v3.4"/><path d="M4 13.2h16"/><circle cx="7.6" cy="17.4" r="1.7"/><circle cx="16.4" cy="17.4" r="1.7"/>',
 user:'<circle cx="12" cy="8.2" r="3.4"/><path d="M5.2 20.4a6.8 6.8 0 0 1 13.6 0"/>',
 users:'<circle cx="9.2" cy="8.6" r="3"/><path d="M3.4 20a5.8 5.8 0 0 1 11.6 0"/><path d="M16.2 6.4a3 3 0 0 1 0 5.4M17.4 14.4a5.4 5.4 0 0 1 3.6 5"/>',
 plus:'<path d="M12 5.2v13.6M5.2 12h13.6"/>',
 minus:'<path d="M5.2 12h13.6"/>',
 down:'<path d="M12 4.5v15"/><path d="m7.4 15 4.6 4.5L16.6 15"/>',
 up:'<path d="M12 19.5v-15"/><path d="m7.4 9 4.6-4.5L16.6 9"/>',
 right:'<path d="M4.5 12h15"/><path d="m15 7.4 4.5 4.6L15 16.6"/>',
 left:'<path d="M19.5 12h-15"/><path d="m9 7.4-4.5 4.6L9 16.6"/>',
 moveh:'<path d="M3.5 12h17"/><path d="m7 8.4-3.5 3.6L7 15.6M17 8.4l3.5 3.6L17 15.6"/>',
 movev:'<path d="M12 3.5v17"/><path d="m8.4 7 3.6-3.5L15.6 7M8.4 17l3.6 3.5L15.6 17"/>',
 dl:'<path d="M12 3.6v10.2"/><path d="m8 10 4 4 4-4"/><path d="M4.5 19.4h15"/>',
 ul:'<path d="M12 14.4V4.2"/><path d="m8 8 4-4 4 4"/><path d="M4.5 19.4h15"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9.4h18M3 14.6h18M8 5v14M16 5v14"/>',
 clock:'<circle cx="12" cy="12" r="8.3"/><path d="M12 7.4V12l3.2 2"/>',
 cam:'<path d="M3 9.4h2.6L7.2 7h9.6l1.6 2.4H21v9.2H3V9.4Z"/><circle cx="12" cy="13.6" r="3.2"/>',
 video:'<rect x="2.6" y="6.4" width="12.8" height="11.2" rx="2"/><path d="m15.4 12 6-3.6v7.2l-6-3.6Z"/>',
 star:'<path d="m12 3.2 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.8 6.6 19.7l1.2-6-4.5-4.2 6.1-.7L12 3.2Z"/>',
 sun:'<circle cx="12" cy="12" r="4.1"/><path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>',
 cloud:'<path d="M7.4 18.4h9.4a4.1 4.1 0 0 0 .4-8.2 5.6 5.6 0 0 0-10.7-.7 3.6 3.6 0 0 0 .9 8.9Z"/>',
 cloudsun:'<path d="M7.4 18.4h9.4a4.1 4.1 0 0 0 .4-8.2 5.6 5.6 0 0 0-10.7-.7 3.6 3.6 0 0 0 .9 8.9Z"/><path d="M17 6.4V4.2M20.4 8l1.6-1.6M13.6 4.6V2.8"/>',
 moon:'<path d="M20.4 14.6A8.6 8.6 0 0 1 9.4 3.6a8.6 8.6 0 1 0 11 11Z"/>',
 image:'<rect x="3" y="4.6" width="18" height="14.8" rx="2"/><circle cx="8.4" cy="9.8" r="1.6"/><path d="m4.4 17 4.8-4.4 3.6 3.2 2.8-2.4 3.6 3.2"/>',
 save:'<path d="M5.2 3.6h11L20.4 8v12.4H5.2V3.6Z"/><path d="M8.6 3.6v5h7v-5M8.6 20.4v-6h7v6"/>',
 folder:'<path d="M3.2 7.4h6.2l2 2.4h9.4v9.8H3.2V7.4Z"/>',
 file:'<path d="M6 3.6h7.4L19 9.2v11.2H6V3.6Z"/><path d="M13.2 3.6v5.8H19"/>',
 trash:'<path d="M4.6 7h14.8M9.4 7V4.6h5.2V7M6.6 7l1 13h8.8l1-13"/>',
 rotl:'<path d="M4.4 10.6a8.2 8.2 0 1 1 1.6 8.4"/><path d="M3.8 4.6v6.2h6.2"/>',
 rotr:'<path d="M19.6 10.6a8.2 8.2 0 1 0-1.6 8.4"/><path d="M20.2 4.6v6.2h-6.2"/>',
 rot:'<path d="M20.4 12a8.4 8.4 0 1 1-2.6-6.1"/><path d="M20.4 4.2v5h-5"/>',
 scale:'<path d="M4 20.4v-8.6M4 20.4h8.6"/><path d="m4 20.4 5.8-5.8"/><rect x="12.6" y="3.4" width="8" height="8" rx="1.6"/>',
 snap:'<path d="M6.4 4.4v7.1a5.6 5.6 0 0 0 11.2 0V4.4"/><path d="M6.4 4.4h3.9v7.1a1.7 1.7 0 0 0 3.4 0V4.4h3.9"/>',
 grid:'<path d="M4 4h16v16H4z"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/>',
 eye:'<path d="M2.6 12S6.2 6.6 12 6.6 21.4 12 21.4 12 17.8 17.4 12 17.4 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.7"/>',
 eyeoff:'<path d="M2.6 12S6.2 6.6 12 6.6 21.4 12 21.4 12 17.8 17.4 12 17.4 2.6 12 2.6 12Z"/><circle cx="12" cy="12" r="2.7"/><path d="M4 4l16 16"/>',
 pencil:'<path d="M4 20h4L19.4 8.6a2.1 2.1 0 0 0-3-3L4.6 16.6 4 20Z"/><path d="m13.6 6.6 4 4"/>',
 search:'<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4.6 4.6"/>',
 check:'<path d="m5 12.6 4.4 4.4L19 7"/>',
 checksq:'<rect x="3.8" y="3.8" width="16.4" height="16.4" rx="3"/><path d="m7.6 12.2 3 3 5.8-6"/>',
 x:'<path d="M6.2 6.2 17.8 17.8M17.8 6.2 6.2 17.8"/>',
 bulb:'<path d="M9.2 17.4h5.6M10.2 20.4h3.6"/><path d="M12 3.6a5.6 5.6 0 0 0-3.1 10.2v3.6h6.2v-3.6A5.6 5.6 0 0 0 12 3.6Z"/>',
 target:'<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.4"/>',
 wind:'<path d="M3.4 8.2h10.8a2.8 2.8 0 1 0-2.8-2.8"/><path d="M3.4 13h13.2a2.8 2.8 0 1 1-2.8 2.8"/><path d="M3.4 17.8h6.4"/>',
 route:'<circle cx="6.2" cy="18" r="2.4"/><circle cx="17.8" cy="6" r="2.4"/><path d="M8.6 18h4.6a3 3 0 0 0 0-6h-2.4a3 3 0 0 1 0-6h4.6"/>',
 trend:'<path d="m3.4 17 5.4-5.4 4 4L20.6 8"/><path d="M15 8h5.6v5.6"/>',
 layers:'<path d="m12 3 8.4 4.4L12 11.8 3.6 7.4 12 3Z"/><path d="m3.6 12.4 8.4 4.4 8.4-4.4"/>',
 palette:'<path d="M12 3.4a8.6 8.6 0 0 0 0 17.2c1.4 0 2.2-.9 2.2-2s-.8-1.9-1.9-1.9h-.8a2.1 2.1 0 0 1 0-4.2h3.7a4.2 4.2 0 0 0 4.2-4.2c0-3.3-3.3-4.9-7.4-4.9Z"/><circle cx="8" cy="9.8" r="1.1" fill="currentColor" stroke="none"/><circle cx="11.2" cy="7.4" r="1.1" fill="currentColor" stroke="none"/>',
 tool:'<rect x="3" y="7.6" width="18" height="12.2" rx="2"/><path d="M9 7.6V5.2h6v2.4M3 12.6h18"/>',
 flag:'<path d="M6 3.4v17.2"/><path d="M6 4.6h11.2l-2.2 4 2.2 4H6V4.6Z"/>',
 home:'<path d="m4 10.4 8-6.6 8 6.6v10H4v-10Z"/><path d="M9.8 20.4v-5.2h4.4v5.2"/>',
 ruler:'<path d="M3.6 14.4 14.4 3.6l6 6L9.6 20.4l-6-6Z"/><path d="M7.2 10.8l1.8 1.8M10.2 7.8l1.8 1.8M13.2 4.8l1.8 1.8"/>',
 door:'<path d="M6.4 3.6h11.2v16.8H6.4z"/><circle cx="14.6" cy="12" r="1"/>',
 key:'<circle cx="8" cy="8" r="3.6"/><path d="m10.6 10.6 8 8M15.8 15.8l2-2M18.4 18.4l2-2"/>',
 drop:'<path d="M12 3.6s6 6.4 6 10.2A6 6 0 0 1 6 13.8C6 10 12 3.6 12 3.6Z"/>',
 bolt:'<path d="M13.4 2.6 5.6 13.6h4.8l-.8 7.8 8-11.2h-4.8l.6-7.6Z"/>',
 refresh:'<path d="M20.2 12a8.2 8.2 0 1 1-2.5-5.9"/><path d="M20.2 4v4.8h-4.8"/>',
 clip:'<path d="M5.6 4.6h12.8v16H5.6z"/><path d="M9 3.2h6v2.6H9zM9 10.6h6M9 14.6h6"/>',
 play:'<path d="m7.4 4.6 12 7.4-12 7.4V4.6Z"/>',
 pause:'<path d="M9 4.6v14.8M15 4.6v14.8"/>',
 stop:'<rect x="6.2" y="6.2" width="11.6" height="11.6" rx="1.8"/>',
 playpause:'<path d="m6 4.6 9 7.4-9 7.4V4.6Z"/><path d="M18 4.6v14.8"/>',
 back:'<path d="M18.4 5v14L8.6 12l9.8-7Z"/><path d="M5 5v14"/>',
 forward:'<path d="M5.6 5v14l9.8-7L5.6 5Z"/><path d="M19 5v14"/>',
 repeat:'<path d="M4 9.4V7.6a2 2 0 0 1 2-2h11.2l-2.8-2.8M20 14.6v1.8a2 2 0 0 1-2 2H6.8l2.8 2.8"/>',
 mute:'<path d="M4 9.4h3.2l4-3.6v12.4l-4-3.6H4V9.4Z"/><path d="m16 9.6 4 4.8M20 9.6l-4 4.8"/>',
 sound:'<path d="M4 9.4h3.2l4-3.6v12.4l-4-3.6H4V9.4Z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>',
 scissors:'<circle cx="6.2" cy="17.8" r="2.2"/><circle cx="6.2" cy="6.2" r="2.2"/><path d="M8.2 7.6 18.6 18M8.2 16.4 18.6 6"/>',
 rig:'<circle cx="12" cy="4.6" r="1.9"/><circle cx="12" cy="19.4" r="1.9"/><path d="M12 6.5v11"/>',
 cpu:'<rect x="6.2" y="6.2" width="11.6" height="11.6" rx="2"/><path d="M9.8 2.6v3.6M14.2 2.6v3.6M9.8 17.8v3.6M14.2 17.8v3.6M2.6 9.8h3.6M2.6 14.2h3.6M17.8 9.8h3.6M17.8 14.2h3.6"/>',
 chart:'<path d="M4 20V4M4 20h16"/><path d="M8.2 16.4v-5.2M12.4 16.4V7.6M16.6 16.4v-3"/>',
 circle:'<circle cx="12" cy="12" r="6.6"/>',
 dot:'<circle cx="12" cy="12" r="5" fill="currentColor" stroke="none"/>',
 square:'<rect x="5.2" y="5.2" width="13.6" height="13.6" rx="2"/>',
 squaref:'<rect x="5.2" y="5.2" width="13.6" height="13.6" rx="2" fill="currentColor" stroke="none"/>',
 dashed:'<rect x="3.6" y="6.4" width="16.8" height="11.2" rx="1.8" stroke-dasharray="3 2.6"/>',
 half:'<circle cx="12" cy="12" r="8.2"/><path d="M12 3.8a8.2 8.2 0 0 1 0 16.4V3.8Z" fill="currentColor" stroke="none"/>',
 ban:'<circle cx="12" cy="12" r="8.2"/><path d="m6.2 17.8 11.6-11.6"/>',
 lock:'<rect x="4.6" y="10.4" width="14.8" height="10" rx="2"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8"/>',
 unlock:'<rect x="4.6" y="10.4" width="14.8" height="10" rx="2"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.2-1.6"/>',
 cursor:'<path d="m6 3.4 12.6 8.6-5.8 1.4-2.4 5.8L6 3.4Z"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 panel:'<rect x="3" y="4.6" width="18" height="14.8" rx="2"/><path d="M3 9.2h18"/>',
 globe:'<circle cx="12" cy="12" r="8.3"/><path d="M3.7 12h16.6M12 3.7a13.6 13.6 0 0 1 0 16.6 13.6 13.6 0 0 1 0-16.6Z"/>',
 sunrise:'<path d="M12 3.4v4M8.6 7.4 12 11l3.4-3.6"/><path d="M4.6 16.4a7.4 7.4 0 0 1 14.8 0"/><path d="M3 19.8h18"/>',
 sunset:'<path d="M12 3.4v4M8.6 7.4 12 11l3.4-3.6"/><path d="M4.6 14.4a7.4 7.4 0 0 1 14.8 0"/><path d="M3 19.8h18"/>',
 fog:'<path d="M6.6 12.4h10.8a3.6 3.6 0 0 0 .2-7.2 5.2 5.2 0 0 0-9.8-.6 3.2 3.2 0 0 0-1.2 7.8Z"/><path d="M4.4 16h15.2M6.4 19.4h11.2"/>',
 rain:'<path d="M7.4 14.4h9.4a4 4 0 0 0 .3-8 5.6 5.6 0 0 0-10.6-.6 3.5 3.5 0 0 0 .9 8.6Z"/><path d="M8.6 17v3M12 17v3M15.4 17v3"/>',
 snow:'<path d="M12 3.6v16.8M4.7 7.8l14.6 8.4M19.3 7.8 4.7 16.2"/>',
 hourglass:'<path d="M7 3.6h10M7 20.4h10"/><path d="M8 3.6v3.8l4 4.6 4-4.6V3.6M8 20.4v-3.8l4-4.6 4 4.6v3.8"/>',
 mirror:'<rect x="5" y="3.6" width="14" height="16.8" rx="7"/><path d="M12 6.4v11.2"/>',
 type:'<path d="M5 6.6V4.4h14v2.2M12 4.4v15.2M9 19.6h6"/>',
 wave:'<path d="M2.6 12c2.2-3.6 4.4-3.6 6.6 0s4.4 3.6 6.6 0 4.4-3.6 6.6 0"/>',
 pin:'<path d="M12 21s6-6.2 6-10.4A6 6 0 0 0 6 10.6C6 14.8 12 21 12 21Z"/><circle cx="12" cy="10.4" r="2.2"/>',
 shirt:'<path d="M9 3.6 12 6l3-2.4 4.6 2.6-1.6 4-2-.8v7.8H8V9.4l-2 .8-1.6-4L9 3.6Z"/>',
 walk:'<circle cx="12" cy="5.4" r="2"/><path d="M12 8v5l-2.4 6M12 13l2.6 6M9.6 10h4.8"/>',
 run:'<circle cx="13" cy="5" r="2"/><path d="M13 7.6 9.4 12l3.4 2-2.6 6M9.4 12l-3.4 2M16 9.6l2.6 2.6"/>',
 hands:'<path d="M8 12.4V6.6a1.6 1.6 0 0 1 3.2 0v5.8M11.2 11.4V5.8a1.6 1.6 0 0 1 3.2 0v5.6"/><path d="M14.4 12V8.2a1.6 1.6 0 0 1 3.2 0v7.2A5.8 5.8 0 0 1 11.8 21a5.8 5.8 0 0 1-5-3.2L4.8 13"/>',
 vase:'<path d="M9 3.6h6M10.4 3.6v2.4c0 2-2.6 3-2.6 6.2a4.2 4.2 0 0 0 8.4 0c0-3.2-2.6-4.2-2.6-6.2V3.6"/>',
 sparkle:'<path d="m12 3.4 1.9 5.1 5.1 1.9-5.1 1.9L12 17.4l-1.9-5.1L5 10.4l5.1-1.9L12 3.4Z"/><path d="m18.4 16.6.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7.7-1.7Z"/>',
 leaf:'<path d="M12 3.6c-4 0-6.6 3-6.6 6.6 0 3.2 2.4 5.6 6.6 5.6s6.6-2.4 6.6-5.6c0-3.6-2.6-6.6-6.6-6.6Z"/><path d="M12 15.8v4.6"/>',
 chevD:'<path d="m6.4 9.6 5.6 5.6 5.6-5.6"/>',
 chevU:'<path d="m6.4 14.4 5.6-5.6 5.6 5.6"/>',
 chevL:'<path d="M15 6.4 9.4 12 15 17.6"/><path d="M4.6 4.6v14.8"/>',
 chevR:'<path d="M9 6.4 14.6 12 9 17.6"/><path d="M19.4 4.6v14.8"/>',
 plusSq:'<rect x="4.6" y="4.6" width="14.8" height="14.8" rx="2.4"/><path d="M12 8.4v7.2M8.4 12h7.2"/>',
 gauge:'<path d="M4.6 15.4a7.4 7.4 0 0 1 14.8 0"/><path d="M12 15.4 15.2 9.4"/><path d="M3.4 18.6h17.2"/>',
 phone:'<rect x="7" y="3.4" width="10" height="17.2" rx="2"/><path d="M10.4 6.6h3.2M9.6 17.4h4.8"/>',
 broom:'<path d="M8 3.6v7.2M12 3.6v7.2M16 3.6v7.2"/><path d="M6.4 10.8h11.2l-1.4 9.6H7.8L6.4 10.8Z"/>',
 arrowNE:'<path d="M7 17 17 7M9.6 7H17v7.4"/>',
 spiral:'<path d="M12 12c0-2.4 2-4 4.4-3.2 2.6.9 3 4.4 1 6.2-2.4 2.2-6.4 1.6-8.2-1-2-3-1-7 2-8.8"/>',
 shapes:'<path d="M7 3.6 10.4 10H3.6L7 3.6Z"/><rect x="13" y="13" width="7.4" height="7.4" rx="1.4"/><circle cx="7" cy="16.7" r="3.7"/>',
 box3:'<path d="M12 2.6 3.6 7v10L12 21.4 20.4 17V7L12 2.6Z"/><path d="M12 11.4v10M7.8 9.2l8.4-4.6"/>',
 bolt2:'<path d="M6 18 18 6M15.6 6H18v2.4"/><path d="M6 6h2.4M6 6v2.4"/>',
 grip:'<circle cx="9" cy="7" r="1.25" fill="currentColor" stroke="none"/><circle cx="15" cy="7" r="1.25" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="9" cy="17" r="1.25" fill="currentColor" stroke="none"/><circle cx="15" cy="17" r="1.25" fill="currentColor" stroke="none"/>'
};
const M={
 '🧱':'cube','📦':'cube','🔷':'cube','🧊':'cube','🚁':'cube','🏗':'tool','🧰':'tool','🛠':'tool','🔧':'tool','🔨':'tool','⚙':'cpu','🔩':'cpu','🤖':'cpu',
 '🏺':'vase','🚗':'car','🚘':'car','🚙':'car','🚕':'car','🚓':'car','🚚':'car','🚐':'car','🛞':'circle','🚪':'door',
 '🧍':'user','🧔':'user','👩':'user','🙂':'user','👥':'users','👆':'cursor','👊':'cursor','🤲':'hands','🚶':'walk','🏃':'run','👕':'shirt','💇':'scissors',
 '🎞':'film','🎬':'film','📼':'film','🎥':'video','📷':'cam','🎨':'palette','🎯':'target','🏠':'home','🏮':'bulb','🐢':'gauge','👀':'eye','👁':'eye','💡':'bulb','🔦':'bolt','🕯':'bulb',
 '💥':'bolt','💨':'wind','🧣':'wind','🌬':'wind','🌀':'spiral','💾':'save','📂':'folder','📄':'file','📈':'trend','📊':'chart','📋':'clip','📌':'pin','📍':'pin','📐':'ruler','📥':'dl','📳':'phone',
 '🔁':'repeat','🔄':'refresh','↻':'refresh','♻':'refresh','🔆':'sun','🔇':'mute','🔊':'sound','🔍':'search','🔑':'key','🔒':'lock','🔓':'unlock','🔤':'type','🔫':'target','🩸':'drop','🕳':'circle','🖼':'image','🗂':'layers','🗑':'trash','🚫':'ban','⛔':'ban','🛍':'tool','🛣':'route','🛤':'route','🦴':'rig','🧪':'drop','🧹':'broom','🪞':'mirror','🪧':'flag',
 '➕':'plus','➖':'minus','＋':'plus','－':'minus','✕':'x','❌':'x','×':'x','✓':'check','✔':'check','✅':'checksq','☑':'checksq','⭕':'circle','⚪':'circle','⚫':'dot','●':'dot','🟢':'dot','🔴':'dot','🟣':'dot','⬜':'square','■':'squaref','▭':'dashed','▦':'grid','◆':'diamond','◇':'diamond','🔶':'diamond','◐':'half','◠':'gauge',
 '☀':'sun','☁':'cloud','☔':'rain','❄':'snow','🌫':'fog','🌊':'wave','🌍':'globe','🌐':'globe','🌙':'moon','🌤':'cloudsun','🌦':'rain','🌅':'sunrise','🌇':'sunset','🍂':'leaf',
 '↔':'moveh','↕':'movev','⬅':'left','➡':'right','⬆':'up','⬇':'down','←':'left','→':'right','↑':'up','↓':'down','↗':'arrowNE','↩':'rotl','↶':'rotl','↷':'rotr','↺':'rotl','⟲':'rotl','⟳':'rotr','⇤':'chevL','⇥':'chevR','⏮':'back','⏭':'forward',
 '⏯':'playpause','⏸':'pause','⏹':'stop','⏺':'dot','▶':'play','⏱':'clock','⏳':'hourglass','☰':'menu','✂':'scissors','✏':'pencil','✨':'sparkle','⭐':'star','🅱':'type','⠿':'grip'
};
const EM='(?:[\\u2190-\\u21FF\\u2300-\\u23FF\\u25A0-\\u27FF\\u2B00-\\u2BFF\\u2600-\\u26FF\\u2800-\\u28FF\\uFE0F\\u200D]|[\\uD83C-\\uD83E][\\uDC00-\\uDFFF]|\\uD83D[\\uDC00-\\uDFFF]|[\\uFF0B\\uFF0D\\u00D7])';
const RE=new RegExp('^(\\s*)('+EM+'+)(\\s*)([\\s\\S]*)$');
const svg=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+(P[n]||P.dot)+'</svg>';
const CH=new Set(['BUTTON','LABEL','SPAN','DIV','B','I','A','TD','TH','P','LI','SMALL','STRONG','SUMMARY','H1','H2','H3','H4','H5','H6','DT','DD','OPTION','FIGCAPTION','INPUT']);
const cs=document.createElement('style');cs.id='kk-icons';
cs.textContent=`
.ki{display:inline-flex;align-items:center;justify-content:center;vertical-align:-.18em;margin-inline-end:5px;flex:none}
.ki svg{width:1.12em;height:1.12em;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.ki.kon{margin-inline-end:0}
.ke{display:none!important}
`;
document.head.appendChild(cs);
const SKIP='script,style,textarea,svg,select,option,#kk-noke,.ke';
function trans(tn){
 const p=tn.parentElement;if(!p||p.closest(SKIP))return false;
 const m=RE.exec(tn.data);if(!m)return false;
 const pre=m[1],em=m[2],post=m[3],rest=m[4];
 if(!CH.has(p.tagName))return false;
 const key=em.replace(/\uFE0F/g,'');
 let nm=M[key]||M[em]||null;
 if(!nm){const f=Array.from(em)[0]||'';const k2=f.replace(/\uFE0F/g,'');nm=M[k2]||null}
 if(!nm&&!rest.trim())return false;
 const f=document.createDocumentFragment();
 if(pre)f.appendChild(document.createTextNode(pre));
 const ke=document.createElement('span');ke.className='ke';ke.textContent=em+post;
 if(nm){const i=document.createElement('i');i.className='ki'+(rest.trim()?'':' kon');i.innerHTML=svg(nm);f.appendChild(i)}
 f.appendChild(ke);
 if(rest)f.appendChild(document.createTextNode(rest));
 p.replaceChild(f,tn);
 return true;
}
function scan(root){
 if(!root)return 0;
 let n=0;
 if(root.nodeType===3){return trans(root)?1:0}
 if(root.nodeType!==1)return 0;
 if(root.closest&&root.closest(SKIP))return 0;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);
 const list=[];let t;while((t=w.nextNode()))list.push(t);
 for(const x of list)if(trans(x))n++;
 // placeholder
 const ins=root.querySelectorAll?root.querySelectorAll('input[placeholder]'):[];
 for(const i of ins){const v=i.getAttribute('placeholder');if(v){const mm=RE.exec(v);if(mm&&mm[2])i.setAttribute('placeholder',(mm[1]+mm[3]+mm[4]).trim())}}
 if(root.tagName==='INPUT'&&root.getAttribute('placeholder')){const v=root.getAttribute('placeholder');const mm=RE.exec(v);if(mm&&mm[2])root.setAttribute('placeholder',(mm[1]+mm[3]+mm[4]).trim())}
 return n;
}
let q=new Set(),sched=false,busy=false;
function flush(){
 sched=false;
 if(busy)return;busy=true;
 mo.disconnect();
 const roots=[...q];q.clear();
 for(const r of roots){try{if(r&&r.isConnected)scan(r)}catch(e){}}
 attach();busy=false;
}
function queue(root){
 if(!root)return;q.add(root);
 if(!sched){sched=true;requestAnimationFrame(flush)}
}
const mo=new MutationObserver(ms=>{
 for(const m of ms){
  if(m.type==='characterData'){if(m.target.parentElement)queue(m.target.parentElement)}
  else for(const n of m.addedNodes){if(n.nodeType===1)queue(n);else if(n.nodeType===3&&n.parentElement)queue(n.parentElement)}
 }
});
function attach(){mo.observe(document.body,{childList:true,subtree:true,characterData:true})}
function boot(){
 scan(document.body);attach();
 [300,900,1800,3500,6000].forEach(d=>setTimeout(()=>{if(document.body)queue(document.body)},d));
}
if(document.body)boot();else addEventListener('DOMContentLoaded',boot);
window.kiApi={scan,queue,map:M,paths:P};
})();
;(function(){var s=document.createElement("script");s.src="models-data/md-side.js";document.body.appendChild(s)})();
