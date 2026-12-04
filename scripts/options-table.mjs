// Prints the table of all settings with tab, card, label, key, default,
// level (basic or advanced) and the variants of a choice that the basic
// mode shows, for ROADMAP.md, section “Optionen”: the profile of the basic
// version. test/node/project.test.mjs checks that ROADMAP.md holds it.
//
//   node scripts/options-table.mjs
//
// Reads SB.SCHEMA (content/core.js), the cards of the settings page
// (content/prefs-pages.js) and the German strings.
import fs from "node:fs";
import vm from "node:vm";
const R = new URL("../content/", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const ctx=vm.createContext({});vm.runInContext('var BetterTabs={STRINGS:{}};',ctx);
for(const f of ['locale/en','locale/de'])vm.runInContext(fs.readFileSync(R+f+'.js','utf8'),ctx);
// Texts shared by the family come from the kit (design/family-strings.json)
const FAM=JSON.parse(fs.readFileSync(R+'../design/family-strings.json','utf8')).strings.de;
const L=Object.assign(Object.fromEntries(Object.entries(FAM).map(([k,v])=>[k,String(v).split('{plugin}').join('Better Tabs')])),ctx.BetterTabs.STRINGS.de);
const core=fs.readFileSync(R+'core.js','utf8');const body=core.slice(core.indexOf('SCHEMA: {')+8);let d=0,i=0;for(;i<body.length;i++){if(body[i]=='{')d++;if(body[i]=='}'){d--;if(!d)break;}}
const SCH=eval('('+body.slice(0,i+1)+')');
const src=fs.readFileSync(R+'prefs-pages.js','utf8');
// pages
const pages={renderTabsPage:'Tabs',renderGroupsPage:'Gruppen',renderPopupsPage:'Einblendungen',renderGeneralPage:'Allgemein',overviewCard:'Einblendungen',libraryCard:'Einblendungen',progressCard:'Tabs',accentCard:'Allgemein',timingCard:'Allgemein',menusCard:'Allgemein',pinnedGroupsCard:'Gruppen',hoverPreviewRows:'Einblendungen'};
const fnStarts=[...src.matchAll(/^  (\w+)\(.*\) \{$/gm)].map(m=>({name:m[1],at:m.index}));
const pageAt=pos=>{let n=null;for(const f of fnStarts){if(f.at<=pos)n=f.name;}return pages[n];};
// cards
const card={},reiter={},isSwitch={};
for(const m of src.matchAll(/featureCard\(\{ title: S\("(\w+)"\)([\s\S]*?)\}/g)){
  const t=L[m[1]],rest=m[2];
  const sw=(rest.match(/switchKey: "(\w+)"/)||[])[1];
  const keys=((rest.match(/keys: \[([^\]]*)\]/)||[])[1]||'').match(/\w+/g)||[];
  for(const k of [sw,...keys].filter(Boolean)){card[k]=t;reiter[k]=pageAt(m.index);}
  if(sw)isSwitch[sw]=true;
}
// labels and prefixes
const label={},prefix={};
for(const m of src.matchAll(/check\("(\w+)", "(\w+)"/g))label[m[1]]=L[m[2]];
for(const m of src.matchAll(/number\("(\w+)", "(\w+)"/g))label[m[1]]=L[m[2]];
for(const m of src.matchAll(/field\(S\("(\w+)"\)[^\n]*?(?:seg|rangeSingle|menu|styleMenu|partsChips)\("(\w+)"(?:, SB\.SCHEMA\.\w+\.values, "(\w+)")?/g)){label[m[2]]??=L[m[1]];if(m[3])prefix[m[2]]=m[3];}
for(const m of src.matchAll(/(?:seg|menu)\("(\w+)", SB\.SCHEMA\.\w+\.values, "(\w+)"/g))prefix[m[1]]??=m[2];
const manual={titleSeparator:L.optTitleSeparator,hoverPreviewSize:L.optHoverPreviewSize,hoverPreviewGrow:L.optHoverPreviewGrow,hoverDelay:L.optHoverDelay,dwellCloseDelay:L.optDwellCloseDelay,
 tooltipDelay:'Verzögerung Tooltip',hoverPreviewDelay:'Verzögerung Vorschau',popoutDelay:'Verzögerung Liste einer Gruppe',pinnedNameDelay:'Verzögerung Aufklappen',hideDelay:L.optHideDelay,dragDwell:L.optDragDwell,animationDuration:L.optAnimationDuration,tabMinWidth:'Breite der Tabs (min.)',tabMaxWidth:'Breite der Tabs (max.)',instantTooltip:L.optTooltipKind,overviewEnabled:L.optOverviewButton,
 hoverPreviewWidth:'Breite (Ausschnitt)',hoverPreviewHeight:'Höhe (Ausschnitt)',hoverPreviewPageWidth:'Breite (ganze Seite)',groupPalette:L.optPalette,customPalette:'Palette „Eigene“',
 accentColor:L.optAccentColor,iconColorCustom:L.optIconColorCustom,shortcuts:'Tastenkürzel',autoGroup:L.optAutoGroup||'Gruppieren nach',autoGroupTags:L.optAutoGroupTags||'Tags',groupIcon:L.optGroupIcon,headStyle:L.optHeadStyle,sortReading:L.optSortReading,sortRanking:L.optSortRanking,progressColor:L.optProgressColorPick,overviewInlineWidth:'Breite der Liste aus dem Suchfeld (Ziehen am Rand; 0 = kleinste)'};
const unit={tabMinWidth:' px',tabMaxWidth:' px',libWidth:' px',overviewWidth:' px',overviewSearchWidth:' px',hoverPreviewWidth:' px',hoverPreviewHeight:' px',hoverPreviewPageWidth:' px',popoutWidth:' px',markOpacity:' %',progressOpacity:' %',tabFrameStrength:' %',progressMinSize:' px',dwellCloseDelay:' ms',
 dragDwell:' ms',animationDuration:' ms',tooltipDelay:' ms',hoverPreviewDelay:' ms',popoutDelay:' ms',pinnedNameDelay:' ms',hoverDelay:' ms',hideDelay:' ms'};
const fmt=(k,r)=>{const v=r.def;
 if(k==='instantTooltip')return L.tipKind_plugin;
 if(['headStyle','memberStyle','headStyleCollapsed'].includes(k))return L['style_'+v]; if(k==='groupIcon')return L['gicon_'+v];
 if(r.type==='bool')return v?'an':'aus';
 if(r.type==='int')return v+(unit[k]||'');
 if(r.type==='enum'){const p=prefix[k];const t=p&&L[p+v];return t?`${t}`:v;}
 if(k==='groupPalette')return L[v]||v;
 if(Array.isArray(v)){if(!v.length)return 'leer';return v.map(x=>L['part_'+x]||x).join(', ');}
 if(k==='shortcuts')return 'siehe K1';
 return String(v);};
const skip=new Set(['language','uiTab','uiAdvanced','recentColors','conflictDismissed','conflictWarned','motionNoticeShown']);
const order=['Tabs','Gruppen','Einblendungen','Allgemein'];
const rows=Object.entries(SCH).filter(([k])=>!skip.has(k)).map(([k,r])=>({k,r,re:reiter[k]||'?',ca:card[k]||'?',la:(isSwitch[k]?'Schalter der Karte':(manual[k]||label[k]||'?')).replace(/:$/,'')}));
rows.sort((a,b)=>order.indexOf(a.re)-order.indexOf(b.re));
const valueLabel=(k,v)=>{if(['headStyle','memberStyle','headStyleCollapsed'].includes(k))return L[v==='icon'?(k==='memberStyle'?'style_iconMember':'style_iconHead'):'style_'+v];const p=prefix[k];return (p&&L[p+v])||v;};
const variants=(k,r)=>r.type!=='enum'?'–':Array.isArray(r.basic)?r.basic.map(v=>valueLabel(k,v)).join(', '):'alle';
let out='| Reiter | Karte | Option | Schlüssel | Standard | Ebene | Varianten im Basismodus |\n|---|---|---|---|---|---|---|\n';
for(const x of rows)out+=`| ${x.re} | ${x.ca} | ${x.la} | ${x.k} | ${fmt(x.k,x.r)} | ${x.r.advanced?'Erweitert':'Basis'} | ${variants(x.k,x.r)} |\n`;
process.stdout.write(out);
const open = out.split('\n').filter(l => l.includes('| ? |'));
if (open.length) {
  console.error('Without tab, card or label:\n' + open.join('\n'));
  process.exit(1);
}
