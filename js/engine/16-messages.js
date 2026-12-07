'use strict';
/* ---------- 2o. messages ---------- */
/* playing the Mycelium, everything the Lunar Corps says over the radio comes in as an intercept */
const SWARM_VOICES=['The Mycelium','Objective'];
/* how long a message stays (Dec 2026: longer, the opening lines of Dead Man's Frequency went by too fast to read): base seconds plus one second per this many letters */
const MSG_TIME = { base:8, perSec:13 };
function say(who,text,kind){ if(!G) return;
  if(G.mission&&G.mission.rogue&&!/script/.test(kind||'')&&ROGUE_ADVISORS[who]){ who=ROGUE_ADVISORS[who]; kind=((kind||'')+' crew').trim(); }   /* Rogue: the engine's warnings come from the crew */
  if(G.mission&&G.mission.rogue&&ROGUE_INTERCEPT.includes(who)&&!/intercept/.test(kind||'')){ kind=((kind||'')+' intercept').trim(); who='Intercept · '+who; }   /* Rogue: the Corps on their radio */
  if(G.side==='swarm'&&!SWARM_VOICES.includes(who)&&!/swarm/.test(kind||'')){ kind=((kind||'')+' intercept').trim(); who='Intercept · '+who; }
  G.msgs.push({who,text,kind:kind||'',born:G.time,life:MSG_TIME.base+text.length/MSG_TIME.perSec}); if(!kind) SFX.play('radio'); else if(/swarm/.test(kind)) SFX.play('heartbeat'); if(G.msgs.length>4) G.msgs.shift(); G.msgDirty=true; }
let toastT=null;
function toast(text,quiet){ if(!quiet) SFX.play('error'); const el=$('#toast'); el.textContent=text; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>el.hidden=true,1600); }
