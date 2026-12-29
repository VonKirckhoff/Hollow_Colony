'use strict';
/* ---------- 2k. the Mycelium director ---------- */
function swarmTypes(){ return Object.keys(UNITS).filter(k=>UNITS[k].faction==='swarm' && UNITS[k].weight && G.time>=((G.swarm.cfg.unlock||{})[k] ?? UNITS[k].unlock ?? 0)); }
/* only: an optional list of types (e.g. ['drone','drone','spitter']: repeats make a type more likely). A listed type ignores its unlock time. */
function pickSwarmType(maxCost,only){
  if(only&&only.length){ const opts=only.filter(k=>UNITS[k]&&UNITS[k].biomass<=maxCost); return opts.length?pick(opts):null; }
  const opts=swarmTypes().filter(k=>UNITS[k].biomass<=maxCost); if(!opts.length) return null;
  let tot=opts.reduce((s,k)=>s+UNITS[k].weight,0), r=Math.random()*tot; for(const k of opts){ r-=UNITS[k].weight; if(r<=0) return k; } return opts[0]; }
function swarmCount(){ return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss).length; }
function hives(){ return G.ents.filter(e=>e.type==='hive'&&!e.dead); }
function shafts(){ return G.ents.filter(e=>e.type==='shaft'&&!e.dead&&!e.exit); }   /* e.exit: a Rogue way out, not theirs */
/* Heir shafts (mission swarm.shaftHeirs:true): every mine shaft belongs to the hive nearest to it. When that hive is burnt, its shaft(s)
   take over its role: guards, watching the ground, biomass and the waves, as strong as the hive was (two shafts behind one hive share it).
   spawners(): living hives plus shafts that took over. */
function spawners(){ return G.ents.filter(e=>!e.dead&&(e.type==='hive'||(e.type==='shaft'&&e.heir))); }
function spawnerCount(){ const s=new Set(); for(const e of spawners()) s.add(e.type==='hive'?e.id:'h'+e.heirOf); return s.size; }   /* a hive and its heirs count as one */
/* a tunnel under a hive (shaft entry under:true, Dead Signal) is always that hive's heir, with or without swarm.shaftHeirs:
   once the hive is burnt, the brood keeps coming up out of its tunnel until a collapse (g.bury) closes it. */
function assignHeirs(all){ const hs=hives(); for(const s of shafts()){ if(!all&&!s.under) continue; const h=hs.length?hs.reduce((a,b)=>dist(a,s)<=dist(b,s)?a:b):null; if(h) s.heirOf=h.id; } }
function heirTakeover(){ for(const s of shafts()){ if(s.heir||s.heirOf==null) continue; const h=G.ents.find(e=>e.id===s.heirOf); if(h&&!h.dead) continue;
    const group=shafts().filter(o=>o.heirOf===s.heirOf); for(const o of group){ o.heir=true; o.share=1/group.length; o.cfg={...((h&&h.cfg)||{}), creep:(o.cfg&&o.cfg.creep)||0, eggs:(o.cfg&&o.cfg.eggs)||0};   /* a shaft with creep of its own keeps it: still a nest for the dead */ o.spawnT=rand(3,6);
      G.pings.push({x:o.x,y:o.y,t:0,col:'#a6ff4a'}); if(isVisible(o)||G.seen[Math.floor(o.y/TILE)*G.map.w+Math.floor(o.x/TILE)]) SFX.play('hatch',o.x,o.y); }
    if(G.side==='corps'&&s.under){ say('Sgt. Kessler',G.saidUnder?'Another tunnel open under a burnt hive. Only that charge will shut it.':'The hive is ash, but there is a tunnel under it. They will keep coming up out of that hole until the charge brings the roof down on it.','alert'); G.saidUnder=true; continue; }
    if(G.side==='corps') sayOnce(G.saidHeir?'heir2':'heir',G.mission.rogue?'Capt. Kerckhoffs':'Sgt. Kessler',G.saidHeir?'Another one. That shaft has taken over from the hive we burnt.':'The hive is ash, but they are coming up the old mine shaft behind it now.','alert'); G.saidHeir=true; } }
/* nests: everything with creep the Mycelium brings its dead home to and where Husks heal: hives, and shafts with creep of their own (every shaft since Dec 2026, CREEP.shaft).
   Not yet: a tunnel under a living hive (under:true, the hive is the nest there) and a creepLate shaft while any hive lives. */
function isNest(e){ return !e.dead&&(e.type==='hive'||(e.type==='shaft'&&!e.exit&&!!e.cfg&&e.cfg.creep>0&&!(e.under&&!e.heir)&&!(e.creepLate&&hives().length))); }
function nests(){ return G.ents.filter(isNest); }
/* Waves: they grow for the first few waves and then stop growing, they shrink as you burn hives, and the Mycelium never
   fields more than a set number of creatures at once (a wave that would go over waits).
   Per mission in swarm.waves: max (biggest wave budget), growWaves (how many waves keep growing); in swarm: maxAlive. */
const WAVES = { growWaves:8, maxAlive:40, hiveScale:0.6, waitFull:15, shaftScale:0.9 };   /* shaftScale: waves out of mine shafts (no hive left) are this size */
function swarmCap(){ return (G.swarm.cfg.maxAlive??WAVES.maxAlive)*G.diff.budget; }
function roamCount(){ return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss&&e.role!=='guard').length; }   /* the cap is for what roams: the guards at home do not count */
function waveBudget(){ const S=G.swarm, w=S.cfg.waves, hs=spawnerCount();
  let b=w.budget+w.growth*Math.min(S.waveN-1, w.growWaves??WAVES.growWaves); if(w.max!=null) b=Math.min(b,w.max);
  if(S.hives0&&hs) b*=1-WAVES.hiveScale*(1-Math.min(1,hs/S.hives0));   /* every burnt hive makes the waves smaller */
  return b*G.diff.budget; }
function nextWaveDue(){ const S=G.swarm; if(roamCount()>=swarmCap()*0.85){ S.nextWave=G.time+WAVES.waitFull; return false; } return true; }
function updateSwarm(dt){
  const S=G.swarm, cfg=S.cfg; hiveBurstTick();
  if(S.hives0==null){ S.hives0=hives().length; S.heirs=!!cfg.shaftHeirs||shafts().some(s=>s.under); if(S.heirs) assignHeirs(!!cfg.shaftHeirs); }
  if(S.heirs) heirTakeover();
  const hs=spawners();
  if(!hs.length){ if((cfg.burrows||shafts().length) && cfg.waves && G.time>=S.nextWave && nextWaveDue()){   /* no hive left: they burrow up, or come up the mine shafts */ S.waveN++; launchWave(waveBudget()); S.nextWave=G.time+cfg.waves.every*G.diff.interval; } return; }
  S.biomass+=cfg.rate*hs.reduce((n,h)=>n+(h.share||1)*(h.feed||1),0)*dt;   /* h.feed: a mission's own income boost for one hive (The Matron's Call) */
  for(const h of hs){
    hiveWatch(h,dt);
    h.spawnT-=dt; if(h.spawnT>0) continue; h.spawnT=hiveOpt(h,'guardEvery',14)*rand(0.8,1.2);
    const guards=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.homeHive===h.id&&e.role==='guard').length;
    if(guards>=Math.ceil(hiveOpt(h,'guardMax',4)*(h.share||1))) continue;   /* heir shafts behind one hive share its guards */
    const own=G.side==='swarm';   /* playing the Mycelium, a hive grows its own few guards for free: your biomass is yours */
    const type=pickSwarmType(own?40:S.biomass,hiveOpt(h,'guards',own?['drone','crawler']:null)); if(!type) continue;
    if(!own) S.biomass-=UNITS[type].biomass;
    const u=spawnNearBuilding(type,'swarm',h); if(!u) continue;
    u.role='guard'; u.homeHive=h.id; u.guardAt={x:h.x,y:h.y}; u.order={type:'guard',x:h.x,y:h.y,wait:0};
  }
  if(cfg.waves && G.time>=S.nextWave && nextWaveDue()){
    S.waveN++; launchWave(waveBudget());
    S.nextWave=G.time+cfg.waves.every*G.diff.interval;
  }
}
/* When no hive is left, the Mycelium burrows up out of the regolith instead: at an unseen spot on normal
   ground, 12-22 tiles from the target and well away from your troops. */
function burrowSpot(aim){
  const m=G.map, W=m.w, corps=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.kind==='unit');
  const ref=aim || corps[Math.floor(Math.random()*Math.max(1,corps.length))] || {x:W*TILE/2,y:m.h*TILE/2};
  let best=null;
  for(let i=0;i<400;i++){ const x=1+Math.floor(Math.random()*(W-2)), y=1+Math.floor(Math.random()*(m.h-2)), k=y*W+x;
    if(G.block[k]||m.height[k]!==0||G.vis[k]) continue;
    const px=(x+.5)*TILE, py=(y+.5)*TILE, d=Math.hypot(px-ref.x,py-ref.y)/TILE; if(d<12||d>22) continue;
    if(corps.some(e=>Math.hypot(e.x-px,e.y-py)<9*TILE)) continue;
    best={x,y}; break; }
  return best;
}
/* a wave that comes up out of the ground at a chosen spot (Night Shift: the brood from the side you do not expect).
   only: the types it may hold; first: types that are certainly in it (a Brute). It bulges and climbs out like a burrowing wave. */
function launchWaveAt(budget,from,aim,only,first){ const room=swarmCap()-roamCount(), types=[]; let left=budget, guard=0;
  for(const ty of first||[]) if(UNITS[ty]&&types.length<room){ types.push(ty); left-=UNITS[ty].biomass; }
  while(left>=15&&guard++<80&&types.length<room){ const ty=pickSwarmType(left,only); if(!ty) break; left-=UNITS[ty].biomass; types.push(ty); }
  const tiles=freeTilesNear(from.x,from.y,types.length), out=[];
  if(ANIM.emerge>0&&types.length) G.fx.push({k:'bulge',x:(from.x+.5)*TILE,y:(from.y+.5)*TILE,r:TILE*(1+Math.sqrt(types.length)*0.5),t:ANIM.emerge,max:ANIM.emerge,seed:Math.random()*99});
  types.forEach((ty,i)=>{ const s=tiles[i]; if(!s) return; const u=makeUnit(ty,'swarm',(s.x+.5)*TILE,(s.y+.5)*TILE); u.role='wave'; out.push(u); emergeStart(u); });
  for(const u of out){ u.order={type:'amove',x:aim.x+rand(-30,30),y:aim.y+rand(-30,30)}; setPath(u,u.order.x,u.order.y); }
  addDecal((from.x+.5)*TILE,(from.y+.5)*TILE,22,'rgba(30,26,22,.6)'); makePacks(out); return out; }
/* the shafts from which the brood can walk to p (world point): a flood fill over the terrain and rubble, buildings do not count
   (they can be broken down). A shaft in a sealed pocket would send a wave that never arrives. */
function shaftsReaching(p){ const W=G.map.w, H=G.map.h, N=W*H, open=new Uint8Array(N), seen=new Uint8Array(N), q=new Int32Array(N);
  for(let k=0;k<N;k++) open[k]=G.map.walk[k]?1:0;
  for(const e of G.ents) if(!e.dead&&e.type==='rubble') open[Math.floor(e.y/TILE)*W+Math.floor(e.x/TILE)]=0;
  let tx=Math.floor(p.x/TILE), ty=Math.floor(p.y/TILE), h=0, t=0;
  if(!open[ty*W+tx]){ const o=SPIRAL.find(o=>{ const x=tx+o.x, y=ty+o.y; return x>=0&&y>=0&&x<W&&y<H&&open[y*W+x]; }); if(!o) return shafts(); tx+=o.x; ty+=o.y; }
  q[t++]=ty*W+tx; seen[ty*W+tx]=1;
  while(h<t){ const i=q[h++], x=i%W, y=i/W|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H) continue; const j=ny*W+nx; if(!open[j]||seen[j]) continue; seen[j]=1; q[t++]=j; } }
  return shafts().filter(s=>{ const sx=Math.floor(s.x/TILE), sy=Math.floor(s.y/TILE); for(const o of SPIRAL.slice(0,25)){ const x=sx+o.x, y=sy+o.y; if(x>=0&&y>=0&&x<W&&y<H&&seen[y*W+x]) return true; } return false; }); }
/* not: a hive that sends nothing itself (it is the one calling for help) */
function launchWave(budget,aim,not){
  let hs=spawners().filter(h=>h!==not); const out=[]; let left=budget, guard=0;
  if(!hs.length&&shafts().length){   /* mine shafts: the wave comes up out of one (the nearest to its goal, not one your troops stand on) */
    left*=G.swarm.cfg.shaftScale!=null?G.swarm.cfg.shaftScale:WAVES.shaftScale;   /* the hives are gone: what climbs out of the shafts is less (a mission can set swarm.shaftScale) */
    const corps=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.kind==='unit'), goal=aim||corps[0], open=goal?shaftsReaching(goal):shafts(), all=open.length?open:shafts();   /* never a shaft walled off from the goal (Dead Signal's pocket at the north wall) */
    const ok=all.filter(s=>!corps.some(c=>dist(c,s)<6*TILE)), pool=ok.length?ok:all;
    const sh=aim?pool.sort((a,b)=>dist(a,aim)-dist(b,aim))[0]:pick(pool), room=swarmCap()-roamCount(), wt=G.swarm.cfg.waves&&G.swarm.cfg.waves.types;
    const tiles=freeTilesNear(Math.floor(sh.x/TILE),Math.floor(sh.y/TILE),24);
    while(left>=15 && guard++<80 && out.length<Math.min(room,tiles.length)){ const type=pickSwarmType(left,wt); if(!type) break; left-=UNITS[type].biomass;
      const s=tiles[out.length], u=makeUnit(type,'swarm',(s.x+.5)*TILE,(s.y+.5)*TILE); u.role='wave'; out.push(u); emergeStart(u);   /* they wait in the shaft while it spits dust */
      for(let j=0;j<5;j++) G.fx.push({k:'ember',x:sh.x+rand(-14,14),y:sh.y+rand(-6,8),vx:rand(-40,40),vy:rand(-90,-30),t:0.8,max:0.8,col:pick(['#8a7a6a','#a6ff4a'])}); }
    if(out.length&&ANIM.emerge>0) G.fx.push({k:'shaftspit',x:sh.x,y:sh.y,t:ANIM.emerge,max:ANIM.emerge,seed:Math.random()*99});
    if(out.length){ if(isVisible(sh)||G.seen[Math.floor(sh.y/TILE)*G.map.w+Math.floor(sh.x/TILE)]) G.pings.push({x:sh.x,y:sh.y,t:0,col:'#a6ff4a'}); SFX.play('hatch',sh.x,sh.y);
      if(!G.shaftWarned){ G.shaftWarned=true; sayOnce('shafts','Dr. Maas','The hives are gone, but they are climbing up their shafts.','alert'); } }
  } else if(!hs.length){
    const spot=burrowSpot(aim); if(!spot) return [];
    const types=[], wt=G.swarm.cfg.waves&&G.swarm.cfg.waves.types; while(left>=15 && guard++<80){ const type=pickSwarmType(left,wt); if(!type) break; left-=UNITS[type].biomass; types.push(type); }
    const tiles=freeTilesNear(spot.x,spot.y,types.length);
    if(ANIM.emerge>0&&types.length) G.fx.push({k:'bulge',x:(spot.x+.5)*TILE,y:(spot.y+.5)*TILE,r:TILE*(1+Math.sqrt(types.length)*0.5),t:ANIM.emerge,max:ANIM.emerge,seed:Math.random()*99});   /* the ground bulges first */
    types.forEach((type,i)=>{ const s=tiles[i]; if(!s) return; const u=makeUnit(type,'swarm',(s.x+.5)*TILE,(s.y+.5)*TILE); u.role='wave'; out.push(u); emergeStart(u);
      for(let j=0;j<6;j++) G.fx.push({k:'ember',x:u.x+rand(-10,10),y:u.y+rand(-4,6),vx:rand(-50,50),vy:rand(-80,-20),t:0.7,max:0.7,col:'#8a7a6a'}); });
    addDecal((spot.x+.5)*TILE,(spot.y+.5)*TILE,22,'rgba(30,26,22,.6)');
    if(out.length && !G.burrowWarned){ G.burrowWarned=true; sayOnce('burrow','Dr. Maas','They are burrowing up through the ground. Watch every direction!'); }
  } else {
    if(aim) hs=[...hs].sort((a,b)=>dist(a,aim)-dist(b,aim)).slice(0,2);   // aimed waves come from the nearest hives
    const wt=G.swarm.cfg.waves&&G.swarm.cfg.waves.types;
    const room=swarmCap()-roamCount();   /* never more than the cap at once */
    while(left>=15 && guard++<80 && out.length<room){ const type=pickSwarmType(left,wt); if(!type) break; left-=UNITS[type].biomass;
      const u=spawnNearBuilding(type,'swarm',pick(hs)); if(u){ u.role='wave'; out.push(u); } }
  }
  for(const u of out){ const t=aim || nearestOf(u,e=>e.faction==='corps'&&e.kind==='building'&&!e.def.ground&&!e.def.scenery&&!e.clickOnly&&!deadGen(u,e)) || nearestOf(u,e=>e.faction==='corps'&&e.kind==='unit'&&!e.downed&&!veiled(e));
    if(t){ u.order={type:'amove',x:t.x+rand(-30,30),y:t.y+rand(-30,30)}; setPath(u,u.order.x,u.order.y); } }
  if(hs.length||shafts().length) waveTactic(out);
  makePacks(out,!!not);   /* called to the help of a hive: no gathering first */
  /* no text and no horn for a wave (late Dec 2026): the motion tracker and the pings announce it */
  return out;
}

/* ---------- Swarm tactics ----------
   A big enough wave picks a plan:
   direct – everyone straight in;
   lure   – the fastest few go first, the rest wait a few seconds and hit you while you chase the bait;
   flank  – half the wave swings out wide and comes in from the side. The swing point and the way to it stay out of reach of the
            Lunar Corps (their range + flankClear tiles); the flankers walk there without stopping to fight, then come in.
            If no such point is found (flankOffset … flankOffset+flankSearch tiles out, either side), the wave comes in direct. */
const TACTICS = { minSize:6, lureDelay:9, flankOffset:9, flankSearch:12, flankClear:2, weights:{ direct:0.4, lure:0.3, flank:0.3 } };
/* a swing point for flankers, from (cx,cy) round to goal, out of reach of the Lunar Corps all the way; null if there is none */
function flankPoint(cx,cy,goal){ const T=TACTICS, threats=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&(e.kind==='unit'||e.kind==='building')&&e.def&&e.def.damage&&e.def.range&&!e.downed);
  const safe=(x,y)=>threats.every(e=>Math.hypot(e.x-x,e.y-y)>(e.def.range+(e.rangeBonus||0)+T.flankClear)*TILE);
  const lineSafe=(x0,y0,x1,y1)=>{ const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,y1-y0)/TILE)); for(let i=0;i<=n;i++){ if(!safe(x0+(x1-x0)*i/n,y0+(y1-y0)*i/n)) return false; } return true; };
  const base=Math.atan2(goal.y-cy,goal.x-cx), first=Math.random()<0.5?1:-1;
  for(let off=T.flankOffset;off<=T.flankOffset+T.flankSearch;off+=3) for(const side of [first,-first]){
    const a=base+side*Math.PI/2, mx=(cx+goal.x)/2+Math.cos(a)*off*TILE, my=(cy+goal.y)/2+Math.sin(a)*off*TILE;
    const f=nearestWalkable(Math.floor(mx/TILE),Math.floor(my/TILE)); if(!f) continue; const vx=(f.x+.5)*TILE, vy=(f.y+.5)*TILE;
    if(safe(vx,vy)&&lineSafe(cx,cy,vx,vy)) return {x:vx,y:vy}; }
  return null; }
function waveTactic(out,forced){
  const us=out.filter(u=>u.order); if(us.length<(forced?3:TACTICS.minSize)) return 'direct';
  let r=Math.random(), plan='direct'; if(forced) plan=forced; else for(const [k,w] of Object.entries(TACTICS.weights)){ if(r<w){ plan=k; break; } r-=w; }
  if(plan==='lure'){
    const sorted=[...us].sort((a,b)=>b.def.speed-a.def.speed), bait=Math.max(2,Math.round(us.length*0.3));
    sorted.slice(bait).forEach(u=>{ u.waveDelay=TACTICS.lureDelay+rand(0,2); u.waveGoal={x:u.order.x,y:u.order.y}; u.order=null; u.path=null; });
    if(!G.saidLure){ G.saidLure=true; setTimeout(()=>{ if(G&&!G.over) sayOnce('lure','Sgt. Kessler','Only a handful? That is bait. The rest are waiting.'); },4000); }
  } else if(plan==='flank'){
    const goal={x:us[0].order.x,y:us[0].order.y}, cx=us.reduce((s,u)=>s+u.x,0)/us.length, cy=us.reduce((s,u)=>s+u.y,0)/us.length;
    const via=flankPoint(cx,cy,goal); if(!via) return 'direct';   /* no way round out of their reach: straight in */
    us.filter((u,i)=>i%2===1).forEach(u=>{ u.viaGoal={x:u.order.x,y:u.order.y}; u.order={type:'move',x:via.x+rand(-30,30),y:via.y+rand(-30,30)}; setPath(u,u.order.x,u.order.y); });   /* move, not amove: they do not stop to fight on the way round */
    if(!G.saidFlank){ G.saidFlank=true; sayOnce('flank','Dr. Maas','They are splitting up. Part of them is going around you!'); }
  }
  return plan;
}
/* ---------- a wave moves as a pack ----------
   The units of one wave (or of one part of it: the bait, the waiting rest, the flankers) march together at the pace of the slowest,
   and one that has run ahead waits for the others. Only when any of them is within PACK.contact tiles of the Lunar Corps
   (or fights one of them) is the pack let loose: then the fast ones storm ahead.
   PACK: contact = tiles to the enemy that let the pack loose · lead = tiles a unit may be ahead of the pack's middle before it waits
   · wait = share of the pace it walks at while it waits · every = seconds between two checks of a pack. */
const PACK = { contact:7, lead:2.5, wait:0.35, every:0.5 };
function makePacks(out,rush){ const groups=new Map();
  for(const u of out){ if(!u.order&&!(u.waveDelay>0)) continue; const k=(u.viaGoal?1:0)+(u.waveDelay>0?2:0); if(!groups.has(k)) groups.set(k,{ members:[], t:-1 }); groups.get(k).members.push(u); }
  const link={ list:[] }, lure=groups.has(2)||groups.has(3);   /* the halves of a wave storm together; the bait of a lure (and a rush) goes straight in (12c-brood-assault.js) */
  for(const [k,P] of groups) assaultSend(P.members,P.members[0].viaGoal||P.members[0].waveGoal||P.members[0].order||null,{ gather:!rush&&!(lure&&k<2), link:lure||rush?null:link }); }   /* a shield in front and the weaker ones behind it, or one pack (12b-brood-screen.js) */
function packUpdate(P){ if(G.time<P.t) return; P.t=G.time+PACK.every;
  const live=P.members.filter(u=>!u.dead&&u.pack===P&&u.role==='wave'&&!u.claim&&!u.haul); P.live=live.length;
  if(live.length<2){ P.contact=true; return; }
  P.slow=Math.min(...live.map(u=>u.def.speed*(u.speedMul||1)));
  const mid=live.filter(u=>u.def.attack!=='acid'), m=mid.length?mid:live; P.mid=mid.length>0; P.cx=m.reduce((s,u)=>s+u.x,0)/m.length; P.cy=m.reduce((s,u)=>s+u.y,0)/m.length;   /* the middle of the fighters: the Spitters walk behind it */
  const R=PACK.contact*TILE, foes=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&(e.kind==='unit'||e.kind==='building')&&!e.def.ground&&!e.def.scenery&&!e.clickOnly&&!deadGen(live[0],e)&&!veiled(e));   /* a veiled crew member is no contact; nor is a tower the brood leaves alone (clickOnly) */
  P.contact=live.some(u=>(u.target&&u.target.faction!=='wild'&&!u.target.dead&&dist(u,u.target)<R)||foes.some(e=>Math.abs(e.x-u.x)<R&&Math.abs(e.y-u.y)<R&&Math.hypot(e.x-u.x,e.y-u.y)<R));
  if(P.contact) for(const u of P.members) if(u.pack===P) u.pack=null; }   /* let loose for good: from here every one fights on its own */
/* the pace a pack holds a unit to (0 = no limit) */
function packPace(u){ const P=u.pack; if(!P||u.role!=='wave'||(u.target&&!u.target.dead&&dist(u,u.target)<PACK.contact*TILE)||u.claim||u.haul||u.waveDelay>0) return 0; packUpdate(P); if(P.contact||!u.pack) return 0;
  let pace=P.slow; const o=u.order;
  const g=o&&(o.x!=null?o:o.target&&!o.target.dead?o.target:null);   /* an attack order (your right-click) marches on its target */
  if(g&&u.def.attack==='acid'&&SCREEN.on&&P.mid){ if(Math.hypot(g.x-u.x,g.y-u.y)<Math.hypot(g.x-P.cx,g.y-P.cy)+SCREEN.spitLag*TILE) pace*=PACK.wait; }   /* a Spitter stays at the back */
  else if(g&&Math.hypot(u.x-P.cx,u.y-P.cy)>PACK.lead*TILE&&Math.hypot(g.x-u.x,g.y-u.y)<Math.hypot(g.x-P.cx,g.y-P.cy)-PACK.lead*TILE) pace*=PACK.wait;   /* ahead of the others: wait for them */
  return pace; }
/* Called from swarmThink: waiting lure groups and flankers on their way to the side point. */
function tacticThink(u,dt){
  if(u.waveDelay>0){ u.waveDelay-=dt; if(u.waveDelay<=0&&u.waveGoal){ u.order={type:'amove',x:u.waveGoal.x,y:u.waveGoal.y}; setPath(u,u.order.x,u.order.y); u.waveGoal=null; } return true; }
  if(u.viaGoal && !u.target && (!u.order||Math.hypot(u.order.x-u.x,u.order.y-u.y)<2*TILE)){ u.order={type:'amove',x:u.viaGoal.x,y:u.viaGoal.y}; setPath(u,u.order.x,u.order.y); u.viaGoal=null; }
  return false;
}

/* ---------- a hive defends itself ----------
   Every hit makes it scream (at most once per `cooldown` seconds): it births an emergency brood that goes straight for the attacker.
   Below `helpAt` of its health it calls the other hives once, and they send a wave to it.
   Missions can make this fiercer with swarm.hiveRage (Hold Kappa: the hives there are not meant to be destroyed). */
const HIVE_DEFENCE = { cooldown:12, brood:45, helpAt:0.6, help:70, aggro:8, aggroBrood:45, aggroCooldown:18 };
function hiveScream(h,src){
  if(h.dead||G.time<(h.screamAt||0)) return; const D=G.diff, rage=hiveOpt(h,'rage',G.swarm.cfg.hiveRage||1);
  h.screamAt=G.time+HIVE_DEFENCE.cooldown*D.interval/Math.sqrt(rage);
  const out=hiveBrood(h,src,hiveOpt(h,'brood',HIVE_DEFENCE.brood)*D.budget*rage);
  if(out.length){ G.fx.push({k:'boom',x:h.x,y:h.y,t:0.35,max:0.35,r:28,col:'#a6ff4a'}); if(isVisible(h)) SFX.play('hatch',h.x,h.y);
    if(!G.saidScream && isVisible(h)){ G.saidScream=true; sayOnce('scream','Dr. Maas','The hive is screaming. It births defenders as long as you hit it!'); } }
  if(!h.calledHelp && h.hp<h.maxHp*hiveOpt(h,'helpAt',HIVE_DEFENCE.helpAt) && hives().length>1){ h.calledHelp=true;
    const w=launchWave(HIVE_DEFENCE.help*D.budget*rage,{x:h.x,y:h.y},hiveOpt(h,'shell',false)?h:null); if(w.length) sayOnce('help','Sgt. Kessler','The other hives heard that. They are coming to its aid!','alert'); }
}

/* a setting for one hive: its own value (mission start.hives entry), else the mission's swarm value, else the default */
function hiveOpt(h,key,def){ if(h.cfg&&h.cfg[key]!=null) return h.cfg[key]; const c=G.swarm.cfg; if(c[key]!=null) return c[key]; return def; }
/* an emergency brood: biomass spent on fresh units that go straight for the target */
function hiveBrood(h,target,budget){ let left=budget, guard=0; const out=[], only=hiveOpt(h,'guards',null); if(swarmCount()>60) return out;   /* never a runaway swarm */
  while(left>=15 && guard++<20){ const type=pickSwarmType(left,only); if(!type) break; const u=spawnNearBuilding(type,'swarm',h); if(!u) break; left-=UNITS[type].biomass;
    u.role='hunt'; if(target&&target.kind==='unit'&&!target.dead){ u.target=target; u.order={type:'amove',x:target.x,y:target.y}; setPath(u,target.x,target.y); } out.push(u); }
  return out; }
/* A hive notices soldiers who come within its aggro radius (tiles × difficulty): its guards go for them and it births a brood.
   Then it waits aggroCooldown seconds before it can react to that again. aggro:0 makes a hive blind (it still screams when hit). */
function hiveWatch(h,dt){
  h.watchT=(h.watchT||0)-dt; if(h.watchT>0) return; h.watchT=0.5;
  const R=hiveOpt(h,'aggro',HIVE_DEFENCE.aggro)*(G.diff.aggro||1)*TILE; if(R<=0||G.time<(h.aggroAt||0)) return;
  const t=nearestOf(h,e=>e.kind==='unit'&&e.faction==='corps'&&!e.def.escort&&!e.downed&&!e.scent&&!veiled(e));   /* Hive Scent (Rogue): the hive does not notice him; nor a veiled one (Among Them) */ if(!t||dist(h,t)>R) return;
  const D=G.diff, rage=hiveOpt(h,'rage',G.swarm.cfg.hiveRage||1);
  h.aggroAt=G.time+hiveOpt(h,'aggroCooldown',HIVE_DEFENCE.aggroCooldown)*D.interval;
  for(const e of G.ents){ if(e.kind==='unit'&&!e.dead&&e.faction==='swarm'&&e.homeHive===h.id){ e.target=t; } }
  const out=hiveBrood(h,t,hiveOpt(h,'aggroBrood',HIVE_DEFENCE.aggroBrood)*D.budget*rage);
  if(out.length){ G.fx.push({k:'boom',x:h.x,y:h.y,t:0.35,max:0.35,r:24,col:'#a6ff4a'}); if(isVisible(h)) SFX.play('hatch',h.x,h.y);
    G.pings.push({x:h.x,y:h.y,t:0,col:'#a6ff4a'});
    if(!G.saidAggro){ G.saidAggro=true; sayOnce('aggro','Dr. Maas','The hive has noticed you. Keep your distance, or burn it down.','alert'); } }
}

/* ---------- a hive shuts itself (Dec 2026): it holds out longer, so there is a swarm to fight ----------
   Only where a mission or hive sets shell:true (Dust Landing, The Hollow Colony, Blackout, High Ground: the missions with weak hives).
   At evenly spread marks of its health (closings per difficulty: 3 = 75, 50 and 25%) fleshy petals fold over the bulb for `time` seconds:
   it takes `armor` less damage, loses nothing past the mark, and births a brood of `brood` biomass (× difficulty) for the attacker.
   swarm.helpAt: the health share below which it calls the other hives (1 = at the first hit; a hive that shuts itself gets that wave
   from the others only). swarm.lastBrood: biomass of a last brood that breaks out when a dead hive caves in (G.hiveBursts, × difficulty). */
const HIVE_SHELL = { closings:{ easy:2, normal:3, hard:3 }, time:9, armor:0.85, brood:20, fold:0.5, siege:8 };
/* a hive that shuts itself was hit in the last `siege` seconds: the hunt (swarmHunt) waits until the fight is over */
function hiveSiege(){ return hives().some(h=>h.hitAt!=null&&G.time-h.hitAt<HIVE_SHELL.siege&&hiveOpt(h,'shell',false)); }
function hiveShut(h){ return !!h.shutT&&G.time<h.shutT; }
/* how far the petals are closed, 0 … 1 (2D and 3D) */
function shellK(h){ if(!h.shutT||!(HIVE_SHELL.fold>0)) return hiveShut(h)?1:0; const k=clamp(Math.min((G.time-h.shutAt)/HIVE_SHELL.fold,(h.shutT+HIVE_SHELL.fold-G.time)/HIVE_SHELL.fold),0,1); return k*k*(3-2*k); }
/* from damage() in 08-combat.js: what is left of a hit on this hive */
function hiveShell(h,amt,src){ const S=HIVE_SHELL; if(!src||!src.faction||!hostile('swarm',src.faction)||!hiveOpt(h,'shell',false)) return amt;
  if(hiveShut(h)){ if(G.time>=(h.shutSaid||0)){ h.shutSaid=G.time+1.5; G.fx.push({k:'text',x:h.x,y:h.y-34,t:0.8,max:0.8,txt:'SHUT',col:'#d9a6ff'}); } return amt*(1-S.armor); }
  const N=S.closings[G.diffKey]||0, n=h.shutN||0; if(n>=N) return amt;
  const mark=h.maxHp*(1-(n+1)/(N+1)); if(h.hp-amt>mark) return amt;
  h.shutN=n+1; h.shutAt=G.time; h.shutT=G.time+S.time; h.shutSaid=G.time+1;
  const out=hiveBrood(h,src,S.brood*G.diff.budget);
  G.fx.push({k:'boom',x:h.x,y:h.y,t:0.4,max:0.4,r:34,col:'#b06adf'}); if(isVisible(h)){ SFX.play('squelch',h.x,h.y); if(out.length) SFX.play('hatch',h.x,h.y); }
  if(!G.saidShut&&isVisible(h)){ G.saidShut=true; sayOnce('shut','Sgt. Kessler','It is shutting itself! Kill what comes out and wait for it to open.','alert'); }
  return Math.max(0,h.hp-mark); }
/* the last brood: booked when the hive dies (kill in 08), out when it caves in */
function hiveLastBrood(h){ const b=hiveOpt(h,'lastBrood',0); if(!(b>0)||G.side!=='corps') return;
  (G.hiveBursts=G.hiveBursts||[]).push({ at:G.time+HIVE_DEATH.scream, x:h.x, y:h.y, tx:h.tx, ty:h.ty, size:h.size, cfg:h.cfg||null, budget:b*G.diff.budget }); }
function hiveBurstTick(){ if(!G.hiveBursts||!G.hiveBursts.length) return; const due=G.hiveBursts.filter(b=>G.time>=b.at); if(!due.length) return; G.hiveBursts=G.hiveBursts.filter(b=>G.time<b.at);
  for(const b of due){ const t=nearestOf(b,e=>e.kind==='unit'&&e.faction==='corps'&&!e.downed&&!e.aboard&&!veiled(e)), out=hiveBrood({...b,def:BUILDINGS.hive},t,b.budget);
    if(!out.length) continue; G.fx.push({k:'boom',x:b.x,y:b.y,t:0.4,max:0.4,r:36,col:'#a6ff4a'}); SFX.play('hatch',b.x,b.y);
    if(!G.saidBurst){ G.saidBurst=true; sayOnce('burst','Sgt. Kessler','Still something alive in there. They are breaking out!','alert'); } } }

/* ---------- a hive's acid blood (Dec 2026): keep your distance ----------
   Every hit on a hive spatters acid back towards where the shot came from (hiveSpatter, from damage in 08-combat.js). It reaches
   `zone` tiles out from the hive's edge (gapTo) and no further: a soldier farther off is always safe, there is nothing to dodge.
   Soldiers in the zone on the shooter's side (within `cone` radians; the shooter always) take `spat`, up to `close`× right against
   the hive, at most once per `every` s each; × G.diff.acid. No rim is drawn: the drops show how far it reaches.
   The look: thick drops fly out in an arc (fx 'acidDrop') and land as sizzling splats on the ground (G.acidSplats, only to look at,
   no damage); a soldier hit smokes, hisses and burns green (u.eatT, drawAcidEat / 3D in 33c); the hive tears open as it is hurt:
   a wound opens at each of WOUNDS' hp marks (hiveWounds), it drips, and every open wound makes the spray thicker and spurts from it.
   Off when the player is the Mycelium unless a mission sets swarm.acid:true; acid:false on a mission or hive switches it off.
   The Pyro has no exception: he burns from inside the zone. */
const HIVE_ACID = { on:true, zone:2.5, spat:3, close:2.5, cone:0.9, every:0.4, eat:1.6, spray:0.12, drops:6, perWound:3, flight:0.55, arc:34, splatLife:2.6, splatMax:90, drip:0.3 };
/* the wounds: top-down direction (radians, 0 = east), height on the bulb (0 foot … 1 top), and the health share below which it opens */
const WOUNDS = [ { a:0.5, t:0.55, at:0.85 }, { a:2.6, t:0.4, at:0.65 }, { a:-1.3, t:0.7, at:0.45 }, { a:-0.3, t:0.3, at:0.25 } ];
function hiveAcidOn(h){ return HIVE_ACID.on&&h&&!h.dead&&h.type==='hive'&&h.truce!=='corps'&&!!hiveOpt(h,'acid',G.side!=='swarm'); }
const acidMul=()=>(G.diff&&G.diff.acid)||1;
function inAcid(u,h){ return !u.dead&&u.kind==='unit'&&u.faction==='corps'&&!u.downed&&!u.aboard&&!u.def.escort&&!u.def.convoy&&!u.invuln&&gapTo(u,h)<HIVE_ACID.zone*TILE; }
function acidVictims(h){ return G.ents.filter(u=>inAcid(u,h)); }
function hiveWounds(h){ const f=h.hp/h.maxHp; return WOUNDS.filter(w=>f<w.at); }
/* where a wound sits in 2D (on the sprite) */
function woundAt(h,w){ const R=h.size*TILE*0.32; return { x:h.x+Math.cos(w.a)*R, y:h.y+Math.sin(w.a)*R*0.55-8-w.t*16 }; }
function acidEat(u,amt){ damage(u,amt*acidMul(),{faction:'swarm',dead:true,acid:true}); u.acidT=ANIM.acid; u.eatT=HIVE_ACID.eat;
  if(G.time>=(u.acidSaid||0)){ u.acidSaid=G.time+3; G.fx.push({k:'text',x:u.x,y:u.y-30,t:0.8,max:0.8,txt:'ACID',col:'#a6ff4a'}); if(isVisible(u)) SFX.play('hiss',u.x,u.y); } }
function hiveSpatter(h,src){
  if(!hiveAcidOn(h)||!src||src.x==null||!src.faction||!hostile('swarm',src.faction)) return; const A=HIVE_ACID, a0=Math.atan2(src.y-h.y,src.x-h.x);
  for(const u of acidVictims(h)){ const da=Math.abs(((Math.atan2(u.y-h.y,u.x-h.x)-a0+Math.PI*3)%(Math.PI*2))-Math.PI); if(u!==src&&da>A.cone) continue;
    if(G.time<(u.spatAt||0)) continue; u.spatAt=G.time+A.every;
    const near=1-clamp(gapTo(u,h)/(A.zone*TILE),0,1); acidEat(u,A.spat*(1+(A.close-1)*near)); }
  if(G.time<(h.sprayAt||0)) return; h.sprayAt=G.time+A.spray;
  const ws=hiveWounds(h), e=h.size*TILE/2, n=A.drops+A.perWound*ws.length;
  let from=null, best=9; for(const w of ws){ const d=Math.abs(((w.a-a0+Math.PI*3)%(Math.PI*2))-Math.PI); if(d<best){ best=d; from=w; } }   /* it spurts from the open wound facing the shooter */
  const o=from&&best<1.4?woundAt(h,from):{x:h.x+Math.cos(a0)*e*0.8,y:h.y+Math.sin(a0)*e*0.8-10};
  for(let i=0;i<n;i++){ const a=a0+rand(-A.cone,A.cone)*0.8, r=e+rand(0.25,1)*A.zone*TILE, tx=h.x+Math.cos(a)*r, ty=h.y+Math.sin(a)*r, dur=A.flight*rand(0.75,1.2);
    G.fx.push({k:'acidDrop',x:o.x,y:o.y,sx:o.x,sy:o.y,tx,ty,arc:A.arc*rand(0.7,1.3),sz:rand(3,5),t:dur,max:dur});
    G.acidSplats.push({x:tx,y:ty,at:G.time+dur,t:A.splatLife,max:A.splatLife,r:rand(6,11),seed:Math.random()*10}); }
  if(G.acidSplats.length>A.splatMax) G.acidSplats.splice(0,G.acidSplats.length-A.splatMax);
}
/* every frame: the splats fade, open wounds drip */
function acidBloodTick(dt){ if(!G.acidSplats) G.acidSplats=[];
  for(const s of G.acidSplats) if(G.time>=s.at) s.t-=dt; G.acidSplats=G.acidSplats.filter(s=>s.t>0);
  for(const h of G.ents){ if(h.type!=='hive'||!hiveAcidOn(h)) continue; const ws=hiveWounds(h); if(!ws.length) continue;
    h.dripT=(h.dripT||0)-dt; if(h.dripT>0) continue; h.dripT=HIVE_ACID.drip/ws.length*rand(0.7,1.3);
    const p=woundAt(h,pick(ws)); G.fx.push({k:'spark',x:p.x+rand(-2,2),y:p.y,vx:rand(-6,6),vy:rand(10,30),air:0.9,t:0.7,max:0.7,col:'#a6ff4a'}); }
}
/* a flying drop (fx 'acidDrop'): where it is now, and how high (px) */
function acidDropAt(f){ const k=1-Math.max(0,f.t/f.max); return { x:f.sx+(f.tx-f.sx)*k, y:f.sy+(f.ty-f.sy)*k, h:Math.sin(k*Math.PI)*f.arc+(1-k)*8, k }; }
function drawAcidDrop(f){ const p=acidDropAt(f), y=p.y-p.h;
  ctx.fillStyle='rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(p.x,p.y,f.sz,f.sz*0.5,0,0,Math.PI*2); ctx.fill();
  const b=acidDropAt({...f,t:Math.min(f.max,f.t+0.06)}); ctx.strokeStyle='rgba(166,255,74,.55)'; ctx.lineWidth=f.sz; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(b.x,b.y-b.h); ctx.lineTo(p.x,y); ctx.stroke(); ctx.lineCap='butt';   /* a short trail */
  ctx.globalCompositeOperation='lighter'; ctx.fillStyle='rgba(140,255,60,.35)'; ctx.beginPath(); ctx.arc(p.x,y,f.sz*2.2,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#d8ff8a'; ctx.beginPath(); ctx.arc(p.x,y,f.sz,0,Math.PI*2); ctx.fill(); }
/* the splats and the wounds' puddles on the ground (2D, and the 3D ground layer) */
function drawAcidBlood(now){ if(!G.acidSplats) return;
  for(const s of G.acidSplats){ if(G.time<s.at) continue; const a=s.t/s.max, g=1-a;
    const r=s.r*(0.6+0.4*Math.min(1,g*5)+g*0.3);   /* it splashes open, then spreads a little */
    ctx.fillStyle=`rgba(30,40,10,${0.45*a})`; ctx.beginPath(); ctx.ellipse(s.x,s.y,r*1.15,r*0.65,0,0,Math.PI*2); ctx.fill();   /* the scorched ground under it */
    ctx.fillStyle=`rgba(110,215,30,${0.75*a})`; ctx.beginPath(); ctx.ellipse(s.x,s.y,r,r*0.55,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=`rgba(205,255,120,${0.7*a})`; ctx.beginPath(); ctx.ellipse(s.x-r*0.2,s.y-r*0.1,r*0.45,r*0.22,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=`rgba(225,255,170,${a})`; for(let i=0;i<4;i++){ const b=(now/300+s.seed+i*0.29)%1; ctx.fillRect(Math.round(s.x+Math.cos(s.seed+i*1.7)*r*0.6)-1,Math.round(s.y+Math.sin(s.seed+i*1.7)*r*0.3-b*10),2,2); }   /* bubbles and fumes */
    ctx.fillStyle=`rgba(170,190,150,${0.35*a})`; { const b=(now/900+s.seed)%1; ctx.beginPath(); ctx.arc(s.x,s.y-6-b*16,2+b*5,0,Math.PI*2); ctx.fill(); } }
  for(const h of G.ents){ if(h.type!=='hive'||!hiveAcidOn(h)) continue; const ws=hiveWounds(h);
    for(const w of ws){ const R=h.size*TILE*0.42, x=h.x+Math.cos(w.a)*R, y=h.y+Math.sin(w.a)*R*0.6+10; ctx.fillStyle='rgba(110,210,30,.45)'; ctx.beginPath(); ctx.ellipse(x,y,11,5,0,0,Math.PI*2); ctx.fill(); } }
}
/* the petals over the 2D hive while it is shut (HIVE_SHELL): they rise from its foot and fold together at the top */
function drawHiveShell(h,now){ const k=shellK(h); if(k<=0) return; const cx=h.x, foot=h.y+24, top=foot-(58+Math.sin(now/160)*1.5)*k, W=31;
  for(const i of [-2,2,-1,1,0]){ const bx=cx+i*W*0.36, w=W*0.4, bow=i*W*0.16*(1-k*0.6), tx=cx+i*W*0.36*(1-k), ty=top+Math.abs(i)*5*k;
    const g=ctx.createLinearGradient(0,foot,0,ty); g.addColorStop(0,'#24182c'); g.addColorStop(0.6,i%2?'#4a2f5a':'#5c3e6e'); g.addColorStop(1,'#7d5690');
    ctx.fillStyle=g; ctx.strokeStyle='#1a0b20'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(bx-w,foot-Math.abs(i)*3);
    ctx.quadraticCurveTo(bx-w+bow*1.6-3,(foot+ty)/2,tx,ty); ctx.quadraticCurveTo(bx+w+bow*1.6+3,(foot+ty)/2,bx+w,foot-Math.abs(i)*3); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle=`rgba(166,255,74,${(0.25+0.2*Math.sin(now/220+i))*k})`; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(bx,foot-5); ctx.quadraticCurveTo(bx+bow*1.6,(foot+ty)/2,tx,ty+5); ctx.stroke(); } }   /* a vein with sap down the middle */
/* the wounds on the 2D hive: dark torn lips round a glowing slit that pulses */
function drawHiveWounds(h,now){ if(!hiveAcidOn(h)) return;
  for(const w of hiveWounds(h)){ const p=woundAt(h,w), q=0.6+0.4*Math.sin(now/180+w.a*3);
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(120,255,50,${0.25*q})`; ctx.beginPath(); ctx.arc(p.x,p.y,11,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#1a0b20'; ctx.beginPath(); ctx.ellipse(p.x,p.y,9,5,w.a*0.4,0,Math.PI*2); ctx.fill();   /* torn lips */
    ctx.fillStyle='#6b3a5c'; ctx.beginPath(); ctx.ellipse(p.x,p.y-1,9,5,w.a*0.4,Math.PI*1.1,Math.PI*1.9); ctx.fill();
    ctx.fillStyle=`rgba(190,255,90,${q})`; ctx.beginPath(); ctx.ellipse(p.x,p.y,6,2.4*q+0.6,w.a*0.4,0,Math.PI*2); ctx.fill();   /* the glowing slit, pulsing */
    ctx.fillStyle='rgba(166,255,74,.9)'; for(let i=0;i<2;i++){ const d=(now/600+w.a+i*0.5)%1; ctx.fillRect(Math.round(p.x-2+i*4),Math.round(p.y+3+d*12),2,3); } } }   /* runs down the bulb */
/* a soldier the acid blood eats into: smoke and green flames (2D; 3D in 33c) */
function drawAcidEat(u,now){ const a=Math.min(1,u.eatT/0.6), sp=SPR[u.sprite||u.def.sprite], hh=sp.h*(u.def.scale||2);
  for(let i=0;i<5;i++){ const ph=(now/1000*0.8+i*0.2+u.id*0.13)%1; ctx.fillStyle=`rgba(165,180,150,${(0.5-ph*0.45)*a})`; ctx.beginPath(); ctx.arc(u.x-6+i*3+Math.sin(ph*5+i)*3,u.y-hh*0.5-ph*24,2+ph*5,0,Math.PI*2); ctx.fill(); }
  for(let i=0;i<4;i++){ const f=0.5+0.5*Math.sin(now/45+i*2.3+u.id), x=u.x-6+i*4; ctx.fillStyle=`rgba(180,255,80,${(0.5+0.5*f)*a})`; ctx.beginPath(); ctx.moveTo(x-3,u.y); ctx.lineTo(x,u.y-8-f*8); ctx.lineTo(x+3,u.y); ctx.fill(); } }

/* ---------- the hunt: a Husk leads the Mycelium to your soldiers (during play and after a defeat) ----------
   Every `every` seconds (afterEvery once the mission is lost), as long as soldiers live:
   - a full-grown Husk is told where the nearest soldiers are and leads the attack (THE HUNT); a fresh party from the nest
     nearest to him joins his war party (up to partyMax), so the last blow stays his;
   - idle hunters go looking for soldiers;
   - with no Husk about, a plain wave goes for a soldier.
   This comes on top of the mission's own waves. Each round is a little bigger (grow, up to growMax rounds).
   A mission can switch it off with swarm.hunt:false (the hunt after a defeat still runs), or tune it with swarm.hunt:{ every, budget, grow, growMax, … }. */
const HUNT_DEFAULT = { every:30, afterEvery:20, first:6, budget:40, afterBudget:60, grow:0.2, growMax:10, partyMax:8 };
function huntCfg(){ const h=G.swarm.cfg.hunt; return h&&typeof h==='object'?{...HUNT_DEFAULT,...h}:HUNT_DEFAULT; }
function swarmHunt(dt){ if(G.side!=='corps'||G.mission.training) return; const S=G.swarm, lost=afterDefeat(); if(!lost&&S.cfg.hunt===false) return;
  const HUNT=huntCfg();
  S.huntT=(S.huntT??(lost?HUNT.first:HUNT.every))-dt; if(!lost&&hiveSiege()) S.huntT=Math.max(S.huntT,HIVE_SHELL.siege);   /* no hunting party on top of a hive that shuts itself */ if(S.huntT>0) return; S.huntT=lost?HUNT.afterEvery:HUNT.every;
  const corps=G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.faction==='corps'&&!e.def.escort&&!e.def.ground&&!rogueHuntSkip(e)&&!veiled(e)); if(!corps.length) return;   /* Rogue: a tainted one smells like the brood */
  const near=u=>{ let b=null, bd=Infinity; for(const e of corps){ const d=dist(u,e); if(d<bd){ bd=d; b=e; } } return b; };
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='swarm'||u.target||u.claim||u.haul||u.def.boss||u.def.founder) continue;
    if(!(u.role==='hunt'||u.role==='wave')||(u.order&&u.order.type==='amove')) continue; const t=near(u); u.order={type:'amove',x:t.x,y:t.y}; setPath(u,t.x,t.y); }
  const n=S.huntN=(S.huntN||0)+1, budget=(lost?HUNT.afterBudget:HUNT.budget)*(1+HUNT.grow*Math.min(n,HUNT.growMax))*G.diff.budget;
  const husk=G.ents.filter(e=>huskHunter(e)).sort((a,b)=>dist(a,near(a))-dist(b,near(b)))[0];
  if(husk){ const t=near(husk); if(!husk.target){ husk.order={type:'amove',x:t.x,y:t.y}; setPath(husk,t.x,t.y); }
    if(escortsOf(husk).length<HUNT.partyMax&&nests().length&&roamCount()<swarmCap()) for(const u of launchWave(budget,husk)) joinEscort(u,husk);   /* they gather round the Husk and go in with him */
    if(isVisible(husk)){ G.fx.push({k:'text',x:husk.x,y:husk.y-48,t:1.4,max:1.4,txt:'THE HUNT',col:'#ff5a4f'});
      if(!G.saidHunt){ G.saidHunt=true; sayOnce('hunt','Dr. Maas','The Husk is calling the brood to it. They are coming for us.','alert'); } } }
  else if(roamCount()<swarmCap()) launchWave(budget,pick(corps)); }
