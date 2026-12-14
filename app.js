/* Habit Tracker V1.6 - bug-fix development build
   Local-first implementation. All behaviour is persisted in localStorage.
   The data model mirrors the planned API/database boundary for later cloud wiring.
*/
const STORE='habits-tracker-v16';
const VERSION=16;
const DAY_MS=86400000;
const $=id=>document.getElementById(id);
const uid=p=>`${p}_${crypto.randomUUID().replaceAll('-','').slice(0,12)}`;
const pad=n=>String(n).padStart(2,'0');
const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const todayKey=()=>dateKey(new Date());
const parseDate=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,m-1,d,12)};
const addDays=(k,n)=>{const d=parseDate(k);d.setDate(d.getDate()+n);return dateKey(d)};
const daysBetween=(a,b)=>Math.round((parseDate(b)-parseDate(a))/DAY_MS);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const esc=s=>String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const fmtM=n=>{n=Math.max(0,Math.round(Number(n)||0));return `${Math.floor(n/60)}h ${pad(n%60)}m`};
const fmtDate=k=>parseDate(k).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const monthName=k=>parseDate(k).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
const timeNow=()=>new Date().toISOString();

// ---- Icon system (replaces the old free-text 2/3-letter habit/task "icon" codes with a small,
// consistent set of inline SVG line icons). ICON_PATHS is the full sprite (nav chrome + pickable
// habit/task icons); ICONS is just the pickable subset shown in the Icon picker, with a display
// label. Any stored icon value that isn't a real id (an old free-text code, or an id from a future
// version this build doesn't know) resolves through LEGACY_ICON_MAP (covers the codes the seed data
// and earlier builds used) and finally falls back to DEFAULT_ICON - this is read-only at render/
// form time, so old data is never rewritten and nothing is lost if you ever roll back.
const ICON_PATHS={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 sun:'<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="7" y2="7"/><line x1="17" y1="17" x2="19.1" y2="19.1"/><line x1="4.9" y1="19.1" x2="7" y2="17"/><line x1="17" y1="7" x2="19.1" y2="4.9"/>',
 list:'<path d="M3 6l2 2 3-3"/><line x1="11" y1="6" x2="21" y2="6"/><path d="M3 12l2 2 3-3"/><line x1="11" y1="12" x2="21" y2="12"/><path d="M3 18l2 2 3-3"/><line x1="11" y1="18" x2="21" y2="18"/>',
 cloud:'<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 11.3 3.4 3.4 0 0 0 7 18z"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/>',
 flame:'<path d="M12 2c1 3-3 4-3 8a3 3 0 0 0 6 0c0-1.5-1-2-1-3.5 1.5 1 3 3 3 6a5 5 0 0 1-10 0c0-5 3-6 5-10.5z"/>',
 chart:'<line x1="4" y1="20" x2="4" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="20" y1="20" x2="20" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>',
 trophy:'<path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M7 5H4a3 3 0 0 0 3 4"/><path d="M17 5h3a3 3 0 0 1-3 4"/><line x1="12" y1="13" x2="12" y2="17"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="9" y1="17" x2="15" y2="17"/>',
 sliders:'<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="7" cy="18" r="2"/>',
 check:'<path d="M4 12l5 5L20 6"/>',
 dumbbell:'<rect x="2" y="9" width="3" height="6" rx="1"/><rect x="19" y="9" width="3" height="6" rx="1"/><line x1="7" y1="12" x2="17" y2="12"/><rect x="5" y="7" width="2" height="10" rx="1"/><rect x="17" y="7" width="2" height="10" rx="1"/>',
 book:'<path d="M3 5c3-1.5 6-1.5 9 0v14c-3-1.5-6-1.5-9 0V5z"/><path d="M21 5c-3-1.5-6-1.5-9 0v14c3-1.5 6-1.5 9 0V5z"/>',
 heart:'<path d="M12 20s-7-4.4-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 5c-2.5 4.6-9.5 9-9.5 9z"/>',
 edit:'<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><line x1="13.5" y1="6.5" x2="17.5" y2="10.5"/>',
 briefcase:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="3" y1="13" x2="21" y2="13"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-2 0-.7-.5-1.3-.5-2.1 0-1 .8-1.4 2-1.4h2.2A4.3 4.3 0 0 0 22 13c0-5.5-4.5-10-10-10z"/><circle cx="7.5" cy="10.5" r="1.3"/><circle cx="9.5" cy="7" r="1.3"/><circle cx="14" cy="7" r="1.3"/><circle cx="16" cy="10.5" r="1.3"/>',
 target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
 leaf:'<path d="M5 20c8 .8 15-5.8 16-16C11 5 4.5 10.5 5 20z"/><path d="M5 20c2.5-4 6-7.5 11-10"/>',
 coffee:'<path d="M4 9h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V9z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><line x1="7" y1="3" x2="7" y2="5.5"/><line x1="10.5" y1="3" x2="10.5" y2="5.5"/>',
 music:'<circle cx="6.5" cy="18" r="2.6"/><circle cx="17.5" cy="16" r="2.6"/><path d="M9 18V6.5L20 4v11.5"/>',
 users:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.8 2.7-6 6-6s6 2.2 6 6"/><circle cx="17.5" cy="9.5" r="2.4"/><path d="M15.8 20c.1-3 1.6-4.7 3.9-5.5"/>',
 home:'<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9.5"/>',
 droplet:'<path d="M12 3s6.2 7.2 6.2 11.4A6.2 6.2 0 0 1 5.8 14.4C5.8 10.2 12 3 12 3z"/>',
 phone:'<path d="M6.5 3h3L11 7l-2.2 1.6a12.5 12.5 0 0 0 6.6 6.6L17 13l4 1.5v3a2 2 0 0 1-2.2 2C11.4 19 5 12.6 4.5 5.2A2 2 0 0 1 6.5 3z"/>',
 moon:'<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
 flag:'<line x1="5" y1="3" x2="5" y2="21"/><path d="M5 4h12l-3 4 3 4H5"/>',
 star:'<path d="M12 2.5l2.8 6.4 6.9.6-5.2 4.6 1.6 6.8L12 17.3l-6.1 3.6 1.6-6.8-5.2-4.6 6.9-.6L12 2.5z"/>',
 auto:'<path d="M20 11A8 8 0 1 0 19 15"/><path d="M20 5v6h-6"/>',
 todo:'<rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M9 13l2 2 4-4.5"/>',
 more:'<circle cx="5.5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor"/>',
 trash:'<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/>',
 cog:'<path d="M19.68 10.16 L22.10 10.56 L22.10 13.44 L19.68 13.84 L18.74 16.13 L20.16 18.12 L18.12 20.16 L16.13 18.74 L13.84 19.68 L13.44 22.10 L10.56 22.10 L10.16 19.68 L7.87 18.74 L5.88 20.16 L3.84 18.12 L5.26 16.13 L4.32 13.84 L1.90 13.44 L1.90 10.56 L4.32 10.16 L5.26 7.87 L3.84 5.88 L5.88 3.84 L7.87 5.26 L10.16 4.32 L10.56 1.90 L13.44 1.90 L13.84 4.32 L16.13 5.26 L18.12 3.84 L20.16 5.88 L18.74 7.87 Z"/><circle cx="12" cy="12" r="3.2"/>',
 info:'<circle cx="12" cy="12" r="9.5"/><line x1="12" y1="11" x2="12" y2="16.5"/><circle cx="12" cy="7.6" r="0.6" fill="currentColor"/>',
 open:'<path d="M7 17L17 7"/><path d="M9 7h8v8"/>',
 chev:'<path d="M7 10l5 5 5-5"/>',
 chevup:'<path d="M7 14l5-5 5 5"/>',
 up:'<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>',
 down:'<path d="M12 5v14"/><path d="M6 13l6 6 6-6"/>',
 tick:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 bolt:'<path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 left:'<path d="M15 6l-6 6 6 6"/>',
 right:'<path d="M9 6l6 6-6 6"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 minus:'<path d="M5 12h14"/>',
 pause:'<path d="M9 5v14M15 5v14"/>',
 award:'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-3 5 3-1.5-7"/>',
 note:'<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 repeat:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 014-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 01-4 4H4"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
 calplus:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M12 13v4M10 15h4"/>'
};
const ICONS={dumbbell:'Exercise',heart:'Social',book:'Reading',edit:'Writing',briefcase:'Work',flame:'Energy',sun:'Morning',moon:'Evening',star:'Favourite',target:'Goal',leaf:'Nature',coffee:'Coffee',music:'Music',palette:'Creativity',users:'People',home:'Home',droplet:'Health',phone:'Calls',trophy:'Achievement',flag:'General'};
const DEFAULT_ICON='flag';
const INHERIT_ICON='inherit';
const LEGACY_ICON_MAP={MW:'sun',RD:'book',GY:'dumbbell',CM:'phone',JR:'edit',EX:'dumbbell',WO:'briefcase',LE:'book',SO:'users',CR:'palette',PE:'home'};
function resolveIconId(id){if(id&&ICON_PATHS[id])return id;if(id&&LEGACY_ICON_MAP[id])return LEGACY_ICON_MAP[id];return DEFAULT_ICON}
// Categories are the root of the icon-inheritance chain, so a category's own icon always resolves to
// a concrete choice (never "inherit") - same fallback (legacy code, then the neutral default) as
// resolveIconId above, kept as a separate named function for readability at call sites.
function resolveCategoryIconId(c){return resolveIconId(c&&c.icon)}
// A habit/task only uses its own icon field when it's a real, explicitly-picked icon id. Anything
// else - unset, the INHERIT_ICON sentinel, or an old free-text code from before the icon picker
// existed - means "no specific icon chosen for this one", so it falls through to its category's
// icon instead. This is read-only at render/form time: nothing is rewritten in storage, so a habit
// that's inheriting today keeps inheriting (and picks up any later change to its category's icon)
// until someone explicitly picks an icon for it.
function resolveHabitIconId(h){
 if(h&&h.icon&&ICON_PATHS[h.icon]&&h.icon!==INHERIT_ICON)return h.icon;
 return resolveCategoryIconId(h?cat(h.categoryId):null);
}
function iconSvg(id,cls=''){return `<svg class="hi${cls?' '+cls:''}"><use href="#hi-${resolveIconId(id)}"></use></svg>`}
function habitIconSvg(h,cls=''){return `<svg class="hi${cls?' '+cls:''}"><use href="#hi-${resolveHabitIconId(h)}"></use></svg>`}
function iconSprite(){return `<svg style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${Object.entries(ICON_PATHS).map(([id,path])=>`<symbol id="hi-${id}" viewBox="0 0 24 24">${path}</symbol>`).join('')}</defs></svg>`}
function iconPickerField(selected,opts={}){
 const allowInherit=!!opts.allowInherit;
 const sel=allowInherit?((selected&&ICON_PATHS[selected]&&selected!==INHERIT_ICON)?selected:INHERIT_ICON):resolveIconId(selected);
 const inheritBtn=allowInherit?`<button type="button" class="icon-opt icon-opt-inherit ${sel===INHERIT_ICON?'selected':''}" data-pick-icon="${INHERIT_ICON}" title="Use the category's icon">${iconSvg('auto')}</button>`:'';
 return `<div class="full icon-picker-field"><label class="icon-picker-label">Icon</label>${allowInherit?`<small>Leave on "Use category's icon" to always match its category, or pick one to override it just for this.</small>`:''}<input type="hidden" name="icon" value="${esc(sel)}"><div class="icon-picker" data-icon-picker>${inheritBtn}${Object.entries(ICONS).map(([id,label])=>`<button type="button" class="icon-opt ${id===sel?'selected':''}" data-pick-icon="${id}" title="${esc(label)}">${iconSvg(id)}</button>`).join('')}</div></div>`;
}
if(document.body)document.body.insertAdjacentHTML('afterbegin',iconSprite());

function seed(withExamples=true){
 const cats=[
  {id:'exercise',name:'Exercise',target:20,colour:'#2563eb',icon:'dumbbell',description:'Physical activity',active:true,dynamic:true},
  {id:'work',name:'Work',target:25,colour:'#64748b',icon:'briefcase',description:'Professional work',active:true,dynamic:true},
  {id:'learning',name:'Learning',target:15,colour:'#7c3aed',icon:'book',description:'Learning and study',active:true,dynamic:true},
  {id:'social',name:'Social',target:15,colour:'#db2777',icon:'users',description:'Relationships and social time',active:true,dynamic:true},
  {id:'creativity',name:'Creativity',target:10,colour:'#ea580c',icon:'palette',description:'Creative activity',active:true,dynamic:true},
  {id:'personal',name:'Personal',target:15,colour:'#059669',icon:'home',description:'Personal and household',active:true,dynamic:true}
 ];
 const habits=[
  {id:'h1',name:'Morning walk',description:'',categoryId:'exercise',baseXp:15,duration:30,icon:'sun',active:true,over:true,maxCompletion:2,penaltyEnabled:false,penaltyMultiplier:1,streakEnabled:true,dynamic:true,created:todayKey(),updated:todayKey()},
  {id:'h2',name:'Read',description:'',categoryId:'learning',baseXp:20,duration:60,icon:'book',active:true,over:true,maxCompletion:2,penaltyEnabled:false,penaltyMultiplier:1,streakEnabled:true,dynamic:true,created:todayKey(),updated:todayKey()},
  {id:'h3',name:'Gym',description:'',categoryId:'exercise',baseXp:20,duration:60,icon:'dumbbell',active:true,over:true,maxCompletion:2,penaltyEnabled:false,penaltyMultiplier:1,streakEnabled:true,dynamic:true,created:todayKey(),updated:todayKey()},
  {id:'h4',name:'Call Mum',description:'',categoryId:'social',baseXp:20,duration:null,icon:'phone',active:true,over:true,maxCompletion:2,penaltyEnabled:false,penaltyMultiplier:1,streakEnabled:true,dynamic:true,created:todayKey(),updated:todayKey()},
  {id:'h5',name:'Journal',description:'',categoryId:'personal',baseXp:10,duration:null,icon:'edit',active:true,over:true,maxCompletion:2,penaltyEnabled:false,penaltyMultiplier:1,streakEnabled:true,dynamic:true,created:todayKey(),updated:todayKey()}
 ];
 const schedules=[
  {id:'s1',habitId:'h1',type:'DAILY',interval:1,days:[],dayOfMonth:1,time:'07:30',start:todayKey(),end:'',active:true},
  {id:'s2',habitId:'h2',type:'DAILY',interval:1,days:[],dayOfMonth:1,time:'21:00',start:todayKey(),end:'',active:true},
  {id:'s3',habitId:'h3',type:'WEEKLY',interval:1,days:[1,3,5],dayOfMonth:1,time:'18:00',start:todayKey(),end:'',active:true},
  {id:'s4',habitId:'h4',type:'WEEKLY',interval:1,days:[2],dayOfMonth:1,time:'20:00',start:todayKey(),end:'',active:true},
  {id:'s5',habitId:'h5',type:'DAILY',interval:1,days:[],dayOfMonth:1,time:'22:00',start:todayKey(),end:'',active:true}
 ];
 const streaks=[defaultOverallStreakDef()];
 return {version:VERSION,route:'dashboard',todo:defaultTodo(),todoView:{tab:'active',cat:'all'},categories:cats,habits:withExamples?habits:[],schedules:withExamples?schedules:[],completions:[],overrides:[],achievements:defaultAchievements(),userAchievements:[],streaks,holidays:[],dismissedCatchups:[],settings:{userName:'',strength:'Moderate',maxMultiplier:2,weightWindow:7,minEvidence:5,neglectThreshold:5,neglectThresholdLinked:true,dynamicWeightingEnabled:true,weightingModel:'ratio',linearSensitivity:2,autoEqual:false,overallRule:'ANY_COMPLETION',overallIncludedHabits:[],overallExcludedHabits:[],overallIncludedDays:[0,1,2,3,4,5,6],overallExcludedDates:[],weekStartsMonday:true,defaultAnalytics:'week',theme:'light',timeFormat:'24h',catchupWindowDays:7,catchupMaxPerHabit:2,yearMode:'calendar',dashboardMetrics:defaultDashboardMetrics(),penaltyFloorMode:'cumulative',categoryBalancePeriod:'day'},selectedDate:todayKey(),analytics:{range:'week',category:'all',habit:'all',metric:'xp',units:'percent'},penaltiesInitialised:false};
}
// Streaks are now user-defined (see state.streaks), so the app always has at least one "Overall
// streak" entry to show on the Dashboard and to back the OVERALL_STREAK achievement type. This
// builds that default entry, either from scratch (seed) or from an existing settings object being
// migrated from a build that only had the single hardcoded overall streak (see load()).
function defaultOverallStreakDef(fromSettings){
 const s=fromSettings||{};
 return {id:'overall-default',name:'Main Streak',scope:'OVERALL',categoryId:'',rule:s.overallRule||'ANY_COMPLETION',includedDays:s.overallIncludedDays||[0,1,2,3,4,5,6],includedHabits:s.overallIncludedHabits||[],excludedHabits:s.overallExcludedHabits||[],excludedDates:s.overallExcludedDates||[],active:true};
}
const RULE_LABELS={ANY_COMPLETION:'Any completion',ALL_COMPLETION:'All included habits complete',STRICT_FULL_DAY:'Strict: every scheduled habit complete'};
// Dashboard per-metric customisation (V2.10+). Each of XP/Balance/Progress can independently show
// any subset of Today/This week/This month/This year/Overall, instead of one all-or-nothing block
// toggle. Defaults to every period shown, so an unmigrated/fresh install looks exactly like the
// previous fixed 5-card rows.
function defaultDashboardMetrics(){return {xp:['today','week','last7','month','last28','year','last365','overall'],balance:['today','week','last7','month','last28','year','last365','overall'],progress:['today','week','last7','month','last28','year','last365','overall'],streak:true}}
// One-time, additive migration from the old block-level dashboardSections flags (xpTotals/
// balanceScores/progress) into the new per-metric structure, preserving "was this whole block
// hidden?" as "hide every period for that family" so nobody's existing choice silently reappears.
// Safe to call repeatedly - once x.settings.dashboardMetrics exists this is a no-op.
function migrateDashboardSettings(x){
 if(!x||!x.settings)return;
 if(!x.settings.yearMode)x.settings.yearMode='calendar';
 if(!x.settings.penaltyFloorMode)x.settings.penaltyFloorMode='cumulative';
 // Neglect threshold is a separate knob from minEvidence (see weightingFor): how many of a
 // category's own missed/uncompleted occurrences it takes to earn the FULL dynamic bonus when it
 // has little or no completion evidence of its own yet. Defaults to "linked" (mirrors minEvidence
 // live) so existing users see one number to think about unless they choose to split them.
 if(x.settings.neglectThreshold===undefined)x.settings.neglectThreshold=x.settings.minEvidence||5;
 if(x.settings.neglectThresholdLinked===undefined)x.settings.neglectThresholdLinked=true;
 // Global master switch for dynamic weighting, and the choice of which formula computes its
 // magnitude once it's active (see weightingFor). Both default to preserve exactly the existing
 // behaviour for anyone upgrading - weighting stays on, using the original ratio-based model - so
 // nothing changes until you explicitly opt into trying the linear one.
 if(x.settings.dynamicWeightingEnabled===undefined)x.settings.dynamicWeightingEnabled=true;
 if(x.settings.weightingModel===undefined)x.settings.weightingModel='ratio';
 if(x.settings.linearSensitivity===undefined)x.settings.linearSensitivity=2;
 // The Dashboard's "Category Balance" card used to always show today's activity distribution;
 // it's now a user-selectable period (day/week/month/year/overall) that's remembered like any
 // other setting. Defaults to 'day' so an unmigrated/fresh install looks exactly the same.
 if(x.settings.categoryBalancePeriod===undefined)x.settings.categoryBalancePeriod='day';
 // The default overall streak used to be named "Overall streak"; the Dashboard card for it is now
 // "Main Streak" (see the V2.10 rename), so bring the underlying definition's name in line too -
 // but only if it's still exactly the untouched default, so a user who has since renamed it
 // themselves keeps their own name.
 if(Array.isArray(x.streaks)){
  const def=x.streaks.find(s=>s.id==='overall-default');
  if(def&&def.name==='Overall streak')def.name='Main Streak';
 }
 if(!x.settings.dashboardMetrics){
  const ds=x.settings.dashboardSections||{};
  const allPeriods=['today','week','last7','month','last28','year','last365','overall'];
  x.settings.dashboardMetrics={
   xp:ds.xpTotals===false?[]:allPeriods,
   balance:ds.balanceScores===false?[]:allPeriods,
   progress:ds.progress===false?[]:allPeriods,
   streak:true
  };
 }
 // The 3 rolling-window periods (last7/last28/last365) are new; merge them into whatever
 // per-metric period picks already exist (from either branch above) so they show up automatically
 // on every dashboard, the same way a newly-added achievement appears for existing installs
 // without a trip to Settings first. Additive and idempotent - never touches a family that was
 // deliberately emptied out (e.g. xp:[] above), and never duplicates an entry on repeat runs.
 ['xp','balance','progress'].forEach(fam=>{
  const arr=x.settings.dashboardMetrics[fam];
  if(Array.isArray(arr)&&arr.length){
   ['last7','last28','last365'].forEach(p=>{if(!arr.includes(p))arr.push(p)});
  }
 });
}
// 65 default achievements across 14 rule types (8 original + 6 new, added in the Phase 3 feature
// batch - "add more achievements, at least 50 unique" with both more tiers of the existing types
// and brand-new types that need their own tracking logic, per explicit user confirmation). Every
// entry here is additive and evaluated by ensureAchievementProgress() below; new types are
// documented there, next to the tier they check.
function defaultAchievements(){return [
 // --- XP (lifetime XP earned) - 10 tiers ---
 {id:'100-xp',name:'100 XP',description:'Earn 100 lifetime XP',type:'XP',target:100,active:true},
 {id:'250-xp',name:'250 XP',description:'Earn 250 lifetime XP',type:'XP',target:250,active:true},
 {id:'500-xp',name:'500 XP',description:'Earn 500 lifetime XP',type:'XP',target:500,active:true},
 {id:'1000-xp',name:'1,000 XP',description:'Earn 1,000 lifetime XP',type:'XP',target:1000,active:true},
 {id:'2500-xp',name:'2,500 XP',description:'Earn 2,500 lifetime XP',type:'XP',target:2500,active:true},
 {id:'5000-xp',name:'5,000 XP',description:'Earn 5,000 lifetime XP',type:'XP',target:5000,active:true},
 {id:'10000-xp',name:'10,000 XP',description:'Earn 10,000 lifetime XP',type:'XP',target:10000,active:true},
 {id:'25000-xp',name:'25,000 XP',description:'Earn 25,000 lifetime XP',type:'XP',target:25000,active:true},
 {id:'50000-xp',name:'50,000 XP',description:'Earn 50,000 lifetime XP',type:'XP',target:50000,active:true},
 {id:'100000-xp',name:'100,000 XP',description:'Earn 100,000 lifetime XP',type:'XP',target:100000,active:true},
 // --- COUNT_COMPLETIONS (total scheduled occurrences completed) - 8 tiers ---
 {id:'first-habit',name:'First Habit',description:'Complete your first habit',type:'COUNT_COMPLETIONS',target:1,active:true},
 {id:'10-completions',name:'10 Completions',description:'Complete 10 scheduled occurrences',type:'COUNT_COMPLETIONS',target:10,active:true},
 {id:'25-completions',name:'25 Completions',description:'Complete 25 scheduled occurrences',type:'COUNT_COMPLETIONS',target:25,active:true},
 {id:'100-completions',name:'100 Completions',description:'Complete 100 scheduled occurrences',type:'COUNT_COMPLETIONS',target:100,active:true},
 {id:'250-completions',name:'250 Completions',description:'Complete 250 scheduled occurrences',type:'COUNT_COMPLETIONS',target:250,active:true},
 {id:'365-completions',name:'365 Completions',description:'Complete 365 scheduled occurrences',type:'COUNT_COMPLETIONS',target:365,active:true},
 {id:'500-completions',name:'500 Completions',description:'Complete 500 scheduled occurrences',type:'COUNT_COMPLETIONS',target:500,active:true},
 {id:'1000-completions',name:'1,000 Completions',description:'Complete 1,000 scheduled occurrences',type:'COUNT_COMPLETIONS',target:1000,active:true},
 // --- OVERALL_STREAK (Main Streak length) - 8 tiers ---
 {id:'3-streak',name:'3-Day Streak',description:'Reach a 3-day overall streak',type:'OVERALL_STREAK',target:3,active:true},
 {id:'7-streak',name:'7-Day Streak',description:'Reach a 7-day overall streak',type:'OVERALL_STREAK',target:7,active:true},
 {id:'14-streak',name:'14-Day Streak',description:'Reach a 14-day overall streak',type:'OVERALL_STREAK',target:14,active:true},
 {id:'30-streak',name:'30-Day Streak',description:'Reach a 30-day overall streak',type:'OVERALL_STREAK',target:30,active:true},
 {id:'60-streak',name:'60-Day Streak',description:'Reach a 60-day overall streak',type:'OVERALL_STREAK',target:60,active:true},
 {id:'100-streak',name:'100-Day Streak',description:'Reach a 100-day overall streak',type:'OVERALL_STREAK',target:100,active:true},
 {id:'180-streak',name:'180-Day Streak',description:'Reach a 180-day overall streak',type:'OVERALL_STREAK',target:180,active:true},
 {id:'365-streak',name:'365-Day Streak',description:'Reach a 365-day overall streak',type:'OVERALL_STREAK',target:365,active:true},
 // --- CATEGORY_TIME (actual minutes logged in one category) - 7 tiers ---
 {id:'10-hours-exercise',name:'10 Hours Exercise',description:'Spend 10 hours on Exercise',type:'CATEGORY_TIME',target:600,categoryId:'exercise',active:true},
 {id:'25-hours-exercise',name:'25 Hours Exercise',description:'Spend 25 hours on Exercise',type:'CATEGORY_TIME',target:1500,categoryId:'exercise',active:true},
 {id:'10-hours-work',name:'10 Hours Work',description:'Spend 10 hours on Work',type:'CATEGORY_TIME',target:600,categoryId:'work',active:true},
 {id:'10-hours-learning',name:'10 Hours Learning',description:'Spend 10 hours on Learning',type:'CATEGORY_TIME',target:600,categoryId:'learning',active:true},
 {id:'10-hours-social',name:'10 Hours Social',description:'Spend 10 hours on Social',type:'CATEGORY_TIME',target:600,categoryId:'social',active:true},
 {id:'10-hours-creativity',name:'10 Hours Creativity',description:'Spend 10 hours on Creativity',type:'CATEGORY_TIME',target:600,categoryId:'creativity',active:true},
 {id:'10-hours-personal',name:'10 Hours Personal',description:'Spend 10 hours on Personal',type:'CATEGORY_TIME',target:600,categoryId:'personal',active:true},
 // --- BALANCE_PERIOD (current week's Balance Score) - 5 tiers ---
 {id:'balance-60',name:'Getting Balanced',description:'Finish a week with a Balance Score of 60+',type:'BALANCE_PERIOD',target:60,active:true},
 {id:'balance-70',name:'Well Balanced',description:'Finish a week with a Balance Score of 70+',type:'BALANCE_PERIOD',target:70,active:true},
 {id:'balanced-week',name:'Balanced Week',description:'Finish a week with a Balance Score of 80+',type:'BALANCE_PERIOD',target:80,active:true},
 {id:'balance-90',name:'Highly Balanced',description:'Finish a week with a Balance Score of 90+',type:'BALANCE_PERIOD',target:90,active:true},
 {id:'balance-95',name:'Near-Perfect Balance',description:'Finish a week with a Balance Score of 95+',type:'BALANCE_PERIOD',target:95,active:true},
 // --- EVERY_CATEGORY (at least one completion ever in every active category) - 1 ---
 {id:'every-category',name:'Every Category',description:'Complete at least one habit in every active category',type:'EVERY_CATEGORY',target:1,active:true},
 // --- FULL_DAY (days with every scheduled habit fully complete) - 6 tiers ---
 {id:'first-full-day',name:'First Full Day',description:'Complete every scheduled habit on a day',type:'FULL_DAY',target:1,active:true},
 {id:'5-full-days',name:'5 Full Days',description:'Complete every scheduled habit on 5 different days',type:'FULL_DAY',target:5,active:true},
 {id:'10-full-days',name:'10 Full Days',description:'Complete every scheduled habit on 10 different days',type:'FULL_DAY',target:10,active:true},
 {id:'25-full-days',name:'25 Full Days',description:'Complete every scheduled habit on 25 different days',type:'FULL_DAY',target:25,active:true},
 {id:'50-full-days',name:'50 Full Days',description:'Complete every scheduled habit on 50 different days',type:'FULL_DAY',target:50,active:true},
 {id:'100-full-days',name:'100 Full Days',description:'Complete every scheduled habit on 100 different days',type:'FULL_DAY',target:100,active:true},
 // --- PERSONAL_BEST_XP (new single-day XP record) - 1 ---
 {id:'highest-daily-xp',name:'Personal Best',description:'Set a new highest daily XP total',type:'PERSONAL_BEST_XP',target:0,active:true},
 // --- LEVEL (character level reached) - new type - 4 tiers ---
 {id:'level-5',name:'Level 5',description:'Reach Level 5',type:'LEVEL',target:5,active:true},
 {id:'level-10',name:'Level 10',description:'Reach Level 10',type:'LEVEL',target:10,active:true},
 {id:'level-20',name:'Level 20',description:'Reach Level 20',type:'LEVEL',target:20,active:true},
 {id:'level-30',name:'Level 30',description:'Reach Level 30',type:'LEVEL',target:30,active:true},
 // --- CATEGORY_XP (lifetime XP earned within one category) - new type - 6 tiers, one per category ---
 {id:'250-xp-exercise',name:'Exercise Enthusiast',description:'Earn 250 XP from Exercise',type:'CATEGORY_XP',target:250,categoryId:'exercise',active:true},
 {id:'250-xp-work',name:'Deep Work',description:'Earn 250 XP from Work',type:'CATEGORY_XP',target:250,categoryId:'work',active:true},
 {id:'250-xp-learning',name:'Lifelong Learner',description:'Earn 250 XP from Learning',type:'CATEGORY_XP',target:250,categoryId:'learning',active:true},
 {id:'250-xp-social',name:'Social Butterfly',description:'Earn 250 XP from Social',type:'CATEGORY_XP',target:250,categoryId:'social',active:true},
 {id:'250-xp-creativity',name:'Creative Spark',description:'Earn 250 XP from Creativity',type:'CATEGORY_XP',target:250,categoryId:'creativity',active:true},
 {id:'250-xp-personal',name:'Home Front',description:'Earn 250 XP from Personal',type:'CATEGORY_XP',target:250,categoryId:'personal',active:true},
 // --- BEST_HABIT_STREAK (longest streak ever reached by any single habit) - new type - 3 tiers ---
 {id:'best-habit-streak-14',name:'Dedicated',description:'Reach a 14-day streak on any single habit',type:'BEST_HABIT_STREAK',target:14,active:true},
 {id:'best-habit-streak-30',name:'Committed',description:'Reach a 30-day streak on any single habit',type:'BEST_HABIT_STREAK',target:30,active:true},
 {id:'best-habit-streak-60',name:'Unstoppable',description:'Reach a 60-day streak on any single habit',type:'BEST_HABIT_STREAK',target:60,active:true},
 // --- COUNT_TASK_COMPLETIONS (completed one-off tasks, not recurring habits) - new type - 2 tiers ---
 {id:'10-tasks',name:'Task Starter',description:'Complete 10 tasks',type:'COUNT_TASK_COMPLETIONS',target:10,active:true},
 {id:'50-tasks',name:'Task Master',description:'Complete 50 tasks',type:'COUNT_TASK_COMPLETIONS',target:50,active:true},
 // --- WEEKEND_COMPLETIONS (completions dated on a Saturday or Sunday) - new type - 2 tiers ---
 {id:'weekend-10',name:'Weekend Warrior',description:'Complete 10 habits or tasks on a weekend',type:'WEEKEND_COMPLETIONS',target:10,active:true},
 {id:'weekend-50',name:'Weekend Champion',description:'Complete 50 habits or tasks on a weekend',type:'WEEKEND_COMPLETIONS',target:50,active:true},
 // --- DISTINCT_HABITS_COMPLETED (breadth - different habits/tasks completed at least once) - new type - 2 tiers ---
 {id:'distinct-5',name:'Well-Rounded',description:'Complete at least 5 different habits or tasks',type:'DISTINCT_HABITS_COMPLETED',target:5,active:true},
 {id:'distinct-10',name:'Habit Collector',description:'Complete at least 10 different habits or tasks',type:'DISTINCT_HABITS_COMPLETED',target:10,active:true}
]}
// One-time, additive migration for an existing saved state that predates the Phase 3 achievements
// expansion (or any future one that adds more defaults later): adds any default achievement that
// isn't already present by id, without touching achievements the user has created themselves or
// already-earned records. Default achievements were never deletable through the UI (see the
// achievements() view below), so there's no "the user deleted this default on purpose" case to
// worry about here - every default id missing from a saved state simply means it's new. Safe to
// call repeatedly; once every current default id is present it's a no-op.
function migrateAchievements(x){
 if(!x||!Array.isArray(x.achievements))return;
 const existingIds=new Set(x.achievements.map(a=>a.id));
 for(const a of defaultAchievements()){
  if(!existingIds.has(a.id))x.achievements.push(a);
 }
}
let state=load();
// A device that has never been set up shows the welcome screen first (see onboardingScreen). Until
// a choice is made, an in-memory example state stands in so nothing else needs to special-case it,
// and save() writes nothing.
let onboarding=state===null;
if(onboarding)state=seed(true);
function load(){
 try{
  const raw=localStorage.getItem(STORE);
  if(raw===null)return null; // nothing saved on this device yet: first run
  const x=JSON.parse(raw);
  if(!x||x.version!==VERSION)return seed();
  // Migrate saved data from a build that only had the single hardcoded overall streak
  // (state.settings.overallRule etc, no state.streaks) into the new multi-streak model.
  if(!Array.isArray(x.streaks))x.streaks=[defaultOverallStreakDef(x.settings)];
  if(!Array.isArray(x.holidays))x.holidays=[];
  if(!Array.isArray(x.dismissedCatchups))x.dismissedCatchups=[];
  migrateDashboardSettings(x);
  migrateAchievements(x);migrateTodo(x);
  // The Day/Calendar tabs' "currently viewed date" is meant to always open on today, not wherever
  // it was last left (e.g. a past day you were reviewing before closing the app) - only in-app
  // navigation (Previous/Next/picking a calendar day) should ever move it away from today.
  x.selectedDate=todayKey();
  return x;
 }catch{return seed()}
}
// Writes the full state to local storage, skipping the write when it's byte-for-byte what was last
// written - e.g. render() saving straight after a handler already saved the same change. Every local
// write goes through writeLocal() so that marker always reflects what's actually stored.
let lastSavedJson=null;
function writeLocal(json){if(json===lastSavedJson)return;localStorage.setItem(STORE,json);lastSavedJson=json;}
function save(){if(onboarding)return;writeLocal(JSON.stringify(state));queueSync();}

/* ---------------- Cloud sync ----------------
   Every device keeps its own full copy of your data (localStorage), so the app opens instantly and
   works offline. Sync keeps those copies converging on one whole-state JSON snapshot stored in your
   own Google Drive by the Apps Script backend (backend/Code.gs):
    - after each real data change, the new state is pushed up (debounced ~1.5s so rapid edits
      collapse into one round trip; switching tabs never uploads - see VIEW_ONLY_KEYS)
    - on start-up, when the app comes back to the foreground, and when the connection returns, the
      latest snapshot is pulled down; if it's newer than the last version this device knows about, it
      replaces local state
   It reaches the backend one of two ways:
    - 'gas':  the page is being served by Apps Script itself, so google.script.run is available.
    - 'http': the installed app (served from a normal website) posts to the backend's web app address.
   Either way every call carries this device's sync key, which the backend requires (the Apps
   Script page can also fall back on the owner's Google sign-in). The key and address are stored per
   device and are never part of the synced data, the JSON export, or anything sent to other devices.

   This is last-write-wins at the whole-state level, not a field-by-field merge: if two devices are
   both edited before either syncs, whichever syncs last wins. Two safety nets make that kinder to
   offline use: unsent changes are remembered across restarts (so they're still uploaded once you're
   back online, even after closing the app), and if newer data from another device ever replaces
   unsent changes here, an Undo is offered that puts this device's version back (and uploads it).

   "Newer" is tracked with a version timestamp that's deliberately NOT "the current time" - it's
   persisted separately from state and only ever advances when this device actually pushes or adopts
   a snapshot (comparing against wall-clock "now" was a bug in the first version of sync).
*/
const IN_APPS_SCRIPT=typeof google!=='undefined'&&!!(google.script&&google.script.run);
const SYNC_VERSION_KEY=STORE+'::syncVersion';
const SYNC_CFG_KEY=STORE+'::syncConfig';
const SYNC_DIRTY_KEY=STORE+'::syncDirty';
let localVersion=(()=>{try{return localStorage.getItem(SYNC_VERSION_KEY)||null}catch{return null}})();
let syncCfg=(()=>{try{const c=JSON.parse(localStorage.getItem(SYNC_CFG_KEY)||'null');return c&&typeof c==='object'?c:null}catch{return null}})();
let syncDirty=(()=>{try{return localStorage.getItem(SYNC_DIRTY_KEY)==='1'}catch{return false}})();
let syncReady=false; // true once the first pull of this session has had its say
let syncTimer=null,syncPulling=false,pushInFlight=false,pushAgain=false,lastSyncedAt=null;
let syncStatus={text:'',kind:''};
function setLocalVersion(v){localVersion=v;try{localStorage.setItem(SYNC_VERSION_KEY,v);}catch{}}
function setSyncDirty(v){syncDirty=!!v;try{if(v)localStorage.setItem(SYNC_DIRTY_KEY,'1');else localStorage.removeItem(SYNC_DIRTY_KEY)}catch{}}
function saveSyncCfg(c){syncCfg=c;try{if(c)localStorage.setItem(SYNC_CFG_KEY,JSON.stringify(c));else localStorage.removeItem(SYNC_CFG_KEY)}catch{}}
function syncMode(){if(IN_APPS_SCRIPT)return 'gas';return syncCfg&&syncCfg.url&&syncCfg.key?'http':null}
function syncOn(){return !!syncMode()}
function setSyncStatus(text,kind='ok'){syncStatus={text,kind};const el=$('syncStatus');if(el){el.textContent=text;el.dataset.kind=kind}}
function syncErr(code,message){const e=new Error(message);e.code=code;return e}
function migrateState(x){
 if(!x||typeof x!=='object'||x.version!==VERSION)return null;
 if(!Array.isArray(x.streaks))x.streaks=[defaultOverallStreakDef(x.settings)];
 if(!Array.isArray(x.holidays))x.holidays=[];
 if(!Array.isArray(x.dismissedCatchups))x.dismissedCatchups=[];
 migrateDashboardSettings(x);
 migrateAchievements(x);migrateTodo(x);
 // Same reasoning as load()'s equivalent line: a snapshot pulled from another device (or from
 // earlier today/yesterday on this one) shouldn't silently reopen the app on a stale viewed date.
 x.selectedDate=todayKey();
 return x;
}
// The installed app's transport: a "simple" cross-site POST (text/plain, no cookies, so no CORS
// pre-flight and nothing of your Google session is sent). Apps Script answers with a redirect to a
// googleusercontent.com address that serves the JSON with open CORS headers; fetch follows it.
async function httpSync(url,key,action,payload={}){
 const ctl=typeof AbortController!=='undefined'?new AbortController():null;
 const timer=setTimeout(()=>ctl&&ctl.abort(),25000);
 let res;
 try{
  res=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,key,...payload}),redirect:'follow',cache:'no-store',credentials:'omit',signal:ctl?ctl.signal:undefined});
 }catch(e){
  throw syncErr('network',e&&e.name==='AbortError'?'The sync server took too long to answer.':(navigator.onLine===false?"You're offline.":"Couldn't reach the sync server."));
 }finally{clearTimeout(timer)}
 let j=null;try{j=JSON.parse(await res.text())}catch{}
 if(!j||typeof j!=='object')throw syncErr('bad-response',"That address didn't answer like a Habit Tracker backend.");
 if(!j.ok)throw syncErr(j.code||'server',j.code==='unauthorized'?"That sync key doesn't match this backend.":(j.error||'Sync failed.'));
 return j;
}
function gasSync(key,action,payload={}){
 return new Promise((resolve,reject)=>{
  const run=google.script.run.withSuccessHandler(resolve).withFailureHandler(err=>{
   const m=String((err&&err.message)||err||'');
   reject(/UNAUTHORIZED/.test(m)?syncErr('unauthorized','This device needs your sync key.'):syncErr('network','Sync failed: '+m));
  });
  if(action==='getState')run.getState(key||'');
  else if(action==='saveState')run.saveState(payload.stateJson,payload.updatedAt,key||'');
  else reject(syncErr('bad-request','Unknown sync action.'));
 });
}
function syncCall(action,payload={}){
 const mode=syncMode();
 if(mode==='gas')return gasSync(syncCfg&&syncCfg.key,action,payload);
 if(mode==='http')return httpSync(syncCfg.url,syncCfg.key,action,payload);
 return Promise.reject(syncErr('off','Sync is not set up on this device.'));
}
function reportSyncError(err){
 console.warn('sync:',err&&err.code,err&&err.message);
 if(err&&err.code==='unauthorized')setSyncStatus('Sync key needed','warn');
 else if(err&&err.code==='network')setSyncStatus('Offline · saved on this device','warn');
 else setSyncStatus('Sync problem','warn');
}
async function pushToServer(){
 if(!syncOn()||onboarding)return;
 if(pushInFlight){pushAgain=true;return}
 pushInFlight=true;
 const v=timeNow(),dj=syncDataJson();
 setSyncStatus('Syncing…','busy');
 try{
  await syncCall('saveState',{stateJson:JSON.stringify(state),updatedAt:v});
  setLocalVersion(v);setSyncDirty(false);lastSyncedAt=Date.now();setSyncStatus('Synced','ok');
  // Uploads that didn't come through queueSync (e.g. after a pull) still record what's now in the
  // backup, so the next unrelated save doesn't upload the same data again.
  if(lastQueuedDataJson===null)lastQueuedDataJson=dj;
 }catch(err){
  lastQueuedDataJson=null; // so the very next save tries again
  reportSyncError(err);
 }finally{
  pushInFlight=false;
  if(pushAgain){pushAgain=false;pushToServer()}
 }
}
// render() saves after every draw, but which tab is open and which day/To-do view is showing are
// per-device view state, so a change to only those never triggers an upload. Any real data change
// does, and the upload always sends the complete state.
const VIEW_ONLY_KEYS=new Set(['route','selectedDate','todoView']);
let lastQueuedDataJson=null;
function syncDataJson(){return JSON.stringify(state,function(k,v){return this===state&&VIEW_ONLY_KEYS.has(k)?undefined:v})}
function queueSync(){
 if(!syncOn()||!syncReady||onboarding)return; // don't push before the first pull has had its say
 const dj=syncDataJson();
 if(dj===lastQueuedDataJson)return;
 lastQueuedDataJson=dj;
 setSyncDirty(true);
 clearTimeout(syncTimer);
 syncTimer=setTimeout(pushToServer,1500);
}
async function pullFromServer(){
 if(!syncOn()||syncPulling||onboarding)return;
 syncPulling=true;
 if(syncStatus.kind!=='warn')setSyncStatus('Checking for updates…','busy');
 try{
  const res=await syncCall('getState');
  if(res&&res.stateJson&&res.updatedAt&&(!localVersion||res.updatedAt>localVersion)){
   const migrated=migrateState(JSON.parse(res.stateJson));
   if(migrated){
    const replacedUnsent=syncDirty?{json:JSON.stringify(state)}:null;
    state=migrated;setLocalVersion(res.updatedAt);setSyncDirty(false);
    lastQueuedDataJson=syncDataJson();
    writeLocal(JSON.stringify(state));render();
    // Undo puts this device's unsent version back; the Undo handler's save() then uploads it.
    if(replacedUnsent)offerUndo('Updated with newer data from another device',()=>{
     const back=migrateState(JSON.parse(replacedUnsent.json));if(!back)return;
     state=back;lastQueuedDataJson=null;
    });
   }
  }else if(!res||!res.stateJson){
   syncReady=true;await pushToServer(); // backend is empty - seed it from this device
  }else if(syncDirty){
   syncReady=true;await pushToServer(); // changes made offline (possibly in an earlier session)
  }
  lastSyncedAt=Date.now();
  if(syncStatus.kind==='busy'||syncStatus.kind==='warn'||!syncStatus.text)setSyncStatus('Synced','ok');
 }catch(err){
  reportSyncError(err);
 }finally{
  syncPulling=false;syncReady=true;
 }
}
let syncListenersOn=false;
function startSync(){
 ensureSyncBadge();
 if(!syncListenersOn){
  syncListenersOn=true;
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){pullFromServer();if(swReg)swReg.update().catch(()=>{})}});
  window.addEventListener('online',()=>pullFromServer());
 }
 // While the welcome screen is up, sync stays not-ready: the first real pull after setup decides
 // whether anything needs uploading (so loading existing data never uploads an identical copy).
 if(syncOn()&&!onboarding)pullFromServer();else if(!onboarding)syncReady=true;
}
function ensureSyncBadge(){
 const show=syncOn()&&!onboarding;
 let badge=$('syncStatus');
 if(!show){if(badge)badge.remove();return}
 if(badge)return;
 const btn=$('settingsBtn');
 if(!btn||!btn.parentNode)return;
 let wrap=btn.parentNode;
 if(!wrap.classList||!wrap.classList.contains('topbar-actions')){
  wrap=document.createElement('div');wrap.className='topbar-actions';
  btn.parentNode.insertBefore(wrap,btn);wrap.appendChild(btn);
 }
 badge=document.createElement('button');
 badge.id='syncStatus';badge.className='sync-status';badge.type='button';badge.dataset.route2='settings';badge.title='Sync settings';
 badge.textContent=syncStatus.text||'Synced';badge.dataset.kind=syncStatus.kind||'ok';
 wrap.insertBefore(badge,wrap.firstChild);
}
/* ---------------- end cloud sync ---------------- */

function cat(id){return state.categories.find(c=>c.id===id)}
function habit(id){return state.habits.find(h=>h.id===id)}
function activeCategories(){return state.categories.filter(c=>c.active)}
function activeHabits(){return state.habits.filter(h=>h.active&&!h.isTask)}
function activeTasks(){return state.habits.filter(h=>h.active&&h.isTask)}
function schedulesFor(hid){return state.schedules.filter(s=>s.habitId===hid&&s.active!==false)}
function completionFor(oid){return state.completions.find(c=>c.occurrenceId===oid&&c.completionKind!=='PENALTY')}
function overrideFor(oid){return state.overrides.find(o=>o.occurrenceId===oid)}
// A holiday period has a start date and an optional end date; an empty/missing end means "ongoing until
// toggled off". A holiday can only help (v2.24: "done counts, skipped doesn't"): no non-completion
// penalties, nothing missed ever breaks a streak or lowers a completion rate, and no dynamic weighting
// adjustment. Anything you DO complete counts as normal - XP, time, completion rates, perfect days,
// the Balance score, achievements, and it adds a day to streaks. See isStreakExempt, streakDayState,
// weightingFor, countsForRate, isFullDay, metrics and ensureMissedPenalties.
function holidaysCovering(date){return state.holidays.filter(h=>h.active!==false&&date>=h.start&&(!h.end||date<=h.end))}
function isHoliday(date){return holidaysCovering(date).length>0}
function currentHoliday(){return holidaysCovering(todayKey())[0]||null}
function purgePenaltiesInHolidayRange(h){const end=h.end||todayKey();state.completions=state.completions.filter(c=>!(c.completionKind==='PENALTY'&&c.date>=h.start&&c.date<=end))}

// d/start are the parsed Date objects for k and s.start. Callers normally omit them; occurrences()
// passes them in pre-parsed (each date once per call rather than once per schedule per day). diff
// below is exactly daysBetween(s.start,k), just computed from those already-parsed dates.
function applies(s,k,d=parseDate(k),start=parseDate(s.start)){
 if(s.active===false||k<s.start||(s.end&&k>s.end))return false;
 const diff=Math.round((d-start)/DAY_MS), dow=d.getDay(); if(diff<0)return false;
 switch(s.type){
  case 'DAILY': return diff%(Number(s.interval)||1)===0;
  case 'EVERY_X_DAYS': return diff%(Number(s.interval)||1)===0;
  case 'WEEKLY': return (s.days||[]).includes(dow);
  case 'EVERY_X_WEEKS': return (s.days||[]).includes(dow)&&Math.floor(diff/7)%(Number(s.interval)||1)===0;
  case 'MONTHLY': {const months=(d.getFullYear()-start.getFullYear())*12+d.getMonth()-start.getMonth();return d.getDate()===Number(s.dayOfMonth||1)&&months%(Number(s.interval)||1)===0}
  case 'SPECIFIC_DATE': return k===s.specificDate;
  default:return false;
 }
}
function occurrenceId(s,k){return `${s.id}_${k}`}
// ---- Performance (V2.11.16) ----
// Every screen is drawn by render(), and a single draw can generate tens of thousands of
// occurrences (streaks, multi-month stat cards, the calendar grid...). Previously each one found
// its completion/override with a linear search through ALL records (completionFor/overrideFor),
// so cost grew with (occurrences x history) - the app got steadily slower the longer it was used.
// occurrenceIndexes() builds Map lookups once instead. During a render pass (see render()) the
// built index is reused across calls, re-validated against the arrays' identity and length so a
// record added mid-pass (e.g. an automatic penalty) still forces a rebuild; outside a render pass
// it's rebuilt fresh on every call, so event handlers can never see a stale index.
// passMemo() is the same idea for whole expensive results (streaks): computed once per render
// pass and shared by every part of the screen that asks, then discarded when the pass ends.
let renderPassDepth=0,passCache=null,occIdxCache=null;
function passMemo(key,fn){
 if(!renderPassDepth||!passCache)return fn();
 if(!passCache.has(key))passCache.set(key,fn());
 return passCache.get(key);
}
function occurrenceIndexes(){
 const cs=state.completions,ovs=state.overrides;
 if(renderPassDepth&&occIdxCache&&occIdxCache.cRef===cs&&occIdxCache.cLen===cs.length&&occIdxCache.oRef===ovs&&occIdxCache.oLen===ovs.length)return occIdxCache;
 // First match wins, exactly like the .find() calls in completionFor()/overrideFor().
 const comp=new Map();for(const c of cs){if(c.completionKind==='PENALTY')continue;if(!comp.has(c.occurrenceId))comp.set(c.occurrenceId,c)}
 const ov=new Map();for(const o of ovs){if(!ov.has(o.occurrenceId))ov.set(o.occurrenceId,o)}
 const idx={cRef:cs,cLen:cs.length,oRef:ovs,oLen:ovs.length,comp,ov};
 if(renderPassDepth)occIdxCache=idx;
 return idx;
}
// onlyHabitId (optional) restricts generation to one habit's schedules/one-offs. Results are
// identical to generating everything and filtering by habit afterwards (the sort is stable), just
// without building every other habit's history first.
function occurrences(start,end=start,onlyHabitId=null){
 const out=[];if(start>end)return out;
 const idx=occurrenceIndexes();
 const n=daysBetween(start,end),keys=new Array(n+1),dates=new Array(n+1);
 for(let i=0;i<=n;i++){keys[i]=addDays(start,i);dates[i]=parseDate(keys[i])}
 for(const s of state.schedules){
  if(s.active===false)continue;
  if(onlyHabitId&&s.habitId!==onlyHabitId)continue;
  const h=habit(s.habitId);if(!h||!h.active)continue;
  const sStart=parseDate(s.start);
  for(let i=0;i<=n;i++){const k=keys[i];if(!applies(s,k,dates[i],sStart))continue;const oid=occurrenceId(s,k);const ov=idx.ov.get(oid);if(ov?.cancelled)continue;out.push({id:oid,habit:h,schedule:s,date:k,completion:idx.comp.get(oid),override:ov})}
 }
 for(const ov of state.overrides){
  if(ov.date<start||ov.date>end||ov.cancelled)continue;
  if(onlyHabitId&&ov.habitId!==onlyHabitId)continue;
  if(ov.type==='ONE_OFF'){const h=habit(ov.habitId);if(h)out.push({id:ov.occurrenceId,habit:h,schedule:{id:'oneoff',habitId:h.id,time:ov.time||'',type:'ONE_OFF'},date:ov.date,completion:idx.comp.get(ov.occurrenceId),override:ov})}
 }
 return out.sort((a,b)=>(a.date+'T'+(a.schedule.time||'00:00')).localeCompare(b.date+'T'+(b.schedule.time||'00:00')));
}
// Earliest date any occurrence could exist on, for one habit (or every habit when hid is null), so
// streaks only walk back as far as there's actually anything to look at instead of a fixed 10
// years. A schedule with no start date can apply arbitrarily far back, so that falls back to the
// old full horizon. Returns null when there's nothing that could ever produce an occurrence.
function earliestOccurrenceDate(hid,horizon){
 let min=null;
 const take=k=>{if(min===null||k<min)min=k};
 for(const s of state.schedules){
  if(s.active===false||(hid&&s.habitId!==hid))continue;
  const h=habit(s.habitId);if(!h||!h.active)continue;
  take(s.start||horizon);
 }
 for(const ov of state.overrides){
  if(ov.cancelled||ov.type!=='ONE_OFF'||(hid&&ov.habitId!==hid)||!habit(ov.habitId))continue;
  take(ov.date||horizon);
 }
 return min;
}
function scheduledForDay(k){return occurrences(k,k)}
function plannedMinutes(os){return os.reduce((n,o)=>n+(Number(o.habit.duration)||0),0)}
function actualMinutes(cs){return cs.reduce((n,c)=>n+(Number(c.actual)||0),0)}
function periodBounds(range,anchor=todayKey()){
 const d=parseDate(anchor);let s,e=anchor;
 if(range==='day')s=anchor;
 else if(range==='week'){const dow=d.getDay(),offset=state.settings.weekStartsMonday?(dow===0?6:dow-1):dow;s=addDays(anchor,-offset);e=addDays(s,6)}
 else if(range==='month'){s=dateKey(new Date(d.getFullYear(),d.getMonth(),1,12));e=dateKey(new Date(d.getFullYear(),d.getMonth()+1,0,12))}
 else if(range==='year'){if(state.settings.yearMode==='trailing'){s=addDays(anchor,-364);e=anchor}else{s=`${d.getFullYear()}-01-01`;e=`${d.getFullYear()}-12-31`}}
 // Fixed rolling windows ending today, always - unlike week/month/year above, these are never
 // affected by weekStartsMonday or the Year Calculations setting, so they read the same no matter
 // how the calendar-based periods are configured.
 else if(range==='last7'){s=addDays(anchor,-6);e=anchor}
 else if(range==='last28'){s=addDays(anchor,-27);e=anchor}
 else if(range==='last365'){s=addDays(anchor,-364);e=anchor}
 else if(range==='overall'){
  // "Overall" means all of your history: from the earliest active schedule start or the earliest
  // recorded completion, whichever is older (so completions logged before a schedule's start date,
  // or under a schedule that's since been removed, still count - matching lifetime XP).
  let first=null;for(const x of state.schedules)if(x.active!==false&&x.start&&(!first||x.start<first))first=x.start;
  for(const c of state.completions)if(c.date&&(!first||c.date<first))first=c.date;
  s=first&&first<anchor?first:anchor;e=anchor}
 return {start:s,end:e};
}
function csIn(start,end){return state.completions.filter(c=>c.date>=start&&c.date<=end)}
function positiveCompletions(cs){return cs.filter(c=>c.completionKind!=='PENALTY')}
function metrics(start,end){
 // Shared within a render pass: e.g. each Dashboard period's XP card and Progress card ask for the
 // same range. The completions/overrides counts are part of the key, so if an automatic penalty is
 // added part-way through a draw, any later request recomputes rather than reusing a stale result.
 return passMemo(`m:${start}|${end}|${state.completions.length}|${state.overrides.length}`,()=>metricsCompute(start,end));
}
function metricsCompute(start,end){
 const os=occurrences(start,end),cs=csIn(start,end),real=positiveCompletions(cs),completed=real.length;
 // Occurrences on a holiday date still appear in `os`. For the opportunity-based stats below (strict/any
 // completion percentages and the scheduled-opportunity denominator) a holiday occurrence counts only
 // if something was done (v2.24: "done counts, skipped doesn't"), so a holiday can help these rates
 // but never drags them down the way a genuine miss would.
 const counted=os.filter(o=>o.completion||!isHoliday(o.date));
 const strict=counted.length?counted.filter(o=>o.completion&&Number(o.completion.ratio)>=1).length:0;
 const anyDone=counted.length?counted.filter(o=>o.completion).length:0;
 return {os,cs,real,planned:plannedMinutes(os),actual:actualMinutes(real),xp:cs.reduce((n,c)=>n+Number(c.finalXp||0),0),preXp:cs.reduce((n,c)=>n+Number(c.preXp||0),0),completed,full:strict,scheduled:counted.length,strictCompletion:counted.length?strict/counted.length*100:0,anyCompletion:counted.length?anyDone/counted.length*100:0};
}
// How a non-completion penalty is allowed to affect your XP is user-configurable
// (state.settings.penaltyFloorMode, Settings -> "Non-Completion Penalty Style"):
//   'cumulative' (default) - only your overall lifetime XP is floored at 0 (see lifetimeXp()
//     below). Any shorter period (day/week/month/year) can still legitimately read negative if its
//     penalties outweigh its earned XP - that's a real, ongoing drag on your score that persists
//     until future completions earn enough XP to pay it back down. This is the "debt" model.
//   'daily' - each day's XP is floored at 0 individually before it counts toward anything above
//     it, so a bad day can wipe out that day's own gains but can never drag down any other day,
//     week, month or the overall total beyond that. This is the softer, "contained" model.
// Either way, individual completion records (including penalties) always keep their real signed
// finalXp - the floor is only ever applied when summing records up into something a user reads as
// "my score", never to the records themselves. And the Analytics trend chart's day-by-day bars are
// deliberately never floored by either mode - a single day's figure there is a "what happened that
// day" diagnostic reading, not a running score, so a real dip should always stay visible there.
function periodXp(start,end){
 if(state.settings.penaltyFloorMode==='daily'){
  return uniqueDates().filter(k=>k>=start&&k<=end).reduce((n,k)=>n+Math.max(0,metrics(k,k).xp),0);
 }
 // Cumulative mode: a period is allowed to read negative on its own merits - only the lifetime
 // total (lifetimeXp()) gets floored. Deliberately NOT Math.max(0, ...) here.
 return metrics(start,end).xp;
}
function activityDistribution(cs){
 // A completion record with ratio 0 (a timed habit marked complete with 0 actual minutes) represents
 // zero real effort - it must not count as evidence in any of the three dimensions below. XP-share and
 // time-share already come out to 0 naturally for such a record, but completion-count-share previously
 // counted the record's mere existence, letting a genuinely-empty completion register nonzero activity
 // for its category. Filtering to ratio>0 keeps all three dimensions consistent with "real activity".
 // v2.24: things done on holiday count towards the Balance score like any other day (done counts,
 // skipped doesn't). Dynamic weighting still ignores holiday completions - weightingFor() filters them
 // out before calling this.
 cs=positiveCompletions(cs).filter(c=>Number(c.ratio)>0);
 const cats=activeCategories(),tx=cs.reduce((n,c)=>n+Number(c.preXp||0),0),tt=actualMinutes(cs),tc=cs.length;
 // Each of the three dimensions (XP share / actual-time share / completion-count share) is only
 // meaningful when its denominator is non-zero. If e.g. nothing timed has been completed yet, the
 // time-share dimension has no evidence at all - it must not silently score as "0% of target" and
 // drag activity down. Instead its 0.4 weight is redistributed across whichever dimensions do have
 // evidence, so a category with 100% of the (available) evidence reads as 100% activity, not partial.
 const activeWeight=(tx>0?.4:0)+(tt>0?.4:0)+(tc>0?.2:0)||1;
 return cats.map(c=>{const x=cs.filter(v=>v.categoryId===c.id),xp=x.reduce((n,v)=>n+Number(v.preXp||0),0),time=actualMinutes(x),count=x.length,a=(tx>0?.4/activeWeight*(xp/tx):0)+(tt>0?.4/activeWeight*(time/tt):0)+(tc>0?.2/activeWeight*(count/tc):0);return {...c,activity:a*100,xpShare:tx?xp/tx*100:0,timeShare:tt?time/tt*100:0,countShare:tc?count/tc*100:0}})}
function balanceScore(cs){if(!positiveCompletions(cs).filter(c=>Number(c.ratio)>0).length)return null;const d=activityDistribution(cs);if(!d.length)return null;const sum=d.reduce((n,c)=>n+Math.abs(c.activity/100-c.target/100),0);return clamp(Math.round((1-.5*sum)*100),0,100)}
function fmtScore(v){return v===null||v===undefined?'N/A':v+'/100'}
function weightingFor(h,date){
 // Global master switch: with this off, dynamic weighting never applies anywhere - not for any
 // category, any habit/task, any model - regardless of every other setting below. This is the
 // simplest possible A/B lever: flip it off to see your plain, unweighted scores.
 if(state.settings.dynamicWeightingEnabled===false)return 1;
 // Takes the habit/task itself (not just its category) so a habit/task's own "Dynamic weighting"
 // checkbox can veto weighting even when its category has dynamic weighting on - previously that
 // per-item checkbox was captured and stored but never actually read anywhere, so it did nothing.
 const c=cat(h.categoryId);
 if(!c?.dynamic||h?.dynamic===false)return 1;
 // A completion dated during a holiday period is never dynamically adjusted, full stop.
 if(isHoliday(date))return 1;
 const start=addDays(date,-Math.max(1,Number(state.settings.weightWindow)||7));
 // "Evidence" means real activity, not just a completion record existing - a completion logged with 0
 // actual minutes against a timed habit (ratio 0) proves nothing about the category's activity level and
 // must not count towards the minimum-evidence threshold (matches the same ratio>0 filter activityDistribution applies).
 // Holiday-dated completions are excluded from the evidence pool too, so a break never skews weighting
 // for the days around it either.
 const cs=positiveCompletions(state.completions.filter(x=>x.date>=start&&x.date<date)).filter(x=>Number(x.ratio)>0&&!isHoliday(x.date));
 const minEv=Number(state.settings.minEvidence||5);
 // Global warm-up gate: with almost no data anywhere yet, target-vs-activity comparisons are noisy
 // for every category, not just one - so nothing reacts at all until the WHOLE cross-category pool
 // clears this, regardless of which category(ies) actually supplied the evidence. This is distinct
 // from the per-category checks below.
 if(cs.length<minEv)return 1;
 const d=activityDistribution(cs).find(x=>x.id===c.id);if(!d)return 1;
 const max=Math.max(1,Number(state.settings.maxMultiplier)||2);
 let fullMultiplier;
 if(state.settings.weightingModel==='linear'){
  // Balance-linear model: the multiplier moves proportionally to this category's own point-deviation
  // from target - the same currency balanceScore() itself uses (|activity%-target%|) - rather than a
  // target/activity RATIO. That fixes the thing a ratio can never fix: two categories with the same
  // relative shortfall but very different target sizes no longer get treated as equally urgent, and a
  // category at 0% activity no longer automatically saturates at the max multiplier just because any
  // ratio against zero blows up to infinity regardless of how small its target is. "Linear sensitivity"
  // controls how many points of deviation it takes to move the multiplier meaningfully - it's a
  // separate dial from "Weighting strength" (which only means something for the ratio model) so the
  // two models can be tuned and field-tested independently without one setting silently meaning
  // something different depending on which model is active.
  const sensitivity=Number(state.settings.linearSensitivity)||2;
  const deviation=(c.target-d.activity)/100; // positive = under target (bonus), negative = over (discount)
  fullMultiplier=clamp(1+deviation*sensitivity,1/max,max);
 }else{
  // Ratio model (original/default): compares target to activity as a ratio rather than a difference,
  // so it's scale-invariant - a category at half its 4% target and one at half its 40% target get the
  // same multiplier. That's a deliberate, simple shape, just not one that's proportional to each
  // category's actual weight in the overall Balance Score the way the linear model above is.
  const exp={Gentle:.25,Moderate:.5,Strong:.75}[state.settings.strength]||.5;
  const rawFull=d.activity<=0?max:Math.pow((c.target/100)/(d.activity/100),exp);
  fullMultiplier=clamp(rawFull,1/max,max);
 }
 const ownEvidence=cs.filter(x=>x.categoryId===c.id).length;
 if(fullMultiplier<1){
  // Discount direction: a category is only ever discounted once IT has its own track record in the
  // window - never off the back of unrelated categories' activity, and never from too few of its
  // own data points to trust. No ramp here; below minEv it's simply neutral.
  return ownEvidence>=minEv?fullMultiplier:1;
 }
 if(ownEvidence>=minEv)return fullMultiplier;
 // Bonus direction with thin/no evidence of its own: rather than snapping straight to the full (or
 // max) bonus the instant the category looks neglected - which used to mean a never-touched
 // category could jump to the max multiplier off a single data point elsewhere - ramp the bonus in
 // proportionally to how much this category has actually been neglected, measured by its OWN
 // missed/uncompleted scheduled occurrences in the window (habits and tasks both - a task still
 // sitting uncompleted counts as a miss). This is the one thing that can be nonzero even while this
 // category's completions are stuck at zero, which is what makes a genuine ramp possible instead of
 // the chicken-and-egg an evidence-of-completions gate would create. Reaching neglectThreshold
 // misses of its own earns the full computed bonus, same number as if evidence had been proven the
 // normal way - never artificially capped below that.
 const neglectThreshold=state.settings.neglectThresholdLinked?minEv:Math.max(1,Number(state.settings.neglectThreshold)||minEv);
 const missed=occurrences(start,addDays(date,-1)).filter(o=>o.habit.categoryId===c.id&&!isHoliday(o.date)&&!(o.completion&&Number(o.completion.ratio)>0)).length;
 const neglectRatio=clamp(missed/neglectThreshold,0,1);
 return 1+(fullMultiplier-1)*neglectRatio;
}
function completionRatio(h,actual){if(!h.duration)return 1;let r=Math.max(0,Number(actual||0))/Number(h.duration);if(h.over===false)r=Math.min(1,r);if(Number(h.maxCompletion)>0)r=Math.min(r,Number(h.maxCompletion));return r}
function scoreFor(h,date,actual){const r=completionRatio(h,actual),pre=Number(h.baseXp||0)*r,m=weightingFor(h,date);return {ratio:r,preXp:pre,multiplier:m,finalXp:Math.round(pre*m*100)/100}}
function completeOccurrence(o,actual,notes,completedDate=todayKey(),kind='SCHEDULED'){ 
 if(o.date>todayKey())throw Error('Future occurrences cannot be completed.');
 if(o.completion)throw Error('This occurrence is already completed.');
 if(o.habit.duration&&(!Number.isFinite(Number(actual))||Number(actual)<0))throw Error('Enter a valid actual duration.');
 const h=o.habit,c=cat(h.categoryId),p=scoreFor(h,o.date,h.duration?actual:0);state.completions=state.completions.filter(x=>!(x.occurrenceId===o.id&&x.completionKind==='PENALTY'));
 state.completions.push({id:uid('cmp'),occurrenceId:o.id,scheduleId:o.schedule.id,habitId:h.id,categoryId:h.categoryId,date:o.date,scheduledTime:o.schedule.time||'',actual:h.duration?Number(actual):0,allocated:Number(h.duration||0),ratio:p.ratio,baseXp:Number(h.baseXp||0),preXp:p.preXp,multiplier:p.multiplier,finalXp:p.finalXp,categoryTarget:Number(c?.target||0),weightingStrength:state.settings.strength,weightWindow:Number(state.settings.weightWindow),dynamicWeightingEnabled:state.settings.dynamicWeightingEnabled!==false,weightingModel:state.settings.weightingModel||'ratio',linearSensitivity:Number(state.settings.linearSensitivity)||2,completedAt:timeNow(),completedOn:completedDate,notes:notes||'',completionKind:kind==='CATCHUP'?'CATCHUP':(o.schedule.type==='ONE_OFF'?'ONE_OFF':'SCHEDULED')});
 save();return true;
}
function editCompletion(o,actual,notes){const c=o.completion;if(!c)throw Error('No completion to edit.');const p=scoreFor(o.habit,o.date,o.habit.duration?actual:0);Object.assign(c,{actual:o.habit.duration?Number(actual):0,ratio:p.ratio,preXp:p.preXp,multiplier:p.multiplier,finalXp:p.finalXp,notes:notes||'',editedAt:timeNow()});save()}
function revertCompletion(o){if(!o.completion)throw Error('No completion.');state.completions=state.completions.filter(c=>c.id!==o.completion.id);save()}
// Removing/skipping/deactivating an occurrence used to leave any automatic non-completion PENALTY
// already logged against it (see ensureMissedPenalties) permanently orphaned: completionFor() only
// ever surfaces a real (non-PENALTY) completion, so a day sitting on nothing but a penalty still
// looks "removable" - but once the occurrence itself stops being generated by occurrences(), that
// penalty could never be seen, edited or undone again, while its negative finalXp kept counting in
// every XP total forever. These two helpers purge exactly those orphaned PENALTY records (never a
// real, user-earned completion - those are either guarded against removal already, or untouched by
// design) at the moment an occurrence is removed, and return what they removed so the caller can
// offer a genuine undo.
function purgePenaltiesFor(oid){
 const removed=state.completions.filter(c=>c.occurrenceId===oid&&c.completionKind==='PENALTY');
 if(removed.length)state.completions=state.completions.filter(c=>!(c.occurrenceId===oid&&c.completionKind==='PENALTY'));
 return removed;
}
function purgePenaltiesForSchedule(scheduleId){
 const removed=state.completions.filter(c=>c.scheduleId===scheduleId&&c.completionKind==='PENALTY');
 if(removed.length)state.completions=state.completions.filter(c=>!(c.scheduleId===scheduleId&&c.completionKind==='PENALTY'));
 return removed;
}
// Single-slot "undo" for the removal actions above (Remove/Skip/Remove-schedule). Each of those
// actions calls offerUndo() with a plain-language label and a closure that reverses exactly what it
// just did (using direct object references captured before the mutation, not IDs re-looked-up
// later, so the restore is exact even if other edits happen in between). Only the most recent
// removal is undoable - a new removal, or the timeout, replaces/clears the offer - which matches how
// most apps' undo toasts behave (e.g. Gmail's "Undo send").
let pendingUndo=null,undoTimer=null;
function offerUndo(label,restoreFn){
 pendingUndo={label,restoreFn};
 clearTimeout(undoTimer);
 undoTimer=setTimeout(()=>{pendingUndo=null;renderUndoBanner();},typeof UNDO_MS==='number'?UNDO_MS:8000);
 renderUndoBanner();
}
function renderUndoBanner(){
 let el=document.getElementById('undoBanner');
 if(!pendingUndo){if(el)el.remove();return;}
 if(!el){el=document.createElement('div');el.id='undoBanner';el.className='undo-banner';document.body.appendChild(el);}
 el.innerHTML=`<span>${esc(pendingUndo.label)}</span><button class="btn small-btn" data-undo-removal>Undo</button>`;
}
function addOneOff(hid,date,time='',withSchedule=null){const id=uid('ov');state.overrides.push({id,occurrenceId:`oneoff_${id}`,type:'ONE_OFF',habitId:hid,date,time,cancelled:false,withSchedule:!!withSchedule,createdAt:timeNow()});save()}
function dailyStrictProgress(k){const m=metrics(k,k);return m.scheduled===0?0:(m.full/m.scheduled*100)}
function isDismissedCatchup(oid){return (state.dismissedCatchups||[]).includes(oid)}
function catchupPool(){
 // Backs the "Overdue / catch-up" box on today's Day tab. Window length and the per-habit cap
 // are both user-configurable (Settings), defaulting to 7 days and 2 per habit. The cap keeps
 // the oldest, sorted-out-of-range misses hidden by default and always keeps a habit's MOST
 // RECENT misses within the window - it's not just a truncation of whatever order occurrences()
 // happens to return. Items marked dismissed (data-dismiss-catchup) are excluded here only -
 // dismissing is purely cosmetic and never touches completions, penalties or streaks, unlike
 // "skip this day" elsewhere, which is a real schedule-level override.
 const windowDays=Math.max(1,Math.round(Number(state.settings.catchupWindowDays)||7));
 const maxPerHabit=Math.max(1,Math.round(Number(state.settings.catchupMaxPerHabit)||2));
 const start=addDays(todayKey(),-windowDays),end=addDays(todayKey(),-1);
 const all=occurrences(start,end).filter(o=>!o.completion&&o.date<todayKey()&&!isHoliday(o.date)&&!isDismissedCatchup(o.id));
 const byHabit={};
 for(const o of all)(byHabit[o.habit.id]=byHabit[o.habit.id]||[]).push(o);
 const out=[];
 for(const hid in byHabit)out.push(...byHabit[hid].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,maxPerHabit));
 return out.sort((a,b)=>b.date.localeCompare(a.date));
}
function periodProgress(range,anchor=todayKey()){
 const {start,end}=periodBounds(range,anchor),m=metrics(start,end);if(!m.scheduled)return {pct:0,completed:0,required:0,carry:0,start,end};
 // Period progress is opportunity-based. Missed occurrences can be explicitly caught up later, preserving a link to the original occurrence.
 const full=m.full;const carry=m.os.filter(o=>o.override?.catchupFor||o.completion?.completionKind==='CATCHUP').length;return {pct:clamp((full/m.scheduled)*100,0,100),completed:full,required:m.scheduled,carry,start,end};
}
function ensureMissedPenalties(){
 // Incrementally catches up any day, up to and including yesterday, that hasn't been checked
 // for missed-habit penalties yet. penaltiesCheckedThrough is the last date (inclusive) already
 // covered; anything after that gets scanned now. This used to be a single one-time pass gated
 // by a `penaltiesInitialised` flag that, once set, made this function a permanent no-op - so
 // after the very first run, no penalty was ever generated again, even for habits where the
 // penalty was only turned on afterwards. This runs every time lifetimeXp() is called, but is
 // cheap: once a given day is checked there's nothing left to do until the next day passes.
 const cutoff=todayKey();
 const from=state.penaltiesCheckedThrough?addDays(state.penaltiesCheckedThrough,1):addDays(cutoff,-3650);
 if(from>=cutoff){delete state.penaltiesInitialised;return;} // already caught up through yesterday
 const existing=new Set(state.completions.map(c=>c.occurrenceId));
 for(let k=from;k<cutoff;k=addDays(k,1)){
  for(const o of occurrences(k,k)){
   if(o.completion||existing.has(o.id)||!o.habit.penaltyEnabled||isHoliday(k))continue;
   const c=cat(o.habit.categoryId); const mult=weightingFor(o.habit,k);
   const finalXp=-(Number(o.habit.baseXp||0)*Number(o.habit.penaltyMultiplier||1));
   state.completions.push({id:uid('pen'),occurrenceId:o.id,scheduleId:o.schedule.id,habitId:o.habit.id,categoryId:o.habit.categoryId,date:o.date,scheduledTime:o.schedule.time||'',actual:0,allocated:Number(o.habit.duration||0),ratio:0,baseXp:Number(o.habit.baseXp||0),preXp:finalXp,multiplier:mult,finalXp,categoryTarget:Number(c?.target||0),weightingStrength:state.settings.strength,weightWindow:Number(state.settings.weightWindow),dynamicWeightingEnabled:state.settings.dynamicWeightingEnabled!==false,weightingModel:state.settings.weightingModel||'ratio',linearSensitivity:Number(state.settings.linearSensitivity)||2,completedAt:timeNow(),notes:'Automatic non-completion penalty',completionKind:'PENALTY'});
   existing.add(o.id);
  }
 }
 state.penaltiesCheckedThrough=addDays(cutoff,-1);
 delete state.penaltiesInitialised;
 save();
}
function lifetimeXp(){
 ensureMissedPenalties();
 if(state.settings.penaltyFloorMode==='daily'){
  // Same "contained" model as periodXp(): each day's XP is floored before summing, so no single
  // day's penalty can ever pull the lifetime total below what it already was.
  return uniqueDates().reduce((n,k)=>n+Math.max(0,metrics(k,k).xp),0);
 }
 return Math.max(0,state.completions.reduce((n,c)=>n+Number(c.finalXp||0),0));
}
function level(xp){return Math.floor(Math.sqrt(Math.max(0,xp)/100))+1}
function levelStart(l){return Math.pow(l-1,2)*100}
function levelNext(l){return Math.pow(l,2)*100}
function isStreakExempt(h,date){if(isHoliday(date))return true;if((h.streakExemptDays||[]).includes(parseDate(date).getDay()))return true;if((h.streakExemptDates||[]).includes(date))return true;return false}
function habitStreak(hid){
 // Memoised per render pass (see passMemo): the Dashboard's Streaks box, the Habits table, the
 // Streaks page and the achievement check can all ask for the same habit's streak in one draw.
 // A copy is returned so no caller can ever alter the shared cached result.
 const r=passMemo('hs:'+hid,()=>habitStreakCompute(hid));
 return {current:r.current,longest:r.longest};
}
// Same memoised result plus `recent`: whether each of the habit's last (up to) 14 due occurrences was
// fully done, oldest first. Exempt dates and today-while-still-pending are skipped, exactly as the
// streak itself skips them. Used for the dot row on the Dashboard's streak cards.
function habitStreakDetail(hid){
 const r=passMemo('hs:'+hid,()=>habitStreakCompute(hid));
 return {current:r.current,longest:r.longest,recent:(r.recent||[]).slice()};
}
function habitStreakCompute(hid){
 // Days the habit isn't scheduled on never appear in `os` at all (occurrences() only returns rows
 // for dates a schedule applies to), so those already never break the streak. On top of that, a
 // habit can define explicit exemptions (weekdays or specific dates) that are scheduled but should
 // be skipped over without either extending or breaking the streak - e.g. planned rest days.
 const h=habit(hid);if(!h?.streakEnabled)return {current:0,longest:0};
 // Only walk back as far as this habit's own earliest possible occurrence (capped at the original
 // 10-year horizon) and only generate this habit's occurrences - same result, a fraction of the work.
 const today=todayKey(),horizon=addDays(today,-3650),earliest=earliestOccurrenceDate(hid,horizon);
 if(earliest===null)return {current:0,longest:0};
 const os=occurrences(earliest>horizon?earliest:horizon,today,hid);
 let longest=0,run=0;
 for(const o of os){
  if(o.completion&&Number(o.completion.ratio)>=1){run++;longest=Math.max(longest,run)}
  else if(isStreakExempt(h,o.date)){/* neutral: exempt day doesn't break or extend the run */}
  else if(o.date!==todayKey())run=0;
 }
 let current=0;
 for(let i=os.length-1;i>=0;i--){
  const o=os[i];
  if(o.date===todayKey()&&!o.completion)continue;
  if(o.completion&&Number(o.completion.ratio)>=1)current++;
  else if(isStreakExempt(h,o.date))continue;
  else if(o.date!==todayKey())break;
 }
 const recent=[];
 for(let i=os.length-1;i>=0&&recent.length<14;i--){
  const o=os[i],done=!!(o.completion&&Number(o.completion.ratio)>=1);
  if(!done&&(o.date===today||isStreakExempt(h,o.date)))continue;
  recent.push(done);
 }
 return {current,longest,recent:recent.reverse()};
}
function eligibleForStreak(def,k,holidayOk){if(!holidayOk&&isHoliday(k))return false;const dow=parseDate(k).getDay();if(!(def.includedDays||[0,1,2,3,4,5,6]).includes(dow))return false;if((def.excludedDates||[]).includes(k))return false;return true}
// A day's result for a streak: true (rule met), false (missed - breaks it) or null (neutral). Holiday
// days (v2.24) add a day when the rule was met and are otherwise neutral - they never break a streak.
function streakDayState(def,k,byDate){
 if(!eligibleForStreak(def,k,true))return null;
 const met=streakDayMet(def,byDate[k]||[]);
 if(met===false&&isHoliday(k))return null;
 return met;
}
function streakOccurrenceFilter(def,os){
 if(def.scope==='CATEGORY'&&def.categoryId)os=os.filter(o=>o.habit.categoryId===def.categoryId);
 return os.filter(o=>{if((def.excludedHabits||[]).includes(o.habit.id))return false;if((def.includedHabits||[]).length&&!def.includedHabits.includes(o.habit.id))return false;return true});
}
function streakDayMet(def,os){if(!os.length)return null;const rule=def.rule||'ANY_COMPLETION';if(rule==='ANY_COMPLETION')return os.some(o=>o.completion&&Number(o.completion.ratio)>0);return os.every(o=>o.completion&&Number(o.completion.ratio)>=1)}
function computeStreak(def){
 // Memoised per render pass, keyed on the full definition so two differently-configured streaks
 // can never share a result. A copy is returned so callers can't alter the cached one.
 const r=passMemo('cs:'+JSON.stringify(def||{}),()=>computeStreakCompute(def));
 return {current:r.current,longest:r.longest};
}
// Same memoised result plus `week`: the last 7 days (oldest first, ending today), each marked
// 'done' (rule met), 'miss' (rule not met - broke the streak), 'rest' (neutral: nothing eligible, a
// holiday, an excluded day) or 'today' (today, not met yet - still neutral). Shown as the dots on
// the level card's streak line.
function computeStreakDetail(def){
 const r=passMemo('cs:'+JSON.stringify(def||{}),()=>computeStreakCompute(def));
 return {current:r.current,longest:r.longest,week:(r.week||[]).map(d=>({...d}))};
}
function computeStreakCompute(def){
 // Generalised streak engine: any streak definition (overall, or scoped to a single category) with
 // its own rule (any completion / all included habits / strict full day), included weekdays,
 // included/excluded habits and excluded dates. A day with no eligible occurrences (unscheduled, or
 // outside included weekdays/excluded dates) is neutral - it neither breaks nor extends the streak,
 // exactly like per-habit streaks already treat unscheduled days.
 // Every day before the earliest possible occurrence is neutral by that same rule, so starting the
 // scan there (rather than a fixed 10 years back) gives an identical result for far less work.
 const today=todayKey(),horizon=addDays(today,-3650),earliest=earliestOccurrenceDate(null,horizon);
 if(earliest===null)return {current:0,longest:0,week:Array.from({length:7},(_,i)=>{const k=addDays(today,i-6);return {date:k,status:k===today?'today':'rest'}})};
 const horizonStart=earliest>horizon?earliest:horizon;
 let all=occurrences(horizonStart,today);
 all=streakOccurrenceFilter(def,all);
 const byDate={};
 for(const o of all)(byDate[o.date]=byDate[o.date]||[]).push(o);
 let longest=0,run=0;
 for(let k=horizonStart;k<=today;k=addDays(k,1)){
  const met=streakDayState(def,k,byDate);
  if(met===null)continue;
  if(met){run++;longest=Math.max(longest,run)}
  else if(k!==today)run=0;
 }
 let current=0,k=today;
 for(let guard=0;guard<3650&&k>=horizonStart;guard++){
  {
   const met=streakDayState(def,k,byDate);
   if(met!==null){
    if(k===today&&!met){/* today not yet met: neutral, don't break */}
    else if(met)current++;
    else break;
   }
  }
  k=addDays(k,-1);
 }
 const week=[];
 for(let i=6;i>=0;i--){
  const d=addDays(today,-i);
  let status='rest';
  if(d>=horizonStart&&eligibleForStreak(def,d,true)){const met=streakDayState(def,d,byDate);if(met===true)status='done';else if(met===false)status=d===today?'today':'miss'}
  else if(d===today)status='today';
  week.push({date:d,status});
 }
 return {current,longest,week};
}
function primaryOverallStreakDef(){return state.streaks.find(s=>s.scope==='OVERALL'&&s.active)||state.streaks.find(s=>s.scope==='OVERALL')||defaultOverallStreakDef(state.settings)}
function overallStreak(){return computeStreak(primaryOverallStreakDef()).current}
function dailyXp(k){return metrics(k,k).xp}
function currentGreeting(){const h=new Date().getHours();return h<5?'Good night':h<12?'Good morning':h<18?'Good afternoon':'Good evening'}
// Performance note (V2.11.11): ensureAchievementProgress() runs at the top of every single
// render() call - i.e. every tab switch and every button click that re-renders anything, not just
// after real data changes. Its per-type checks include some genuinely expensive ones (overallStreak()
// and, worse, BEST_HABIT_STREAK's per-habit habitStreak() calls each rescan a full 10-year window
// of scheduled occurrences), so doing that unconditionally on pure navigation - which never changes
// anything achievement-relevant - was the main cause of tab-switching feeling slow. Two fixes below:
// (1) achievementCheckSignature() is a cheap fingerprint of everything these checks actually read;
// if it's unchanged since the last check, nothing that could newly earn an achievement has happened,
// so the whole expensive body is skipped. (2) BEST_HABIT_STREAK's per-habit streak scan is computed
// at most once per call and shared across all of its tiers, instead of being redone from scratch for
// each tier (previously the single biggest cost here, since it re-ran the full per-habit scan once
// per untiered achievement still left to earn).
function achievementCheckSignature(){
 const c=state.completions;
 let xpSum=0;for(const x of c)xpSum+=Number(x.finalXp||0);
 const habitsSig=state.habits.map(h=>`${h.id}:${h.categoryId}:${h.streakEnabled?1:0}:${h.isTask?1:0}:${h.active?1:0}`).join(',');
 const catsSig=state.categories.map(x=>`${x.id}:${x.active?1:0}`).join(',');
 return [c.length,xpSum,habitsSig,catsSig,JSON.stringify(primaryOverallStreakDef()||{}),state.userAchievements.length,state.achievements.length].join('|');
}
let lastAchievementSignature=null;
function ensureAchievementProgress(){
 const sig=achievementCheckSignature();
 if(sig===lastAchievementSignature)return; // nothing achievement-relevant changed since last check
 lastAchievementSignature=sig;
 const live=achStateRef===state;achStateRef=state;
 const newly=[];
 const earned=new Set(state.userAchievements.map(x=>x.achievementId));
 const xp=lifetimeXp(), comps=state.completions.length, os=overallStreak(), active=activeCategories();
 // Shared across several of the newer achievement types below (task/weekend/distinct-habit
 // counts, category XP) so each only filters state.completions once per render, not once per type.
 const posComps=positiveCompletions(state.completions);
 // Computed lazily on first use and cached for the rest of this call, so BEST_HABIT_STREAK's 3
 // tiers share one pass over habitStreak() instead of each re-scanning every habit's full history.
 let bestHabitStreak=null;
 const bestHabitStreakLongest=()=>{
  if(bestHabitStreak===null)bestHabitStreak=Math.max(0,...state.habits.filter(h=>!h.isTask).map(h=>habitStreak(h.id).longest));
  return bestHabitStreak;
 };
 for(const a of state.achievements.filter(a=>a.active)){
  if(earned.has(a.id))continue;
  let ok=false;
  if(a.type==='XP')ok=xp>=a.target;
  else if(a.type==='COUNT_COMPLETIONS')ok=comps>=a.target;
  else if(a.type==='OVERALL_STREAK')ok=os>=a.target;
  else if(a.type==='FULL_DAY')ok=historicalFullDays()>=a.target;
  else if(a.type==='CATEGORY_TIME')ok=actualMinutes(state.completions.filter(c=>c.categoryId===a.categoryId))>=a.target;
  else if(a.type==='EVERY_CATEGORY')ok=active.every(c=>state.completions.some(x=>x.categoryId===c.id));
  else if(a.type==='BALANCE_PERIOD')ok=balanceScore(csIn(periodBounds('week').start,periodBounds('week').end))>=a.target;
  else if(a.type==='PERSONAL_BEST_XP')ok=Math.max(...uniqueDates().map(d=>dailyXp(d)),0)>Number(a.target||0);
  // --- New types added in the Phase 3 achievements expansion ---
  else if(a.type==='LEVEL')ok=level(xp)>=a.target; // character level, same formula as the Dashboard's level card
  else if(a.type==='CATEGORY_XP')ok=posComps.filter(c=>c.categoryId===a.categoryId).reduce((n,c)=>n+Number(c.finalXp||0),0)>=a.target; // lifetime XP earned within one specific category
  else if(a.type==='BEST_HABIT_STREAK')ok=bestHabitStreakLongest()>=a.target; // the best streak ANY single habit has ever reached (its all-time longest, not just its current run) - habits with streaks disabled always read 0 here, same as everywhere else streaks are shown
  else if(a.type==='COUNT_TASK_COMPLETIONS')ok=posComps.filter(c=>habit(c.habitId)?.isTask).length>=a.target; // completions belonging to a Task (one-off item), not a recurring Habit
  else if(a.type==='WEEKEND_COMPLETIONS')ok=posComps.filter(c=>[0,6].includes(parseDate(c.date).getDay())).length>=a.target; // completions dated on a Saturday or Sunday
  else if(a.type==='DISTINCT_HABITS_COMPLETED')ok=new Set(posComps.map(c=>c.habitId)).size>=a.target; // breadth: how many different habits/tasks have ever been completed at least once, not how many times
  if(ok){
   state.userAchievements.push({id:uid('ua'),achievementId:a.id,earnedAt:timeNow()});
   newly.push(a);
   if(a.type==='PERSONAL_BEST_XP')a.target=Math.max(a.target||0,Math.max(...uniqueDates().map(d=>dailyXp(d)),0));
  }
 }
 // Celebrate what was just earned: up to three in a row; a bigger batch (e.g. after importing old
 // history) celebrates only its hardest one rather than a long string of pop-ups.
 if(live&&!onboarding&&newly.length){const tiers=achTiers(state.achievements),rank=a=>'bsge'.indexOf(tiers.get(a.id)||'g');achQueue.push(...(newly.length<=3?newly:[newly.slice().sort((x,y)=>rank(y)-rank(x)||Number(y.target||0)-Number(x.target||0))[0]]).map(a=>a.id))}
 save();
}
function uniqueDates(){return [...new Set(state.completions.map(c=>c.date))]}
function isFullDay(k){if(!isHoliday(k))return dailyStrictProgress(k)>=100;const os=metrics(k,k).os;return os.length>0&&os.every(occDone)}
function historicalFullDays(){const dates=uniqueDates();return dates.filter(isFullDay).length}

function scheduleText(s){const dayNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];switch(s.type){case'DAILY':return `Every day${s.time?' at '+s.time:''}`;case'EVERY_X_DAYS':return `Every ${s.interval} day${s.interval==1?'':'s'}${s.time?' at '+s.time:''}`;case'WEEKLY':return `${(s.days||[]).sort().map(d=>dayNames[d]).join(', ')}${s.time?' at '+s.time:''}`;case'EVERY_X_WEEKS':return `Every ${s.interval} week${s.interval==1?'':'s'}: ${(s.days||[]).sort().map(d=>dayNames[d]).join(', ')}${s.time?' at '+s.time:''}`;case'MONTHLY':return `Day ${s.dayOfMonth} every ${s.interval} month${s.interval==1?'':'s'}${s.time?' at '+s.time:''}`;case'SPECIFIC_DATE':return `${fmtDate(s.specificDate)}${s.time?' at '+s.time:''}`;default:return 'One-off'}}
function schedulePreview(hid){const ss=schedulesFor(hid);if(!ss.length)return 'No schedule';return ss.map(scheduleText).join(' · ')}
function categoryTotal(excludeId=''){return activeCategories().filter(c=>c.id!==excludeId).reduce((n,c)=>n+Number(c.target||0),0)}
function normaliseTargets(pinnedId){
 const cs=activeCategories();
 if(!cs.length)return;
 // A single active category always owns the whole 100%, regardless of what's stored/typed.
 if(cs.length===1){cs[0].target=100;return}
 if(state.settings.autoEqual){const v=100/cs.length;cs.forEach(c=>c.target=Math.round(v*100)/100);return}
 if(pinnedId){
  const pinned=cs.find(c=>c.id===pinnedId);
  if(pinned){
   // The just-added/just-edited category is authoritative at whatever the user set (clamped to
   // 0-100%). Every other active category is proportionally rescaled - relative to its OWN previous
   // target, against the other non-pinned categories - to exactly fill the remaining percentage, so
   // the total can never exceed 100%.
   const t=clamp(Number(pinned.target)||0,0,100);
   pinned.target=Math.round(t*100)/100;
   const others=cs.filter(c=>c.id!==pinnedId),remain=100-t;
   const prevSum=others.reduce((n,c)=>n+Number(c.target||0),0);
   if(prevSum>0)others.forEach(c=>c.target=Math.round((Number(c.target||0)/prevSum*remain)*100)/100);
   else{const v=others.length?remain/others.length:0;others.forEach(c=>c.target=Math.round(v*100)/100)}
   return;
  }
 }
 // Fallback (e.g. after archiving a category, or no pinned category given): proportionally rescale
 // every remaining active category from its current target so the total is exactly 100% again.
 const total=cs.reduce((n,c)=>n+Number(c.target||0),0);
 if(total>0)cs.forEach(c=>c.target=Math.round(Number(c.target||0)*100/total*100)/100);
 else{const v=100/cs.length;cs.forEach(c=>c.target=Math.round(v*100)/100)}
}

/* ---- Bottom nav "More" sheet: Calendar, Streaks and Achievements live here so the five main tabs
   get proper room on a phone. The More button lights up while one of those pages is open. ---- */
const MORE_ROUTES=[['calendar','cal','Calendar'],['streaks','flame','Streaks'],['achievements','trophy','Achievements']];
function moreSummary(r){try{if(r==='calendar')return 'Your month, day by day';if(r==='streaks'){const n=overallStreak();return `${primaryOverallStreakDef().name} ${n} day${n===1?'':'s'}`}if(r==='achievements'){const e=new Set(state.userAchievements.map(x=>x.achievementId));return `${state.achievements.filter(a=>e.has(a.id)).length} of ${state.achievements.length} earned`}}catch{}return ''}
function setMoreSheet(open){
 const el=$('moreSheet'),btn=document.querySelector('[data-more-nav]');
 if(btn)btn.setAttribute('aria-expanded',String(!!open));
 if(!open){if(el)el.remove();return}
 if(el)return;
 document.body.insertAdjacentHTML('beforeend',`<div class="more-sheet" id="moreSheet" role="menu" aria-label="More pages">${MORE_ROUTES.map(([r,i,l])=>`<button role="menuitem" class="more-item${state.route===r?' active':''}" data-route="${r}">${iconSvg(i)}<span class="mi-t">${l}<small>${esc(moreSummary(r))}</small></span></button>`).join('')}</div>`);
}
// Text that doesn't fit its slot scrolls round in a loop (a ticker) instead of being cut off with "…".
// Only elements marked data-marquee are measured, once per draw.
function applyMarquees(){
 for(const el of document.querySelectorAll('#main [data-marquee]')){
  if(el.scrollWidth<=el.clientWidth+1)continue;
  const t=el.textContent,w=el.scrollWidth;
  el.classList.add('marq');el.setAttribute('aria-label',t);
  el.innerHTML=`<span class="mq" style="--mq-dur:${Math.max(6,Math.round((w+28)/22))}s" aria-hidden="true"><span>${esc(t)}</span><span>${esc(t)}</span></span>`;
 }
}
// While holiday mode is on, the top bar turns light green and says so, on every page. Tapping the
// label shows when it ends, with a button to end it now.
function syncHolidayBar(){
 const hol=onboarding?null:currentHoliday(),tag=$('holidayTag'),bar=document.querySelector('.topbar');
 document.body.classList.toggle('on-holiday',!!hol);
 if(!tag)return;
 if(!hol){if(!tag.hidden){tag.hidden=true;tag.innerHTML=''}return}
 const until=hol.end?`until ${shortDate(hol.end)}`:'';
 const html=`<button type="button" class="hol-tag-btn" data-hol-tag aria-haspopup="menu" title="Holiday mode is on${until?' '+until:''}">${iconSvg('sun')}<span>Holiday mode${until?`<small> · ${esc(until)}</small>`:''}</span></button>`;
 if(tag.innerHTML!==html)tag.innerHTML=html;
 tag.hidden=false;
}
function syncMoreNav(){
 setMoreSheet(false);closePopover();
 const btn=document.querySelector('[data-more-nav]');
 if(btn)btn.classList.toggle('active',MORE_ROUTES.some(([r])=>r===state.route));
}
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('[role="button"][tabindex="0"]')){e.preventDefault();e.target.click();return}if(e.key==='Escape'){if($('moreSheet'))setMoreSheet(false);if($('popover'))closePopover();else if(!$('modal').classList.contains('hidden'))closeModal()}});
// Habits tab and its sheets: live list search, schedule summary, category target preview, colours.
document.addEventListener('input',e=>{const t=e.target;if(!t.matches)return;
 if(t.matches('[data-list-search]')){const q=t.value.trim().toLowerCase(),panel=t.closest('.hlist');panel.querySelectorAll('.hr').forEach(r=>{r.hidden=!!q&&!r.textContent.toLowerCase().includes(q)});panel.querySelectorAll('[data-grp]').forEach(g=>{g.hidden=![...g.querySelectorAll('.hr')].some(r=>!r.hidden)});return}
 if(t.closest&&t.closest('#sched-form')){updateSchedSheet();return}
 if(t.matches('#cat-form [name=target]')){const v=Math.round(Number(t.value));t.value=v;const f=t.form;$('cf-tval').textContent=fmtPct(v);$('cf-prev').innerHTML=catPreviewText(f.id.value,v);return}
 if(t.matches('[data-swatch-custom]')){const f=t.form;f.colour.value=t.value;f.querySelectorAll('[data-swatch]').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false')});return}
});
document.addEventListener('change',e=>{const t=e.target;if(!t.matches)return;
 if(t.matches('[data-sound-toggle]')){dashUi.sound=t.checked;saveDashUi();if(t.checked)rewardFeedback();return}
 if(t.closest&&t.closest('#sched-form')){updateSchedSheet();return}
 if(t.matches('[data-hp-streak]')){const h=habit(t.dataset.hpStreak);if(h){h.streakEnabled=t.checked;save();render();habitPage(h.id,'hp-streak')}}
});
// Keep the "Time needed" quick chips in step with what's typed.
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('.item-form [name=duration]')){const v=e.target.value;e.target.closest('form').querySelectorAll('[data-set-dur]').forEach(b=>b.classList.toggle('on',b.dataset.setDur===v))}});
// Swipe a sheet down by its header to close it.
let sheetDrag=null;
document.addEventListener('touchstart',e=>{const h=e.target.closest&&e.target.closest('.sheet .grab,.sheet .sh2');sheetDrag=h?e.touches[0].clientY:null},{passive:true});
document.addEventListener('touchend',e=>{if(sheetDrag===null)return;const dy=e.changedTouches[0].clientY-sheetDrag;sheetDrag=null;if(dy>70)closeModal()},{passive:true});
// Swipe the Day tab's week strip sideways to move a week back or forward.
let wsSwipe=null;
document.addEventListener('touchstart',e=>{wsSwipe=e.target.closest&&e.target.closest('.ws')?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!wsSwipe)return;const t=e.changedTouches[0],dx=t.clientX-wsSwipe.x,dy=t.clientY-wsSwipe.y;wsSwipe=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5&&!onboarding&&state.route==='day'){state.selectedDate=addDays(state.selectedDate,dx<0?7:-7);render()}},{passive:true});
function render(){
 if(onboarding){document.body.classList.add('onboarding');$('main').innerHTML=onboardingScreen();document.querySelectorAll('[data-route]').forEach(b=>b.classList.remove('active'));setMoreSheet(false);syncHolidayBar();bind();return}
 document.body.classList.remove('onboarding');
 // Opens a render pass: streak results and the occurrence lookup index are cached for the duration
 // of this one draw only (see passMemo/occurrenceIndexes), then thrown away, so the next draw -
 // after whatever the user just changed - always starts from fresh data.
 const outer=renderPassDepth===0;
 if(outer){passCache=new Map();occIdxCache=null}
 renderPassDepth++;
 try{
  ensureAchievementProgress();if(!views[state.route])state.route='dashboard';$('main').innerHTML=views[state.route]();document.querySelectorAll('[data-route]').forEach(b=>b.classList.toggle('active',b.dataset.route===state.route));syncMoreNav();syncHolidayBar();$('calBtn')?.classList.toggle('on',state.route==='calendar');queueAchievementPopups();if(state.route==='dashboard')applyMarquees();bind();save();
 }finally{
  renderPassDepth--;
  if(outer){passCache=null;occIdxCache=null}
 }
}
function statCard(title,value,sub='',cls=''){return `<div class="stat ${cls}"><div class="muted">${esc(title)}</div><div class="stat-value">${esc(value)}</div>${sub?`<div class="muted small">${esc(sub)}</div>`:''}</div>`}
function progressBar(pct){return `<div class="progress"><span style="width:${clamp(pct,0,100)}%"></span></div>`}
function categoryActivityBar(activity,target,maxActual,colour){
 // Bars share one scale (pegged to whichever category currently has the highest actual activity, so
 // the fullest bar reaches 100% width) rather than each bar being scaled against its own target - that
 // makes relative comparison between categories meaningful. A marker tick shows where each category's
 // own target sits on that shared scale. Falls back to a plain 0-100 scale when there's no activity yet.
 const scale=maxActual>0?maxActual:100;
 const fillPct=clamp(activity/scale*100,0,100),markerPct=clamp(target/scale*100,0,100);
 return `<div class="cat-activity-bar"><span class="cat-activity-fill" style="width:${fillPct}%;background:${esc(colour)}"></span><span class="cat-activity-marker" style="left:${markerPct}%" title="Target ${target}%"></span></div>`;
}
function categoryBadge(c){return c?`<span class="badge" style="--cat:${esc(c.colour)}"><i></i>${esc(c.name)}</span>`:'<span class="badge"><i></i>Undefined</span>'}
function categoryPieChart(cats){
 if(!cats.length)return '<div class="empty">No active categories yet.</div>';
 let acc=0;
 const stops=cats.map(c=>{const start=acc,end=acc+Math.max(0,Number(c.target||0));acc=end;return `${esc(c.colour)} ${start}% ${end}%`}).join(',');
 return `<div class="pie-chart-wrap"><div class="pie-chart" style="background:conic-gradient(${stops}${acc<100?`,#e5e7eb ${acc}% 100%`:''})"></div><div class="pie-legend">${cats.map(c=>`<div class="pie-legend-row"><i style="background:${esc(c.colour)}"></i><span>${esc(c.name)}</span><b>${Number(c.target||0).toFixed(1)}%</b></div>`).join('')}</div></div>`;
}
function pieGradient(parts){
 // Shared helper for any single pie: normalises its own slice values to 100% of the circle (so a
 // Target pie and an Actual pie stay comparable as proportions even when their underlying units -
 // percent-of-blended-activity vs. raw XP - don't themselves sum to the same total). Falls back to a
 // flat neutral grey disc when every value is zero (e.g. no completions at all yet in the period).
 const total=parts.reduce((n,p)=>n+Math.max(0,Number(p.value)||0),0);
 if(total<=0)return '#EDE4D0';
 let acc=0;
 const stops=parts.map(p=>{const v=Math.max(0,Number(p.value)||0)/total*100;const start=acc,end=acc+v;acc=end;return `${esc(p.colour)} ${start}% ${end}%`}).join(',');
 return `conic-gradient(${stops})`;
}
function targetActualPieCharts(cats,units,totalPreXp,cs){
 // Analytics' "Target vs Actual Category Distribution" - two side-by-side pies (same visual language
 // as the Habits tab's category-target pie) rather than the old paired-bar-per-category layout, so
 // each distribution reads at a glance as a whole, with a combined legend giving the exact figures.
 if(!cats.length)return '<div class="empty">No active categories yet.</div>';
 const pos=positiveCompletions(cs);
 const rows=cats.map(c=>{
  const target=units==='xp'?totalPreXp*Number(c.target||0)/100:Number(c.target||0);
  const actual=units==='xp'?pos.filter(x=>x.categoryId===c.id).reduce((n,x)=>n+Number(x.preXp||0),0):Number(c.activity||0);
  return {c,target,actual};
 });
 const fmt=v=>units==='xp'?v.toFixed(1)+' XP':v.toFixed(1)+'%';
 const targetGrad=pieGradient(rows.map(r=>({colour:r.c.colour,value:r.target})));
 const actualGrad=pieGradient(rows.map(r=>({colour:r.c.colour,value:r.actual})));
 const hasActual=rows.some(r=>r.actual>0);
 return `<div class="dual-pie-wrap"><div class="pie-pair"><div class="pie-pair-item"><div class="pie-chart" style="background:${targetGrad}"></div><span class="pie-pair-label">Target</span></div><div class="pie-pair-item"><div class="pie-chart" style="background:${actualGrad}"></div><span class="pie-pair-label">Actual${hasActual?'':' · no data yet'}</span></div></div><div class="tp-legend"><div class="tp-legend-row tp-legend-head"><i></i><span>Category</span><b>Target</b><b>Actual</b></div>${rows.map(r=>`<div class="tp-legend-row"><i style="background:${esc(r.c.colour)}"></i><span>${esc(r.c.name)}</span><b>${fmt(r.target)}</b><b>${fmt(r.actual)}</b></div>`).join('')}</div></div>`;
}
function removeDayModal(oid,date){
 const o=occurrences(date,date).find(x=>x.id===oid);
 if(!o)return;
 const c=cat(o.habit.categoryId),oneOff=o.schedule.type==='ONE_OFF',ref=`${esc(oid)}|${esc(date)}`;
 const icon=`<span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(o.habit)}</span>`;
 const opt=(attr,ic,title,sub,cls='')=>`<button type="button" class="rm-opt${cls}" ${attr}><span class="rm-ic">${iconSvg(ic)}</span><span class="lr-main"><b>${esc(title)}</b><small>${esc(sub)}</small></span></button>`;
 const body=oneOff?opt(`data-remove-oneoff="${ref}"`,'x',`Remove from ${shortDate(date)}`,`It was only added to this day. The ${o.habit.isTask?'task':'habit'} itself stays.`)
  :opt(`data-remove-day-only="${ref}"`,'cal','Skip just this day',`It stays on every other day (${scheduleText(o.schedule)}).`)+opt(`data-remove-schedule="${ref}"`,'repeat','Stop repeating it',`Removes this schedule from today on. Past days and history are kept, and the habit stays.`,' danger');
 const title=`Remove ${o.habit.name}?`;
 sheet(title,`${sheetHead(title,esc(`${shortDate(date)}${oneOff?' · added to this day':' · '+scheduleText(o.schedule)}`),icon)}<div class="rm-list">${body}</div><button type="button" class="btn bigbtn full ghost-btn" data-close>Cancel</button>`);
}

const DASH_SECTIONS=[
 ['categoryBalance','Category balance'],
 ['streaksBox','Habit streaks'],
 ['todayHabits',"Today's habits & tasks"]
];
// Period families shown as Dashboard stat cards. Each tuple is [key, checkbox label, card-title
// prefix] - the card title is simply `${prefix} ${family label}` (e.g. "Today's" + "XP" = "Today's
// XP", "Overall" + "Balance" = "Overall Balance"), which is what keeps the naming convention
// consistent across XP/Balance/Progress without three separate label lists to keep in sync.
const METRIC_PERIODS=[
 ['today','Today',"Today's"],
 ['week','This week',"This Week's"],
 ['last7','Last 7 days','Last 7 Days'],
 ['month','This month',"This Month's"],
 ['last28','Last 28 days','Last 28 Days'],
 ['year','This year',"This Year's"],
 ['last365','Last 12 months','Last 12 Months'],
 ['overall','Overall','Overall']
];
// Same idea as METRIC_PERIODS above, but keyed to periodBounds()'s own range names ('day' rather
// than 'today') since this drives the Dashboard's Category Balance period <select> directly via
// periodBounds(). [rangeValue, optionLabel, titlePrefix].
const CATEGORY_BALANCE_PERIODS=[
 ['day','Day',"Today's"],
 ['week','Week',"This Week's"],
 ['last7','Last 7 Days','Last 7 Days'],
 ['month','Month',"This Month's"],
 ['last28','Last 28 Days','Last 28 Days'],
 ['year','Year',"This Year's"],
 ['last365','Last 12 Months','Last 12 Months'],
 ['overall','Overall','Overall']
];
const METRIC_FAMILIES=[['xp','XP'],['balance','Balance'],['progress','Progress']];
function dashVisible(key){return state.settings.dashboardSections?.[key]!==false}
function dashMetrics(){return state.settings.dashboardMetrics||defaultDashboardMetrics()}
function dashMetricOn(family,period){return (dashMetrics()[family]||[]).includes(period)}
function dashboardStreakItems(){
 // Which streaks show in the Dashboard's Streaks box. Defaults to every streak-enabled habit
 // (unchanged from before) unless the user has explicitly picked a specific set in Settings ->
 // Customize dashboard, in which case only those (habit and/or custom streaks) are shown. Each
 // item is tagged with `kind` so the box's title can tell "only habit streaks" (title: "Habit
 // Streaks") apart from "includes a custom streak too" (title stays "Streaks").
 const picks=state.settings.dashboardStreakPicks;
 if(Array.isArray(picks)&&picks.length){
  return picks.map(p=>{
   if(p.type==='custom'){const s=state.streaks.find(x=>x.id===p.id);if(!s)return null;const c=computeStreak(s);const sc=s.scope==='CATEGORY'?cat(s.categoryId):null;return {name:s.name,current:c.current,longest:c.longest,kind:'custom',icon:sc?resolveCategoryIconId(sc):'flame',colour:sc?.colour||'#0F3D2E'};}
   const h=habit(p.id);if(!h||!h.active)return null;return dashStreakItem(h);
  }).filter(Boolean);
 }
 return activeHabits().filter(h=>h.streakEnabled).map(dashStreakItem);
}
function dashStreakItem(h){const c=habitStreakDetail(h.id);return {name:h.name,current:c.current,longest:c.longest,recent:c.recent,kind:'habit',icon:resolveHabitIconId(h),colour:cat(h.categoryId)?.colour||'#0F3D2E'}}
function dashboardCustomizationPanel(){
 const picks=state.settings.dashboardStreakPicks||[];
 const isPicked=(type,id)=>picks.some(p=>p.type===type&&p.id===id);
 const dm=dashMetrics();
 const metricRows=METRIC_FAMILIES.map(([fam,famLabel])=>`<div class="panel compact"><h3>${esc(famLabel)}</h3><div class="checks">${METRIC_PERIODS.map(([p,pLabel])=>`<label><input type="checkbox" data-dash-metric="${fam}:${p}" ${dashMetricOn(fam,p)?'checked':''}>${esc(pLabel)}</label>`).join('')}</div></div>`).join('');
 return `<div class="panel"><div class="panel-head"><h3>Customize Dashboard</h3></div><p class="muted">Choose which periods appear in the Dashboard's "Your stats" card (a period shows as a chip if any of XP, Balance or Progress is ticked for it, and only the ticked stats show for that period), plus which other sections appear. The greeting/level card and holiday card always show. Sections can also be folded away on the Dashboard itself with their arrow buttons.</p>${metricRows}<div class="panel compact"><h3>Main Streak</h3><div class="checks"><label><input type="checkbox" data-dash-metric="streak:main" ${dm.streak!==false?'checked':''}> Show the main streak in the level card</label></div></div><div class="panel compact"><h3>Other Sections</h3><div class="checks">${DASH_SECTIONS.map(([key,label])=>`<label><input type="checkbox" data-dash-section="${key}" ${dashVisible(key)?'checked':''}>${esc(label)}</label>`).join('')}</div></div><div class="modal-actions"><button class="btn primary" data-save-dash-sections>Save section visibility</button></div><h3>Streaks Shown in the Dashboard's Habit Streaks Section</h3><p class="muted">Leave all unchecked to automatically show every habit with streaks enabled (the default). Check any to show only that specific set instead - habit streaks, custom streaks, or a mix.</p><div class="checks">${activeHabits().filter(h=>h.streakEnabled).map(h=>`<label><input type="checkbox" data-dash-streak-pick="habit:${h.id}" ${isPicked('habit',h.id)?'checked':''}>${esc(h.name)} <span class="muted small">(habit)</span></label>`).join('')}${state.streaks.map(s=>`<label><input type="checkbox" data-dash-streak-pick="custom:${s.id}" ${isPicked('custom',s.id)?'checked':''}>${esc(s.name)} <span class="muted small">(custom)</span></label>`).join('')}</div><div class="modal-actions"><button class="btn primary" data-save-dash-streaks>Save streak picks</button></div></div>`;
}
function yearModePanel(){
 return `<div class="panel"><h3>Year Calculations</h3><p class="muted">Controls what "This year"/"This Year's" cards and ranges mean everywhere in the app - a fixed calendar year (1 Jan - 31 Dec) or a rolling trailing 12 months ending today.</p><label>Year period<select id="set-year-mode"><option value="calendar" ${state.settings.yearMode!=='trailing'?'selected':''}>Calendar year (1 Jan - 31 Dec)</option><option value="trailing" ${state.settings.yearMode==='trailing'?'selected':''}>Trailing 12 months</option></select></label><button class="btn primary" data-save-year-mode>Save year setting</button></div>`;
}
function penaltyModePanel(){
 const mode=state.settings.penaltyFloorMode==='daily'?'daily':'cumulative';
 return `<div class="panel"><h3>Non-Completion Penalty Style</h3><p class="muted">Controls how a non-completion penalty is allowed to affect your XP, everywhere a period or lifetime XP total is shown (Dashboard, Day tab, Analytics).</p><label style="display:flex;align-items:flex-start;gap:10px;margin:10px 0;font-weight:400"><input type="radio" name="penalty-floor-mode" value="cumulative" ${mode==='cumulative'?'checked':''} style="margin-top:3px;flex:none"><span><b>Cumulative</b> - only your Overall XP is floored at 0. A day, week, month or year can still show negative if its penalties outweigh what it earned - that's real, ongoing debt that persists until future completions earn enough to pay it back down.</span></label><label style="display:flex;align-items:flex-start;gap:10px;margin:10px 0;font-weight:400"><input type="radio" name="penalty-floor-mode" value="daily" ${mode==='daily'?'checked':''} style="margin-top:3px;flex:none"><span><b>Daily-contained</b> - each day's XP is floored at 0 on its own before it counts toward anything else. A bad day can still wipe out that day's own gains, but it can never drag down any other day, week, month or your overall total beyond that.</span></label><button class="btn primary" data-save-penalty-mode>Save penalty style</button></div>`;
}

/* ---------------- Dashboard cards (v2.14) ---------------- */
// Level card: the bar and its left label are progress *within* the current level; the total XP sits
// top-right so it's never mistaken for the in-level figure.
function dashLevelCard(xp,streak){
 const lvl=level(xp),from=levelStart(lvl),to=levelNext(lvl),span=to-from,into=clamp(xp-from,0,span);
 const n=v=>Math.round(v).toLocaleString();
 const info=`<button type="button" class="info-btn on-dark" data-level-info aria-label="How levelling works" aria-expanded="false" title="How levelling works">${iconSvg('info')}</button>`;
 const tip=`<div class="info-tip lv-tip" hidden><p>Each level needs more XP than the last: Level N starts at (N − 1)² × 100 XP, so Level ${lvl} began at <b>${n(from)} XP</b> and Level ${lvl+1} starts at <b>${n(to)} XP</b>.</p><p>You earn XP by completing habits and tasks: each one's base XP × how much of it you completed × its category's dynamic weighting (when that's on).</p><button class="btn small-btn" data-route2="settings">Scoring settings</button></div>`;
 let streakLine='';
 if(streak){
  const t={done:'Streak kept',miss:'Missed',rest:'Rest day (doesn\'t count)',today:'Today - not done yet'};
  const dots=streak.week.map(d=>`<i class="${d.status}" title="${esc(fmtDate(d.date))}: ${t[d.status]}"></i>`).join('');
  const label=streak.current>0?`${streak.current}-day streak`:'No streak yet';
  streakLine=`<div class="lv-streak" title="Main streak: ${esc(streak.rule)}"><svg class="hi flame${streak.current?' lit':''}"><use href="#hi-flame"></use></svg><b>${label}</b><span class="lv-best">best ${streak.longest}</span><span class="grow"></span><span class="lv-dots" aria-label="Last 7 days">${dots}</span></div>`;
 }
 return `<div class="level-card" data-info-scope><div class="lv-top"><span class="lv-name"><b>Level ${lvl}</b>${info}</span><span class="lv-total">${n(Math.max(0,xp))} XP total</span></div>${tip}${progressBar(into/span*100)}<div class="lv-foot"><span>${n(into)} / ${n(span)} XP through this level</span><span>${n(Math.max(0,to-xp))} to Level ${lvl+1}</span></div>${streakLine}</div>`;
}
// Holiday card: a single line (title, "i" button, action); the explanation sits behind the "i" and is
// toggled in place without a re-render.
function dashHolidayCard(hol){
 const info=`<button type="button" class="info-btn" data-holiday-info aria-label="What does holiday mode do?" aria-expanded="false" title="What does holiday mode do?">${iconSvg('info')}</button>`;
 const tip='Pauses non-completion penalties, streak breaks and dynamic weighting adjustments for as long as you like. Turn it off again when you\'re back.';
 if(hol){
  const label=hol.label&&hol.label!=='Holiday'?': '+esc(hol.label):'';
  return `<div class="notice holiday-banner hol-card" data-info-scope><div class="hol-row"><div class="hol-title"><b>Holiday mode is on${label}</b>${info}</div><button class="btn danger small-btn" data-toggle-holiday aria-label="End holiday mode">End</button></div><div class="hol-sub">${hol.end?`Until ${fmtDate(hol.end)}`:'Until you turn it off'}</div><div class="hol-tip info-tip" hidden>${tip}</div></div>`;
 }
 return `<div class="panel compact holiday-banner hol-card" data-info-scope><div class="hol-row"><div class="hol-title"><b>Holiday mode</b>${info}</div><button class="btn primary small-btn" data-toggle-holiday aria-label="Start holiday mode">Start</button></div><div class="hol-tip info-tip" hidden>${tip}</div></div>`;
}
function scoreRing(score,size=56){
 const r=24,circ=2*Math.PI*r,len=circ*clamp(score,0,100)/100;
 return `<svg class="score-ring" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#EFE6D3" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--primary)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37.5" text-anchor="middle">${score}</text></svg>`;
}
function joinNames(list){const n=list.slice(0,3).map(c=>c.name);if(list.length>3)n[2]=`${list.length-2} others`;return n.length<2?(n[0]||''):n.slice(0,-1).join(', ')+' and '+n[n.length-1]}
// Category balance: one row per category showing how many points its actual share of activity sits
// above (right) or below (left) its target share, plus the period's balance score.
function categoryBalanceSection(period,k){
 const b=periodBounds(period,k),cs=csIn(b.start,b.end),cats=activityDistribution(cs),score=balanceScore(cs);
 const select=`<select class="pill-select" data-cat-balance-period aria-label="Period">${CATEGORY_BALANCE_PERIODS.map(([p,label])=>`<option value="${p}" ${p===period?'selected':''}>${label}</option>`).join('')}</select>`;
 const actions=`<div class="cb-actions">${select}<button class="icon-btn icon-only" data-route2="analytics" aria-label="Open analytics" title="Open analytics">${iconSvg('chart')}</button></div>`;
 const sec=(body,summary='')=>dashSection('categoryBalance','Category balance',{actions,summary,cls:'cat-balance'},()=>body);
 if(!cats.length)return sec('<div class="empty">No active categories yet.</div>');
 if(score===null)return sec('<div class="empty">Nothing completed in this period yet. Complete a habit to see how your time is balanced.</div>','No activity yet');
 const rows=cats.map(c=>({c,diff:Math.round(c.activity-c.target)}));
 const maxAbs=Math.max(10,...rows.map(r=>Math.abs(r.diff)));
 const behind=rows.filter(r=>r.diff<=-5).sort((a,b)=>a.diff-b.diff).map(r=>r.c),ahead=rows.filter(r=>r.diff>=5).sort((a,b)=>b.diff-a.diff).map(r=>r.c);
 const parts=[];
 if(behind.length)parts.push(`${esc(joinNames(behind))} ${behind.length>1?'are':'is'} behind target`);
 if(ahead.length)parts.push(`${esc(joinNames(ahead))} ${ahead.length>1?'are':'is'} ahead`);
 const summary=parts.length?parts.join('; ')+'.':'Every area is within 5 points of its target.';
 const verdict=score>=80?'Well balanced':score>=60?'Fairly balanced':score>=40?'A bit lopsided':'Out of balance';
 const body=rows.map(({c,diff})=>{
  const a=Math.abs(diff),col=esc(c.colour);
  const bar=diff===0?'<span class="div-ontarget"></span>':`<span class="div-bar ${diff>0?'over':'under'}" style="--w:${(a/maxAbs*50).toFixed(1)}%;--c:${col}"></span>`;
  const lab=diff===0?'on target':`${diff>0?'+':'−'}${a} pts`;
  return `<div class="div-row" title="${esc(c.name)}: actual ${c.activity.toFixed(1)}% · target ${c.target}%"><span class="cat-ic" style="--c:${col}">${iconSvg(resolveCategoryIconId(c))}</span><span class="div-name" data-marquee>${esc(c.name)}</span><div class="div-track"><span class="div-mid"></span>${bar}</div><span class="div-lab ${diff>0?'pos':diff<0?'neg':'zero'}">${lab}</span></div>`;
 }).join('');
 return sec(`<div class="score-line">${scoreRing(score)}<div><b>${verdict}</b><div class="muted small">${summary}</div></div></div><div class="div-legend"><span>Behind target</span><span>Ahead of target</span></div>${body}<p class="muted small cb-foot">Points = actual share of your activity minus its target share.</p>`,`${score} / 100`);
}
function dashStreakCard(x){
 const col=esc(x.colour||'#0F3D2E'),record=x.current>0&&x.current>=x.longest;
 let dots='';
 if(Array.isArray(x.recent)){const pad=Math.max(0,14-x.recent.length);dots=`<div class="sk-dots" style="--c:${col}">${'<i class="na"></i>'.repeat(pad)}${x.recent.map(d=>`<i${d?' class="on"':''}></i>`).join('')}</div>`}
 return `<div class="sk-card${x.current?'':' dim'}"><div class="sk-top"><span class="cat-ic" style="--c:${col}">${iconSvg(x.icon)}</span>${record?'<span class="sk-badge">Best ever</span>':''}</div><div class="sk-num"><svg class="hi flame${x.current?' lit':''}"><use href="#hi-flame"></use></svg><b>${x.current}</b><span>day${x.current===1?'':'s'}</span></div><div class="sk-name">${esc(x.name)}</div>${dots}<div class="sk-best">Best ${x.longest}</div></div>`;
}
function dashStreaksSection(title,items){
 const actions=`<button class="icon-btn icon-only" data-route2="streaks" aria-label="Open streaks" title="Open streaks">${iconSvg('open')}</button>`;
 const active=items.filter(x=>x.current>0).length;
 return dashSection('streaksBox',title,{actions,summary:items.length?`${active} active`:'',cls:'streaks-panel'},()=>{
  if(!items.length)return '<div class="empty">No streaks to show. Turn on "Habit streak enabled" for a habit, or pick specific streaks in Settings → Customize dashboard.</div>';
  const note=items.some(x=>Array.isArray(x.recent))?'<p class="muted small sk-note">Dots = the last 14 times each habit was due.</p>':'';
  return `<div class="sk-grid">${items.map(dashStreakCard).join('')}</div>${note}`;
 });
}
/* Collapsible dashboard sections. Which ones are folded, and which period the stats card shows, are
   display preferences for this device only: kept in this browser's storage, never synced, and a
   folded section's body isn't even built (just its one-line summary). */
const DASH_UI_KEY=STORE+'::dashUi';
const dashUi=(()=>{try{const v=JSON.parse(localStorage.getItem(DASH_UI_KEY)||'null');return {collapsed:Array.isArray(v?.collapsed)?v.collapsed:[],statsPeriod:typeof v?.statsPeriod==='string'?v.statsPeriod:'today'}}catch{return {collapsed:[],statsPeriod:'today'}}})();
function saveDashUi(){try{localStorage.setItem(DASH_UI_KEY,JSON.stringify(dashUi))}catch{}}
function dashSection(key,title,opts,bodyFn){
 const c=dashUi.collapsed.includes(key),o=opts||{};
 const lab=`${c?'Expand':'Collapse'} ${esc(title)}`;
 const head=`<div class="panel-head sec-head"><button type="button" class="sec-title" data-dash-collapse="${key}" aria-expanded="${!c}" title="${lab}"><h3>${esc(title)}</h3></button>${c?(o.summary?`<span class="sec-summ">${o.summary}</span>`:'<span class="grow"></span>'):(o.actions||'<span class="grow"></span>')}<button type="button" class="icon-btn icon-only sec-chev" data-dash-collapse="${key}" aria-expanded="${!c}" aria-label="${lab}">${iconSvg(c?'chev':'chevup')}</button></div>`;
 return `<div class="panel dash-sec${c?' collapsed':''}${o.cls?' '+o.cls:''}" data-sec="${key}">${head}${c?'':bodyFn()}</div>`;
}
// "Your stats": one card for XP, Balance and Progress. Chips pick the period (only periods ticked in
// Settings -> Customize dashboard appear, and within a period only the stats ticked for it). Only the
// selected period is computed.
const STATS_CHIP_LABELS={today:'Today',week:'Week',last7:'7 days',month:'Month',last28:'28 days',year:'Year',last365:'12 months',overall:'All time'};
function fmtXp(v){const r=Math.round(v*10)/10;return (Number.isInteger(r)?r:r.toFixed(1)).toLocaleString()}
function xpDelta(p,k){
 // Compares with the same stretch of the previous period: today vs yesterday, this week so far vs
 // the same days last week, last 7 days vs the 7 before, and so on.
 // Today is skipped: the day isn't over, so comparing it with all of yesterday would always look bad.
 if(p==='overall'||p==='today')return null;
 const r=p,b=periodBounds(r,k),end=b.end<k?b.end:k,n=daysBetween(b.start,end);
 const pb=periodBounds(r,addDays(b.start,-1)),pn=addDays(pb.start,n),pEnd=pn<pb.end?pn:pb.end;
 const cur=periodXp(b.start,end),prev=periodXp(pb.start,pEnd);
 if(!(prev>0))return null;
 const trailingYear=p==='year'&&state.settings.yearMode==='trailing';
 const vs={week:'vs this point last week',last7:'vs previous 7 days',month:'vs this point last month',last28:'vs previous 28 days',year:trailingYear?'vs previous 12 months':'vs this point last year',last365:'vs previous 12 months'}[p];
 return {pct:Math.round((cur-prev)/prev*100),vs};
}
function balanceVerdict(score){return score>=80?'Well balanced':score>=60?'Fairly balanced':score>=40?'A bit lopsided':'Out of balance'}
function statsRing(pct,text,colour){
 const r=24,c=2*Math.PI*r;
 return `<svg class="mring" viewBox="0 0 64 64" width="58" height="58" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#EFE6D3" stroke-width="7"/>${pct>0?`<circle cx="32" cy="32" r="${r}" fill="none" stroke="${colour}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*clamp(pct,0,100)/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>`:''}<text x="32" y="37.5" text-anchor="middle">${text}</text></svg>`;
}
function statsSection(k,dm){
 const fam={xp:dm.xp||[],balance:dm.balance||[],progress:dm.progress||[]};
 const periods=METRIC_PERIODS.map(x=>x[0]).filter(p=>fam.xp.includes(p)||fam.balance.includes(p)||fam.progress.includes(p));
 if(!periods.length)return '';
 const p=periods.includes(dashUi.statsPeriod)?dashUi.statsPeriod:periods[0];
 const r=p==='today'?'day':p,b=periodBounds(r,k);
 const xp=fam.xp.includes(p)?(p==='overall'?lifetimeXp():periodXp(b.start,b.end)):null;
 const summary=`${xp!==null?fmtXp(xp)+' XP · ':''}${STATS_CHIP_LABELS[p]}`;
 return dashSection('stats','Your stats',{summary,cls:'stats-card'},()=>{
  const chips=`<div class="pchips" role="tablist" aria-label="Period">${periods.map(x=>`<button type="button" role="tab" class="pchip${x===p?' on':''}" aria-selected="${x===p}" data-stats-period="${x}">${STATS_CHIP_LABELS[x]}</button>`).join('')}</div>`;
  const cells=[];
  if(xp!==null){
   const d=xpDelta(p,k);
   const dl=d?`<span class="delta ${d.pct>0?'up':d.pct<0?'down':'flat'}">${d.pct!==0?iconSvg(d.pct>0?'up':'down'):''}${d.pct===0?'No change':Math.abs(d.pct)+'%'}</span><small class="vs">${esc(d.vs)}</small>`:'';
   cells.push(`<div class="tri-cell tri-xp"><span class="tri-lab">XP</span><b class="tri-big">${fmtXp(xp)}</b>${dl}</div>`);
  }
  if(fam.balance.includes(p)){
   const sc=balanceScore(p==='overall'?state.completions:csIn(b.start,b.end));
   cells.push(`<div class="tri-cell">${statsRing(sc||0,sc===null?'–':sc,'var(--primary)')}<span class="tri-lab">Balance</span><small>${sc===null?'No activity yet':balanceVerdict(sc)}</small></div>`);
  }
  if(fam.progress.includes(p)){
   const pr=periodProgress(r,k),pct=Math.round(pr.pct);
   cells.push(`<div class="tri-cell">${statsRing(pr.required?pct:0,pr.required?pct+'%':'–','#3E8E5F')}<span class="tri-lab">Progress</span><small>${pr.required?`${pr.completed} of ${pr.required} done`:'Nothing due'}</small></div>`);
  }
  return `${chips}<div class="tri tri-${cells.length}">${cells.join('')}</div>`;
 });
}

/* ---------------- Day tab + shared habits & tasks checklist (v2.16) ---------------- */
const WEEKDAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
function shortDay(k){const d=parseDate(k);return `${WEEKDAYS[d.getDay()].slice(0,3)} ${d.getDate()}`}
function fmtMShort(n){n=Math.max(0,Math.round(Number(n)||0));const h=Math.floor(n/60),m=n%60;return h?(m?`${h}h${pad(m)}`:`${h}h`):`${m}m`}
const occDone=o=>!!(o.completion&&Number(o.completion.ratio)>=1);
function dayHeader(k){
 const today=todayKey(),d=parseDate(k);
 const title=k===today?'Today':k===addDays(today,-1)?'Yesterday':k===addDays(today,1)?'Tomorrow':WEEKDAYS[d.getDay()];
 const sub=`${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear()!==parseDate(today).getFullYear()?' '+d.getFullYear():''}`;
 const jump=k!==today?`<button class="pill-btn" data-date="${today}">Today</button>`:'';
 return `<div class="dhead"><div class="dhead-t"><h2>${title}</h2><span class="muted">${sub}</span></div>${jump}<button class="icon-btn icon-only" data-date="${addDays(k,-1)}" aria-label="Previous day" title="Previous day">${iconSvg('left')}</button><button class="icon-btn icon-only" data-date="${addDays(k,1)}" aria-label="Next day" title="Next day">${iconSvg('right')}</button></div>`;
}
function dayRing(pct,num,cls){
 const r=26,c=2*Math.PI*r;
 return `<svg class="ws-ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="ws-track" cx="32" cy="32" r="${r}" fill="none" stroke-width="6"/>${pct>0?`<circle class="ws-fill" cx="32" cy="32" r="${r}" fill="none" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(c*Math.min(pct,100)/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>`:''}<text x="32" y="39.5" text-anchor="middle">${num}</text></svg>`;
}
// Week strip: the selected day's week; each day's ring fills with the share of that day's habits and
// tasks fully done. Tap a day to open it; swipe the strip sideways for the previous/next week.
function weekStrip(k){
 const today=todayKey(),dow=parseDate(k).getDay(),start=addDays(k,-(state.settings.weekStartsMonday?(dow+6)%7:dow));
 let out='';
 for(let i=0;i<7;i++){
  const key=addDays(start,i),d=parseDate(key),fut=key>today;
  let pct=0,label='';
  if(!fut){const os=metrics(key,key).os;pct=os.length?os.filter(occDone).length/os.length*100:0;label=os.length?`, ${os.filter(occDone).length} of ${os.length} done`:', nothing scheduled'}
  out+=`<button type="button" class="ws-day${key===k?' on':''}${key===today?' today':''}${fut?' fut':''}${!fut&&pct>=100?' full':''}" data-date="${key}" aria-label="${esc(fmtDate(key))}${label}"${key===k?' aria-current="date"':''}><small>${WEEKDAYS[d.getDay()][0]}</small>${dayRing(pct,d.getDate())}</button>`;
 }
 return `<div class="ws" role="group" aria-label="Week">${out}</div>`;
}
// Day stats (B3): a big "done" count with a thick progress bar, then XP / Balance / Time.
function dayStatsCard(k,m){
 const os=m.os,total=os.length,done=os.filter(occDone).length,fut=k>todayKey(),all=total>0&&done===total;
 const sub=!total?'Nothing scheduled':fut?'Planned':all?(k===todayKey()?'All done for today':'All done'):`${total-done} to go`;
 const sc=balanceScore(m.cs);
 const time=m.planned?`${fmtMShort(m.actual)}<small>/${fmtMShort(m.planned)}</small>`:(m.actual?fmtMShort(m.actual):'–');
 return `<div class="panel day-stats${all?' all-done':''}"><div class="ds-hero"><div class="ds-count"><b>${total?`${done}/${total}`:'0'}</b><span>done</span></div><div class="ds-right"><div class="ds-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}" aria-label="${done} of ${total} done"><span style="width:${total?(done/total*100).toFixed(1):0}%"></span></div><div class="ds-meta"><b>${all?iconSvg('tick'):''}${total?Math.round(done/total*100):0}%</b><span>${sub}</span></div></div></div><div class="ds-strip"><div><span class="tri-lab">XP</span><b>${fmtXp(periodXp(k,k))}</b></div><div><span class="tri-lab">Balance</span><b>${sc===null?'–':`${sc}<small>/100</small>`}</b></div><div><span class="tri-lab">Time</span><b>${time}</b></div></div></div>`;
}
function rowXpHtml(o){
 const x=o.completion;
 if(x)return `<span class="lr-xp got" title="${esc(fmtXp(x.finalXp))} XP earned">+${fmtXp(x.finalXp)}</span>`;
 const p=scoreFor(o.habit,o.date,o.habit.duration||0),w=Math.abs(p.multiplier-1)>0.005,base=Number(o.habit.baseXp||0);
 const title=w?`${fmtXp(base)} XP × ${p.multiplier.toFixed(2)} dynamic weighting right now`:`${fmtXp(base)} XP`;
 const up=p.multiplier>1;
 return `<span class="lr-xp${w?(up?' boost':' cut'):''}" title="${esc(title)}">${w?`<span class="wt-arrow" aria-label="${up?'Boosted':'Reduced'} by dynamic weighting">${iconSvg(up?'up':'down')}</span>`:''}${fmtXp(w?p.finalXp:base)}</span>`;
}
function checklistRow(o,opts){
 const x=o.completion,c=cat(o.habit.categoryId),col=esc(c?.colour||'#94a3b8'),name=o.habit.name;
 const st=x?(Number(x.ratio)>=1?'done':'partial'):'pending',fut=o.date>todayKey(),ref=`${esc(o.id)}|${esc(o.date)}`;
 const label=st==='done'?`Mark ${name} not done`:st==='partial'?`${name} is ${Math.round(x.ratio*100)}% done: edit`:Number(o.habit.duration)>0?`Complete ${name} (enter the time)`:`Mark ${name} done`;
 const inner=st==='done'?`<span class="ck-in done">${iconSvg('tick')}</span>`:st==='partial'?`<span class="ck-in partial" style="--p:${clamp(Number(x.ratio)*100,0,100).toFixed(0)}%"></span>`:'<span class="ck-in"></span>';
 const check=`<button type="button" class="ck" data-quick-toggle="${ref}" aria-label="${esc(label)}"${fut?' disabled title="You can complete this on the day"':''}>${inner}</button>`;
 const meta=[o.schedule.time||'',o.habit.duration?`${o.habit.duration} min`:'',c?.name||''].filter(Boolean).map(esc).join(' · ')+(st==='partial'?` · ${Math.round(x.ratio*100)}%`:'')+(o.habit.isTask?' <span class="tsk">Task</span>':'');
 const more=opts.menu?`<button type="button" class="lr-more" data-row-menu="${ref}" aria-label="More options for ${esc(name)}" aria-haspopup="menu">${iconSvg('more')}</button>`:'';
 const j=justDone.get(o.id),jdAttr=j&&st==='done'?` data-jd="${esc(o.id)}"`:'',jdCls=j&&st==='done'?` just-done${Date.now()-j.t<700?' anim':''}`:'';
 return `<div class="lr ${st}${jdCls}"${jdAttr}>${check}<button type="button" class="lr-body" data-complete="${esc(o.id)}" data-date2="${esc(o.date)}" aria-label="${esc(name)}: ${x?'edit completion':'complete with details'}"><span class="cat-ic" style="--c:${col}">${habitIconSvg(o.habit)}</span><span class="lr-main"><b><span class="nm">${esc(name)}</span></b><small>${meta}</small></span>${rowXpHtml(o)}</button>${more}</div>`;
}
// The habits & tasks checklist, used by both the Day tab (with ⋯ menus) and the Dashboard. Still to do
// comes first in time order (untimed last); finished items fold into "Done" at the bottom.
function checklist(os,opts={}){
 if(!os.length)return `<div class="empty">${esc(opts.empty||'Nothing scheduled for this day.')}</div>`;
 const t=o=>o.schedule.time||'99:99',byTime=(a,b)=>t(a).localeCompare(t(b))||a.habit.name.localeCompare(b.habit.name);
 const jd=o=>justDone.has(o.id)&&occDone(o);
 const open=os.filter(o=>!occDone(o)||jd(o)).sort(byTime),done=os.filter(o=>occDone(o)&&!jd(o)).sort(byTime);
 const key=opts.doneKey||'done',folded=dashUi.collapsed.includes(key);
 const row=o=>checklistRow(o,opts);
 const allDone=!open.some(o=>!occDone(o))?`<div class="lr-alldone">${iconSvg('tick')}<span>Everything's done.</span></div>`:'';
 const doneHtml=done.length?`<button type="button" class="done-sep${folded?' folded':''}" data-dash-collapse="${key}" aria-expanded="${!folded}">${iconSvg('chev')}Done · ${done.length}</button>${folded?'':done.map(row).join('')}`:'';
 return `<div class="checklist">${open.map(row).join('')}${allDone}${doneHtml}</div>`;
}
function dayListPanel(k,os,title='Habits &amp; tasks'){
 const done=os.filter(occDone).length,fut=k>todayKey();
 return `<div class="panel day-list"><div class="panel-head lh"><h3>${title}</h3>${os.length?`<span class="lh-count">${done} of ${os.length} done</span>`:''}<span class="grow"></span><button class="pill-btn add-btn" data-add-menu="${k}" aria-haspopup="menu">${iconSvg('plus')}Add</button></div>${fut&&os.length?'<p class="muted small lh-note">Planning ahead: you can tick these off on the day.</p>':''}${checklist(os,{menu:true,doneKey:'done:day'})}</div>`;
}
// Catch up (O2): one row per habit, its missed dates as chips. Tap a date for what to do with it.
function catchupSection(){
 const pool=catchupPool();
 if(!pool.length)return '';
 const groups=new Map();
 for(const o of pool){if(!groups.has(o.habit.id))groups.set(o.habit.id,[]);groups.get(o.habit.id).push(o)}
 const windowDays=Math.max(1,Math.round(Number(state.settings.catchupWindowDays)||7)),maxPer=Math.max(1,Math.round(Number(state.settings.catchupMaxPerHabit)||2));
 return dashSection('catchup','Catch up',{summary:`${pool.length} missed`,actions:`<span class="od-count">${pool.length} missed</span><span class="grow"></span>`,cls:'catchup'},()=>{
  const rows=[...groups.values()].map(list=>{const h=list[0].habit,c=cat(h.categoryId);return `<div class="od-row" role="button" tabindex="0" data-catchup-menu="${esc(list[0].id)}" aria-haspopup="menu" aria-label="${esc(h.name)}: missed ${list.map(o=>esc(fmtDate(o.date))).join(', ')}"><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span><div class="lr-main"><b>${esc(h.name)}</b><div class="d-chips">${list.map(o=>`<button type="button" class="d-chip" data-catchup-menu="${esc(o.id)}" tabindex="-1" aria-hidden="true">${shortDay(o.date)}</button>`).join('')}</div></div><span class="od-go">${iconSvg('more')}</span></div>`}).join('');
  return `${rows}<p class="muted small od-foot">Missed in the last ${windowDays} day${windowDays===1?'':'s'} (up to ${maxPer} per habit). Tap one to catch up.</p>`;
 });
}
/* Popover menus (row ⋯, Add, catch-up dates). One at a time; closed by any outside tap, Escape or a redraw. */
function closePopover(){const p=$('popover');if(p)p.remove()}
let popAnchor=null;
function openPopover(anchor,title,items,extra=''){
 closePopover();popAnchor=anchor;
 const html=`<div class="popover" id="popover" role="menu" aria-label="${esc(title)}"><div class="pop-t">${esc(title)}</div>${extra}${items.map(it=>`<button type="button" role="menuitem" class="pop-i${it.cls?' '+it.cls:''}" ${it.attr}>${iconSvg(it.icon)}<span>${esc(it.label)}</span></button>`).join('')}</div>`;
 document.body.insertAdjacentHTML('beforeend',html);
 const p=$('popover'),r=anchor.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;
 const left=Math.max(8,Math.min(r.right-w,innerWidth-w-8));
 const below=r.bottom+6+h<innerHeight-76;
 p.style.left=`${left+scrollX}px`;p.style.top=`${(below?r.bottom+6:r.top-h-6)+scrollY}px`;
 p.querySelector('button')?.focus({preventScroll:true});
}
function rowMenu(anchor,oid,date){
 const o=occurrences(date,date).find(x=>x.id===oid);if(!o)return;
 const items=o.date>todayKey()&&!o.completion?[]:[{icon:o.completion?'edit':'check',label:o.completion?'Edit completion':'Complete with details',attr:`data-complete="${esc(o.id)}" data-date2="${esc(o.date)}"`}];
 if(!o.completion)items.push({icon:'calplus',label:'Remove from this day…',attr:`data-remove-day="${esc(o.id)}|${esc(o.date)}"`});
 items.push({icon:o.habit.isTask?'todo':'list',label:o.habit.isTask?'Edit task':'Edit habit',attr:o.habit.isTask?`data-edit-t="${esc(o.habit.id)}"`:`data-edit-h="${esc(o.habit.id)}"`});
 openPopover(anchor,o.habit.name,items);
}
function catchupMenu(anchor,oid){
 const pool=catchupPool(),o=pool.find(x=>x.id===oid);if(!o)return;
 const list=pool.filter(x=>x.habit.id===o.habit.id);
 const dates=list.length>1?`<div class="pop-dates" role="group" aria-label="Missed day">${list.map(x=>`<button type="button" class="d-chip${x.id===o.id?' on':''}" data-pop-catchup="${esc(x.id)}" aria-pressed="${x.id===o.id}">${shortDay(x.date)}</button>`).join('')}</div>`:'';
 const items=[
  {icon:'check',label:`Mark done for ${shortDay(o.date)}`,attr:`data-catchup="${esc(o.id)}"`},
  {icon:'calplus',label:'Do it today instead',attr:`data-add-catchup="${esc(o.id)}"`},
  {icon:'x',label:list.length>1?`Dismiss ${shortDay(o.date)}`:'Dismiss',attr:`data-dismiss-catchup="${esc(o.id)}"`,cls:'dim'}];
 if(list.length>1)items.push({icon:'x',label:`Dismiss all ${list.length}`,attr:`data-dismiss-habit-catchups="${esc(list.map(x=>x.id).join(','))}"`,cls:'dim sep'});
 openPopover(anchor,o.habit.name,items,dates);
}
// The circle: an untimed habit/task completes in one tap; a timed one opens the completion box so
// the actual time can be entered. A done item is marked not done again in one tap. Undo restores
// exactly what was there before.
function quickToggle(oid,date){
 const o=occurrences(date,date).find(x=>x.id===oid);if(!o)return;
 if(o.date>todayKey())return;
 if(o.completion&&Number(o.completion.ratio)<1){completionModal(o);return}
 if(!o.completion&&Number(o.habit.duration)>0){completionModal(o);return}
 const before=state.completions.slice();
 if(o.completion){justDone.delete(o.id);revertCompletion(o);offerUndo(`${o.habit.name} marked not done.`,()=>{state.completions=before})}
 else{completeOccurrence(o,o.habit.duration||0,'',todayKey(),'SCHEDULED');markJustDone(o.id);rewardFeedback();offerUndo(`${o.habit.name} done.`,()=>{state.completions=before;justDone.delete(o.id)})}
 render();
 if(!o.completion)maybeAskTodoLink(o.habit);
}
/* ---------------- Habits tab (v2.19): Habits / Tasks / Categories switcher ---------------- */
function habitsTabView(){
 const tab=['habits','tasks','categories'].includes(dashUi.habitsTab)?dashUi.habitsTab:'habits';
 const counts={habits:activeHabits().length,tasks:activeTasks().length,categories:activeCategories().length};
 const seg=[['habits','Habits'],['tasks','Tasks'],['categories','Categories']].map(([k,l])=>`<button type="button" role="tab" class="${k===tab?'on':''}" aria-selected="${k===tab}" data-habits-tab="${k}">${l}<small>${counts[k]}</small></button>`).join('');
 const body=tab==='tasks'?tasksListPanel():tab==='categories'?categoriesPanel():habitsListPanel();
 return `<section class="page habits-page"><div class="hh"><h2>Habits</h2><span class="grow"></span><button class="new-btn" data-new-menu aria-haspopup="menu">${iconSvg('plus')}New</button></div><div class="seg4" role="tablist" aria-label="Show">${seg}</div>${body}</section>`;
}
function scheduleSummary(hid){const ss=schedulesFor(hid);if(!ss.length)return 'No schedule yet';return ss.map(s=>scheduleText(s).replace(' at ',' · ')).join(' · ')}
function itemMeta(h,withCat){const c=cat(h.categoryId);return [h.duration?`${Number(h.duration)} min`:'Untimed',`${fmtXp(Number(h.baseXp||0))} XP`,withCat&&c?c.name:''].filter(Boolean).map(esc).join(' · ')}
function streakFlame(h){if(!h.streakEnabled)return '';const s=habitStreak(h.id);return `<span class="fl-b${s.current?'':' off'}" title="Current streak ${s.current} · best ${s.longest}">${iconSvg('flame')}${s.current}</span>`}
function habitListRow(h){
 const c=cat(h.categoryId);
 return `<div class="hr${h.active?'':' paused'}" role="button" tabindex="0" data-hp-open="${esc(h.id)}" aria-label="${esc(h.name)}: open"><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span><div class="lr-main"><b>${esc(h.name)}</b><small>${esc(scheduleSummary(h.id))}</small><small class="m2">${itemMeta(h,false)}</small></div>${h.active?streakFlame(h):'<span class="paused-tag">Paused</span>'}<button type="button" class="lr-more" data-habit-menu="${esc(h.id)}" aria-label="More options for ${esc(h.name)}" aria-haspopup="menu">${iconSvg('more')}</button></div>`;
}
function listSearch(placeholder,n){return n>8?`<label class="search sm">${iconSvg('search')}<input type="search" data-list-search placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off"></label>`:''}
// H2: habits grouped under their category, in category order. Paused habits fold away at the end.
function groupByCategory(list,rowFn){
 const order=[...activeCategories(),...state.categories.filter(c=>!c.active)];
 const groups=order.map(c=>[c,list.filter(h=>h.categoryId===c.id)]).filter(([,hs])=>hs.length);
 const orphans=list.filter(h=>!order.some(c=>c.id===h.categoryId));
 if(orphans.length)groups.push([{id:'',name:'No category',colour:'#94a3b8'},orphans]);
 return groups.map(([c,hs])=>`<div class="grp" data-grp><div class="grp-h"><i style="background:${esc(c.colour)}"></i>${esc(c.name)}<small>${hs.length}</small></div>${hs.map(rowFn).join('')}</div>`).join('');
}
function habitsListPanel(){
 const all=state.habits.filter(h=>!h.isTask),act=all.filter(h=>h.active),paused=all.filter(h=>!h.active);
 if(!all.length)return `<div class="panel tight"><div class="empty">No habits yet. Tap <b>+ New</b> to create your first one.</div></div>`;
 const grp=groupByCategory(act,habitListRow);
 const shown=dashUi.collapsed.includes('paused:shown');
 const pausedHtml=paused.length?`<button type="button" class="done-sep${shown?'':' folded'}" data-dash-collapse="paused:shown" aria-expanded="${shown}">${iconSvg('chev')}Paused · ${paused.length}</button>${shown?`<div class="grp" data-grp>${paused.map(habitListRow).join('')}</div>`:''}`:'';
 return `<div class="panel tight hlist">${listSearch('Search habits',all.length)}${grp||'<div class="empty">All your habits are paused.</div>'}${pausedHtml}</div>`;
}
// Tasks: same rows; the second line says where each task stands. The calendar button adds it to today.
function taskStatus(h){
 const today=todayKey();
 const ovs=state.overrides.filter(o=>o.habitId===h.id&&o.type==='ONE_OFF'&&!o.cancelled).map(o=>o.date).sort();
 const done=state.completions.filter(c=>c.habitId===h.id&&c.completionKind!=='PENALTY'&&Number(c.ratio)>0).map(c=>c.date).sort();
 const upcoming=ovs.filter(d=>d>=today&&!done.includes(d));
 if(upcoming.length)return upcoming[0]===today?'On today':`On ${shortDate(upcoming[0])}`;
 if(done.length)return `Done ${shortDate(done[done.length-1])}`;
 if(ovs.length)return `Missed ${shortDate(ovs[ovs.length-1])}`;
 return 'Not on a day yet';
}
function taskListRow(h){
 const c=cat(h.categoryId);const withCat=false;
 return `<div class="hr${h.active?'':' paused'}" role="button" tabindex="0" data-edit-t="${esc(h.id)}" aria-label="${esc(h.name)}: edit"><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span><div class="lr-main"><b>${esc(h.name)}</b><small>${esc(taskStatus(h))}</small><small class="m2">${itemMeta(h,withCat)}</small></div><button type="button" class="today-btn" data-task-today="${esc(h.id)}" aria-label="Add ${esc(h.name)} to today" title="Add to today">${iconSvg('calplus')}</button><button type="button" class="lr-more" data-task-menu="${esc(h.id)}" aria-label="More options for ${esc(h.name)}" aria-haspopup="menu">${iconSvg('more')}</button></div>`;
}
function tasksListPanel(){
 const list=state.habits.filter(h=>h.isTask&&h.active);
 if(!list.length)return `<div class="panel tight"><div class="empty">No tasks yet. Tap <b>+ New</b>, or add one straight from a day or your To-do list.</div></div>`;
 return `<div class="panel tight hlist">${listSearch('Search tasks',list.length)}${groupByCategory(list,taskListRow)}</div>`;
}
// C2: a ring of the targets, then one row per category.
function categoriesPanel(){
 const cs=activeCategories();
 if(!cs.length)return `<div class="panel tight"><div class="empty">No categories yet. Tap <b>+ New</b> to add one.</div></div>`;
 const r=40,circ=2*Math.PI*r,total=cs.reduce((n,c)=>n+Math.max(0,Number(c.target)||0),0)||1;let acc=0;
 const segs=cs.map(c=>{const len=circ*Math.max(0,Number(c.target)||0)/total,gap=cs.length>1?1.5:0;const el=`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${esc(c.colour)}" stroke-width="14" stroke-dasharray="${Math.max(0,len-gap).toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 50 50)"/>`;acc+=len;return el}).join('');
 const uses=new Map();for(const h of state.habits)if(h.active)uses.set(h.categoryId,(uses.get(h.categoryId)||0)+1);
 const rows=cs.map(c=>{const n=uses.get(c.id)||0;return `<div class="hr" role="button" tabindex="0" data-edit-c="${esc(c.id)}" aria-label="${esc(c.name)}, target ${c.target}%: edit"><span class="cat-ic" style="--c:${esc(c.colour)}">${iconSvg(resolveCategoryIconId(c))}</span><div class="lr-main"><b>${esc(c.name)}</b><small>${n} habit${n===1?'':'s'} or task${n===1?'':'s'}</small></div><b class="tgt">${fmtPct(c.target)}</b><span class="chev-r">${iconSvg('right')}</span></div>`}).join('');
 return `<div class="panel tight"><div class="donut-row"><svg class="cat-donut" viewBox="0 0 100 100" role="img" aria-label="Category targets">${segs}<text x="50" y="49" text-anchor="middle" class="dt1">${cs.length}</text><text x="50" y="61" text-anchor="middle" class="dt2">AREAS</text></svg><p class="muted small">How you want your time and effort to split. Targets always add up to 100%${state.settings.autoEqual?'; Auto Equal Balance is on, so they\'re shared equally':''}.</p></div>${rows}</div>`;
}
function fmtPct(v){const r=Math.round(Number(v||0)*10)/10;return `${Number.isInteger(r)?r:r.toFixed(1)}%`}
/* ---- Habit page: stats, schedules and streak settings in one sheet ---- */
function habitPage(hid,focus){
 const h=habit(hid);if(!h)return;
 const c=cat(h.categoryId),k=todayKey(),st=habitStreak(h.id);
 const os=occurrences(addDays(k,-29),k,h.id).filter(o=>o.date<k||o.completion),done=os.filter(occDone).length;
 const rate=os.length?`${Math.round(done/os.length*100)}%`:'–';
 const icon=`<span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span>`;
 const sub=[c?.name,h.duration?`${Number(h.duration)} min`:'Untimed',`${fmtXp(Number(h.baseXp||0))} XP`].filter(Boolean).map(esc).join(' · ')+(h.active?'':' · Paused');
 const scheds=schedulesFor(h.id).map(s=>`<button type="button" class="srow" data-edit-s="${esc(s.id)}">${iconSvg('repeat')}<span class="lr-main"><b>${esc(scheduleText(s))}</b><small>${esc(`Since ${shortDate(s.start)}${s.end?` · until ${shortDate(s.end)}`:''}`)}</small></span><span class="chev-r">${iconSvg('right')}</span></button>`).join('')||'<p class="muted small hp-none">Not scheduled yet. It only appears on days you add it to.</p>';
 const order=state.settings.weekStartsMonday?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6],names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const ex=h.streakExemptDays||[];
 const streakBody=h.streakEnabled?`<div class="dsub">Days that never break it</div><div class="wds">${order.map(i=>`<button type="button" class="wd${ex.includes(i)?' on':''}" data-hp-exempt-day="${h.id}|${i}" aria-pressed="${ex.includes(i)}" aria-label="${names[i]}">${names[i][0]}</button>`).join('')}</div><div class="chips2">${(h.streakExemptDates||[]).slice().sort().map(d=>`<span class="d-chip">${esc(shortDate(d))}<button type="button" data-del-streak-date="${h.id}|${d}" aria-label="Remove ${esc(fmtDate(d))}">${iconSvg('x')}</button></span>`).join('')}<span class="add-date"><input type="date" id="streak-exempt-date" aria-label="Date that never breaks the streak"><button type="button" class="add-chip" data-add-streak-date="${h.id}">${iconSvg('plus')}Date</button></span></div>`:'';
 sheet(h.name,`${sheetHead(h.name,sub,icon)}<div class="dstats"><div><b>${iconSvg('flame','hi fl')}${st.current}</b><span>Streak</span></div><div><b>${st.longest}</b><span>Best</span></div><div><b>${rate}</b><span>Last 30 days</span></div></div>
<div class="dsec" id="hp-sched"><div class="dsec-h">Schedule<span class="grow"></span><button type="button" class="link" data-add-s="${h.id}">${iconSvg('plus')}Add</button></div>${scheds}</div>
<div class="dsec" id="hp-streak"><label class="dsec-h tg-row">Streak<span class="grow"></span><input type="checkbox" class="sw-in" data-hp-streak="${h.id}" ${h.streakEnabled?'checked':''} aria-label="Track a streak for this habit"></label>${streakBody}</div>
<div class="dfoot"><button type="button" class="btn primary bigbtn" data-edit-h="${h.id}">${iconSvg('edit')}Edit details</button><span class="grow"></span><button type="button" class="link-dim2" data-hp-pause="${h.id}">${h.active?'Pause':'Resume'}</button><button type="button" class="link-danger" data-del-h="${h.id}">Delete</button></div>`);
 if(focus){const el=$(focus);if(el)el.scrollIntoView({block:'nearest'})}
}
function scheduleManager(hid){habitPage(hid,'hp-sched')}
function streakSettingsModal(hid){habitPage(hid,'hp-streak')}
/* ---- Schedule sheet ---- */
const SCHED_TYPES=[['DAILY','Daily'],['WEEKLY','Some days'],['EVERY_X_DAYS','Every X days'],['EVERY_X_WEEKS','Every X weeks'],['MONTHLY','Monthly'],['SPECIFIC_DATE','Once']];
function scheduleForm(hid,s=null){
 const h=habit(hid);if(!h)return;
 const type=s?.type||'DAILY',order=state.settings.weekStartsMonday?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6],names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 const days=s?.days||[];
 const title=`${s?'Edit schedule':'New schedule'} · ${h.name}`;
 // Opened from the habit's page? Then saving or deleting returns there; otherwise (e.g. straight after
 // creating a habit from To-do) the sheet simply closes.
 const m=$('modal'),back=!m.classList.contains('hidden')&&m.querySelector('.modal-box')?.getAttribute('aria-label')===h.name;
 sheet(title,`${sheetHead(s?'Edit schedule':'New schedule',esc(h.name))}<form id="sched-form" class="item-form"><input type="hidden" name="id" value="${s?esc(s.id):''}"><input type="hidden" name="habitId" value="${esc(hid)}"><input type="hidden" name="back" value="${back?'1':''}">
<div class="fld"><span class="fl">Repeats</span><div class="seg6" role="radiogroup" aria-label="Repeats">${SCHED_TYPES.map(([v,l])=>`<label><input type="radio" name="type" value="${v}" ${v===type?'checked':''}><span>${l}</span></label>`).join('')}</div></div>
<div class="fld" data-sf="interval"><span class="fl">Every</span><div class="every"><div class="stp-s"><button type="button" data-num-step="interval:-1" aria-label="Fewer">${iconSvg('minus')}</button><input type="number" name="interval" min="1" step="1" value="${esc(s?.interval||2)}" aria-label="Interval"><button type="button" data-num-step="interval:1" aria-label="More">${iconSvg('plus')}</button></div><span class="every-u" id="sf-unit">days</span></div></div>
<div class="fld" data-sf="days"><span class="fl">On</span><div class="wds big">${order.map(i=>`<label class="wd"><input type="checkbox" name="days" value="${i}" ${days.includes(i)?'checked':''} aria-label="${names[i]}"><span>${names[i][0]}</span></label>`).join('')}</div></div>
<div class="fld" data-sf="dom"><label class="fld-l"><span class="fl">On day of the month</span><input type="number" name="dayOfMonth" min="1" max="31" value="${esc(s?.dayOfMonth||1)}" class="plain-num"></label></div>
<div class="fld" data-sf="date"><label class="fld-l"><span class="fl">Date</span><input type="date" name="specificDate" value="${esc(s?.specificDate||todayKey())}"></label></div>
<div class="fld two"><label class="fld-l"><span class="fl">Time <small>optional</small></span><input type="time" name="time" value="${esc(s?.time||'')}"></label><label class="fld-l" data-sf="start"><span class="fl">From</span><input type="date" name="start" required value="${esc(s?.start||todayKey())}"></label></div>
<div class="fld" data-sf="end"><label class="fld-l"><span class="fl">Until <small>optional</small></span><input type="date" name="end" value="${esc(s?.end||'')}"></label></div>
<div class="sum-line" id="sf-sum" aria-live="polite"></div>
${s?`<div class="sh-actions"><button type="button" class="link-danger" data-del-s="${esc(s.id)}">Delete schedule</button><button class="btn primary bigbtn">Save</button></div>`:'<button class="btn primary bigbtn full">Add schedule</button>'}</form>`);
 updateSchedSheet();
}
function updateSchedSheet(){
 const f=$('sched-form');if(!f)return;
 const t=f.querySelector('[name=type]:checked')?.value||'DAILY';
 const show=(k,v)=>f.querySelectorAll(`[data-sf="${k}"]`).forEach(e=>e.hidden=!v);
 show('interval',['EVERY_X_DAYS','EVERY_X_WEEKS','MONTHLY'].includes(t));show('days',['WEEKLY','EVERY_X_WEEKS'].includes(t));show('dom',t==='MONTHLY');show('date',t==='SPECIFIC_DATE');show('start',t!=='SPECIFIC_DATE');show('end',t!=='SPECIFIC_DATE');
 const u=$('sf-unit');if(u)u.textContent=t==='EVERY_X_WEEKS'?'weeks':t==='MONTHLY'?'months':'days';
 const v=n=>f.querySelector(`[name=${n}]`)?.value||'';
 const tmp={type:t,interval:Number(v('interval'))||1,days:[...f.querySelectorAll('[name=days]:checked')].map(x=>Number(x.value)),dayOfMonth:Number(v('dayOfMonth'))||1,specificDate:v('specificDate'),time:v('time')};
 let txt=(t==='WEEKLY'||t==='EVERY_X_WEEKS')&&!tmp.days.length?'Pick at least one day':scheduleText(tmp);
 if(t!=='SPECIFIC_DATE'&&v('start'))txt+=`, from ${shortDate(v('start'))}`;
 if(t!=='SPECIFIC_DATE'&&v('end'))txt+=` until ${shortDate(v('end'))}`;
 const sum=$('sf-sum');if(sum)sum.innerHTML=`${iconSvg('repeat')}<span>${esc(txt)}</span>`;
}
/* ---- Category sheet ---- */
const CAT_SWATCHES=['#2563eb','#7c3aed','#db2777','#dc2626','#ea580c','#d97706','#65a30d','#059669','#0891b2','#64748b'];
function catPreviewText(id,target){
 const cs=activeCategories(),others=cs.filter(c=>c.id!==id);
 if(state.settings.autoEqual){const v=100/(others.length+(cs.some(c=>c.id===id)?1:1));return `Auto Equal Balance is on, so every category gets ${fmtPct(v)}.`}
 if(!others.length)return 'This is your only category, so it gets 100%.';
 const t=clamp(Number(target)||0,0,100),remain=100-t,prev=others.reduce((n,c)=>n+Number(c.target||0),0);
 return 'Others become: '+others.map(c=>`${esc(c.name)} ${fmtPct(prev>0?Number(c.target||0)/prev*remain:remain/others.length)}`).join(' · ');
}
function categoryForm(c=null){
 const is=!!c,auto=!!state.settings.autoEqual,target=c?.target??(auto?100/(activeCategories().length+1):10),col=c?.colour||CAT_SWATCHES.find(x=>!activeCategories().some(k=>k.colour===x))||'#2563eb';
 const uses=c?state.habits.filter(h=>h.active&&h.categoryId===c.id).length:0;
 const icon=is?`<span class="cat-ic" style="--c:${esc(col)}">${iconSvg(resolveCategoryIconId(c))}</span>`:'';
 const sw=[...new Set([...CAT_SWATCHES,col])].map(x=>`<button type="button" class="swc${x.toLowerCase()===col.toLowerCase()?' on':''}" style="background:${esc(x)}" data-swatch="${esc(x)}" aria-label="Colour ${esc(x)}" aria-pressed="${x.toLowerCase()===col.toLowerCase()}"></button>`).join('');
 sheet(is?c.name:'New category',`${sheetHead(is?c.name:'New category',is?`${uses} habit${uses===1?'':'s'} or task${uses===1?'':'s'}${c.description?' · '+esc(c.description):''}`:'',icon)}<form id="cat-form" class="item-form"><input type="hidden" name="id" value="${is?esc(c.id):''}"><input type="hidden" name="colour" value="${esc(col)}">
${is?'':`<input class="name-in" required name="name" placeholder="Name the category" aria-label="Name" autocomplete="off">`}
<div class="fld"><span class="fl">Target</span><div class="tval"><b id="cf-tval">${fmtPct(target)}</b></div><input type="range" class="trange" name="target" min="0" max="100" step="any" value="${esc(target)}" aria-label="Target percentage" ${auto?'disabled':''}><p class="muted small cf-prev" id="cf-prev">${catPreviewText(c?.id||'',target)}</p>${auto?`<input type="hidden" name="target" value="${esc(target)}">`:''}</div>
<div class="fld"><span class="fl">Colour</span><div class="swrow">${sw}<label class="swc custom" title="Any colour"><input type="color" data-swatch-custom value="${esc(col)}" aria-label="Pick any colour">+</label></div></div>
<div class="opt-row tg"><label class="tg-l"><span><b>Dynamic weighting</b><small>Adjust XP for this area to keep you balanced</small></span><input type="checkbox" class="sw-in" name="dynamic" ${c?.dynamic!==false?'checked':''}></label></div>
<details class="more-d"${is?'':' open'}><summary>${is?'Name, icon &amp; description':'Icon &amp; description'}</summary>${is?`<label class="fld-l"><span class="fl">Name</span><input class="plain-in" required name="name" value="${esc(c.name)}" autocomplete="off"></label>`:''}${iconPickerField(c?.icon)}<label class="fld-l full"><span class="fl">Description <small>optional</small></span><textarea name="description" rows="2">${esc(c?.description||'')}</textarea></label></details>
${is?`<div class="sh-actions"><button type="button" class="link-danger" data-del-c="${esc(c.id)}">Delete category</button><button class="btn primary bigbtn">Save</button></div>`:'<button class="btn primary bigbtn full">Create category</button>'}</form>`);
}
function addTaskToDaySheet(hid){
 const h=habit(hid);if(!h)return;
 sheet(`Add ${h.name} to a day`,`${sheetHead(`Add to a day`,esc(h.name))}<div class="fld two"><label class="fld-l"><span class="fl">Day</span><input type="date" id="tdd-date" value="${todayKey()}"></label><label class="fld-l"><span class="fl">Time <small>optional</small></span><input type="time" id="tdd-time"></label></div><button type="button" class="btn primary bigbtn full" data-task-day-save="${esc(hid)}">Add to day</button>`);
}

/* ---------------- Completion reward (v2.20) ----------------
   Completing something ticks its circle, strikes its name through and plays a short "blink" (plus a
   tiny vibration on phones). The row stays where it is for as long as Undo is offered, then fades
   away and settles into "Done". */
const UNDO_MS=8000;
const justDone=new Map(); // occurrence id -> {t: when completed, until: when it settles into Done}
let jdTimer=null,audioCtx=null;
function markJustDone(oid){const now=Date.now();justDone.set(oid,{t:now,until:now+UNDO_MS});scheduleJustDone()}
function scheduleJustDone(){clearTimeout(jdTimer);if(!justDone.size)return;const next=Math.min(...[...justDone.values()].map(v=>v.until));jdTimer=setTimeout(settleJustDone,Math.max(0,next-Date.now()))}
function settleJustDone(){
 const now=Date.now(),due=[...justDone].filter(([,v])=>v.until<=now+30).map(([k])=>k);
 if(!due.length){scheduleJustDone();return}
 const rows=[...document.querySelectorAll('.lr[data-jd]')].filter(r=>due.includes(r.dataset.jd));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!reduce)rows.forEach(r=>{r.style.height=r.offsetHeight+'px';void r.offsetHeight;r.classList.add('leaving')});
 setTimeout(()=>{due.forEach(id=>justDone.delete(id));if(rows.length)render();scheduleJustDone()},rows.length&&!reduce?420:0);
}
function playBlink(){
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  const ctx=audioCtx;if(ctx.state==='suspended')ctx.resume();
  const t=ctx.currentTime;
  const tone=(f,at,dur,vol)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+at);g.gain.setValueAtTime(0.0001,t+at);g.gain.exponentialRampToValueAtTime(vol,t+at+0.008);g.gain.exponentialRampToValueAtTime(0.0001,t+at+dur);o.connect(g);g.connect(ctx.destination);o.start(t+at);o.stop(t+at+dur+0.03)};
  tone(1046.5,0,0.16,0.16);tone(1568,0.065,0.24,0.12);
 }catch{}
}
function rewardFeedback(){if(dashUi.sound===false)return;playBlink();try{if(navigator.vibrate)navigator.vibrate(12)}catch{}}
function feedbackPanel(){return `<div class="panel"><div class="opt-row tg"><label class="tg-l"><span><b>Sound &amp; vibration on completion</b><small>A short "blink" (and a tiny buzz on phones) when you tick something off. Set separately on each device.</small></span><input type="checkbox" class="sw-in" data-sound-toggle ${dashUi.sound===false?'':'checked'}></label></div></div>`}
/* ---------------- Analytics (v2.21): one report, folding sections ---------------- */
const AN_RANGES=[['week','Week'],['last7','7 days'],['month','Month'],['last28','28 days'],['year','Year'],['last365','12 months'],['overall','All time']];
const AN_FOLDED_BY_DEFAULT=['an:habits','an:consistency','an:balance','an:time','an:records'];
function anRange(){const r=state.analytics.range;return AN_RANGES.some(([k])=>k===r)?r:'last28'}
// The period's real span (never past today) and the matching stretch just before it.
function anBounds(range){
 const k=todayKey();
 if(range==='overall'){const b=periodBounds('overall',k);return {start:b.start,end:k,prev:null}}
 const b=periodBounds(range,k),end=b.end<k?b.end:k,n=daysBetween(b.start,end);
 const pb=periodBounds(range,addDays(b.start,-1)),pn=addDays(pb.start,n);
 return {start:b.start,end,prev:{start:pb.start,end:pn<pb.end?pn:pb.end}};
}
// Buckets for the trend chart: days for short periods, weeks for a few months, months beyond that.
function anBuckets(start,end){
 const days=daysBetween(start,end)+1,out=[];
 if(days<=35){for(let k=start;k<=end;k=addDays(k,1)){const d=parseDate(k);out.push({start:k,end:k,label:`${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`,short:String(d.getDate())})}return {unit:'day',list:out}}
 if(days<=190){let k=start;while(k<=end){const e=addDays(k,6)<end?addDays(k,6):end,d=parseDate(k);out.push({start:k,end:e,label:`w/c ${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`,short:`${d.getDate()}/${d.getMonth()+1}`});k=addDays(e,1)}return {unit:'week',list:out}}
 let d=parseDate(start);while(dateKey(d)<=end){const ms=dateKey(new Date(d.getFullYear(),d.getMonth(),1,12)),me=dateKey(new Date(d.getFullYear(),d.getMonth()+1,0,12));const s=ms<start?start:ms,e=me>end?end:me;out.push({start:s,end:e,label:`${MONTHS[d.getMonth()]} ${d.getFullYear()}`,short:MONTHS[d.getMonth()].slice(0,3)});d=new Date(d.getFullYear(),d.getMonth()+1,1,12)}
 return {unit:'month',list:out};
}
// Completion rate over what was actually due: past occurrences plus anything already done today.
// What a rate is measured over: past occurrences plus anything already done today. On holiday days only
// things that were done count (v2.24), so holidays can help a rate but never pull it down.
const countsForRate=(o,today)=>!!o.completion||(o.date<today&&!isHoliday(o.date));
function anDue(os,today){return os.filter(o=>countsForRate(o,today))}
function anStats(start,end,isOverall=false){
 const m=metrics(start,end),today=todayKey(),due=anDue(m.os,today),done=due.filter(occDone).length;
 return {m,xp:isOverall?lifetimeXp():periodXp(start,end),rate:due.length?done/due.length*100:null,due:due.length,done,balance:balanceScore(m.cs),minutes:m.actual,planned:m.planned};
}
function anDelta(cur,prev,kind){
 if(cur===null||prev===null||prev===undefined)return '';
 if(kind==='pts'){const d=Math.round(cur-prev);return d===0?'<span class="delta2 flat">same</span>':`<span class="delta2 ${d>0?'up':'down'}">${iconSvg(d>0?'up':'down')}${Math.abs(d)} pt${Math.abs(d)===1?'':'s'}</span>`}
 if(!(prev>0))return '';
 const p=Math.round((cur-prev)/prev*100);
 return p===0?'<span class="delta2 flat">same</span>':`<span class="delta2 ${p>0?'up':'down'}">${iconSvg(p>0?'up':'down')}${Math.abs(p)}%</span>`;
}
function anSpark(vals,col){
 const v=vals.map(x=>x===null||!isFinite(x)?null:x),nums=v.filter(x=>x!==null);if(nums.length<2)return '';
 const w=64,h=24,mx=Math.max(...nums),mn=Math.min(...nums,0),rg=mx-mn||1;
 let d='',pen=false;v.forEach((x,i)=>{if(x===null){pen=false;return}const X=(i*w/(v.length-1)).toFixed(1),Y=(h-2-(x-mn)/rg*(h-4)).toFixed(1);d+=`${pen?'L':'M'}${X} ${Y}`;pen=true});
 return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function niceScale(max){
 if(!(max>0))return {top:1,step:.25};
 const raw=max/4,mag=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/mag,step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*mag;
 return {top:Math.ceil(max/step)*step,step};
}
function anSeries(buckets,metric){
 const today=todayKey();
 return buckets.map(b=>{const m=metrics(b.start,b.end);
  if(metric==='xp')return m.xp;
  if(metric==='time')return m.actual/60;
  if(metric==='balance')return balanceScore(m.cs);
  const due=anDue(m.os,today);return due.length?due.filter(occDone).length/due.length*100:null;});
}
function fmtHours(min){const m=Math.round(min);if(m<60)return `${m}m`;const h=Math.floor(m/60),r=m%60;return r?`${h}h ${r}m`:`${h}h`}
// T1: bars with a real y axis, an average line, the best bucket in amber and the current one in green.
function anTrendChart(buckets,metric){
 const vals=anSeries(buckets.list,metric),nums=vals.filter(v=>v!==null);
 if(!nums.length||nums.every(v=>v===0))return '<div class="empty">Nothing recorded in this period yet.</div>';
 const fmtV=v=>metric==='time'?fmtHours(v*60):metric==='xp'?fmtXp(v):`${Math.round(v)}${metric==='completion'?'%':''}`;
 const maxV=Math.max(...nums,0),{top,step}=metric==='completion'||metric==='balance'?{top:100,step:25}:niceScale(maxV);
 const W=320,H=170,L=34,R=6,T=10,B=22,cw=W-L-R,ch=H-T-B,n=vals.length,slot=cw/n,bw=Math.max(2,Math.min(26,slot*.68));
 const y=v=>T+ch-(Math.max(0,v)/top)*ch;
 let grid='';for(let v=0;v<=top+1e-9;v+=step){const Y=y(v).toFixed(1);grid+=`<line x1="${L}" x2="${W-R}" y1="${Y}" y2="${Y}" class="ax-grid${v===0?' base':''}"/><text x="${L-6}" y="${(+Y+3.5).toFixed(1)}" class="ax-y">${metric==='time'?(Number.isInteger(v)?v:v.toFixed(1))+'h':metric==='completion'?v+'%':Number.isInteger(v)?v:v.toFixed(1)}</text>`}
 const best=Math.max(...nums),cur=buckets.list.length-1,avg=nums.reduce((a,b)=>a+b,0)/nums.length,bestI=vals.indexOf(best);
 let bars='';vals.forEach((v,i)=>{if(v===null)return;const bx=L+i*slot+(slot-bw)/2,by=y(v),cls=i===cur?' cur':i===bestI&&best>0?' best':'';bars+=`<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(v>0?1.5:0,T+ch-by).toFixed(1)}" rx="${Math.min(3,bw/3).toFixed(1)}" class="tbar${cls}"><title>${esc(buckets.list[i].label)}: ${esc(fmtV(v))}</title></rect>`});
 const ay=y(avg).toFixed(1);
 const idx=[0,Math.floor((n-1)/2),n-1].filter((v,i,a)=>a.indexOf(v)===i);
 const xl=idx.map(i=>`<text x="${(L+i*slot+slot/2).toFixed(1)}" y="${H-6}" class="ax-x" text-anchor="${i===0&&n>1?'start':i===n-1&&n>1?'end':'middle'}">${esc(i===n-1&&buckets.unit==='day'&&buckets.list[i].start===todayKey()?'Today':buckets.list[i].label)}</text>`).join('');
 const unit=metric==='xp'?' XP':'';
 return `<svg class="an-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Trend chart">${grid}${bars}<line x1="${L}" x2="${W-R}" y1="${ay}" y2="${ay}" class="avg"/><text x="${W-R}" y="${(+ay-4).toFixed(1)}" class="avg-t" text-anchor="end">avg ${esc(fmtV(avg))}</text>${xl}</svg>${best>0&&bestI>=0?`<div class="tb-note">${iconSvg('trophy')}Best ${buckets.unit}: <b>${esc(fmtV(best))}${unit}</b> ${buckets.unit==='day'?'on':'in'} ${esc(buckets.list[bestI].label)}</div>`:''}`;
}
function anSection(key,title,opts,bodyFn){
 if(!dashUi.anInit){dashUi.anInit=true;for(const k of AN_FOLDED_BY_DEFAULT)if(!dashUi.collapsed.includes(k))dashUi.collapsed.push(k);saveDashUi()}
 return dashSection(key,title,opts,bodyFn);
}
/* --- per-habit figures for the leaderboard --- */
function anHabitRates(start,end,prev){
 const today=todayKey(),out=new Map();
 const tally=(os,field)=>{for(const o of anDue(os,today)){if(o.habit.isTask)continue;const r=out.get(o.habit.id)||{h:o.habit,due:0,done:0,pdue:0,pdone:0};if(field){r.pdue++;if(occDone(o))r.pdone++}else{r.due++;if(occDone(o))r.done++}out.set(o.habit.id,r)}};
 tally(metrics(start,end).os,false);if(prev)tally(metrics(prev.start,prev.end).os,true);
 return [...out.values()].filter(r=>r.due>0&&r.h.active).map(r=>({...r,rate:r.done/r.due*100,prate:r.pdue?r.pdone/r.pdue*100:null}));
}
function anHabitsBody(rows){
 if(!rows.length)return '<div class="empty">No habits were due in this period.</div>';
 rows.sort((a,b)=>b.rate-a.rate||b.due-a.due);
 const withPrev=rows.filter(r=>r.prate!==null),imp=withPrev.length?withPrev.reduce((a,b)=>(b.rate-b.prate)>(a.rate-a.prate)?b:a):null;
 return rows.map((r,i)=>{const c=cat(r.h.categoryId),d=r.prate===null?null:r.rate-r.prate;
  const tag=imp&&r===imp&&d>=10?'<span class="tag2 g">Most improved</span>':(r.rate<60||(d!==null&&d<=-15))?'<span class="tag2 a">Needs attention</span>':'';
  return `<div class="lb" role="button" tabindex="0" data-hp-open="${esc(r.h.id)}" aria-label="${esc(r.h.name)}: ${Math.round(r.rate)}% done"><span class="lb-n">${i+1}</span><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(r.h)}</span><div class="lr-main"><div class="lb-top"><b>${esc(r.h.name)}</b>${tag}</div><div class="lb-bar"><i style="width:${r.rate.toFixed(1)}%;background:${esc(c?.colour||'#94a3b8')}"></i></div><small class="lb-s">${r.done} of ${r.due} done${r.h.streakEnabled?` · ${iconSvg('flame','hi fl')}${habitStreak(r.h.id).current}`:''}</small></div><div class="lb-r"><b>${Math.round(r.rate)}%</b>${d===null?'':anDelta(r.rate,r.prate,'pts')}</div></div>`}).join('');
}
/* --- consistency --- */
function anConsistencyBody(start,end){
 const today=todayKey(),mon=!!state.settings.weekStartsMonday,dow=parseDate(today).getDay(),off=mon?(dow+6)%7:dow,gridStart=addDays(today,-off-77);
 const all=metrics(gridStart,today).os,byDay=new Map();
 for(const o of all){const r=byDay.get(o.date)||{t:0,d:0};if(countsForRate(o,today)){r.t++;if(occDone(o))r.d++}byDay.set(o.date,r)}
 const order=mon?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6],names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 let rows='';
 for(let r=0;r<7;r++){let cells='';for(let w=0;w<12;w++){const k=addDays(gridStart,w*7+r),x=byDay.get(k);let cls='',op='';if(k>today)cls=' fut';else if(!x||!x.t)cls=' none';else op=` style="opacity:${(.15+.85*x.d/x.t).toFixed(2)}"`;cells+=`<i class="hm-c${cls}"${op} title="${esc(fmtDate(k))}${x&&x.t?`: ${x.d} of ${x.t} done`:''}"></i>`}rows+=`<div class="hm-row"><span>${r%2===0?names[order[r]][0]:''}</span>${cells}</div>`}
 const os=anDue(metrics(start,end).os,today),wk=Array.from({length:7},()=>({t:0,d:0})),tod={Morning:{t:0,d:0},Afternoon:{t:0,d:0},Evening:{t:0,d:0}};
 for(const o of os){const w=wk[parseDate(o.date).getDay()];w.t++;const ok=occDone(o);if(ok)w.d++;const tm=o.schedule.time;if(tm){const hh=Number(tm.slice(0,2)),b=hh<12?'Morning':hh<17?'Afternoon':'Evening';tod[b].t++;if(ok)tod[b].d++}}
 const pct=x=>x.t?Math.round(x.d/x.t*100):null,wp=order.map(i=>pct(wk[i])),top=Math.max(...wp.filter(v=>v!==null),0);
 const bars=order.map((i,j)=>{const p=wp[j];return `<div class="wk-c"><div class="wk-b${p!==null&&p===top&&top>0?' top':''}" style="height:${p===null?0:Math.max(2,p)}%"><span>${p===null?'':p}</span></div><small>${names[i][0]}</small></div>`}).join('');
 const todRows=Object.entries(tod).filter(([,v])=>v.t).map(([k,v])=>`<div class="tod"><span>${k}</span><span class="tod-t"><i style="width:${pct(v)}%"></i></span><b>${pct(v)}%</b></div>`).join('');
 return `<div class="sub-h">Last 12 weeks</div><div class="hm">${rows}</div><div class="hm-leg"><span>Less</span><i class="hm-c" style="opacity:.15"></i><i class="hm-c" style="opacity:.45"></i><i class="hm-c" style="opacity:.75"></i><i class="hm-c"></i><span>More done</span></div><div class="sub-h">By weekday · this period</div><div class="wk">${bars}</div>${todRows?`<div class="sub-h">By time of day</div>${todRows}`:''}`;
}
/* --- balance --- */
function anDonut(parts,label){
 const r=36,c=2*Math.PI*r,tot=parts.reduce((n,p)=>n+Math.max(0,p.v),0);
 if(!(tot>0))return `<div class="dn"><svg viewBox="0 0 100 100" width="92" height="92"><circle cx="50" cy="50" r="${r}" fill="none" stroke="#EDE4D0" stroke-width="13"/></svg><span>${label}</span></div>`;
 let acc=0,s='';for(const p of parts){const L=c*Math.max(0,p.v)/tot;if(L>0)s+=`<circle cx="50" cy="50" r="${r}" fill="none" stroke="${esc(p.col)}" stroke-width="13" stroke-dasharray="${Math.max(0,L-1.2).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 50 50)"/>`;acc+=L}
 return `<div class="dn"><svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true">${s}</svg><span>${label}</span></div>`;
}
function anBalanceBody(st){
 const dist=activityDistribution(st.m.cs);
 if(!dist.length)return '<div class="empty">No active categories yet.</div>';
 const k=todayKey(),weeks=[];for(let i=7;i>=0;i--){const e=addDays(k,-i*7),s=addDays(e,-6);weeks.push(balanceScore(csIn(s,e)))}
 const rows=dist.map(c=>{const a=Math.round(c.activity),t=Math.round(Number(c.target)),d=a-t;return `<div class="bl"><i style="background:${esc(c.colour)}"></i><span>${esc(c.name)}</span><span class="grow"></span><span class="muted">${t}% →</span><b>${st.balance===null?'–':a+'%'}</b>${st.balance===null?'':`<span class="d3 ${d>0?'p':d<0?'n':'z'}">${d>0?'+':''}${d||'='}</span>`}</div>`}).join('');
 return `<div class="dn-row">${anDonut(dist.map(c=>({v:Number(c.target),col:c.colour})),'Target')}${anDonut(dist.map(c=>({v:c.activity,col:c.colour})),'Actual')}<div class="bs"><span class="tri-lab">Score</span><b>${st.balance===null?'–':st.balance}</b>${anSpark(weeks,'#0F3D2E')}<small>last 8 weeks</small></div></div>${rows}`;
}
/* --- time --- */
function anTimeBody(st){
 const cs=positiveCompletions(st.m.cs),os=st.m.os;
 const rows=activeCategories().map(c=>{const pl=os.filter(o=>o.habit.categoryId===c.id).reduce((n,o)=>n+Number(o.habit.duration||0),0),ac=actualMinutes(cs.filter(x=>x.categoryId===c.id));return {c,pl,ac}}).filter(r=>r.pl||r.ac).sort((a,b)=>b.pl-a.pl);
 if(!rows.length)return '<div class="empty">No timed habits in this period.</div>';
 const ratio=st.planned?st.minutes/st.planned:null;
 const note=ratio===null?'':ratio<.75?`You tend to do about ${ratio<.4?'a third':ratio<.6?'half':'two-thirds'} of the time you plan. Shorter planned sessions might suit you better.`:ratio>1.1?'You regularly go over the time you plan. Nice; you might plan a little more.':'You do roughly the time you plan. Spot on.';
 return `<div class="tp-h"><b>${fmtHours(st.minutes)}</b><span>logged${st.planned?` of ${fmtHours(st.planned)} planned · ${Math.round(ratio*100)}%`:''}</span></div>${rows.map(r=>`<div class="tp"><div class="tp-t"><span class="cat-ic" style="--c:${esc(r.c.colour)}">${iconSvg(resolveCategoryIconId(r.c))}</span><span>${esc(r.c.name)}</span><span class="grow"></span><b>${fmtHours(r.ac)}</b>${r.pl?`<span class="muted small">of ${fmtHours(r.pl)}</span>`:''}</div><div class="tp-bar"><i style="width:${r.pl?Math.min(100,r.ac/r.pl*100).toFixed(1):100}%;background:${esc(r.c.colour)}"></i></div></div>`).join('')}${note?`<p class="muted small an-note">${note}</p>`:''}`;
}
/* --- records (all time) --- */
function anRecordsBody(){
 const byDay=new Map();for(const c of state.completions){byDay.set(c.date,(byDay.get(c.date)||0)+Number(c.finalXp||0))}
 let bestDay=null;for(const [d,v] of byDay)if(!bestDay||v>bestDay.v)bestDay={d,v};
 const mon=!!state.settings.weekStartsMonday,byWeek=new Map();for(const [d,v] of byDay){const dw=parseDate(d).getDay(),ws=addDays(d,-(mon?(dw+6)%7:dw));byWeek.set(ws,(byWeek.get(ws)||0)+v)}
 let bestWeek=null;for(const [w,v] of byWeek)if(!bestWeek||v>bestWeek.v)bestWeek={w,v};
 let longest={n:0,name:''};for(const h of activeHabits()){if(!h.streakEnabled)continue;const s=habitStreak(h.id);if(s.longest>longest.n)longest={n:s.longest,name:h.name}}
 const ov=computeStreak(primaryOverallStreakDef());if(ov.longest>longest.n)longest={n:ov.longest,name:'Main streak'};
 const pos=positiveCompletions(state.completions).filter(c=>Number(c.ratio)>0);
 const tiles=[['bolt','Best day',bestDay&&bestDay.v>0?`${fmtXp(bestDay.v)} XP`:'–',bestDay&&bestDay.v>0?shortDate(bestDay.d):''],['award','Best week',bestWeek&&bestWeek.v>0?`${fmtXp(bestWeek.v)} XP`:'–',bestWeek&&bestWeek.v>0?`w/c ${shortDate(bestWeek.w)}`:''],['flame','Longest streak',`${longest.n} day${longest.n===1?'':'s'}`,longest.name],['check','Completed',pos.length.toLocaleString(),'all time'],['clock','Time logged',fmtHours(actualMinutes(pos)),'all time'],['star','Perfect days',String(historicalFullDays()),'everything done']];
 const xp=lifetimeXp(),lvl=level(xp),k=todayKey(),pace=Math.max(0,periodXp(addDays(k,-27),k))/28,need=levelNext(lvl)-xp,days=pace>0?Math.ceil(need/pace):null;
 const pct=clamp((xp-levelStart(lvl))/(levelNext(lvl)-levelStart(lvl))*100,0,100);
 return `<div class="rgrid">${tiles.map(([i,l,v,s])=>`<div class="rc">${iconSvg(i)}<span class="tri-lab">${l}</span><b>${esc(v)}</b><small>${esc(s)}</small></div>`).join('')}</div><div class="fc"><div class="fc-t"><b>Level ${lvl+1}</b><span>${days===null?'Complete a few habits to see when you\'ll get there.':`in about ${days} day${days===1?'':'s'} at your 28-day pace (${fmtXp(Math.round(pace))} XP a day)`}</span></div><div class="fc-bar"><i style="width:${pct.toFixed(1)}%"></i></div></div>`;
}
/* --- insights: short, specific and encouraging, worked out from the period's data --- */
function anInsights(st,prevSt,rows,start,end){
 const out=[],today=todayKey(),os=anDue(st.m.os,today);
 const tod={Morning:{t:0,d:0,hs:new Map()},Afternoon:{t:0,d:0,hs:new Map()},Evening:{t:0,d:0,hs:new Map()}};
 for(const o of os){const tm=o.schedule.time;if(!tm)continue;const hh=Number(tm.slice(0,2)),b=tod[hh<12?'Morning':hh<17?'Afternoon':'Evening'];b.t++;const ok=occDone(o);if(ok)b.d++;const r=b.hs.get(o.habit.id)||{h:o.habit,t:0,d:0};r.t++;if(ok)r.d++;b.hs.set(o.habit.id,r)}
 const tl=Object.entries(tod).filter(([,v])=>v.t>=5).map(([k,v])=>({k,p:v.d/v.t*100,v}));
 if(tl.length>=2){tl.sort((a,b)=>b.p-a.p);const hi=tl[0],lo=tl[tl.length-1];if(hi.p-lo.p>=15){const weak=[...lo.v.hs.values()].sort((a,b)=>a.d/a.t-b.d/b.t)[0];out.push({ic:'sun',th:'g',t:`${hi.k}s are your strongest time`,p:`You finish ${Math.round(hi.p)}% of ${hi.k.toLowerCase()} habits but ${Math.round(lo.p)}% of ${lo.k.toLowerCase()} ones.${weak?` Could ${weak.h.name} move earlier?`:''}`})}}
 const roll=activeHabits().filter(h=>h.streakEnabled).map(h=>({h,s:habitStreak(h.id)})).filter(x=>x.s.current>=5).sort((a,b)=>b.s.current-a.s.current)[0];
 if(roll)out.push({ic:'flame',th:'o',t:`${roll.h.name} is on a roll`,p:roll.s.current>=roll.s.longest?`${roll.s.current} in a row: that's your best ever. Keep it going!`:`${roll.s.current} in a row. ${roll.s.longest-roll.s.current+1} more beats your record of ${roll.s.longest}.`});
 const slip=rows.filter(r=>r.prate!==null&&r.rate-r.prate<=-15).sort((a,b)=>(a.rate-a.prate)-(b.rate-b.prate))[0];
 if(slip)out.push({ic:'down',th:'a',t:`${slip.h.name} has slipped`,p:`Down to ${Math.round(slip.rate)}% from ${Math.round(slip.prate)}% the period before. A small restart today counts.`});
 if(st.balance!==null){const gap=activityDistribution(st.m.cs).map(c=>({c,d:c.activity-Number(c.target)})).sort((a,b)=>a.d-b.d)[0];if(gap&&gap.d<=-8)out.push({ic:resolveCategoryIconId(gap.c),th:'p',t:`${gap.c.name} needs some love`,p:`It's ${Math.round(-gap.d)} points under its ${Math.round(gap.c.target)}% target. One ${gap.c.name.toLowerCase()} habit this week would help your balance.`})}
 const wk=Array.from({length:7},()=>({t:0,d:0}));for(const o of os){const w=wk[parseDate(o.date).getDay()];w.t++;if(occDone(o))w.d++}
 const wp=wk.map((w,i)=>({i,p:w.t>=3?w.d/w.t*100:null})).filter(x=>x.p!==null).sort((a,b)=>b.p-a.p);
 if(wp.length>=4&&wp[0].p-wp[wp.length-1].p>=15)out.push({ic:'cal',th:'b',t:`${WEEKDAYS[wp[0].i]} is your best day`,p:`You get ${Math.round(wp[0].p)}% done on ${WEEKDAYS[wp[0].i]}s, against ${Math.round(wp[wp.length-1].p)}% on ${WEEKDAYS[wp[wp.length-1].i]}s.`});
 if(prevSt&&prevSt.xp>0){const p=Math.round((st.xp-prevSt.xp)/prevSt.xp*100);if(p>=10)out.push({ic:'up',th:'g',t:'You\'re on an upswing',p:`${fmtXp(st.xp)} XP this period: ${p}% more than the one before.`})}
 const cu=st.m.cs.filter(c=>c.completionKind==='CATCHUP').reduce((n,c)=>n+Number(c.finalXp||0),0);
 if(cu>0)out.push({ic:'calplus',th:'b',t:'Catch-ups are paying off',p:`Catching up earned you ${fmtXp(cu)} XP this period that would otherwise have been lost.`});
 let perfect=0;const seen=new Map();for(const o of st.m.os){if(o.date>=today)continue;const r=seen.get(o.date)||{t:0,d:0};r.t++;if(occDone(o))r.d++;seen.set(o.date,r)}for(const r of seen.values())if(r.t&&r.d===r.t)perfect++;
 if(perfect>=2)out.push({ic:'star',th:'o',t:`${perfect} perfect days`,p:`Days where you did everything you planned. That's worth celebrating.`});
 if(st.planned&&st.minutes/st.planned<.6)out.push({ic:'clock',th:'b',t:'Plans vs reality',p:`You logged ${fmtHours(st.minutes)} of the ${fmtHours(st.planned)} you planned. Shorter sessions might be easier to stick to.`});
 return out;
}
function anInsightsBody(list){
 if(!list.length)return '<div class="empty">Insights appear once there\'s a bit more history in this period.</div>';
 const open=dashUi.collapsed.includes('an:ins-all'),shown=open?list:list.slice(0,3);
 return shown.map(x=>`<div class="ins th-${x.th}"><span class="ins-ic">${iconSvg(x.ic)}</span><div><b>${esc(x.t)}</b><p>${esc(x.p)}</p></div></div>`).join('')+(list.length>3?`<button type="button" class="more-l" data-dash-collapse="an:ins-all">${open?'Show fewer':`${list.length-3} more insight${list.length-3===1?'':'s'}`}</button>`:'');
}
function analyticsView(){
 const range=anRange(),b=anBounds(range),st=anStats(b.start,b.end,range==='overall'),pv=b.prev?anStats(b.prev.start,b.prev.end):null;
 const metric=['xp','completion','time','balance'].includes(state.analytics.metric)?state.analytics.metric:'xp';
 const buckets=anBuckets(b.start,b.end),sp=buckets.list.length>14?buckets.list.filter((x,i,a)=>i%Math.ceil(a.length/14)===0||i===a.length-1):buckets.list;
 const chips=`<div class="pchips an-chips" role="tablist" aria-label="Period">${AN_RANGES.map(([k,l])=>`<button type="button" role="tab" class="pchip${k===range?' on':''}" aria-selected="${k===range}" data-an-range="${k}">${l}</button>`).join('')}</div>`;
 const tile=(lab,val,delta,series,col)=>`<div class="kpi"><span class="tri-lab">${lab}</span><b>${val}</b><div class="kpi-f">${delta||'<span></span>'}${anSpark(series,col)}</div></div>`;
 const sx=anSeries(sp,'xp'),sc=anSeries(sp,'completion'),sb=anSeries(sp,'balance'),stt=anSeries(sp,'time');
 const kpis=`<div class="panel tight an-kpis"><div class="kgrid">${tile('XP earned',fmtXp(st.xp),pv?anDelta(st.xp,pv.xp):'',sx,'#3E8E5F')}${tile('Completion',st.rate===null?'–':Math.round(st.rate)+'%',pv?anDelta(st.rate,pv.rate,'pts'):'',sc,'#3E8E5F')}${tile('Balance',st.balance===null?'–':st.balance,pv?anDelta(st.balance,pv.balance,'pts'):'',sb,'#0F3D2E')}${tile('Time logged',fmtHours(st.minutes),pv?anDelta(st.minutes,pv.minutes):'',stt,'#3E8E5F')}</div><p class="muted small an-vs">${pv?`Compared with ${shortDate(b.prev.start)} – ${shortDate(b.prev.end)}`:'All your history'} · ${st.done} of ${st.due} done</p></div>`;
 const mchips=`<div class="mchips2" role="tablist" aria-label="Show">${[['xp','XP'],['completion','Done'],['time','Time'],['balance','Balance']].map(([k,l])=>`<button type="button" role="tab" class="${k===metric?'on':''}" aria-selected="${k===metric}" data-an-metric="${k}">${l}</button>`).join('')}</div>`;
 const rows=anHabitRates(b.start,b.end,b.prev),ins=anInsights(st,pv,rows,b.start,b.end);
 const trendSec=anSection('an:trend','Trend',{summary:buckets.unit==='day'?'Daily':buckets.unit==='week'?'Weekly':'Monthly',cls:'an-sec'},()=>mchips+anTrendChart(buckets,metric));
 const insSec=anSection('an:insights','Insights',{summary:ins.length?`${ins.length}`:'',cls:'an-sec'},()=>anInsightsBody(ins));
 const habSec=anSection('an:habits','Habits',{summary:rows.length?`${rows.length} habits`:'',actions:'<span class="muted small">by completion</span><span class="grow"></span>',cls:'an-sec'},()=>anHabitsBody(rows));
 const conSec=anSection('an:consistency','Consistency',{summary:'Calendar, weekdays, times',cls:'an-sec'},()=>anConsistencyBody(b.start,b.end));
 const balSec=anSection('an:balance','Balance',{summary:st.balance===null?'':`${st.balance} / 100`,cls:'an-sec'},()=>anBalanceBody(st));
 const timeSec=anSection('an:time','Time',{summary:fmtHours(st.minutes),cls:'an-sec'},()=>anTimeBody(st));
 const recSec=anSection('an:records','Records',{summary:'All time',cls:'an-sec'},()=>anRecordsBody());
 return `<section class="page an-page"><div class="hh"><h2>Analytics</h2></div>${chips}${kpis}${trendSec}${insSec}${habSec}${conSec}${balSec}${timeSec}${recSec}</section>`;
}
/* ---------------- Calendar tab (v2.22): month of rings, month summary, the chosen day, coming up ---------------- */
// Past days fill a ring with the share of their habits & tasks done (★ = everything); future days show a
// dotted ring with a dot per planned item (a square for a one-off task); holiday days are soft green.
let calUpDays=3; // Coming up shows 3 days, or 7 after "Show 7 days" (not saved)
function calMonth(k){const d=parseDate(k),y=d.getFullYear(),m=d.getMonth();return {y,m,start:dateKey(new Date(y,m,1,12)),end:dateKey(new Date(y,m+1,0,12))}}
function calDay(k,today){
 const os=metrics(k,k).os,done=os.filter(occDone).length,fut=k>today;
 return {k,os,fut,done,total:os.length,hol:isHoliday(k),pct:os.length?done/os.length*100:0,perfect:!fut&&os.length>0&&done===os.length,tasks:os.filter(o=>o.habit.isTask).length};
}
function calHeader(b,today){
 const t=calMonth(today),diff=(b.y-t.y)*12+(b.m-t.m);
 const sub=diff===-1?`${b.y} · last month`:diff===1?`${b.y} · next month`:String(b.y);
 const jump=diff===0&&state.selectedDate===today?'':`<button class="pill-btn" data-cal-date="${today}">Today</button>`;
 return `<div class="dhead cal-head"><div class="dhead-t"><h2>${MONTHS[b.m]}</h2><span class="muted">${sub}</span></div>${jump}<button class="icon-btn icon-only" data-month="-1" aria-label="Previous month" title="Previous month">${iconSvg('left')}</button><button class="icon-btn icon-only" data-month="1" aria-label="Next month" title="Next month">${iconSvg('right')}</button></div>`;
}
// H1: Done / XP / Perfect / Holiday for the month so far, and how far through the month we are.
function calSummary(b,days,today){
 const n=days.length,past=days.filter(d=>!d.fut),plural=(x,w)=>`${x}<small> ${w}${x===1?'':'s'}</small>`;
 let cells,bar,cap;
 if(!past.length){
  const planned=days.reduce((s,d)=>s+(d.hol?0:d.total),0),tasks=days.reduce((s,d)=>s+(d.hol?0:d.tasks),0),hol=days.filter(d=>d.hol).length;
  cells=[['Planned',String(planned)],['One-offs',String(tasks)],['Holiday',plural(hol,'day')]];bar=0;cap='Nothing to look back on yet';
 }else{
  const st=anStats(b.start,b.end<today?b.end:today),left=days.filter(d=>d.fut),holLeft=left.filter(d=>d.hol).length;
  cells=[['Done',st.rate===null?'–':`${Math.round(st.rate)}<small>%</small>`],['XP',fmtXp(st.xp)],['Perfect',plural(past.filter(d=>d.perfect).length,'day')],['Holiday',plural(past.filter(d=>d.hol).length,'day')]];
  bar=past.length/n*100;
  cap=!left.length?(b.end<today?`Final totals for ${MONTHS[b.m]}`:'Last day of the month'):`So far this month · ${left.length} day${left.length===1?'':'s'} to go${holLeft?`, ${holLeft} of them on holiday`:''}`;
 }
 return `<div class="panel cal-sum"><div class="cs-strip" style="--n:${cells.length}">${cells.map(([l,v])=>`<div><span class="tri-lab">${l}</span><b>${v}</b></div>`).join('')}</div><div class="cs-bar" role="progressbar" aria-label="How far through the month" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${past.length}"><span style="width:${bar.toFixed(1)}%"></span></div><p class="muted small cs-cap">${cap}</p></div>`;
}
function calCell(d,sel,today){
 const n=parseDate(d.k).getDate(),on=d.k===sel,isT=d.k===today;
 let cls='cal-c',ring,foot='',desc;
 if(d.hol){cls+=' hol';ring=`<svg class="ws-ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="cc-hol" cx="32" cy="32" r="28"/><text x="32" y="39.5" text-anchor="middle">${n}</text></svg>`;foot=iconSvg('sun');desc='holiday'}
 else if(d.fut){cls+=' fut';ring=dayRing(0,n);const items=d.total-d.tasks;foot=d.total?`<span class="cc-dots">${'<b></b>'.repeat(Math.min(items,5))}${d.tasks?'<b class="t"></b>':''}</span>`:'';desc=d.total?`${d.total} planned`:'nothing planned'}
 else{ring=dayRing(d.pct,n);if(d.perfect)cls+=' full';desc=d.total?`${d.done} of ${d.total} done`:'nothing scheduled'}
 if(isT)foot='<span class="cc-today">Today</span>';
 const star=d.perfect?`<span class="cc-star">${iconSvg('star')}</span>`:'';
 return `<button type="button" class="${cls}${on?' on':''}${isT?' today':''}" data-cal-date="${d.k}" aria-label="${esc(fmtDate(d.k))}: ${desc}${d.perfect?', perfect day':''}"${on?' aria-current="date"':''}>${ring}${star}<span class="cc-foot">${foot}</span></button>`;
}
const CAL_LEGEND=`<div class="cal-leg" aria-hidden="true"><span><i class="lg-ring"></i>Done</span><span><i class="lg-star">${'★'}</i>Perfect</span><span><i class="lg-hol"></i>Holiday</span><span><i class="lg-dots"><b></b><b></b><b></b></i>Planned</span><span><i class="lg-task"></i>One-off task</span></div>`;
function calPlannedRow(o){
 const c=cat(o.habit.categoryId),col=esc(c?.colour||'#94a3b8'),ref=`${esc(o.id)}|${esc(o.date)}`,name=o.habit.name;
 const meta=[o.habit.duration?`${o.habit.duration} min`:'',c?.name||''].filter(Boolean).map(esc).join(' · ')+(o.habit.isTask?' <span class="tsk">Task</span>':'');
 return `<div class="lr planned"><span class="cd-time">${esc(o.schedule.time||'Any')}</span><span class="lr-body"><span class="cat-ic" style="--c:${col}">${habitIconSvg(o.habit)}</span><span class="lr-main"><b><span class="nm">${esc(name)}</span></b><small>${meta}</small></span><span class="lr-xp dim">${fmtXp(Number(o.habit.baseXp||0))}</span></span><button type="button" class="lr-more" data-row-menu="${ref}" aria-label="More options for ${esc(name)}" aria-haspopup="menu">${iconSvg('more')}</button></div>`;
}
const byOccTime=(a,b)=>(a.schedule.time||'99:99').localeCompare(b.schedule.time||'99:99')||a.habit.name.localeCompare(b.habit.name);
// D1: the chosen day below the grid. Past days and today use the Day tab's rows; future days list what's planned.
function calDayPanel(d,today){
 const k=d.k,dt=parseDate(k),r=k===today?'Today':k===addDays(today,1)?'Tomorrow':k===addDays(today,-1)?'Yesterday':'';
 const pill=r?`<span class="cd-pill">${r}</span>`:'';
 let ic,sub,body,note='';
 if(d.fut){
  const xp=d.os.reduce((s,o)=>s+Number(o.habit.baseXp||0),0);
  ic=`<span class="cd-ic${d.hol?' hol':''}">${iconSvg(d.hol?'sun':'cal')}</span>`;
  sub=d.hol?'On holiday':d.total?`${d.total} planned · up to ${fmtXp(xp)} XP`:'Nothing planned yet';
  body=d.total?`<div class="checklist">${d.os.slice().sort(byOccTime).map(calPlannedRow).join('')}</div>`:`<div class="empty">Nothing planned yet. Use Add to plan a one-off habit or task.</div>`;
  if(d.total)note=`<p class="muted small cd-note">You can tick these off on the day. ⋯ lets you remove one from this day.</p>`;
 }else{
  const c=2*Math.PI*26,p=Math.min(d.pct,100);
  ic=d.hol?`<span class="cd-ic hol">${iconSvg('sun')}</span>`:`<svg class="cd-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="none" stroke="#EFE6D3" stroke-width="7"/>${p>0?`<circle cx="32" cy="32" r="26" fill="none" stroke="#3E8E5F" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*p/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>`:''}<text x="32" y="37.5" text-anchor="middle">${Math.round(p)}%</text></svg>`;
  sub=(d.hol?'On holiday · ':'')+(d.total?`${d.done} of ${d.total} done · ${fmtXp(periodXp(k,k))} XP`:'Nothing scheduled');
  body=checklist(d.os,{menu:true,doneKey:'done:cal'});
  if(d.hol&&d.total)note=`<p class="muted small cd-note">Holiday: nothing missed here counts against you.</p>`;
 }
 return `<div class="panel day-list cal-day-p"><div class="cd-h">${ic}<div class="cd-tt"><b>${WEEKDAYS[dt.getDay()]} ${dt.getDate()} ${MONTHS[dt.getMonth()].slice(0,3)}</b><small>${pill}${sub}</small></div><span class="grow"></span><button class="pill-btn add-btn" data-add-menu="${k}" aria-haspopup="menu">${iconSvg('plus')}Add</button></div>${body}${note}</div>`;
}
// U2: an agenda for the next few days, shown on the current month. Tap a day to open it.
function calComingUp(today){
 let out='';
 for(let i=1;i<=calUpDays;i++){
  const k=addDays(today,i),os=metrics(k,k).os.slice().sort(byOccTime),hol=isHoliday(k);
  const rows=hol?`<span class="cu-r hol">${iconSvg('sun')}<span>On holiday</span></span>`:os.length?os.map(o=>{const c=cat(o.habit.categoryId);return `<span class="cu-r"><span class="cu-t">${esc(o.schedule.time||'Any')}</span><i style="background:${esc(c?.colour||'#94a3b8')}"></i><span class="cu-n">${esc(o.habit.name)}</span>${o.habit.isTask?'<span class="tsk">Task</span>':''}</span>`}).join(''):'<span class="cu-r none">Nothing planned</span>';
  out+=`<button type="button" class="cu-d" data-cal-date="${k}" aria-label="Open ${esc(fmtDate(k))}"><span class="cu-h"><b>${i===1?`Tomorrow · ${shortDay(k)}`:shortDay(k)}</b><span class="grow"></span><small>${hol||!os.length?'':os.length}</small></span>${rows}</button>`;
 }
 return `<div class="panel cal-up"><div class="panel-head lh"><h3>Coming up</h3><span class="grow"></span><button type="button" class="pill-btn" data-cal-up>${calUpDays===3?'Show 7 days':'Show 3 days'}</button></div>${out}</div>`;
}
function calendarView(){
 const today=todayKey(),sel=state.selectedDate,b=calMonth(sel),mon=!!state.settings.weekStartsMonday;
 const first=parseDate(b.start).getDay(),lead=mon?(first+6)%7:first;
 const days=[];for(let k=b.start;k<=b.end;k=addDays(k,1))days.push(calDay(k,today));
 const heads=(mon?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6]).map(i=>`<span class="cg-h" aria-hidden="true">${WEEKDAYS[i][0]}</span>`).join('');
 const grid=`<div class="panel cal-grid"><div class="cg" role="group" aria-label="${MONTHS[b.m]} ${b.y}">${heads}${'<span></span>'.repeat(lead)}${days.map(d=>calCell(d,sel,today)).join('')}</div>${CAL_LEGEND}</div>`;
 const selD=days.find(d=>d.k===sel)||calDay(sel,today),cur=b.start===calMonth(today).start;
 return `<section class="page cal-page">${calHeader(b,today)}${calSummary(b,days,today)}${grid}${calDayPanel(selD,today)}${cur?calComingUp(today):''}</section>`;
}

/* ---------------- Streaks tab (v2.24, S1): main streak hero, your streaks, habit streaks ---------------- */
const STREAK_MILESTONES=[3,7,14,21,30,50,60,90,100,150,180,200,250,300,365];
function nextMilestone(n){for(const m of STREAK_MILESTONES)if(m>n)return m;return (Math.floor(n/365)+1)*365}
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
// Day-by-day results for a custom streak: done / miss / hol (holiday, nothing done) / excl (excluded
// date) / rest (nothing that counts that day) / today (not done yet) / fut.
function streakHistory(def,start,end){
 const today=todayKey(),os=streakOccurrenceFilter(def,occurrences(start,end<today?end:today)),byDate={},out=[];
 for(const o of os)(byDate[o.date]=byDate[o.date]||[]).push(o);
 for(let k=start;k<=end;k=addDays(k,1)){
  let st;
  if(k>today)st='fut';
  else if((def.excludedDates||[]).includes(k))st='excl';
  else{const m=streakDayState(def,k,byDate);st=m===true?'done':m===false?(k===today?'today':'miss'):isHoliday(k)?'hol':k===today?'today':'rest'}
  out.push({k,st});
 }
 return out;
}
function habitStreakHistory(h,start,end){
 const today=todayKey(),by=new Map(occurrences(start,end<today?end:today,h.id).map(o=>[o.date,o])),out=[];
 for(let k=start;k<=end;k=addDays(k,1)){
  const o=by.get(k);let st;
  if(k>today)st='fut';else if(o&&occDone(o))st='done';else if(isHoliday(k))st='hol';else if(!o)st='rest';else if(isStreakExempt(h,k))st='excl';else if(k===today)st='today';else st='miss';
  out.push({k,st});
 }
 return out;
}
// The date the current run started: walk back from today counting `current` completed days.
function streakStarted(hist,current){if(!current)return null;let n=0;for(let i=hist.length-1;i>=0;i--){if(hist[i].st==='done'){n++;if(n===current)return hist[i].k}else if(hist[i].st==='miss')break}return null}
function streakRuleText(def){
 const days=def.includedDays||[0,1,2,3,4,5,6],names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const scope=def.scope==='CATEGORY'?(cat(def.categoryId)?.name||'One category'):'';
 const rule=def.rule==='STRICT_FULL_DAY'?'Every habit done':def.rule==='ALL_COMPLETION'?'All its habits done':'Anything done';
 return [scope,rule,days.length===7?'every day':days.slice().sort().map(i=>names[i]).join(', ')].filter(Boolean).join(' · ');
}
const STREAK_ST_LABEL={done:'Done',miss:'Missed',hol:'Holiday',excl:'Excluded',rest:'Nothing due',today:'Today',fut:''};
function streakStrip(hist){return `<div class="l14" aria-hidden="true">${hist.map(x=>`<i class="${x.st}" title="${esc(shortDay(x.k))}: ${STREAK_ST_LABEL[x.st]}"></i>`).join('')}</div>`}
function flameChip(n){return `<span class="flc${n?'':' off'}">${iconSvg('flame')}${n}</span>`}
function streakHero(def){
 const today=todayKey(),{current,longest}=computeStreak(def),hist=streakHistory(def,addDays(today,-13),today),t=hist[13].st;
 const rec=current>0&&current>=longest,nm=nextMilestone(current),prev=STREAK_MILESTONES.filter(m=>m<=current).pop()||0;
 const status=t==='done'?`Today's done ${iconSvg('tick')}`:t==='hol'?'On holiday today':t==='rest'||t==='excl'?'Nothing due today':'<b class="amb">Not done yet today</b>';
 return `<div class="panel sk-hero" role="button" tabindex="0" data-streak-open="c:${esc(def.id)}" aria-label="${esc(def.name)}: ${plural(current,'day')}"><div class="skh-top"><span class="skh-fl">${iconSvg('flame')}</span><div class="skh-n"><span class="tri-lab">${esc(def.name)}</span><b>${current}<small> day${current===1?'':'s'}</small></b></div><span class="grow"></span>${rec?`<span class="rec-tag">${iconSvg('award')}Your record</span>`:`<span class="muted small">Best ${longest}</span>`}</div>
<div class="skh-sub">${esc(streakRuleText(def))} · ${status}</div>${streakStrip(hist)}<div class="l14-leg"><span><i class="done"></i>Done</span><span><i class="miss"></i>Missed</span><span><i class="hol"></i>Holiday</span><span class="grow"></span><span>last 14 days</span></div>
<div class="skh-next"><div class="skn-t"><span>Next milestone <b>${nm} days</b></span><span class="muted">${nm-current} to go</span></div><div class="skn-bar"><i style="width:${((current-prev)/(nm-prev)*100).toFixed(1)}%"></i></div></div></div>`;
}
function streaksView(){
 const today=todayKey(),main=primaryOverallStreakDef(),others=state.streaks.filter(s=>s!==main&&s.id!==main.id);
 const otherRows=others.map(s=>{const {current,longest}=computeStreak(s),c=s.scope==='CATEGORY'?cat(s.categoryId):null;return `<div class="sk-row" role="button" tabindex="0" data-streak-open="c:${esc(s.id)}"><span class="cat-ic" style="--c:${esc(c?.colour||'#E0662E')}">${c?`<svg class="hi"><use href="#hi-${resolveCategoryIconId(c)}"></use></svg>`:iconSvg('flame')}</span><span class="lr-main"><b>${esc(s.name)}</b><small>${esc(streakRuleText(s))} · best ${longest}</small></span>${flameChip(current)}${iconSvg('right','chev-r')}</div>`}).join('');
 const hs=activeHabits().filter(h=>h.streakEnabled).map(h=>({h,s:habitStreak(h.id),o:occurrences(today,today,h.id)[0]})).sort((a,b)=>b.s.current-a.s.current||b.s.longest-a.s.longest||a.h.name.localeCompare(b.h.name));
 const habRows=hs.map(({h,s,o})=>{const c=cat(h.categoryId),done=o&&occDone(o),due=o&&!done&&!isHoliday(today)&&!isStreakExempt(h,today);
  return `<div class="hs-r" role="button" tabindex="0" data-streak-open="h:${esc(h.id)}" aria-label="${esc(h.name)}: ${plural(s.current,'day')}, best ${s.longest}"><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span><span class="lr-main"><b><span class="nm">${esc(h.name)}</span>${due?'<span class="due">Due today</span>':done?`<span class="okd" title="Done today">${iconSvg('tick')}</span>`:''}</b><span class="hs-bar"><i style="width:${s.longest?Math.min(100,s.current/s.longest*100).toFixed(0):0}%;background:${esc(c?.colour||'#3E8E5F')}"></i></span><small>Best ${plural(s.longest,'day')}</small></span>${flameChip(s.current)}</div>`}).join('');
 return `<section class="page streaks-page"><div class="dhead"><div class="dhead-t"><h2>Streaks</h2></div><button class="pill-btn" data-new-streak>${iconSvg('plus')}New streak</button></div>${streakHero(main)}${others.length?`<div class="sgrp">Your streaks</div><div class="panel sp">${otherRows}</div>`:''}<div class="panel"><div class="panel-head lh"><h3>Habit streaks</h3><span class="grow"></span>${hs.length?'<span class="muted small">by current</span>':''}</div>${habRows||'<div class="empty">No habits have a streak turned on.</div>'}<p class="muted small cap">Turn a habit's streak on or off, and set its rest days, from its page in the Habits tab.</p></div></section>`;
}
// Tapping a streak: its numbers, the last five weeks, and what can be changed.
function streakSheet(ref){
 const [kind,id]=ref.split('|').join(':').split(':'),today=todayKey(),mon=!!state.settings.weekStartsMonday,dow=parseDate(today).getDay();
 const gridStart=addDays(today,-(mon?(dow+6)%7:dow)-28),gridEnd=addDays(gridStart,34);
 let title,cur,best,hist,rows,icon,histLong;
 if(kind==='h'){
  const h=habit(id);if(!h)return;const s=habitStreak(id);title=h.name;cur=s.current;best=s.longest;
  hist=habitStreakHistory(h,gridStart,gridEnd);histLong=habitStreakHistory(h,addDays(today,-(cur*4+60)),today);
  const ex=(h.streakExemptDates||[]).length+(h.streakExemptDays||[]).length;
  const c=cat(h.categoryId);icon=`<span class="cat-ic big" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span>`;
  rows=`<button type="button" class="set-row" data-streak="${esc(id)}">${iconSvg('sliders')}<span><b>Rest days &amp; skipped dates</b><small>${ex?plural(ex,'rest day or date'):'None'}: these never break the streak</small></span>${iconSvg('right','chev-r')}</button><button type="button" class="set-row" data-hp-open="${esc(id)}">${habitIconSvg(h)}<span><b>Open ${esc(h.name)}</b><small>Its schedule, stats and settings</small></span>${iconSvg('right','chev-r')}</button>`;
 }else{
  const def=state.streaks.find(s=>s.id===id)||(primaryOverallStreakDef().id===id?primaryOverallStreakDef():null);if(!def)return;
  const r=computeStreak(def);title=def.name;cur=r.current;best=r.longest;
  hist=streakHistory(def,gridStart,gridEnd);histLong=streakHistory(def,addDays(today,-(cur*4+60)),today);icon=`<span class="skh-fl sm">${iconSvg('flame')}</span>`;
  const ex=(def.excludedDates||[]).length,stored=state.streaks.some(s=>s.id===def.id);
  rows=stored?`<button type="button" class="set-row" data-edit-streak="${esc(def.id)}">${iconSvg('sliders')}<span><b>What counts</b><small>${esc(streakRuleText(def))}</small></span>${iconSvg('right','chev-r')}</button><button type="button" class="set-row" data-streak-dates="${esc(def.id)}">${iconSvg('x')}<span><b>Excluded dates</b><small>${ex?plural(ex,'date'):'None'}: days that never count either way</small></span>${iconSvg('right','chev-r')}</button><div class="ssh-foot"><button type="button" class="link-dim2 red" data-del-streak="${esc(def.id)}">Delete streak</button></div>`:'';
 }
 const started=streakStarted(histLong,cur);
 const heads=(mon?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6]).map(i=>`<span class="scal-h">${WEEKDAYS[i][0]}</span>`).join('');
 const cal=`<div class="scal" role="img" aria-label="The last five weeks">${heads}${hist.map(x=>`<i class="${x.st}" title="${esc(shortDay(x.k))}: ${STREAK_ST_LABEL[x.st]}">${parseDate(x.k).getDate()}</i>`).join('')}</div><div class="l14-leg"><span><i class="done"></i>Done</span><span><i class="miss"></i>Missed</span><span><i class="hol"></i>Holiday</span><span><i class="excl"></i>Excluded / rest</span></div>`;
 const sub=cur&&cur>=best?`${plural(cur,'day')} · your best ever`:`${plural(cur,'day')} · best ${best}`;
 sheet(title,`${sheetHead(title,sub,icon)}<div class="ssh-stats"><div><span class="tri-lab">Current</span><b>${cur}</b></div><div><span class="tri-lab">Best</span><b>${best}</b></div><div><span class="tri-lab">Started</span><b>${started?shortDate(started):'–'}</b></div></div>${cal}<div class="ssh-rows">${rows}</div>`);
}

/* ---------------- Achievements tab (v2.24, A1): badges in families, progress, Next up ---------------- */
const ACH_FAMILIES=[['xp','XP & levels','bolt',['XP','LEVEL','PERSONAL_BEST_XP']],['streaks','Streaks','flame',['OVERALL_STREAK','BEST_HABIT_STREAK']],['done','Completions','check',['COUNT_COMPLETIONS','COUNT_TASK_COMPLETIONS','WEEKEND_COMPLETIONS','DISTINCT_HABITS_COMPLETED']],['days','Full days','star',['FULL_DAY']],['time','Time & categories','clock',['CATEGORY_TIME','CATEGORY_XP','EVERY_CATEGORY']],['balance','Balance','target',['BALANCE_PERIOD']],['other','Other','award',[]]];
const ACH_FOLDED_BY_DEFAULT=['ach:done','ach:days','ach:time','ach:balance','ach:other'];
const TIER_NAMES={b:'Bronze',s:'Silver',g:'Gold',e:'Emerald'};
function achFamily(a){return ACH_FAMILIES.find(f=>f[3].includes(a.type))||ACH_FAMILIES[ACH_FAMILIES.length-1]}
// Bronze → silver → gold → emerald by how hard it is compared with others of the same kind.
function achTiers(list){
 const byType=new Map(),out=new Map();
 for(const a of list){if(!byType.has(a.type))byType.set(a.type,[]);byType.get(a.type).push(a)}
 for(const arr of byType.values()){arr.sort((x,y)=>Number(x.target||0)-Number(y.target||0));arr.forEach((a,i)=>out.set(a.id,arr.length<2?'g':'bsge'[Math.min(3,Math.floor(i/arr.length*4))]))}
 return out;
}
// Where you are on each achievement: value / target in its own units. Shared figures are worked out
// once per draw and only when something needs them.
function achProgressCtx(){
 const memo={};const get=(k,f)=>k in memo?memo[k]:(memo[k]=f());
 const pos=()=>get('pos',()=>positiveCompletions(state.completions));
 return {
  xp:()=>get('xp',lifetimeXp),
  comps:()=>state.completions.length,
  streak:()=>get('os',overallStreak),
  fullDays:()=>get('fd',historicalFullDays),
  bestHabit:()=>get('bh',()=>Math.max(0,...state.habits.filter(h=>!h.isTask).map(h=>habitStreak(h.id).longest))),
  pos,
  week:()=>get('wk',()=>{const b=periodBounds('week');return balanceScore(csIn(b.start,b.end))}),
 };
}
function achProgress(a,ctx){
 const t=Number(a.target||0),P=(v,tt,fmt)=>({v,t:tt,pct:tt>0?Math.min(100,v/tt*100):null,txt:fmt});
 const n=x=>Math.round(x).toLocaleString('en-GB');
 switch(a.type){
  case 'XP':{const v=ctx.xp();return P(v,t,`${n(v)} of ${n(t)} XP`)}
  case 'LEVEL':{const v=ctx.xp(),need=100*Math.pow(Math.max(1,t)-1,2);return P(v,need,`Level ${level(v)} now · ${n(v)} of ${n(need)} XP`)}
  case 'COUNT_COMPLETIONS':{const v=ctx.comps();return P(v,t,`${n(v)} of ${n(t)} done`)}
  case 'OVERALL_STREAK':{const v=ctx.streak();return P(v,t,`${v} of ${t} days`)}
  case 'BEST_HABIT_STREAK':{const v=ctx.bestHabit();return P(v,t,`Best so far: ${v} of ${t} days`)}
  case 'FULL_DAY':{const v=ctx.fullDays();return P(v,t,`${v} of ${t} full days`)}
  case 'CATEGORY_TIME':{const v=actualMinutes(state.completions.filter(c=>c.categoryId===a.categoryId));return P(v,t,`${fmtHours(v)} of ${fmtHours(t)}`)}
  case 'CATEGORY_XP':{const v=ctx.pos().filter(c=>c.categoryId===a.categoryId).reduce((s,c)=>s+Number(c.finalXp||0),0);return P(v,t,`${n(v)} of ${n(t)} XP`)}
  case 'EVERY_CATEGORY':{const ac=activeCategories(),v=ac.filter(c=>state.completions.some(x=>x.categoryId===c.id)).length;return P(v,ac.length,`${v} of ${ac.length} categories`)}
  case 'BALANCE_PERIOD':{const v=ctx.week();return v===null?{v:0,t,pct:0,txt:`Needs ${t}+ this week`}:P(v,t,`${v} this week · needs ${t}`)}
  case 'COUNT_TASK_COMPLETIONS':{const v=ctx.pos().filter(c=>habit(c.habitId)?.isTask).length;return P(v,t,`${n(v)} of ${n(t)} tasks`)}
  case 'WEEKEND_COMPLETIONS':{const v=ctx.pos().filter(c=>[0,6].includes(parseDate(c.date).getDay())).length;return P(v,t,`${n(v)} of ${n(t)} at weekends`)}
  case 'DISTINCT_HABITS_COMPLETED':{const v=new Set(ctx.pos().map(c=>c.habitId)).size;return P(v,t,`${v} of ${t} different`)}
  default:return {v:0,t,pct:null,txt:''};
 }
}
function achIconId(a){if((a.type==='CATEGORY_TIME'||a.type==='CATEGORY_XP')&&cat(a.categoryId))return resolveCategoryIconId(cat(a.categoryId));return achFamily(a)[2]}
function achBadge(a,tier,earned,pct,cls=''){
 const icon=`<svg class="hi"><use href="#hi-${achIconId(a)}"></use></svg>`;
 if(earned)return `<span class="bdg t-${tier}${cls?' '+cls:''}" aria-hidden="true"><span class="bdg-in">${icon}</span></span>`;
 const r=26,c=2*Math.PI*r,p=Math.max(0,Math.min(100,pct||0));
 return `<span class="bdg lk${cls?' '+cls:''}" aria-hidden="true"><svg class="bdg-ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="#E9E1D0" stroke-width="5"/>${p>0?`<circle cx="32" cy="32" r="${r}" fill="none" stroke="#3E8E5F" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c*p/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>`:''}</svg><span class="bdg-in">${icon}</span></span>`;
}
function achModel(){
 const ctx=achProgressCtx(),earned=new Map(state.userAchievements.map(x=>[x.achievementId,x])),tiers=achTiers(state.achievements);
 return state.achievements.map(a=>{const e=earned.get(a.id);return {a,earned:!!e,at:e?e.earnedAt:null,tier:tiers.get(a.id)||'g',fam:achFamily(a)[0],p:e?null:achProgress(a,ctx)}});
}
function agoText(ts){const d=Math.round((Date.now()-ts)/86400000);return d<=0?'today':d===1?'yesterday':d<14?`${d} days ago`:`on ${shortDate(dateKey(new Date(ts)))}`}
function achievementsView(){
 if(!dashUi.achInit){dashUi.achInit=true;for(const k of ACH_FOLDED_BY_DEFAULT)if(!dashUi.collapsed.includes(k))dashUi.collapsed.push(k);saveDashUi()}
 const all=achModel(),got=all.filter(x=>x.earned),latest=got.slice().sort((x,y)=>(y.at||0)-(x.at||0))[0];
 const next=all.filter(x=>!x.earned&&x.p&&x.p.pct!==null&&x.a.active!==false).sort((x,y)=>y.p.pct-x.p.pct).slice(0,3);
 const pct=all.length?got.length/all.length*100:0,R=26,C=2*Math.PI*R;
 const ring=`<svg class="as-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="#EFE6D3" stroke-width="7"/>${pct>0?`<circle cx="32" cy="32" r="${R}" fill="none" stroke="#3E8E5F" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C*pct/100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>`:''}<text x="32" y="35" text-anchor="middle" class="rbig">${got.length}</text><text x="32" y="45" text-anchor="middle" class="rsm">OF ${all.length}</text></svg>`;
 const lat=latest?`<button type="button" class="asl" data-ach-open="${esc(latest.a.id)}">${achBadge(latest.a,latest.tier,true,0,'sm')}<span><b>${esc(latest.a.name)}</b><small>Earned ${agoText(latest.at)}</small></span></button>`:'<p class="muted small" style="margin:0">Nothing yet. Your first one is close!</p>';
 const nextHtml=next.map(x=>`<button type="button" class="nu-r" data-ach-open="${esc(x.a.id)}">${achBadge(x.a,x.tier,false,x.p.pct,'sm')}<span class="lr-main"><b>${esc(x.a.name)}</b><span class="nu-bar"><i style="width:${x.p.pct.toFixed(1)}%"></i></span><small>${esc(x.p.txt)}</small></span><span class="nu-pct">${Math.floor(x.p.pct)}%</span></button>`).join('');
 const summary=`<div class="panel ach-sum"><div class="as-top">${ring}<div class="as-latest"><span class="tri-lab">Latest</span>${lat}</div></div>${next.length?`<div class="sub-h">Next up</div>${nextHtml}`:''}</div>`;
 const fams=ACH_FAMILIES.map(([key,label])=>{
  const items=all.filter(x=>x.fam===key);if(!items.length)return '';
  const order=ACH_FAMILIES.find(f=>f[0]===key)[3],e=items.filter(x=>x.earned).length;
  items.sort((x,y)=>(order.indexOf(x.a.type)-order.indexOf(y.a.type))||(Number(x.a.target||0)-Number(y.a.target||0)));
  return dashSection('ach:'+key,label,{summary:`${e} of ${items.length}`,actions:`<span class="lh-count">${e} of ${items.length}</span><span class="grow"></span>`,cls:'ach-fam'},()=>`<div class="bgrid">${items.map(x=>`<button type="button" class="bc${x.earned?' got':''}" data-ach-open="${esc(x.a.id)}" aria-label="${esc(x.a.name)}: ${x.earned?'earned':x.p&&x.p.pct!==null?Math.floor(x.p.pct)+'% of the way':'not earned yet'}">${achBadge(x.a,x.tier,x.earned,x.p?x.p.pct:0)}<small>${esc(x.a.name)}</small>${!x.earned&&x.p&&x.p.pct?`<em>${Math.floor(x.p.pct)}%</em>`:''}</button>`).join('')}</div>`);
 }).join('');
 return `<section class="page ach-page"><div class="dhead"><div class="dhead-t"><h2>Achievements</h2></div><button class="pill-btn" data-new-ach>${iconSvg('plus')}New</button></div>${summary}${fams}</section>`;
}
function achSheet(id){
 const all=achModel(),x=all.find(y=>y.a.id===id);if(!x)return;
 const fam=achFamily(x.a),a=x.a;
 let prog='';
 if(x.earned)prog=`<div class="ad-earned">${iconSvg('tick')} Earned ${agoText(x.at)}</div>`;
 else if(x.p&&x.p.pct!==null){
  let pace='';
  if(a.type==='XP'||a.type==='LEVEL'){const per=periodXp(addDays(todayKey(),-27),todayKey())/28,left=x.p.t-x.p.v;if(per>0&&left>0){const d=Math.ceil(left/per);pace=`About ${d<14?plural(d,'day'):d<70?plural(Math.round(d/7),'week'):plural(Math.round(d/30),'month')} away at your 28-day pace (${Math.round(per)} XP a day)`}}
  prog=`<div class="ad-prog"><span class="nu-bar big"><i style="width:${x.p.pct.toFixed(1)}%"></i></span><div class="ad-pt"><b>${esc(x.p.txt)}</b><span>${Math.floor(x.p.pct)}%</span></div>${pace?`<small class="muted">${pace}</small>`:''}</div>`;
 }else prog='<div class="ad-earned dim">Not earned yet</div>';
 const sibs=all.filter(y=>y.a.type===a.type&&y.a.id!==a.id).sort((p,q)=>Number(p.a.target||0)-Number(q.a.target||0));
 const near=sibs.filter(y=>Number(y.a.target||0)<Number(a.target||0)).slice(-1).concat(sibs.filter(y=>Number(y.a.target||0)>=Number(a.target||0)).slice(0,2));
 const also=near.length?`<div class="ad-next"><span class="tri-lab">Also in ${esc(fam[1])}</span>${near.map(y=>`<button type="button" class="ad-row" data-ach-open="${esc(y.a.id)}">${achBadge(y.a,y.tier,y.earned,y.p?y.p.pct:0,'xs')}<span>${esc(y.a.name)}<small>${y.earned?'Earned '+agoText(y.at):y.p&&y.p.pct!==null?Math.floor(y.p.pct)+'%':''}</small></span></button>`).join('')}</div>`:'';
 const custom=!defaultAchievements().some(d=>d.id===a.id);
 sheet(a.name,`<div class="sh2 ad-head"><span class="grow"></span><button type="button" class="xbtn" data-close aria-label="Close">${iconSvg('x')}</button></div><div class="ach-d">${achBadge(a,x.tier,x.earned,x.p?x.p.pct:0,'xl')}<span class="tier-l">${TIER_NAMES[x.tier]} · ${esc(fam[1])}</span><b class="ad-n">${esc(a.name)}</b><p>${esc(a.description||'')}</p>${prog}${also}${custom?`<div class="ssh-foot"><button type="button" class="link-dim2 red" data-del-ach="${esc(a.id)}">Delete this achievement</button></div>`:''}</div>`);
}

/* ---------------- "Achievement unlocked" (v2.24, P1) ---------------- */
// Newly earned achievements queue here and are celebrated one at a time. Only achievements earned
// live on this device pop up: the first check after the app opens, after sync brings in data, or
// after an import is silent (achStateRef notices that `state` was replaced).
const achQueue=[];let achStateRef=null,achPopTimer=null;
// (Automated test browsers skip the pop-up unless a test asks for it, so older tests that build up
// history in one go aren't covered by a celebration.)
function queueAchievementPopups(){if(!achQueue.length||$('achPop'))return;if(navigator.webdriver&&!window.__achPopTest){achQueue.length=0;return}clearTimeout(achPopTimer);achPopTimer=setTimeout(showAchPopup,650)}
function playFanfare(){
 if(dashUi.sound===false)return;
 try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  const ctx=audioCtx;if(ctx.state==='suspended')ctx.resume();
  const t=ctx.currentTime+0.04;
  const tone=(f,at,dur,vol,type)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);g.gain.setValueAtTime(0.0001,t+at);g.gain.linearRampToValueAtTime(vol,t+at+0.012);g.gain.exponentialRampToValueAtTime(0.0008,t+at+dur);o.connect(g);g.connect(ctx.destination);o.start(t+at);o.stop(t+at+dur+0.05)};
  [[523.25,0],[659.25,0.11],[783.99,0.22],[1046.5,0.34]].forEach(([f,d],i)=>{const last=i===3;tone(f,d,last?1.1:0.22,last?0.2:0.16,'triangle');tone(f*2,d,last?0.8:0.16,0.035,'sine')});
  tone(523.25,0.34,1.2,0.07,'sine');tone(659.25,0.34,1.2,0.05,'sine');
  [2093,2637,3136,2637,3520].forEach((f,i)=>tone(f,0.6+i*0.055,0.25,0.03,'sine'));
 }catch{}
 try{if(navigator.vibrate)navigator.vibrate([30,40,30,40,90])}catch{}
}
function achPopHtml(){
 const id=achQueue[0],x=achModel().find(y=>y.a.id===id);if(!x)return '';
 const n=achQueue.length,earnedN=state.userAchievements.length,fam=achFamily(x.a);
 const conf=Array.from({length:30},()=>`<i style="--x:${Math.round(Math.random()*300-150)}px;--y:${Math.round(-60-Math.random()*150)}px;--r:${Math.round(Math.random()*600-300)}deg;--d:${Math.round(Math.random()*180)}ms;background:${['#E2B257','#3E8E5F','#F2D7A0','#2563eb','#db2777','#E2B257'][Math.floor(Math.random()*6)]}"></i>`).join('');
 return `<div class="ap-scrim" data-ach-pop="close"></div><div class="ap-card" role="dialog" aria-modal="true" aria-labelledby="apTitle">${n>1?`<div class="ap-q" aria-hidden="true">${achQueue.map((_,i)=>`<i class="${i===0?'on':''}"></i>`).join('')}</div>`:''}<div class="ap-badge"><div class="ap-rays"></div><div class="ap-conf">${conf}</div>${achBadge(x.a,x.tier,true,0,'pop')}<span class="ap-shine"></span></div><span class="ap-eye">Achievement unlocked</span><b class="ap-n" id="apTitle">${esc(x.a.name)}</b><p>${esc(x.a.description||'')}</p><span class="tier-l">${TIER_NAMES[x.tier]} · ${esc(fam[1])} · ${earnedN} of ${state.achievements.length}</span><div class="ap-btns">${n>1?`<button type="button" class="btn primary" data-ach-pop="next">Next</button><span class="ap-count">1 of ${n}</span>`:`<button type="button" class="btn primary" data-ach-pop="close">Nice!</button><button type="button" class="link-dim2" data-ach-pop="all">See all achievements</button>`}</div></div>`;
}
function showAchPopup(){
 while(achQueue.length&&!state.achievements.some(a=>a.id===achQueue[0]))achQueue.shift();
 if(!achQueue.length||onboarding)return;
 let el=$('achPop');
 if(!el){el=document.createElement('div');el.id='achPop';el.className='ach-pop';document.body.appendChild(el);
  el.addEventListener('click',e=>{const b=e.target.closest('[data-ach-pop]');if(!b)return;const act=b.dataset.achPop;achQueue.shift();
   if(act==='next'&&achQueue.length){showAchPopup();return}
   closeAchPopup();if(act==='all'){achQueue.length=0;closeModal();state.route='achievements';render();scrollTo(0,0)}else if(achQueue.length)queueAchievementPopups()});}
 el.innerHTML=achPopHtml();el.classList.remove('anim');void el.offsetWidth;el.classList.add('anim');
 el.querySelector('.ap-btns .btn')?.focus({preventScroll:true});
 playFanfare();
}
function closeAchPopup(){const el=$('achPop');if(el)el.remove()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('achPop')){achQueue.shift();closeAchPopup();if(achQueue.length)queueAchievementPopups()}});

/* ---------------- Settings (v2.24, G1): grouped list, a page per topic, saves as you go ---------------- */
let settingsPage='';
const SET_STEPS={maxMultiplier:[1,5,0.25],weightWindow:[1,90,1],minEvidence:[0,50,1],neglectThreshold:[1,50,1],linearSensitivity:[0,10,0.25],catchupWindowDays:[1,30,1],catchupMaxPerHabit:[1,10,1]};
const SET_INFO={
 dynamic:['Balance boost','When a category falls behind the share of your effort you want it to have, its habits earn extra XP; categories you\'re ahead on earn a little less. It nudges you to keep things balanced. Turn it off and every habit always earns its normal XP.'],
 model:['How the boost is worked out','Ratio compares how much you\'re doing in a category with its target, as a ratio. Linear goes by how many points a category is off its target, the same way the Balance score does, so bigger categories that fall behind get a bigger nudge. Try either; switching doesn\'t change XP you\'ve already earned.'],
 strength:['Strength','How strongly the Ratio method reacts to a category being behind or ahead. Gentle barely nudges; Strong reacts quickly.'],
 sensitivity:['Sensitivity','How strongly the Linear method reacts to each point a category is off its target. Higher means a bigger boost (or cut) for the same gap.'],
 max:['Biggest boost','The most a habit\'s XP can be multiplied by when its category is very behind. 2× means a 10 XP habit can earn up to 20 XP.'],
 window:['Days looked at','How many recent days are compared with your targets when working out the boost.'],
 evidence:['Completions needed before a cut','A category\'s XP is only ever reduced once you\'ve completed this many of its habits in the days looked at, so one early tick can\'t make it look over-done.'],
 neglect:['Misses for the full boost','How many missed habits in a category it takes to reach the full boost. Fewer misses give part of the boost, so it builds up gradually.'],
 penalty:['Missed habits','When a habit with a penalty isn\'t done, it costs some XP. This chooses how far that can pull your totals down. Either way, XP you\'ve already earned on other days is shown honestly.'],
};
function setRow(icon,col,bg,title,sub,right,attrs=''){return `<${attrs?'button type="button"':'div'} class="set-row"${attrs?' '+attrs:''}><span class="sr-ic" style="--c:${col};--bg:${bg}">${iconSvg(icon)}</span><span class="sr-t"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span>${right===undefined?iconSvg('right','chev-r'):right}</${attrs?'button':'div'}>`}
function setSwitch(attr,on,label){return `<input type="checkbox" class="sw-in" ${attr} ${on?'checked':''} aria-label="${esc(label)}">`}
function setStepper(key,val,unit,disabled){const [lo,hi]=SET_STEPS[key];const v=Number(val);return `<span class="stp2${disabled?' dis':''}"><button type="button" data-set-step="${key}:-1" aria-label="Less" ${disabled||v<=lo?'disabled':''}>${iconSvg('minus')}</button><b>${Number.isInteger(v)?v:v.toFixed(2).replace(/0$/,'')}<small>${unit}</small></b><button type="button" data-set-step="${key}:1" aria-label="More" ${disabled||v>=hi?'disabled':''}>${iconSvg('plus')}</button></span>`}
function setSeg(attr,opts,cur,disabled){return `<span class="seg2${disabled?' dis':''}" role="group">${opts.map(([v,l])=>`<button type="button" ${attr}="${v}" class="${v===cur?'on':''}" aria-pressed="${v===cur}" ${disabled?'disabled':''}>${l}</button>`).join('')}</span>`}
function infoBtn(k){return `<button type="button" class="i-b" data-set-info="${k}" aria-label="What is ${esc(SET_INFO[k][0])}?">${iconSvg('info')}</button>`}
function subHead(title){return `<div class="subh"><button type="button" class="icon-btn icon-only" data-set-page="" aria-label="Back to Settings">${iconSvg('left')}</button><h2>${title}</h2></div>`}
function nextHolidayText(){const t=todayKey(),now=state.holidays.find(h=>h.active!==false&&t>=h.start&&(!h.end||t<=h.end));if(now)return `On holiday now${now.end?' until '+shortDate(now.end):''}`;const n=state.holidays.filter(h=>h.active!==false&&h.start>t).sort((a,b)=>a.start.localeCompare(b.start))[0];return n?`Next: ${esc(n.label)}, ${shortDate(n.start)}${n.end&&n.end!==n.start?' – '+shortDate(n.end):''}`:'None planned'}
function scoringSummary(){
 const s=state.settings,on=s.dynamicWeightingEnabled!==false;
 const a=on?`When a category falls behind its target, its habits earn up to <b>${Number(s.maxMultiplier)}× their normal XP</b>, and categories you're ahead on earn a little less. This looks at the last ${plural(Number(s.weightWindow),'day')}.`:'<b>Every habit earns its normal XP.</b> Nothing is boosted or reduced to keep your categories balanced.';
 const b=s.penaltyFloorMode==='daily'?'Missing a habit with a penalty costs XP, but <b>a day never goes below 0 XP</b>, so one bad day can\'t take XP away from any other day.':'Missing a habit with a penalty costs XP. <b>A bad day can end below 0 XP</b>, and that carries into your weekly and monthly totals until you earn it back. <b>Your all-time total never goes below 0.</b>';
 return `<div class="plain"><b>Summary of your current settings</b><p>${a}</p><p>${b}</p></div>`;
}
function settingsHome(){
 const s=state.settings;
 let sync;
 if(IN_APPS_SCRIPT)sync=setRow('cloud','#2F7A4E','#E2F1E7','Sync',esc(syncStatus.text||'Google Drive backup'),undefined,'data-set-page="sync"');
 else if(syncOn()){const when=fmtSyncedAt();sync=setRow('cloud','#2F7A4E','#E2F1E7','Sync',`<span class="syn">●</span> ${esc(syncStatus.text||'Connected')}${when?' · checked '+when:''}`,undefined,'data-set-page="sync"')}
 else sync=setRow('cloud','#64748b','#EEF1F5','Sync','Off · your data is only on this device','<button type="button" class="pill-btn" data-sync-connect>Connect</button>');
 const install=installAvailable()?`<div class="install-panel">${setRow('download','#2563eb','#E6EEFB','Install the app','Its own icon, full screen and works offline','<button type="button" class="pill-btn" data-install-app>Install</button>')}</div>`:'';
 const name=`<label class="set-row">${`<span class="sr-ic" style="--c:#0F3D2E;--bg:#E8F0EB">${iconSvg('users')}</span>`}<span class="sr-t"><b>Your name</b><small>Used in the greeting</small></span><input id="set-user-name" class="set-in" maxlength="40" autocomplete="given-name" value="${esc(s.userName||'')}" placeholder="Add"></label>`;
 return `<div class="dhead"><div class="dhead-t"><h2>Settings</h2></div></div>
<div class="sgrp">You</div><div class="panel sp">${name}${sync}${install}</div>
<div class="sgrp">This device</div><div class="panel sp"><label class="set-row"><span class="sr-ic" style="--c:#7c3aed;--bg:#F0ECF8">${iconSvg('music')}</span><span class="sr-t"><b>Sound &amp; vibration</b><small>The completion blink and the achievement fanfare. Set on each device.</small></span>${setSwitch('data-sound-toggle',dashUi.sound!==false,'Sound and vibration')}</label></div>
<div class="sgrp">Planning</div><div class="panel sp">${setRow('sun','#2F7A4E','#E2F1E7','Holidays',nextHolidayText(),undefined,'data-set-page="holidays"')}${setRow('repeat','#C46A1C','#FDF1DC','Catch up',`Last ${plural(Math.max(1,Math.round(Number(s.catchupWindowDays)||7)),'day')} · up to ${Math.max(1,Math.round(Number(s.catchupMaxPerHabit)||2))} per habit`,undefined,'data-set-page="catchup"')}<label class="set-row"><span class="sr-ic" style="--c:#db2777;--bg:#FBE7F0">${iconSvg('target')}</span><span class="sr-t"><b>Equal category targets</b><small>Every active category gets the same share of your effort</small></span>${setSwitch('id="auto-equal"',!!s.autoEqual,'Equal category targets')}</label></div>
<div class="sgrp">Dashboard</div><div class="panel sp">${setRow('grid','#2563eb','#E6EEFB','Customise Dashboard','Which stats, sections and streaks it shows',undefined,'data-set-page="dashboard"')}<div class="set-row col"><span class="sr-ic" style="--c:#2563eb;--bg:#E6EEFB">${iconSvg('cal')}</span><span class="sr-t"><b>"This year" means</b><small>Used by the year figures everywhere</small></span>${setSeg('data-year-mode',[['calendar','1 Jan – 31 Dec'],['trailing','Last 12 months']],s.yearMode==='trailing'?'trailing':'calendar')}</div></div>
<div class="sgrp">Advanced</div><div class="panel sp">${setRow('sliders','#64748b','#EEF1F5','Scoring &amp; weighting',s.dynamicWeightingEnabled!==false?`Balance boost on · up to ${Number(s.maxMultiplier)}× · ${s.penaltyFloorMode==='daily'?'each day stops at 0':'all-time total stops at 0'}`:`Balance boost off · ${s.penaltyFloorMode==='daily'?'each day stops at 0':'all-time total stops at 0'}`,undefined,'data-set-page="scoring"')}</div>
<div class="sgrp">Data</div><div class="panel sp">${setRow('down','#64748b','#EEF1F5','Export a backup','Save everything as a file','', 'data-export')}${setRow('up','#64748b','#EEF1F5','Import a backup','Replace this device\'s data from a file','','data-import')}${setRow('trash','#B42318','#FDECEA','<span class="red">Reset this device</span>',syncOn()?'Back to the example habits; also replaces your synced backup':'Back to the example habits','','data-reset')}</div>
<p class="muted small set-foot">Changes save as you make them.</p>`;
}
function settingsScoring(){
 const s=state.settings,on=s.dynamicWeightingEnabled!==false,lin=s.weightingModel==='linear',off=!on;
 const mode=s.penaltyFloorMode==='daily'?'daily':'cumulative';
 const radio=(v,t,d)=>`<button type="button" class="rcard${mode===v?' on':''}" data-penalty-mode="${v}" aria-pressed="${mode===v}"><span class="rd"></span><span><b>${t}</b><small>${d}</small></span></button>`;
 return `${subHead('Scoring &amp; weighting')}${scoringSummary()}
<div class="sgrp">Balance boost ${infoBtn('dynamic')}</div><div class="panel sp${off?' dim-all':''}">
<label class="opt2"><span><b>Balance boost</b><small>Extra XP for categories that are falling behind</small></span>${setSwitch('id="set-dynamic-enabled" data-set-toggle="dynamicWeightingEnabled"',on,'Balance boost')}</label>
<div class="opt2 col"><span class="ol">How it's worked out ${infoBtn('model')}</span>${setSeg('data-set-model',[['ratio','Ratio'],['linear','Linear']],lin?'linear':'ratio',off)}</div>
${lin?`<div class="opt2"><span class="ol">Sensitivity ${infoBtn('sensitivity')}</span>${setStepper('linearSensitivity',s.linearSensitivity,'',off)}</div>`:`<div class="opt2 col"><span class="ol">Strength ${infoBtn('strength')}</span>${setSeg('data-set-strength',[['Gentle','Gentle'],['Moderate','Moderate'],['Strong','Strong']],s.strength||'Moderate',off)}</div>`}
<div class="opt2"><span class="ol">Biggest boost ${infoBtn('max')}</span>${setStepper('maxMultiplier',s.maxMultiplier,'×',off)}</div>
<div class="opt2"><span class="ol">Days looked at ${infoBtn('window')}</span>${setStepper('weightWindow',s.weightWindow,' days',off)}</div>
<div class="opt2"><span class="ol">Completions needed before a cut ${infoBtn('evidence')}</span>${setStepper('minEvidence',s.minEvidence,'',off)}</div>
<div class="opt2"><span class="ol">Misses for the full boost ${infoBtn('neglect')}</span>${s.neglectThresholdLinked?'':setStepper('neglectThreshold',s.neglectThreshold,'',off)}</div>
<label class="opt2 sub"><span><small>Use the same number as "Completions needed before a cut"</small></span>${setSwitch('id="set-neglect-linked" data-set-toggle="neglectThresholdLinked"',!!s.neglectThresholdLinked,'Use the same number')}</label></div>
<div class="sgrp">Missed habits ${infoBtn('penalty')}</div><div class="panel sp">${radio('cumulative','Only the all-time total stops at 0','A bad day can end below 0 XP, and that shortfall counts in your weekly and monthly totals until you earn it back. Your all-time total never goes below 0.')}${radio('daily','Each day stops at 0','Missing things can wipe out a day\'s XP, but a day never goes below 0, so one bad day can\'t take XP away from any other day or total.')}</div>
<p class="muted small set-foot">Changes save as you make them, and never change XP you've already earned.</p>`;
}
function settingsCatchup(){
 const s=state.settings;
 return `${subHead('Catch up')}<div class="plain"><b>What this does</b><p>The Day tab's <b>Catch up</b> box lists habits you missed recently, so you can still tick them off. These choose how far back it looks and how many missed days it shows for each habit (the most recent ones). Holiday days never appear.</p></div>
<div class="panel sp"><div class="opt2"><span><b>Look back</b><small>How many days the box checks</small></span>${setStepper('catchupWindowDays',Math.max(1,Math.round(Number(s.catchupWindowDays)||7)),' days')}</div><div class="opt2"><span><b>Per habit</b><small>Most missed days shown for one habit</small></span>${setStepper('catchupMaxPerHabit',Math.max(1,Math.round(Number(s.catchupMaxPerHabit)||2)),'')}</div></div>`;
}
function settingsDashboard(){
 const dm=dashMetrics(),picks=state.settings.dashboardStreakPicks||[];
 const rows=METRIC_FAMILIES.map(([fam,famLabel])=>`<div class="dc-r"><b>${esc(famLabel)}</b><div class="pchips sm">${METRIC_PERIODS.map(([p,pl])=>{const on=dashMetricOn(fam,p);return `<button type="button" class="pchip${on?' on':''}" data-dash-metric="${fam}:${p}" aria-pressed="${on}">${esc(pl)}</button>`}).join('')}</div></div>`).join('');
 const secs=`<label class="opt2"><span><b>Main streak on the level card</b></span>${setSwitch('data-dash-metric="streak:main"',dm.streak!==false,'Main streak on the level card')}</label>`+DASH_SECTIONS.map(([key,label])=>`<label class="opt2"><span><b>${esc(label)}</b></span>${setSwitch(`data-dash-section="${key}"`,dashVisible(key),label)}</label>`).join('');
 const opts=[...activeHabits().filter(h=>h.streakEnabled).map(h=>({type:'habit',id:h.id,name:h.name})),...state.streaks.map(s=>({type:'custom',id:s.id,name:s.name}))];
 const pk=(o)=>picks.some(p=>p.type===o.type&&p.id===o.id);
 const chips=`<button type="button" class="pchip${picks.length?'':' on'}" data-dash-pick="" aria-pressed="${!picks.length}">Automatic</button>`+opts.map(o=>`<button type="button" class="pchip${pk(o)?' on':''}" data-dash-pick="${o.type}:${esc(o.id)}" aria-pressed="${pk(o)}">${esc(o.name)}</button>`).join('');
 return `${subHead('Customise Dashboard')}<div class="sgrp">Your stats card</div><div class="panel sp"><p class="muted small dc-note">Tap the periods each number can show. A period appears as a chip on the card if any of its numbers is on.</p>${rows}</div><div class="sgrp">Sections</div><div class="panel sp">${secs}</div><div class="sgrp">Streaks shown</div><div class="panel sp"><div class="pchips sm">${chips}</div><p class="muted small dc-note">Automatic shows every habit that has a streak. Pick any to show just those.</p></div>`;
}
function settingsHolidays(){
 const t=todayKey(),list=state.holidays.slice().sort((a,b)=>b.start.localeCompare(a.start));
 const row=h=>{const d=parseDate(h.start),days=h.end?daysBetween(h.start,h.end)+1:0,now=h.active!==false&&t>=h.start&&(!h.end||t<=h.end);
  return `<div class="hol-r${h.end&&h.end<t?' past':''}"><span class="hd"><b>${d.getDate()}</b><small>${MONTHS[d.getMonth()].slice(0,3).toUpperCase()}</small></span><button type="button" class="hol-t" data-edit-holiday="${esc(h.id)}"><b>${esc(h.label)}${now?' <span class="cd-pill">Now</span>':''}</b><small>${shortDay(h.start)} ${MONTHS[d.getMonth()].slice(0,3)}${h.end?` – ${shortDay(h.end)} ${MONTHS[parseDate(h.end).getMonth()].slice(0,3)} · ${plural(days,'day')}`:' · until you turn it off'}</small></button><button type="button" class="lr-more" data-hol-menu="${esc(h.id)}" aria-label="Options for ${esc(h.label)}" aria-haspopup="menu">${iconSvg('more')}</button></div>`};
 const up=list.filter(h=>!h.end||h.end>=t).reverse(),past=list.filter(h=>h.end&&h.end<t);
 return `${subHead('Holidays')}<div class="plain g"><b>${iconSvg('sun')} While you're on holiday</b><p>Nothing counts against you: no penalties, missed habits never break a streak or lower your percentages, and nothing shows up to catch up on. Anything you <b>do</b> tick off still counts as normal: XP, streaks, percentages and achievements.</p></div>${up.length?`<div class="sgrp">Now &amp; coming up</div><div class="panel sp">${up.map(row).join('')}</div>`:''}${past.length?`<div class="sgrp">Past</div><div class="panel sp">${past.map(row).join('')}</div>`:''}<button type="button" class="add-wide" data-new-holiday>${iconSvg('plus')}Add a holiday</button>`;
}
function settingsView(){
 const p=settingsPage;
 const body=p==='scoring'?settingsScoring():p==='catchup'?settingsCatchup():p==='dashboard'?settingsDashboard():p==='holidays'?settingsHolidays():p==='sync'?`${subHead('Sync')}${syncPanel()}`:settingsHome();
 return `<section class="page settings-page">${body}</section>`;
}
// Clicks for the Settings pages (and the new streak / achievement sheets). Returns true when handled.
function v223Click(b,d){
 if(d.setPage!==undefined){settingsPage=d.setPage;render();scrollTo(0,0);return true}
 if(d.setInfo){const [t,x]=SET_INFO[d.setInfo]||[];if(t)sheet(t,`${sheetHead(t)}<p class="info-p">${esc(x)}</p>`);return true}
 if(d.setStep){const [k,dir]=d.setStep.split(':'),[lo,hi,st]=SET_STEPS[k]||[];if(st===undefined)return true;const v=Math.round((Number(state.settings[k])+Number(dir)*st)*100)/100;state.settings[k]=Math.min(hi,Math.max(lo,v));save();render();return true}
 if(d.setModel){state.settings.weightingModel=d.setModel==='linear'?'linear':'ratio';save();render();return true}
 if(d.setStrength){state.settings.strength=d.setStrength;save();render();return true}
 if(d.penaltyMode){state.settings.penaltyFloorMode=d.penaltyMode==='daily'?'daily':'cumulative';save();render();return true}
 if(d.yearMode){state.settings.yearMode=d.yearMode==='trailing'?'trailing':'calendar';save();render();return true}
 if(d.dashMetric&&b.tagName==='BUTTON'){const [fam,p]=d.dashMetric.split(':');const dm=state.settings.dashboardMetrics=state.settings.dashboardMetrics||defaultDashboardMetrics();const cur=dashMetrics()[fam]||[];dm[fam]=cur.includes(p)?cur.filter(x=>x!==p):METRIC_PERIODS.map(([q])=>q).filter(q=>q===p||cur.includes(q));save();render();return true}
 if(d.dashPick!==undefined){let picks=state.settings.dashboardStreakPicks||[];if(!d.dashPick)picks=[];else{const [type,id]=d.dashPick.split(':');picks=picks.some(x=>x.type===type&&x.id===id)?picks.filter(x=>!(x.type===type&&x.id===id)):[...picks,{type,id}]}state.settings.dashboardStreakPicks=picks;save();render();return true}
 if(d.holMenu){const h=state.holidays.find(x=>x.id===d.holMenu);if(h)openPopover(b,h.label,[{icon:'edit',label:'Edit',attr:`data-edit-holiday="${esc(h.id)}"`},{icon:'trash',label:'Delete',cls:'danger',attr:`data-del-holiday="${esc(h.id)}"`}]);return true}
 if(d.streakOpen){streakSheet(d.streakOpen);return true}
 if(d.achOpen){achSheet(d.achOpen);return true}
 return false;
}
function v223Change(t){
 if(t.matches('[data-set-toggle]')){state.settings[t.dataset.setToggle]=t.checked;save();render();return true}
 if(t.matches('input[data-dash-section]')){state.settings.dashboardSections=state.settings.dashboardSections||{};DASH_SECTIONS.forEach(([key])=>{state.settings.dashboardSections[key]=dashVisible(key)});state.settings.dashboardSections[t.dataset.dashSection]=t.checked;save();render();return true}
 if(t.matches('input[data-dash-metric="streak:main"]')){state.settings.dashboardMetrics=state.settings.dashboardMetrics||defaultDashboardMetrics();state.settings.dashboardMetrics.streak=t.checked;save();render();return true}
 return false;
}

const views={
 todo(){return todoScreen()},
 dashboard(){
  const k=todayKey(),dm=dashMetrics();
  // Only what's on screen is computed: the stats card works out just its selected period, and a
  // folded section builds only its one-line summary.
  const xp=lifetimeXp();
  const mainDef=primaryOverallStreakDef();
  const streak=dm.streak!==false?{...computeStreakDetail(mainDef),rule:RULE_LABELS[mainDef.rule]||mainDef.rule}:null;
  const streakItems=dashVisible('streaksBox')?dashboardStreakItems():[];
  const streaksTitle=(streakItems.length===0||streakItems.every(x=>x.kind==='habit'))?'Habit streaks':'Streaks';
  const categoryBalanceHtml=dashVisible('categoryBalance')?categoryBalanceSection(state.settings.categoryBalancePeriod||'day',k):'';
  const streaksPanel=dashVisible('streaksBox')?dashStreaksSection(streaksTitle,streakItems):'';
  let todayHabitsPanel='';
  if(dashVisible('todayHabits')){
   const os=metrics(k,k).os,done=os.filter(o=>o.completion&&Number(o.completion.ratio)>=1).length;
   todayHabitsPanel=dashSection('todayHabits',"Today's habits & tasks",{actions:`<span class="lh-count">${os.length?`${done} of ${os.length}`:''}</span><button class="icon-btn icon-only" data-date="${k}" aria-label="Open today in the Day tab" title="Open the Day tab">${iconSvg('open')}</button>`,summary:os.length?`${done} of ${os.length} done`:'Nothing due'},()=>checklist(os,{menu:false,doneKey:'done:dash',empty:'Nothing scheduled for today.'}));
  }
  const bottom=(todayHabitsPanel&&streaksPanel)?`<div class="grid two dash-bottom">${streaksPanel}${todayHabitsPanel}</div>`:(streaksPanel+todayHabitsPanel);
  return `<section class="page"><div class="hero"><div><h2>${currentGreeting()}${state.settings.userName?', '+esc(state.settings.userName):''}</h2><p class="muted">${fmtDate(k)}</p></div>${dashLevelCard(xp,streak)}</div>${dashHolidayCard(currentHoliday())}${statsSection(k,dm)}${categoryBalanceHtml}${bottom}</section>`;
 },
 day(){
  const k=state.selectedDate,m=metrics(k,k);
  return `<section class="page day-page">${dayHeader(k)}${weekStrip(k)}${dayStatsCard(k,m)}${dayListPanel(k,m.os)}${k===todayKey()?catchupSection():''}</section>`;
 },
 habits(){return habitsTabView()},
 calendar(){return calendarView()},
 analytics(){return analyticsView()},
 achievements(){return achievementsView()
 },
 streaks(){return streaksView()},
 settings(){return settingsView()}
};
function trend(range){const {start,end}=periodBounds(range,state.selectedDate);let keys=[];const weeklyStep=range==='year'||range==='last365';if(range==='day')keys=[start];else{for(let k=start;k<=end;k=addDays(k,weeklyStep?7:1)){keys.push(k);if(keys.length>60)break}}const vals=keys.map(k=>{const m=metrics(k,weeklyStep?addDays(k,6):k);let v=state.analytics.metric==='balance'?balanceScore(m.cs):state.analytics.metric==='completion'?m.strictCompletion:state.analytics.metric==='time'?m.actual:m.xp;return {label:weeklyStep?parseDate(k).toLocaleDateString('en-GB',{month:'short',day:'numeric'}):parseDate(k).toLocaleDateString('en-GB',{day:'numeric',month:'short'}),value:typeof v==='number'?Math.round(v*10)/10:0}});const max=Math.max(...vals.map(x=>x.value),1);return vals.map(x=>({...x,height:x.value/max*180}))}
function categoryTimeRows(os,cs){return activeCategories().map(c=>{const p=os.filter(o=>o.habit.categoryId===c.id).reduce((n,o)=>n+Number(o.habit.duration||0),0),a=actualMinutes(cs.filter(x=>x.categoryId===c.id));return `<div class="cat-line"><div>${categoryBadge(c)} <span>${fmtM(p)} planned / ${fmtM(a)} actual</span></div>${progressBar(p?a/p*100:0)}</div>`}).join('')}
function habitPerformance(os,cs){return activeHabits().map(h=>{const oo=os.filter(o=>o.habit.id===h.id),cc=positiveCompletions(cs).filter(c=>c.habitId===h.id),pct=oo.length?cc.filter(c=>c.ratio>=1).length/oo.length*100:0;return `<div class="mini-row stat-row"><span>${esc(h.name)}</span><span class="num">${Math.round(pct)}% strict</span><b class="num">${cc.reduce((n,c)=>n+c.finalXp,0).toFixed(1)} XP</b></div>`}).join('')}
function insights(m){const out=[];const dist=activityDistribution(m.cs);if(m.scheduled)out.push({title:'Completion gap',text:`You fully completed ${m.full} of ${m.scheduled} scheduled opportunities in this period.`});if(m.planned)out.push({title:'Time adherence',text:`Actual time is ${Math.round(m.actual/m.planned*100)}% of planned time.`});if(dist.length){const hi=[...dist].sort((a,b)=>b.activity-a.activity)[0],lo=[...dist].sort((a,b)=>a.activity-b.activity)[0];out.push({title:'Most represented category',text:`${hi.name} accounts for ${hi.activity.toFixed(1)}% of the blended activity score.`});out.push({title:'Most underrepresented category',text:`${lo.name} is at ${lo.activity.toFixed(1)}% versus a ${lo.target}% target.`})}return out}
function streakCard(def){const {current,longest}=computeStreak(def);const scopeLabel=def.scope==='CATEGORY'?(cat(def.categoryId)?.name||'Undefined category'):'Overall';const ruleLabel=RULE_LABELS[def.rule]||def.rule;const exCount=(def.excludedDates||[]).length;return `<div class="panel"><div class="panel-head"><h3>${esc(def.name)}</h3><button class="btn danger" data-del-streak="${def.id}">Delete</button></div><div class="muted">${esc(scopeLabel)} · ${esc(ruleLabel)}</div><div class="big-progress">${current} day${current===1?'':'s'}</div><p class="muted">Best: ${longest} day${longest===1?'':'s'} · ${exCount} excluded date${exCount===1?'':'s'}</p><div class="modal-actions" style="justify-content:flex-start"><button class="btn" data-edit-streak="${def.id}">Edit</button><button class="btn" data-streak-dates="${def.id}">Excluded dates</button></div></div>`}

function modal(title,body){$('modal').className='modal';$('modal').innerHTML=`<div class="modal-box"><div class="modal-head"><h3>${esc(title)}</h3><button class="icon-btn" data-close>×</button></div><div>${body}</div></div>`}
function closeModal(){$('modal').className='modal hidden';$('modal').innerHTML=''}
function categoryOptions(selected=''){return state.categories.filter(c=>c.active).map(c=>`<option value="${c.id}" ${c.id===selected?'selected':''}>${esc(c.name)}</option>`).join('')}
function deleteRecordModal(h){
 // Deleting the habit/task definition itself is a different, more deliberate action than removing
 // one occurrence (see purgePenaltiesFor/offerUndo above) - it's rare, and by default it must never
 // silently erase real, earned XP history. So completions (both real ones and any automatic
 // penalties) are kept by default; purging them is an explicit, unchecked-by-default opt-in here,
 // and - unlike the occurrence-removal actions - this one is NOT offered an undo, since it can touch
 // an unbounded number of historical records rather than one clearly-scoped occurrence.
 const kind=h.isTask?'task':'habit';
 modal(`Delete ${esc(h.name)}?`,`<p class="muted">This removes the ${kind}${h.isTask?'':' and its schedules'} from your ${kind} database. Historical completion records (earned XP, and any automatic non-completion penalties) are kept by default, so your past scores are never silently changed.</p><label style="display:flex;align-items:flex-start;gap:10px;margin:10px 0;font-weight:400"><input type="checkbox" id="purge-history-check" style="margin-top:3px;flex:none"><span>Also permanently delete this ${kind}'s completion history (earned XP and any automatic penalties). <b>This cannot be undone.</b></span></label><div class="modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn danger" data-confirm-del="${h.id}">Delete ${kind==='task'?'Task':'Habit'}</button></div>`);
}
function updateScheduleFields(){const t=$('recurrence')?.value;const show=(id,v)=>{const e=$(id);if(e)e.style.display=v?'':'none'};show('interval-wrap',['EVERY_X_DAYS','EVERY_X_WEEKS','MONTHLY'].includes(t));show('days-wrap',['WEEKLY','EVERY_X_WEEKS'].includes(t));show('dom-wrap',t==='MONTHLY');show('specific-wrap',t==='SPECIFIC_DATE');}
/* ---------------- Sheets: the Complete, Add and New boxes (v2.18) ----------------
   On a phone these slide up from the bottom (swipe down or tap ✕ to close); on a computer they're a
   centred box. Form ids and field names are unchanged, so saving works exactly as before. */
function sheet(label,html){const m=$('modal'),prev=!m.classList.contains('hidden')&&m.classList.contains('sheet-modal')?m.querySelector('.modal-box'):null,same=prev&&prev.getAttribute('aria-label')===label,top=same?prev.scrollTop:0;m.className='modal sheet-modal';m.innerHTML=`<div class="modal-box sheet${same?' still':''}" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grab" aria-hidden="true"></div>${html}</div>`;if(same){m.querySelector('.modal-box').scrollTop=top;return}const f=$('modal').querySelector('.name-in,#pk-search,#complete-form input[type=number]');if(f&&matchMedia('(hover:hover)').matches)f.focus({preventScroll:true})}
function sheetHead(title,sub='',iconHtml=''){return `<div class="sh2">${iconHtml}<div class="sh2-t"><h3>${esc(title)}</h3>${sub?`<small>${sub}</small>`:''}</div><button type="button" class="xbtn" data-close aria-label="Close">${iconSvg('x')}</button></div>`}
// "Add a habit/task to a day" (A1): your list as tappable rows; the picked one shows its options.
function addToDaySheet(date,kind){
 const isTask=kind==='task',list=isTask?activeTasks():activeHabits(),word=isTask?'task':'habit',title=`Add a ${word} to ${shortDate(date)}`;
 const rows=list.map(h=>{const c=cat(h.categoryId);return `<button type="button" class="pk" data-pick-item="${esc(h.id)}" data-pick-name="${esc(h.name)}" aria-pressed="false"><span class="cat-ic" style="--c:${esc(c?.colour||'#94a3b8')}">${habitIconSvg(h)}</span><span class="lr-main"><b>${esc(h.name)}</b><small>${h.duration?`${Number(h.duration)} min`:'Untimed'}${c?' · '+esc(c.name):''}</small></span><span class="pk-ck">${iconSvg('tick')}</span></button>`}).join('');
 const opts=`<div class="pk-opts" id="pk-opts" hidden><label class="opt-row"><span>${iconSvg('clock')}Time <small>optional</small></span><input type="time" id="${isTask?'day-task-time':'day-time'}"></label>${isTask?'':`<label class="opt-row"><span>${iconSvg('repeat')}Repeat it from now on</span><input type="checkbox" class="sw-in" id="day-with-schedule"></label>`}</div>`;
 const search=list.length>6?`<label class="search">${iconSvg('search')}<input type="search" id="pk-search" placeholder="Find a ${word}…" aria-label="Find a ${word}" autocomplete="off"></label>`:'';
 sheet(title,`${sheetHead(title)}${search}<div class="pk-list" id="pk-list">${rows||`<p class="muted pk-empty">No ${word}s yet. Create one below.</p>`}</div>${opts}<button type="button" class="pk new" ${isTask?'data-add-new-task-day':'data-add-new-day'}>${iconSvg('plus')}<b>Create a new ${word}</b></button><input type="hidden" id="${isTask?'existing-day-task':'existing-day-habit'}" value="">${list.length?`<button type="button" class="btn primary bigbtn full" id="pk-add" ${isTask?'data-save-day-existing-task':'data-save-day-existing'} disabled>Choose a ${word}</button>`:''}`);
 const q=$('pk-search');
 if(q)q.addEventListener('input',()=>{const t=q.value.trim().toLowerCase();document.querySelectorAll('#pk-list .pk').forEach(b=>{b.hidden=!!t&&!b.textContent.toLowerCase().includes(t)});const o=$('pk-opts'),sel=document.querySelector('#pk-list .pk.sel');if(o&&sel)o.hidden=sel.hidden});
}
function pickItem(btn){
 const list=$('pk-list');if(!list)return;
 list.querySelectorAll('.pk').forEach(b=>{const on=b===btn;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',String(on))});
 const hidden=$('existing-day-habit')||$('existing-day-task');if(hidden)hidden.value=btn.dataset.pickItem;
 const o=$('pk-opts');if(o){btn.after(o);o.hidden=false}
 const add=$('pk-add');if(add){add.disabled=false;add.textContent=`Add ${btn.dataset.pickName}`}
}
function addDayModal(date){addToDaySheet(date,'habit')}
function addTaskDayModal(date){addToDaySheet(date,'task')}
// New/edit habit or task (N1): the everyday fields first, scoring switches folded under More options.
function itemForm(o){
 const h=o.h||null,isTask=o.kind==='task',cats=state.categories.filter(c=>c.active);
 const selCat=(h&&cats.some(c=>c.id===h.categoryId))?h.categoryId:cats[0]?.id;
 const sw=(name,label,sub,on,extra='')=>`<div class="opt-row tg"><label class="tg-l"><span><b>${label}</b><small>${sub}</small></span><input type="checkbox" class="sw-in" name="${name}" ${on?'checked':''}></label>${extra}</div>`;
 const dur=h?.duration??'';
 const catChips=cats.map(c=>`<label class="cchip" style="--c:${esc(c.colour)}"><input type="radio" name="categoryId" value="${esc(c.id)}" ${c.id===selCat?'checked':''} required>${iconSvg(resolveCategoryIconId(c))}<span>${esc(c.name)}</span></label>`).join('');
 const when=o.day?`<div class="fld two">${o.dateField?`<label class="fld-l"><span class="fl">Day</span><input type="date" name="date" required value="${esc(o.day)}"></label>`:''}<label class="fld-l"><span class="fl">Time <small>optional</small></span><input type="time" name="time"></label></div>`:'';
 const more=`<details class="more-d"${o.openMore?' open':''}><summary>More options</summary>
${sw('dynamic','Dynamic weighting','Adjusts its XP to keep your categories balanced',h?h.dynamic!==false:true)}
${isTask?'':sw('streakEnabled','Streak','Counts how many times in a row you do it',h?h.streakEnabled!==false:true)}
${sw('over','Allow going over','Extra time earns extra XP, up to',h?h.over!==false:true,`<label class="mini-num"><input type="number" name="maxCompletion" min="1" step="0.1" value="${esc(h?.maxCompletion||2)}" aria-label="Maximum multiple"><span>×</span></label>`)}
${sw('penaltyEnabled','Penalty if missed','Loses its base XP times',h?!!h.penaltyEnabled:false,`<label class="mini-num"><input type="number" name="penaltyMultiplier" min="0" max="10" step="0.1" value="${esc(h?.penaltyMultiplier??1)}" aria-label="Penalty multiple"><span>×</span></label>`)}
${iconPickerField(h?.icon,{allowInherit:true})}
<label class="fld-l full"><span class="fl">Description <small>optional</small></span><textarea name="description" rows="2">${esc(h?.description||'')}</textarea></label></details>`;
 return `<form id="${o.formId}" class="item-form">${o.formId==='habit-form'||o.formId==='task-form'?`<input type="hidden" name="id" value="${h?esc(h.id):''}">`:''}${o.todoItemId?`<input type="hidden" name="todoItemId" value="${esc(o.todoItemId)}">`:''}${o.notice?`<div class="notice sh-notice">${esc(o.notice)}</div>`:''}
<input class="name-in" required name="name" placeholder="${isTask?'What needs doing?':'Name your habit'}" aria-label="Name" autocomplete="off" value="${esc(h?.name||o.name||'')}">
<div class="fld"><span class="fl">Category</span><div class="cchips" role="radiogroup" aria-label="Category">${catChips}</div></div>
<div class="fld two"><div class="fld-l"><span class="fl" id="${o.formId}-xp">XP</span><div class="stp-s"><button type="button" data-num-step="baseXp:-5" aria-label="5 XP less">${iconSvg('minus')}</button><input type="number" name="baseXp" min="0" step="0.1" required value="${esc(h?.baseXp??20)}" aria-labelledby="${o.formId}-xp"><button type="button" data-num-step="baseXp:5" aria-label="5 XP more">${iconSvg('plus')}</button></div></div>
<div class="fld-l"><span class="fl" id="${o.formId}-dur">Time needed</span><div class="dur-in"><input type="number" name="duration" min="0" step="1" placeholder="Untimed" value="${esc(dur)}" aria-labelledby="${o.formId}-dur"><span>min</span></div><div class="mchips">${['','15','30','60'].map(v=>`<button type="button" class="mchip${String(dur)===v?' on':''}" data-set-dur="${v}">${v||'None'}</button>`).join('')}</div></div></div>
${when}${o.makeSchedule?`<div class="opt-row tg"><label class="tg-l"><span><b>Repeat it</b><small>Set up a schedule after adding</small></span><input type="checkbox" class="sw-in" name="makeSchedule"></label></div>`:''}${more}
<button class="btn primary bigbtn full">${esc(o.submit)}</button></form>`;
}
function itemSheet(title,sub,o){sheet(title,`${sheetHead(title,sub)}${itemForm(o)}`)}
function habitForm(h=null,ctx=null){itemSheet(h?'Edit habit':'New habit','',{formId:'habit-form',kind:'habit',h,todoItemId:ctx?.todoItemId,name:ctx?.name,submit:h?'Save changes':'Create habit',notice:ctx?.todoItemId?"Creating a habit from your To-do list. After saving, you'll choose how often it repeats.":''})}
function taskForm(h=null,ctx=null){itemSheet(h?'Edit task':'New task',h?'':'A one-off: add it to a day when you need it',{formId:'task-form',kind:'task',h,todoItemId:ctx?.todoItemId,name:ctx?.name,submit:h?'Save changes':'Create task'})}
function newDayHabitModal(date){itemSheet('New habit',`Adds it to ${esc(shortDate(date))}`,{formId:'day-new-form',kind:'habit',day:date,makeSchedule:true,submit:`Add to ${shortDate(date)}`})}
function newDayTaskModal(date,ctx=null){itemSheet('New task',ctx?'Pick the day it\'s for':`Adds it to ${esc(shortDate(date))}`,{formId:'day-new-task-form',kind:'task',day:date,dateField:!!ctx,todoItemId:ctx?.todoItemId,name:ctx?.name,submit:ctx?'Add to day':`Add to ${shortDate(date)}`})}
function completionModal(o,catchup=false){
 const c=o.completion,h=o.habit,cc=cat(h.categoryId),timed=Number(h.duration)>0;
 const title=c?`Edit: ${h.name}`:catchup?`Catch up: ${h.name}`:h.name;
 const sub=[(catchup&&!c?'Missed ':'')+shortDate(o.date),o.schedule.time||'',timed?`planned ${h.duration} min`:'untimed'].filter(Boolean).map(esc).join(' · ');
 const icon=`<span class="cat-ic" style="--c:${esc(cc?.colour||'#94a3b8')}">${habitIconSvg(h)}</span>`;
 const val=c?(c.actual??h.duration):h.duration;
 const time=timed?`<div class="lbl" id="cm-lbl">Time spent</div><div class="stepper"><button type="button" class="stp" data-time-step="-5" aria-label="5 minutes less">${iconSvg('minus')}</button><label class="stp-v"><input type="number" name="actual" inputmode="numeric" min="0" step="1" required value="${esc(val)}" data-planned="${Number(h.duration)}" aria-labelledby="cm-lbl"><span>min</span></label><button type="button" class="stp" data-time-step="5" aria-label="5 minutes more">${iconSvg('plus')}</button></div><div class="pchips c" role="group" aria-label="Multiples of the planned time">${[1,1.5,2,3,4].map(m=>`<button type="button" class="pchip" data-time-mult="${m}">${m}×</button>`).join('')}</div>`:'<input type="hidden" name="actual" value="0"><p class="cm-untimed">Untimed, so it counts as done in full.</p>';
 const notes=`<details class="note-d"${c?.notes?' open':''}><summary>${iconSvg('note')}${c?.notes?'Note':'Add a note'}</summary><textarea name="notes" rows="3" placeholder="How did it go?">${esc(c?.notes||'')}</textarea></details>`;
 const actions=c?`<div class="sh-actions"><button type="button" class="link-danger" data-revert>Mark not done</button><button class="btn primary bigbtn">Save</button></div>`:`<button class="btn primary bigbtn full" id="cm-submit">Complete</button>`;
 sheet(title,`${sheetHead(title,sub,icon)}<form id="complete-form"><input type="hidden" name="oid" value="${esc(o.id)}"><input type="hidden" name="catchup" value="${catchup?'1':'0'}">${time}<div class="res" id="score-preview" aria-live="polite"></div>${notes}${actions}</form>`);
 const inp=document.querySelector('#complete-form input[name=actual][type=number]');
 const upd=()=>{
  const actual=timed?Math.max(0,Number(inp.value)||0):0,s=scoreFor(h,o.date,actual),raw=timed?actual/Number(h.duration):1;
  const w=Math.abs(s.multiplier-1)>0.005,up=s.multiplier>1;
  const why=[];
  if(w)why.push(`Dynamic weighting ${up?'boosts':'reduces'} it right now (${s.multiplier.toFixed(2)}×).`);
  if(timed&&raw>s.ratio+1e-9)why.push(h.over===false?'Going over is off for this one, so it counts as 100%.':`XP is capped at ${Number(h.maxCompletion)}× for this one.`);
  const pv=$('score-preview');if(!pv)return;
  pv.innerHTML=`<div class="res-row"><div class="res-pct">${timed?`<b>${Math.round(raw*100)}%</b><span>of planned</span>`:'<b>100%</b>'}</div><div class="res-xp${w?(up?' boost':' cut'):''}">${w?`<span class="wt-arrow" aria-label="${up?'Boosted':'Reduced'} by dynamic weighting">${iconSvg(up?'up':'down')}</span>`:''}<b>+${fmtXp(s.finalXp)}</b><span>XP</span></div></div>${why.length?`<div class="res-why">${why.join(' ')}</div>`:''}`;
  document.querySelectorAll('#complete-form [data-time-mult]').forEach(b=>b.classList.toggle('on',timed&&Math.abs(Number(b.dataset.timeMult)*Number(h.duration)-actual)<0.5));
  const btn=$('cm-submit');if(btn)btn.textContent=`Complete · +${fmtXp(s.finalXp)} XP`;
 };
 if(inp)inp.addEventListener('input',upd);
 upd();
}
function achievementModal(){modal('New Achievement',`<form id="ach-form" class="form-grid"><label>Name<input required name="name"></label><label>Rule<select name="type"><option value="XP">Lifetime XP</option><option value="COUNT_COMPLETIONS">Completed habits</option><option value="OVERALL_STREAK">Overall streak days</option><option value="CATEGORY_TIME">Category time minutes</option><option value="BALANCE_PERIOD">Current week Balance Score</option><option value="EVERY_CATEGORY">Every active category</option></select></label><label>Target<input required type="number" min="1" step="1" name="target" value="100"></label><label>Category<select name="categoryId"><option value="">N/A</option>${categoryOptions()}</select></label><label class="full">Description<textarea name="description"></textarea></label><div class="full modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Create achievement</button></div></form>`)}
function streakDefModal(def){
 const is=!!def;
 const dayNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 const d=def||{id:'',name:'',scope:'OVERALL',categoryId:'',rule:'ANY_COMPLETION',includedDays:[0,1,2,3,4,5,6],includedHabits:[],excludedHabits:[]};
 modal(is?'Edit Streak':'New Streak',`<form id="streak-form" class="form-grid"><input type="hidden" name="id" value="${is?d.id:''}"><label>Name<input required name="name" value="${esc(d.name)}"></label><label>Scope<select name="scope">${['OVERALL','CATEGORY'].map(s=>`<option value="${s}" ${d.scope===s?'selected':''}>${s==='OVERALL'?'Overall (all categories)':'Single category'}</option>`).join('')}</select></label><label class="full">Category (only used when scope is a single category)<select name="categoryId"><option value="">—</option>${categoryOptions(d.categoryId)}</select></label><label class="full">Rule<select name="rule"><option value="ANY_COMPLETION" ${d.rule==='ANY_COMPLETION'?'selected':''}>Any completion — met if at least one eligible habit is completed that day</option><option value="ALL_COMPLETION" ${d.rule==='ALL_COMPLETION'?'selected':''}>All included habits — met only once every included/eligible habit is completed</option><option value="STRICT_FULL_DAY" ${d.rule==='STRICT_FULL_DAY'?'selected':''}>Strict full day — met only if every scheduled eligible habit is fully complete</option></select></label><div class="full panel compact"><h3>Included Weekdays</h3><div class="checks">${dayNames.map((x,i)=>`<label><input type="checkbox" data-def-day="${i}" ${(d.includedDays||[]).includes(i)?'checked':''}>${x}</label>`).join('')}</div></div><div class="full panel compact"><h3>Restrict to Specific Habits (Optional)</h3><p class="muted small">Leave all unchecked to include every eligible habit. Checking any habit restricts this streak to only those.</p><div class="checks">${activeHabits().map(h=>`<label><input type="checkbox" data-def-inc-habit="${h.id}" ${(d.includedHabits||[]).includes(h.id)?'checked':''}>${esc(h.name)}</label>`).join('')||'<span class="muted small">No active habits.</span>'}</div></div><div class="full panel compact"><h3>Exclude Specific Habits</h3><div class="checks">${activeHabits().map(h=>`<label><input type="checkbox" data-def-exc-habit="${h.id}" ${(d.excludedHabits||[]).includes(h.id)?'checked':''}>${esc(h.name)}</label>`).join('')||'<span class="muted small">No active habits.</span>'}</div></div><div class="full modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${is?'Save streak':'Create streak'}</button></div></form>`);
}
function streakDatesModal(sid){
 const s=state.streaks.find(x=>x.id===sid);
 if(!s)return;
 modal(`Excluded Dates · ${esc(s.name)}`,`<p class="muted">Excluded dates are neutral for this streak: they don't count as a miss and don't break or extend it, even on days it would otherwise apply.</p><div class="panel compact"><label>Add excluded date<input id="streak-def-exempt-date" type="date"></label><button class="btn" data-add-streak-excl="${sid}">+ Add excluded date</button><div class="mini-row-list">${(s.excludedDates||[]).slice().sort().map(dt=>`<div class="mini-row"><span>${fmtDate(dt)}</span><button class="btn danger" data-del-streak-excl="${sid}|${dt}">Remove</button></div>`).join('')||'<div class="empty">No excluded dates.</div>'}</div></div><div class="modal-actions"><button type="button" class="btn" data-close>Close</button></div>`);
}
function holidayRow(h){
 const now=todayKey(),activeNow=h.active!==false&&now>=h.start&&(!h.end||now<=h.end);
 return `<div class="mini-row"><span><b>${esc(h.label)}</b> · ${fmtDate(h.start)} → ${h.end?fmtDate(h.end):'ongoing'} ${activeNow?'<span class="status-pill completed">Active now</span>':''}</span><span><button class="btn" data-edit-holiday="${h.id}">Edit</button> <button class="btn danger" data-del-holiday="${h.id}">Delete</button></span></div>`;
}
function holidayModal(def){
 const is=!!def;
 const d=def||{id:'',label:'Holiday',start:todayKey(),end:'',active:true};
 modal(is?'Edit holiday period':'New holiday period',`<form id="holiday-form" class="form-grid"><input type="hidden" name="id" value="${is?d.id:''}"><label class="full">Label<input required name="label" value="${esc(d.label)}"></label><label>Start<input required type="date" name="start" value="${esc(d.start)}"></label><label>End<input type="date" name="end" value="${esc(d.end||'')}"><small>Leave blank for an open-ended holiday that runs until you end it (from here, or the Dashboard toggle).</small></label><div class="full notice">While any day falls inside this period, it's excluded from non-completion penalties, streak breaks, dynamic weighting adjustment, and completion-percentage/Balance Score calculations. Habits still show up and can optionally still be completed for XP.</div><div class="full modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">${is?'Save holiday':'Create holiday'}</button></div></form>`);
}

// ================= To-do (brain dump) =================
// A self-contained list with its OWN categories (state.todo.categories - completely separate from
// habit categories). Nothing here feeds streaks, XP, balance, metrics or achievements, so it adds
// nothing to the cost of any other screen. Its own screen is one pass to group entries by category
// plus one string build - cheap even with thousands of entries. Link tags (an entry turned into a
// task/habit) come from a single pass over habits per draw, never a lookup per entry.
// New installs start with three empty categories. Your own lists live in your data (and your synced
// backup), never in this code - the app's files are published on a public website.
function defaultTodo(){return {categories:[{id:'tdc_general',name:'General'},{id:'tdc_home',name:'Home'},{id:'tdc_work',name:'Work'}],items:[]}}
// Additive, like every other migration: an install that has never had the To-do list gets the
// starting content once; one that already has it is never touched.
function migrateTodo(x){
 if(!x.todo||typeof x.todo!=='object'||!Array.isArray(x.todo.categories)||!Array.isArray(x.todo.items))x.todo=defaultTodo();
 if(!x.todoView||typeof x.todoView!=='object')x.todoView={tab:'active',cat:'all'};
 if(x.todoView.tab!=='archive')x.todoView.tab='active';
 if(!x.todoView.cat)x.todoView.cat='all';
}
const TODO_ALL_CAP={active:50,archive:20};
function todoCat(id){return state.todo.categories.find(c=>c.id===id)}
function todoItem(id){return state.todo.items.find(i=>i.id===id)}
function shortDate(k){return parseDate(k).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}
function todoDoneLabel(i){
 if(i.completedAt)return 'Done '+new Date(i.completedAt).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
 return i.importedDone?'Done before import':'Done';
}
function linkedTaskFor(itemId){return state.habits.find(h=>h.isTask&&h.todoItemId===itemId&&h.active!==false)||null}
// One pass over habits; overrides/completions are only scanned when some entry actually has a
// linked task, and then only once per draw.
function todoLinkInfo(){
 const byItem=new Map(),nextOn=new Map();
 for(const h of state.habits){if(!h.todoItemId||h.active===false)continue;let a=byItem.get(h.todoItemId);if(!a)byItem.set(h.todoItemId,a=[]);a.push(h)}
 const tasks=new Set();for(const hs of byItem.values())for(const h of hs)if(h.isTask)tasks.add(h.id);
 if(tasks.size){
  const today=todayKey(),done=new Set();
  for(const c of state.completions)if(c.completionKind!=='PENALTY')done.add(c.occurrenceId);
  for(const ov of state.overrides){
   if(ov.type!=='ONE_OFF'||ov.cancelled||!tasks.has(ov.habitId)||ov.date<today||done.has(ov.occurrenceId))continue;
   const cur=nextOn.get(ov.habitId);if(!cur||ov.date<cur)nextOn.set(ov.habitId,ov.date);
  }
 }
 return {byItem,nextOn};
}
function todoTags(item,links){
 const hs=links.byItem.get(item.id);if(!hs)return '';
 const today=todayKey(),tags=new Set();
 for(const h of hs){
  if(h.isTask){const on=links.nextOn.get(h.id);tags.add(on?(on===today?'On today':'On '+shortDate(on)):'Task')}
  else tags.add('Habit');
 }
 return [...tags].map(t=>`<span class="todo-tag">${esc(t)}</span>`).join('');
}
function todoRow(i,links){
 // Imported entries have no completion date; repeating "Done before import" on every one of them is
 // just noise, so that detail lives in the entry's action sheet instead.
 const meta=i.done?(i.completedAt?`<span class="todo-done-label">${esc(todoDoneLabel(i))}</span>`:''):todoTags(i,links);
 const label=i.done?'Restore to Active':'Mark done';
 return `<li class="todo-item${i.done?' done':''}"><button class="todo-check" data-todo-toggle="${esc(i.id)}" aria-label="${label}: ${esc(i.text)}" title="${label}">${iconSvg('check')}</button><div class="todo-main"><div class="todo-text">${esc(i.text)}</div>${meta?`<div class="todo-meta">${meta}</div>`:''}</div><button class="todo-more" data-todo-menu="${esc(i.id)}" aria-label="More actions for ${esc(i.text)}" title="More actions">${iconSvg('more')}</button></li>`;
}
function todoScreen(){
 const v=state.todoView,archive=v.tab==='archive',cats=state.todo.categories;
 if(v.cat!=='all'&&!todoCat(v.cat))v.cat='all';
 const groups=new Map(cats.map(c=>[c.id,{active:[],done:[]}]));
 let nActive=0,nDone=0;
 for(const i of state.todo.items){const g=groups.get(i.categoryId);if(!g)continue;if(i.done){g.done.push(i);nDone++}else{g.active.push(i);nActive++}}
 // Archive: most recently completed first; imported entries (no date) keep their original order after.
 if(archive)for(const g of groups.values())g.done.sort((a,b)=>(b.completedAt||'').localeCompare(a.completedAt||''));
 const list=g=>archive?g.done:g.active,links=archive?{byItem:new Map(),nextOn:new Map()}:todoLinkInfo();
 const head=`<div class="page-head todo-head"><div><div class="eyebrow">BRAIN DUMP</div><h2>To-do</h2><p class="muted todo-intro">Every job on your mind, sorted into your own categories. Tick one off and it moves to the archive.</p></div><button class="btn btn-icon" data-todo-manage>${iconSvg('sliders')}<span>Categories</span></button></div>`;
 const seg=`<div class="segmented" role="group" aria-label="Active or archived"><button class="seg${archive?'':' active'}" aria-pressed="${!archive}" data-todo-tab="active">Active <span class="seg-n">${nActive}</span></button><button class="seg${archive?' active':''}" aria-pressed="${archive}" data-todo-tab="archive">Archive <span class="seg-n">${nDone}</span></button></div>`;
 if(!cats.length)return `<section class="page">${head}${seg}<div class="panel empty"><p>No categories yet. Create one to start adding jobs.</p><button class="btn primary" data-todo-manage>Create a category</button></div></section>`;
 const chips=`<div class="chip-row" role="group" aria-label="Categories"><button class="chip${v.cat==='all'?' active':''}" aria-pressed="${v.cat==='all'}" data-todo-cat="all">All <span class="n">${archive?nDone:nActive}</span></button>${cats.map(c=>`<button class="chip${v.cat===c.id?' active':''}" aria-pressed="${v.cat===c.id}" data-todo-cat="${esc(c.id)}">${esc(c.name)} <span class="n">${list(groups.get(c.id)).length}</span></button>`).join('')}</div>`;
 const shown=v.cat==='all'?cats:cats.filter(c=>c.id===v.cat);
 let sections=shown.map(c=>{
  const items=list(groups.get(c.id));
  if(archive&&v.cat==='all'&&!items.length)return '';
  // The "All" view caps each section (most recent first in the archive) so the screen stays fast as
  // the archive grows over the years; a single category's chip always shows its complete list.
  const cap=v.cat==='all'?(archive?TODO_ALL_CAP.archive:TODO_ALL_CAP.active):Infinity;
  const shownItems=items.length>cap?items.slice(0,cap):items;
  const more=items.length>cap?`<button class="btn small-btn todo-show-all" data-todo-cat="${esc(c.id)}">Show all ${items.length}</button>`:'';
  const add=archive?'':`<form class="todo-add" data-todo-add-form="${esc(c.id)}"><input name="text" placeholder="Add a job…" aria-label="Add a job to ${esc(c.name)}" autocomplete="off" data-todo-add-input="${esc(c.id)}"><button class="btn small-btn">Add</button></form>`;
  const body=items.length?`<ul class="todo-list">${shownItems.map(i=>todoRow(i,links)).join('')}</ul>${more}`:`<p class="muted small todo-empty">${archive?'Nothing archived here yet.':'Nothing here yet.'}</p>`;
  return `<section class="panel todo-section"><div class="todo-sec-head"><h3>${esc(c.name)}</h3><span class="todo-sec-n">${items.length}</span></div>${body}${add}</section>`;
 }).join('');
 if(!sections)sections=`<div class="panel empty">Nothing archived yet. Jobs you tick off land here, grouped by category.</div>`;
 return `<section class="page todo-page">${head}${seg}${chips}${sections}</section>`;
}
function todoToggle(id){
 const i=todoItem(id);if(!i)return;
 const prev={done:i.done,completedAt:i.completedAt,importedDone:i.importedDone};
 if(i.done){i.done=false;i.completedAt=null}else{i.done=true;i.completedAt=timeNow()}
 i.importedDone=false;
 save();render();
 offerUndo(`${i.done?'Done':'Restored'}: ${i.text}`,()=>Object.assign(i,prev));
}
function todoDelete(id){
 const i=todoItem(id);if(!i)return;
 const ix=state.todo.items.indexOf(i);state.todo.items.splice(ix,1);
 closeModal();save();render();
 offerUndo(`Deleted: ${i.text}`,()=>state.todo.items.splice(Math.min(ix,state.todo.items.length),0,i));
}
function todoActionsModal(id){
 const i=todoItem(id);if(!i)return;
 const c=todoCat(i.categoryId),linked=linkedTaskFor(i.id);
 const btn=(attr,icon,label,cls='')=>`<button class="btn sheet-btn${cls?' '+cls:''}" ${attr}="${esc(i.id)}">${iconSvg(icon)}<span>${label}</span></button>`;
 modal(i.done?'Archived job':'Job',`<div class="sheet-head"><div class="sheet-title">${esc(i.text)}</div><div class="muted small">${esc(c?.name||'')}${i.done?' · '+esc(todoDoneLabel(i)):''}</div></div><div class="action-sheet">${i.done?btn('data-todo-restore','auto','Restore to Active'):''}${btn('data-todo-add-day','cal',linked?`Add "${esc(linked.name)}" to a day`:'Add to a day as a task')}${btn('data-todo-create-task','list','Create task')}${btn('data-todo-create-habit','flame','Create habit')}${btn('data-todo-edit','edit','Edit or move to another category')}${btn('data-todo-delete','trash','Delete','danger')}</div>`);
}
function todoEditModal(id){
 const i=todoItem(id);if(!i)return;
 modal(i.done?'Edit archived job':'Edit job',`<form id="todo-item-form" class="form-grid"><input type="hidden" name="id" value="${esc(i.id)}"><label class="full">Job<textarea name="text" required>${esc(i.text)}</textarea></label><label class="full">Category<select name="categoryId">${state.todo.categories.map(c=>`<option value="${esc(c.id)}" ${c.id===i.categoryId?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label><div class="full modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Save</button></div></form>`);
}
function todoAddToDay(id,forceNew=false){
 const i=todoItem(id);if(!i)return;
 const linked=forceNew?null:linkedTaskFor(i.id);
 if(!linked){newDayTaskModal(todayKey(),{name:i.text,todoItemId:i.id});return;}
 modal('Add to a day',`<form id="todo-existing-day-form" class="form-grid"><input type="hidden" name="habitId" value="${esc(linked.id)}"><p class="full muted" style="margin:0">Adds your existing task <b>${esc(linked.name)}</b> to a day, with its current XP, category and settings.</p><label>Date<input type="date" name="date" required value="${todayKey()}"></label><label>Time (optional)<input type="time" name="time"></label><div class="full modal-actions"><button type="button" class="btn" data-todo-new-task-day="${esc(i.id)}">Create a new task instead</button><button class="btn primary">Add to day</button></div></form>`);
}
// Asked (never assumed) after a task that came from a To-do entry is completed for a day.
function maybeAskTodoLink(h){
 if(!h||!h.isTask||!h.todoItemId)return;
 const i=todoItem(h.todoItemId);if(!i||i.done)return;
 modal('Tick it off in To-do too?',`<p style="margin-top:0"><b>${esc(h.name)}</b> is done for the day. It came from your To-do list${i.text!==h.name?` as "${esc(i.text)}"`:''}.</p><p class="muted">Mark it done there too, or keep it open if there's still more to do.</p><div class="modal-actions"><button type="button" class="btn" data-close>Keep it open</button><button class="btn primary" data-todo-mark-linked="${esc(i.id)}">Mark done in To-do</button></div>`);
}
function todoCategoriesModal(focusAdd=false){
 const cats=state.todo.categories,counts=new Map();
 for(const i of state.todo.items)counts.set(i.categoryId,(counts.get(i.categoryId)||0)+1);
 modal('To-do categories',`<p class="muted small" style="margin-top:0">These are separate from your habit categories. Edit a name to rename it - changes save as you go.</p><div class="todo-cat-list">${cats.map((c,ix)=>`<div class="todo-cat-row"><input value="${esc(c.name)}" data-todo-cat-name="${esc(c.id)}" aria-label="Category name"><span class="todo-cat-count" title="Entries (active and archived)">${counts.get(c.id)||0}</span><button class="icon-btn" data-todo-cat-up="${esc(c.id)}" ${ix===0?'disabled':''} aria-label="Move ${esc(c.name)} up">↑</button><button class="icon-btn" data-todo-cat-down="${esc(c.id)}" ${ix===cats.length-1?'disabled':''} aria-label="Move ${esc(c.name)} down">↓</button><button class="icon-btn danger" data-todo-cat-del="${esc(c.id)}" aria-label="Delete ${esc(c.name)}">${iconSvg('trash')}</button></div>`).join('')||'<div class="empty">No categories yet.</div>'}</div><form id="todo-cat-add-form" class="todo-add"><input name="name" placeholder="New category name" aria-label="New category name" autocomplete="off"><button class="btn primary small-btn">Add category</button></form><div class="modal-actions"><button type="button" class="btn" data-close>Done</button></div>`);
 if(focusAdd)document.querySelector('#todo-cat-add-form input')?.focus();
}
// If the categories window is still open when an undo lands, redraw it so it shows the restored state.
function refreshTodoCategoriesModal(){if(document.querySelector('#modal:not(.hidden) .todo-cat-list'))todoCategoriesModal()}
function todoMoveCategory(id,dir){
 const a=state.todo.categories,ix=a.findIndex(c=>c.id===id),to=ix+dir;
 if(ix<0||to<0||to>=a.length)return;
 [a[ix],a[to]]=[a[to],a[ix]];save();render();todoCategoriesModal();
}
function todoDeleteCategory(id){
 const c=todoCat(id);if(!c)return;
 const n=state.todo.items.filter(i=>i.categoryId===id).length;
 if(!n){
  const ix=state.todo.categories.indexOf(c);state.todo.categories.splice(ix,1);
  save();render();todoCategoriesModal();
  offerUndo(`Deleted category: ${c.name}`,()=>{state.todo.categories.splice(Math.min(ix,state.todo.categories.length),0,c);refreshTodoCategoriesModal()});
  return;
 }
 const others=state.todo.categories.filter(x=>x.id!==id);
 modal(`Delete "${c.name}"?`,`<p style="margin-top:0">This category has <b>${n}</b> ${n===1?'entry':'entries'} (active and archived).</p>${others.length?`<label class="todo-move-label">Move them to<select id="todo-move-target">${others.map(o=>`<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')}</select></label>`:''}<div class="modal-actions wrap"><button type="button" class="btn" data-todo-manage>Cancel</button>${others.length?`<button class="btn primary" data-todo-cat-del-move="${esc(id)}">Move entries &amp; delete</button>`:''}<button class="btn danger" data-todo-cat-del-all="${esc(id)}">Delete with its entries</button></div>`);
}
function todoDeleteCategoryConfirmed(id,moveTo){
 const c=todoCat(id);if(!c)return;
 const ix=state.todo.categories.indexOf(c);
 const affected=state.todo.items.filter(i=>i.categoryId===id);
 const target=moveTo?todoCat(moveTo):null;
 if(target)affected.forEach(i=>i.categoryId=target.id);else state.todo.items=state.todo.items.filter(i=>i.categoryId!==id);
 state.todo.categories.splice(ix,1);
 save();render();todoCategoriesModal();
 offerUndo(target?`Deleted "${c.name}", moved ${affected.length} to ${target.name}`:`Deleted "${c.name}" and ${affected.length} ${affected.length===1?'entry':'entries'}`,()=>{
  state.todo.categories.splice(Math.min(ix,state.todo.categories.length),0,c);
  if(target)affected.forEach(i=>i.categoryId=id);else state.todo.items.push(...affected);
  refreshTodoCategoriesModal();
 });
}
// Click handling for the To-do screen and its modals. Returns true if it handled the click.
function todoClick(d){
 if(d.todoTab){state.todoView.tab=d.todoTab==='archive'?'archive':'active';render();return true;}
 if(d.todoCat){state.todoView.cat=d.todoCat;render();return true;}
 if(d.todoToggle){todoToggle(d.todoToggle);return true;}
 if(d.todoMenu){todoActionsModal(d.todoMenu);return true;}
 if(d.todoManage!==undefined){todoCategoriesModal();return true;}
 if(d.todoRestore){closeModal();const i=todoItem(d.todoRestore);if(i&&i.done)todoToggle(i.id);return true;}
 if(d.todoEdit){todoEditModal(d.todoEdit);return true;}
 if(d.todoDelete){todoDelete(d.todoDelete);return true;}
 if(d.todoAddDay){todoAddToDay(d.todoAddDay);return true;}
 if(d.todoNewTaskDay){todoAddToDay(d.todoNewTaskDay,true);return true;}
 if(d.todoCreateTask){const i=todoItem(d.todoCreateTask);if(i)taskForm(null,{name:i.text,todoItemId:i.id});return true;}
 if(d.todoCreateHabit){const i=todoItem(d.todoCreateHabit);if(i)habitForm(null,{name:i.text,todoItemId:i.id});return true;}
 if(d.todoMarkLinked){closeModal();const i=todoItem(d.todoMarkLinked);if(i&&!i.done)todoToggle(i.id);return true;}
 if(d.todoCatUp){todoMoveCategory(d.todoCatUp,-1);return true;}
 if(d.todoCatDown){todoMoveCategory(d.todoCatDown,1);return true;}
 if(d.todoCatDel){todoDeleteCategory(d.todoCatDel);return true;}
 if(d.todoCatDelMove){todoDeleteCategoryConfirmed(d.todoCatDelMove,$('todo-move-target')?.value);return true;}
 if(d.todoCatDelAll){todoDeleteCategoryConfirmed(d.todoCatDelAll,null);return true;}
 return false;
}
// Form handling for the To-do screen and its modals. Returns true if it handled the submit.
function todoSubmit(form,formId){
 if(form.matches('[data-todo-add-form]')){
  const cid=form.dataset.todoAddForm,text=(form.querySelector('[name=text]')?.value||'').trim();
  if(!text||!todoCat(cid))return true;
  state.todo.items.push({id:uid('tdi'),categoryId:cid,text,done:false,createdAt:timeNow(),completedAt:null,importedDone:false});
  save();render();
  // Keep the cursor in the same box so a run of jobs can be typed in one after another.
  document.querySelector(`[data-todo-add-input="${CSS.escape(cid)}"]`)?.focus();
  return true;
 }
 if(formId==='todo-item-form'){
  const f=new FormData(form),i=todoItem(f.get('id'));if(!i){closeModal();return true;}
  const text=String(f.get('text')||'').trim();if(!text){form.querySelector('[name=text]').focus();return true;}
  i.text=text;if(todoCat(f.get('categoryId')))i.categoryId=f.get('categoryId');
  save();closeModal();render();return true;
 }
 if(formId==='todo-cat-add-form'){
  const name=(new FormData(form).get('name')||'').trim();
  if(!name){form.querySelector('[name=name]').focus();return true;}
  state.todo.categories.push({id:uid('tdc'),name});save();render();todoCategoriesModal(true);return true;
 }
 if(formId==='todo-existing-day-form'){
  const f=new FormData(form),h=habit(f.get('habitId')),date=f.get('date');
  if(!h||!date)return true;
  addOneOff(h.id,date,f.get('time')||'');const ov=state.overrides[state.overrides.length-1];
  closeModal();render();
  offerUndo(`Added "${h.name}" to ${shortDate(date)}`,()=>{state.overrides=state.overrides.filter(x=>x!==ov)});
  return true;
 }
 return false;
}

// ================= This device: welcome, sync connection, install & updates =================
// Nothing here runs during a normal draw except the cheap Settings panels, so it adds nothing to the
// cost of any other screen.

// ---- Welcome (first run on a device with no saved data) ----
let onboardStep='welcome',onboardName='',onboardBusy=false,onboardError='',onboardPrefill=null;
const APP_MARK=`<svg class="app-mark" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="512" height="512" rx="115" fill="#0F3D2E"/><circle cx="256" cy="256" r="146" fill="none" stroke="#F7F1E6" stroke-opacity=".16" stroke-width="35"/><circle cx="256" cy="256" r="146" fill="none" stroke="#F7F1E6" stroke-width="35" stroke-linecap="round" stroke-dasharray="716 917" transform="rotate(-90 256 256)"/><circle cx="112.6" cy="228.6" r="21.7" fill="#E2B257"/><path d="M169.0 182.0L247.0 182.0L247.0 189.0Q228.0 189.0 228.0 202.0L228.0 310.0Q228.0 323.0 247.0 323.0L247.0 330.0L169.0 330.0L169.0 323.0Q188.0 323.0 188.0 310.0L188.0 202.0Q188.0 189.0 169.0 189.0ZM265.0 182.0L343.0 182.0L343.0 189.0Q324.0 189.0 324.0 202.0L324.0 310.0Q324.0 323.0 343.0 323.0L343.0 330.0L265.0 330.0L265.0 323.0Q284.0 323.0 284.0 310.0L284.0 202.0Q284.0 189.0 265.0 189.0ZM227.0 243.5L285.0 243.5L285.0 268.5L227.0 268.5Z" fill="#F7F1E6"/></svg>`;
function onboardingScreen(){
 const err=onboardError?`<div class="ob-error" role="alert">${esc(onboardError)}</div>`:'';
 if(onboardStep==='connect'){
  const pre=onboardPrefill||{};
  return `<section class="page onboard"><div class="onboard-card">${APP_MARK}<div class="eyebrow">CONNECT</div><h2>Connect your data</h2><p class="muted">${IN_APPS_SCRIPT?'Enter your sync key. Leave it blank to use your Google sign-in instead.':'Enter the two details from your Apps Script project - or, on a device that\'s already set up, open Settings › Sync › "Connect another device" and scan the code.'}</p><form id="ob-connect-form" class="ob-form">${IN_APPS_SCRIPT?'':`<label>Sync address<input name="url" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(pre.url||'')}"></label>`}<label>Sync key<input name="key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="hts_…" value="${esc(pre.key||'')}"></label>${IN_APPS_SCRIPT?'':'<p class="muted small" style="margin:0">Tip: a connection link pasted into either box fills in both.</p>'}${err}<div class="ob-actions"><button type="button" class="btn" data-onboard="welcome" ${onboardBusy?'disabled':''}>Back</button><button class="btn primary" ${onboardBusy?'disabled':''}>${onboardBusy?'Connecting…':'Connect'}</button></div></form></div></section>`;
 }
 if(onboardStep==='empty-backend'){
  return `<section class="page onboard"><div class="onboard-card">${APP_MARK}<div class="eyebrow">CONNECTED</div><h2>Nothing saved there yet</h2><p class="muted">You're connected, but there's no data in that backup yet. How would you like to start? Whatever you choose is saved there and synced from now on.</p>${err}<div class="onboard-choices"><button class="onboard-choice" data-onboard-fresh="example" ${onboardBusy?'disabled':''}><b>Start with examples</b><span>A few sample habits to explore, ready to edit or delete</span></button><button class="onboard-choice" data-onboard-fresh="empty" ${onboardBusy?'disabled':''}><b>Start empty</b><span>Just the categories - add your own habits</span></button></div></div></section>`;
 }
 return `<section class="page onboard"><div class="onboard-card">${APP_MARK}<div class="eyebrow">WELCOME</div><h2>Habit Tracker</h2><p class="muted">Build habits, keep your life in balance, and get every job out of your head and into one place.</p><label class="ob-name">What should we call you?<input id="ob-name" maxlength="40" autocomplete="given-name" placeholder="Your first name (optional)" value="${esc(onboardName)}"></label>${err}<div class="onboard-choices"><button class="onboard-choice" data-onboard="connect"><b>I already use Habit Tracker</b><span>Connect to your synced data</span></button><button class="onboard-choice" data-onboard-fresh="example"><b>Start with examples</b><span>A few sample habits to explore, ready to edit or delete</span></button><button class="onboard-choice" data-onboard-fresh="empty"><b>Start empty</b><span>Just the categories - add your own habits</span></button></div><p class="muted small ob-foot">Your data stays on this device unless you connect it to your own sync backup.</p></div></section>`;
}
// Apps Script page on a new device: load the existing data straight away (as before), instead of
// offering to start fresh. The welcome screen stays only if there's nothing to load or no access.
async function bootFromAppsScript(){
 try{
  const res=await gasSync(syncCfg&&syncCfg.key,'getState');
  const m=res&&res.stateJson?migrateState(JSON.parse(res.stateJson)):null;
  if(m&&onboarding){setLocalVersion(res.updatedAt||timeNow());setSyncDirty(false);finishOnboarding(m);lastQueuedDataJson=syncDataJson()}
 }catch{}
}
function finishOnboarding(newState){
 state=newState;
 if(onboardName&&!state.settings.userName)state.settings.userName=onboardName;
 onboarding=false;onboardStep='welcome';onboardError='';onboardBusy=false;onboardPrefill=null;
 document.body.classList.remove('onboarding');
 state.route='dashboard';
 save();render();startSync();
 setTimeout(offerInstall,600);
}
function freshState(kind){const s=seed(kind!=='empty');return s}
async function onboardingConnect(url,key){
 onboardError='';onboardBusy=true;render();
 try{
  const res=await probeBackend(url,key);
  saveSyncCfg(IN_APPS_SCRIPT?(key?{key}:null):{url,key});
  if(res.stateJson){
   const migrated=migrateState(JSON.parse(res.stateJson));
   if(!migrated)throw syncErr('version','The data there was saved by a different version of the app.');
   setLocalVersion(res.updatedAt||timeNow());
   // Only a name typed on the welcome screen (that the synced data doesn't have yet) needs
   // uploading; otherwise this device now holds exactly what the backup holds.
   const nameAdded=!!onboardName&&!migrated.settings.userName;
   setSyncDirty(nameAdded);
   finishOnboarding(migrated);
   if(!nameAdded)lastQueuedDataJson=syncDataJson();
   return;
  }
  onboardBusy=false;onboardStep='empty-backend';render();
 }catch(err){
  onboardBusy=false;onboardError=connectErrorText(err);render();
 }
}
// One request that both checks the details and fetches the data.
function probeBackend(url,key){
 if(IN_APPS_SCRIPT)return gasSync(key,'getState');
 return httpSync(url,key,'getState');
}
function connectErrorText(err){
 if(!err)return 'Something went wrong.';
 if(err.code==='unauthorized')return "Your backend is expecting a different key. In your Apps Script project, open Project Settings (the gear) - under Script Properties, SYNC_KEY is the key it expects; copy it from there. If SYNC_KEY isn't listed, this address belongs to a different project: check it under Deploy › Manage deployments in the project where you ran showSyncKey.";
 if(err.code==='network')return navigator.onLine===false?"You're offline. Connect to the internet and try again.":"Couldn't reach that address. Check it's your web app address ending in /exec, and that its deployment's access is set to \"Anyone\".";
 if(err.code==='bad-response')return "That address didn't answer like a Habit Tracker backend. Check it's the web app address (ending in /exec) from Deploy › Manage deployments.";
 if(err.code==='invalid')return err.message;
 return err.message||'Something went wrong.';
}
// Accepts the two separate details, or a connection link/code pasted into either box.
function encodeConnectCode(url,key){return btoa(unescape(encodeURIComponent(JSON.stringify({u:url,k:key})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
function decodeConnectCode(code){
 try{
  const b=String(code).replace(/-/g,'+').replace(/_/g,'/');
  const o=JSON.parse(decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4)))));
  return o&&typeof o.u==='string'&&typeof o.k==='string'?{url:o.u,key:o.k}:null;
 }catch{return null}
}
// Sync keys are always "hts_" + 64 lowercase letters/digits (see newKey_ in Code.gs). Copying one can
// easily bring along an invisible character, a phone keyboard's capital letter, or the rest of the
// log message - so pull the key out of whatever was pasted.
const SYNC_KEY_RE=/hts_[0-9a-f]{64}/i;
function normalizeKey(raw){
 const cleaned=String(raw||'').replace(/[\s\u00AD\u200B-\u200D\u2060\uFEFF]/g,'');
 const m=cleaned.match(SYNC_KEY_RE);
 return m?m[0].toLowerCase():cleaned;
}
function keyProblem(key){
 if(/^hts_[0-9a-f]{64}$/.test(key))return null;
 if(!/^hts_/i.test(key))return 'That doesn\'t look like a sync key - it should start with hts_. Copy it again from the Execution log after running showSyncKey.';
 const n=key.length;
 if(n<68)return `That sync key is ${68-n} character${68-n===1?'':'s'} short (${n} of 68). Make sure you copied all of it - it's hts_ followed by 64 letters and numbers.`;
 if(n>68)return `That sync key has ${n-68} extra character${n-68===1?'':'s'} (${n} instead of 68). Copy just the key - hts_ followed by 64 letters and numbers.`;
 return 'That sync key contains characters a sync key never has. It\'s hts_ followed by 64 letters (a-f) and numbers - copy it again.';
}
function readConnectInputs(form){
 let url=(form.querySelector('[name=url]')?.value||'').trim(),key=normalizeKey(form.querySelector('[name=key]')?.value||'');
 for(const v of [url,key]){
  const m=v.match(/connect=([A-Za-z0-9_\-]+)/)||(/^[A-Za-z0-9_\-]{40,}$/.test(v)&&!/^hts_/.test(v)?[null,v]:null);
  const c=m&&decodeConnectCode(m[1]);
  if(c)return {url:c.url,key:normalizeKey(c.key)};
 }
 return {url,key};
}
function validateConnect(url,key){
 if(IN_APPS_SCRIPT)return key?keyProblem(key):null; // blank = use your Google sign-in
 if(!url)return 'Enter your sync address.';
 if(SYNC_KEY_RE.test(url.replace(/\s/g,'')))return 'It looks like the sync key is in the address box. The address is the web app link ending in /exec.';
 let u;try{u=new URL(url)}catch{return "That sync address doesn't look like a web address. It's the web app link from Deploy › Manage deployments, ending in /exec."}
 const local=u.hostname==='localhost'||u.hostname==='127.0.0.1';
 if(u.protocol!=='https:'&&!(local&&u.protocol==='http:'))return 'The sync address must start with https://';
 if(!key)return 'Enter your sync key.';
 return keyProblem(key);
}

// ---- Settings: profile, sync, install ----
function fmtSyncedAt(){if(!lastSyncedAt)return '';const d=new Date(lastSyncedAt);return d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}
function syncPanel(){return deviceSettingsPanels(true)}
function deviceSettingsPanels(syncOnly){
 const name=`<div class="panel form-grid"><h3>Profile</h3><label>Your name<input id="set-user-name" maxlength="40" autocomplete="given-name" value="${esc(state.settings.userName||'')}" placeholder="Shown in the Dashboard greeting"></label></div>`;
 const status=syncStatus.text?`<span class="sync-pill" data-kind="${esc(syncStatus.kind||'ok')}">${esc(syncStatus.text)}</span>`:'';
 let sync;
 if(IN_APPS_SCRIPT){
  sync=`<div class="panel"><div class="panel-head"><h3>Sync</h3>${status}</div><p class="muted" style="margin-top:0">${syncCfg&&syncCfg.key?'This page syncs with your Google Drive backup using your sync key.':'This page syncs with your Google Drive backup using your Google sign-in. If it says "Sync key needed", enter the key from your Apps Script project.'}</p><div class="btn-row"><button class="btn" data-sync-now>Sync now</button>${syncCfg&&syncCfg.key?'<button class="btn" data-sync-forget-key>Forget key</button>':'<button class="btn primary" data-sync-connect>Enter sync key</button>'}</div></div>`;
 }else if(syncOn()){
  const when=fmtSyncedAt();
  sync=`<div class="panel"><div class="panel-head"><h3>Sync</h3>${status}</div><p class="muted" style="margin-top:0">Connected to your Google Drive backup${when?` · last checked ${when}`:''}. Changes sync automatically, and anything done offline is sent once you're back online.</p><div class="btn-row"><button class="btn" data-sync-now>Sync now</button><button class="btn" data-sync-share>Connect another device</button><button class="btn danger" data-sync-disconnect>Disconnect this device</button></div></div>`;
 }else{
  sync=`<div class="panel"><div class="panel-head"><h3>Sync</h3><span class="sync-pill" data-kind="off">Off</span></div><p class="muted" style="margin-top:0">This device isn't syncing - your data is only stored here. Connect it to your Google Drive backup to keep all your devices in step.</p><div class="btn-row"><button class="btn primary" data-sync-connect>Connect</button></div></div>`;
 }
 const install=installAvailable()?`<div class="panel install-panel"><div><h3>Install the app</h3><p class="muted" style="margin:0">Add Habit Tracker to this device as an app: its own icon, full screen, starts instantly and works offline.</p></div><button class="btn primary" data-install-app>Install</button></div>`:'';
 return syncOnly?sync:name+sync+install;
}
function syncConnectModal(prefill){
 const pre=prefill||{};
 modal(IN_APPS_SCRIPT?'Enter sync key':'Connect to your sync backup',`<form id="sync-connect-form" class="form-grid">${IN_APPS_SCRIPT?'':`<label class="full">Sync address<input name="url" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(pre.url||'')}"><small>Your Apps Script web app address (Deploy › Manage deployments).</small></label>`}<label class="full">Sync key<input name="key" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="hts_…" value="${esc(pre.key||'')}"><small>From your Apps Script project: run <b>showSyncKey</b> and copy it from the log.${IN_APPS_SCRIPT?'':' A connection link pasted into either box fills in both.'}</small></label><div class="full ob-error" id="sync-connect-error" role="alert" hidden></div><div class="full modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn primary">Connect</button></div></form>`);
}
function showConnectError(msg){const el=$('sync-connect-error');if(el){el.textContent=msg;el.hidden=!msg}}
async function settingsConnect(form){
 const {url,key}=readConnectInputs(form);
 const invalid=validateConnect(url,key);
 if(invalid)return showConnectError(invalid);
 const btn=form.querySelector('button.primary');if(btn){btn.disabled=true;btn.textContent='Connecting…'}
 try{
  const res=await probeBackend(url,key);
  const cfg=IN_APPS_SCRIPT?(key?{key}:null):{url,key};
  if(res.stateJson&&!IN_APPS_SCRIPT){
   // Both sides have data: never guess which one to keep.
   const remote=migrateState(JSON.parse(res.stateJson));
   if(!remote)throw syncErr('version','The data there was saved by a different version of the app.');
   pendingRemote={cfg,remote,updatedAt:res.updatedAt||timeNow()};
   modal('Which data should this device use?',`<p style="margin-top:0">Both this device and your sync backup already have data.</p><div class="action-sheet"><button class="btn sheet-btn" data-sync-use-remote>${iconSvg('auto')}<span><b>Use the synced data</b><br><span class="muted small">Replaces what's on this device (you can Undo straight after)</span></span></button><button class="btn sheet-btn" data-sync-use-local>${iconSvg('check')}<span><b>Keep this device's data</b><br><span class="muted small">Uploads it and replaces the synced copy on every device</span></span></button></div><div class="modal-actions"><button type="button" class="btn" data-close>Cancel</button></div>`);
   return;
  }
  saveSyncCfg(cfg);closeModal();
  if(IN_APPS_SCRIPT){lastQueuedDataJson=null;syncReady=true;await pullFromServer();render();return}
  // Backup is empty: this device's data becomes the synced copy.
  syncReady=true;lastQueuedDataJson=null;setSyncDirty(true);startSync();render();
 }catch(err){
  if(btn){btn.disabled=false;btn.textContent='Connect'}
  showConnectError(connectErrorText(err));
 }
}
let pendingRemote=null;
function useRemote(){
 if(!pendingRemote)return;
 const {cfg,remote,updatedAt}=pendingRemote;pendingRemote=null;
 const before=JSON.stringify(state);
 saveSyncCfg(cfg);state=remote;setLocalVersion(updatedAt);setSyncDirty(false);syncReady=true;lastQueuedDataJson=syncDataJson();
 closeModal();writeLocal(JSON.stringify(state));startSync();render();
 offerUndo('Now using your synced data',()=>{const back=migrateState(JSON.parse(before));if(back){state=back;lastQueuedDataJson=null}});
}
function useLocal(){
 if(!pendingRemote)return;
 const {cfg}=pendingRemote;pendingRemote=null;
 saveSyncCfg(cfg);syncReady=true;lastQueuedDataJson=syncDataJson();setSyncDirty(true);
 closeModal();ensureSyncBadge();render();
 // Upload FIRST, so the version stamp moves past the backup's; only then start normal syncing
 // (whose first pull would otherwise see the backup as newer and adopt it - the opposite of
 // what was just chosen).
 (async()=>{await pushToServer();startSync()})();
}
function disconnectSync(){
 modal('Disconnect this device?',`<p style="margin-top:0">This device stops syncing and forgets its sync key. Everything stays on this device, and your Google Drive backup and other devices aren't affected. You can reconnect any time.</p><div class="modal-actions"><button type="button" class="btn" data-close>Cancel</button><button class="btn danger" data-sync-disconnect-confirm>Disconnect</button></div>`);
}
async function shareConnection(){
 if(!syncCfg||!syncCfg.url)return;
 const link=`${location.origin}${location.pathname}#connect=${encodeConnectCode(syncCfg.url,syncCfg.key)}`;
 modal('Connect another device',`<p style="margin-top:0">On your other device, scan this with the camera, or open the link there. It contains your sync key, so treat it like a password - don't share it.</p><div class="qr-wrap" id="qr-box"><span class="muted small">Making the code…</span></div><div class="share-link"><input id="share-link" readonly value="${esc(link)}" aria-label="Connection link"><button class="btn" data-copy-share-link>Copy link</button></div><div class="modal-actions"><button type="button" class="btn" data-close>Done</button></div>`);
 try{
  const qr=await loadQrLib();
  const q=qr(0,'M');q.addData(link);q.make();
  const n=q.getModuleCount(),m=4,size=n+m*2;
  let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c+m} ${r+m}h1v1h-1z`;
  const box=$('qr-box');if(box)box.innerHTML=`<svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="QR code for the connection link"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#17130D"/></svg>`;
 }catch{
  const box=$('qr-box');if(box)box.innerHTML='<span class="muted small">Couldn\'t make the code here - use Copy link instead.</span>';
 }
}
let qrLibPromise=null;
function loadQrLib(){
 if(window.qrcode)return Promise.resolve(window.qrcode);
 if(!qrLibPromise)qrLibPromise=new Promise((res,rej)=>{const s=document.createElement('script');s.src='qrcode.js';s.onload=()=>window.qrcode?res(window.qrcode):rej(new Error('qr'));s.onerror=()=>{qrLibPromise=null;rej(new Error('qr'))};document.head.appendChild(s)});
 return qrLibPromise;
}
// A connection link (#connect=…) opened on this device: used once, then removed from the address
// bar so the key doesn't linger in history or get shared by accident.
let pendingConnect=null;
function consumeConnectLink(){
 if(IN_APPS_SCRIPT)return;
 const m=(location.hash||'').match(/connect=([A-Za-z0-9_\-]+)/);
 if(!m)return;
 try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 pendingConnect=decodeConnectCode(m[1]);
}
function handlePendingConnect(){
 const c=pendingConnect;pendingConnect=null;
 if(!c)return;
 if(onboarding){onboardStep='connect';onboardPrefill=c;onboardingConnect(c.url,c.key);return}
 if(syncCfg&&syncCfg.url===c.url&&syncCfg.key===c.key)return; // already connected exactly like this
 state.route='settings';render();syncConnectModal(c);
}

// ---- Updates (installed app) ----
let swReg=null;
function registerServiceWorker(){
 if(IN_APPS_SCRIPT||!('serviceWorker' in navigator))return;
 // Only a page that was ALREADY controlled by a worker is running an older version when a new one
 // takes over; on a first visit the takeover is just the initial install, so no banner.
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController)showUpdateBanner()});
 navigator.serviceWorker.register('sw.js').then(r=>{swReg=r}).catch(()=>{});
}
function showUpdateBanner(){
 if($('updateBanner'))return;
 const el=document.createElement('div');el.id='updateBanner';el.className='update-banner';el.setAttribute('role','status');
 el.innerHTML='<span>A new version of the app is ready</span><button class="btn small-btn" data-reload-app>Reload</button>';
 document.body.appendChild(el);
}

// ---- Install (Chrome/Edge/Samsung Internet; iPhone uses Safari's Share › Add to Home Screen) ----
let deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(!onboarding&&state.route==='settings')render()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;const b=$('installBanner');if(b)b.remove();if(!onboarding&&state.route==='settings')render()});
function installAvailable(){return !!deferredInstall&&!IN_APPS_SCRIPT}
async function promptInstall(){
 if(!deferredInstall)return;
 const e=deferredInstall;deferredInstall=null;
 const b=$('installBanner');if(b)b.remove();
 try{await e.prompt();await e.userChoice}catch{}
 if(state.route==='settings')render();
}
function offerInstall(){
 if(!installAvailable()||$('installBanner'))return;
 const el=document.createElement('div');el.id='installBanner';el.className='update-banner';
 el.innerHTML='<span>Install Habit Tracker on this device?</span><button class="btn small-btn" data-install-app>Install</button><button class="btn small-btn ghost" data-install-dismiss aria-label="Not now">Not now</button>';
 document.body.appendChild(el);
}

// Click / change / submit handling for everything above. Each returns true if it handled the event.
function deviceClick(d){
 if(d.onboard){onboardStep=d.onboard;onboardError='';if(d.onboard==='connect'&&!onboardPrefill)onboardPrefill=null;render();if(d.onboard==='connect')document.querySelector('#ob-connect-form input')?.focus();return true}
 if(d.onboardFresh){
  const kind=d.onboardFresh;
  // From the welcome screen this device simply starts fresh; after connecting to an empty backup it
  // starts fresh too, and the first pull (which finds the backup empty) uploads it.
  if(onboardStep!=='empty-backend'&&!IN_APPS_SCRIPT)saveSyncCfg(null);
  finishOnboarding(freshState(kind));return true;
 }
 if(d.syncConnect!==undefined){syncConnectModal();return true}
 if(d.syncNow!==undefined){(async()=>{lastQueuedDataJson=null;await pullFromServer();if(syncOn()&&syncDirty)await pushToServer();if(state.route==='settings')render()})();return true}
 if(d.syncDisconnect!==undefined){disconnectSync();return true}
 if(d.syncDisconnectConfirm!==undefined){saveSyncCfg(null);setSyncDirty(false);clearTimeout(syncTimer);closeModal();setSyncStatus('','');ensureSyncBadge();render();return true}
 if(d.syncForgetKey!==undefined){saveSyncCfg(null);render();return true}
 if(d.syncShare!==undefined){shareConnection();return true}
 if(d.syncUseRemote!==undefined){useRemote();return true}
 if(d.syncUseLocal!==undefined){useLocal();return true}
 if(d.copyShareLink!==undefined){const i=$('share-link');if(i){i.select();(navigator.clipboard?navigator.clipboard.writeText(i.value):Promise.reject()).then(()=>{const b=document.querySelector('[data-copy-share-link]');if(b)b.textContent='Copied'}).catch(()=>{try{document.execCommand('copy')}catch{}})}return true}
 if(d.reloadApp!==undefined){location.reload();return true}
 if(d.installApp!==undefined){promptInstall();return true}
 if(d.installDismiss!==undefined){const b=$('installBanner');if(b)b.remove();return true}
 return false;
}
function deviceSubmit(form,formId){
 if(formId==='ob-connect-form'){
  const {url,key}=readConnectInputs(form);
  const invalid=validateConnect(url,key);
  if(invalid){onboardError=invalid;onboardPrefill={url,key};render();return true}
  onboardPrefill={url,key};onboardingConnect(url,key);return true;
 }
 if(formId==='sync-connect-form'){settingsConnect(form);return true}
 return false;
}
function deviceChange(e){
 // (A field's change event fires before the click on the next button, so the name is captured
 // even when someone types it and goes straight to a choice.)
 if(e.target.matches('#ob-name')){onboardName=e.target.value.trim().slice(0,40);return true}
 if(e.target.matches('#set-user-name')){state.settings.userName=e.target.value.trim().slice(0,40);save();return true}
 return false;
}

function bind(){
 // Main UI uses delegated events so controls remain functional after every render().
 // Modal forms are handled by installModalDelegation(). This avoids stale listeners
 // on elements that have been replaced by innerHTML.
 if(!window.__habitsMainDelegation){
  window.__habitsMainDelegation=true;
  document.addEventListener('click',e=>{
   if($('moreSheet')&&!e.target.closest('#moreSheet,[data-more-nav]'))setMoreSheet(false);
   if($('popover')&&!e.target.closest('#popover'))closePopover();
   const b=e.target.closest('button,[role="button"]');
   if(!b)return;
   const d=b.dataset;
   if(b.closest('#popover'))closePopover();
   try{
    if(!onboarding&&v223Click(b,d))return;
    if(d.holTag!==undefined&&!onboarding){const hol=currentHoliday();if(hol)openPopover(b,hol.end?`Holiday mode · until ${shortDate(hol.end)}`:'Holiday mode is on',[{icon:'x',label:'End holiday mode',attr:'data-toggle-holiday'}]);return;}
    if(d.anRange&&!onboarding){state.analytics.range=d.anRange;render();return;}
    if(d.anMetric&&!onboarding){state.analytics.metric=d.anMetric;render();return;}
    if(d.habitsTab&&!onboarding){dashUi.habitsTab=d.habitsTab;saveDashUi();render();return;}
    if(d.newMenu!==undefined&&!onboarding){openPopover(b,'Create',[{icon:'list',label:'New habit',attr:'data-new-habit'},{icon:'todo',label:'New task',attr:'data-new-task'},{icon:'palette',label:'New category',attr:'data-new-cat'}]);return;}
    if(d.habitMenu&&!onboarding){const h=habit(d.habitMenu);if(h)openPopover(b,h.name,[{icon:'edit',label:'Edit',attr:`data-edit-h="${esc(h.id)}"`},{icon:'repeat',label:'Schedules',attr:`data-sched="${esc(h.id)}"`},{icon:'flame',label:'Streak rules',attr:`data-streak="${esc(h.id)}"`},{icon:h.active?'pause':'repeat',label:h.active?'Pause':'Resume',attr:`data-hp-pause="${esc(h.id)}"`},{icon:'x',label:'Delete',attr:`data-del-h="${esc(h.id)}"`,cls:'danger'}]);return;}
    if(d.taskMenu&&!onboarding){const h=habit(d.taskMenu);if(h)openPopover(b,h.name,[{icon:'calplus',label:'Add to a day…',attr:`data-task-day="${esc(h.id)}"`},{icon:'edit',label:'Edit',attr:`data-edit-t="${esc(h.id)}"`},{icon:'x',label:'Delete',attr:`data-del-t="${esc(h.id)}"`,cls:'danger'}]);return;}
    if(d.hpOpen&&!onboarding){habitPage(d.hpOpen);return;}
    if(d.taskToday&&!onboarding){const h=habit(d.taskToday);if(h){addOneOff(h.id,todayKey(),'');const ov=state.overrides[state.overrides.length-1];render();offerUndo(`Added ${h.name} to today.`,()=>{state.overrides=state.overrides.filter(x=>x.id!==ov.id)})}return;}
    if(d.taskDay&&!onboarding){addTaskToDaySheet(d.taskDay);return;}
    if(d.taskDaySave&&!onboarding){const h=habit(d.taskDaySave),dt=$('tdd-date')?.value;if(h&&dt){addOneOff(h.id,dt,$('tdd-time')?.value||'');const ov=state.overrides[state.overrides.length-1];closeModal();render();offerUndo(`Added ${h.name} to ${shortDate(dt)}.`,()=>{state.overrides=state.overrides.filter(x=>x.id!==ov.id)})}return;}
    if(d.hpPause&&!onboarding){const h=habit(d.hpPause);if(h){const was=h.active;h.active=!was;save();render();if(!$('modal').classList.contains('hidden'))habitPage(h.id);offerUndo(`${was?'Paused':'Resumed'} ${h.name}.`,()=>{h.active=was})}return;}
    if(d.hpExemptDay&&!onboarding){const [hid,day]=d.hpExemptDay.split('|'),h=habit(hid);if(h){const n=Number(day),ex=new Set(h.streakExemptDays||[]);ex.has(n)?ex.delete(n):ex.add(n);h.streakExemptDays=[...ex].sort();save();render();habitPage(hid)}return;}
    if(d.quickToggle&&!onboarding){const [oid,dt]=d.quickToggle.split('|');quickToggle(oid,dt);return;}
    if(d.rowMenu&&!onboarding){const [oid,dt]=d.rowMenu.split('|');rowMenu(b,oid,dt);return;}
    if(d.catchupMenu&&!onboarding){catchupMenu(b.closest('.od-row')||b,d.catchupMenu);return;}
    if(d.popCatchup&&!onboarding){if(popAnchor&&document.body.contains(popAnchor))catchupMenu(popAnchor,d.popCatchup);return;}
    if(d.addMenu&&!onboarding){openPopover(b,'Add to this day',[{icon:'list',label:'Add a habit',attr:`data-add-day="${esc(d.addMenu)}"`},{icon:'todo',label:'Add a task',attr:`data-add-task-day="${esc(d.addMenu)}"`}]);return;}
    if(d.dismissHabitCatchups&&!onboarding){const ids=d.dismissHabitCatchups.split(','),before=(state.dismissedCatchups||[]).slice();state.dismissedCatchups=[...new Set([...before,...ids])];save();render();offerUndo('Dismissed.',()=>{state.dismissedCatchups=before});return;}
    if(d.moreNav!==undefined){setMoreSheet(!$('moreSheet'));return;}
    if(d.holidayInfo!==undefined||d.levelInfo!==undefined){const t=b.closest('[data-info-scope]')?.querySelector('.info-tip');if(t){t.hidden=!t.hidden;b.setAttribute('aria-expanded',String(!t.hidden))}return;}
    if(d.dashCollapse){const i=dashUi.collapsed.indexOf(d.dashCollapse);if(i>=0)dashUi.collapsed.splice(i,1);else dashUi.collapsed.push(d.dashCollapse);saveDashUi();render();return;}
    if(d.statsPeriod){dashUi.statsPeriod=d.statsPeriod;saveDashUi();render();return;}
    if(deviceClick(d))return;
    if(onboarding)return;
    if(todoClick(d))return;
    if(d.route){state.route=d.route;state.selectedDate=todayKey();render();return;}
    if(d.route2){if(d.route2==='settings'&&state.route!=='settings')settingsPage='';state.route=d.route2;render();return;}
    if(d.date){state.selectedDate=d.date;state.route='day';render();return;}
    if(d.month){let dt=parseDate(state.selectedDate);dt.setDate(1);dt.setMonth(dt.getMonth()+Number(d.month));const k=dateKey(dt),t=todayKey();state.selectedDate=k.slice(0,7)===t.slice(0,7)?t:k;render();return;}
    if(d.calUp!==undefined){calUpDays=calUpDays===3?7:3;render();return;}
    if(d.complete){const dt=d.date2||oDateFor(d.complete);const o=occurrences(dt,dt).find(x=>x.id===d.complete)||occurrences(state.selectedDate,state.selectedDate).find(x=>x.id===d.complete);if(o)completionModal(o);return;}
    if(d.newHabit!==undefined){habitForm();return;}
    if(d.newCat!==undefined){categoryForm();return;}
    if(d.editH){const h=habit(d.editH);if(h)habitForm(h);return;}
    if(d.delH){const h=habit(d.delH);if(h)deleteRecordModal(h);return;}
    if(d.newTask!==undefined){taskForm();return;}
    if(d.editT){const h=habit(d.editT);if(h)taskForm(h);return;}
    if(d.delT){const h=habit(d.delT);if(h)deleteRecordModal(h);return;}
    if(d.editC){const c=cat(d.editC);if(c)categoryForm(c);return;}
    if(d.delC){const c=cat(d.delC);if(!c)return;const used=state.habits.filter(h=>h.categoryId===c.id&&h.active);if(confirm(`${used.length?used.length+' active habits/tasks use this category. ':''}Delete ${c.name}? Existing habits and tasks will be changed to Undefined. Historical completion records retain their original category.`)){state.habits.filter(h=>h.categoryId===c.id).forEach(h=>h.categoryId='undefined');c.active=false;normaliseTargets();save();closeModal();render()}return;}
    if(d.sched){scheduleManager(d.sched);return;}
    if(d.addDay){addDayModal(d.addDay);return;}
    if(d.addTaskDay){addTaskDayModal(d.addTaskDay);return;}
    if(d.catchup){
     // Was previously `occurrences(addDays(d.catchup,-1),todayKey())` - but d.catchup is the
     // occurrence's id string, not a date, so addDays() on it produced "NaN-NaN-NaN", which made
     // occurrences() bail out immediately (start>end) and this button silently did nothing.
     // findOccurrenceGlobal() actually searches by id instead of assuming it's a date.
     const o=findOccurrenceGlobal(d.catchup);if(o)completionModal(o,true);return;
    }
    if(d.dismissCatchup){state.dismissedCatchups=state.dismissedCatchups||[];if(!state.dismissedCatchups.includes(d.dismissCatchup))state.dismissedCatchups.push(d.dismissCatchup);save();render();return;}
    if(d.addCatchup){
     // Distinct from the "Catch up" button above, which completes the ORIGINAL missed occurrence
     // on its own past date. This instead creates a brand-new one-off occurrence for the same
     // habit/task on TODAY's date (reusing the existing one-off mechanism, same as "add for today"
     // elsewhere), then dismisses the original from the catch-up list so it doesn't linger there.
     // The new entry is now a completely normal occurrence going forward - if it's not completed by
     // end of day, it will reappear in the catch-up pool tomorrow, exactly like any other miss.
     const o=findOccurrenceGlobal(d.addCatchup);
     if(o){
      addOneOff(o.habit.id,todayKey());
      const newOv=state.overrides[state.overrides.length-1];
      state.dismissedCatchups=state.dismissedCatchups||[];
      if(!state.dismissedCatchups.includes(d.addCatchup))state.dismissedCatchups.push(d.addCatchup);
      save();render();
      offerUndo(`Added ${o.habit.name} to today.`,()=>{
       state.overrides=state.overrides.filter(x=>x.id!==newOv.id);
       state.dismissedCatchups=(state.dismissedCatchups||[]).filter(x=>x!==d.addCatchup);
      });
     }
     return;
    }
    if(d.removeDay){
     const [oid,date]=d.removeDay.split('|');
     const o=occurrences(date,date).find(x=>x.id===oid);
     if(!o||o.completion)return;
     removeDayModal(oid,date);return;
    }
    if(d.removeOneoff){
     const [oid,date]=d.removeOneoff.split('|');
     const o=occurrences(date,date).find(x=>x.id===oid);
     if(!o||o.completion||!o.override)return closeModal();
     const removedOverride=o.override,removedPenalties=purgePenaltiesFor(oid);
     state.overrides=state.overrides.filter(x=>x.id!==removedOverride.id);save();closeModal();render();
     offerUndo(`Removed ${o.habit.name} from ${shortDate(o.date)}.`,()=>{
      state.overrides.push(removedOverride);state.completions.push(...removedPenalties);
     });
     return;
    }
    if(d.removeDayOnly){
     const [oid,date]=d.removeDayOnly.split('|');
     const o=occurrences(date,date).find(x=>x.id===oid);
     if(!o||o.completion)return closeModal();
     const existing=overrideFor(oid),removedPenalties=purgePenaltiesFor(oid);
     let undoFn;
     if(existing){
      const prevCancelled=existing.cancelled;
      existing.cancelled=true;
      undoFn=()=>{existing.cancelled=prevCancelled;state.completions.push(...removedPenalties);};
     }else{
      const newOv={id:uid('ov'),occurrenceId:oid,type:'SKIP',habitId:o.habit.id,date:o.date,cancelled:true,createdAt:timeNow()};
      state.overrides.push(newOv);
      undoFn=()=>{state.overrides=state.overrides.filter(x=>x.id!==newOv.id);state.completions.push(...removedPenalties);};
     }
     save();closeModal();render();
     offerUndo(`Skipped ${o.habit.name} on ${fmtDate(o.date)}.`,undoFn);
     return;
    }
    if(d.removeSchedule){
     const [oid,date]=d.removeSchedule.split('|');
     const o=occurrences(date,date).find(x=>x.id===oid);
     if(!o)return closeModal();
     const sc=state.schedules.find(x=>x.id===o.schedule.id);
     if(sc){
      const prevActive=sc.active,removedPenalties=purgePenaltiesForSchedule(sc.id);
      sc.active=false;save();closeModal();render();
      offerUndo(`Removed the recurring schedule for ${o.habit.name}.`,()=>{
       sc.active=prevActive;state.completions.push(...removedPenalties);
      });
     }else{
      closeModal();
     }
     return;
    }
    if(d.undoRemoval!==undefined){
     if(pendingUndo){pendingUndo.restoreFn();pendingUndo=null;clearTimeout(undoTimer);renderUndoBanner();save();render();}
     return;
    }
    if(d.newAch!==undefined){achievementModal();return;}
    if(d.delAch){state.achievements=state.achievements.filter(x=>x.id!==d.delAch);save();render();return;}
    if(d.export!==undefined){downloadJSON();return;}
    if(d.import!==undefined){importJSON();return;}
    if(d.reset!==undefined){if(confirm(syncOn()?'Reset all app data on this device back to the example habits?\n\nThis device syncs, so this also replaces your synced backup - and with it the data on every other device.':'Reset all app data on this device back to the example habits?')){state=seed();save();render()}return;}
    if(d.addS){scheduleForm(d.addS);return;}
    if(d.editS){const sc=state.schedules.find(x=>x.id===d.editS);if(sc)scheduleForm(sc.habitId,sc);return;}
    if(d.delS){
     const sc=state.schedules.find(x=>x.id===d.delS);
     if(sc){
      // Same underlying mutation as "Remove entire schedule" from a day's Remove flow
      // (removeSchedule, above) - deactivating a schedule here must behave identically, or a user
      // deleting a schedule from this management modal would see a stray penalty left behind that
      // the day-view path already knows to clean up.
      const back=$('sched-form')?.querySelector('[name=back]')?.value==='1';
      const prevActive=sc.active,removedPenalties=purgePenaltiesForSchedule(sc.id),h=habit(sc.habitId),hid=sc.habitId;
      sc.active=false;save();
      // Redraws the habit page so it never shows the removed schedule; Undo restores it there.
      closeModal();render();if(back)habitPage(hid,'hp-sched');
      offerUndo(`Removed the recurring schedule for ${h?.name||'this habit'}.`,()=>{
       sc.active=prevActive;state.completions.push(...removedPenalties);save();scheduleManager(hid);
      });
     }
     return;
    }
    if(d.streak){streakSettingsModal(d.streak);return;}
    if(d.saveStreakDays){const h=habit(d.saveStreakDays);if(h){h.streakExemptDays=[...document.querySelectorAll('[data-streak-day]:checked')].map(x=>Number(x.dataset.streakDay));const t=$('streak-enabled-toggle');if(t)h.streakEnabled=t.checked;save();closeModal();render()}return;}
    if(d.addStreakDate){const h=habit(d.addStreakDate);const v=$('streak-exempt-date')?.value;if(h&&v){h.streakExemptDates=h.streakExemptDates||[];if(!h.streakExemptDates.includes(v))h.streakExemptDates.push(v);save();streakSettingsModal(h.id)}return;}
    if(d.delStreakDate){const [hid,dt]=d.delStreakDate.split('|');const h=habit(hid);if(h){h.streakExemptDates=(h.streakExemptDates||[]).filter(x=>x!==dt);save();streakSettingsModal(hid)}return;}
    if(d.newStreak!==undefined){streakDefModal();return;}
    if(d.editStreak){const s=state.streaks.find(x=>x.id===d.editStreak);if(s)streakDefModal(s);return;}
    if(d.delStreak){const s=state.streaks.find(x=>x.id===d.delStreak);if(!s)return;if(confirm(`Delete the streak "${s.name}"? This only removes the streak definition, not any completion history.`)){state.streaks=state.streaks.filter(x=>x.id!==d.delStreak);save();render()}return;}
    if(d.streakDates){streakDatesModal(d.streakDates);return;}
    if(d.addStreakExcl){const s=state.streaks.find(x=>x.id===d.addStreakExcl);const v=$('streak-def-exempt-date')?.value;if(s&&v){s.excludedDates=s.excludedDates||[];if(!s.excludedDates.includes(v))s.excludedDates.push(v);save();streakDatesModal(s.id)}return;}
    if(d.delStreakExcl){const [sid,dt]=d.delStreakExcl.split('|');const s=state.streaks.find(x=>x.id===sid);if(s){s.excludedDates=(s.excludedDates||[]).filter(x=>x!==dt);save();streakDatesModal(sid)}return;}
    if(d.newHoliday!==undefined){holidayModal();return;}
    if(d.editHoliday){const h=state.holidays.find(x=>x.id===d.editHoliday);if(h)holidayModal(h);return;}
    if(d.delHoliday){const h=state.holidays.find(x=>x.id===d.delHoliday);if(!h)return;if(confirm(`Delete the holiday period "${h.label}"? Days that were neutral because of it go back to being scored normally.`)){state.holidays=state.holidays.filter(x=>x.id!==d.delHoliday);save();render()}return;}
    if(d.toggleHoliday!==undefined){
     if(currentHoliday()){
      // End every holiday period currently covering today, right now - covers both an open-ended
      // quick-started holiday and cutting a pre-scheduled one short. The end date is set to
      // yesterday (not today) so the toggle takes effect immediately: isHoliday(today) must flip
      // back to false right away, otherwise the Dashboard button/banner would still read as "on
      // holiday" until tomorrow and clicking End would look like it did nothing. A holiday that was
      // started earlier today (quick-start immediately followed by End) never actually covered any
      // day under that rule, so it's removed outright rather than left as an invalid start>end record.
      const yesterday=addDays(todayKey(),-1);
      const covering=holidaysCovering(todayKey());
      const removeIds=new Set(covering.filter(h=>h.start>yesterday).map(h=>h.id));
      state.holidays=state.holidays.filter(h=>!removeIds.has(h.id));
      covering.forEach(h=>{if(!removeIds.has(h.id))h.end=yesterday;});
     }else{
      state.holidays.push({id:uid('hol'),label:'Holiday',start:todayKey(),end:'',active:true,createdAt:timeNow()});
     }
     save();render();return;
    }
    if(d.calDate){state.selectedDate=d.calDate;render();return;}
    if(d.saveSettings!==undefined){
     const numOr=(id,fallback)=>{const v=$(id)?.value;return v===undefined||v===''?fallback:Number(v)};
     state.settings.strength=$('set-strength')?.value||state.settings.strength;
     state.settings.maxMultiplier=numOr('set-max',state.settings.maxMultiplier);
     state.settings.weightWindow=numOr('set-window',state.settings.weightWindow);
     state.settings.minEvidence=numOr('set-evidence',state.settings.minEvidence);
     state.settings.neglectThresholdLinked=!!$('set-neglect-linked')?.checked;
     state.settings.neglectThreshold=numOr('set-neglect',state.settings.neglectThreshold);
     state.settings.dynamicWeightingEnabled=!!$('set-dynamic-enabled')?.checked;
     state.settings.weightingModel=$('set-weighting-model')?.value||state.settings.weightingModel;
     state.settings.linearSensitivity=numOr('set-sensitivity',state.settings.linearSensitivity);
     // Overall-streak rule/day/habit configuration used to live here; it's now configured
     // per-streak from the dedicated Streaks tab (state.streaks), so it's no longer read here.
     save();render();return;
    }
    if(d.saveCatchupSettings!==undefined){
     const posInt=(id,fallback)=>{const v=$(id)?.value;return v===undefined||v===''?fallback:Math.max(1,Math.round(Number(v)))};
     state.settings.catchupWindowDays=posInt('set-catchup-window',7);
     state.settings.catchupMaxPerHabit=posInt('set-catchup-max',2);
     save();render();return;
    }
    if(d.saveDashSections!==undefined){
     state.settings.dashboardSections=state.settings.dashboardSections||{};
     DASH_SECTIONS.forEach(([key])=>{state.settings.dashboardSections[key]=!!document.querySelector(`[data-dash-section="${key}"]`)?.checked;});
     state.settings.dashboardMetrics=state.settings.dashboardMetrics||defaultDashboardMetrics();
     METRIC_FAMILIES.forEach(([fam])=>{state.settings.dashboardMetrics[fam]=METRIC_PERIODS.filter(([p])=>document.querySelector(`[data-dash-metric="${fam}:${p}"]`)?.checked).map(([p])=>p);});
     state.settings.dashboardMetrics.streak=!!document.querySelector('[data-dash-metric="streak:main"]')?.checked;
     save();render();return;
    }
    if(d.saveYearMode!==undefined){
     state.settings.yearMode=$('set-year-mode')?.value==='trailing'?'trailing':'calendar';
     save();render();return;
    }
    if(d.savePenaltyMode!==undefined){
     state.settings.penaltyFloorMode=document.querySelector('input[name="penalty-floor-mode"]:checked')?.value==='daily'?'daily':'cumulative';
     save();render();return;
    }
    if(d.saveDashStreaks!==undefined){
     state.settings.dashboardStreakPicks=[...document.querySelectorAll('[data-dash-streak-pick]:checked')].map(el=>{const [type,id]=el.dataset.dashStreakPick.split(':');return {type,id};});
     save();render();return;
    }
    // Note: data-save-day-existing, data-add-new-day and data-revert are modal-only
    // controls and are handled exclusively by installModalDelegation() below, so they
    // are intentionally not duplicated here (duplicating them caused double-submits).
   }catch(err){console.error(err);alert(err.message||'Unable to complete that action.');}
  });
  document.addEventListener('change',e=>{
   try{
    if(deviceChange(e))return;
    if(!onboarding&&v223Change(e.target))return;
    if(e.target.matches('[data-todo-cat-name]')){const c=todoCat(e.target.dataset.todoCatName),v=e.target.value.trim();if(c&&v){c.name=v;save();render()}else if(c)e.target.value=c.name;return;}
    if(e.target.matches('[data-analytics="range"]')){state.analytics.range=e.target.value;render();return;}
    if(e.target.matches('[data-analytics="metric"]')){state.analytics.metric=e.target.value;render();return;}
    if(e.target.matches('[data-cat-units]')){state.analytics.units=e.target.value;render();return;}
    if(e.target.matches('[data-cat-balance-period]')){state.settings.categoryBalancePeriod=e.target.value;save();render();return;}
    if(e.target.matches('#auto-equal')){state.settings.autoEqual=e.target.checked;normaliseTargets();save();render();return;}
    if(e.target.matches('#set-neglect-linked')){const inp=$('set-neglect');if(inp)inp.disabled=e.target.checked;return;}
    if(e.target.matches('#set-dynamic-enabled')){const fs=$('weighting-subfields');if(fs)fs.disabled=!e.target.checked;return;}
    if(e.target.matches('#set-weighting-model')){const isLinear=e.target.value==='linear';const sIn=$('set-sensitivity'),stIn=$('set-strength');if(sIn)sIn.disabled=!isLinear;if(stIn)stIn.disabled=isLinear;return;}
   }catch(err){console.error(err);alert(err.message||'Unable to update that setting.');}
  });
 }
}

let modalDelegationInstalled=false;
function installModalDelegation(){
 if(modalDelegationInstalled)return;
 modalDelegationInstalled=true;
 document.addEventListener('click',e=>{
  const close=e.target.closest('[data-close]');
  if(close){e.preventDefault();closeModal();return;}
  if(e.target===$('modal')&&$('modal').classList.contains('sheet-modal')){closeModal();return;}
  const ts=e.target.closest('[data-time-step],[data-time-mult]');
  if(ts){e.preventDefault();const inp=document.querySelector('#complete-form input[name=actual][type=number]');if(!inp)return;
   inp.value=ts.dataset.timeStep!==undefined?Math.max(0,Math.round((Number(inp.value)||0)+Number(ts.dataset.timeStep))):Math.round(Number(inp.dataset.planned)*Number(ts.dataset.timeMult));
   inp.dispatchEvent(new Event('input',{bubbles:true}));return;}
  const ns=e.target.closest('[data-num-step]');
  if(ns){e.preventDefault();const [name,step]=ns.dataset.numStep.split(':'),inp=ns.closest('form')?.querySelector(`[name="${name}"]`);if(inp){inp.value=Math.max(0,Math.round(((Number(inp.value)||0)+Number(step))*10)/10)}return;}
  const sd=e.target.closest('[data-set-dur]');
  if(sd){e.preventDefault();const f=sd.closest('form'),inp=f?.querySelector('[name=duration]');if(inp)inp.value=sd.dataset.setDur;f?.querySelectorAll('[data-set-dur]').forEach(b=>b.classList.toggle('on',b===sd));return;}
  const swb=e.target.closest('[data-swatch]');
  if(swb){e.preventDefault();const f=swb.closest('form');f.colour.value=swb.dataset.swatch;f.querySelectorAll('[data-swatch]').forEach(x=>{const on=x===swb;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on))});const cu=f.querySelector('[data-swatch-custom]');if(cu)cu.value=swb.dataset.swatch;return;}
  const pk=e.target.closest('[data-pick-item]');
  if(pk){e.preventDefault();pickItem(pk);return;}
  const pickIcon=e.target.closest('[data-pick-icon]');
  if(pickIcon){
   e.preventDefault();
   const field=pickIcon.closest('.icon-picker-field'),hidden=field?.querySelector('input[name="icon"]');
   if(hidden)hidden.value=pickIcon.dataset.pickIcon;
   field?.querySelectorAll('.icon-opt').forEach(b=>b.classList.toggle('selected',b===pickIcon));
   return;
  }
  const saveExisting=e.target.closest('[data-save-day-existing]');
  if(saveExisting){
   e.preventDefault();
   const hid=$('existing-day-habit')?.value,date=state.selectedDate,time=$('day-time')?.value||'',withSchedule=$('day-with-schedule')?.checked||false;
   if(!hid)return alert('Choose a habit first.');
   addOneOff(hid,date,time,withSchedule);closeModal();
   if(withSchedule)scheduleForm(hid);else render();
   return;
  }
  const addNew=e.target.closest('[data-add-new-day]');
  if(addNew){e.preventDefault();newDayHabitModal(state.selectedDate);return;}
  const confirmDel=e.target.closest('[data-confirm-del]');
  if(confirmDel){
   e.preventDefault();
   const h=habit(confirmDel.dataset.confirmDel);
   if(h){
    const purge=document.getElementById('purge-history-check')?.checked;
    state.habits=state.habits.filter(x=>x.id!==h.id);
    if(!h.isTask)state.schedules=state.schedules.filter(x=>x.habitId!==h.id);
    state.overrides=state.overrides.filter(x=>x.habitId!==h.id);
    if(purge)state.completions=state.completions.filter(x=>x.habitId!==h.id);
    save();
   }
   closeModal();render();
   return;
  }
  const saveExistingTask=e.target.closest('[data-save-day-existing-task]');
  if(saveExistingTask){
   e.preventDefault();
   const hid=$('existing-day-task')?.value,date=state.selectedDate,time=$('day-task-time')?.value||'';
   if(!hid)return alert('Choose a task first.');
   addOneOff(hid,date,time);closeModal();render();
   return;
  }
  const addNewTaskDay=e.target.closest('[data-add-new-task-day]');
  if(addNewTaskDay){e.preventDefault();newDayTaskModal(state.selectedDate);return;}
  const revert=e.target.closest('[data-revert]');
  if(revert){
   e.preventDefault();
   const oid=$('complete-form')?.oid?.value,o=oid?findOccurrenceGlobal(oid):null;
   if(o&&confirm('Mark this habit incomplete? The completion record and awarded XP will be removed.')){revertCompletion(o);closeModal();render()}
  }
 });
 document.addEventListener('submit',e=>{
  const form=e.target;
  if(!(form instanceof HTMLFormElement))return;
  e.preventDefault();
  // Use getAttribute('id') rather than the form.id property: several of these forms
  // have a hidden input named "id" (for edit-vs-create), and per the HTML forms spec a
  // named control shadows the form element's own .id property, so form.id would
  // resolve to that <input> element instead of the form's DOM id string.
  const formId=form.getAttribute('id');
  try{
   if(deviceSubmit(form,formId))return;
   if(todoSubmit(form,formId))return;
   if(formId==='habit-form'){
    const f=new FormData(form),id=f.get('id'),old=id?habit(id):null,h={id:id||uid('h'),name:f.get('name'),description:f.get('description'),categoryId:f.get('categoryId'),baseXp:Number(f.get('baseXp')),duration:f.get('duration')===''?null:Number(f.get('duration')),icon:f.get('icon')||DEFAULT_ICON,active:true,over:f.get('over')==='on',maxCompletion:Number(f.get('maxCompletion'))||2,penaltyEnabled:f.get('penaltyEnabled')==='on',penaltyMultiplier:Number(f.get('penaltyMultiplier'))||1,streakEnabled:f.get('streakEnabled')==='on',dynamic:f.get('dynamic')==='on',created:old?.created||todayKey(),updated:todayKey()};
    if(!h.name.trim())return form.name.focus();
    const tid=f.get('todoItemId');if(!old&&tid&&todoItem(tid))h.todoItemId=tid;
    if(old)Object.assign(old,h);else state.habits.push(h);save();closeModal();render();if(!old&&h.todoItemId)scheduleForm(h.id);return;
   }
   if(formId==='task-form'){
    const f=new FormData(form),id=f.get('id'),old=id?habit(id):null,h={id:id||uid('h'),name:f.get('name'),description:f.get('description'),categoryId:f.get('categoryId'),baseXp:Number(f.get('baseXp')),duration:f.get('duration')===''?null:Number(f.get('duration')),icon:f.get('icon')||DEFAULT_ICON,active:true,over:f.get('over')==='on',maxCompletion:Number(f.get('maxCompletion'))||2,penaltyEnabled:f.get('penaltyEnabled')==='on',penaltyMultiplier:Number(f.get('penaltyMultiplier'))||1,streakEnabled:false,dynamic:f.get('dynamic')==='on',isTask:true,created:old?.created||todayKey(),updated:todayKey()};
    if(!h.name.trim())return form.name.focus();
    const tid=f.get('todoItemId');if(!old&&tid&&todoItem(tid))h.todoItemId=tid;
    if(old)Object.assign(old,h);else state.habits.push(h);save();closeModal();render();return;
   }
   if(formId==='cat-form'){
    const f=new FormData(form),id=f.get('id'),old=id?cat(id):null,c={id:id||uid('cat'),name:f.get('name'),target:Number(f.get('target')),colour:f.get('colour'),icon:f.get('icon'),description:f.get('description'),active:true,dynamic:f.get('dynamic')==='on'};
    if(!c.name.trim())return form.name.focus();
    if(old)Object.assign(old,c);else state.categories.push(c);normaliseTargets(c.id);save();closeModal();render();return;
   }
   if(formId==='sched-form'){
    const f=new FormData(form),id=f.get('id'),type=f.get('type'),days=[...form.querySelectorAll('[name=days]:checked')].map(x=>Number(x.value));
    if(type==='SPECIFIC_DATE'&&!f.get('specificDate'))return alert('Choose a specific date.');
    if(['WEEKLY','EVERY_X_WEEKS'].includes(type)&&!days.length)return alert('Choose at least one weekday.');
    const s={id:id||uid('s'),habitId:f.get('habitId'),type,interval:Number(f.get('interval')||1),days,dayOfMonth:Number(f.get('dayOfMonth')||1),specificDate:f.get('specificDate')||'',time:f.get('time')||'',start:f.get('start'),end:f.get('end'),active:true};
    if(!s.start)return alert('Choose a start date.');
    if(s.end&&s.end<s.start)return alert('End date must not be before start date.');
    const old=id?state.schedules.find(x=>x.id===id):null;if(old)Object.assign(old,s);else state.schedules.push(s);save();closeModal();render();if(f.get('back')==='1')habitPage(s.habitId,'hp-sched');return;
   }
   if(formId==='complete-form'){
    const oid=form.oid.value,o=occurrences(oDateFor(oid),oDateFor(oid)).find(x=>x.id===oid)||occurrences(state.selectedDate,state.selectedDate).find(x=>x.id===oid)||findOccurrenceGlobal(oid);
    if(!o)return alert('Occurrence not found.');
    const wasNew=!o.completion,before=state.completions.slice();
    if(o.completion)editCompletion(o,form.actual.value,form.notes.value);else completeOccurrence(o,form.actual.value,form.notes.value,todayKey(),form.catchup.value==='1'?'CATCHUP':'SCHEDULED');
    if(wasNew){const c=completionFor(o.id);if(c&&Number(c.ratio)>=1)markJustDone(o.id);rewardFeedback();offerUndo(`${o.habit.name} done.`,()=>{state.completions=before;justDone.delete(o.id)})}
    closeModal();render();if(wasNew)maybeAskTodoLink(o.habit);return;
   }
   if(formId==='ach-form'){
    const f=new FormData(form);state.achievements.push({id:uid('ach'),name:f.get('name'),description:f.get('description'),type:f.get('type'),target:Number(f.get('target')),categoryId:f.get('categoryId'),active:true});save();closeModal();render();return;
   }
   if(formId==='day-new-form'){
    const f=new FormData(form),hid=uid('h');
    state.habits.push({id:hid,name:f.get('name'),description:f.get('description'),categoryId:f.get('categoryId'),baseXp:Number(f.get('baseXp')||0),duration:f.get('duration')===''?null:Number(f.get('duration')),icon:f.get('icon')||DEFAULT_ICON,active:true,over:f.get('over')==='on',maxCompletion:Number(f.get('maxCompletion'))||2,penaltyEnabled:f.get('penaltyEnabled')==='on',penaltyMultiplier:Number(f.get('penaltyMultiplier')||1),streakEnabled:f.get('streakEnabled')==='on',dynamic:f.get('dynamic')==='on',created:todayKey(),updated:todayKey()});
    addOneOff(hid,state.selectedDate,f.get('time')||'');const makeSchedule=f.get('makeSchedule')==='on';save();closeModal();if(makeSchedule)scheduleForm(hid);else render();return;
   }
   if(formId==='day-new-task-form'){
    const f=new FormData(form),hid=uid('h');
    state.habits.push({id:hid,name:f.get('name'),description:f.get('description'),categoryId:f.get('categoryId'),baseXp:Number(f.get('baseXp')||0),duration:f.get('duration')===''?null:Number(f.get('duration')),icon:f.get('icon')||DEFAULT_ICON,active:true,over:f.get('over')==='on',maxCompletion:Number(f.get('maxCompletion'))||2,penaltyEnabled:f.get('penaltyEnabled')==='on',penaltyMultiplier:Number(f.get('penaltyMultiplier')||1),streakEnabled:false,dynamic:f.get('dynamic')==='on',isTask:true,created:todayKey(),updated:todayKey()});
    const tid=f.get('todoItemId');if(tid&&todoItem(tid))habit(hid).todoItemId=tid;
    addOneOff(hid,f.get('date')||state.selectedDate,f.get('time')||'');save();closeModal();render();return;
   }
   if(formId==='streak-form'){
    const f=new FormData(form),id=f.get('id'),old=id?state.streaks.find(x=>x.id===id):null;
    const def={id:id||uid('streak'),name:f.get('name'),scope:f.get('scope'),categoryId:f.get('categoryId')||'',rule:f.get('rule'),includedDays:[...form.querySelectorAll('[data-def-day]:checked')].map(x=>Number(x.dataset.defDay)),includedHabits:[...form.querySelectorAll('[data-def-inc-habit]:checked')].map(x=>x.dataset.defIncHabit),excludedHabits:[...form.querySelectorAll('[data-def-exc-habit]:checked')].map(x=>x.dataset.defExcHabit),active:true};
    if(!def.name.trim())return form.name.focus();
    if(def.scope==='CATEGORY'&&!def.categoryId)return alert('Choose a category for a category-scoped streak.');
    if(old)Object.assign(old,def);else state.streaks.push(def);save();closeModal();render();return;
   }
   if(formId==='holiday-form'){
    const f=new FormData(form),id=f.get('id'),old=id?state.holidays.find(x=>x.id===id):null;
    const start=f.get('start'),end=f.get('end')||'';
    if(!start)return alert('Choose a start date.');
    if(end&&end<start)return alert('End date must not be before the start date.');
    const h={id:id||uid('hol'),label:(f.get('label')||'').trim()||'Holiday',start,end,active:true,createdAt:old?.createdAt||timeNow()};
    if(old)Object.assign(old,h);else state.holidays.push(h);
    // Retroactively clear any automatic non-completion penalty that already fell inside this holiday's
    // range - it may have been generated before the holiday was declared (or before this edit widened it).
    purgePenaltiesInHolidayRange(h);
    save();closeModal();render();return;
   }
  }catch(err){console.error(err);alert(err.message||'Unable to save.');}
 });
}
function findOccurrenceGlobal(oid){for(let i=0;i<3650;i++){const k=addDays(todayKey(),-i);const o=occurrences(k,k).find(x=>x.id===oid);if(o)return o}for(let i=1;i<3650;i++){const k=addDays(todayKey(),i);const o=occurrences(k,k).find(x=>x.id===oid);if(o)return o}return null}
function oDateFor(oid){const p=String(oid).split('_');return p.length>1&&/^\d{4}-\d{2}-\d{2}$/.test(p[p.length-1])?p[p.length-1]:state.selectedDate}
function habitStreakCard(h){
 const s=habitStreak(h.id);
 const exCount=(h.streakExemptDates||[]).length;
 return `<div class="panel"><div class="panel-head"><h3>${esc(h.name)}</h3><span class="muted small">Habit streak</span></div><div class="big-progress">${s.current} day${s.current===1?'':'s'}</div><p class="muted">Best: ${s.longest} day${s.longest===1?'':'s'} · ${exCount} excluded date${exCount===1?'':'s'}</p><div class="modal-actions" style="justify-content:flex-start"><button class="btn" data-streak="${h.id}">Edit</button></div></div>`;
}
function downloadJSON(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`habits-tracker-${todayKey()}.json`;a.click();URL.revokeObjectURL(a.href)}
function importJSON(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=()=>{const f=input.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const x=JSON.parse(r.result);if(!x.categories||!x.habits||!x.completions)throw Error('Invalid Habit Tracker export.');x.version=VERSION;state=x;save();render()}catch(e){alert(e.message)}};r.readAsText(f)};input.click()}

installModalDelegation();
$('settingsBtn').onclick=()=>{state.route='settings';settingsPage='';render()};
$('calBtn').onclick=()=>{state.route='calendar';state.selectedDate=todayKey();render();scrollTo(0,0)};
registerServiceWorker();
consumeConnectLink();
render();
startSync();
if(onboarding&&IN_APPS_SCRIPT)bootFromAppsScript();
handlePendingConnect();
