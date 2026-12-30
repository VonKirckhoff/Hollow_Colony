'use strict';
/* ---------- 2c. game state ---------- */
let G=null;
/* Campaign progress: per mission the best difficulty it was won on, the best time and the date (hc-progress),
   and whether it was ever won without losing a soldier (flawless: the best difficulty it was done on). */
const DIFF_RANK={ easy:1, normal:2, hard:3 };
function loadProgress(key='hc-progress'){ const p=store.get(key,{}); p.results=p.results||{};
  for(const id of p.done||[]) if(!p.results[id]) p.results[id]={ diff:'normal', time:null, at:null };   // older saves
  delete p.done; return p; }
const isCorpsMission=id=>MISSIONS.some(m=>m.id===id);
function resultOf(id){ return ui.progress.results[id]||null; }
function isDone(id){ return !!resultOf(id); }
function recordWin(id,diff,time,flawless){ const P=ui.progress, r=P.results[id], keep=r&&r.flawless;
  if(!r || DIFF_RANK[diff]>DIFF_RANK[r.diff]) P.results[id]={ diff, time, at:Date.now() };
  else if(diff===r.diff && (r.time==null||time<r.time)) r.time=time;
  const n=P.results[id]; if(keep) n.flawless=keep;
  if(flawless && (!n.flawless || DIFF_RANK[diff]>DIFF_RANK[n.flawless])) n.flawless=diff;   /* won without losing a soldier: the best difficulty it was done on */
  store.set('hc-progress',P); }
const ui={ mode:'menu', mouse:{x:0,y:0,wx:0,wy:0,inWin:false}, drag:null, pan:null, placing:null, amove:false, keys:{}, dpr:1, vw:0, vh:0, hudH:0,
  diff:store.get('hc-diff','normal'), follow:store.get('hc-follow',true), tracker:true, voices:store.get('hc-voices',true), voiceVol:store.get('hc-voice-vol',0.3), zombie:store.get('hc-zombie',false), campSide:store.get('hc-camp-side','corps'), skMap:'kappa', progress:loadProgress(), roster:null /* loaded at boot (23-main-loop.js) */, lastClick:{id:0,t:0}, menuCam:{x:0,y:0} };
let NEXT_ID=1;

function newGame(mission, diffKey){ swarmRestore(mission);
  const map=loadMap(mission.map); mapUnmend(map);   /* what was mended in the last game is broken again */
  const N=map.w*map.h;
  const asSwarm=mission.side==='swarm';
  G={ mission, map, side:asSwarm?'swarm':'corps', diff:asSwarm?DIFFICULTY.normal:(DIFFICULTY[diffKey]||DIFFICULTY.normal), corpsDiff:asSwarm?(SWARM_DIFF[diffKey]||SWARM_DIFF.normal):null, diffKey, ents:[], fx:[], shots:[], decals:[], time:0, speed:1,
      salvage:mission.start.salvage||0, block:new Uint8Array(N), vis:new Uint8Array(N), seen:new Uint8Array(N), reveals:[],
      sel:[], groups:{}, groupForm:{}, objectives:[], triggers:mission.triggers.map(t=>({...t,fired:false})), vars:{}, timer:null,
      stats:{ kills:0, lost:0, soldiers:0, assets:0, crates:0, cocoons:0, built:0, trained:0, hives:0 }, msgs:[], over:null, paused:false,
      cam:{x:0,y:0}, pings:[], pools:[], acidSplats:[], flareList:[], barks:[], msgLog:[], msgQ:[], flares:(mission.flares!==undefined?mission.flares:mission.dark?SQUAD.flare.perDarkMission:SQUAD.flare.perMission), markers:[], alert:null, alertT:0, trigT:0, fogT:0, hudT:0, selDirty:true, objDirty:true, msgDirty:true,
      swarm:{ cfg:mission.swarm, biomass:mission.swarm.biomass||0, nextWave:mission.swarm.waves?mission.swarm.waves.first*(DIFFICULTY[diffKey]||DIFFICULTY.normal).interval:Infinity, waveN:0, rally:null, burrowAt:-99, teamRally:{}, hatchTeam:null } };
  for(let i=0;i<N;i++) G.block[i]=map.walk[i]?0:1;
  if(mission.pipesMended) mendWholeMap();   /* the station's pipes are whole from the start (03-maps.js) */
  doorsInit();   /* the doors of the buildings (10d-doors.js) */
  volSpawn();   /* fuel drums and gas bottles (10c-volatile.js) */
  initPathBuffers();
  const st=mission.start;
  for(const [type,at] of st.buildings||[]){ const p=pt(at); const s=BUILDINGS[type].size; makeBuilding(type,'corps',p.x-Math.floor(s/2),p.y-Math.floor(s/2),true); }
  /* mine shafts (start.shafts): when no hive is left, waves come up out of these.
     An entry can be {x,y, wall:'n'|'s'|'e'|'w', creep:<tiles>, eggs:<n>}: wall draws it as a Swarm tunnel breaking out of the map wall;
     creep: the size of the patch of creep round it (CREEP.shaft if left out, 0 for none), so bodies are dragged there and a Husk can hatch there (it is a nest, see nests()).
     creepLate:true (Dust Landing): that creep only grows once every hive is gone.
     {at:'b', under:true}: a tunnel under the hive on map point b; it takes over from that hive once it is burnt and only a collapse (g.bury) closes it. */
  for(const at of st.shafts||[]){ const p=pt(at&&at.at!==undefined?at.at:at); if(!p) continue; const s=makeBuilding('shaft','swarm',p.x-1,p.y-1,true); s.invuln=true;
    if(typeof at==='object'){ if(at.wall) s.wall=at.wall; if(at.under) s.under=true; if(at.creepLate) s.creepLate=true; }
    { const c=(at&&at.creep)??CREEP.shaft; if(c>0) s.cfg={ creep:c, eggs:(at&&at.eggs)??1 }; }   /* Dec 2026: every shaft has hypha of its own */
    if(at&&at.exit){ s.exit=true; s.faction='none'; s.cfg=null; s.label=at.label||'Way out'; } }   /* Rogue: the crew's way out (31-rogue.js), the Mycelium does not use it */
  for(const [at,label] of st.uplinks||[]){ const p=pt(at), bc=!!st.beacons, u=makeBuilding(bc?'beacon':'uplink','corps',p.x-1,p.y-1,true); G.stats.built--; if(bc) u.hp=1; else { u.invuln=true; u.r=TILE; }   /* st.beacons: they can be torn down and need an Engineer (10b-beacons.js) */ u.label=label; u.cap=0; u.owned=false; u.point=at; }
  if(mission.landingZone){ const L=mission.landingZone; const lz=makeBuilding('lz','corps',L.tx,L.ty,true); lz.flight=null; lz.invuln=true; lz.r=TILE*1.5; if(L.rally){ lz.rally=ptWorld(L.rally); lz.rallyN=0; } }   /* rally: where landed replacements walk to (the player can still set another) */
  /* hives: a map point ('a'), or { at:'a', hp, guardMax, guardEvery, guards:[types], aggro, aggroBrood, aggroCooldown, brood, rage } to tune one hive */
  for(const entry of st.hives||[]){ const hc=(entry&&typeof entry==='object'&&entry.at!==undefined)?entry:{at:entry}; const p=pt(hc.at); if(!p) continue;
    const h=makeBuilding('hive','swarm',p.x-1,p.y-1,true); h.spawnT=rand(2,6); h.cfg=hc; h.hp=h.maxHp=BUILDINGS.hive.hp*(hc.hp||st.hiveHp||1)*(G.diff.hiveHp||1); }
  G.reserve=[]; G.deployedIds=new Set();
  for(const [type,at,n,opt] of st.units||[]) spawnAt(type,'corps',at,n).forEach(u=>{ u.home={x:u.x,y:u.y}; if(opt&&opt.carry) u.carry={type:opt.carry,hp:toughHp(opt.carry)}; });
  for(const [type,at,n] of st.swarmUnits||[]) spawnAt(type,'swarm',at,n).forEach(u=>{ u.role='guard'; u.guardAt={x:u.x,y:u.y}; u.order={type:'guard',x:u.x,y:u.y,wait:rand(0,4)}; });
  /* st.grazers: how many grazers at each of the map's fauna spots (W) in this mission, 2 if left out */
  for(const w of map.wild) spawnAt('grazer','wild',w,st.grazers||2).forEach((u,i,a)=>{ u.home={x:u.x,y:u.y}; if(i===a.length-1) makeBull(u); });   /* the last one of every herd is its bull (09c-pet-tricks.js) */
  /* st.moveCrates: [{from:{x,y},to:{x,y}}] lays a map crate on another tile in this mission only (Dead Man's Frequency: not under the crew's feet) */
  for(const c0 of map.crates){ const mv=(st.moveCrates||[]).find(m=>m.from.x===c0.x&&m.from.y===c0.y), c=mv?mv.to:c0; G.ents.push({ id:NEXT_ID++, kind:'crate', x:(c.x+.5)*TILE, y:(c.y+.5)*TILE, value:40+Math.floor(Math.random()*3)*10, r:8, faction:'none' }); }
  if(typeof spawnRelics==='function') spawnRelics(mission);
  if(typeof spawnOldEggs==='function') spawnOldEggs(mission);   /* old eggs that wake into a nest (26-brood-command.js) */   /* hidden relics and ancient eggs (29-relics.js) */
  for(const o of mission.objectives) G.objectives.push({ ...o, state:'active' });
  const cp=pt(st.camera||'P'); centerOn((cp.x+.5)*TILE,(cp.y+.5)*TILE);
  deployRoster();
  if(mission.rogue) rogueDeploy();   /* the Osprey crew (31-rogue.js) */
  if(!spawnPepper()) G.pepperDue=1;   /* Pepper comes along once he has been aboard (09d-pepper.js); no soldier yet: a little later */
  G.api=makeApi(); Object.assign(G.api,ospreyApi()); if(mission.rogue) Object.assign(G.api,rogueApi());
  computeFog();
}
function pt(at){ if(!at) return null; if(typeof at==='object') return at; const arr=G.map.points[at]; return arr?arr[0]:null; }
function ptWorld(at){ const p=pt(at); return p?{x:(p.x+.5)*TILE,y:(p.y+.5)*TILE}:null; }
