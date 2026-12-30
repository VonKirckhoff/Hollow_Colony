'use strict';
/* ---------- 2f. movement ---------- */
/* heavy beasts (def.heavyTurn: the Brute) have a real heading u.hd that turns at a limited rate with some inertia:
   they slow down for sharp bends and turn on the spot when the way on lies too far round (the 3D model follows u.hd) */
const BRUTE_WALK = { turnRate:2.4, turnAccel:7, snap:3, inPlace:1.6, minK:0.15 };
function heavyTurn(u,want,dt){ const B=BRUTE_WALK; if(u.hd==null) u.hd=want;
  let err=Math.atan2(Math.sin(want-u.hd),Math.cos(want-u.hd)); const w=Math.max(-B.turnRate,Math.min(B.turnRate,err*B.snap));
  u.hw=(u.hw||0)+Math.max(-B.turnAccel*dt,Math.min(B.turnAccel*dt,w-(u.hw||0))); u.hd=Math.atan2(Math.sin(u.hd+u.hw*dt),Math.cos(u.hd+u.hw*dt));
  err=Math.atan2(Math.sin(want-u.hd),Math.cos(want-u.hd)); if(Math.abs(err)>B.inPlace) return 0;
  const c=Math.max(0,Math.cos(err)); return Math.max(B.minK,c*c); }
/* the Brood keeps a little room between its creatures (Nov 2026): no thirty on one tile, no Brutes hidden in each other.
   gap: px between two creatures' bodies that separate() keeps (only Brood on Brood); arrive: a creature whose last waypoint
   is taken by a friend counts as arrived once within its own radius + arrive px, instead of squeezing on (ghost) onto the same spot;
   spot: px the waiting brood keeps between their places at a gathering point (on top of both radii); wander: tiles a waiting creature
   drifts from its own place */
const BROOD_SPACE = { gap:5, arrive:14, spot:6, wander:0.6 };
function speedOf(u){ return u.def.speed*(u.carry?(u.def.carrySpeed||0.6):1)*(u.haul?SQUAD.body.haulSpeed:1)*(u.speedMul||1)*(u.chargeOn?u.dashMul||1:(u.dashMul||1)*(u.storm||1))*(u.suppressT>0?SQUAD.suppress.slow:1)*(u.blindT>0?SWARM_LIGHT.slow:1)*(u.onG?reliefSpeed(u):1); }   /* storm: the run of an attack (ASSAULT, 12c-brood-assault.js) · blindT: a Swarm creature in the light (Lights Out) */
function setPath(u,x,y){ u.path=pathFor(u,x,y); u.pi=0; u.goal={x,y}; u.repathAt=G.time+1.2; }
function stepMove(u,dt){
  if(u.faction==='swarm'&&doorRam(u,dt)) return false;   /* a Brute at a shut door (10d-doors.js) */
  if(!u.path||u.pi>=u.path.length){ u.ghostT=0; return true; }   /* arrived: no more squeezing through friends (a ghost that stood still kept it and never got pushed apart again) */
  const wp=u.path[u.pi]; const dx=wp.x-u.x, dy=wp.y-u.y, d=Math.hypot(dx,dy);
  const last=u.pi===u.path.length-1;
  if(d<(last?3:8)){ u.pi++; u.stuckN=0; if(u.pi>=u.path.length){ u.ghostT=0; return true; } return false; }
  const tile=tileAt(G.map,Math.floor(u.x/TILE),Math.floor(u.y/TILE));
  const pk=u.pack?packPace(u):0, pace=Math.min((u.order&&u.order.pace)||speedOf(u),pk||Infinity); const turnK=u.def.heavyTurn?heavyTurn(u,Math.atan2(dx,dy),dt):1;
  const sp=Math.min(speedOf(u),pace)*(tile==='~'?0.8:1)*turnK*dt, k=Math.min(1,sp/d);
  if(u.ghostT>0) u.ghostT-=dt;
  moveBy(u,dx*k,dy*k); if(Math.abs(dx)>2) u.face=dx>0?1:-1; u.moving=true;
  // Stuck detection: a walking unit must get closer to its next waypoint. If it has not gained ground for
  // 0.7 s (pressed into a corner, or pushed back by friends), it may squeeze past friends for a moment and
  // re-plans along tile centres; the second time it also steps back to the centre of its tile.
  if(u.wpKey!==u.pi+'/'+u.path.length){ u.wpKey=u.pi+'/'+u.path.length; u.bestD=d; u.stuckT=0; }
  if(d<u.bestD-2||turnK<0.5){ u.bestD=Math.min(u.bestD,d); u.stuckT=0; }   /* turning on the spot is not being stuck */
  else { u.stuckT=(u.stuckT||0)+dt;
    if(last&&u.faction==='swarm'&&u.stuckT>0.35&&d<u.r+BROOD_SPACE.arrive){ u.pi++; u.stuckT=0; u.ghostT=0; return true; }   /* a friend stands on the spot: close enough */
    if(u.stuckT>0.7){ u.stuckT=0; u.stuckN=(u.stuckN||0)+1; u.ghostT=2; const g=u.path[u.path.length-1];
      if(u.stuckN>=2){ const c={x:(Math.floor(u.x/TILE)+.5)*TILE,y:(Math.floor(u.y/TILE)+.5)*TILE};
        if(walkableP(c.x,c.y)){ u.x=c.x; u.y=c.y; } else { const f=nearestWalkable(Math.floor(u.x/TILE),Math.floor(u.y/TILE)); if(f){ u.x=(f.x+.5)*TILE; u.y=(f.y+.5)*TILE; } } }
      u.path=pathFor(u,g.x,g.y,true)||u.path; u.pi=0; u.goal={x:g.x,y:g.y}; u.repathAt=G.time+2; u.wpKey=null; } }
  return false;
}
function moveBy(u,mx,my){ if(!G.doors||u.faction!=='swarm') return moveBy0(u,mx,my); MOVER.u=u; MOVER.path=false; try{ moveBy0(u,mx,my); } finally{ MOVER.u=null; } }
function moveBy0(u,mx,my){
  const nx=u.x+mx, ny=u.y+my;
  if(walkableP(nx,ny)){ u.x=nx; u.y=ny; return; }
  if(walkableP(nx,u.y)){ u.x=nx; return; }
  if(walkableP(u.x,ny)){ u.y=ny; return; }
  for(const s of [0.785,-0.785]){ const c=Math.cos(s), si=Math.sin(s), rx=mx*c-my*si, ry=mx*si+my*c; if(walkableP(u.x+rx,u.y+ry)){ u.x+=rx; u.y+=ry; return; } }
}
function goTo(u,x,y,dt,repath=1.0){
  if(!u.goal || Math.hypot(u.goal.x-x,u.goal.y-y)>20 || G.time>u.repathAt || !u.path){ u.path=pathFor(u,x,y); u.pi=0; u.goal={x,y}; u.repathAt=G.time+repath; }
  return stepMove(u,dt);
}
function separate(){
  const units=G.ents.filter(e=>e.kind==='unit'&&!e.dead), cell=48, grid=new Map();
  for(const u of units){ const k=(u.x/cell|0)+','+(u.y/cell|0); let a=grid.get(k); if(!a) grid.set(k,a=[]); a.push(u); }
  for(const u of units){
    const cx=u.x/cell|0, cy=u.y/cell|0;
    for(let oy=-1;oy<=1;oy++) for(let ox=-1;ox<=1;ox++){
      const a=grid.get((cx+ox)+','+(cy+oy)); if(!a) continue;
      for(const v of a){ if(v.id<=u.id) continue; if(u.ghostT>0||v.ghostT>0) continue; const dx=v.x-u.x, dy=v.y-u.y, d=Math.hypot(dx,dy)||0.01, min=(u.r+v.r)*0.95+(u.faction==='swarm'&&v.faction==='swarm'?BROOD_SPACE.gap:0);
        if(d<min){ let nx=dx/d, ny=dy/d; if(d<1){ const a=((u.id*7919+v.id*104729)%628)/100; nx=Math.cos(a); ny=Math.sin(a); }
          const push=Math.max(1,(min-d)*0.35), px=nx*push, py=ny*push; if(!petSoft(v,u)) moveBy(u,-px,-py); if(!petSoft(u,v)) moveBy(v,px,py); } }
    }
    if(!walkableP(u.x,u.y)){ const t=nearestWalkable(Math.floor(u.x/TILE),Math.floor(u.y/TILE)); if(t){ u.x+=((t.x+.5)*TILE-u.x)*0.3; u.y+=((t.y+.5)*TILE-u.y)*0.3; } }
  }
}
