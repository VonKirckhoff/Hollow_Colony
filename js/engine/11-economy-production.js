'use strict';
/* ---------- 2j. economy & production ---------- */
/* Optional per-mission troop cap (landingZone.max): units on the field + everything ordered or in training. */
function troopCount(){ let n=0; for(const e of G.ents){ if(e.dead||e.faction!=='corps') continue;
    if(e.kind==='unit'&&!e.def.escort) n++; if(e.kind==='building'){ n+=e.queue.length; if(e.flight) n+=e.flight.cargo.length; } } return n; }
function troopCap(){ const lz=G.mission.landingZone; return lz&&lz.max?lz.max:Infinity; }
function supply(){ let used=0, cap=0;
  for(const e of G.ents){ if(e.dead||e.faction!=='corps') continue;
    if(e.kind==='unit') used+=e.def.supply||0;
    if(e.kind==='building'){ if(e.built) cap+=e.def.supply||0; for(const q of e.queue) used+=UNITS[q].supply||0; } }
  return {used,cap:Math.min(cap,MAX_SUPPLY)}; }
function train(b,type){
  const d=UNITS[type], s=supply();
  if(!b.built) return;
  if(b.queue.length>=5){ toast('Queue is full.'); return; }
  if(G.salvage<d.cost){ toast('Not enough salvage.'); return; }
  if(troopCount()>=troopCap()){ toast(`Troop limit reached (${troopCap()}).`); return; }
  if(!G.mission.landingZone && s.used+d.supply>s.cap){ toast(s.cap>=MAX_SUPPLY?'Supply maximum reached.':'Supply limit reached. Build Relay Towers.'); return; }
  G.salvage-=d.cost; b.queue.push(type); G.selDirty=true;
}
/* mission.landingZone.relay:[{x,y}…] (High Ground, Dec 2026): a drop can only be ordered while a finished Relay Tower stands on one of these relay pads.
   Anyone can order it, no Engineer needed for that; a ship already on its way still lands when the tower falls. */
function dropSignal(b){ const R=(G.mission.landingZone||{}).relay; return !R||!!(b&&b.noOrders)||G.ents.some(e=>!e.dead&&e.type==='relay'&&e.faction==='corps'&&e.built&&R.some(p=>p.x===e.tx&&p.y===e.ty)); }
/* landingZone.mended:'<tag>' (High Ground's gas tanks, Dec 2026): nor before an Engineer has mended that site (g.mendSite). A map without it asks nothing. */
function dropGas(b){ const t=(G.mission.landingZone||{}).mended; return !t||!!(b&&b.noOrders)||!(G.mends&&G.mends[t])||G.mends[t]==='done'; }
/* why no drop can be ordered now, or null */
function dropWhy(b){ return !dropSignal(b)?'No signal. Build a Relay Tower on a pad next to the Command Post first.':!dropGas(b)?'No gas to fly home on. An Engineer must repair the torn gas tanks first.':null; }
function orderDrop(b,type){
  const d=UNITS[type], L=G.mission.landingZone||{}, cap=b.def.cargo||6;
  if(!b.built) return;
  if(dropWhy(b)){ toast(dropWhy(b)); return; }
  if(troopCount()>=troopCap()){ toast(`Troop limit reached (${troopCap()}). Reinforcements replace losses only.`); return; }
  if(G.salvage<d.cost){ toast('Not enough salvage.'); return; }
  if(b.flight && b.flight.cargo.length>=cap){ toast('This dropship is full. Wait for the next one.'); return; }
  G.salvage-=d.cost;
  if(!b.flight){ b.flight={ t:L.delay||25, total:L.delay||25, cargo:[] }; say('Dropship Icarus',`Wheels down in ${Math.round(b.flight.t)} seconds.`); }
  b.flight.cargo.push(type); SFX.play('ack'); G.selDirty=true;
}
function cancelTrain(b,i){ const type=b.queue[i]; if(!type) return; G.salvage+=UNITS[type].cost; b.queue.splice(i,1); if(i===0) b.prodT=0; G.selDirty=true; }
/* Per-mission limits, e.g. limits:{ sentry:3 }. Built, under construction and on-the-way all count;
   a sentry folded up on an Engineer's back does not, so you leapfrog by packing one up first. */
function fielded(type){ let n=0; for(const e of G.ents){ if(e.dead||e.faction!=='corps') continue;
    if(e.kind==='building'&&e.type===type) n++; else if(e.kind==='unit'&&e.order&&e.order.type==='build'&&!e.order.site&&e.order.btype===type) n++; } return n; }
/* mission.noBuild:['sentry'] = Engineers cannot build that type here; it only comes folded up (start carry or a supply drop) */
function noBuild(type){ return (G.mission.noBuild||[]).includes(type); }
/* mission.buildMax:{ sentry:2 } = how many of that type the Engineers may build in all this mission (Nov 2026, Dust Landing).
   A destroyed one does not free a place; packing one up and setting it down again does not count (that is no new build).
   G.builtNew[type]: sites started so far; a build order on its way counts too. */
function buildMaxOf(type){ const l=(G.mission.buildMax||{})[type]; return l===undefined?Infinity:l; }
function buildsSpent(type){ let n=(G.builtNew&&G.builtNew[type])||0; for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.order&&e.order.type==='build'&&!e.order.site&&!e.order.deploy&&e.order.btype===type) n++; return n; }
function atBuildMax(type){ return buildsSpent(type)>=buildMaxOf(type); }
function buildMaxMsg(type){ return `No more ${BUILDINGS[type].name}s: ${buildMaxOf(type)} is all this mission allows, and a lost one is not replaced.`; }
/* mission.buildFirst:'relay' = the Engineers build nothing else until one of these has stood (Dec 2026, Dust Landing: the salvage must go to the Relay Tower,
   not to a Sentry Gun first). G.builtDone[type] is set when a new one of ours is finished; once it stood, the rest is free, also after it falls. */
function waitsFirst(type){ const f=G.mission.buildFirst; return !!f && type!==f && !(G.builtDone&&G.builtDone[f]); }
function waitsFirstMsg(type){ return `The ${BUILDINGS[G.mission.buildFirst].name} comes first: no ${BUILDINGS[type].name} until it stands.`; }
/* mission.placeRule(type,tx,ty) = a message when this spot is not allowed for that type right now, else null (Dec 2026, Dust Landing: the tower's Sentry Gun);
   mission.placeZone(type) = {x,y,r} in world units, drawn as a green ring while placing. Both build and deploy obey it. */
function placeRuleMsg(type,tx,ty){ const rk=reliefNoBuild(tx,ty,BUILDINGS[type].size); if(rk) return rk==='rock'?'The slab rock is too uneven to build on.':'Nothing stands firm in a pool.'; return (G.mission.placeRule&&G.mission.placeRule(type,tx,ty))||null; }
function limitOf(type){ const l=(G.mission.limits||{})[type]; return l===undefined?Infinity:l; }
function atLimit(type){ return fielded(type)>=limitOf(type); }
function limitMsg(type){ return `Limit reached: ${limitOf(type)} ${BUILDINGS[type].name}s in this mission. Pack one up first.`; }
/* mission.relayPads:[{x,y}] = only these relay pads take a Relay Tower in this mission (Dust Landing: the station's pad, Nov 2026); the others stay painted on the ground but do not count */
function relaySites(){ const only=G.mission.relayPads; return only?G.map.sites.filter(s=>only.some(o=>o.x===s.x&&o.y===s.y)):G.map.sites; }
function siteAt(tx,ty){ return relaySites().find(s=>s.x===tx&&s.y===ty); }
function canPlace(type,tx,ty,ignoreFog){
  const d=BUILDINGS[type];
  if(d.needsSite && !siteAt(tx,ty)) return false;
  if(G.ents.some(e=>!e.dead&&e.def&&e.def.ground&&tx<e.tx+e.size&&tx+d.size>e.tx&&ty<e.ty+e.size&&ty+d.size>e.ty)) return false;
  for(let y=ty;y<ty+d.size;y++) for(let x=tx;x<tx+d.size;x++){
    if(!walkableT(x,y)||reliefTile(x,y)||STRUCT_FALLEN[tileAt(G.map,x,y)]||tileAt(G.map,x,y)==='D') return false;   /* nor on a fallen wall or in a doorway */
    if(!ignoreFog && !G.seen[y*G.map.w+x]) return false;
  }
  return keepsConnected(tx,ty,d.size);
}
/* A structure may never cut the map in two: every free tile around its footprint must still be able to
   reach every other one once the footprint is blocked. This is what stops units getting walled in. */
let CC=null;
function keepsConnected(tx,ty,size){
  const W=G.map.w, H=G.map.h, ring=[], inFoot=(x,y)=>x>=tx&&x<tx+size&&y>=ty&&y<ty+size;
  for(let y=ty-1;y<=ty+size;y++) for(let x=tx-1;x<=tx+size;x++){ if(!inFoot(x,y) && walkableT(x,y)) ring.push(y*W+x); }
  if(!ring.length) return false;
  if(!CC||CC.seen.length!==W*H) CC={ seen:new Uint32Array(W*H), gen:0, q:new Int32Array(W*H) };
  const gen=++CC.gen, seen=CC.seen, q=CC.q; let h=0, tl=0; q[tl++]=ring[0]; seen[ring[0]]=gen;
  let need=new Set(ring); need.delete(ring[0]);
  while(h<tl && need.size){ const i=q[h++], x=i%W, y=i/W|0;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(!walkableT(nx,ny)||inFoot(nx,ny)) continue; const ni=ny*W+nx; if(seen[ni]===gen) continue; seen[ni]=gen; need.delete(ni); q[tl++]=ni; } }
  return need.size===0;
}
/* Safety net: any unit that still ends up in a tiny enclosed pocket is moved to open ground. */
function rescueTrapped(){
  const W=G.map.w, H=G.map.h, N=W*H, comp=new Int32Array(N).fill(-1), sizes=[], q=new Int32Array(N);
  for(let s=0;s<N;s++){ if(comp[s]>=0||G.block[s]) continue; const id=sizes.length; let h=0,tl=0; q[tl++]=s; comp[s]=id;
    while(h<tl){ const i=q[h++], x=i%W, y=i/W|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(nx<0||ny<0||nx>=W||ny>=H) continue; const ni=ny*W+nx; if(comp[ni]>=0||G.block[ni]) continue; comp[ni]=id; q[tl++]=ni; } }
    sizes.push(tl); }
  for(const u of G.ents){ if(u.dead||u.kind!=='unit') continue; const tx=Math.floor(u.x/TILE), ty=Math.floor(u.y/TILE), c=comp[ty*W+tx];
    if(c<0||sizes[c]>=30) continue;
    let best=null, bd=Infinity; for(let r=1;r<20&&!best;r++) for(let y=ty-r;y<=ty+r;y++) for(let x=tx-r;x<=tx+r;x++){ if(x<0||y<0||x>=W||y>=H) continue; const k=comp[y*W+x]; if(k<0||sizes[k]<30) continue; const d=(x-tx)**2+(y-ty)**2; if(d<bd){ bd=d; best={x,y}; } }
    if(best){ u.x=(best.x+.5)*TILE; u.y=(best.y+.5)*TILE; u.path=null; u.goal=null; G.fx.push({k:'boom',x:u.x,y:u.y,t:0.3,max:0.3,r:14,col:'#5fe3b0'}); } }
}

/* After a collapse: every Corps unit that can no longer reach the anchor tile is moved to the nearest tile that can. */
function digOut(anchor){
  if(!anchor) return; const W=G.map.w, H=G.map.h, N=W*H, ok=new Uint8Array(N), q=new Int32Array(N); let h=0,t=0;
  let a=anchor; if(!walkableT(a.x,a.y)) a=nearestWalkable(a.x,a.y); if(!a) return;
  q[t++]=a.y*W+a.x; ok[q[0]]=1;
  while(h<t){ const i=q[h++], x=i%W, y=i/W|0; for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const nx=x+dx, ny=y+dy; if(!walkableT(nx,ny)) continue; const ni=ny*W+nx; if(ok[ni]) continue; ok[ni]=1; q[t++]=ni; } }
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='corps') continue; const tx=Math.floor(u.x/TILE), ty=Math.floor(u.y/TILE); if(ok[ty*W+tx]) continue;
    let best=null; for(let r=1;r<40&&!best;r++) for(let y=ty-r;y<=ty+r&&!best;y++) for(let x=tx-r;x<=tx+r;x++){ if(x<0||y<0||x>=W||y>=H) continue; if(Math.max(Math.abs(x-tx),Math.abs(y-ty))!==r) continue; if(ok[y*W+x]){ best={x,y}; break; } }
    if(best){ u.x=(best.x+.5)*TILE; u.y=(best.y+.5)*TILE; u.path=null; u.goal=null; u.order=null; G.fx.push({k:'boom',x:u.x,y:u.y,t:0.3,max:0.3,r:14,col:'#5fe3b0'}); } }
}
