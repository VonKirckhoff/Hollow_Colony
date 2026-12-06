'use strict';
/* ---------- 2w-b. tools for the Mycelium campaign missions (04–07) ----------
   Light (mission.lightBlind, Lights Out): a running generator lights its streets, and light hurts the Brood. A Swarm creature in the
     light of a running generator is blinded: it moves at SWARM_LIGHT.slow and bites at SWARM_LIGHT.dmg. In the dark (mission.dark)
     the Brood sees the lit streets from afar (light is easy to see).
   Mission helpers: corpsMendGenerators (Engineers go out to restart a dead generator, with an escort),
     corpsRetake (soldiers go back for a lost beacon), colonistBodies (bodies already lying on the map at the start). */
const SWARM_LIGHT = { slow:0.75, dmg:0.7 };
function inGeneratorLight(u){ for(const e of G.ents){ if(e.dead||!e.def||!e.def.generator||!e.powered) continue; if(Math.hypot(e.x-u.x,e.y-u.y)<e.def.light*TILE*0.9) return true; } return false; }
function swarmLightTick(dt){ if(!G.mission.lightBlind) return; G.lightT=(G.lightT||0)-dt; if(G.lightT>0) return; G.lightT=0.25;
  let any=false; for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='swarm') continue; const lit=inGeneratorLight(u); u.blindT=lit?0.5:0; if(lit&&u.mine) any=true; }
  if(any&&!G.vars.saidLight){ G.vars.saidLight=true; say('The Mycelium','The light burns our eyes. In it we are slow and clumsy. Put the light out.','swarm'); } }
function swarmMissionTick(dt){ swarmLightTick(dt); }
/* Lunar Corps: an Engineer (with an escort of `guard` soldiers) goes out to restart every dead generator; one per generator */
function corpsMendGenerators(g,guard){ const gens=G.ents.filter(e=>!e.dead&&e.def&&e.def.generator&&!e.camp);
  for(const gen of gens){ if(gen.powered){ gen.mender=null; continue; } if(gen.mender&&!gen.mender.dead&&!gen.mender.downed) continue;
    const eng=g.corps().filter(u=>u.def.builder&&!u.downed&&!G.ents.some(o=>o.mender===u)).sort((a,b)=>dist(a,gen)-dist(b,gen))[0]; if(!eng) continue;
    gen.mender=eng; eng.stance=null; eng.target=null; eng.order={type:'repair',target:gen}; eng.path=null;
    const esc=g.corps().filter(u=>!u.def.builder&&!u.def.heal&&!u.downed&&!u.guarding&&dist(u,eng)<14*TILE).sort((a,b)=>dist(a,eng)-dist(b,eng)).slice(0,guard||2);
    for(const s of esc){ s.guarding=gen; s.target=null; s.order={type:'amove',x:gen.x+rand(-40,40),y:gen.y+rand(-40,40)}; setPath(s,s.order.x,s.order.y); s.home={x:s.order.x,y:s.order.y}; }
    say('Intercept · Lunar Corps',`${gen.label||'Generator'} is down. Engineer, get it running again.`,'sys'); } }
/* Lunar Corps: soldiers near the base go back for a beacon the Mycelium took */
function corpsRetake(g,beacon,n){ const team=g.corps().filter(u=>!u.def.builder&&!u.downed&&!u.retaking).sort((a,b)=>dist(a,beacon)-dist(b,beacon)).slice(0,g.n(n));
  for(const u of team){ u.retaking=beacon; u.target=null; u.order={type:'amove',x:beacon.x+rand(-30,30),y:beacon.y+rand(-30,30)}; setPath(u,u.order.x,u.order.y); u.home={x:u.order.x,y:u.order.y}; }
  return team; }
/* bodies already lying on the map at the start (colonists): {x,y} tile points; they look like soldiers of `type` */
function colonistBodies(pts,type){ for(const p of pts){ const f=nearestWalkable(p.x,p.y); if(!f) continue; makeBody({ x:(f.x+.5)*TILE, y:(f.y+.5)*TILE, def:UNITS[type||'engineer'], face:Math.random()<0.5?1:-1 }); const b=G.ents[G.ents.length-1]; b.colonist=true; b.def={name:'Fallen colonist'}; } }
