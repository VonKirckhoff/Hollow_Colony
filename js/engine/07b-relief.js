'use strict';
/* ---------- 2f2. slab rock and shallow pools (Dec 2026) ----------
   The shapes come from js/content/maps/_relief.js (m.relief, made in loadMap); here is what they do in the game and how 2D draws who stands on or in them.
   Slab rock: whoever stands on it sees and shoots a little further (both sides; melee only sees further).
   Mirror pool (water): everyone wades slower; the water puts out fire and rinses off acid; nothing burns on it.
   Sap pool: soldiers and grazers wade slower, the Mycelium's Brood does not and heals in it; nothing burns on it either.
   No building stands on or in them (reliefNoBuild) and the hypha does not grow over them. */
const TERRAIN_FX = {
  rock:{ sight:1.5, range:0.5 },         /* tiles further, standing on slab rock */
  mirror:{ slow:0.75, quench:true },     /* speed in a mirror pool (× normal); it puts out fire and acid */
  sap:{ slow:0.7, brood:1, heal:6 },     /* speed of soldiers and of the Brood in a sap pool; health per second the Brood gets back in it */
  lift2d:0.75, sink2d:0.55,              /* 2D: how far a unit moves up on the rock and down in a pool (× the height) */
  wakeEvery:0.3, wakeLife:1.5            /* rings in the water: seconds between two of a walking unit, and how long one lives */
};
const RELIEF_NAME={ 1:'rock', 2:'mirror', 3:'sap' };
/* the height under your feet (tiles; + on rock, − in a pool), x and y in tiles */
function reliefH(x,y){ const q=G&&reliefSpotAt(G.map.relief,x,y); return q?reliefGrid(q,q.S,x,y):0; }
/* what a point (map pixels) stands on or in: 'rock', 'mirror', 'sap' or null */
function reliefKind(px,py){ const L=G&&G.map.relief; if(!L) return null; const x=px/TILE, y=py/TILE, q=reliefSpotAt(L,x,y); if(!q) return null;
  if(reliefGrid(q,q.K,x,y)>0.5) return 'rock'; return q.liquid&&reliefGrid(q,q.S,x,y)<-RELIEF.level+0.01?q.liquid:null; }
const reliefTile=(tx,ty)=>{ const L=G&&G.map.relief; return L&&tx>=0&&ty>=0&&tx<G.map.w&&ty<G.map.h?RELIEF_NAME[L.tiles[ty*G.map.w+tx]]||null:null; };
function reliefNoBuild(tx,ty,size){ if(!G.map.relief) return null; for(let y=ty;y<ty+size;y++) for(let x=tx;x<tx+size;x++){ const k=reliefTile(x,y); if(k) return k; } return null; }
const broodish=u=>u.faction==='swarm';
/* every tick: who stands where, and what it does to him. u.onG: 'rock' | 'mirror' | 'sap' | null */
let WAKES=[];
const WAKE_SND={ wade:0, hiss:0 };
function reliefTick(dt){ const L=G.map.relief; if(WAKES.length) WAKES=WAKES.filter(w=>w.g===G&&G.time-w.t<TERRAIN_FX.wakeLife&&G.time>=w.t); if(!L) return; const F=TERRAIN_FX;
  for(const u of G.ents){ if(u.dead||u.kind!=='unit') continue; const air=!!u.leap, k=u.hidden||air?null:reliefKind(u.x,u.y);
    if(k!==(u.onG||null)){ const was=u.onG; u.onG=k; const b=k==='rock'&&u.def.range>=2?F.rock.range:0, a=u.rockRange||0; if(a!==b){ u.rangeBonus=(u.rangeBonus||0)+b-a; u.rockRange=b; }
      if((k==='mirror'||k==='sap')&&was!==k){ reliefWake(u,1.4); if(animOnScreen(u.x,u.y)&&isVisible(u)&&Math.abs(G.time-WAKE_SND.wade)>0.25){ WAKE_SND.wade=G.time; SFX.play('wade',u.x,u.y); } } }
    if(k!=='mirror'&&k!=='sap') continue;
    if(F.mirror.quench&&(k==='mirror'?u.burnT>0||u.eatT>0||u.acidT>0:u.burnT>0)){ if(u.burnT>0) reliefSteam(u.x,u.y); u.burnT=0; if(k==='mirror'){ u.eatT=0; u.acidT=0; } }
    if(k==='sap'&&broodish(u)&&!u.def.boss&&u.hp<u.maxHp){ u.hp=Math.min(u.maxHp,u.hp+F.sap.heal*dt); if(Math.random()<dt*2&&isVisible(u)) G.fx.push({k:'text',x:u.x+rand(-6,6),y:u.y-24,t:0.7,max:0.7,txt:'+',col:'#a6ff4a'}); }
    if(u.moving&&G.time>=(u.wakeT||0)){ u.wakeT=G.time+F.wakeEvery*rand(0.85,1.15); reliefWake(u,u.type==='brute'?1.6:1); } } }
function reliefWake(u,k){ if(!animOnScreen(u.x,u.y)) return; WAKES.push({ g:G, x:u.x, y:u.y+2, t:G.time, k }); if(WAKES.length>120) WAKES.splice(0,WAKES.length-120); }
function reliefSteam(x,y){ if(!animOnScreen(x,y)) return; for(let i=0;i<4;i++) G.fx.push({k:'dust',x:x+rand(-5,5),y:y-rand(0,6),vx:rand(-8,8),vy:rand(-26,-12),t:0.9,max:0.9,r0:2,r1:8,col:'#c9d2da',lift:1.2}); if(Math.abs(G.time-WAKE_SND.hiss)>0.5){ WAKE_SND.hiss=G.time; SFX.play('hiss',x,y); } }
function reliefSpeed(u){ const F=TERRAIN_FX; return u.onG==='mirror'?F.mirror.slow:u.onG==='sap'?(broodish(u)?F.sap.brood:F.sap.slow):1; }
const reliefSight=u=>u.onG==='rock'?TERRAIN_FX.rock.sight:0;

/* ---- 2D ---- */
/* how far an entity is drawn lower (+) or higher (−) than its place on the map, in pixels */
function reliefDy(e){ if(!G.map.relief||e.kind==='building') return 0; const h=reliefH(e.x/TILE,e.y/TILE); return h?Math.round(-h*TILE*(h>0?TERRAIN_FX.lift2d:TERRAIN_FX.sink2d)):0; }
const reliefWet=e=>{ const k=reliefKind(e.x,e.y); return k==='mirror'||k==='sap'; };
/* draw an entity where it stands: up on the rock, or down in the pool with its feet under water */
function reliefDraw(e,fn){ const dy=reliefDy(e); if(!dy){ fn(); return; } ctx.save(); if(e.kind==='unit'&&!e.leap&&!e.downed&&reliefWet(e)){ ctx.beginPath(); ctx.rect(e.x-160,e.y-260,320,260+dy); ctx.clip(); } ctx.translate(0,dy); fn(); ctx.restore(); }
/* the water moves: rings round the walkers, stars in the mirror, spots that light up in the sap */
function drawRelief2D(now){ const L=G.map.relief; if(!L) return; const seen=(x,y)=>animOnScreen(x,y)&&animSeen(x,y);
  for(const q of L){ if(!q.liquid||!animOnScreen(q.x*TILE,q.y*TILE,q.half*TILE+60)) continue; const n=Math.round(q.r*q.r*3.2)+3;
    for(let i=0;i<n;i++){ const a=hash2(i,q.seed,71)*Math.PI*2, r=q.r*Math.sqrt(hash2(i,q.seed,72)), x=q.x+Math.cos(a)*r, y=q.y+Math.sin(a)*r; if(reliefGrid(q,q.H,x,y)>-RELIEF.level-0.02||reliefGrid(q,q.K,x,y)>0.05||!animSeen(x*TILE,y*TILE)) continue;
      const w=Math.pow(Math.max(0,Math.sin(now/1000*(0.5+hash2(i,q.seed,73))+i*2.4)),3); if(w<0.05) continue; ctx.globalAlpha=w*(q.liquid==='sap'?0.85:0.7); ctx.fillStyle=q.liquid==='sap'?'#c8ff7a':i%4?'#a9b8dc':'#6fa0ff'; const s=q.liquid==='sap'?2:1; ctx.fillRect(Math.round(x*TILE),Math.round(y*TILE),s+(i%4===0?1:0),s); } }
  for(const w of WAKES){ if(w.g!==G||!seen(w.x,w.y)) continue; const k=(G.time-w.t)/TERRAIN_FX.wakeLife, kind=reliefKind(w.x,w.y); if(k<0||k>1||(kind!=='mirror'&&kind!=='sap')) continue;
    ctx.globalAlpha=(1-k)*0.6; ctx.strokeStyle=kind==='sap'?'#c8f080':'#8f9cc2'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.ellipse(w.x,w.y+3,(4+k*17)*w.k,(2+k*8.5)*w.k,0,0,Math.PI*2); ctx.stroke(); }
  ctx.globalAlpha=1; }
