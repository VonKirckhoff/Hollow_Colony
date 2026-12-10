'use strict';
/* ---------- 2y. relics: hidden things to find (js/content/relics.js) ----------
   They lie on the map as 'crate'-kind entities with relic set (so combat, selection and the Mycelium ignore them).
   An item is picked up by the first soldier who walks over it; an ancient egg must be held (see EGG_RELIC).
   Found relics are kept in hc-relics: { id: { at, mission } }. A found item does not appear again; an ancient egg does,
   in every new game of its mission (taking it again changes nothing on the trophy wall). */
const EGG_RELIC = { secure:5, hatch:15, reach:1.7, clear:3.5, wakeMin:150, wakeMax:300, party:3, again:90 };
function relicsFound(){ return store.get('hc-relics',{}); }
function relicFound(id){ return !!relicsFound()[id]; }
function spawnRelics(m){ if(!m||m.side==='swarm'||m.training) return;
  for(const r of RELICS){ if(r.mission!==m.id||(r.kind!=='egg'&&!r.site&&!r.stay&&relicFound(r.id))) continue;   /* found items stay gone; ancient eggs are always back */ const p=r.at; if(!walkableT(p.x,p.y)) continue;
    if(r.site){ spawnSite(r); continue; }   /* a rover: always there, found or not */
    if(r.stay){ G.ents.push({ id:NEXT_ID++, kind:'crate', relic:r.id, stay:true, found:relicFound(r.id), x:(p.x+.5)*TILE, y:(p.y+.5)*TILE, r:8, faction:'none', value:0 }); G.block[p.y*G.map.w+p.x]=2; continue; }   /* planted: always there, blocks its tile */
    G.ents.push({ id:NEXT_ID++, kind:'crate', relic:r.id, egg:r.kind==='egg', x:(p.x+.5)*TILE, y:(p.y+.5)*TILE, r:r.kind==='egg'?11:8, faction:'none', value:0,
      secure:0, hatch:0, wakeAt:r.kind==='egg'?rand(EGG_RELIC.wakeMin,EGG_RELIC.wakeMax)*(G.diff.interval||1):0 });
    if(r.kind==='egg') addShowcase((p.x+.5)*TILE,(p.y+.5)*TILE,'relic:'+r.id,'Ancient Egg','#ffd23f'); } }   /* the camera shows the egg at the start; its marker stays until the egg is gone */
function unmarkRelic(c){ G.markers=G.markers.filter(m=>m.id!=='relic:'+c.relic); }
function relicDef(id){ return RELICS.find(r=>r.id===id); }
function collectRelic(c,by){ const r=relicDef(c.relic); if(!r) return; if(r.site){ c.found=true; c.foundAt=G.time; siteFound(c); } else if(r.stay){ c.found=true; c.foundAt=G.time; } else { c.dead=true; if(r.id==='wheel') wheelTorn(c); } unmarkRelic(c);
  const all=relicsFound(), fresh=!all[r.id]; if(fresh){ all[r.id]={ at:Date.now(), mission:r.mission }; store.set('hc-relics',all); }
  if(fresh) (G.relicsGot=G.relicsGot||[]).push(r.id);
  SFX.play('pickup'); SFX.play('ready'); G.fx.push({k:'text',x:c.x,y:c.y-18,t:1.8,max:1.8,txt:r.kind==='egg'?'ANCIENT EGG':'RELIC',col:'#ffd23f'});
  G.pings.push({x:c.x,y:c.y,t:0,col:'#ffd23f'});
  const n=Object.keys(all).length; toast(fresh?`Relic found: ${r.name} (${n}/${RELICS.length}). Read it in Intel, tab Relics.`:`${r.name} secured again. It is already on your trophy wall.`,true);
  say(r.kind==='egg'?'Dr. Maas':'Field log', r.kind==='egg'?`We have it. ${r.text}`:`${r.name}. ${r.text}`, r.kind==='egg'?'':'sys'); }
/* every tick: items are picked up, ancient eggs are held by one side or the other */
function relicTick(dt){
  for(const c of G.ents){ if(c.dead||!c.relic) continue;
    if(c.site){ if(!c.found){ const R=RELIC_SITE[c.site].reach*TILE; for(const u of G.ents) if(u.kind==='unit'&&!u.dead&&!u.downed&&u.faction==='corps'&&!u.def.escort&&dist(u,c)<u.r+R){ collectRelic(c,u); break; } } continue; }   /* a rover is found by coming close */
    if(c.stay){ if(!c.found) for(const u of G.ents) if(u.kind==='unit'&&!u.dead&&!u.downed&&u.faction==='corps'&&!u.def.escort&&dist(u,c)<u.r+TILE*0.95){ collectRelic(c,u); break; } continue; }   /* walk up to the flag: it is read, not taken */
    if(c.relic==='wheel') wheelTick(c,dt);
    if(!c.egg){ for(const u of G.ents) if(u.kind==='unit'&&!u.dead&&!u.downed&&u.faction==='corps'&&!u.def.escort&&dist(u,c)<u.r+14){ collectRelic(c,u); break; } continue; }
    eggRelicTick(c,dt); } }
function eggRelicTick(c,dt){ const R=EGG_RELIC, near=(f,r)=>G.ents.some(u=>u.kind==='unit'&&!u.dead&&!u.downed&&u.faction===f&&!u.def.escort&&!u.def.passive&&dist(u,c)<r*TILE);
  const corpsOn=near('corps',R.reach), corpsAround=near('corps',R.clear), swarmOn=near('swarm',R.reach), swarmAround=near('swarm',R.clear);
  const shown=G.reveals.some(r=>r.show&&r.until+1>G.time);   /* the start-of-mission camera shot lifts the fog: Dr. Maas waits until the squad itself sees it */
  if(!c.seenSaid&&!shown&&G.side==='corps'&&G.vis[Math.floor(c.y/TILE)*G.map.w+Math.floor(c.x/TILE)]){ c.seenSaid=true;
    say('Dr. Maas','That egg... it is old. Older than the colony, older than anything here. If the Mycelium\'s Brood gets to it, it will wake. Put a soldier on it and keep them off: we are taking it.','alert'); G.pings.push({x:c.x,y:c.y,t:0,col:'#ffd23f'}); }
  if(corpsOn&&!swarmAround){ c.secure=Math.min(1,c.secure+dt/R.secure); c.hatch=Math.max(0,c.hatch-dt/R.hatch); if(c.secure>=1){ collectRelic(c); return; } }
  else if(swarmOn&&!corpsAround){ c.hatch=Math.min(1,c.hatch+dt/R.hatch); c.secure=Math.max(0,c.secure-dt/R.secure);
    if(!c.hatchSaid&&c.hatch>0.15&&G.side==='corps'){ c.hatchSaid=true; say('Alert','The Mycelium\'s Brood is at the old egg. It is waking!','alert'); G.pings.push({x:c.x,y:c.y,t:0,col:'#ff5a4f'}); }
    if(c.hatch>=1&&hives().length+rooting()<hiveMax()) eggWakes(c); }
  else { c.secure=Math.max(0,c.secure-dt/(R.secure*3)); }
  /* the Mycelium comes for it: a few Drones from the nearest hive, again later if they die */
  if(hives().length&&G.time>=c.wakeAt&&!G.ents.some(u=>!u.dead&&u.eggRun===c.id)){ c.wakeAt=G.time+R.again*(G.diff.interval||1);
    const h=nearestOf(c,e=>e.type==='hive'&&!e.dead); if(!h) return;
    for(let i=0;i<R.party;i++){ const u=spawnNearBuilding('drone','swarm',h); if(!u) break; u.role='eggrun'; u.eggRun=c.id; u.order={type:'move',x:c.x+rand(-12,12),y:c.y+rand(-12,12)}; setPath(u,u.order.x,u.order.y); }
    if(G.side==='corps'&&!c.runSaid){ c.runSaid=true; say('Sgt. Kessler','Movement out of the nest, and it is not coming for us. They are going for the old egg!','alert'); } } }
/* a Drone sent for the egg: walks to it and holds it, fights what comes close */
function eggRunThink(u){ const c=G.ents.find(e=>e.id===u.eggRun&&!e.dead); if(!c){ u.role='hunt'; u.eggRun=null; return; }
  if(dist(u,c)>EGG_RELIC.reach*TILE*0.7){ if(!u.target&&(!u.order||u.order.type!=='move')){ u.order={type:'move',x:c.x+rand(-10,10),y:c.y+rand(-10,10)}; setPath(u,u.order.x,u.order.y); } }
  else if(!u.target&&(!u.order||u.order.type!=='hold')){ u.order={type:'hold'}; u.path=null; } }
function eggWakes(c){ c.dead=true; unmarkRelic(c); const tx=Math.floor(c.x/TILE), ty=Math.floor(c.y/TILE), f=nearestWalkable(tx,ty)||{x:tx,y:ty};
  const h=makeBuilding('hive','swarm',f.x-1,f.y-1,true); h.maxHp=BUILDINGS.hive.hp*HUSK.hiveHp*(G.diff.hiveHp||1); h.hp=h.maxHp*0.6; h.spawnT=5; h.cfg={ guardMax:HUSK.guardMax, offshoot:true }; h.offshoot=true; h.creepR=1;
  for(const e of G.ents){ if(e.dead||e.kind!=='unit') continue; const x=Math.floor(e.x/TILE), y=Math.floor(e.y/TILE); if(x>=h.tx&&x<h.tx+3&&y>=h.ty&&y<h.ty+3){ const w=nearestWalkable(x,y); if(w){ e.x=(w.x+.5)*TILE; e.y=(w.y+.5)*TILE; e.path=null; } } }
  G.fx.push({k:'boom',x:h.x,y:h.y,t:0.7,max:0.7,r:48,col:'#ffd23f'}); addDecal(h.x,h.y,30,'rgba(70,30,90,.5)'); G.pings.push({x:h.x,y:h.y,t:0,col:'#a6ff4a'}); SFX.play('horn');
  say('Alert','The ancient egg has woken. A new hive is growing where it lay.','alert'); G.objDirty=true; }
/* drawing: an item glints now and then; an egg shows who is holding it */
function drawRelic(c,now){
  if(c.site) return drawSite(c,now);
  if(c.relic==='wheel') return drawWheel(c,now);
  if(c.egg){ const a=ARTC[relicArt(relicDef(c.relic))], s=2; ctx.drawImage(a,Math.round(c.x-a.width),Math.round(c.y-a.height*s+6),a.width*s,a.height*s);
    const pulse=0.5+0.5*Math.sin(now/1000*Math.PI*2/ (c.hatch>0?0.5:4));
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(255,180,60,${0.08+0.12*pulse})`; ctx.beginPath(); ctx.ellipse(c.x,c.y-8,16,20,0,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over';
    for(const [v,col] of [[c.secure,'#ffd23f'],[c.hatch,'#a6ff4a']]) if(v>0){ ctx.strokeStyle=col; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(c.x,c.y-8,col==='#ffd23f'?20:24,-Math.PI/2,-Math.PI/2+Math.PI*2*v); ctx.stroke(); }
    return; }
  if(c.stay){ const a=ARTC[relicArt(relicDef(c.relic))], s=RELIC_SITE.staySize; ctx.drawImage(a,Math.round(c.x-a.width*s*0.25),Math.round(c.y-a.height*s+4),a.width*s,a.height*s); if(c.found) return; }   /* planted in the ground: bigger, still; after it is found no more glow */
  else { const a=ARTC[relicArt(relicDef(c.relic))]; ctx.drawImage(a,Math.round(c.x-a.width),Math.round(c.y-a.height-2+Math.sin(now/400+c.id)*1.5),a.width*2,a.height*2); }
  const t=(now/1000+c.id*0.37)%3; if(t<0.35){ const k=1-Math.abs(t-0.17)/0.17; ctx.fillStyle=`rgba(255,240,180,${k})`; ctx.fillRect(Math.round(c.x+4),Math.round(c.y-16),2,2); ctx.fillRect(Math.round(c.x+1),Math.round(c.y-15),8,1); ctx.fillRect(Math.round(c.x+5),Math.round(c.y-19),1,8); }
  ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(120,230,255,${0.12+0.08*Math.sin(now/300+c.id)})`; ctx.beginPath(); ctx.arc(c.x,c.y-6,13,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over'; }
/* ---------- rover sites and the Mesh Wheel (Dec 2026) ----------
   Two relics are too big to carry (relics.js: site): the Lunar Roving Vehicle of 1972 (High Ground) and the Evacuation Rover of Block C
   (Night Shift). They stand on the map in every game of their mission, found or not, block the tiles under them, and the first
   soldier who comes within RELIC_SITE.<site>.reach tiles finds them. The way they came lies in the dust: wheel tracks (chevron
   treads for the 1972 rover, block treads for the colony rover), bootprints walking off, an older track and a line of the
   Mycelium's claw prints across it. All that is painted once into a canvas at the ground's own 16 pixels a tile and laid on the
   ground in 2D and 3D (drawRelicGround), only where the ground is open (never over rock).
   The evacuation rover's last lamp still burns on a dying battery: it flickers, lights the ground ahead (and lets the squad see
   there once they have seen the rover), and in the dark it shows from afar as a glimmer over the fog. When a soldier finds the
   rover the cab light flickers on, the lamp flares, and over RELIC_SITE.evac.dieTime seconds everything dies for good (evacLight).
   The Mesh Wheel lies rooted in hypha: pulses run round its woven threads and a few threads reach into the ground; they curl back
   when a soldier comes close (wheelTick, c.curl) and tear when it is picked up. */
const RELIC_SITE = {
  lrv:  { len:2.6, wid:1.74, scale:1.3, reach:2.3, gauge:1.55, tyre:0.22, glintEvery:2.6 },   /* scale: drawn 1.3× true size, as the soldiers are (VIEW3D.unitScale) */
  evac: { len:2.9, wid:1.62, reach:2.4, gauge:1.36, tyre:0.27, lamp:5.5, lampArc:0.32, lampA:0.55, dieTime:4.5, glimmer:16, beaconEvery:2.6 },
  track:0.5, prints:0.5, claws:0.6, fadeIn:2.5, wheelShy:2.6, staySize:2.6 };
function relicFace(r){ const t=r.track, a=t[t.length-2], b=t[t.length-1]; return Math.atan2(b[1]-a[1],b[0]-a[0]); }   /* its nose points along the last stretch */
/* the tiles under a rover: those whose middle lies inside its rectangle */
function siteFoot(c){ const S=RELIC_SITE[c.site], cx=c.x/TILE, cy=c.y/TILE, ca=Math.cos(c.face), sa=Math.sin(c.face), R=Math.ceil(S.len), out=[];
  for(let y=Math.floor(cy)-R;y<=Math.floor(cy)+R;y++) for(let x=Math.floor(cx)-R;x<=Math.floor(cx)+R;x++){ const dx=x+.5-cx, dy=y+.5-cy, u=dx*ca+dy*sa, v=-dx*sa+dy*ca; if(Math.abs(u)<=S.len/2&&Math.abs(v)<=S.wid/2) out.push([x,y]); }
  return out; }
function spawnSite(r){ const t=r.track[r.track.length-1], S=RELIC_SITE[r.site];
  const c={ id:NEXT_ID++, kind:'crate', relic:r.id, site:r.site, x:t[0]*TILE, y:t[1]*TILE, r:S.len*TILE*0.45, faction:'none', value:0, face:relicFace(r), found:relicFound(r.id), foundAt:null };
  G.ents.push(c); for(const [x,y] of siteFoot(c)) if(walkableT(x,y)) G.block[y*G.map.w+x]=2; return c; }
/* the moment it is found: dust slides off the old rover; the colony rover's battery gives its last (evacLight) */
function siteFound(c){ if(c.site==='lrv') for(let i=0;i<9;i++){ const a=i/9*Math.PI*2; G.fx.push({k:'dust',x:c.x+Math.cos(a)*rand(14,30),y:c.y+Math.sin(a)*rand(8,18),t:1.4,max:1.4,r0:3,r1:rand(8,14),col:'#9a9488'}); }
  if(c.site==='evac') SFX.play('ready'); }
/* the evacuation rover's lights now: { lamp, cab, beacon } 0..1. A dying battery: the lamp flickers and dips now and then; once found,
   the cab light comes on and stutters, the lamp flares, then all of it goes out. Found in an earlier game (no foundAt): dark. */
function evacLight(c,T){ const S=RELIC_SITE.evac; if(c.found&&c.foundAt==null) return { lamp:0, cab:0, beacon:0 };
  const dip=Math.sin(T*0.83)+Math.sin(T*2.31+2)>1.55, fl=0.8+0.12*Math.sin(T*9.7+1.3)+0.08*Math.sin(T*23.1);
  let lamp=dip?0.3+0.15*Math.sin(T*41):fl, cab=0, beacon=(T%S.beaconEvery)<0.22?1:0;
  if(c.found&&G.time!=null){ const k=(G.time-c.foundAt)/S.dieTime; if(k>=1||k<0) return { lamp:0, cab:0, beacon:0 };
    cab=k<0.12?k/0.12:k<0.7?(Math.sin(k*47)>-0.75?0.9+0.1*Math.sin(k*90):0.15):Math.max(0,(1-k)/0.3)*(Math.sin(k*140)>-0.2?1:0.25);
    lamp=k<0.45?Math.min(1.35,fl*(1+0.8*k)):lamp*Math.max(0,(1-k)/0.55); beacon=k<0.35?beacon:0; }
  return { lamp, cab, beacon }; }
/* where the lamp sits (the front corner on the rover's left, the hatch side) and where it points, in world pixels */
function evacLamp(c){ const S=RELIC_SITE.evac, ca=Math.cos(c.face), sa=Math.sin(c.face), f=S.len/2*TILE*0.96, s=-S.wid/2*TILE*0.62; return { x:c.x+ca*f-sa*s, y:c.y+sa*f+ca*s, a:c.face }; }
/* in the dark the lamp lights what lies ahead: once the squad has seen the rover, they also see what its beam shows */
function relicLightReveal(){ if(G.side!=='corps') return; const m=G.map, W=m.w;
  for(const c of G.ents){ if(c.dead||c.site!=='evac') continue; const L=evacLight(c,G.time||0); if(!(L.lamp>0.2)||!G.seen[Math.floor(c.y/TILE)*W+Math.floor(c.x/TILE)]) continue;
    const S=RELIC_SITE.evac, p=evacLamp(c);
    for(let r=-2;r<=2;r++){ const a=p.a+r*S.lampArc*0.45; for(let d=1;d<=S.lamp;d++){ const tx=Math.floor((p.x+Math.cos(a)*d*TILE)/TILE), ty=Math.floor((p.y+Math.sin(a)*d*TILE)/TILE);
        if(tx<0||ty<0||tx>=W||ty>=m.h) break; const k=ty*W+tx; G.vis[k]=1; G.seen[k]=1; if(!m.walk[k]) break; } } } }
/* ---- the ground: tracks, prints and claws, painted once per rover ---- */
const SITE_CAN=new WeakMap();
function siteSpline(pts,step){ const P=i=>pts[Math.max(0,Math.min(pts.length-1,i))], out=[];
  for(let i=0;i<pts.length-1;i++){ const p0=P(i-1), p1=P(i), p2=P(i+1), p3=P(i+2), n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
    for(let j=0;j<n;j++){ const t=j/n, t2=t*t, t3=t2*t, f=(a,b,c,d)=>0.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3); out.push({ x:f(p0[0],p1[0],p2[0],p3[0]), y:f(p0[1],p1[1],p2[1],p3[1]) }); } }
  const L=pts[pts.length-1]; out.push({ x:L[0], y:L[1] }); let d=0;
  out.forEach((p,i)=>{ const a=out[Math.max(0,i-1)], b=out[Math.min(out.length-1,i+1)], l=Math.hypot(b.x-a.x,b.y-a.y)||1; p.tx=(b.x-a.x)/l; p.ty=(b.y-a.y)/l; if(i) d+=Math.hypot(p.x-out[i-1].x,p.y-out[i-1].y); p.d=d; });
  return out; }
function siteCanvas(c){ let o=SITE_CAN.get(c); if(o&&o.map===G.map) return o; const r=relicDef(c.relic), S=RELIC_SITE[c.site], A=RELIC_SITE, P=16, m=G.map;
  const paths=[r.track,r.tracks2,r.prints,r.brood].filter(Boolean); let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const p of paths) for(const [x,y] of p){ x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y); }
  x0=Math.max(0,Math.floor(x0-2)); y0=Math.max(0,Math.floor(y0-2)); x1=Math.min(m.w,Math.ceil(x1+2)); y1=Math.min(m.h,Math.ceil(y1+2));
  const CW=(x1-x0)*P, CH=(y1-y0)*P, [can,x]=pxCtx(CW,CH,true), open=(tx,ty)=>{ const X=Math.floor(tx), Y=Math.floor(ty); return X>=0&&Y>=0&&X<m.w&&Y<m.h&&m.walk[Y*m.w+X]===1; };
  /* every pixel keeps the strongest mark laid on it (marks overlap a lot along a track: adding them up would turn it black) */
  const PA=new Float32Array(CW*CH), PC=new Uint32Array(CW*CH);
  const dot=(tx,ty,w,h,col)=>{ if(!open(tx,ty)) return; const q=/rgba\((\d+),(\d+),(\d+),([\d.e-]+)\)/.exec(col), al=+q[4], rgb=(+q[1]<<16)|(+q[2]<<8)|+q[3], X0=Math.round((tx-x0)*P-w/2), Y0=Math.round((ty-y0)*P-h/2);
    for(let j=Y0;j<Y0+h;j++) for(let i=X0;i<X0+w;i++){ if(i<0||j<0||i>=CW||j>=CH||!open(x0+i/P,y0+j/P)) continue; const k=j*CW+i; if(al>PA[k]){ PA[k]=al; PC[k]=rgb; } } };   /* pixel by pixel: a mark at a rock's edge stops at the rock */
  const H=(i,s)=>hash2(i,c.id*7+s,91);
  /* wheel tracks: two bands of churned dust with a lighter berm along each edge and the tread pressed in */
  const wheels=(pts,gauge,tyre,tread,age)=>{ const sp=siteSpline(pts,0.04), w=Math.max(2,Math.round(tyre*P)), total=sp[sp.length-1].d;
    sp.forEach((p,i)=>{ const fade=Math.min(1,p.d/A.fadeIn,(total-p.d+0.6)/0.6+1)*A.track*age, nx=-p.ty, ny=p.tx;
      for(const s of [-1,1]){ const qx=p.x+nx*s*gauge/2, qy=p.y+ny*s*gauge/2;
        dot(qx,qy,w,w,`rgba(26,22,19,${0.32*fade})`);
        for(const e of [-1,1]) dot(qx+nx*e*(tyre/2+0.05),qy+ny*e*(tyre/2+0.05),1,1,`rgba(214,206,190,${0.22*fade})`);   /* the berm the tyre pushed up */
        const k=Math.round(p.d/(tread==='chevron'?0.11:0.15));
        if(Math.abs(p.d-k*(tread==='chevron'?0.11:0.15))<0.025){
          if(tread==='chevron') for(let j=-2;j<=2;j++){ const off=j/2*tyre*0.45, back=Math.abs(j)*0.03; dot(qx+nx*off-p.tx*back,qy+ny*off-p.ty*back,1,1,`rgba(8,7,6,${0.55*fade})`); }   /* the titanium chevrons */
          else for(let j=-1;j<=1;j+=2){ const off=j*tyre*0.25; dot(qx+nx*off,qy+ny*off,Math.max(1,w/2-1),2,`rgba(8,7,6,${0.5*fade})`); } } } }); };   /* block treads */
  /* bootprints: walkers side by side, left and right foot; they fade out along the way */
  const boots=(pts,walkers)=>{ const sp=siteSpline(pts,0.02), total=sp[sp.length-1].d;
    walkers.forEach((wk,wi)=>{ let next=wk.step*0.5, foot=0;
      for(const p of sp){ if(p.d<next) continue; next+=wk.step; foot^=1; const fade=Math.max(0,1-p.d/total*wk.fade)*A.prints, nx=-p.ty, ny=p.tx, side=(foot?1:-1)*wk.spread+wk.off, j=(H(Math.round(p.d*50),wi)-0.5)*0.05;
        const qx=p.x+nx*(side+j), qy=p.y+ny*(side+j); dot(qx,qy,wk.size,wk.size,`rgba(18,16,14,${0.6*fade})`); dot(qx-p.tx*wk.size/P*0.6,qy-p.ty*wk.size/P*0.6,1,1,`rgba(220,212,196,${0.3*fade})`); } }); };
  /* the Mycelium's claw prints: three toes splayed forward, in pairs */
  const claws=pts=>{ const sp=siteSpline(pts,0.02); let next=0.2, foot=0;
    for(const p of sp){ if(p.d<next) continue; next+=0.32; foot^=1; const nx=-p.ty, ny=p.tx, s=foot?0.16:-0.16, bx=p.x+nx*s, by=p.y+ny*s;
      for(let t=-1;t<=1;t++){ for(let q=1;q<=3;q++){ const k=q/16; dot(bx+p.tx*k+nx*t*k*0.9,by+p.ty*k+ny*t*k*0.9,1,1,`rgba(34,18,40,${0.7*A.claws})`); } } dot(bx,by,2,2,`rgba(30,16,36,${0.6*A.claws})`); } };
  if(c.site==='lrv'){
    if(r.tracks2) wheels(r.tracks2,S.gauge,S.tyre,'chevron',0.75);   /* an earlier drive, out to the north */
    wheels(r.track,S.gauge,S.tyre,'chevron',1);
    boots(r.prints,[{ step:0.17, spread:0.06, off:0.12, size:2, fade:0.3 },{ step:0.19, spread:0.06, off:-0.14, size:2, fade:0.3 }]);   /* two astronauts walking to and fro between the rover and their lander */
    for(let i=0;i<46;i++){ const a=H(i,1)*Math.PI*2, rr=1.0+H(i,2)*1.1; dot(c.x/TILE+Math.cos(a)*rr,c.y/TILE+Math.sin(a)*rr*0.8,2,2,`rgba(18,16,14,${0.35*A.prints*(1.4-rr/2.1)})`); }   /* trampled ground round the rover */
    if(r.brood) claws(r.brood); }
  else { wheels(r.track,S.gauge,S.tyre,'block',1);
    if(r.prints) boots(r.prints,[{ step:0.2, spread:0.07, off:0.16, size:2, fade:0.95 },{ step:0.11, spread:0.04, off:-0.12, size:1, fade:0.95 }]); }   /* a grown-up and a child, walking on toward the station */
  const img=x.createImageData(CW,CH), d=img.data; for(let k=0;k<CW*CH;k++){ if(!(PA[k]>0)) continue; const c3=PC[k]; d[k*4]=c3>>16&255; d[k*4+1]=c3>>8&255; d[k*4+2]=c3&255; d[k*4+3]=Math.round(Math.min(1,PA[k])*255); }
  x.putImageData(img,0,0);
  o={ can, x0, y0, P, map:G.map }; SITE_CAN.set(c,o); return o; }
function drawRelicGround(){ for(const c of G.ents){ if(c.dead||!c.site) continue; const o=siteCanvas(c), k=TILE/o.P;
  const sm=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false; ctx.drawImage(o.can,o.x0*TILE,o.y0*TILE,o.can.width*k,o.can.height*k); ctx.imageSmoothingEnabled=sm; } }
/* ---- the rovers seen from above, at the ground's 16 pixels a tile, the nose along +x ---- */
const SITE_SPR={};
function siteSprite(site){ if(SITE_SPR[site]) return SITE_SPR[site]; const S=RELIC_SITE[site], sc=S.scale||1, P=16, W=Math.round(S.len/sc*P)+4, Hh=Math.round(S.wid/sc*P)+(site==='evac'?10:4), K='#0a0b10';   /* drawn at true size, scaled up when drawn */
  const [c,x]=pxCtx(W,Hh), R=(col,a,b,w,h)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); }, px=(col,pts)=>{ x.fillStyle=col; for(const [a,b] of pts) x.fillRect(a,b,1,1); };
  if(site==='lrv'){ const y0=2, w=Math.round(S.wid/sc*P), L=Math.round(S.len/sc*P);   /* 32×21 inside a 2px margin */
    const wheel=(a,b,fender)=>{ R(K,a-1,b-1,9,5); R('#6c727a',a,b,7,3); for(let i=0;i<7;i+=2) px('#c9ced6',[[a+i,b+1]]); px('#555b63',[[a+1,b],[a+3,b+2],[a+5,b]]);
      if(fender==='full'){ R(K,a-2,b-1,11,4); R('#d6d8d4',a-1,b,9,2); R('#b8bab6',a-1,b+1,9,1); } else if(fender==='half'){ R(K,a+3,b-1,6,4); R('#d6d8d4',a+4,b,4,2); } };   /* a fender over the mesh wheel; the right rear one lost its extension */
    R(K,4,y0+3,L-6,w-6); R('#7d8288',5,y0+4,L-8,w-8); R('#b8bcc0',5,y0+4,L-8,1); R('#b8bcc0',5,y0+w-5,L-8,1); R('#9aa0a6',5,y0+4,1,w-8); R('#9aa0a6',L-4,y0+4,1,w-8);   /* the frame round the floor pan */
    wheel(3,y0,'full'); wheel(L-9,y0,'full'); wheel(3,y0+w-3,'half'); wheel(L-9,y0+w-3,'full');
    for(const sy of [y0+5,y0+w-10]){ R(K,12,sy,7,6); R('#aeb9c6',13,sy+1,5,4); R('#8494a6',13,sy+3,5,1); px('#d8c9a0',[[14,sy+2],[16,sy+2]]); }   /* two seats, the belts */
    R(K,20,y0+8,3,w-15); R('#3a3f48',20,y0+9,2,w-17); px('#c9ced6',[[21,y0+10]]);   /* the console and its T-handle between the seats */
    R(K,24,y0+5,6,w-9); R('#c9ced6',25,y0+6,4,w-11); R('#d9a72a',25,y0+7,4,2); px('#9ec4e0',[[25,y0+11],[27,y0+12]]);   /* the relay unit under gold foil, its radiator mirrors */
    R(K,L-3,y0+8,4,4); R('#2a2c30',L-2,y0+9,2,2); px('#9ec4e0',[[L,y0+10]]);   /* the TV camera on the nose */
    { const ax=L-4, ay=y0+3; disc(x,ax,ay,5,K); disc(x,ax,ay,4,'#e6eaee'); for(let i=0;i<8;i++){ const a=i/8*Math.PI*2; px('#aab0b8',[[ax+Math.round(Math.cos(a)*3),ay+Math.round(Math.sin(a)*3)]]); } px('#7d8392',[[ax,ay]]); }   /* the umbrella antenna, ribs */
    R(K,L-5,y0+w-6,2,2); px('#d8c070',[[L-5,y0+w-6]]);   /* the low-gain antenna's foot */
    R(K,1,y0+6,5,w-12); R('#5a5f66',2,y0+7,3,w-14); R('#d8c070',2,y0+8,1,5); px('#e8e4da',[[3,y0+9],[3,y0+12],[4,y0+10]]);   /* tool pallet: tongs, a scoop, sample bags */
    for(let i=0;i<26;i++) px(i%3?'#8a8578':'#a09a8c',[[2+Math.floor(hash2(i,1,77)*(L-2)),y0+1+Math.floor(hash2(i,2,77)*(w-2))]]);   /* fifty years of dust */
  } else { const y0=6, w=Math.round(S.wid*P), L=Math.round(S.len*P);   /* 46×26, the hatch door swung out on the left (-y) side */
    for(const a of [6,20,34]) for(const sy of [y0-2,y0+w-2]){ R(K,a-1,sy-1,9,5); R('#2a2e34',a,sy,7,3); for(let i=0;i<7;i+=2) px('#4a4f58',[[a+i,sy+1]]); }   /* six balloon tyres */
    R(K,1,y0,L,w); R('#e8e4da',2,y0+1,L-2,w-2); R('#fff8ea',2,y0+1,L-2,1); R('#c9c4b8',2,y0+w-3,L-2,2);   /* the hull */
    R('#e2661a',2,y0+3,L-2,2); R('#e2661a',2,y0+w-5,L-2,2);   /* the orange bands */
    R(K,L-9,y0+2,8,w-4); R('#1c2a38',L-8,y0+3,6,w-6); R('#5f7f9a',L-7,y0+4,2,w-12); px('#ffe7a0',[[L-4,y0+w/2|0]]);   /* the cab glass from above, the drawing on the dashboard */
    R(K,8,y0+6,22,w-12); R('#d0cbbd',9,y0+7,20,w-14); R('#b8b2a4',9,y0+7,20,1);   /* the roof */
    R(K,12,y0+9,5,5); R('#2a2e34',13,y0+10,3,3); R(K,22,y0+8,4,4); R('#9ec4e0',23,y0+9,2,2);   /* roof hatch, a radiator */
    R(K,17,y0+w/2-2|0,4,4); R('#ffb347',18,(y0+w/2-1)|0,2,2);   /* the beacon */
    R(K,6,y0+5,1,4); px('#7d8392',[[6,y0+4]]);   /* antenna */
    R(K,3,y0+w-7,4,4); R('#e8c03a',4,y0+w-6,2,2); px(K,[[4,y0+w-6],[5,y0+w-5]]);   /* hazard plate */
    R(K,3,y0+5,4,4); R('#e8c03a',4,y0+6,2,2); px(K,[[4,y0+6],[5,y0+7]]);
    { const hx=20, hy=y0-1; R(K,hx,0,10,y0+1); R('#d8d2c4',hx+1,1,8,y0-1); R('#2a2622',hx+1,y0-1,8,2); }   /* the hatch door, open, and the dark doorway */
    R(K,L-1,y0+2,2,4); R('#fff3c4',L-1,y0+3,1,2); R(K,L-1,y0+w-6,2,4); R('#6a6458',L-1,y0+w-5,1,2);   /* two lamps on the nose: the left one still lit */
    for(let i=0;i<30;i++) px(i%3?'#b8b2a4':'#a8a294',[[3+Math.floor(hash2(i,3,78)*(L-6)),y0+2+Math.floor(hash2(i,4,78)*(w-4))]]);   /* dust settled on it */
  }
  return SITE_SPR[site]=c; }
function drawSite(c,now){ const spr=siteSprite(c.site), S=RELIC_SITE[c.site], k=TILE/16, T=now/1000, oy=c.site==='evac'?6:2;
  const since=c.foundAt!=null&&G.time!=null?G.time-c.foundAt:-1, bob=c.site==='lrv'&&since>=0&&since<3?Math.exp(-since*1.6)*Math.abs(Math.sin(since*9))*2:0;   /* the old rover rocks on its wire wheels when it is found */
  ctx.save(); ctx.translate(Math.round(c.x),Math.round(c.y+bob)); ctx.rotate(c.face);
  ctx.fillStyle='rgba(0,0,0,.3)'; ctx.fillRect(-S.len*TILE/2+3,-S.wid*TILE/2+4,S.len*TILE,S.wid*TILE);   /* its shadow */
  const sm=ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled=false; const ks=k*(S.scale||1); ctx.drawImage(spr,-S.len*TILE/2-2*ks,-S.wid*TILE/2-oy*ks,spr.width*ks,spr.height*ks); ctx.imageSmoothingEnabled=sm;
  ctx.globalCompositeOperation='lighter';
  if(c.site==='lrv'){ const t=(T+c.id*0.37)%S.glintEvery; if(t<0.3){ const q=Math.sin(t/0.3*Math.PI), spots=[[S.len*TILE/2-8,-S.wid*TILE/2+6],[2,-4],[-4,6]], s=spots[Math.floor(T/S.glintEvery+c.id)%3];   /* the sun catches the antenna, the gold foil, a mirror */
      ctx.fillStyle=`rgba(255,246,210,${q})`; ctx.fillRect(s[0]-1,s[1]-4,2,8); ctx.fillRect(s[0]-4,s[1]-1,8,2); } }
  else { const L=evacLight(c,T);
    if(L.beacon>0){ const g=ctx.createRadialGradient(-2,0,0,-2,0,14); g.addColorStop(0,'rgba(255,180,70,.75)'); g.addColorStop(1,'rgba(255,140,40,0)'); ctx.fillStyle=g; ctx.fillRect(-16,-14,28,28); }
    if(L.lamp>0){ ctx.fillStyle=`rgba(255,243,196,${Math.min(1,L.lamp)})`; ctx.fillRect(S.len*TILE/2-3,-S.wid*TILE/2+5,4,5); }
    if(L.cab>0){ const g=ctx.createRadialGradient(S.len*TILE/2-10,0,0,S.len*TILE/2-10,0,22); g.addColorStop(0,`rgba(255,214,140,${0.6*L.cab})`); g.addColorStop(1,'rgba(255,190,100,0)'); ctx.fillStyle=g; ctx.fillRect(S.len*TILE/2-32,-22,44,44);
      const h=ctx.createRadialGradient(6,-S.wid*TILE/2-2,0,6,-S.wid*TILE/2-2,16); h.addColorStop(0,`rgba(255,214,140,${0.5*L.cab})`); h.addColorStop(1,'rgba(255,190,100,0)'); ctx.fillStyle=h; ctx.fillRect(-10,-S.wid*TILE/2-18,32,30); } }   /* light out of the cab glass and the open hatch */
  ctx.globalCompositeOperation='source-over'; ctx.restore(); }
/* the lamp's beam on the ground (after the helmet lamps, before the fog) */
function drawRelicLights(now){ const T=now/1000, dk=!!G.mission.dark;
  for(const c of G.ents){ if(c.dead||c.site!=='evac') continue; const L=evacLight(c,T); if(!(L.lamp>0)) continue; const S=RELIC_SITE.evac, p=evacLamp(c), R=S.lamp*TILE;
    if(p.x<G.cam.x-R||p.x>G.cam.x+viewW()+R||p.y<G.cam.y-R||p.y>G.cam.y+viewH()+R) continue;
    const g=ctx.createRadialGradient(p.x,p.y,3,p.x,p.y,R), a=S.lampA*Math.min(1.3,L.lamp)*(dk?1:0.35); g.addColorStop(0,`rgba(255,236,176,${a})`); g.addColorStop(0.5,`rgba(255,220,150,${a*0.35})`); g.addColorStop(1,'rgba(255,210,140,0)');
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g; ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.arc(p.x,p.y,R,p.a-S.lampArc,p.a+S.lampArc); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation='source-over'; } }
/* over the fog, in the dark: the lamp seen from far off, a glimmer that comes and goes (only while the rover itself is out of sight) */
function drawRelicGlimmer(now){ if(!G.mission.dark||G.side!=='corps') return; const T=now/1000, W=G.map.w;
  for(const c of G.ents){ if(c.dead||c.site!=='evac') continue; const L=evacLight(c,T), p=evacLamp(c); if(!(L.lamp>0.2)||G.vis[Math.floor(p.y/TILE)*W+Math.floor(p.x/TILE)]) continue;
    const S=RELIC_SITE.evac; if(!G.ents.some(u=>u.kind==='unit'&&!u.dead&&u.faction==='corps'&&Math.hypot(u.x-p.x,u.y-p.y)<S.glimmer*TILE)) continue;
    const a=0.35*L.lamp*(0.6+0.4*Math.sin(T*1.7+c.id)), g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,18); g.addColorStop(0,`rgba(255,240,190,${a})`); g.addColorStop(1,'rgba(255,220,150,0)');
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g; ctx.fillRect(p.x-18,p.y-18,36,36); ctx.fillStyle=`rgba(255,250,220,${a*1.6})`; ctx.fillRect(Math.round(p.x)-1,Math.round(p.y)-1,2,2); ctx.globalCompositeOperation='source-over'; } }
/* ---- the Mesh Wheel ---- */
function wheelTick(c,dt){ const near=G.ents.some(u=>u.kind==='unit'&&!u.dead&&u.faction==='corps'&&dist(u,c)<RELIC_SITE.wheelShy*TILE); c.curl=clamp((c.curl||0)+(near?dt*1.5:-dt*0.4),0,1); }   /* the threads curl back from a soldier, slowly reach out again */
/* the threads tear when the wheel is lifted out of the hypha: a few purple and green specks */
function wheelTorn(c){ for(let i=0;i<10;i++) G.fx.push({k:'spark',x:c.x+rand(-10,10),y:c.y+rand(-4,6),vx:rand(-30,30),vy:rand(-40,-5),t:0.8,max:0.8,col:i%2?'#a6ff4a':'#c58cff'});
  if(typeof v3Active==='function'&&v3Active()){ const x=c.x/TILE, z=c.y/TILE, y=v3H(x,z); for(let i=0;i<12;i++) V3.smoke.push({ x:x+rand(-0.25,0.25), y:y+0.05, z:z+rand(-0.2,0.2), t:0, life:0.9, sz:0.07, col:i%2?'#a6ff4a':'#c58cff', a:0.85, rise:0.7 }); } }   /* in 3D: spores puff up where the threads tore */
function drawWheel(c,now){ const a=ARTC['relic:wheel'], T=now/1000, k=1-(c.curl||0), cx=c.x, cy=c.y-4, x0=Math.round(cx-a.width), y0=Math.round(cy-a.height+1);
  /* a purple stain of hypha it lies in */
  const st=ctx.createRadialGradient(cx,cy+3,2,cx,cy+3,26); st.addColorStop(0,'rgba(70,30,90,.55)'); st.addColorStop(1,'rgba(70,30,90,0)'); ctx.fillStyle=st; ctx.beginPath(); ctx.ellipse(cx,cy+3,28,16,0,0,Math.PI*2); ctx.fill();
  /* threads reaching from the rim into the ground: they sway, and curl back in when a soldier comes close */
  for(let i=0;i<6;i++){ const ang=i/6*Math.PI*2+0.4, len=(10+7*hash2(i,c.id,5))*(0.2+0.8*k), sw=Math.sin(T*1.3+i*1.7)*0.3*k;
    const sx=cx+Math.cos(ang)*15, sy=cy+2+Math.sin(ang)*9, ex=sx+Math.cos(ang+sw)*len, ey=sy+Math.sin(ang+sw)*len*0.6, mx=(sx+ex)/2+Math.sin(T*2+i)*3*k, my=(sy+ey)/2+Math.cos(T*1.7+i)*2*k;
    ctx.lineWidth=2; ctx.strokeStyle='rgba(60,30,80,.8)'; ctx.beginPath(); ctx.moveTo(sx,sy); ctx.quadraticCurveTo(mx,my,ex,ey); ctx.stroke();
    ctx.lineWidth=1; ctx.strokeStyle='rgba(197,140,255,.75)'; ctx.beginPath(); ctx.moveTo(sx,sy); ctx.quadraticCurveTo(mx,my,ex,ey); ctx.stroke();
    const q=(T*0.6+i/6)%1; if(k>0.3){ const t=q, bx=(1-t)*(1-t)*sx+2*(1-t)*t*mx+t*t*ex, by=(1-t)*(1-t)*sy+2*(1-t)*t*my+t*t*ey; ctx.fillStyle=`rgba(190,255,120,${0.8*k*(1-q)})`; ctx.fillRect(Math.round(bx),Math.round(by),2,2); } }   /* a pulse running out along each thread */
  ctx.drawImage(a,x0,y0,a.width*2,a.height*2);
  /* pulses running round the weave, light spots under the skin that come and go */
  ctx.globalCompositeOperation='lighter'; const dim=0.45+0.55*k;
  for(let i=0;i<4;i++){ const q=(T*0.3+i/4)%1, ang=q*Math.PI*2, px=cx+Math.cos(ang)*13, py=cy+2+Math.sin(ang)*8.5; ctx.fillStyle=`rgba(190,255,120,${0.9*dim})`; ctx.fillRect(Math.round(px)-1,Math.round(py)-1,3,2); ctx.fillStyle=`rgba(166,255,74,${0.28*dim})`; ctx.fillRect(Math.round(px)-4,Math.round(py)-3,9,6); }
  for(let i=0;i<5;i++){ const ph=(T*0.5+hash2(i,c.id,9))%1, on=Math.sin(ph*Math.PI); if(on<0.1) continue; const ang=hash2(i,Math.floor(T*0.5+hash2(i,c.id,9)),3)*Math.PI*2; ctx.fillStyle=`rgba(197,140,255,${0.8*on*dim})`; ctx.fillRect(Math.round(cx+Math.cos(ang)*12),Math.round(cy+2+Math.sin(ang)*7),2,2); }
  ctx.globalCompositeOperation='source-over'; }
/* ---- Intel pictures (21b-intel-anim.js): the rovers stand still with their tracks behind them; the old one catches the sun, the colony
   rover's lamp flickers, its beacon blinks and now and then the cab light stutters; the Mesh Wheel's pulses run round its weave ---- */
INTEL_SCENES['art:relic:lrv']=(c,t)=>{ const y=IA_GROUND; c.fillStyle='rgba(20,18,16,.35)'; c.fillRect(-30,y-5,44,1); c.fillRect(-30,y-2,44,1);   /* its wheel tracks */
  iaShadow(c,24,y,22); const a=iaArt(c,'relic:lrv',24,y+1,46); const g=(t%2.6)/2.6; if(g<0.15&&a) iaGlow(c,24+15,a.top+2,4+g*40,'rgba(255,250,220,'+(0.7-g*4)+')'); };   /* the umbrella antenna catches the sun */
INTEL_SCENES['art:relic:evac']=(c,t)=>{ const y=IA_GROUND, L=evacLight({ found:false },t);
  c.fillStyle='rgba(20,18,16,.35)'; c.fillRect(-30,y-5,40,2); c.fillRect(-30,y-1,40,2); iaShadow(c,24,y,23);
  const a=iaArt(c,'relic:evac',24,y+1,46); if(!a) return; const sx=a.w/32, x0=24-a.w/2, y0=a.top;
  c.globalCompositeOperation='lighter'; const lx=x0+30.5*sx, ly=y0+10*sx, R=26, gr=c.createRadialGradient(lx,ly,1,lx,ly,R); gr.addColorStop(0,`rgba(255,236,176,${0.55*L.lamp})`); gr.addColorStop(1,'rgba(255,220,150,0)');
  c.fillStyle=gr; c.beginPath(); c.moveTo(lx,ly); c.arc(lx,ly,R,-0.25,0.35); c.closePath(); c.fill();   /* the beam */
  if(L.beacon) iaGlow(c,x0+15.5*sx,y0+3.5*sx,7,'rgba(255,180,70,.8)');
  const cab=(t%9)<1.2?(Math.sin(t*40)>-0.3?0.8:0.2):0; if(cab) iaGlow(c,x0+15*sx,y0+9*sx,9,`rgba(255,214,140,${cab})`);   /* someone opens the hatch: the cab light */
  c.globalCompositeOperation='source-over'; };
INTEL_SCENES['art:relic:wheel']=(c,t)=>{ const y=IA_GROUND; c.fillStyle='rgba(70,30,90,.45)'; c.beginPath(); c.ellipse(24,y-2,22,6,0,0,Math.PI*2); c.fill();
  c.strokeStyle='rgba(197,140,255,.7)'; c.lineWidth=1; for(let i=0;i<5;i++){ const s=i<2?-1:1, x0=24+s*(12+i%2*3), sw=Math.sin(t*1.3+i)*2; c.beginPath(); c.moveTo(x0,y-3); c.quadraticCurveTo(x0+s*5,y-1+sw*0.3,x0+s*(9+i*1.5),y+sw*0.5); c.stroke(); }
  const a=iaArt(c,'relic:wheel',24,y+2,34); if(!a) return; c.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){ const q=(t*0.3+i/4)%1, ang=q*Math.PI*2; iaGlow(c,24+Math.cos(ang)*13,a.top+a.h*0.56+Math.sin(ang)*8,4,'rgba(190,255,120,.85)'); }
  c.globalCompositeOperation='source-over'; };
