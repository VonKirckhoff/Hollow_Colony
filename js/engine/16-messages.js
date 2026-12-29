'use strict';
/* ---------- 2o. messages ---------- */
/* playing the Mycelium, everything the Lunar Corps says over the radio comes in as an intercept */
const SWARM_VOICES=['The Mycelium','Objective'];
/* how long a message stays: base seconds plus one second per this many letters. Late Dec 2026, less text on the screen: at most `max` at once; the next one waits
   until the oldest has had `yield` of its time (an alert never waits); one that had to wait longer than `wait` seconds is only in the radio log */
const MSG_TIME = { base:5, perSec:13, max:2, yield:0.7, wait:25 };
const MSG_LOG_MAX=200;
/* the radio log (pause menu): everything that was said this mission. note() writes there only: what you already see or hear needs no text on the screen */
function note(who,text,kind){ if(!G) return; (G.msgLog=G.msgLog||[]).push({who,text,kind:kind||'',t:G.time}); if(G.msgLog.length>MSG_LOG_MAX) G.msgLog.shift(); }
/* explanations (Dr. Maas, Kessler, Devreese …) are given once per campaign, not every mission: kept in hc-told per campaign; Reset campaign clears them.
   In a training they come once per mission and are not remembered. */
function toldKey(){ return G.mission.id==='skirmish'?'skirmish':G.mission.rogue?'rogue':G.side; }
function sayOnce(key,who,text,kind){ if(!G) return;
  if(G.mission.training){ G.told=G.told||{}; if(G.told[key]) return; G.told[key]=true; }
  else { const T=store.get('hc-told',{}), c=toldKey(); if(T[c]&&T[c][key]) return; (T[c]=T[c]||{})[key]=1; store.set('hc-told',T); }
  say(who,text,kind); }
function forgetTold(side){ const T=store.get('hc-told',{}); if(side) delete T[side]; store.set('hc-told',side?T:{}); }
/* is this spot on the screen now (2D and 3D)? */
function onScreen(e){ if(typeof V3!=='undefined'&&V3.on&&!V3.lost&&V3.cam){ const p=v3Screen(e.x,e.y,0); return p.ok&&p.x>0&&p.y>0&&p.x<ui.vw&&p.y<ui.vh-ui.hudH; }
  return e.x>G.cam.x&&e.y>G.cam.y&&e.x<G.cam.x+viewW()&&e.y<G.cam.y+viewPlayH(); }
function msgShow(m){ m.born=G.time; G.msgs.push(m); G.msgDirty=true;
  if(!m.kind) SFX.play('radio'); else if(/swarm/.test(m.kind)) SFX.play('heartbeat');
  while(G.msgs.length>MSG_TIME.max){ const i=G.msgs.findIndex(x=>x!==m&&!/alert/.test(x.kind)); G.msgs.splice(i<0?0:i,1); } }
/* from hudTick: the waiting messages, one by one */
function msgTick(){ const Q=G.msgQ; if(!Q||!Q.length) return;
  while(Q.length&&G.time-Q[0].asked>MSG_TIME.wait) Q.shift();
  if(!Q.length) return; const live=G.msgs.filter(m=>G.time-m.born<m.life);
  if(live.length<MSG_TIME.max||live.some(m=>G.time-m.born>=m.life*MSG_TIME.yield)) { G.msgs=live; if(live.length>=MSG_TIME.max) G.msgs.splice(G.msgs.findIndex(m=>G.time-m.born>=m.life*MSG_TIME.yield),1); msgShow(Q.shift()); } }
function say(who,text,kind){ if(!G) return;
  if(G.mission&&G.mission.rogue&&!/script/.test(kind||'')&&ROGUE_ADVISORS[who]){ who=ROGUE_ADVISORS[who]; kind=((kind||'')+' crew').trim(); }   /* Rogue: the engine's warnings come from the crew */
  if(G.mission&&G.mission.rogue&&ROGUE_INTERCEPT.includes(who)&&!/intercept/.test(kind||'')){ kind=((kind||'')+' intercept').trim(); who='Intercept · '+who; }   /* Rogue: the Corps on their radio */
  if(G.side==='swarm'&&!SWARM_VOICES.includes(who)&&!/swarm/.test(kind||'')){ kind=((kind||'')+' intercept').trim(); who='Intercept · '+who; }
  note(who,text,kind); const m={who,text,kind:kind||'',born:G.time,asked:G.time,life:MSG_TIME.base+text.length/MSG_TIME.perSec};
  if(/alert/.test(m.kind)||(!(G.msgQ&&G.msgQ.length)&&G.msgs.filter(x=>G.time-x.born<x.life).length<MSG_TIME.max)) msgShow(m); else (G.msgQ=G.msgQ||[]).push(m); }
let toastT=null;
function toast(text,quiet){ if(!quiet) SFX.play('error'); const el=$('#toast'); el.textContent=text; el.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>el.hidden=true,1600); }
