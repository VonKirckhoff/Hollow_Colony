'use strict';
/* ---------- the Brood's shield and its Spitters (Dec 2026) ----------
   A group of the Mycelium's Brood sent out together (your A or right-click on an enemy, or a wave of the computer):
   - with a shield beast in it (SCREEN.shield: Brute, Husk, Sporebag) the weaker ones (Crawler, Scuttler, Spitter …) do not run ahead:
     they walk in a knot behind the nearest shield, seen from where it is going, at its pace. They storm ahead once a shield strikes
     (u.firedAt), once every shield is gone, once a shield has nothing more to do, or each one on its own when an enemy comes within
     SCREEN.loose tiles of it. A hit from far off does not let them loose: the shield is meant to take them through the fire.
   - without a shield the group marches as one pack at the pace of the slowest (PACK), the Spitters at the back.
   - the Spitters do not wait for the strike (Dec 2026): once a shield comes within SCREEN.spitGo tiles of its reach to its foe, a Brute starts his charge at it, or the way to
     its own range takes a Spitter as long as the shield needs to its foe (spitTime), the
     Spitters behind it are let loose and go for that same foe from range (u.focusOf = the shield), so the shield and the acid land
     together. As long as their shield fights, a Spitter keeps spitting at whatever the shield is fighting (SCREEN.focus), if it can
     reach it from within its sight; when the shield's foe falls, the shield's next one.
   - a Spitter keeps out of the close fight (spitKeep): an enemy fighter within SCREEN.spitFlee tiles and it backs off to about
     SCREEN.spitFlee+SCREEN.spitBack tiles, away from him and towards its own side, then spits again from there.
   SCREEN: on = 1 shields and hiders · behind = tiles behind the shield the knot walks · spit = tiles behind the shield the Spitters walk
   · gap = tiles between the hiders in the knot · loose = tiles an enemy may come to a hider before it fights on its own
   · idle = seconds a shield may stand without order or target before the knot is let loose · spitFlee / spitBack: see above
   · spitGo = tiles from its reach to its foe at which a shield lets its Spitters loose · spitLead = seconds the Spitters set off early (spitTime) · lane = tiles between the places they spit from (spitLanes) · focus = 1: Spitters spit at what their shield fights
   · spitLag = tiles a Spitter stays behind the middle of its pack · everywhere = 1: also the Brood the computer leads (0: only yours)
   · shield: the types that walk in front (1 = a shield). */
const SCREEN = { on:1, behind:1.4, spit:3, gap:0.9, loose:1.6, idle:3, spitFlee:2.5, spitBack:1.5, spitLag:1.5, everywhere:1, spitGo:1, spitLead:0.2, lane:1.1, focus:1,
  shield:{ brute:1, husk:1, bloater:1 } };
const screenOn=u=>SCREEN.on&&(SCREEN.everywhere||(G.side==='swarm'&&u.mine));
const isShield=u=>!!SCREEN.shield[u.type];
const screenHider=u=>!u.dead&&u.kind==='unit'&&u.faction==='swarm'&&!isShield(u)&&!u.avatar&&!u.def.boss&&!u.def.seed&&!u.def.passive;
/* an enemy that can fight a creature of the Brood */
function broodFoe(u,e){ return !e.dead&&e.kind==='unit'&&!e.downed&&!e.hidden&&!e.aboard&&!e.def.passive&&e.def.damage&&e.faction!=='wild'&&hostile(u.faction,e.faction)
  &&!(u.truce&&e.faction===u.truce)&&!(e.truce&&e.truce===u.faction)&&!(e.crew&&veiled(e)); }
function nearFoe(u,tiles){ const R=tiles*TILE; let best=null, bd=R; for(const e of G.ents){ if(e.kind!=='unit'||Math.abs(e.x-u.x)>R||Math.abs(e.y-u.y)>R||!broodFoe(u,e)) continue; const d=Math.hypot(e.x-u.x,e.y-u.y)-e.r; if(d<bd){ bd=d; best=e; } } return best; }
/* a group sent out together: a shield in front if it has one, otherwise one pack */
function broodGroup(us,goal){ us=us.filter(u=>!u.dead); for(const u of us) u.focusOf=null; const S=screenForm(us,goal), pk=S?S.shields:us;
  if(pk.length>1){ const P={ members:pk, t:-1 }; for(const u of pk) u.pack=P; }
  return S; }
function screenForm(us,goal){ if(!us.length||!screenOn(us[0])) return null;
  const shields=us.filter(u=>isShield(u)&&!u.dead), members=us.filter(screenHider); if(!shields.length||!members.length) return null;
  const S={ shields, members, t0:G.time, loose:false, goal:goal?{x:goal.x,y:goal.y}:null, t:-1 };
  members.forEach((u,i)=>{ u.screen=S; u.screenI=i; u.pack=null;
    if(u.waveDelay>0&&u.waveGoal){ u.waveDelay=0; u.order={type:'amove',x:u.waveGoal.x,y:u.waveGoal.y}; u.waveGoal=null; } });   /* a hider walks with its shield, it does not wait for the others */
  return S; }
function screenRelease(S){ S.loose=true; for(const u of S.members) if(u.screen===S){ if(u.def.attack==='acid') u.focusOf=nearShield(u,S); screenFree(u); } }
function nearShield(u,S){ let s=null, bd=Infinity; for(const v of S.shields){ if(v.dead||v.downed||v.hidden) continue; const d=Math.hypot(v.x-u.x,v.y-u.y); if(d<bd){ bd=d; s=v; } } return s; }
/* the foe a shield is fighting, or about to: its target, or what its order points at */
function shieldFoe(s){ const t=(s.target&&!s.target.dead?s.target:null)||(s.order&&s.order.target&&!s.order.target.dead?s.order.target:null); return t; }
/* a shield is (nearly) in the close fight: its foe lies within SCREEN.spitGo tiles of its reach */
function shieldClose(s){ const t=shieldFoe(s); if(!t) return null; if(s.chargeOn) return t;   /* a charging Brute is there in a moment: the Spitters set off with him */
  const reach=(s.def.range+(s.rangeBonus||0))*TILE+s.r*0.5; return gapTo(s,t)<=reach+SCREEN.spitGo*TILE?t:null; }
/* every Spitter of the group its own place to spit from, SCREEN.lane tiles apart across the way to the foe, in the order they walk in:
   without it they all head for the same spot and the first one there shoves the others back out of range */
function spitLanes(S,s,t){ if(S.lanes) return; S.lanes=true; const a=Math.atan2(t.y-s.y,t.x-s.x), c=Math.cos(a), n=Math.sin(a), side=u=>(u.y-s.y)*c-(u.x-s.x)*n;
  const sp=S.members.filter(u=>!u.dead&&u.def.attack==='acid').sort((p,q)=>side(p)-side(q)); sp.forEach((u,i)=>{ u.lane={a,off:(i-(sp.length-1)/2)*SCREEN.lane*TILE}; }); }
/* where a Spitter walks to get at its shield's foe: its own lane (engage in 09-unit-behaviour.js), or null: straight at it */
function spitLane(u,t,reach,s){ const L=u.lane; s=s||u.focusOf; if(!L||!s||t!==shieldFoe(s)) return null;
  const off=Math.max(-reach*0.7,Math.min(reach*0.7,L.off)), back=Math.sqrt(Math.max(0,reach*reach*0.85-off*off)), c=Math.cos(L.a), n=Math.sin(L.a), x=t.x-c*back-n*off, y=t.y-n*back+c*off;
  return walkableP(x,y)&&lineClear(x,y,t.x,t.y)&&Math.hypot(x-u.x,y-u.y)>6?{x,y}:null; }
/* time for a Spitter to set off: it needs at least as long to come within range of the shield's foe as the shield needs to reach it
   (a Brute that can charge covers the last BRUTE_CHARGE.max tiles faster) */
function spitTime(u,s){ const t=shieldFoe(s); if(!t) return null; const C=BRUTE_CHARGE, v=Math.max(1,speedOf(s));
  const way=Math.max(0,gapTo(s,t)-(s.def.range+(s.rangeBonus||0))*TILE-s.r*0.5), dash=C.on&&s.type==='brute'&&t.kind==='unit'&&t.def.bio&&!t.def.boss&&G.time>=(s.chargeCd||0)?Math.min(way,C.max*TILE):0;
  const shield=(way-dash)/v+dash/(v*(1+C.speed)/2), p=way<12*TILE?(spitLanes(u.screen,s,t),spitLane(u,t,u.def.range*TILE+u.r*0.5,s)):null,
    spit=(p?Math.hypot(p.x-u.x,p.y-u.y):Math.hypot(t.x-u.x,t.y-u.y)-t.r-u.def.range*TILE)/Math.max(1,speedOf(u));
  return spit+SCREEN.spitLead>=shield?t:null; }
/* a Spitter's foe: what its shield is fighting, if it can see to it */
function spitFocus(u){ const s=u.focusOf; if(!s) return;
  if(s.dead||s.hidden||!SCREEN.focus){ u.focusOf=null; return; }
  const t=shieldFoe(s); if(!t||t===u.target||!validTarget(u,t,false)) return;
  if(Math.hypot(t.x-u.x,t.y-u.y)>(u.def.sight+1)*TILE){ if(Math.hypot(s.x-u.x,s.y-u.y)>(u.def.sight+3)*TILE) u.focusOf=null; return; }   /* too far off to help: its own fight (and lost for good once the shield is far away) */
  u.target=t; }
function screenFree(u){ u.screen=null; u.path=null; u.goal=null;
  if(u.viaGoal&&u.order&&u.order.type==='move'){ u.order={type:'amove',x:u.viaGoal.x,y:u.viaGoal.y}; u.viaGoal=null; }   /* a flanker's way round no longer counts */
  if(u.order&&u.order.x!=null) setPath(u,u.order.x,u.order.y); }
function screenUpdate(S){ if(S.loose||G.time<S.t) return; S.t=G.time+0.25;
  const live=S.shields.filter(s=>!s.dead&&!s.downed&&!s.hidden); if(!live.length){ screenRelease(S); return; }
  if(live.some(s=>(s.firedAt||-1)>=S.t0)){ screenRelease(S); return; }   /* a shield struck: now all of them */
  for(const s of live){ if(s.order||s.target||s.waveDelay>0){ s.idleT=0; continue; } s.idleT=(s.idleT||0)+0.25; }
  if(live.every(s=>(s.idleT||0)>=SCREEN.idle)){ screenRelease(S); return; } }   /* the shields stand with nothing to do: no point in hiding */
/* a hider's turn. true = it was moved behind its shield, nothing else this frame */
function screenThink(u,dt){ const S=u.screen;
  if(!S||u.claim||u.haul||u.role!=='wave'||u.rootT!=null){ if(S) u.screen=null; return false; }
  screenUpdate(S); if(S.loose||u.screen!==S) return false;
  if(nearFoe(u,SCREEN.loose)){ screenFree(u); return false; }   /* the fight came to it: it fights */
  let s=null, bd=Infinity; for(const v of S.shields){ if(v.dead||v.downed||v.hidden) continue; const d=Math.hypot(v.x-u.x,v.y-u.y); if(d<bd){ bd=d; s=v; } }
  if(!s){ screenRelease(S); return false; }
  if(u.def.attack==='acid'){ const f=shieldClose(s)||spitTime(u,s); if(f){ spitLanes(S,s,f); screenFree(u); u.focusOf=s; if(validTarget(u,f,false)) u.target=f; return false; } }   /* the shield is at its foe: the Spitters go for it at the same time */
  const rp=(s.target&&!s.target.dead?s.target:null)||(s.order&&s.order.target&&!s.order.target.dead?s.order.target:null)||(s.order&&s.order.x!=null?s.order:null)||S.goal||u.order;
  let dx=rp?rp.x-s.x:0, dy=rp?rp.y-s.y:0, L=Math.hypot(dx,dy);
  if(L<4){ if(s.screenDir){ dx=s.screenDir.x; dy=s.screenDir.y; L=1; } else { dx=s.x-u.x; dy=s.y-u.y; L=Math.hypot(dx,dy)||1; } }
  dx/=L; dy/=L; s.screenDir={x:dx,y:dy};
  const i=u.screenI||0, spit=u.def.attack==='acid', row=Math.floor(i/3)%3, side=(i%3)-1;
  const back=(spit?SCREEN.spit:SCREEN.behind)*TILE+s.r+u.r+row*SCREEN.gap*TILE*0.8, lat=side*SCREEN.gap*TILE;
  let x=s.x-dx*back-dy*lat, y=s.y-dy*back+dx*lat;
  if(!walkableP(x,y)||!lineClear(s.x,s.y,x,y)){ x=s.x-dx*back; y=s.y-dy*back; }   /* no room beside it: straight behind */
  if(!walkableP(x,y)||!lineClear(s.x,s.y,x,y)){ x=s.x-dx*(s.r+u.r+4); y=s.y-dy*(s.r+u.r+4); if(!walkableP(x,y)){ x=s.x; y=s.y; } }   /* a narrow way: right on its heels */
  u.target=null;
  const d=Math.hypot(x-u.x,y-u.y);
  if(Math.abs(dx)>0.2) u.face=dx>0?1:-1;
  if(d<0.35*TILE){ u.path=null; return true; }   /* in its place: stand */
  if(lineClear(u.x,u.y,x,y)&&d<6*TILE){ const sp=Math.min(d,speedOf(u)*dt); moveBy(u,(x-u.x)/d*sp,(y-u.y)/d*sp); if(Math.abs(x-u.x)>2) u.face=x>u.x?1:-1; u.moving=true; u.path=null; u.goal=null; }
  else goTo(u,x,y,dt,0.8);
  return true; }
/* a Spitter keeps out of the close fight. true = it is backing off this frame */
function spitKeep(u,dt){ if(u.def.attack!=='acid'||u.def.boss||u.faction!=='swarm'||!screenOn(u)||u.claim||u.haul||u.avatar) return false;
  if(u.order&&u.order.type==='move'&&!u.viaGoal&&(u.mine||u.role!=='wave')){ u.focusOf=null; return false; }   /* your own move order: it goes where you send it */
  spitFocus(u);   /* the same foe as its shield */
  if(u.backP){ const p=u.backP, d=Math.hypot(p.x-u.x,p.y-u.y); u.backT-=dt;
    if(d<4||u.backT<=0){ u.backP=null; u.path=null; u.goal=null; u.keepT=0; }   /* there: look again at once (still followed: on it goes) */
    else { const sp=Math.min(d,speedOf(u)*dt); moveBy(u,(p.x-u.x)/d*sp,(p.y-u.y)/d*sp); u.moving=true; if(Math.abs(p.x-u.x)>2) u.face=p.x>u.x?1:-1;
      if(u.cd<=0){ const t=findTarget(u,u.def.range,true); if(t){ u.face=t.x>=u.x?1:-1; fire(u,t); } }   /* it spits over its shoulder while it backs off */
      return true; } }
  u.keepT=(u.keepT||0)-dt; if(u.keepT>0) return false; u.keepT=0.2;
  const f=nearFoe(u,SCREEN.spitFlee); if(!f) return false;
  /* away from every fighter near it, leaning towards its own side (where its order came from) */
  let ax=0, ay=0; const R=(SCREEN.spitFlee+1)*TILE;
  for(const e of G.ents){ if(e.kind!=='unit'||Math.abs(e.x-u.x)>R||Math.abs(e.y-u.y)>R||!broodFoe(u,e)) continue; const vx=u.x-e.x, vy=u.y-e.y, l=Math.hypot(vx,vy)||1; ax+=vx/l/Math.max(0.3,l/TILE); ay+=vy/l/Math.max(0.3,l/TILE); }
  let L=Math.hypot(ax,ay); if(L<0.01){ ax=u.x-f.x; ay=u.y-f.y; L=Math.hypot(ax,ay)||1; } ax/=L; ay/=L;
  const want=(SCREEN.spitFlee+SCREEN.spitBack)*TILE, run=Math.max(SCREEN.spitBack*TILE,want-Math.max(0,Math.hypot(u.x-f.x,u.y-f.y)-f.r));
  const a0=Math.atan2(ay,ax);
  for(const da of [0,0.45,-0.45,0.9,-0.9,1.4,-1.4]){ for(const k of [1,0.6]){ const x=u.x+Math.cos(a0+da)*run*k, y=u.y+Math.sin(a0+da)*run*k;
      if(!walkableP(x,y)||!lineClear(u.x,u.y,x,y)) continue;
      if(G.ents.some(e=>e.kind==='unit'&&broodFoe(u,e)&&Math.hypot(e.x-x,e.y-y)<Math.hypot(e.x-u.x,e.y-u.y)-2)) continue;   /* never towards another one */
      u.backP={x,y}; u.backT=run/Math.max(20,speedOf(u))+0.6; u.target=null; u.path=null; u.goal=null; return true; } }
  return false; }   /* cornered: it stands and spits */
