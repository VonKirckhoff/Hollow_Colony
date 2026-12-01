'use strict';
/* Hollow Colony — the faction marks (Dec 2026, style C "Eclips", from the logo E1):
   a dark eclipsed moon with a crescent in the faction's colour and its own sign inside.
   Lunar Corps: amber, a chevron · The Mycelium: green, a hex cell with a glowing core · Rogue Strain: red, a crack.
   Shown before the mission number in the top bar, on the campaign screen (side buttons, mission list), in the briefing,
   on the end screen and on the faction tabs of Intel and the Trophy wall, so players learn what each one stands for.
   factionMark(f, cls): f = 'corps' | 'swarm' | 'rogue'; cls = an extra class; the size comes from CSS (.fmark). */
const FACTION_MARK = { corps:'#ffb347', swarm:'#a6ff4a', rogue:'#e2556b', moon:'#161a21' };
function factionMark(f,cls){ const c=FACTION_MARK[f]||FACTION_MARK.corps, D=FACTION_MARK.moon;
  const sign={ corps:`<path d="M17 40l11-9 11 9" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    swarm:`<polygon points="28,24 37,29 37,40 28,45 19,40 19,29" fill="none" stroke="${c}" stroke-width="4"/><circle cx="28" cy="34.5" r="3.6" fill="${c}"/>`,
    rogue:`<path d="M31 21l-6 10 7 5-6 12" fill="none" stroke="${c}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>` }[f]||'';
  return `<svg class="fmark${cls?' '+cls:''}" viewBox="6 6 52 52" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="25" fill="${c}"/><circle cx="28" cy="35" r="24.3" fill="${D}"/>${sign}</svg>`; }
/* the faction of a mission: the Rogue jobs, the Mycelium, else the Corps (trainings and skirmish too) */
const markOf=m=>m&&m.rogue?'rogue':m&&m.side==='swarm'?'swarm':'corps';
/* the Field Manual (Factions and Campaigns tabs, Dec 2026): every <i data-fmark="corps|swarm|rogue"> becomes the faction's mark */
document.querySelectorAll('[data-fmark]').forEach(el=>{ el.outerHTML=factionMark(el.dataset.fmark,'man'); });
/* the browser tab's favicon follows the faction you play (Dec 2026): set on the campaign screen (the side you picked), in the briefing and when a mission
   starts or is continued; back to the game's own eclipse (favicon.svg) on the main menu and skirmish. f = 'corps' | 'swarm' | 'rogue' | null. */
const FAVICON={ base:'favicon.svg', cur:null };
function setFavicon(f){ if(f===FAVICON.cur) return; FAVICON.cur=f;
  let l=document.querySelector('link[rel="icon"]'); if(!l){ l=document.createElement('link'); l.rel='icon'; document.head.append(l); }
  l.type='image/svg+xml';
  l.href=f&&FACTION_MARK[f]?'data:image/svg+xml,'+encodeURIComponent(factionMark(f).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')):FAVICON.base; }
