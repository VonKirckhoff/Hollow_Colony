'use strict';
/* ---------- 2p. rendering ---------- */
const cv=$('#game'), ctx=cv.getContext('2d');
const mm=$('#minimap'), mctx=mm.getContext('2d');
function resize(){
  ui.dpr=Math.min(2,window.devicePixelRatio||1); ui.vw=innerWidth; ui.vh=innerHeight;
  cv.width=Math.round(ui.vw*ui.dpr); cv.height=Math.round(ui.vh*ui.dpr);
  ui.hudH = $('#hud').hidden ? 0 : $('#bottom').getBoundingClientRect().height;
  if(G) sizeMinimap();
}
function sizeMinimap(){ const wrap=$('#minimap-wrap').getBoundingClientRect(); const box=Math.max(60,Math.min(wrap.width,wrap.height)-6);
  const s=Math.min(box/G.map.w,box/G.map.h); mm.width=mm.height=Math.floor(box); mm.style.width=mm.style.height=mm.width+'px'; G.mmScale=s; }
/* The minimap turns along with the 3D camera (Dec 2026): what is up on the screen is up on the minimap, and on the motion tracker and
   Hive Sense. viewTurn() = how far (radians, 0 in 2D); mmView() = where the map lies in the square canvas: shrunk just enough to keep every
   corner in view (full size at each quarter turn); mmTo: map px → canvas px, mmFrom: canvas px → map px. */
function viewTurn(){ const a=(typeof v3Active==='function'&&v3Active())?(V3.yawR||0):0, q=Math.round(a/(Math.PI/2))*Math.PI/2; return Math.abs(a-q)<0.004?q:a; }   /* the last bit of a quarter turn snaps, so the map lies sharp */
function mmView(){ const a=viewTurn(), c=Math.cos(a), n=Math.sin(a), w=G.map.w, h=G.map.h, bw=w*Math.abs(c)+h*Math.abs(n), bh=w*Math.abs(n)+h*Math.abs(c);
  const s=Math.min(mm.width/bw,mm.height/bh); return { a, c, n, s, cx:mm.width/2, cy:mm.height/2, hw:bw*s/2, hh:bh*s/2 }; }
function mmTo(v,x,y){ const dx=(x/TILE-G.map.w/2)*v.s, dy=(y/TILE-G.map.h/2)*v.s; return { x:v.cx+dx*v.c-dy*v.n, y:v.cy+dx*v.n+dy*v.c }; }
function mmFrom(v,px,py){ const dx=(px-v.cx)/v.s, dy=(py-v.cy)/v.s; return { x:(dx*v.c+dy*v.n+G.map.w/2)*TILE, y:(-dx*v.n+dy*v.c+G.map.h/2)*TILE }; }
/* Camera height: + and − (numpad too) raise or lower the camera, 0 puts it back; remembered in hc-zoom (2D) and hc-dist3d (3D).
   In 2D the map is drawn at scale ui.zoom (1 = normal, below 1 = higher up, more map, smaller units). G.cam stays the top-left
   corner in map pixels; viewW/viewH/viewPlayH are how much map the screen shows. In 3D the camera distance (VIEW3D.dist) does it. */
const ZOOM2D = { min:0.5, max:1.5, step:1.15 };
ui.zoom=store.get('hc-zoom',1);
function zoom2(){ return (typeof v3Active==='function'&&v3Active())?1:clamp(ui.zoom||1,ZOOM2D.min,ZOOM2D.max); }
function viewW(){ return ui.vw/zoom2(); }
function viewH(){ return ui.vh/zoom2(); }
function viewPlayH(){ return (ui.vh-ui.hudH)/zoom2(); }   /* the part above the HUD */
function viewCenter(){ return { x:G.cam.x+viewW()/2, y:G.cam.y+viewPlayH()/2 }; }
function centerOn(x,y){ G.cam.x=x-viewW()/2; G.cam.y=y-viewPlayH()/2; clampCam(); }
function clampCam(){ const W=G.map.w*TILE, H=G.map.h*TILE, vw=viewW(), vh=viewPlayH();
  G.cam.x=W+80<=vw?(W-vw)/2:clamp(G.cam.x,-40,W-vw+40); G.cam.y=H+80<=vh?(H-vh)/2:clamp(G.cam.y,-60,Math.max(-60,H-vh+20)); }   /* a map smaller than the view sits in the middle */
function drawShadow(x,y,rx,ry){ ctx.fillStyle='rgba(0,0,0,.38)'; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); }

function render(now){
  ctx.setTransform(ui.dpr,0,0,ui.dpr,0,0); ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='#07080c'; ctx.fillRect(0,0,ui.vw,ui.vh);
  if(ui.mode==='menu'||!G){ renderMenuBg(now); return; }
  const sh=shakeAmt()*10, cam={x:Math.round(G.cam.x+(sh?rand(-sh,sh):0)),y:Math.round(G.cam.y+(sh?rand(-sh,sh):0))}, m=G.map;
  drawStars(cam);
  const Z=zoom2(); ctx.save(); ctx.scale(Z,Z);   /* the map at the chosen camera height */
  const gr=m.ground2d||m.ground; ctx.drawImage(gr,0,0,gr.width,gr.height,-cam.x,-cam.y,m.w*TILE,m.h*TILE);   /* with the pipes and walls painted on (03-maps.js) */
  ctx.save(); ctx.translate(-cam.x,-cam.y);
  const vx0=cam.x-64, vy0=cam.y-64, vx1=cam.x+viewW()+64, vy1=cam.y+viewH()+64;
  const inView=e=>{ const q=e.type==='wreck'?200:0; return e.x>vx0-q&&e.x<vx1+q&&e.y>vy0-q&&e.y<vy1+q; };   /* the wreck is big (drawWreck2D) */
  drawVolatiles(vx0,vy0,vx1,vy1);   /* fuel drums and gas bottles that still stand (10c-volatile.js) */
  drawDoors(now,vx0,vy0,vx1,vy1);   /* 10d-doors.js */
  if(m.struct) structFx2D(ctx,m,now,TILE);   /* vapour over broken pipes and torn gas tanks (_structures.js) */
  drawCreep(now,vx0,vy0,vx1,vy1); drawWallMycel(now,vx0,vy0,vx1,vy1); drawCreepLife(now,vx0,vy0,vx1,vy1);   /* the living carpet around the hives */
  drawAnim4Ground();   /* scorched hypha, acid puddles, a dead hive's veins, creeping tendrils, shock rings (25c-animations4.js) */
  // decals
  for(const d of G.decals){ if(inView(d)) drawDecal(d,false); }
  drawRelief2D(now);   /* the pools: rings, stars, glowing spots (07b-relief.js) */
  drawRelicGround();   /* a rover's tracks and the prints round it (29-relics.js) */
  drawPools(now); drawAcidBlood(now); drawDrags(); drawPrints(); drawFires(now); drawGlints(now,vx0,vy0,vx1,vy1);
  for(const e of G.ents){ if(e.dead||!e.def||!e.def.ground||!inView(e)||(e.under&&!e.heir)) continue; if(e.wall){ drawTunnel(e,now); continue; }   /* a Swarm tunnel in the map wall */ if(e.def.mend){ drawMendSite(e,now); continue; } const a=ARTC[e.def.art]; ctx.globalAlpha=0.9; ctx.drawImage(a,e.tx*TILE,e.ty*TILE,e.size*TILE,e.size*TILE); ctx.globalAlpha=1;
    if(e.def.capture){ const r=e.size*TILE*0.62, col=e.state==='contested'?'#ff9a3c':e.owned?'#5fe3b0':e.state==='theirs'?'#ff5a4f':'#ffb347';
      ctx.lineWidth=4; ctx.strokeStyle='rgba(0,0,0,.6)'; ctx.beginPath(); ctx.arc(e.x,e.y,r,0,Math.PI*2); ctx.stroke();
      ctx.strokeStyle=col; ctx.beginPath(); ctx.arc(e.x,e.y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(e.cap||0)); ctx.stroke();
      if(e.label){ ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(e.label.toUpperCase(),e.x+1,e.y+r+15); ctx.fillStyle=col; ctx.fillText(e.label.toUpperCase(),e.x,e.y+r+14); } }
    if(e.flight){ ctx.strokeStyle=`rgba(255,179,71,${0.4+0.4*Math.sin(now/150)})`; ctx.lineWidth=2; ctx.strokeRect(e.tx*TILE+2,e.ty*TILE+2,e.size*TILE-4,e.size*TILE-4); } }
  drawBeaconRings(now,true);   /* 10b-beacons.js */
  // relay site hints during placement
  if(ui.placing && BUILDINGS[ui.placing.type].needsSite){ for(const s of relaySites()){ ctx.strokeStyle='rgba(255,179,71,.65)'; ctx.setLineDash([4,4]); ctx.strokeRect(s.x*TILE+2,s.y*TILE+2,TILE*2-4,TILE*2-4); ctx.setLineDash([]); } }
  // rally
  for(const e of G.sel){ if(e.kind==='building'&&e.rally){ ctx.strokeStyle='rgba(95,227,176,.5)'; ctx.setLineDash([3,5]); ctx.beginPath(); ctx.moveTo(e.x,e.y); ctx.lineTo(e.rally.x,e.rally.y); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle='#5fe3b0'; ctx.fillRect(e.rally.x-1,e.rally.y-14,2,14); ctx.fillRect(e.rally.x+1,e.rally.y-14,7,5); } }
  // visible entities
  const list=[], shimmer=[]; for(const e of G.ents){ if(e.dead||e.hidden||!inView(e)) continue;   /* hidden: tunnelling through the rock */
    if(e.kind==='body'&&e.carrier){ if(isVisible(e.carrier)) list.push(e); continue; }   /* a body being dragged off is seen only with its carrier */
    if(e.kind==='crate'||e.kind==='body'){ if(G.seen[Math.floor(e.y/TILE)*m.w+Math.floor(e.x/TILE)]) list.push(e); continue; }
    if(e.faction===G.side||e.type==='beacon'){ list.push(e); continue; }
    if(e.kind==='building' && e.type!=='cocoon'){ if(G.seen[Math.floor(e.y/TILE)*m.w+Math.floor(e.x/TILE)]) list.push(e); continue; }
    if(isVisible(e)) list.push(e); else if(e.def&&e.def.cloak&&!e.retreating&&G.vis[Math.floor(e.y/TILE)*m.w+Math.floor(e.x/TILE)]) shimmer.push(e); }
  for(let i=list.length-1;i>=0;i--) if(list[i].def&&list[i].def.ground) list.splice(i,1);
  const depth=e=>e.type==='wreck'?-1e9:e.kind==='building'?e.y+e.r*0.6:e.y; list.sort((a,b)=>depth(a)-depth(b));   /* the wreck lies flat in the ground: under everyone */
  // selection rings
  for(const e of G.sel){ if(!e.dead&&e.def&&e.def.ground){ ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=2; ctx.strokeRect(e.tx*TILE,e.ty*TILE,e.size*TILE,e.size*TILE); continue; }
    if(e.dead||!list.includes(e)) continue; ctx.strokeStyle=e.faction===G.side?'#5fe3b0':'#ff5a4f'; ctx.lineWidth=2;
    ctx.beginPath(); if(e.kind==='building') ctx.ellipse(e.x,e.y+e.r*0.35,e.r*1.1,e.r*0.75,0,0,Math.PI*2); else ctx.ellipse(e.x,e.y+4+reliefDy(e),e.r+4,(e.r+4)*0.55,0,0,Math.PI*2); ctx.stroke(); }
  const drawOne=e=>{ if(e.kind==='unit'){ if(!e.ospTunnel){ if(e.faction==='wild') drawGrazer(e); else drawUnit(e); } } else if(e.kind==='building') drawBuilding(e,now); else if(e.kind==='body') drawBody(e,now); else if(e.rogue) drawRogueCrate(e,now); else if(e.relic) drawRelic(e,now); else if(e.oldEgg) drawOldEgg(e,now); else if(e.supply) drawSupply(e,now); else if(e.kit) drawKit(e,now); else if(e.flarePack) drawFlarePack(e,now); else ctx.drawImage(ARTC.crate,Math.round(e.x-12),Math.round(e.y-10+Math.sin(now/300+e.id)*1.5),24,20); };
  for(const e of list) if(G.map.relief) reliefDraw(e,()=>drawOne(e)); else drawOne(e);   /* up on slab rock, down in a pool */
  for(const e of shimmer){ const sp=SPR[e.def.sprite], s=2; ctx.globalAlpha=0.1+0.08*Math.sin(now/90+e.id); ctx.drawImage(e.face>0?sp.flash:sp.flashFlip,Math.round(e.x-sp.w+Math.sin(now/60)*2),Math.round(e.y-sp.h*s+4),sp.w*s,sp.h*s); ctx.globalAlpha=1; }
  // heal beams
  for(const e of list){ if(e.beam&&!e.beam.dead){ ctx.strokeStyle='rgba(120,255,190,.75)'; ctx.lineWidth=2; ctx.setLineDash([2,3]); ctx.lineDashOffset=-now/40; ctx.beginPath(); ctx.moveTo(e.x+e.face*4,e.y-12); ctx.lineTo(e.beam.x,e.beam.y-10); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle='#9fffd0'; ctx.fillRect(e.beam.x-1,e.beam.y-22-((now/120)%8),2,2); } }
  // shots & fx
  for(const s of G.shots){ if(s.t<0) continue; const t=s.t/s.dur; if(s.k==='plasma'){ const x=s.sx+(s.tx-s.sx)*t, y=s.sy+(s.ty-s.sy)*t; ctx.fillStyle='#1a8fa0'; ctx.fillRect(Math.round(x)-4,Math.round(y)-4,8,8); ctx.fillStyle='#d8feff'; ctx.fillRect(Math.round(x)-2,Math.round(y)-2,4,4); continue; }
    if(s.k==='grenade'){ drawGrenade(s,t); continue; }   /* it spins; its shadow shows where it lands */
    if(s.k==='sporelob'){ const x=s.sx+(s.tx-s.sx)*t, y=s.sy+(s.ty-s.sy)*t-Math.sin(t*Math.PI)*50;   /* a hive spits spores on a body: a green glob with a trail of spores */
      for(let i=1;i<5;i++){ const q=Math.max(0,t-i*0.05), qx=s.sx+(s.tx-s.sx)*q, qy=s.sy+(s.ty-s.sy)*q-Math.sin(q*Math.PI)*50; ctx.globalAlpha=0.5-i*0.1; ctx.fillStyle=i%2?'#cfe8a8':'#a6ff4a'; ctx.fillRect(Math.round(qx)-1,Math.round(qy)-1,2,2); }
      ctx.globalAlpha=1; ctx.fillStyle='#4fae22'; ctx.fillRect(Math.round(x)-3,Math.round(y)-3,6,6); ctx.fillStyle='#a6ff4a'; ctx.fillRect(Math.round(x)-2,Math.round(y)-2,4,4); continue; }
    if(s.k==='egglob'||s.k==='broodlob'){ const x=s.sx+(s.tx-s.sx)*t, y=s.sy+(s.ty-s.sy)*t-Math.sin(t*Math.PI)*70; ctx.drawImage(ARTC.egg,Math.round(x)-6,Math.round(y)-7,12,14); continue; }
    const x=s.sx+(s.tx-s.sx)*t, y=s.sy+(s.ty-s.sy)*t-Math.sin(t*Math.PI)*40; ctx.fillStyle='#4fae22'; ctx.fillRect(Math.round(x)-3,Math.round(y)-3,6,6); ctx.fillStyle='#a6ff4a'; ctx.fillRect(Math.round(x)-2,Math.round(y)-2,3,3); }
  ospreyDrawCharges(); drawFx(); drawLamps(); drawRelicLights(now); drawPepperLamp(); drawPetGifts(now); drawFlares(now); if(G.side==='swarm'){ drawSwarmOrders(now); }
  // light from running generators
  ctx.globalCompositeOperation='lighter';
  for(const e of G.ents){ if(e.dead||!e.def||!e.def.generator||!e.powered) continue; const R=e.def.light*TILE*0.9, fl=0.9+0.1*Math.sin(now/90+e.id);
    const g=ctx.createRadialGradient(e.x,e.y,8,e.x,e.y,R); g.addColorStop(0,`rgba(255,214,120,${0.22*fl})`); g.addColorStop(0.5,`rgba(255,190,90,${0.08*fl})`); g.addColorStop(1,'rgba(255,180,80,0)');
    ctx.fillStyle=g; ctx.fillRect(e.x-R,e.y-R,R*2,R*2); }
  drawTownLights(now,vx0,vy0,vx1,vy1);   /* street lamps, windows and door lamps (10d-doors.js) */
  ctx.globalCompositeOperation='source-over';
  // fog
  paintFog(); ctx.imageSmoothingEnabled=true; ctx.drawImage(fogCanvas,0,0,m.w,m.h,0,0,m.w*TILE,m.h*TILE); ctx.imageSmoothingEnabled=false;
  drawBeaconNet(now);   /* the beams between the beacons (10b-beacons.js) */
  drawRelicGlimmer(now);   /* a rover's lamp seen from afar in the dark (29-relics.js) */
  drawProxPings();   /* tracker pings of enemies in the dark close to what you see (22-squad-life.js) */
  drawFlaresAir(now); drawFlareAim(now);   /* a burning flare in the hand or in the air, and its arc while aiming (22-squad-life.js) */
  // bars
  for(const e of list){ if(e.kind==='crate'||e.kind==='body'||e.ospTunnel) continue; const crew=e.crew&&e.vet&&isRogue(), show=G.sel.includes(e)||e.hp<e.maxHp||(e.kind==='building'&&!e.built)||(crew&&e.vet.taint>=15); if(!show) continue;
    const w=e.kind==='building'?e.size*TILE*0.8:24, x=Math.round(e.x-w/2), y=Math.round(e.kind==='building'?e.y-e.size*TILE/2-8:e.y-(SPR[e.def.sprite].h*(e.def.scale||2))-6+reliefDy(e));
    ctx.fillStyle='#000'; ctx.fillRect(x-1,y-1,w+2,5); ctx.fillStyle='#3a1512'; ctx.fillRect(x,y,w,3);
    const f=clamp(e.hp/e.maxHp,0,1); ctx.fillStyle=e.faction!==G.side?'#ff5a4f':hpColor(f); ctx.fillRect(x,y,Math.round(w*f),3);
    if(e.kind==='building'&&!e.built){ ctx.fillStyle='#000'; ctx.fillRect(x-1,y+4,w+2,4); ctx.fillStyle='#ffb347'; ctx.fillRect(x,y+5,Math.round(w*e.progress),2); }
    if(e.type==='cocoon'){ ctx.fillStyle='#a6ff4a'; ctx.fillRect(x,y+4,Math.round(w*(1-e.hatchT/(e.hatchMax||BUILDINGS.cocoon.hatch))),2); }
    if(crew) drawTaintBar(e,x,y,w,now); if(e.osprey) ospreyBarMark(e,x,y,w); }   /* Rogue: the taint bar, and the warning when he is about to snap */
  // status labels of mission objects (generators, charges)
  ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center';
  for(const e of G.ents){ if(e.dead||!e.status||!inView(e)) continue; if(e.faction!==G.side&&!isVisible(e)) continue;
    const z=e.status.size||10, y=(e.kind==='building'?e.y+e.size*TILE/2+14:e.y-34)+(z-10); ctx.font=z+'px Silkscreen, monospace'; ctx.fillStyle='#000'; ctx.fillText(e.status.txt,e.x+1,y+1); ctx.fillStyle=e.status.col; ctx.fillText(e.status.txt,e.x,y); }
  ctx.font='10px Silkscreen, monospace';
  drawBarks();
  for(const p of G.pings){ const r=10+p.t*28; ctx.strokeStyle=p.col; ctx.globalAlpha=Math.max(0,1-p.t/3); ctx.lineWidth=2; ctx.strokeRect(p.x-r,p.y-r,r*2,r*2); ctx.globalAlpha=1; }
  drawFlyover(now); drawShips(now);
  drawPlacement();
  for(const z of G.rings||[]) drawRing(z,now);   /* zones a mission draws on the ground (G.rings: {x,y,r,col,label}) */
  for(const mk of G.markers){ const bob=Math.sin(now/250)*3, y=mk.y-30+bob;
    const mc=mk.col||'#ffb347'; ctx.strokeStyle=mc; ctx.lineWidth=2; ctx.globalAlpha=0.6+0.4*Math.sin(now/250); ctx.strokeRect(mk.x-TILE*1.5,mk.y-TILE*1.5,TILE*3,TILE*3); ctx.globalAlpha=1;
    ctx.fillStyle='#0a0b10'; ctx.beginPath(); ctx.moveTo(mk.x,y-11); ctx.lineTo(mk.x+11,y); ctx.lineTo(mk.x,y+11); ctx.lineTo(mk.x-11,y); ctx.fill();
    ctx.fillStyle=mc; ctx.beginPath(); ctx.moveTo(mk.x,y-8); ctx.lineTo(mk.x+8,y); ctx.lineTo(mk.x,y+8); ctx.lineTo(mk.x-8,y); ctx.fill();
    ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(mk.label.toUpperCase(),mk.x+1,y-15); ctx.fillStyle='#ffe2a8'; ctx.fillText(mk.label.toUpperCase(),mk.x,y-16); }
  ctx.restore(); ctx.restore();
  // arrows at the screen edge pointing to off-screen markers
  const top=48, bottom=ui.vh-ui.hudH-12;
  for(const mk of G.markers){ const sx=(mk.x-cam.x)*Z, sy=(mk.y-cam.y)*Z; if(sx>0&&sx<ui.vw&&sy>top&&sy<bottom) continue;
    const cx=ui.vw/2, cy=(top+bottom)/2, a=Math.atan2(sy-cy,sx-cx);
    const k=Math.min((ui.vw/2-30)/Math.abs(Math.cos(a)||1e-6),((bottom-top)/2-30)/Math.abs(Math.sin(a)||1e-6));
    const ax=cx+Math.cos(a)*k, ay=cy+Math.sin(a)*k;
    ctx.save(); ctx.translate(ax,ay); ctx.rotate(a); ctx.fillStyle='#0a0b10'; ctx.beginPath(); ctx.moveTo(16,0); ctx.lineTo(-10,-12); ctx.lineTo(-10,12); ctx.fill();
    ctx.fillStyle=mk.col||'#ffb347'; ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-7,9); ctx.fill(); ctx.restore();
    const lx=clamp(ax-Math.cos(a)*34,50,ui.vw-50), ly=clamp(ay-Math.sin(a)*24,top+14,bottom-6);
    ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(mk.label.toUpperCase(),lx+1,ly+1); ctx.fillStyle='#ffe2a8'; ctx.fillText(mk.label.toUpperCase(),lx,ly); }
  if(ui.rdrag && Math.hypot(ui.rdrag.x1-ui.rdrag.x0,ui.rdrag.y1-ui.rdrag.y0)>18) drawFacingPreview(ui.rdrag);
  if(ui.drag && ui.drag.box){ const d=ui.drag; ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=1; ctx.fillStyle='rgba(95,227,176,.08)'; const x=Math.min(d.x0,d.x1), y=Math.min(d.y0,d.y1), w=Math.abs(d.x1-d.x0), h=Math.abs(d.y1-d.y0); ctx.fillRect(x,y,w,h); ctx.strokeRect(x+.5,y+.5,w,h); }
  // vignette
  const g=ctx.createRadialGradient(ui.vw/2,ui.vh/2,Math.min(ui.vw,ui.vh)*0.4,ui.vw/2,ui.vh/2,Math.max(ui.vw,ui.vh)*0.75); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.45)'); ctx.fillStyle=g; ctx.fillRect(0,0,ui.vw,ui.vh);
  drawHurtEdge(); drawSlowVignette(); drawTracker(now);
  if(G.paused&&!G.over&&$('#s-settings').hidden){ ctx.fillStyle='rgba(0,0,0,.35)'; ctx.fillRect(0,0,ui.vw,ui.vh); }
}
function drawStars(cam){ ctx.fillStyle='#2a2d3a'; for(let i=0;i<70;i++){ const x=((hash2(i,1,9)*ui.vw*2-cam.x*0.05)%ui.vw+ui.vw)%ui.vw, y=((hash2(i,2,9)*ui.vh*2-cam.y*0.05)%ui.vh+ui.vh)%ui.vh; ctx.fillRect(x|0,y|0,1+(i%3===0),1); } }
/* the Seedling's octopus tentacles (2D, the Intel picture and the 3D model): eight from under the pod, thick at the pod and thin
   at the tip, an S-bend down to the ground and a tip that curls up. Walking they ripple one after another round the pod, a wave
   running from root to tip, each lifting off and setting down in turn; standing still they drift slowly and the tips feel the
   ground. Taking root (F) they spread wider and nearly still.
   TENTACLES: n tentacles in 2D · reach 2D length in px at scale 2 · lift px the pod floats above the ground in 2D · walk / idle
   wave speed · wave how far a tentacle swings · curl how hard the tip rolls up · ripple delay from one tentacle to the next. */
const TENTACLES = { n:8, reach:14, lift:6, walk:9, idle:1.4, wave:0.45, curl:0.9, ripple:0.8 };
function drawTentacles(c,cx,cy,gy,sc,t,mv,front,seed=0,rooting=false){ const T=TENTACLES, n=T.n, segs=7, sp=rooting?0.4:mv?T.walk:T.idle;
  const K='#0a0b10', B='#45304f', P='#7a5a8e';
  for(let i=0;i<n;i++){ const a=(i+0.5)/n*Math.PI*2; if((Math.sin(a)>0)!==front) continue;
    const ph=t*sp-i*T.ripple+seed, dir=i%2?1:-1, L=T.reach*sc/segs*(rooting?1.25:1), pts=[]; let h=a, x=cx, fy=0;
    for(let k=0;k<=segs;k++){ const f=k/segs, up=(gy-cy)*(1-f)*(1-f)+(mv?Math.max(0,Math.sin(ph-f*2))*2.5*sc*Math.sin(Math.PI*f):0);
      pts.push([x,gy+fy-up,f]);
      h+=T.wave*(rooting?0.2:1)*0.5*Math.sin(ph-k*0.9)+(k>=segs-2?dir*T.curl*(0.7+0.3*Math.sin(ph*0.7)):0);
      x+=Math.cos(h)*L*(1-0.3*f); fy+=Math.sin(h)*L*(1-0.3*f)*0.45; }   /* the ground lies flat: depth is squashed */
    for(const pass of [0,1]) for(let k=0;k<segs;k++) for(let j=0;j<3;j++){ const A=pts[k], Bp=pts[k+1], q=j/3, f=(k+q)/segs,
        px=A[0]+(Bp[0]-A[0])*q, py=A[1]+(Bp[1]-A[1])*q, sz=Math.max(1,Math.round((3-2*f)*sc));
      if(pass===0){ c.fillStyle=K; c.fillRect(Math.round(px-sz/2)-1,Math.round(py-sz/2)-1,sz+2,sz+2); }
      else { c.fillStyle=f>0.72?P:B; c.fillRect(Math.round(px-sz/2),Math.round(py-sz/2),sz,sz); } } } }
function seedTentacles(u,x,y,s,w,front){ drawTentacles(ctx,x+(u.face>0?6.5*s:w-6.5*s),y+7*s,u.y+3,s/2,performance.now()/1000,u.moving&&u.rootT==null,front,u.id,u.rootT!=null); }
function drawUnit(u){
  const sp=SPR[u.sprite||u.def.sprite], s=u.def.scale||2, w=sp.w*s, h=sp.h*s;
  if(u.downed){ drawDowned(u,sp,w,h,performance.now()); return; }
  if(u.stunT>0){ drawStunned(u,sp,w,h,performance.now()); return; }
  const bob = u.moving ? (Math.floor(u.anim*8)%2) : 0;
  const lunge = u.lunge>0 ? u.face*4 : 0;
  drawShadow(u.x,u.y+3,u.r*0.95,u.r*0.42);
  const air=u.leap?leapAir(u):u.hop?petLift(u):0, x=Math.round(u.x-w/2+lunge+(u.molt>0?rand(-2,2):0)), y=-Math.round(air)+(u.def.seed?Math.round(u.y+3-TENTACLES.lift*s/2-7*s-bob*s/2):Math.round(u.y-h+4-bob*s/2));   /* a Seedling floats on its tentacles; a leaping Scuttler is up in the air (LEAP) */
  const now=performance.now(), risen=u.vet&&u.vet.risen;
  if(u.leader) drawAura(u,now); if(risen) drawRisenGlow(u,now); if(u.crew){ drawTaint(u,now); drawTaintRing(u,now); drawVeil(u,now); }
  const hov=isHovered(u);
  if(hov) drawHover(u,now,w,h,sp);
  if(u.rootT!=null) drawRooting(u,now);
  if(u.carry){ const a=ARTC[BUILDINGS[u.carry.type].art]; ctx.drawImage(a,Math.round(u.x-u.face*9-9),y+2,18,18); }
  if(u.def.seed) seedTentacles(u,x,y,s,w,false);
  const vl=u.crew&&veiled(u); if(vl) ctx.globalAlpha=0.68;   /* Rogue: veiled among the brood (Among Them) */
  if(risen){ const z=risenSprite(sp); ctx.drawImage(u.face>0?z.img:z.flip,x,y,w,h); } else ctx.drawImage(u.face>0?sp.img:sp.flip,x,y,w,h);
  if(vl) ctx.globalAlpha=1;
  if(u.def.seed) seedTentacles(u,x,y,s,w,true);
  if(u.pet&&u.pet.flare&&u.pet.flare.by===u) drawPetFlare(u,x,y,w,h);
  if(u.named||u.sleep||u.bull||(u.pet&&u.pet.flower)) drawPetExtras(u,x,y,w);
  if(u.petK>0) drawPetHand(u,x,y,w,h);   /* petting (09b-pets.js) */
  if(u.leap) drawLeapClaws(u,x,y,w,h);   /* its claws open at the top of the leap */
  if(u.crew) drawTaintVeins(u,x,y,w,h,sp);   /* Rogue: the strain shows through */
  if(hov){ ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=0.35+0.15*Math.sin(now/120); ctx.drawImage(u.face>0?sp.img:sp.flip,x,y,w,h); ctx.globalAlpha=1; ctx.globalCompositeOperation='source-over'; }
  if(u.flash>0){ ctx.globalAlpha=(u.def.scale||2)>=3?0.25:0.8; ctx.drawImage(u.face>0?sp.flash:sp.flashFlip,x,y,w,h); ctx.globalAlpha=1; }
  if(u.molt>0) drawMolt(u,x,y,w,h,now);
  if(u.vet && u.vet.rank>0){ ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; const mk=RANKS[u.vet.rank].mark; ctx.fillStyle='#000'; ctx.fillText(mk,u.x+1,y-7); ctx.fillStyle=risen?'#9dff6a':u.vet.rank>=5?'#ffd23f':u.vet.rank>=3?'#ffe2a8':'#ffb347'; ctx.fillText(mk,u.x,y-8); }
  if(u.order&&u.order.type==='hold'&&G.sel.includes(u)){ ctx.fillStyle='#ffb347'; ctx.fillRect(Math.round(u.x)-3,y-6,6,2); }
  if(u.stance==='attack'&&G.sel.includes(u)){ ctx.fillStyle='#ff5a4f'; ctx.fillRect(Math.round(u.x)-3,y-6,6,2); }
  if(u.quiet&&G.sel.includes(u)){ ctx.fillStyle='#9fd3ff'; ctx.fillRect(Math.round(u.x)-3,y-10,6,2); }   /* hold fire */
  if(u.vet&&u.vet.hero){ const yy=Math.round(u.y-(SPR[u.def.sprite].h*(u.def.scale||2))-12); ctx.fillStyle='#000'; ctx.fillRect(Math.round(u.x)-3,yy-1,7,7); ctx.fillStyle='#ffd23f'; ctx.fillRect(Math.round(u.x)-1,yy,3,5); ctx.fillRect(Math.round(u.x)-2,yy+1,5,3); }
  drawIdle(u,w,h,now); if(u.chargeT>0) drawSpitCharge(u,now); if(u.burnT>0) drawBurning(u,now); if(u.acidT>0) drawAcidOn(u,now); if(u.eatT>0) drawAcidEat(u,now); if(u.glintT>0&&u.vet&&u.vet.rank>0) drawGlint(u,y); if(u.promoT>0) drawPromoAt(u.x,y-20,u);   /* a promotion: chevrons rise over him (PROMO) */
  if(u.suppressT>0 && isVisible(u)){ ctx.fillStyle='rgba(159,211,255,.85)'; for(let k=0;k<2;k++){ const yy=Math.round(u.y-30+k*4); ctx.fillRect(Math.round(u.x)-3,yy,2,2); ctx.fillRect(Math.round(u.x)+1,yy,2,2); ctx.fillRect(Math.round(u.x)-1,yy+2,2,2); } }
}
/* the crashed Osprey in 2D: its sprite holds the dropship at 1 px per art pixel turned by -0.32, so it is drawn at the 2D dropship's scale
   (2.6 × shipK2d()) and turned to the 3D wreck's heading (v3Wreck: yaw 0.4 + hash2(id,1,1) × 0.6, nose along +x) */
function drawWreck2D(b,art){ const s=2.6*shipK2d(), yaw=0.4+hash2(b.id,1,1)*0.6;
  ctx.save(); ctx.translate(b.x,b.y); ctx.rotate(-yaw); ctx.globalAlpha=0.4; ctx.fillStyle='#000'; ctx.beginPath(); ctx.ellipse(2*s,4*s,25*s,12*s,0,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1;
  ctx.rotate(0.32); ctx.drawImage(art,Math.round(-32*s),Math.round(-28*s),Math.round(art.width*s),Math.round(art.height*s)); ctx.restore(); }
function drawBuilding(b,now){
  if(b.type==='volatile') return;   /* drawVolatiles */
  const art=ARTC[b.def.art], s=2, w=art.width*s, h=art.height*s;
  let x=b.kind==='building'&&b.def.noBlock ? Math.round(b.x-w/2) : b.tx*TILE + Math.round((b.size*TILE-w)/2);
  let y=b.def.noBlock ? Math.round(b.y-h/2-4) : b.ty*TILE + Math.round((b.size*TILE-h)/2);
  if(!b.def.noBlock&&b.type!=='hive'&&b.type!=='wreck') drawShadow(b.x+4,b.y+b.size*TILE*0.32,b.size*TILE*0.5,b.size*TILE*0.22);
  if(b.type==='hive'){ const f=b.hp/b.maxHp, hurt=f<0.33?2:f<0.66?1:0;   /* hurt: roots wither, the heart slows */
    ctx.drawImage(hiveFrame((now/1000)*[1,0.75,0.5][hurt]+b.id*0.37,hurt),Math.round(b.x-w/2),Math.round(b.y-h/2-4),w,h); drawHiveWounds(b,now); drawHiveShell(b,now); }   /* the root bulb beats on its own (hiveFrame) · torn open as it is hurt (WOUNDS, 12-brood-director.js) */   /* the root bulb beats on its own (hiveFrame) */
  else if(b.type==='choirpod'){ drawChoirPod(b,art,now); }   /* Rogue, Among Them */
  else if(b.type==='cocoon'&&b.mound){ drawMound(b,now); }   /* a body pulled under (Dec 2026, 25-hive-life.js) */
  else if(b.type==='cocoon'){ let p=1+Math.sin(now/120)*0.06*(1-b.hatchT/(b.hatchMax||BUILDINGS.cocoon.hatch)+0.3), jx=0;
    if(b.husk){ drawHuskCocoon(b,now); const q=1-b.hatchT/b.hatchMax; p=1+0.05+0.14*(b.beat||0)+0.12*q; if(b.hatchT<1.5) jx=rand(-2,2); }
    const a2=b.husk?ARTC.huskcocoon:art, w2=a2.width*2, h2=a2.height*2;
    ctx.drawImage(a2,Math.round(b.x-w2*p/2+jx),Math.round(b.y-h2*p+6),Math.round(w2*p),Math.round(h2*p)); if(b.husk) drawHuskCracks(b); }
  else if(b.type==='beacon'&&b.wrecked) drawBeaconWreck(b,x,y,w,h);
  else if(b.type==='wreck'){ drawWreck2D(b,art); }   /* Dec 2026: as big as the 3D wreck and the 2D/3D dropship, on the same heading */
  else if(!b.built) drawSite(b,art,x,y,w,h,now);   /* scaffolding: it rises from the ground */
  else { const pk=b.type!=='sentry'&&b.packing>0?Math.min(1,b.packing)*0.7:0; ctx.drawImage(art,x,y+Math.round(h*pk),w,Math.round(h*(1-pk))); /* a Barricade sinks as it is folded up or taken apart */ if(b.type==='sentry') drawSentryBarrel(b,x,y,w,h); }
  drawRadar(b,now); if(b.def.generator) drawGenerator(b,now); drawScratches(b); drawDamage(b,now);   /* cracks, sparks and fire as a structure gets hurt */
  if(b.flash>0){ ctx.globalAlpha=0.35; ctx.fillStyle='#fff'; ctx.fillRect(b.x-b.r,b.y-b.r,b.r*2,b.r*2); ctx.globalAlpha=1; }
  if(!b.built){ ctx.strokeStyle='rgba(255,179,71,.8)'; ctx.setLineDash([6,4]); ctx.strokeRect(b.tx*TILE+1,b.ty*TILE+1,b.size*TILE-2,b.size*TILE-2); ctx.setLineDash([]); return; }
  if(b.def.portable && b.packing && b.packing<1 && !b.dead){ ctx.fillStyle='#000'; ctx.fillRect(b.x-12,b.y+14,24,4); ctx.fillStyle='#ffb347'; ctx.fillRect(b.x-11,b.y+15,Math.round(22*b.packing),2); }
  if(b.type==='sentry'){ const a=b.angle||0; ctx.strokeStyle='#0a0b10'; ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(b.x,b.y-4); ctx.lineTo(b.x+Math.cos(a)*15,b.y-4+Math.sin(a)*15); ctx.stroke(); ctx.strokeStyle='#4f5766'; ctx.lineWidth=3; ctx.stroke(); }
  if(b.type==='hq'){ if(Math.floor(now/600)%2){ ctx.fillStyle='#ff5a4f'; ctx.fillRect(x+38*s,y+2*s,4,4); } if(b.queue.length){ ctx.fillStyle='#ffb347'; ctx.fillRect(x+15*s,y+26*s,Math.round(18*s*(b.prodT/UNITS[b.queue[0]].buildTime)),4); } }
  if(b.type==='relay'){ if(Math.floor(now/800+b.id)%2){ ctx.fillStyle='#ffb347'; ctx.fillRect(b.x-2,y+4*s-2,4,4); } }
}
function drawFx(){
  for(const f of G.fx){ const a=Math.max(0,f.t/f.max);
    switch(f.k){
      case 'tracer': ctx.strokeStyle=`rgba(255,226,168,${a})`; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(f.x1,f.y1); ctx.lineTo(f.x2,f.y2); ctx.stroke(); break;
      case 'tendril': { const g=1-a, x=f.x+(f.tx-f.x)*Math.min(1,g*1.6), y=f.y+(f.ty-f.y)*Math.min(1,g*1.6); ctx.strokeStyle=`rgba(150,100,180,${Math.min(1,a*1.8)})`; ctx.lineWidth=1;   /* a mycel thread creeping to a healing creature's feet */
        ctx.beginPath(); ctx.moveTo(f.x,f.y); ctx.quadraticCurveTo((f.x+x)/2+Math.sin(f.seed+g*6)*5,(f.y+y)/2+Math.cos(f.seed)*4,x,y); ctx.stroke(); ctx.fillStyle=`rgba(166,255,74,${a})`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2); break; }
      case 'flash': ctx.fillStyle='#fff3c4'; ctx.fillRect(Math.round(f.x)-3,Math.round(f.y)-3,6,6); break;
      case 'spark': case 'ember': ctx.fillStyle=f.col; ctx.globalAlpha=a; ctx.fillRect(Math.round(f.x),Math.round(f.y-(f.air?f.air*(0.3+0.7*a)*TILE*SQUAD.flare.lift2d:0)),2,2); ctx.globalAlpha=1; break;   /* f.air: a spark off a flare in the air */
      case 'flame': { const sz=Math.round(4+(1-a)*8); ctx.fillStyle=a>0.6?'#ffe08a':a>0.3?'#ff8a2a':'rgba(120,50,20,.6)'; ctx.fillRect(Math.round(f.x-sz/2),Math.round(f.y-sz/2),sz,sz); break; }
      case 'slash': ctx.strokeStyle=`rgba(255,255,255,${a})`; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(f.x-8*f.face,f.y-6); ctx.lineTo(f.x+8*f.face,f.y+6); ctx.stroke(); break;
      case 'fuel': for(const q of volFire(f)){ ctx.globalAlpha=q.a*0.9; ctx.fillStyle=q.col; ctx.beginPath(); ctx.arc(f.x+q.x*TILE,f.y+(q.z*0.8-q.y*0.75)*TILE,q.sz*0.5*TILE,0,Math.PI*2); ctx.fill(); } ctx.globalAlpha=1; break;   /* 10c-volatile.js */
      case 'boom': { const r=f.r*(1-a*0.6); ctx.globalAlpha=a*0.55; ctx.fillStyle=f.col||'#ffa03c'; ctx.beginPath(); ctx.arc(f.x,f.y,r,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1; break; }
      case 'dust': { const r=f.r0+(1-a)*f.r1; ctx.globalAlpha=a*0.5; ctx.fillStyle=f.col; ctx.beginPath(); ctx.arc(f.x,f.y,r,0,Math.PI*2); ctx.fill(); ctx.globalAlpha=1; break; }
      case 'hivedeath': drawHiveDeath(f); break;
      case 'acidDrop': drawAcidDrop(f); break;   /* a hive's acid blood in flight (HIVE_ACID) */
      case 'casing': drawCasing(f); break; case 'melt': drawMelt(f); break; case 'meteor': drawMeteor(f); break;
      case 'helmet': drawHelmet(f); break; case 'screech': drawScreech(f); break; case 'topple': drawTopple(f); break; case 'shaftspit': drawShaftSpit(f); break; case 'bulge': drawBulge(f); break; case 'mlight': drawMuzzleLight(f); break; case 'order': drawOrderMark(f); break; case 'devil': drawDevil(f); break; case 'debris': drawDebris(f); break;
      case 'shock': drawShock(f); break; case 'nade': drawNade(f); break; case 'nsmoke': drawNadeSmoke(f); break; case 'stomp': drawStomp(f); break; case 'landring': drawLandRing(f); break;
      case 'text': ctx.font='10px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(f.txt,f.x+1,f.y-(1-a)*18+1); ctx.fillStyle=f.col; ctx.fillText(f.txt,f.x,f.y-(1-a)*18); break;
      default: drawFx4(f);   /* the fourth round (25c-animations4.js) */
    } }
}
function placementSpot(){
  const p=ui.placing, d=BUILDINGS[p.type];
  let tx=Math.floor(ui.mouse.wx/TILE - d.size/2 + 0.5), ty=Math.floor(ui.mouse.wy/TILE - d.size/2 + 0.5);
  if(d.needsSite){ let best=null, bd=Infinity; for(const s of relaySites()){ const dd=Math.hypot(s.x+1-ui.mouse.wx/TILE,s.y+1-ui.mouse.wy/TILE); if(dd<bd){ bd=dd; best=s; } } if(best&&bd<3.5){ tx=best.x; ty=best.y; } }
  return {tx,ty,ok:canPlace(p.type,tx,ty)&&(p.deploy||G.salvage>=d.cost)&&!placeRuleMsg(p.type,tx,ty)};
}
function drawPlacement(){
  if(!ui.placing) return; const d=BUILDINGS[ui.placing.type], s=placementSpot(), art=ARTC[d.art];
  ctx.globalAlpha=0.6; ctx.drawImage(art,s.tx*TILE+Math.round((d.size*TILE-art.width*2)/2),s.ty*TILE+Math.round((d.size*TILE-art.height*2)/2),art.width*2,art.height*2); ctx.globalAlpha=1;
  ctx.fillStyle=s.ok?'rgba(95,227,176,.22)':'rgba(255,90,79,.3)'; ctx.fillRect(s.tx*TILE,s.ty*TILE,d.size*TILE,d.size*TILE);
  ctx.strokeStyle=s.ok?'#5fe3b0':'#ff5a4f'; ctx.lineWidth=2; ctx.strokeRect(s.tx*TILE+1,s.ty*TILE+1,d.size*TILE-2,d.size*TILE-2);
  const z=G.mission.placeZone&&G.mission.placeZone(ui.placing.type); if(z){ ctx.strokeStyle='rgba(95,227,176,.6)'; ctx.lineWidth=2; ctx.setLineDash([6,5]); ctx.beginPath(); ctx.arc(z.x,z.y,z.r,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }   /* where this build must go (mission.placeZone) */
  if(d.range){ ctx.strokeStyle='rgba(255,179,71,.35)'; ctx.setLineDash([4,6]); ctx.beginPath(); ctx.arc((s.tx+d.size/2)*TILE,(s.ty+d.size/2)*TILE,d.range*TILE,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
}
/* the menu's background: renderMenuBg in 17b-menu-sky.js (Dec 2026: a crescent Earth over the lunar horizon; was a sliding map) */
/* a small N where north lies (Dec 2026), on the minimap (box: along the square edge), the motion tracker and Hive Sense (along the circle); r = distance from the middle */
function drawNorth(x,cx,cy,r,col,box){ const a=viewTurn(), dx=Math.sin(a), dy=-Math.cos(a), k=box?r/Math.max(Math.abs(dx),Math.abs(dy)):r, px=Math.round(cx+dx*k), py=Math.round(cy+dy*k);
  x.save(); x.font='bold 10px Michroma, sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.lineWidth=3; x.strokeStyle='rgba(0,0,0,.85)'; x.strokeText('N',px,py); x.fillStyle=col; x.fillText('N',px,py); x.restore(); }
function renderMinimap(){
  if(!G||!G.mmScale) return; const m=G.map, v=mmView(), s=v.s, sq=Math.abs(v.c*v.n)<1e-6;   /* sq: the map lies square, so keep its pixels hard */
  const lay=(pic,smooth)=>{ mctx.save(); mctx.translate(v.cx,v.cy); mctx.rotate(v.a); mctx.imageSmoothingEnabled=smooth; mctx.drawImage(pic,-m.w*s/2,-m.h*s/2,m.w*s,m.h*s); mctx.restore(); };
  mctx.clearRect(0,0,mm.width,mm.height); lay(m.mini,!sq);
  for(const e of G.ents){ if(e.dead||e.kind==='crate'||e.kind==='body'||e.ospTunnel||e.type==='volatile') continue;   /* ospTunnel: underground (32-osprey.js) */
    if(e.faction!==G.side){ if(e.kind==='unit'&&!isVisible(e)) continue; if(e.kind==='building'&&!G.seen[Math.floor(e.y/TILE)*m.w+Math.floor(e.x/TILE)]) continue; }
    mctx.fillStyle=e.def.capture?(e.owned?'#5fe3b0':e.state==='theirs'?'#ff5a4f':'#ffffff'):e.faction==='corps'?(e.def.escort?'#ffffff':'#ffb347'):e.faction==='swarm'?'#a6ff4a':e.faction==='loyal'?'#7fb2ff':e.faction==='osprey'?'#e2556b':e.faction==='grey'?'#7ff6ff':'#d3c3a6';
    const sz=e.kind==='building'?Math.max(3,e.size*s):Math.max(2,s*0.9), p=mmTo(v,e.x,e.y);
    mctx.fillRect(Math.round(p.x-sz/2),Math.round(p.y-sz/2),Math.ceil(sz),Math.ceil(sz)); }
  lay(fogCanvas||m.mini,true); mctx.imageSmoothingEnabled=false;
  for(const p of G.pings){ const r=3+p.t*6, q=mmTo(v,p.x,p.y); mctx.strokeStyle=p.col; mctx.globalAlpha=Math.max(0,1-p.t/3); mctx.strokeRect(q.x-r,q.y-r,r*2,r*2); mctx.globalAlpha=1; }
  for(const mk of G.markers){ const on=Math.floor(performance.now()/400)%2, q=mmTo(v,mk.x,mk.y); mctx.fillStyle=on?(mk.col||'#ffb347'):'#fff'; mctx.fillRect(Math.round(q.x)-3,Math.round(q.y)-3,6,6); }
  if(ui.hover){ const on=Math.floor(performance.now()/250)%2; mctx.strokeStyle=on?'#ffd23f':'#fff'; mctx.lineWidth=1;   /* hovered soldier(s) on the minimap too */
    for(const e of G.sel){ if(e.dead||e.kind!=='unit'||!(ui.hover.id===e.id||ui.hover.type===e.type)) continue; const q=mmTo(v,e.x,e.y); mctx.strokeRect(Math.round(q.x)-3.5,Math.round(q.y)-3.5,7,7); } }
  { const o=viewCenter(), q=mmTo(v,o.x,o.y), fw=viewW()/TILE*s/2, fh=viewPlayH()/TILE*s/2, L=Math.round(v.cx-v.hw), T=Math.round(v.cy-v.hh), R=Math.round(v.cx+v.hw)-1, B=Math.round(v.cy+v.hh)-1;
    const x0=clamp(Math.round(q.x-fw),L,R), y0=clamp(Math.round(q.y-fh),T,B), x1=clamp(Math.round(q.x+fw),x0+1,Math.max(x0+1,R)), y1=clamp(Math.round(q.y+fh),y0+1,Math.max(y0+1,B));   /* the view frame stays upright (map and camera turn together), kept inside the minimap when you look from high up */
    mctx.strokeStyle='#fff'; mctx.lineWidth=1; mctx.strokeRect(x0+.5,y0+.5,x1-x0,y1-y0); }
  drawNorth(mctx,v.cx,v.cy,mm.width/2-8,'#e8a33d',true);
}

/* is this soldier hovered in the selection panel (his own row, or the header of his group)? Used by 2D and 3D */
function isHovered(u){ return !!(ui.hover&&u.kind==='unit'&&u.faction==='corps'&&(ui.hover.id===u.id||(ui.hover.type===u.type&&G.sel.includes(u)))); }
/* a soldier hovered in the selection panel: yellow ring on the ground, a bouncing marker above, and a brighter sprite */
function drawHover(u,now,w,h,sp){
  const p=0.5+0.5*Math.sin(now/140), R=u.r+9+p*4;
  ctx.fillStyle=`rgba(255,210,63,${0.18+0.12*p})`; ctx.beginPath(); ctx.ellipse(u.x,u.y+3,R,R*0.5,0,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='#000'; ctx.lineWidth=5; ctx.beginPath(); ctx.ellipse(u.x,u.y+3,R,R*0.5,0,0,Math.PI*2); ctx.stroke(); ctx.strokeStyle='#ffd23f'; ctx.lineWidth=3; ctx.stroke();
  const top=Math.round(u.y-h-22-p*6), x=Math.round(u.x);
  ctx.fillStyle='#000'; ctx.beginPath(); ctx.moveTo(x-10,top-2); ctx.lineTo(x+10,top-2); ctx.lineTo(x,top+12); ctx.fill();
  ctx.fillStyle='#ffd23f'; ctx.beginPath(); ctx.moveTo(x-8,top); ctx.lineTo(x+8,top); ctx.lineTo(x,top+9); ctx.fill();
}

/* right-drag: where the formation will stand and which way it will face */
function drawFacingPreview(r){ const us=myUnits(); if(us.length<2||!us[0].formation) return; const dir=Math.atan2(r.y1-r.y0,r.x1-r.x0), c=Math.cos(dir), s=Math.sin(dir);
  const fm=us[0].formation, pl=slotPlan(us,fm.shape,FORMATION.spacing*1.15*(fm.gap||1),fm.rear), pts=[...pl.slots.f,...pl.slots.s];
  const ox=r.x0, oy=r.y0; ctx.fillStyle='rgba(95,227,176,.55)';
  for(const o of pts){ const x=ox+o.x*c-o.y*s, y=oy+o.x*s+o.y*c; ctx.fillRect(Math.round(x)-3,Math.round(y)-3,6,6); }
  ctx.strokeStyle='#5fe3b0'; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(ox,oy); ctx.lineTo(r.x1,r.y1); ctx.stroke();
  ctx.save(); ctx.translate(r.x1,r.y1); ctx.rotate(dir); ctx.fillStyle='#5fe3b0'; ctx.beginPath(); ctx.moveTo(8,0); ctx.lineTo(-6,-7); ctx.lineTo(-6,7); ctx.fill(); ctx.restore(); }

/* a Swarm tunnel in the map wall (start.shafts entry with wall:'n'|'s'|'e'|'w'): the hole sits against the rock, its mouth faces the map */
const WALL_ROT={ n:0, e:Math.PI/2, s:Math.PI, w:-Math.PI/2 };
function drawTunnel(b,now){ const a=WALL_ROT[b.wall]||0, art=ARTC.tunnel, w=art.width*2, h=art.height*2, p=1+Math.sin(now/600+b.id)*0.02;
  ctx.save(); ctx.translate(Math.round(b.x+Math.sin(a)*8),Math.round(b.y-Math.cos(a)*8)); ctx.rotate(a); ctx.scale(p,p);
  ctx.drawImage(art,-w/2,-h/2,w,h);
  const g=ctx.createRadialGradient(0,-2,2,0,-2,18); g.addColorStop(0,`rgba(166,255,74,${0.12+0.08*Math.sin(now/350+b.id)})`); g.addColorStop(1,'rgba(166,255,74,0)');
  ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g; ctx.fillRect(-20,-22,40,40); ctx.globalCompositeOperation='source-over'; ctx.restore(); }


/* a zone on the ground: a slowly turning dashed circle with a small label */
function drawRing(z,now){ ctx.save(); ctx.strokeStyle=z.col||'#ffb347'; ctx.globalAlpha=0.45+0.15*Math.sin(now/400); ctx.lineWidth=2; ctx.setLineDash([10,8]); ctx.lineDashOffset=-now/80;
  ctx.beginPath(); ctx.ellipse(z.x,z.y,z.r,z.r*0.92,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
  if(z.fill){ ctx.globalAlpha=z.fill*(0.75+0.25*Math.sin(now/(z.blink||400))); ctx.fillStyle=z.col||'#ffb347'; ctx.fill(); }   /* a filled zone (a live breaching charge's blast) */
  if(z.label){ ctx.globalAlpha=0.85; ctx.font='9px Silkscreen, monospace'; ctx.textAlign='center'; ctx.fillStyle='#000'; ctx.fillText(z.label,z.x+1,z.y-z.r*0.92-5); ctx.fillStyle=z.col||'#ffb347'; ctx.fillText(z.label,z.x,z.y-z.r*0.92-6); }
  ctx.restore(); }
