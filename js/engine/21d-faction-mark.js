'use strict';
/* Hollow Colony — the faction marks (Dec 2026, style C "Eclips", from the logo E1):
   a dark eclipsed moon with a crescent in the faction's colour and its own sign inside.
   Lunar Corps: amber, a chevron · The Mycelium: green, a hex cell with a glowing core · Rogue Strain: red, a crack.
   Shown before the mission number in the top bar, on the campaign screen (side buttons, mission list), in the briefing,
   on the end screen and on the faction tabs of Intel and the Trophy wall, so players learn what each one stands for.
   factionMark(f, cls, small): f = 'corps' | 'swarm' | 'rogue'; cls = an extra class; the size comes from CSS (.fmark).
   Dec 2026, drawn closer to the big E1 logo: the signs have sharp corners (mitred, square or pointed ends, no round caps) and sit in the
   middle of the dark moon. The large mark (campaign screen, briefing, Intel, Field Manual, Trophy wall, end screen) has a thin crescent
   with a soft glow, like the logo; small=true keeps the wider crescent for tiny sizes (the favicon and the top bar). */
const FACTION_MARK = { corps:'#ffb347', swarm:'#a6ff4a', rogue:'#e2556b', moon:'#161a21' };
/* the signs, drawn round (32,34) and moved onto the moon's middle; the chevron's own middle is 2.3 lower, so it moves up that much more */
const FMARK_SIGN={
  corps:c=>`<polygon points="18.2,39.6 32,28.2 45.8,39.6 45.8,44.4 32,33 18.2,44.4" fill="${c}"/>`,
  swarm:c=>`<polygon points="32,22.6 41.9,28.3 41.9,39.7 32,45.4 22.1,39.7 22.1,28.3" fill="none" stroke="${c}" stroke-width="3.6" stroke-linejoin="miter"/><circle cx="32" cy="34" r="3.6" fill="${c}"/>`,
  rogue:c=>`<polygon points="35.2,21.2 26.6,32 33.6,35.4 27,47.6 30,48.2 38.8,35 31.8,31.6 38.4,21.8" fill="${c}"/>` };
/* the moon in front of the crescent: large = thin crescent like the logo (offset about a tenth of the radius), small = the wider one */
const FMARK_MOON={ large:{x:29.9,y:33.6,r:24.6}, small:{x:28,y:35,r:24.3} };
function factionMark(f,cls,small){ const c=FACTION_MARK[f]||FACTION_MARK.corps, D=FACTION_MARK.moon, M=small?FMARK_MOON.small:FMARK_MOON.large;
  const dx=M.x-32, dy=M.y-34-(f==='corps'?2.3:0), sign=(FMARK_SIGN[f]||(()=>''))(c);
  const glow=small?'':` style="filter:drop-shadow(0 0 1.3px ${c})"`;
  return `<svg class="fmark${cls?' '+cls:''}" viewBox="6 6 52 52" overflow="visible" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="25" fill="${c}"${glow}/><circle cx="${M.x}" cy="${M.y}" r="${M.r}" fill="${D}"/><g transform="translate(${dx.toFixed(2)},${dy.toFixed(2)})">${sign}</g></svg>`; }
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
  l.href=f&&FACTION_MARK[f]?'data:image/svg+xml,'+encodeURIComponent(factionMark(f,'',true).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')):FAVICON.base; }
