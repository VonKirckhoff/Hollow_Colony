'use strict';
/* ---------- 2v. squad life: motion tracker, acid blood, voices, cover, suppression, flares, obituaries ---------- */
const SQUAD = {
  downed:{ time:15, hp:0.35, patch:4, reviveHp:0.3, hitTime:10, minLeft:6 },   // seconds to bleed out / health while down (× max, only the Matron can still finish him) / seconds of Medic work / health after revive (× max)
                                                                     // hitTime: seconds of bleeding a hit of his full max health costs him · minLeft: hits never bring his clock below this (only bleeding does)
  body:{ time:35, fetch:8, infect:3.5, seek:8, guard:1.6, burn:1.2, escorts:2, haulSpeed:0.7, biomass:20, heal:0.1, huskHatch:1.6 },   // seconds a body lies / seconds a Grafter needs to infect it / tiles a Swarm unit comes from (×1.8 when you play the Mycelium) / tiles a soldier guards it / seconds a Pyro needs to burn it / Swarm guards per body / carrier speed / biomass and share of hive health when a body is brought home / Husk cocoon takes this × longer   // a body never rots away: time only fades it in; fetch = seconds a body lies unclaimed before the nearest nest sends a Crawler for it, wherever it lies
  medic:{ leash:4, downedLeash:8 },                                  // tiles a Medic without orders goes from his place (in the formation, or where you left him) to heal someone; further for a downed soldier
  tracker:{ range:20, size:80 },                                     // range in tiles, radius on screen in px
  acid:{ splash:1.2, splashDmg:6, pool:3, poolDps:5, poolR:14 },     // tiles / hp / seconds / hp per second / px
  cover:{ factor:0.6 },                                              // ranged damage taken in cover (×)
  suppress:{ time:1.4, slow:0.55 },                                  // seconds, speed factor
  flare:{ light:6, time:45, range:9, perMission:3, perDarkMission:6, strike:0.4, flyBase:0.5, flyPerTile:0.085, apexBase:1.0, apexPerTile:0.14, hand:0.6, lift2d:0.75, spin:11, trail:0.4, airLight:0.5, handLight:0.2 },
  voice:{ gap:1.6 },                                                 // seconds between two voice lines
  moveFire:{ rate:1.35 }                                             // firing on the move: time between shots ×
};

/* ---- motion tracker: blips for everything that moves within range of your squad, faster beeps when closer ---- */
function trackerRef(){
  const us=G.sel.filter(e=>e.kind==='unit'&&e.faction===G.side&&!e.dead);
  if(us.length) return { x:us.reduce((s,u)=>s+u.x,0)/us.length, y:us.reduce((s,u)=>s+u.y,0)/us.length };
  return viewCenter();
}
function trackerContacts(ref){
  const R=SQUAD.tracker.range*TILE, out=[];
  for(const e of G.ents){ if(e.dead||e.kind!=='unit'||e.faction===G.side||e.faction==='wild'||e.faction==='none') continue;   /* playing the Mycelium, it senses the warm bodies of the Lunar Corps */
    if(e.def.cloak&&!(e.revealT>0)) continue;                     // a cloaked unit does not show
    const d=Math.hypot(e.x-ref.x,e.y-ref.y); if(d<R) out.push({e,d,a:Math.atan2(e.y-ref.y,e.x-ref.x)}); }
  return out;
}
/* lunar fauna on the tracker (Dec 2026): amber blips, a small one for a calf; they never count as a contact (no beep, no distance).
   A calf only shows once you have seen it: no peeking into the dark (09c-pet-tricks.js) */
function trackerFauna(ref){ const R=SQUAD.tracker.range*TILE, out=[];
  for(const e of G.ents){ if(!isGrazer(e)) continue; if(e.calf&&!e.seenOnce){ if(!isVisible(e)) continue; e.seenOnce=true; }
    const d=Math.hypot(e.x-ref.x,e.y-ref.y); if(d<R) out.push({e,d,a:Math.atan2(e.y-ref.y,e.x-ref.x)}); }
  return out; }
function drawTracker(now){
  if(!ui.tracker||!G||G.over) return;
  if(G.side==='swarm') return drawHiveSense(now);   /* playing the Mycelium: Hive Sense instead (26-brood-command.js) */
  const S=SQUAD.tracker.size, cx=ui.vw-S-22, cy=ui.vh-ui.hudH-S-22, ref=trackerRef(), cs=trackerContacts(ref), sweep=(now/1000*2.2)%(Math.PI*2);
  const turn=viewTurn(); for(const c of cs) c.a+=turn;   /* up on the tracker = up on the screen, also with the 3D camera turned */
  ctx.save();
  ctx.fillStyle='rgba(6,14,10,.82)'; ctx.beginPath(); ctx.arc(cx,cy,S,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='rgba(95,227,176,.35)'; ctx.lineWidth=1; for(const r of [S/3,S*2/3,S]){ ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx-S,cy); ctx.lineTo(cx+S,cy); ctx.moveTo(cx,cy-S); ctx.lineTo(cx,cy+S); ctx.stroke();
  const g=ctx.createConicGradient?ctx.createConicGradient(sweep-0.9,cx,cy):null;
  if(g){ g.addColorStop(0,'rgba(95,227,176,0)'); g.addColorStop(0.14,'rgba(95,227,176,.28)'); g.addColorStop(0.145,'rgba(95,227,176,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,S,0,Math.PI*2); ctx.fill(); }
  const R=SQUAD.tracker.range*TILE, fauna=trackerFauna(ref); for(const c of fauna) c.a+=turn;
  for(const c of fauna){ let da=(sweep-c.a)%(Math.PI*2); if(da<0) da+=Math.PI*2; const glow=Math.max(0.35,1-da/(Math.PI*1.6)), z=c.e.calf?2:4, px=Math.round(cx+Math.cos(c.a)*c.d/R*S), py=Math.round(cy+Math.sin(c.a)*c.d/R*S);
    ctx.fillStyle=`rgba(232,163,61,${glow*0.35})`; ctx.fillRect(px-z,py-z,z*2,z*2); ctx.fillStyle=`rgba(255,200,110,${glow})`; ctx.fillRect(px-z/2,py-z/2,z,z); }
  for(const c of cs){ let da=(sweep-c.a)%(Math.PI*2); if(da<0) da+=Math.PI*2; const glow=Math.max(0.25,1-da/(Math.PI*1.6));
    const px=cx+Math.cos(c.a)*c.d/R*S, py=cy+Math.sin(c.a)*c.d/R*S;
    ctx.fillStyle=`rgba(190,255,215,${glow})`; ctx.fillRect(Math.round(px)-2,Math.round(py)-2,4,4);
    ctx.fillStyle=`rgba(95,227,176,${glow*0.35})`; ctx.fillRect(Math.round(px)-4,Math.round(py)-4,8,8); }
  ctx.fillStyle='#5fe3b0'; ctx.fillRect(cx-1,cy-1,3,3);
  drawNorth(ctx,cx,cy,S-9,'#5fe3b0');
  ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center';
  const near=cs.length?Math.min(...cs.map(c=>c.d)):null;
  ctx.fillStyle='#000'; ctx.fillText(near==null?'NO MOTION':`${Math.round(near/TILE*2)} M`,cx+1,cy+S+15); ctx.fillStyle=near==null?'rgba(95,227,176,.6)':near<6*TILE?'#ff5a4f':'#5fe3b0'; ctx.fillText(near==null?'NO MOTION':`${Math.round(near/TILE*2)} M`,cx,cy+S+14);
  ctx.restore();
  // the beep: faster and higher the closer the nearest contact is
  if(near!=null && !G.paused){ const k=near/R, gap=0.22+1.3*k; if(now/1000>(G.trkBeep||0)){ G.trkBeep=now/1000+gap; SFX.play(k<0.3?'trk3':k<0.6?'trk2':'trk1'); } }
}
/* ---- dark pings (Nov 2026): an enemy in the dark but close to what you see gives a tracker ping on the map ----
   Not on his exact spot: the ping lands up to jitter tiles off. One that moves pings every `moving` s, one that stands still every `still` s.
   Playing the Mycelium the ping is Hive Sense's: a purple ring round a red heart. Drawn over the fog in 2D (17-rendering.js) and 3D (33-view3d.js).
   PROX_PING: edge = tiles beyond your sight it reaches · moving/still = seconds between pings · moved = px per second that counts as moving
   jitter = tiles off his real spot · life = seconds a ping lasts · grow = px its ring grows. Not saved: the pings start over after a load. */
const PROX_PING = { on:true, edge:4, moving:1.1, still:3.5, moved:6, jitter:0.7, life:1.4, grow:30 };
let proxPings=[], proxOf=new WeakMap(), proxG=null;
function nearSight(tx,ty){ const W=G.map.w, H=G.map.h, R=Math.ceil(PROX_PING.edge), r2=PROX_PING.edge*PROX_PING.edge+0.5;
  for(let j=-R;j<=R;j++) for(let i=-R;i<=R;i++){ if(i*i+j*j>r2) continue; const X=tx+i, Y=ty+j; if(X<0||Y<0||X>=W||Y>=H) continue; if(G.vis[Y*W+X]) return true; }
  return false; }
/* ticks on game time (nothing new while paused) and gives the pings to draw */
function proxPingList(){
  if(!G||G.over||!PROX_PING.on||afterDefeat()||G.devReveal){ proxPings=[]; return proxPings; }
  if(proxG!==G){ proxG=G; proxPings=[]; proxOf=new WeakMap(); }
  const P=PROX_PING, now=G.time, W=G.map.w;
  proxPings=proxPings.filter(p=>now-p.t<P.life&&now>=p.t);
  for(const e of G.ents){ if(e.dead||e.kind!=='unit'||e.hidden||e.ospTunnel||e.under||e.aboard||e.downed||!hostile(G.side,e.faction)) continue;
    if(e.def.cloak&&!(e.revealT>0)) continue;
    let s=proxOf.get(e); if(!s){ s={lx:e.x,ly:e.y,lt:now,v:0,next:now+Math.random()*P.moving}; proxOf.set(e,s); }
    if(now-s.lt>=0.25){ s.v=Math.hypot(e.x-s.lx,e.y-s.ly)/(now-s.lt); s.lx=e.x; s.ly=e.y; s.lt=now; }
    const tx=Math.floor(e.x/TILE), ty=Math.floor(e.y/TILE); if(tx<0||ty<0||tx>=W||ty>=G.map.h) continue;
    if(G.vis[ty*W+tx]||!nearSight(tx,ty)) continue;
    if(now<s.next) continue; const moving=s.v>P.moved; s.next=now+(moving?P.moving:P.still)*(0.85+Math.random()*0.3);
    const a=Math.random()*Math.PI*2, d=Math.random()*P.jitter*TILE;
    proxPings.push({x:e.x+Math.cos(a)*d,y:e.y+Math.sin(a)*d,t:now,moving}); }
  return proxPings; }
/* 2D, in map space, right after the fog */
function drawProxPings(){ const L=proxPingList(); if(!L.length) return; const P=PROX_PING, sw=G.side==='swarm', ring=sw?'195,139,255':'95,227,176', core=sw?'255,90,79':'190,255,215';
  ctx.save();
  for(const p of L){ const k=(G.time-p.t)/P.life, r=4+k*P.grow;
    ctx.strokeStyle=`rgba(${ring},${0.9*(1-k)})`; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.stroke();
    if(k<0.5){ ctx.strokeStyle=`rgba(${ring},${0.5*(1-k*2)})`; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(p.x,p.y,r*0.55,0,Math.PI*2); ctx.stroke(); }
    ctx.fillStyle=`rgba(${core},${1-k})`; ctx.beginPath(); ctx.arc(p.x,p.y,sw?3:2.5,0,Math.PI*2); ctx.fill(); }
  ctx.restore(); }


/* ---- acid blood: a Swarm creature that dies spatters acid on soldiers next to it and leaves a burning pool ---- */
function splashAcid(e){
  const A=SQUAD.acid, big=e.def.boss?3:e.type==='brute'?1.6:1;
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='corps') continue; if(Math.hypot(u.x-e.x,u.y-e.y)<A.splash*TILE*big){ damage(u,A.splashDmg*big,{faction:'swarm',dead:true,acid:true}); u.acidT=ANIM.acid; G.fx.push({k:'text',x:u.x,y:u.y-30,t:0.7,max:0.7,txt:'ACID',col:'#a6ff4a'}); } }
  G.pools.push({x:e.x,y:e.y+3,r:A.poolR*big,t:A.pool*big,max:A.pool*big,seed:Math.random()*10});
  if(G.pools.length>40) G.pools.shift();
}
/* a Bloater bursts when it dies: acid over everything around it (both sides take it) and a big pool */
function bloaterBurst(e){ const B=e.def.burst; for(const u of G.ents){ if(u.dead||u===e||(u.kind!=='unit'&&u.kind!=='building')||u.def.ground) continue;
    if(Math.hypot(u.x-e.x,u.y-e.y)<B.radius*TILE) damage(u,B.damage,{faction:'swarm',dead:true,acid:true}); }
  G.pools.push({x:e.x,y:e.y+3,r:SQUAD.acid.poolR*2,t:SQUAD.acid.pool*1.5,max:SQUAD.acid.pool*1.5,seed:Math.random()*10});
  G.fx.push({k:'boom',x:e.x,y:e.y,t:0.5,max:0.5,r:B.radius*TILE,col:'#a6ff4a'}); for(let i=0;i<16;i++) G.fx.push({k:'spark',x:e.x,y:e.y-6,vx:rand(-120,120),vy:rand(-140,10),t:0.6,max:0.6,col:'#a6ff4a'});
  sporeCloud(e.x,e.y,B.radius*TILE);   /* its spores hang as a slow cloud with glowing motes (SPORE_CLOUD, only to look at) */
  if(isVisible(e)) SFX.play('splat',e.x,e.y); }
function updatePools(dt){
  const A=SQUAD.acid;
  for(const p of G.pools){ p.t-=dt;
    for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='corps'||u.def.convoy) continue; if(Math.hypot(u.x-p.x,(u.y-p.y)*1.6)<p.r) damage(u,A.poolDps*dt,{faction:'swarm',dead:true,acid:true}); } }
  G.pools=G.pools.filter(p=>p.t>0);
}
function drawPools(now){
  for(const p of G.pools){ const a=Math.min(1,p.t/1.2)*0.75;
    ctx.fillStyle=`rgba(120,220,40,${a*0.45})`; ctx.beginPath(); ctx.ellipse(p.x,p.y,p.r,p.r*0.55,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle=`rgba(200,255,120,${a})`; for(let i=0;i<3;i++){ const b=(now/400+p.seed+i*1.7)%1; ctx.fillRect(Math.round(p.x+Math.cos(p.seed+i*2.1)*p.r*0.5)-1,Math.round(p.y+Math.sin(p.seed+i*2.1)*p.r*0.25-b*4),2,2); } }
}

/* ---- cover and suppression ---- */
/* A soldier with rock or a building right between him and a ranged attacker takes less damage. */
function inCover(t,src){
  if(!src||src.dead===true&&!src.x) return false; const a=Math.atan2(src.y-t.y,src.x-t.x), tx=Math.floor(t.x/TILE), ty=Math.floor(t.y/TILE);
  for(const da of [0,0.6,-0.6]){ const x=Math.floor((t.x+Math.cos(a+da)*TILE)/TILE), y=Math.floor((t.y+Math.sin(a+da)*TILE)/TILE); if((x!==tx||y!==ty)&&!walkableT(x,y)) return true; }
  return false;
}
function coverDamage(t,amt,src){
  if(t.kind!=='unit'||(t.faction!=='corps'&&!(t.faction==='loyal'&&G.mission.loyalCover))||!src||!src.def||src.def.attack==='melee'||!(src.def.range>=2)) return amt;
  if(!inCover(t,src)) return amt;
  if(Math.random()<0.15) G.fx.push({k:'text',x:t.x,y:t.y-30,t:0.6,max:0.6,txt:'COVER',col:'#9fd3ff'});
  return amt*SQUAD.cover.factor;
}
function suppress(t){ if(t.kind!=='unit'||t.faction==='corps'||t.def.boss) return; t.suppressT=SQUAD.suppress.time; }

/* ---- flares: a soldier strikes one and throws it, burning, in a lunar arc; it lights the ground around it (Dec 2026, proposal B + D) ----
   f: start (sx,sy), landing spot (x,y), f.strike s lit in the hand, then f.dur s in the air on a parabola (flareAir), then f.t s on the ground.
   While aiming (L) the arc and the landing circle are shown (flareAim); a click past the range is red and lands on the edge. */
function flareThrowers(){ return myUnits().filter(u=>!u.def.builder&&!u.def.heal&&!u.def.escort&&!u.carry); }
function startFlare(){ if(ui.flare){ clearModes(); return; } clearModes(); if(!G.flares){ toast('No flares left.'); return; } if(!flareThrowers().length){ toast('Select a soldier to throw a flare.'); return; }
  ui.flare=true; ui.amove=false; ui.placing=null; cv.classList.add('amove'); G.selDirty=true; }
/* who throws at (wx,wy) and where it really lands: on the range's edge when clicked too far, on the nearest open tile when clicked on rock */
function flarePlan(wx,wy){
  const ts=flareThrowers(); if(!ts.length) return null;
  const u=ts.reduce((a,b)=>Math.hypot(a.x-wx,a.y-wy)<=Math.hypot(b.x-wx,b.y-wy)?a:b);
  let d=Math.hypot(wx-u.x,wy-u.y); const max=SQUAD.flare.range*TILE, out=d>max;
  if(out){ wx=u.x+(wx-u.x)/d*max; wy=u.y+(wy-u.y)/d*max; d=max; }
  if(!walkableP(wx,wy)){ const f=nearestWalkable(Math.floor(wx/TILE),Math.floor(wy/TILE)); if(f){ wx=(f.x+.5)*TILE; wy=(f.y+.5)*TILE; d=Math.hypot(wx-u.x,wy-u.y); } }
  const F=SQUAD.flare, tiles=d/TILE;
  return { u, x:wx, y:wy, out, dur:F.flyBase+tiles*F.flyPerTile, apex:F.apexBase+tiles*F.apexPerTile };
}
function throwFlare(wx,wy){
  ui.flare=false; cv.classList.remove('amove'); G.selDirty=true;
  if(!G.flares) return; const P=flarePlan(wx,wy); if(!P) return; const u=P.u;
  G.flares--; u.face=P.x>u.x?1:-1; SFX.play('flare',u.x,u.y); bark(u,'flare');
  G.flareList.push({x:P.x,y:P.y,sx:u.x,sy:u.y,u:u.id,fly:-SQUAD.flare.strike,dur:P.dur,apex:P.apex,t:SQUAD.flare.time});
  petFetch(u,G.flareList[G.flareList.length-1]);   /* his pet grazer fetches it (09b-pets.js) */
}
/* where a flare is at flight time q (seconds): ground spot x,y and height h in tiles; q<0 = still in the hand */
function flareAir(f,q){ const F=SQUAD.flare;
  if(q<0){ const u=G.ents.find(e=>e.id===f.u&&!e.dead); const x=u?u.x:f.sx, y=u?u.y:f.sy; if(u){ f.sx=x; f.sy=y; } return { x:x+(u?u.face:1)*5, y, h:F.hand+0.15 }; }
  const k=Math.min(1,q/f.dur); return { x:f.sx+(f.x-f.sx)*k, y:f.sy+(f.y-f.sy)*k, h:F.hand*(1-k)+(f.apex??2)*4*k*(1-k), k }; }
function flareFlying(f){ return f.fly<f.dur; }
function updateFlares(dt){
  for(const f of G.flareList){
    if(f.fly<f.dur){ f.fly+=dt; const p=flareAir(f,Math.min(f.fly,f.dur));   /* burning in the hand and in the air: sparks fall off it */
      if(Math.random()<dt*(f.fly<0?30:40)) G.fx.push({k:'spark',x:p.x+rand(-2,2),y:p.y,air:p.h,vx:rand(-20,20),vy:rand(-15,15),t:0.5,max:0.5,col:pick(['#ff5a4f','#ffb347','#fff2c0'])});   /* f.air: tiles above the ground, falling as it dies */
      if(f.fly>=f.dur) for(let i=0;i<6;i++) G.fx.push({k:'spark',x:f.x+rand(-3,3),y:f.y-2,vx:rand(-60,60),vy:rand(-90,-30),t:0.6,max:0.6,col:pick(['#ff5a4f','#ffb347','#fff2c0'])});   /* the landing */
      continue; }
    f.t-=dt; if(Math.random()<dt*14) G.fx.push({k:'spark',x:f.x+rand(-3,3),y:f.y-4,vx:rand(-30,30),vy:rand(-70,-20),t:0.5,max:0.5,col:pick(['#ff5a4f','#ffb347','#fff2c0'])}); }
  G.flareList=G.flareList.filter(f=>f.t>0);
}
function flareLit(f){ return f.fly>=f.dur && f.t>0; }
/* how much light a flare gives now (0..1) and where on the ground: lit in the hand a little, in the air more, on the ground all */
function flareGlow(f){ if(flareLit(f)) return { x:f.x, y:f.y, k:1 }; const p=flareAir(f,Math.min(f.fly,f.dur)); return { x:p.x, y:p.y, k:f.fly<0?SQUAD.flare.handLight:SQUAD.flare.airLight }; }
function drawFlares(now){
  for(const f of G.flareList){
    const fade=flareLit(f)?Math.min(1,f.t/4):1, fl=0.85+0.15*Math.sin(now/45+f.x), L=flareGlow(f), R=SQUAD.flare.light*TILE*L.k;
    ctx.globalCompositeOperation='lighter';
    const g=ctx.createRadialGradient(L.x,L.y,4,L.x,L.y,R); g.addColorStop(0,`rgba(255,90,70,${0.32*fade*fl})`); g.addColorStop(0.45,`rgba(255,80,60,${0.10*fade*fl})`); g.addColorStop(1,'rgba(255,60,40,0)');
    ctx.fillStyle=g; ctx.fillRect(L.x-R,L.y-R,R*2,R*2); ctx.globalCompositeOperation='source-over';
    if(!flareLit(f)||flareHolder(f)) continue;   /* (in a grazer's mouth: drawPetFlare) in the hand and in the air it is drawn over the fog (drawFlaresAir) */
    ctx.fillStyle='#3a1512'; ctx.fillRect(Math.round(f.x)-3,Math.round(f.y)-1,6,3); ctx.fillStyle=`rgba(255,${200+Math.floor(Math.random()*55)},180,${fade})`; ctx.fillRect(Math.round(f.x)-1,Math.round(f.y)-3,3,3);
  }
}
/* a flare in the hand or in the air, over the fog: its shadow on the ground, a glowing streak behind it, the spinning stick with its burning tip */
function drawFlaresAir(now){
  const lift=TILE*SQUAD.flare.lift2d;
  for(const f of G.flareList){ if(!flareFlying(f)) continue;
    const p=flareAir(f,f.fly), x=p.x, y=p.y-p.h*lift;
    if(f.fly>0){ const s=Math.max(0.35,1-p.h/5); ctx.fillStyle=`rgba(0,0,0,${0.45*s})`; ctx.beginPath(); ctx.ellipse(p.x,p.y,4*s,2*s,0,0,Math.PI*2); ctx.fill();   /* the shadow */
      ctx.globalCompositeOperation='lighter'; ctx.lineCap='round'; let q0=flareAir(f,Math.max(0,f.fly-SQUAD.flare.trail));
      for(let i=1;i<=8;i++){ const q=flareAir(f,Math.max(0,f.fly-SQUAD.flare.trail*(1-i/8))); ctx.strokeStyle=`rgba(255,80,60,${0.55*i/8})`; ctx.lineWidth=1+3.5*i/8;
        ctx.beginPath(); ctx.moveTo(q0.x,q0.y-q0.h*lift); ctx.lineTo(q.x,q.y-q.h*lift); ctx.stroke(); q0=q; }
      ctx.lineCap='butt'; ctx.globalCompositeOperation='source-over'; }
    const a=f.fly>0?f.fly*SQUAD.flare.spin:-0.9, dx=Math.cos(a)*4, dy=Math.sin(a)*4;
    ctx.strokeStyle='#b8322a'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.moveTo(x-dx,y-dy); ctx.lineTo(x+dx,y+dy); ctx.stroke();
    ctx.globalCompositeOperation='lighter'; const fl=0.8+0.2*Math.sin(now/30), g=ctx.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,9);
    g.addColorStop(0,`rgba(255,240,210,${fl})`); g.addColorStop(0.35,'rgba(255,90,70,.7)'); g.addColorStop(1,'rgba(255,60,40,0)'); ctx.fillStyle=g; ctx.fillRect(x+dx-9,y+dy-9,18,18);
    ctx.globalCompositeOperation='source-over'; }
}
/* 3D ground layer (on top of the hypha): the shadow of a flare in the air */
function drawFlareGround(now){
  for(const f of G.flareList){ if(!flareFlying(f)||f.fly<=0) continue; const p=flareAir(f,f.fly), s=Math.max(0.35,1-p.h/5);
    ctx.fillStyle=`rgba(0,0,0,${0.5*s})`; ctx.beginPath(); ctx.ellipse(p.x,p.y,6*s,6*s,0,0,Math.PI*2); ctx.fill(); }
}
/* 3D: the arc while aiming, as a dashed line over the ground (drawn in the flat overlay from projected points) */
function v3FlareAim(now){
  const P=flareAimPlan(); if(!P) return; const u=P.u, F=SQUAD.flare, col=P.out?'255,90,80':'255,190,110', pts=[];
  const h0=v3H(u.x/TILE,u.y/TILE), h1=v3H(P.x/TILE,P.y/TILE);
  for(let i=0;i<=28;i++){ const k=i/28, x=u.x+(P.x-u.x)*k, y=u.y+(P.y-u.y)*k, base=h0+(h1-h0)*k-v3H(x/TILE,y/TILE);   /* the arc runs from hand to landing spot, not along every bump */
    const q=v3Screen(x,y,Math.max(0.05,base+F.hand*(1-k)+P.apex*4*k*(1-k))); if(!q.ok) return; pts.push(q); }
  ctx.setLineDash([5,6]); ctx.lineDashOffset=-now/60; ctx.lineWidth=2; ctx.strokeStyle='rgba(0,0,0,.5)'; ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(q.x+1,q.y+1):ctx.moveTo(q.x+1,q.y+1)); ctx.stroke();
  ctx.strokeStyle=`rgba(${col},.95)`; ctx.beginPath(); pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)); ctx.stroke(); ctx.setLineDash([]);
  const ring=[]; for(let i=0;i<=48;i++){ const a=i/48*Math.PI*2, q=v3Screen(P.x+Math.cos(a)*F.light*TILE,P.y+Math.sin(a)*F.light*TILE,0.08); if(!q.ok){ ring.length=0; break; } ring.push(q); }   /* the landing circle, over the fog as in 2D */
  if(ring.length){ ctx.setLineDash([5,6]); ctx.lineWidth=1.5; ctx.strokeStyle=`rgba(${col},.75)`; ctx.beginPath(); ring.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)); ctx.stroke(); ctx.setLineDash([]); }
  if(P.out){ const m=v3Screen(ui.mouse.wx,ui.mouse.wy,0.05); if(m.ok){ ctx.fillStyle='rgba(255,90,80,.95)'; ctx.fillRect(Math.round(m.x)-3,Math.round(m.y)-3,6,6); } }
}
/* 3D: where a flare in the hand or the air is, in 3D units (the arc from the hand's ground height to the landing spot's) */
function v3FlarePos(f,q){ const p=flareAir(f,q), x=p.x/TILE, z=p.y/TILE;
  if(q<0) return { x, y:v3H(x,z)+SQUAD.flare.hand+0.25, z };
  const k=p.k, h0=v3H(f.sx/TILE,f.sy/TILE), h1=v3H(f.x/TILE,f.y/TILE); return { x, y:Math.max(v3H(x,z)+0.05,h0+(h1-h0)*k+p.h), z }; }
/* aiming a flare (L): the arc from the thrower to the mouse and the landing circle the size of its light; red past the range */
function flareAimPlan(){ if(!ui.flare||!G||ui.mouse.wx==null) return null; return flarePlan(ui.mouse.wx,ui.mouse.wy); }
function drawFlareAim(now){
  const P=flareAimPlan(); if(!P) return; const u=P.u, lift=TILE*SQUAD.flare.lift2d, F=SQUAD.flare, col=P.out?'255,90,80':'255,190,110';
  ctx.setLineDash([4,5]); ctx.lineDashOffset=-now/60; ctx.lineWidth=1.5; ctx.strokeStyle=`rgba(${col},.85)`; ctx.beginPath();
  for(let i=0;i<=28;i++){ const k=i/28, x=u.x+(P.x-u.x)*k, y=u.y+(P.y-u.y)*k-(F.hand*(1-k)+P.apex*4*k*(1-k))*lift; i?ctx.lineTo(x,y):ctx.moveTo(x,y); } ctx.stroke();
  ctx.strokeStyle=`rgba(${col},.7)`; ctx.beginPath(); ctx.arc(P.x,P.y,F.light*TILE,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
  if(P.out){ ctx.fillStyle='rgba(255,90,80,.9)'; ctx.fillRect(Math.round(ui.mouse.wx)-2,Math.round(ui.mouse.wy)-2,4,4); }
}

/* ---- voices: short lines in a speech bubble with a radio click ---- */
function bark(u,kind,arg){
  if(!u||u.dead||!G||!(VOICE[kind]||(u.crew&&ROGUE_VOICE[kind]))) return;
  const now=G.time; if(now<(G.barkNext||0) && kind!=='down') return;
  G.barkNext=now+SQUAD.voice.gap;
  const pool=(u.crew&&crewVoicePool(u,kind))||(u.vet&&u.vet.risen&&VOICE_RISEN[kind])||VOICE[kind]; let line=pick(pool);   /* crewVoicePool: the Osprey crew (31-rogue.js) */ if(arg) line=line.replace('{name}',arg);
  G.barks=G.barks.filter(b=>b.u!==u); G.barks.push({u,text:line,t:2.2});
  if(G.barks.length>3) G.barks.shift(); SFX.play('chirp'); speak(u,line,kind);
}
/* Spoken lines with the browser's own speech voices (no sound files needed). Every soldier keeps his own voice and pitch.
   Follows the Sound button, and can be switched off on its own with the Voices button (key O). */
let VOICES_EN=[], VOICES_F=[], VOICES_M=[];
/* Browsers do not say whether a voice is a man or a woman, so we go by the names the common voices have (Windows, macOS, Chrome, Edge, Android). */
const VOICE_F=/female|woman|zira|hazel|susan|heera|catherine|linda|samantha|victoria|karen|moira|tessa|fiona|veena|kate|serena|allison|ava|susan|nicky|martha|sonia|libby|maisie|aria|jenny|michelle|emma|ana\b|natasha|clara|leah|molly|olivia|joanna|salli|kimberly|kendra|ivy|amy|nicole|zoe|siri.*female/i;
const VOICE_M=/\bmale|\bman\b|david|mark|george|james|richard|ravi|sean|daniel|alex\b|fred|ralph|bruce|junior|albert|oliver|arthur|gordon|lee\b|rishi|aaron|tom\b|ryan|guy|thomas|brian|christopher|eric|roger|steffan|william|liam|matthew|joey|justin|russell/i;
function loadVoices(){ try{ const all=speechSynthesis.getVoices(); VOICES_EN=all.filter(v=>/^en(-|_|$)/i.test(v.lang)); if(!VOICES_EN.length) VOICES_EN=all;
    VOICES_F=VOICES_EN.filter(v=>VOICE_F.test(v.name)&&!/\bmale/i.test(v.name.replace(/female/i,''))); VOICES_M=VOICES_EN.filter(v=>VOICE_M.test(v.name)&&!VOICE_F.test(v.name)); }catch(e){ VOICES_EN=[]; VOICES_F=[]; VOICES_M=[]; } }
if(window.speechSynthesis){ loadVoices(); speechSynthesis.onvoiceschanged=loadVoices; }
function nameHash(n){ let h=0; for(const c of String(n)) h=(h*31+c.charCodeAt(0))>>>0; return h; }
function speak(u,line,kind){
  if(!window.speechSynthesis||SFX.muted||!ui.voices||G.paused) return;
  try{
    const urgent=kind==='down'||kind==='contact'||kind==='hurt';
    if(speechSynthesis.speaking){ if(!urgent) return; speechSynthesis.cancel(); }
    const ut=new SpeechSynthesisUtterance(line.replace(/\.\.\./g,','));
    const h=nameHash(u.vet?u.vet.name:u.id), sex=u.vet&&u.vet.sex;
    /* your own soldier speaks with a woman's or a man's voice, as you chose; if the browser has none of that kind, the pitch does the work */
    const list=sex==='f'?VOICES_F:sex==='m'?VOICES_M:VOICES_EN, pool=list.length?list:VOICES_EN; if(pool.length) ut.voice=pool[h%pool.length];
    const z=u.vet&&u.vet.risen; if(u.crew){ const tn=crewTone(u,urgent); ut.pitch=tn.pitch; ut.rate=tn.rate; ut.volume=clamp(ui.voiceVol,0,1); setTimeout(()=>{ try{ speechSynthesis.speak(ut); }catch(e){} },90); return; }   /* the Osprey crew: lower, slower, and the taint drags it down (31-rogue.js) */
    ut.pitch=z?(sex==='f'?0.5:0.1):sex==='f'?(VOICES_F.length?1.05:1.5)+(h%3)*0.05:sex==='m'?0.75+(h%4)*0.05:0.8+(h%7)*0.06; ut.rate=z?0.7:urgent?1.25:1.1; ut.volume=clamp(ui.voiceVol,0,1);
    setTimeout(()=>{ try{ speechSynthesis.speak(ut); }catch(e){} },90);   // after the radio click
  }catch(e){}
}
/* a soldier gives a grazer its name (nameSpeech, 09c-pet-tricks.js): his own voice, whatever else he was saying; parts = [text, deep?]. Deep: as low and slow as the voice
   goes, with a dark rumble under it (Endgame) */
function nameSay(u,text,parts){ G.barkNext=G.time+5; G.barks=G.barks.filter(b=>b.u!==u); G.barks.push({ u, text, t:4.5 }); if(G.barks.length>3) G.barks.shift(); SFX.play('chirp');
  const deepAt=s=>setTimeout(()=>{ if(G&&!G.paused) SFX.play('endgame'); },s);
  if(!window.speechSynthesis||SFX.muted||!ui.voices||!VOICES_EN.length){ if(parts.some(p=>p[1])) deepAt(700); return; }
  try{ speechSynthesis.cancel(); const h=nameHash(u.vet?u.vet.name:u.id), sex=u.vet&&u.vet.sex, list=sex==='f'?VOICES_F:sex==='m'?VOICES_M:VOICES_EN, pool=list.length?list:VOICES_EN, v=pool[h%pool.length], tn=u.crew?crewTone(u,false):null;
    const uts=parts.map(([line,deep])=>{ const ut=new SpeechSynthesisUtterance(line.replace(/\.\.\./g,',')); ut.voice=v;
      ut.pitch=deep?0:tn?tn.pitch:sex==='f'?(VOICES_F.length?1.05:1.5)+(h%3)*0.05:sex==='m'?0.75+(h%4)*0.05:0.8+(h%7)*0.06; ut.rate=deep?0.5:tn?tn.rate:1; ut.volume=clamp(ui.voiceVol*(deep?1.8:1.2),0,1); if(deep) ut.onstart=()=>deepAt(0); return ut; });
    setTimeout(()=>{ try{ for(const ut of uts) speechSynthesis.speak(ut); nameSay.last=uts; }catch(e){} },90); }catch(e){} }   /* .last: kept, or Chrome may drop the onstart */
/* a short line in the chosen voice, when you pick man or woman for your own soldier */
function voiceSample(sex){ if(!window.speechSynthesis||SFX.muted||!ui.voices) return;
  try{ speechSynthesis.cancel(); const ut=new SpeechSynthesisUtterance(pick(['Reporting for duty.','Ready when you are.','Point me at them.']));
    const pool=(sex==='f'?VOICES_F:VOICES_M).length?(sex==='f'?VOICES_F:VOICES_M):VOICES_EN; if(pool.length) ut.voice=pool[0];
    ut.pitch=sex==='f'?(VOICES_F.length?1.05:1.5):0.8; ut.rate=1.05; ut.volume=clamp(ui.voiceVol,0,1); speechSynthesis.speak(ut); }catch(e){} }
/* ---------- the briefing, read over the intercom ----------
   Opening a briefing plays a PA chime; then a voice reads the title and the briefing over a mains hum, line hiss and a crackle now and then
   (SFX.bedStart), and the music sinks (MUSIC.duck). Browsers do not let speech run through Web Audio, so the radio feel comes from
   the voice's pitch and pace and the noise bed under it. Follows Sound only: the Voices button (soldiers' lines in a mission) leaves it alone; the Read aloud / Stop button on the briefing screen;
   it stops when you leave the briefing (show() in 21-screens.js). */
const INTERCOM = { auto:true, pitch:0.78, rate:0.92, volume:3, delay:1.5, gap:0.3, humHz:50, hum:0.03, hiss:0.045, crackle:0.35, crackleVol:0.16, musicDuck:0.35 };
/* titles written out, so the voice does not say "drive Maas" and a sentence does not end at "Dr." */
const SPOKEN_TITLES = { 'Dr.':'Doctor', 'Capt.':'Captain', 'Sgt.':'Sergeant', 'Cpl.':'Corporal', 'Pvt.':'Private', 'Lt.':'Lieutenant', 'Cmdr.':'Commander', 'Vet.':'Veteran', 'Col.':'Colonel', 'Maj.':'Major', 'Gen.':'General', 'Spc.':'Specialist' };
function spokenText(t){ return String(t).replace(/\b(Dr|Capt|Sgt|Cpl|Pvt|Vet|Lt|Cmdr|Col|Maj|Gen|Spc)\.(?=\s)/g,m=>SPOKEN_TITLES[m]||m); }
const BRIEF_VOICE=(()=>{ let run=0, on=false, cur=null, screen=null;
  /* the briefing as sentences: one utterance each, because long utterances stall in some browsers */
  function sentences(intro,paras){ const txt=spokenText([intro].concat(paras||[]).map(p=>String(p).replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&[a-z#0-9]+;/gi,'')).join(' ')).replace(/\.\.\./g,',').replace(/[—–]/g,', ').replace(/\s+/g,' ');
    return (txt.match(/[^.!?]+[.!?]+["'’”)\]]*|[^.!?]+$/g)||[]).map(s=>s.trim()).filter(Boolean); }
  /* a steady man's voice, British English if the browser has one */
  function voice(){ const M=VOICES_M.length?VOICES_M:VOICES_EN; return M.find(v=>/en[-_]GB/i.test(v.lang))||M[0]||null; }
  function btn(){ for(const b of document.querySelectorAll('[data-voice-btn]')){ b.textContent=on?'Stop voice':'Read aloud'; b.setAttribute('aria-pressed',on); } }   /* the briefing and the Cenotaph */
  function stop(){ run++; if(!on) return; on=false; cur=null; try{ speechSynthesis.cancel(); }catch(e){} SFX.bedStop(); SFX.play('paOff'); if(typeof MUSIC!=='undefined') MUSIC.duck(false); btn(); }
  function play(intro,paras,scr='brief'){ stop(); screen=scr; if(!window.speechSynthesis||SFX.muted) return false;   /* not tied to ui.voices: switching soldier voices off in a mission keeps the briefing voice */
    const lines=sentences(intro,paras); if(!lines.length) return false;
    const my=++run; on=true; btn(); SFX.init(); SFX.play('pa'); if(typeof MUSIC!=='undefined') MUSIC.duck(true);
    try{ speechSynthesis.cancel(); }catch(e){}
    let i=0; const next=()=>{ if(my!==run) return; if(i>=lines.length){ stop(); return; }
      const ut=new SpeechSynthesisUtterance(lines[i++]), v=voice(); if(v) ut.voice=v;
      ut.pitch=INTERCOM.pitch; ut.rate=INTERCOM.rate; ut.volume=clamp(ui.voiceVol*INTERCOM.volume,0,1);
      let done=false; const fin=()=>{ if(done) return; done=true; setTimeout(next,INTERCOM.gap*1000); };
      ut.onend=fin; ut.onerror=fin; cur=ut; try{ speechSynthesis.speak(ut); }catch(e){ stop(); } };
    setTimeout(()=>{ if(my!==run) return; SFX.bedStart(INTERCOM); next(); },INTERCOM.delay*1000);
    return true; }
  return { play, stop, btn, get on(){ return on; }, get screen(){ return screen; }, get lines(){ return sentences; } };
})();
/* ---------- the Cenotaph: a moment of silence over the intercom ----------
   Opening the Cenotaph, the same intercom voice holds a short wake and reads every name on the stone, the Osprey crew last. */
function memorialLines(){ const R=ui.roster, L=[];
  L.push('Tycho Memorial. All stations, a moment of silence.');
  const corps=R.fallen;
  if(corps.length){ L.push('We remember the soldiers of the Lunar Corps who did not come home.');
    for(const v of corps.slice().reverse()) L.push(`${(RANKS[v.rank]||RANKS[0]).abbr} ${v.name}, ${UNITS[v.type]?UNITS[v.type].name:'soldier'}. Fell in ${v.mission}.`); }
  if(ospreyOnStone()){ L.push('And the crew of the Osprey, lost with all hands at Hollow Colony.');
    L.push(ospreyLost().map(o=>o.role==='Pilot'?`${o.title}, the pilot`:o.title).join('. ')+'.'); }
  if(!corps.length&&!ospreyOnStone()) L.push('There are no names on the stone. Keep it that way.');
  else L.push('Their names are cut in stone. They are not forgotten. Tycho out.');
  return L; }
function toggleVoices(){ uiUsed('voices'); ui.voices=!ui.voices; store.set('hc-voices',ui.voices); voicesLabel(); if(!ui.voices&&!BRIEF_VOICE.on&&window.speechSynthesis) speechSynthesis.cancel();   /* soldiers fall silent; the intercom (briefing, Cenotaph) keeps going */ toast(ui.voices?'Voices on.':'Voices off.',true); }
const voicesLabel=()=>{ const b=$('#btn-voices'); if(b) b.textContent=ui.voices?'Voices on':'Voices off'; };
function updateBarks(dt){ for(const b of G.barks) b.t-=dt; G.barks=G.barks.filter(b=>b.t>0&&!b.u.dead); }
function drawBarks(){
  ctx.font='11px "Chakra Petch", sans-serif'; ctx.textAlign='center';
  for(const b of G.barks){ const u=b.u, y=Math.round(u.y-(SPR[u.def.sprite].h*(u.def.scale||2))-18), w=Math.ceil(ctx.measureText(b.text).width)+12, x=Math.round(u.x-w/2), a=Math.min(1,b.t/0.4);
    ctx.globalAlpha=a; ctx.fillStyle='rgba(10,12,18,.85)'; ctx.fillRect(x,y-13,w,18); ctx.fillStyle='#5fe3b0'; ctx.fillRect(x,y-13,2,18);
    ctx.beginPath(); ctx.moveTo(u.x-4,y+5); ctx.lineTo(u.x+4,y+5); ctx.lineTo(u.x,y+10); ctx.fillStyle='rgba(10,12,18,.85)'; ctx.fill();
    ctx.fillStyle='#e8ecf2'; ctx.fillText(b.text,u.x+1,y); ctx.globalAlpha=1; }
}
/* the squad answers through its highest rank (your own soldier first among equals, then the most experienced) */
function squadVoice(units){ const us=units.filter(u=>u.kind==='unit'&&u.faction==='corps'&&!u.dead&&!u.downed&&!u.def.convoy&&!u.def.escort); if(!us.length) return null;
  const score=u=>u.vet?u.vet.rank*1000+(u.vet.hero?500:0)+(u.vet.xp||0):-1; return us.reduce((a,b)=>score(b)>score(a)?b:a); }
function anyBarker(units,kind,arg){ const u=squadVoice(units); if(u) bark(u,kind,arg); }

/* ---- personal veterans: an obituary on the radio, kept for the memorial ---- */
function obituary(u){
  if(!u.vet) return;
  (G.fallenVets=G.fallenVets||{})[u.vet.id]={...u.vet}; G.stats.fallen=(G.stats.fallen||0)+1;   /* a soldier lost: no flawless trophy for this mission */
  const near=G.ents.filter(e=>!e.dead&&e!==u&&e.kind==='unit'&&e.faction==='corps'&&!e.def.escort&&Math.hypot(e.x-u.x,e.y-u.y)<9*TILE);
  if(near.length) bark(pick(near),'down',u.vet.name);
  if(u.vet.hero||u.vet.rank>=1||(u.vet.missions||0)>=1){
    const m=u.vet.missions||0;
    if(u.leader) captainDown(u);
    if(!u.crew&&!u.npc) say('In memory',`${RANKS[u.vet.rank].abbr} ${u.vet.name}. ${m?`${m} mission${m>1?'s':''}, `:''}${u.vet.kills} kill${u.vet.kills===1?'':'s'}.`,'alert'); }
}

/* ---------- dropship: flies in from off the map, settles on the pad in a cloud of dust, unloads and lifts off again ---------- */
function dustPuff(x,y,n){ for(let i=0;i<n;i++){ const a=rand(0,Math.PI*2), sp=rand(40,160);
  G.fx.push({k:'dust',x:x+Math.cos(a)*rand(8,40),y:y+Math.sin(a)*rand(6,26),vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.6,t:rand(1.2,2.6),max:2.6,r0:rand(10,16),r1:rand(22,40),col:pick(['#b3a58f','#a4967f','#c2b49c'])}); } }
function updateShip(b,dt){
  const s=b.ship; if(!s) return;
  if(s.phase==='ground'){ s.t-=dt; if(s.t<SHIP.unloadHold&&G.ents.some(u=>!u.dead&&u.unloadPad===b.id)) s.t=SHIP.unloadHold;   /* men still inside, walking off one by one: it waits, ramp down */ if(Math.random()<dt*4) dustPuff(b.x,b.y,1); if(s.t<=0){ s.phase='takeoff'; s.t=3; s.out=rand(-2.6,-0.5); SFX.play('engine',b.x,b.y); dustPuff(b.x,b.y,14); G.fx.push({k:'landring',x:b.x,y:b.y+6,t:0.9,max:0.9});
    for(let i=0;i<10;i++){ const a=rand(0,Math.PI*2), v=rand(60,150); G.fx.push({k:'spark',x:b.x+Math.cos(a)*20,y:b.y+Math.sin(a)*14,vx:Math.cos(a)*v,vy:Math.sin(a)*v*0.6-40,t:0.7,max:0.7,col:pick(['#8a8478','#6d675d','#a39b8c'])}); } } }   /* pebbles flung away */
  else if(s.phase==='parked'&&s.pickup) pickupTick(b,s,dt);
  else if(s.phase==='takeoff'){ s.t-=dt; if(s.t>2.2&&Math.random()<dt*30) dustPuff(b.x,b.y,1); if(s.t<=0) b.ship=null; }
}
/* ---------- a pickup (Nov 2026): the ship waits SHIP.wait seconds with its ramp down. Soldiers that reach the pad walk up the ramp
   one by one and are aboard (hidden, safe). The ship is a target: an invisible hull (BUILDINGS.hull) over the pad that the Brood (and
   any other enemy) attacks; when the hull is spent, or the time is up, it lifts off with whoever is aboard. The mission decides what
   that means (g.shipGone, g.aboard, g.liftOff in 14-mission-api-triggers.js). ---------- */
function pickupLand(b,s){ s.pickup=true; s.t=s.wait||SHIP.wait; s.wait=s.t; const h=makeBuilding('hull','corps',b.tx,b.ty,true); G.stats.built--;
  h.hidden=true; h.r=TILE*1.15*SHIP.size3d; h.tag=b.tag; h.pad=b; s.hull=h; s.said={}; }
function shipPad(tag){ return G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&(tag==null?!e.tag:e.tag===tag)); }   /* tag null: the mission's own Landing Zone */
function pickupHull(b){ const s=b.ship; return s&&s.hull&&!s.hull.dead?s.hull:null; }
function boardShip(u,b){ u.aboard=b; u.hidden=true; u.invuln=true; u.order=null; u.path=null; u.target=null; u.moving=false; u.boarding=null; u.x=b.x; u.y=b.y;
  if(u.haul){ const body=u.haul; dropBody(body); }
  G.sel=G.sel.filter(x=>x!==u); G.selDirty=true; SFX.play('ready'); }
function pickupTick(b,s,dt){ if(shipHold(b,s,dt)) return;   /* all aboard, only Pepper is still running */ const h=s.hull, who=s.name||'Dropship Icarus', F=rampFoot(b);
  s.t-=dt; if(Math.random()<dt*2) dustPuff(b.x,b.y,1);
  const hp=h?h.hp/h.maxHp:1;
  if(h&&hp<0.5&&!s.said.h50){ s.said.h50=true; say(who,'Taking hits! Get them off me!','alert'); }
  if(h&&hp<0.25&&!s.said.h25){ s.said.h25=true; say(who,'Hull is going!','alert'); }
  if(s.t<SHIP.warnAt&&!s.said.t30){ s.said.t30=true; say(who,`${Math.round(SHIP.warnAt)} seconds, then I am gone.`,'alert'); }
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='corps'||u.aboard||u.downed||u.hidden||u.def.passive&&!u.def.escort) continue;
    const dp=Math.hypot(u.x-b.x,u.y-b.y), df=Math.hypot(u.x-F.x,u.y-F.y);
    if(df<TILE*0.75){ boardShip(u,b); continue; }
    const near=dp<SHIP.boardR*TILE||df<2*TILE, toF=u.order&&u.order.x===F.x&&u.order.y===F.y;
    if(near&&(u.boarding!==b||!u.order)){ u.boarding=b; if(!toF){ u.order={type:'move',x:F.x,y:F.y}; setPath(u,F.x,F.y); } }   /* on the pad (or at the ramp): up he goes */
    else if(u.boarding===b&&!near&&u.order&&!toF) u.boarding=null; }   /* sent elsewhere: he no longer boards */
  if(s.t<=0||(h&&h.hp<=1)) pickupLeave(b,s,s.t<=0?'time':'hull'); }
function pickupLeave(b,s,why){ if(s.hull){ s.hull.dead=true; s.hull=null; } s.left=why||'done'; b.shipLeft=s.left;
  for(const u of G.ents) if(!u.dead&&u.boarding===b) u.boarding=null;
  if(why==='hull') say(s.name||'Dropship Icarus','Hull breach! I am pulling out!','alert'); else if(why==='time') say(s.name||'Dropship Icarus','Out of time. Lifting off!','alert');
  s.phase='takeoff'; s.t=3; s.out=rand(-2.6,-0.5); SFX.play('engine',b.x,b.y); dustPuff(b.x,b.y,14); dustRing(b.x,b.y); G.fx.push({k:'landring',x:b.x,y:b.y+6,t:0.9,max:0.9}); }
/* Where the dropship of a pad is right now and how it looks: one pose per ship in the air or on the ground (the 2D and the 3D view both draw from this).
   Arrival (flight.t 5→0): it comes in on a curve, banking, landing lights sweeping the ground; near the pad the engines turn down and the legs fold out.
   On the ground: legs out, ramp down while it unloads (or waits for a pickup), engines idle.
   Take-off (3 s): it lifts on its engines, folds its legs, then the nose comes up and it turns away and speeds off.
   tilt: engines 0 = pushing back (flying) … 1 = blowing down (hovering) · pitch: nose up 0…1 · beams: landing lights 0…1 · legs, ramp 0…1 */
const SHIP = { curve:0.32, liftAlt:42, lightReach:70, approach:0.9, turnFrom:0.7, size3d:2.5, match2d:0.88, wait:90, boardR:2.6, warnAt:30, fade:0.4, unloadHold:0.8, graze:2 };
/* Nov 2026: the 3D ship is SHIP.size3d times the 2D sprite. On a pad it sets down along the heading where its body (hull, wings, pods
   and the open ramp) covers the least rock, cliff or crater rim, or the map's edge; ties keep the old heading (nose east). Dec 2026: it lands straight (along or across
   the map) as long as no more than SHIP.graze half-tile spots lie over rock: that is only an empty corner of the box round the ship. Slanting only when straight really does not fit. */
/* Dec 2026: the 2D ship is as big as the 3D one too. The 3D model is 4.0 tiles long at 1×, the 2D sprite (×2.6) 4.55, so the sprite is drawn
   SHIP.size3d × SHIP.match2d times; the crashed Osprey's 2D picture follows (drawWreck2D in 17-rendering.js) */
const shipK2d=()=>SHIP.size3d*SHIP.match2d;
/* your own soldiers standing under a ship low over its pad: then it is see-through (SHIP.fade), in 2D and 3D, so they stay in sight and can be picked */
function shipOverOwn(P){ if(P.alt>=60) return false; const k=SHIP.size3d, x=P.gx/TILE, z=P.gy/TILE, c=Math.cos(P.hd), sn=Math.sin(P.hd);
  for(const u of G.ents){ if(u.dead||u.hidden||u.kind!=='unit'||u.faction!==G.side) continue;
    const dx=u.x/TILE-x, dz=u.y/TILE-z, lu=dx*c+dz*sn, lv=-dx*sn+dz*c; if(lu>-2.05*k&&lu<1.95*k&&Math.abs(lv)<1.5*k) return true; } return false; }
const SHIP_BLOCK = { '#':1, '^':1, '*':1, '%':1, '&':1 };   /* a crater rim ) is lower than the belly; plateau & only counts from the low ground */
function shipBlocked(cx,cy,hd,k){ const m=G.map, c=Math.cos(hd), s=Math.sin(hd), high=m.tiles[Math.floor(cy)*m.w+Math.floor(cx)]==='&'; let n=0;
  for(let u=-2.1*k;u<=1.95*k;u+=0.5) for(let v=-1.5*k;v<=1.5*k;v+=0.5){ const x=Math.floor(cx+u*c-v*s), y=Math.floor(cy+u*s+v*c), t=x<0||y<0||x>=m.w||y>=m.h?'#':m.tiles[y*m.w+x];
    if(SHIP_BLOCK[t]&&!(high&&t==='&')) n++; } return n; }
function padHeading(b){ if(b.padHd!=null) return b.padHd; let best=0, bs=Infinity; const slant=h=>Math.abs(Math.sin(2*h))>0.5;
  for(const h of [0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4]){ const n=shipBlocked(b.x/TILE,b.y/TILE,h,SHIP.size3d); if(n<bs&&!(bs<=SHIP.graze&&slant(h)&&!slant(best))){ bs=n; best=h; } }
  return b.padHd=best; }
/* the foot of the open ramp: behind the tail, where soldiers go aboard */
function rampFoot(b){ const h=padHeading(b), d=2.0*SHIP.size3d*TILE; return { x:b.x-Math.cos(h)*d, y:b.y-Math.sin(h)*d }; }
const angLerp=(a,b,t)=>{ let d=b-a; while(d>Math.PI) d-=2*Math.PI; while(d<-Math.PI) d+=2*Math.PI; return a+d*t; };
function shipPoses(b){ const out=[], sm=(e0,e1,v)=>{ const t=clamp((v-e0)/(e1-e0),0,1); return t*t*(3-2*t); };
  /* Nov 2026: the ship comes in from behind its landing heading (within SHIP.approach radians of it), so it no longer whips round at
     the last moment; what is left of the turn it takes slowly over the last part of the approach (SHIP.turnFrom of the way in) */
  if(b.flight&&b.flight.t<5&&b.flight.ang!==undefined){ const k=Math.max(0,b.flight.t/5), H=padHeading(b), back=H+Math.PI, a=back+clamp(angLerp(back,b.flight.ang,1)-back,-SHIP.approach,SHIP.approach), side=(b.id%2?1:-1);
    const at=q=>{ const D=820*q*q, off=Math.sin(q*Math.PI)*D*SHIP.curve*side; return [b.x+Math.cos(a)*D-Math.sin(a)*off, b.y+Math.sin(a)*D+Math.cos(a)*off]; };
    const [gx,gy]=at(k), [px,py]=at(Math.min(1,k+0.02)); let hd=Math.atan2(gy-py,gx-px); if(!(k>0.001)) hd=padHeading(b);
    let dd=H-hd; while(dd>Math.PI) dd-=2*Math.PI; while(dd<-Math.PI) dd+=2*Math.PI; hd+=dd*sm(SHIP.turnFrom,0.04,k);
    out.push({ gx, gy, alt:260*k, hd, scale:1+0.35*k, tilt:1-sm(0.12,0.45,k), pitch:0, beams:k>0.03&&k<0.9?Math.min(1,(0.9-k)*6):0, legs:1-sm(0.02,0.14,k), ramp:0, thrust:1, bank:Math.sin(k*Math.PI)*side*0.5 }); }
  const s=b.ship; if(!s) return out;
  if(s.phase==='ground'||s.phase==='parked'){ const open=s.phase==='parked'?1:clamp((2.6-s.t)/0.35,0,1)*clamp(s.t/0.35,0,1);
    out.push({ gx:b.x, gy:b.y, alt:0, hd:padHeading(b), scale:1, tilt:1, pitch:0, beams:0, legs:1, ramp:open, thrust:s.phase==='parked'?0.35:0.2+0.8*clamp((s.t-2.2)/0.4,0,1), bank:0 , hull:s.pickup?(s.hull?s.hull.hp/s.hull.maxHp:0):null, left:s.pickup?Math.max(0,s.t):null }); }
  else if(s.phase==='takeoff'){ const k=1-s.t/3, H=padHeading(b), a=H+clamp(angLerp(H,s.out,1)-H,-SHIP.approach,SHIP.approach);   /* it leaves roughly the way its nose points, turning slowly */
    if(k<0.25){ const q=k/0.25; out.push({ gx:b.x, gy:b.y, alt:SHIP.liftAlt*sm(0,1,q), hd:padHeading(b), scale:1+0.05*q, tilt:1, pitch:0, beams:0, legs:1-q, ramp:0, thrust:1, bank:0 }); }
    else { const q=(k-0.25)/0.75, D=820*q*q; out.push({ gx:b.x+Math.cos(a)*D, gy:b.y+Math.sin(a)*D, alt:SHIP.liftAlt+218*q, hd:angLerp(H,a,sm(0,0.9,q)), scale:1.05+0.3*q, tilt:1-sm(0,0.6,q), pitch:Math.sin(Math.min(1,q*2.2)*Math.PI/2)*(1-0.6*q), beams:0, legs:0, ramp:0, thrust:1, bank:Math.sin(q*Math.PI)*0.4 }); } }
  return out; }
function drawShip(P,now,op){
  const art=ARTC.dropship, K=shipK2d(), sc=P.scale*K, w=art.width*2.6*sc, h=art.height*2.6*sc, sx=w/art.width, sy=h/art.height, gx=P.gx, gy=P.gy, alt=P.alt;
  /* shadow on the ground: smaller, softer and further off the higher the ship */
  ctx.save(); ctx.translate(gx+alt*0.28,gy+alt*0.42); ctx.rotate(P.hd); ctx.globalAlpha=Math.max(0.1,0.45-alt/600);
  ctx.fillStyle='#000'; ctx.beginPath(); ctx.ellipse(0,0,w*0.46*(1-0.2*P.pitch),h*0.34,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  /* landing lights: two pools of light sweeping the ground ahead of the nose */
  if(P.beams>0){ const f=P.beams, ahead=SHIP.lightReach*K+alt*0.35;
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for(const side of [-1,1]){ const sw=Math.sin(now/520+side)*22*K, lx=gx+Math.cos(P.hd)*ahead-Math.sin(P.hd)*(side*14*K+sw), ly=gy+Math.sin(P.hd)*ahead+Math.cos(P.hd)*(side*14*K+sw);
      const g=ctx.createRadialGradient(lx,ly,0,lx,ly,26*K+alt*0.05); g.addColorStop(0,`rgba(255,240,200,${0.32*f})`); g.addColorStop(1,'rgba(255,240,200,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(lx,ly,30*K+alt*0.06,20*K+alt*0.04,P.hd,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle=`rgba(255,240,200,${0.08*f})`; ctx.lineWidth=10; ctx.beginPath(); ctx.moveTo(gx+Math.cos(P.hd)*w*0.45,gy-alt*0.35+Math.sin(P.hd)*w*0.45); ctx.lineTo(lx,ly); ctx.stroke(); }
    ctx.restore(); }
  /* engines blowing down: a ring of hot air on the ground under a low ship */
  if(P.tilt>0.5&&alt<70&&P.thrust>0.5){ const r=(1-alt/70)*(40+10*Math.sin(now/60))*K; ctx.save(); ctx.globalAlpha=0.18*P.tilt*(1-alt/70); ctx.strokeStyle='#ffd9a0'; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(gx,gy,r*1.3,r*0.9,0,0,Math.PI*2); ctx.stroke(); ctx.restore(); }
  ctx.save(); if(op!=null&&op<1) ctx.globalAlpha=op; ctx.translate(gx,gy-alt*0.35); ctx.rotate(P.hd); if(P.pitch) ctx.scale(1-0.3*P.pitch,1+0.04*P.pitch);
  /* landing legs folding out under the hull */
  if(P.legs>0){ const L=P.legs*7*sc; ctx.fillStyle='#0a0b10'; for(const [lx,ly] of [[-0.3,-0.36],[-0.3,0.36],[0.22,-0.32],[0.22,0.32]]){ const x0=lx*w, y0=ly*h; ctx.fillRect(Math.round(x0-1.5*sc),Math.round(y0+(ly<0?-L:0)),Math.round(3*sc),Math.round(L)); ctx.fillStyle='#5d6f83'; ctx.fillRect(Math.round(x0-3*sc),Math.round(y0+(ly<0?-L-2*sc:L-sc)),Math.round(6*sc),Math.round(3*sc)); ctx.fillStyle='#0a0b10'; } }
  ctx.drawImage(art,Math.round(-w/2),Math.round(-h/2),Math.round(w),Math.round(h));
  if(P.pitch){ ctx.fillStyle=`rgba(255,255,255,${0.12*P.pitch})`; ctx.fillRect(Math.round(w*0.05),Math.round(-h*0.25),Math.round(w*0.4),Math.round(h*0.5)); }   /* the raised nose catches the light */
  /* the engines: pushing back (a long plume behind the pod) or turned down (a ring and a round blast under it) */
  if(P.thrust>0){ const f=0.6+0.4*Math.sin(now/40);
    for(const py of [3.5,36.5]){ const cy=-h/2+py*sy, rx=-w/2+11*sx, cx=-w/2+23*sx;
      ctx.globalCompositeOperation='lighter';
      const back=(1-P.tilt)*P.thrust; if(back>0.02){ const L=(14+18*back)*sc*f; const g=ctx.createLinearGradient(rx,cy,rx-L,cy); g.addColorStop(0,`rgba(255,200,120,${0.8*back})`); g.addColorStop(1,'rgba(255,90,30,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.ellipse(rx-L/2,cy,L/2,3*sc,0,0,Math.PI*2); ctx.fill(); }
      const down=P.tilt*P.thrust; if(down>0.02){ ctx.fillStyle=`rgba(255,150,60,${0.5*down*f})`; ctx.beginPath(); ctx.arc(cx,cy,(4+6*down)*sc*f,0,Math.PI*2); ctx.fill(); ctx.fillStyle=`rgba(127,246,255,${0.45*down})`; ctx.beginPath(); ctx.arc(cx,cy,(2+2.5*down)*sc,0,Math.PI*2); ctx.fill(); }
      ctx.globalCompositeOperation='source-over';
      if(P.tilt>0.4){ ctx.strokeStyle=`rgba(10,11,16,${0.9*P.tilt})`; ctx.lineWidth=Math.max(1,1.5*sc); ctx.beginPath(); ctx.arc(cx,cy,3.2*sc,0,Math.PI*2); ctx.stroke(); } } }   /* the nozzle seen from above */
  if(Math.floor(now/400)%2===0){ const L=Math.round(3*K); ctx.fillStyle='#ff5a4f'; ctx.fillRect(Math.round(-w*0.02),Math.round(-h/2),L,L); ctx.fillStyle='#5fe3b0'; ctx.fillRect(Math.round(-w*0.02),Math.round(h/2-L),L,L); }
  if(P.ramp>0){ const L=12*sc*P.ramp; ctx.fillStyle='rgba(30,32,40,.92)'; ctx.fillRect(Math.round(-w/2-L+2*sc),Math.round(-9*sc),Math.round(L),Math.round(18*sc)); ctx.fillStyle='#f2c230'; ctx.fillRect(Math.round(-w/2-L+2*sc),Math.round(-9*sc),Math.max(1,Math.round(2*sc)),Math.round(18*sc)); }
  ctx.restore();
  if(P.hull!=null){ const bw=Math.round(w*0.5), x0=Math.round(gx-bw/2), y0=Math.round(gy-h*0.62);   /* a pickup: the hull and the seconds it still waits */
    ctx.fillStyle='#000'; ctx.fillRect(x0-1,y0-1,bw+2,6); ctx.fillStyle='#3a1512'; ctx.fillRect(x0,y0,bw,4); ctx.fillStyle=P.hull>0.5?'#5fe3b0':P.hull>0.25?'#ffb347':'#ff5a4f'; ctx.fillRect(x0,y0,Math.round(bw*P.hull),4);
    ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(`LIFT-OFF ${Math.ceil(P.left)}s`,gx+1,y0-3); ctx.fillStyle=P.left<SHIP.warnAt?'#ff5a4f':'#ffd690'; ctx.fillText(`LIFT-OFF ${Math.ceil(P.left)}s`,gx,y0-4); }
}
const SHIP_FADE2D=new WeakMap();   /* per pad: how see-through each of its 2D ships is now (kept out of the save) */
function drawShips(now){ for(const b of G.ents){ if(b.dead||!b.def||!b.def.reinforce) continue; shipPoses(b).forEach((P,i)=>{
    let F=SHIP_FADE2D.get(b); if(!F) SHIP_FADE2D.set(b,F=[]); const dt=Math.min(0.1,Math.max(0,(now-(F.t||now))/1000)); if(i===0) F.t=now;   /* fade in and out like the 3D ship */
    F[i]=(F[i]??1)+((shipOverOwn(P)?SHIP.fade:1)-(F[i]??1))*Math.min(1,dt*6); drawShip(P,now,F[i]); }); } }

/* Voice volume slider in the top bar (0–100%), remembered in this browser. Releasing it plays a test line. */
function initVoiceVolume(){ const r=$('#voice-vol'); if(!r) return; r.value=Math.round(ui.voiceVol*100);
  r.addEventListener('input',()=>{ uiUsed('volume'); ui.voiceVol=r.value/100; store.set('hc-voice-vol',ui.voiceVol); });
  r.addEventListener('change',()=>{ if(!window.speechSynthesis||SFX.muted||!ui.voices) return; try{ speechSynthesis.cancel(); const ut=new SpeechSynthesisUtterance('Radio check.'); if(VOICES_EN.length) ut.voice=VOICES_EN[0]; ut.volume=ui.voiceVol; speechSynthesis.speak(ut); }catch(e){} });
  r.addEventListener('pointerdown',e=>e.stopPropagation()); }

/* ---- firing on the move: a soldier with a move order keeps walking, but shoots at enemies in range on the way ---- */
function snapFire(u,dt){ if(u.quiet) return;   /* hold fire */
  const d=u.def; u.snapT=(u.snapT||0)-dt;
  if(u.snapT<=0){ u.snapT=0.25; const rg=d.range+(u.rangeBonus||0), t=findTarget(u,rg,true); u.snap=(t&&dist(u,t)<=rg*TILE+t.r+u.r*0.5)?t:null; }
  const t=u.snap; if(!t||t.dead||!validTarget(u,t)||fireBlocked(u,t)) { u.snap=null; return; }
  if(u.cd<=0){ fire(u,t); if(!(u.type==='gunner'&&hasPerk(u))) u.cd*=SQUAD.moveFire.rate; }   /* Lieutenant Gunner: steady aim */
}

/* ---- the Captain's leadership: nearby soldiers fire faster and take less damage; if he falls, the squad wavers ---- */
function updateAura(dt){
  G.auraScan=(G.auraScan||0)-dt; if(G.auraScan>0) return; G.auraScan=0.3;
  for(const c of G.ents){ if(c.dead||!c.leader||c.kind!=='unit') continue;
    for(const e of G.ents){ if(e.dead||e.kind!=='unit'||e.faction!==c.faction||Math.hypot(e.x-c.x,e.y-c.y)>AURA.radius*TILE) continue; e.auraT=0.5; } }
}
function captainDown(c){
  const near=G.ents.filter(e=>!e.dead&&e!==c&&e.kind==='unit'&&e.faction===c.faction&&Math.hypot(e.x-c.x,e.y-c.y)<AURA.waver.radius*TILE);
  for(const e of near) e.waverT=AURA.waver.time;
  if(near.length){ G.barkNext=0; bark(pick(near),'waver'); }
}
function drawAura(u,now){
  const R=AURA.radius*TILE, a=0.10+0.05*Math.sin(now/300);
  ctx.strokeStyle=`rgba(255,210,63,${a})`; ctx.lineWidth=2; ctx.setLineDash([4,6]); ctx.lineDashOffset=-now/80;
  ctx.beginPath(); ctx.ellipse(u.x,u.y+2,R,R*0.55,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
}
/* ---- the risen: a green, dead-eyed copy of the sprite, made once per sprite ---- */
function risenSprite(sp){
  let r=sp.risen; if(r) return r; r={};
  for(const k of ['img','flip']){ const c=document.createElement('canvas'); c.width=sp[k].width; c.height=sp[k].height; const x=c.getContext('2d');
    x.drawImage(sp[k],0,0); x.globalCompositeOperation='source-atop'; x.fillStyle='rgba(70,170,60,.55)'; x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='multiply'; x.fillStyle='rgba(150,190,140,1)'; x.fillRect(0,0,c.width,c.height); x.globalCompositeOperation='destination-in'; x.drawImage(sp[k],0,0); r[k]=c; }
  return sp.risen=r;
}
function drawRisenGlow(u,now){
  const p=0.5+0.5*Math.sin(now/260+u.id); ctx.globalCompositeOperation='lighter';
  const g=ctx.createRadialGradient(u.x,u.y-10,2,u.x,u.y-10,22); g.addColorStop(0,`rgba(120,255,90,${0.16+0.1*p})`); g.addColorStop(1,'rgba(120,255,90,0)');
  ctx.fillStyle=g; ctx.fillRect(u.x-24,u.y-34,48,48); ctx.globalCompositeOperation='source-over';
  if(Math.random()<0.04) G.fx.push({k:'spark',x:u.x+rand(-6,6),y:u.y-rand(4,20),vx:rand(-8,8),vy:rand(-40,-20),t:0.8,max:0.8,col:'#9dff6a'});
}

/* ---------- down, not out: a soldier at 0 HP lies on the ground for SQUAD.downed.time seconds.
   A Medic who reaches him patches him up (patch seconds of work) and he stands up again. Enemies can still finish him off,
   but they prefer targets that are standing. If nobody comes, he bleeds out. ---------- */
function canGoDown(t,src){ return t.kind==='unit' && t.faction==='corps' && t.def.bio && !t.downed && !(t.vet&&t.vet.risen) && !(src&&src.def&&src.def.boss); }
function goDown(t,src){ const D=SQUAD.downed;
  t.downed={ t:D.time, max:D.time, patch:0 }; t.hp=t.maxHp*D.hp; t.order=null; t.target=null; t.path=null; t.goal=null; t.moving=false; t.snap=null;
  addDecal(t.x,t.y,t.r*0.9,'rgba(120,24,24,.5)'); SFX.play('death',t.x,t.y); soldierFalls(t); G.barkNext=0; bark(t,'downed');
  if(G.time-(G.downSaid||-99)>6){ G.downSaid=G.time; const n=t.vet?`${RANKS[t.vet.rank].abbr} ${t.vet.name}`:t.def.name; const med=G.ents.some(e=>!e.dead&&!e.downed&&e.faction==='corps'&&e.def.heal);
    say(t.vet&&t.vet.sex==='f'?'Soldier down':'Man down',`${n}: ${D.time} seconds.${med?'':' No Medic in the field!'}`,'alert'); }
  G.pings.push({x:t.x,y:t.y,t:0,col:'#ff5a4f'}); G.selDirty=true; }
function downedThink(u,dt){ const d=u.downed; u.flash=Math.max(0,u.flash-dt); u.anim+=dt*0.2;
  if(d.tended>0){ d.tended-=dt; return; }   /* a Medic is working on him: the clock stops */
  d.t-=dt; if(d.t<=0){ u.downed=null; kill(u,null); } }
function patchUp(m,t,dt){ const D=SQUAD.downed, d=t.downed; d.tended=0.2; d.patch+=dt/D.patch*(hasPerk(m)?1.5:1);
  m.beam=t; SFX.play('heal',m.x,m.y); if(Math.abs(t.x-m.x)>2) m.face=t.x>m.x?1:-1;
  if(d.patch>=1){ t.downed=null; t.hp=Math.max(t.hp,t.maxHp*D.reviveHp); t.home={x:t.x,y:t.y}; backInFormation(t);   /* his old order is gone: he takes up a place in his formation as it is now */ G.fx.push({k:'text',x:t.x,y:t.y-24,t:1.4,max:1.4,txt:'BACK UP',col:'#7dffbf'}); G.fx.push({k:'shock',x:t.x,y:t.y-6,t:0.35,max:0.35,seed:Math.random()*99});   /* the shock that brings him back */
    SFX.play('complete',t.x,t.y); G.barkNext=0; bark(t,'revived'); gainXP(m,2); G.selDirty=true; } }
function drawDowned(u,sp,w,h,now){ const d=u.downed;
  drawShadow(u.x,u.y+2,u.r*1.3,u.r*0.45);
  ctx.save(); ctx.translate(Math.round(u.x),Math.round(u.y-4)); ctx.rotate((u.face>0?-Math.PI/2:Math.PI/2)*(u.fallT>0?1-u.fallT/0.4:1));   /* he topples over */ ctx.globalAlpha=0.92;
  const img=u.vet&&u.vet.risen&&sp.risen?(u.face>0?sp.risen.img:sp.risen.flip):(u.face>0?sp.img:sp.flip); ctx.drawImage(img,-w/2,-h/2,w,h); ctx.restore(); ctx.globalAlpha=1;
  drawDownedMark(u,Math.round(u.x),Math.round(u.y-24),now); }
/* the marks over a fallen soldier, centred on x,y (2D: above him on the map; 3D: the flat layer above his body):
   red ring = time left to bleed out, green ring = the Medic's progress, the blinking red cross, the hero star and the heart line */
function drawDownedMark(u,x,y,now){ const d=u.downed, blink=Math.floor(now/350)%2;
  ctx.lineWidth=3; ctx.strokeStyle='rgba(0,0,0,.7)'; ctx.beginPath(); ctx.arc(x,y,9,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle='#ff5a4f'; ctx.beginPath(); ctx.arc(x,y,9,-Math.PI/2,-Math.PI/2+Math.PI*2*(d.t/d.max)); ctx.stroke();   /* time left to bleed out */
  if(d.patch>0){ ctx.strokeStyle='#7dffbf'; ctx.beginPath(); ctx.arc(x,y,13,-Math.PI/2,-Math.PI/2+Math.PI*2*d.patch); ctx.stroke(); }   /* Medic progress */
  ctx.fillStyle=blink||d.tended>0?'#ff5a4f':'#7a1d18'; ctx.fillRect(x-1,y-5,3,11); ctx.fillRect(x-5,y-1,11,3);
  if(u.vet&&u.vet.hero){ ctx.fillStyle='#ffd23f'; ctx.fillRect(x-1,y-20,3,5); ctx.fillRect(x-2,y-19,5,3); }
  drawECG(u,x,y-30,now); }   /* the heart line: flat, beating once a Medic has him */

/* ---------- the fallen: a body stays on the ground for a while. The Mycelium does not finish off the wounded: a body is worth more to it whole.
   Swarm units guard a body and drag it home to the creep around the nearest hive (if the way is shut, the carrier digs through the rock).
   There the hive spits spores on it, pale threads crawl out of the hypha over it and pull it half under: it becomes a Cocoon,
   a mound that beats like a heart, and a Husk tears out of it (Dec 2026; no eggs and no Grafter any more, see 25-hive-life.js).
   Nothing hatches outside the creep. A body brought home also gives biomass and heals the hive a little.
   A soldier standing next to it guards it; a Pyro burns it (also when his flame hits near it). Kill the carrier and he drops it. ---------- */
/* fauna: a grazer the Mycelium killed leaves a carcass that goes the same way (dragged home, spat on, pulled under), but becomes a Bloater (Sporebag) */
function makeBody(e,fauna){ const B=SQUAD.body;
  G.ents.push({ id:NEXT_ID++, kind:'body', type:'body', faction:'none', def:{ name:fauna?'Grazer carcass':'Fallen soldier' }, x:e.x, y:e.y, r:8, t:B.time, claim:0, burn:0, carrier:null,
    sprite:e.sprite||e.def.sprite, face:e.face||1, supply:e.def.supply||1, name:e.vet?e.vet.name:null, fauna:fauna||undefined, bull:e.bull||undefined,
    look:fauna?undefined:{ type:e.type||Object.keys(UNITS).find(k=>UNITS[k]===e.def)||'trooper', osp:e.faction==='osprey'||!!e.crew } }); }   /* look: how the 3D view dresses the body (33-view3d.js) */
/* ---- Cremate (Dec 2026) ----
   Your own Pyro never burns a body by himself any more: only on an order (select a Pyro, press K or right-click a body).
   Dust Landing (mission.cremateLater) starts without it: nobody knows yet that the dead turn. Containment Order 1
   (g.cremateOrder()) opens it once the Mycelium's Brood takes one of ours home; every later mission has it from the start.
   Rogue Strain has no Cremate: the Osprey crew does not burn its own. A flame or burning ground can still burn a body by accident.
   The computer's Corps (when you play the Mycelium) burns bodies by itself, as before. */
function cremateOn(){ return !!G&&G.side==='corps'&&!G.mission.rogue&&(!G.mission.cremateLater||!!G.cremateOrder); }
function isCremator(u){ return u.kind==='unit'&&!u.dead&&!u.downed&&u.faction==='corps'&&u.def.attack==='flame'&&!u.crew; }
function cremateBy(u,b){ return !!(u.order&&u.order.type==='cremate'&&u.order.target===b); }
function isBody(e){ return !!e&&!e.dead&&e.kind==='body'; }
/* the body under the mouse (entityAt skips bodies): a seen one within a few pixels of the click */
function bodyAt(wx,wy){ let best=null, bd=Infinity; for(const b of G.ents){ if(!isBody(b)||b.hidden) continue;
    if(!G.seen[Math.floor(b.y/TILE)*G.map.w+Math.floor(b.x/TILE)]) continue; const d=Math.hypot(wx-b.x,wy-b.y); if(d<=b.r+10&&d<bd){ bd=d; best=b; } } return best; }
/* order: every selected Pyro gets a body; Shift adds it to their list instead */
function cremateOrder(units,b,queue){ if(!cremateOn()||!isBody(b)) return false; const py=units.filter(isCremator); if(!py.length) return false;
  py.sort((a,c)=>dist(a,b)-dist(c,b));
  for(const u of py){ if(queue&&u.order&&u.order.type==='cremate'){ u.cremQ=(u.cremQ||[]).filter(isBody); if(u.order.target!==b&&!u.cremQ.includes(b)) u.cremQ.push(b); }
    else { u.cremQ=[]; leaveFormation([u]); u.order={type:'cremate',target:b}; u.target=null; u.path=null; u.goal=null; } }
  SFX.play('ack'); G.pings.push({x:b.x,y:b.y,t:2.2,col:'#ff8a2a'}); return true; }
/* the Pyro on a Cremate order: walk up to the body (it may be carried off), stand and burn it (updateBodies does the burning); shoots back meanwhile */
function cremateThink(u,dt){ const o=u.order, b=o.target;
  if(!isBody(b)){ u.cremQ=(u.cremQ||[]).filter(isBody); const n=u.cremQ.shift(); if(n){ u.order={type:'cremate',target:n}; u.path=null; return; } u.order=null; u.home={x:u.x,y:u.y}; u.path=null; return; }
  snapFire(u,dt); const reach=(u.def.range+(u.rangeBonus||0))*TILE;
  if(Math.hypot(u.x-b.x,u.y-b.y)>reach){ goTo(u,b.x,b.y,dt); return; }
  u.path=null; u.moving=false; if(Math.abs(b.x-u.x)>2) u.face=b.x>u.x?1:-1; }
function burnBody(b){ if(b.dead) return; dropBody(b); b.dead=true; addDecal(b.x,b.y,10,'rgba(20,16,12,.7)');
  for(let i=0;i<10;i++) G.fx.push({k:'ember',x:b.x+rand(-8,8),y:b.y+rand(-4,4),vx:rand(-30,30),vy:rand(-70,-20),t:rand(.5,1),max:1,col:pick(['#ff8a2a','#ffd23f','#8a8f9c'])});
  G.fx.push({k:'text',x:b.x,y:b.y-14,t:1,max:1,txt:'CREMATED',col:'#ffb347'}); }
/* a Swarm unit that is free to answer a body's call */
/* who may claim a body (carry it home or guard it): not a boss, a Husk or a Seedling,
   nor brood you sent somewhere with a right-click (u.sent, Nov 2026): it holds the spot you gave it and leaves the bodies to the others;
   nor one with a target you gave it (A on The Graft's Relay Tower) or in the middle of an attack (ASSAULT): first the fight, then the fallen (late Dec 2026) */
function bodyFree(e){ return e.kind==='unit'&&!e.dead&&e.faction==='swarm'&&!e.def.boss&&!e.def.founder&&!e.def.seed&&!e.claim&&!e.haul&&!e.tunnel&&!e.sent&&!(e.order&&e.order.type==='attack')&&!(e.assault&&(e.assault.phase==='gather'||e.assault.phase==='storm'))&&(!e.target||dist(e,e.target)>4*TILE); }
function dropBody(b){ const u=b.carrier; b.carrier=null; b.hidden=false; if(!u) return; u.haul=null; if(!u.dead){ u.claimMode='guard'; u.order=null; u.path=null; } }
/* ---- room at the hive and the hypha's pull (Dec 2026) ----
   A body brought home is laid on its own spot by the hive (bodySpot): at least BODY_SPACE.gap tiles from every other body there,
   every mound (Cocoon) and every spot another body is on its way to, so the turnings never overlap. A body that lies on the hypha
   of a hive but not by the hive itself is pulled there slowly by threads out of the hypha (bodyPull, BODY_SPACE.pull tiles per
   second) to such a spot, unless a soldier stands next to it; a carrier is faster and takes over.
   BODY_SPACE: gap = least tiles between two bodies (or mounds) at a hive · pull = tiles per second the hypha drags a body
   · rings = how many rings of tiles round the hive may hold a body */
const BODY_SPACE = { gap:1.7, pull:0.45, rings:3 };
function bodySpot(h,from,self){ const s=h.size||1, W=G.map.w, others=[];
  for(const e of G.ents){ if(e.dead||e===self) continue;
    if(e.kind==='body'&&(e.home===h||e.spotH===h||dist(e,h)<(s+BODY_SPACE.rings+2)*TILE)) others.push(e.home||!e.spot?e:e.spot);
    else if(e.type==='cocoon'&&dist(e,h)<(s+BODY_SPACE.rings+2)*TILE) others.push(e); }
  let best=null, bs=Infinity, roomy=null, rm=-1;
  for(let r=1;r<=BODY_SPACE.rings;r++) for(let y=h.ty-r;y<=h.ty+s-1+r;y++) for(let x=h.tx-r;x<=h.tx+s-1+r;x++){
    if(x>h.tx-r&&x<h.tx+s-1+r&&y>h.ty-r&&y<h.ty+s-1+r) continue;   /* only the ring itself */
    if(!walkableT(x,y)||G.block[y*W+x]) continue; const p={x:(x+.5)*TILE,y:(y+.5)*TILE};
    const near=others.reduce((m,o)=>Math.min(m,Math.hypot(o.x-p.x,o.y-p.y)),Infinity), d=Math.hypot(p.x-from.x,p.y-from.y);
    if(near>=BODY_SPACE.gap*TILE){ const sc=r*4*TILE+d; if(sc<bs){ bs=sc; best=p; } } else if(near>rm){ rm=near; roomy=p; } }
  return best||roomy; }
/* its spot by the hive: kept once chosen (other bodies leave room for it) */
function spotFor(b,h,from){ if(!b.spot||b.spotH!==h){ b.spot=bodySpot(h,from||b,b); b.spotH=h; } return b.spot; }
/* the hive whose hypha a body lies on (not a wall tunnel: that one takes it where it lies) */
function pullHive(b){ if(creepAt(b.x,b.y)<CREEP.at) return null; const h=nearestOf(b,isNest); return h&&h.type==='hive'&&dist(b,h)<((h.creepR||2)+1.5)*TILE?h:null; }
/* the hypha drags the body to its spot by the hive; there it is home */
function bodyPull(b,h,dt){ const s=spotFor(b,h); if(!s){ b.pulling=false; return; }
  if(b.guarded){ b.pulling=false; return; }   /* a soldier stands by it: the threads hold still */
  const d=Math.hypot(s.x-b.x,s.y-b.y); if(d<TILE*0.25){ b.pulling=false; b.pullPath=null; b.x=s.x; b.y=s.y; bodyHome(b,h,null); return; }
  if(!b.pullPath||b.pullTo!==s){ const q=findPath(b.x,b.y,s.x,s.y); b.pullPath=q&&q.length?q.map(p=>({x:p.x,y:p.y})):[]; b.pullPath.push({x:s.x,y:s.y}); b.pullTo=s; }
  let step=BODY_SPACE.pull*TILE*dt; while(step>0&&b.pullPath.length){ const p=b.pullPath[0], dx=p.x-b.x, dy=p.y-b.y, l=Math.hypot(dx,dy);
    if(l<=step){ b.x=p.x; b.y=p.y; step-=l; b.pullPath.shift(); } else { b.x+=dx/l*step; b.y+=dy/l*step; b.pullA=Math.atan2(dy,dx); step=0; } }
  b.pulling=true; dragTrail(b); }
/* the body reaches the creep around a hive: it is put down there, and the hive spits on it */
function bodyHome(b,h,u){ const B=SQUAD.body; dropBody(b); b.home=h; b.t=B.time;
  if(u){ u.claim=null; u.claimMode=null; u.order=null; u.path=null; broodStay(u); }   /* playing the Mycelium: the carrier stays at this hive, waiting for the next body */
  G.swarm.biomass+=B.biomass; G.stats.fed=(G.stats.fed||0)+1; h.hp=Math.min(h.maxHp,h.hp+h.maxHp*B.heal);
  G.fx.push({k:'boom',x:b.x,y:b.y,t:0.4,max:0.4,r:20,col:'#c38bff'});
  if(isVisible(b)){ SFX.play('squelch',b.x,b.y); G.fx.push({k:'text',x:b.x,y:b.y-24,t:1.4,max:1.4,txt:'HOME',col:'#c38bff'}); }
  if(G.side==='corps'&&!b.fauna&&isVisible(h)&&!G.saidFed){ G.saidFed=true; sayOnce('body','Dr. Maas','They dragged a body home to turn it. Burn it!','alert'); } }
/* room enough where it lies, by this hive: no other body, mound or reserved spot closer than BODY_SPACE.gap */
function roomAt(b,h){ return !G.ents.some(e=>!e.dead&&e!==b&&((e.kind==='body'&&(e.home===h||e.spotH===h)&&Math.hypot((e.home||!e.spot?e:e.spot).x-b.x,(e.home||!e.spot?e:e.spot).y-b.y)<BODY_SPACE.gap*TILE)||(e.type==='cocoon'&&dist(e,b)<BODY_SPACE.gap*TILE))); }
function updateBodies(dt){ const B=SQUAD.body;
  for(const b of G.ents){ if(b.dead||b.kind!=='body') continue;
    if(b.carrier&&(b.carrier.dead||b.carrier.haul!==b)) dropBody(b);
    if(b.carrier){ b.x=b.carrier.x; b.y=b.carrier.y+3; b.face=b.carrier.face; b.hidden=!!b.carrier.hidden; if(!b.hidden) dragTrail(b); }
    /* a body no longer rots away: it stays until the Mycelium takes it home or a Pyro burns it */
    if(b.home&&b.home.dead) b.home=null;   /* its hive is gone: it is just a body again */
    b.guarded=G.ents.some(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.faction==='corps'&&!e.def.escort&&Math.hypot(e.x-b.x,e.y-b.y)<B.guard*TILE);
    const pyro=b.hidden?null:G.ents.find(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.faction==='corps'&&e.def.attack==='flame'&&(cremateBy(e,b)||(G.side!=='corps'&&!e.target))&&Math.hypot(e.x-b.x,e.y-b.y)<(e.def.range+(e.rangeBonus||0)+0.5)*TILE);   /* your own Pyro only on an order (Cremate, K); the computer's Corps (playing the Mycelium) burns by itself */
    if(pyro){ b.burn+=dt/B.burn; pyro.face=b.x>=pyro.x?1:-1; if(Math.random()<dt*12){ const a=Math.atan2(b.y-pyro.y,b.x-pyro.x); G.fx.push({k:'flame',x:pyro.x+pyro.face*12,y:pyro.y-8,vx:Math.cos(a)*160,vy:Math.sin(a)*160,t:0.3,max:0.3}); SFX.play('flame',pyro.x,pyro.y); }
      if(b.burn>=1){ burnBody(b); continue; } }
    /* at home on the hypha: the hive spits spores on it, then the threads crawl over it and pull it under (25-hive-life.js) */
    if(b.home){
      if(b.spitting&&G.time-(b.spitT||0)>SPIT.fly+1) b.spitting=false;   /* a glob lost on a reload */
      if(!b.spored){ hiveSpit(b); continue; }
      if(!b.guarded){ b.claim+=dt/B.infect; if(G.vis[Math.floor(b.y/TILE)*G.map.w+Math.floor(b.x/TILE)]) SFX.play('infect',b.x,b.y);
        if(b.claim>=1){ bodyTurned(b); continue; } }
      else b.claim=Math.max(0,b.claim-dt/B.infect);   /* a soldier stands by it: the threads let go, slowly */
      continue; }
    b.claim=0;
    if(G.side==='swarm'&&G.swarm.cfg.manualHaul&&!b.ordered) continue;   /* swarm.manualHaul (the training): a body only goes home once you gave the order (H) */
    /* lying right at the foot of a hive already (a soldier fell next to it), or on the creep of a wall tunnel: the nest takes it at once.
       Anywhere else on the creep it is carried on, up to the hive itself. */
    if(!b.carrier){ const h=nearestOf(b,isNest); if(h&&(h.type==='hive'?gapTo(b,h)<TILE*1.2&&!b.pulling&&roomAt(b,h):(creepAt(b.x,b.y)>CREEP.at||dist(b,h)<((h.creepR||2)+1.5)*TILE)&&dist(b,h)<((h.creepR||2)+1.5)*TILE)){ bodyHome(b,h,null); continue; } }
    /* on the hypha of a hive, but not by the hive (or no room where it lies): threads drag it slowly to a spot of its own (Dec 2026) */
    if(!b.carrier){ const h=pullHive(b); if(h) bodyPull(b,h,dt); else b.pulling=false; if(b.dead||b.home) continue; } else b.pulling=false;
    /* now and then the body calls the nearest free Swarm units: one to carry it home, a few to guard it */
    b.seekT=(b.seekT||0)-dt; if(b.seekT>0) continue; b.seekT=1;
    if(!nests().length) continue;   /* no nest left to bring it to (Dec 2026): it calls nobody, no guards either */
    const mine=G.ents.filter(e=>!e.dead&&e.claim===b), R=B.seek*TILE*(G.side==='swarm'?1.8:1);
    /* nobody came for it: the nearest nest sends a Crawler, however far away it lies (one at a time) */
    if(G.side!=='swarm'&&!b.carrier&&!mine.length){ b.lonely=(b.lonely||0)+1;
      if(b.lonely>=B.fetch&&nests().length&&!roomLocked(b)){ b.lonely=0; const ns=nests(), h=G.swarm.cfg.fetchAny?ns[(G.swarm.fetchN=(G.swarm.fetchN||0)+1)%ns.length]:nearestOf(b,isNest), u=h&&spawnNearBuilding('crawler','swarm',h,b); if(u){ u.role='hunt'; u.claim=b; u.claimMode='haul'; } } }   /* swarm.fetchAny (Needle and Thread): the nests take turns, not always the nearest */
    else b.lonely=0;
    if(nests().length&&!b.carrier&&!mine.some(e=>e.claimMode==='haul')){ const u=nearestOf(b,e=>bodyFree(e)&&e.role!=='guard'&&!lockedAway(e,b)); if(u&&dist(u,b)<R){ u.claim=b; u.claimMode='haul'; u.target=null; } }
    if(mine.filter(e=>e.claimMode==='guard').length<B.escorts){ const u=nearestOf(b,e=>bodyFree(e)&&e.role!=='guard'&&!lockedAway(e,b)); if(u&&dist(u,b)<R){ u.claim=b; u.claimMode='guard'; } } } }
/* a Swarm unit with a job at a body. Returns true while it is busy (swarmThink then leaves it alone). */
function claimThink(u,dt){ const b=u.claim; if(!b) return false;
  if(b.dead||(b.home&&u.claimMode!=='guard')){ u.claim=null; u.claimMode=null; u.haul=null; u.order=null; broodStay(u); return false; }   /* your own brood waits there, it does not go hunting */
  if(u.tunnel) return true;   /* digging through the rock with it */
  if(!u.haul&&lockedAway(u,b)){ u.claim=null; u.claimMode=null; u.order=null; u.path=null; broodStay(u); return false; }   /* the doors fell shut round it (10d-doors.js) */
  if(!nests().length){ if(u.haul) dropBody(b); u.claim=null; u.claimMode=null; u.order=null; u.path=null; u.think=0; broodStay(u); return false; }   /* the last nest is gone (Dec 2026): leave the body and go for the soldiers; your own brood waits where it stands */
  const d=Math.hypot(u.x-b.x,u.y-b.y), goBody=()=>{ if(!u.order||u.order.type!=='move'||Math.hypot(u.order.x-b.x,u.order.y-b.y)>TILE){ u.order={type:'move',x:b.x,y:b.y}; setPath(u,b.x,b.y); } };
  const fightFor=()=>{ if(!u.order||u.order.type!=='amove'||Math.hypot(u.order.x-b.x,u.order.y-b.y)>TILE){ u.order={type:'amove',x:b.x,y:b.y}; setPath(u,b.x,b.y); } };
  if(u.claimMode==='guard'){   /* stay close and fight whatever comes for it */
    if(b.home&&b.claim<=0&&!b.guarded&&Math.random()<dt*0.05){ u.claim=null; u.claimMode=null; broodStay(u); return false; }   /* safe at home: drift back to other work */
    if(!u.order||u.order.type!=='guard'||Math.hypot(u.order.x-b.x,u.order.y-b.y)>1.5*TILE){ u.order={type:'guard',x:b.x,y:b.y,wait:rand(1,3)}; if(d>2*TILE) setPath(u,b.x,b.y); }
    return true; }
  /* haul: carry it home, right up to the hive, and lay it at its foot */
  if(b.carrier===u){ const h=nearestOf(u,isNest);   /* the nearest hive, or a shaft with creep */
    if(!h){ dropBody(b); return true; }
    const at=u.order&&u.order.type==='move'&&Math.hypot(u.x-u.order.x,u.y-u.order.y)<TILE*0.6;   /* reached the spot by the hive */
    const spot=h.type==='hive'?spotFor(b,h,u):null;   /* Dec 2026: its own spot by the hive, with room round it (bodySpot) */
    if((h.type==='hive'&&(spot?Math.hypot(u.x-spot.x,u.y-spot.y)<TILE*0.6||(at&&Math.hypot(u.order.x-spot.x,u.order.y-spot.y)<TILE*0.6):gapTo(u,h)<TILE*0.9||(at&&gapTo(u,h)<TILE*1.6)))||(h.type!=='hive'&&dist(u,h)<((h.creepR||2)+1.5)*TILE)){ bodyHome(b,h,u); return false; }   /* a tunnel takes it anywhere on or at the edge of its creep */
    if(!u.order||u.order.type!=='move'||(spot&&Math.hypot(u.order.x-spot.x,u.order.y-spot.y)>TILE*0.6)){ const s=h.type==='hive'?(spot||spawnSpotToward(h,u)):creepSpot(h,u); u.order={type:'move',x:s.x,y:s.y}; setPath(u,s.x,s.y);
      if(!canReach(u,s)){ tunnelTo(u,s); if(isVisible(u)) SFX.play('land',u.x,u.y); } }   /* the way is shut: it digs down with the body */
    return true; }
  if(b.carrier){ u.claimMode='guard'; return true; }
  if(b.guarded&&d<4*TILE){ fightFor(); return true; }
  if(d<TILE*0.9){ b.carrier=u; u.haul=b; u.order=null; u.path=null; if(isVisible(u)) SFX.play('squelch',u.x,u.y); return true; }
  goBody(); return true; }
/* the walkable tile next to a building, on the side facing `from` */
function spawnSpotToward(b,from){ const s=b.size; let best=null, bd=Infinity;
  for(let y=b.ty-1;y<=b.ty+s;y++) for(let x=b.tx-1;x<=b.tx+s;x++){ if(x>=b.tx&&x<b.tx+s&&y>=b.ty&&y<b.ty+s) continue; if(!walkableT(x,y)) continue;
    const px=(x+.5)*TILE, py=(y+.5)*TILE, d=Math.hypot(px-from.x,py-from.y); if(d<bd){ bd=d; best={x:px,y:py}; } }
  return best||{x:b.x,y:b.y}; }
/* taut pale threads from the hypha ahead of the body to the body itself, green where they come out of the ground */
function drawBodyPull(b,now){ const a=b.pullA||0, cx=Math.cos(a), cy=Math.sin(a), nx=-cy, ny=cx;
  for(let i=0;i<5;i++){ const q=creepNoise(i,b.id), lat=(i-2)*4, reach=16+q*10, wob=Math.sin(now/180+i*1.7)*1.5;
    const ax=b.x+cx*reach+nx*(lat*1.6+wob), ay=b.y+cy*reach*0.6+ny*(lat*0.8)+2, bx=b.x+cx*4+nx*lat, by=b.y-2+ny*lat*0.5;
    const g=ctx.createLinearGradient(ax,ay,bx,by); g.addColorStop(0,'rgba(166,255,74,.9)'); g.addColorStop(1,'rgba(214,203,226,.85)');
    ctx.strokeStyle=g; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(ax,ay); ctx.lineTo(bx,by); ctx.stroke();
    ctx.fillStyle='rgba(166,255,74,.7)'; ctx.fillRect(Math.round(ax)-1,Math.round(ay)-1,2,2); } }
function drawBody(b,now){ const sp=SPR[b.sprite]; if(!sp) return; const s=2, w=sp.w*s, h=sp.h*s, c=b.claim||0;
  /* being turned: it twitches, and the green spreads through it */
  const tw=c>0?Math.sin(now/(40+Math.random()*30))*0.12*c+(Math.random()<0.08*c?rand(-0.3,0.3):0):0;
  /* a dark pool under the body, so it stands out against the ground */
  const fade=Math.min(1,b.t/4); ctx.save(); ctx.globalAlpha=0.7*fade; ctx.fillStyle='#4e0b0b'; ctx.beginPath(); ctx.ellipse(Math.round(b.x),Math.round(b.y+1),w*0.42,h*0.16,0,0,Math.PI*2); ctx.fill(); ctx.restore();
  const sink=Math.max(0,(c-SPIT.crawl)/(1-SPIT.crawl))*4;   /* pulled under: it sinks a little */
  ctx.save(); ctx.translate(Math.round(b.x+(c>0?rand(-1,1)*c*2:0)),Math.round(b.y-2+sink)); ctx.rotate((b.fauna?Math.PI:b.face>0?-Math.PI/2:Math.PI/2)+tw);   /* a soldier on his side, a grazer on its back */ ctx.globalAlpha=Math.min(1,0.9*fade+0.05+0.4*c);
  /* their own uniform colours, a little duller (greener while it is being infected) */
  ctx.filter=c>0?`saturate(${0.6*(1-c)}) brightness(${0.8+0.15*c}) hue-rotate(${Math.round(60*c)}deg)`:'saturate(.65) brightness(.92) contrast(1.1)'; ctx.drawImage(b.face>0?sp.img:sp.flip,-w/2,-h/2,w,h); ctx.filter='none';
  ctx.restore(); ctx.globalAlpha=1;
  if(b.spored||c>0) drawBodyTurn(b,w,h,now);
  if(b.pulling) drawBodyPull(b,now);   /* threads out of the hypha drag it to the hive (Dec 2026) */   /* spores, threads, the mound it sinks under (25-hive-life.js) */
  if(b.claim>0){ ctx.strokeStyle='#a6ff4a'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(b.x,b.y-2,12,-Math.PI/2,-Math.PI/2+Math.PI*2*b.claim); ctx.stroke(); }
  if(b.burn>0){ ctx.strokeStyle='#ff8a2a'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(b.x,b.y-2,15,-Math.PI/2,-Math.PI/2+Math.PI*2*b.burn); ctx.stroke(); } }
