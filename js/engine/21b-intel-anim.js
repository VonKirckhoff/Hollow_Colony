'use strict';
/* ---------- 21b. Intel: a little moving picture for every entry ----------
   Every picture in Intel (the list on the left and the big card on the right) with a data-anim key gets a canvas that plays a short
   looping scene: a Trooper who fires a burst now and then, a hive that beats on its creep, a Sentry Gun that turns and fires…
   The scenes are drawn from the game's own sprites (SPR) and art (ARTC) plus a few effects, in a 48×48 box, and they hold no
   state: everything follows from the clock, so a scene looks the same whenever you open it. One animation frame loop draws every
   canvas while the Intel screen is open. With "reduce motion" on in the system, the pictures stand still.
   A key is a unit or building type, an INTEL_EXTRA id, crew_<type> (the Osprey crew), vial:<colour>, art:<ART key> (a relic) or
   one of the extra scene names below; an unknown key shows its picture bobbing gently. */
const IA_BOX=48, IA_GROUND=42;
const iaReduce=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
/* a number in [0,1) that is always the same for the same arguments (particles without state) */
function iaHash(a,b){ const x=Math.sin(a*127.1+b*311.7)*43758.5453; return x-Math.floor(x); }
const iaCyc=(t,p)=>({ k:Math.floor(t/p), p:(t%p)/p, s:t%p });   /* which round of a loop, and how far into it */
/* draw a sprite standing on (x, y): its feet at y, centred on x */
function iaSprite(c,key,x,y,sc,face,o={}){ const sp=SPR[key]; if(!sp) return null; const w=sp.w*sc, h=sp.h*sc;
  if(o.alpha!=null) c.globalAlpha=o.alpha;
  c.save(); c.translate(Math.round(x),Math.round(y)); if(o.rot) c.rotate(o.rot); if(o.sx||o.sy) c.scale(o.sx||1,o.sy||1);
  const oy=o.mid?-h/2:-h; c.drawImage(face>0?sp.img:sp.flip,-w/2,oy,w,h); if(o.flash){ c.globalAlpha=o.flash; c.drawImage(face>0?sp.flash:sp.flashFlip,-w/2,oy,w,h); }
  if(o.over) o.over(c,w,oy); c.restore(); c.globalAlpha=1; return { w, h, top:y-h }; }
function iaArt(c,key,x,y,fit,o={}){ const a=ARTC[key]; if(!a) return null; const sc=o.sc||Math.min(fit/a.width,fit/a.height), w=a.width*sc, h=a.height*sc;
  c.save(); c.translate(Math.round(x),Math.round(y)); if(o.sx||o.sy) c.scale(o.sx||1,o.sy||1); if(o.alpha!=null) c.globalAlpha=o.alpha; c.drawImage(a,-w/2,-h,w,h); c.restore(); return { w, h, top:y-h }; }
function iaShadow(c,x,y,rx){ c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y,rx,rx*0.4,0,0,Math.PI*2); c.fill(); }
function iaGlow(c,x,y,r,col){ const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,col); g.addColorStop(1,'rgba(0,0,0,0)'); c.globalCompositeOperation='lighter'; c.fillStyle=g; c.fillRect(x-r,y-r,r*2,r*2); c.globalCompositeOperation='source-over'; }
function iaDot(c,x,y,col,s=1){ c.fillStyle=col; c.fillRect(Math.round(x),Math.round(y),s,s); }
function iaRing(c,x,y,r,col,a){ c.globalAlpha=Math.max(0,a); c.strokeStyle=col; c.lineWidth=1; c.beginPath(); c.ellipse(x,y,r,r*0.45,0,0,Math.PI*2); c.stroke(); c.globalAlpha=1; }
function iaUnitScale(key,max=26){ const sp=SPR[key]; return sp?Math.min(2,max/sp.h,40/sp.w):2; }
/* a soldier who fires now and then: bursts of `shots` rounds every `every` seconds (a Gunner fires longer, a Pyro a flame) */
function iaShooter(c,t,key,o={}){ const sc=iaUnitScale(key), x=17, y=IA_GROUND, cy=iaCyc(t,o.every||2.4), look=iaCyc(t,5.3);
  const face=look.p>0.82&&look.p<0.9?-1:1, firing=face>0&&cy.s<(o.burst||0.45);
  iaShadow(c,x,y,7); const s=iaSprite(c,key,x,y,sc,face,{ sy:1+(firing?0:0.02*Math.sin(t*2.2)) }); if(!s) return;
  const mx=x+s.w*0.48, my=s.top+s.h*0.5;
  if(o.flame){ const fx=x+s.w*0.4; if(firing) for(let i=0;i<16;i++){ const q=((t*3+iaHash(i,cy.k))%1), d=q*16, sp=(iaHash(i,7)-0.5)*q*10;
      c.globalAlpha=1-q; iaDot(c,fx+d,my+sp,q<0.3?'#fff2a8':q<0.6?'#ffb347':'#ff5a2a',q<0.5?2:3); } c.globalAlpha=1; if(firing) iaGlow(c,fx+8,my,12,'rgba(255,150,60,.35)'); return; }
  if(firing){ const step=o.step||0.13, n=Math.floor(cy.s/step), ph=(cy.s%step)/step;
    if(ph<0.45){ iaGlow(c,mx+1,my,6,'rgba(255,220,120,.8)'); iaDot(c,mx,my-1,'#fff6c8',2); c.strokeStyle='rgba(255,230,150,.7)'; c.beginPath(); c.moveTo(mx+3,my); c.lineTo(IA_BOX,my+(iaHash(n,cy.k)-0.5)*3); c.stroke(); }
    for(let j=0;j<=n;j++){ const a=(cy.s-j*step)/0.5; if(a>1) continue; iaDot(c,mx-6-a*5,my-2-a*9+a*a*14,'#ffd23f'); } } }
function iaPulse(c,t,key,o={}){ const y=IA_GROUND, x=24, b=1+(o.amp||0.05)*Math.sin(t*(o.speed||3)); iaShadow(c,x,y,o.shadow||8);
  if(SPR[key]) iaSprite(c,key,x,y,iaUnitScale(key,o.max||26),1,{ sx:2-b, sy:b }); else iaArt(c,key,x,y,o.fit||36,{ sx:2-b, sy:b }); }
function iaHive(c,t){ const y=IA_GROUND, x=24, beat=Math.max(0,Math.sin(t*3.2))**6, b=1+0.06*beat;
  c.fillStyle='rgba(110,60,140,.55)'; c.beginPath(); c.ellipse(x,y,22,6,0,0,Math.PI*2); c.fill();
  c.strokeStyle='rgba(195,139,255,.55)'; for(let i=0;i<7;i++){ const a=i/7*Math.PI*2+0.3, L=14+6*Math.sin(t*0.8+i); c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+Math.cos(a)*L*0.5,y+Math.sin(a)*3+2,x+Math.cos(a)*L,y+Math.sin(a)*4); c.stroke(); }
  iaGlow(c,x,y-12,14+beat*4,'rgba(166,255,74,'+(0.12+beat*0.2)+')'); iaArt(c,'hive',x,y+2,34,{ sx:2-b, sy:b });
  for(let i=0;i<4;i++){ const q=(t*0.4+i/4)%1; c.globalAlpha=1-q; iaDot(c,x-12+iaHash(i,3)*24,y-6-q*30,'#c38bff'); } c.globalAlpha=1; }
function iaEgg(c,t){ const cy=iaCyc(t,3.5), open=cy.p<0.5?0:Math.sin((cy.p-0.5)*2*Math.PI); iaShadow(c,24,IA_GROUND,8);
  if(open>0) iaGlow(c,24,IA_GROUND-10,8+open*6,'rgba(166,255,74,'+(0.3+open*0.4)+')'); iaArt(c,'egg',24,IA_GROUND,26,{ sx:1+open*0.15, sy:1-open*0.1 });
  if(open>0.5) for(let i=0;i<3;i++){ const q=(t*1.5+i/3)%1; iaDot(c,20+i*4,IA_GROUND-14+q*12,'rgba(166,255,74,.8)'); } }
function iaHeart(c,t){ drawMatronSeed(c,24,IA_GROUND,t); }   /* the Matron's Seed (31-rogue.js) */
/* the Osprey crew in a wedge; now and then the last one breaks off in a cloud of smoke */
function iaRaiders(c,t){ const cy=iaCyc(t,4.5), x0=31, y=IA_GROUND-1, slots=[[0,0],[-9,-4],[-9,4]];   /* a wedge marching on the spot, dust behind */
  for(let i=0;i<5;i++){ const q=(t*1.2+i/5)%1; c.globalAlpha=0.35*(1-q); c.fillStyle='#8a7d68'; c.beginPath(); c.arc(x0-14-q*12,y+2-q*3,1+q*2,0,Math.PI*2); c.fill(); } c.globalAlpha=1;
  slots.forEach(([dx,dy],i)=>{ const x=x0+dx, yy=y+dy, b=Math.floor(t*8+i)%2; const gone=i===2&&cy.s>2.2&&cy.s<4.2;
    if(gone){ if(cy.s<3.2){ const q=cy.s-2.2; for(let j=0;j<6;j++){ c.globalAlpha=0.7*(1-q); c.fillStyle='#8b8f99'; c.beginPath(); c.arc(x+(iaHash(j,cy.k)-0.5)*8,yy-6-q*6*iaHash(j,2),3+q*4,0,Math.PI*2); c.fill(); } c.globalAlpha=1; } return; }
    iaShadow(c,x,yy,5); iaSprite(c,'crew_'+(i===0?'pyro':'trooper'),x,yy-b,1.5,1); }); }
function iaSentry(c,t){ const x=24, y=IA_GROUND, cy=iaCyc(t,1.9); iaShadow(c,x,y,9); iaArt(c,'sentry',x,y,26);
  if(cy.s<0.5){ const n=Math.floor(cy.s/0.12), ph=(cy.s%0.12)/0.12; if(ph<0.5){ iaGlow(c,x+12,y-14,6,'rgba(255,220,120,.8)'); c.strokeStyle='rgba(255,230,150,.7)'; c.beginPath(); c.moveTo(x+13,y-14); c.lineTo(IA_BOX,y-14+(iaHash(n,cy.k)-0.5)*4); c.stroke(); } }
  c.globalAlpha=0.5+0.3*Math.sin(t*2); iaDot(c,x-1,y-20,'#ff5a4f',2); c.globalAlpha=1; }
function iaRelay(c,t){ const x=24, y=IA_GROUND; iaShadow(c,x,y,10); const s=iaArt(c,'relay',x,y,34); const top=s?s.top+3:10;
  for(let i=0;i<3;i++){ const q=(t*0.6+i/3)%1; iaRing(c,x,top,2+q*18,'#7fdfff',0.8-q); } }
/* a building's own tiles under it (n×n), the floor seen at a slant: rows of tiles going back, a dark seam round each */
function iaTiles(c,cx,gy,n,tw,dh=3){ for(let r=0;r<n;r++){ const y0=gy-(n-r)*dh+dh*0.5, sh=(n-r)*1.2; for(let k=0;k<n;k++){ const x0=cx-n*tw/2+k*tw+sh;
    c.fillStyle=(r+k)%2?'#2b2e39':'#30333f'; c.beginPath(); c.moveTo(x0+0.5,y0+0.5); c.lineTo(x0+tw-0.5,y0+0.5); c.lineTo(x0+tw-1.7,y0+dh-0.5); c.lineTo(x0-0.7,y0+dh-0.5); c.closePath(); c.fill(); } } }
function iaHq(c,t){ const x=24, y=IA_GROUND; iaTiles(c,x,y+4,BUILDINGS.hq.size||3,14); iaShadow(c,x,y,16); const s=iaArt(c,'hq',x,y,38); const dx=x+8, dy=(s?s.top:6)+4, a=t*1.6;
  c.strokeStyle='#cfd8e0'; c.beginPath(); c.moveTo(dx-Math.cos(a)*4,dy); c.lineTo(dx+Math.cos(a)*4,dy-2); c.stroke(); iaDot(c,dx+Math.cos(a)*4-0.5,dy-2.5,'#5fe3b0'); }
function iaGenerator(c,t){ const x=24, y=IA_GROUND; iaShadow(c,x,y,10); iaArt(c,'generator',x,y,30); const cy=iaCyc(t,0.22);
  iaGlow(c,x,y-12,16,'rgba(255,230,140,'+(0.15+0.1*Math.sin(t*20))+')');
  if(iaHash(cy.k,1)<0.6){ c.strokeStyle='#bfefff'; c.beginPath(); let px=x-8, py=y-18; c.moveTo(px,py); for(let i=0;i<5;i++){ px+=4; py+=(iaHash(cy.k,i+2)-0.5)*6; c.lineTo(px,py); } c.stroke(); } }
function iaCharge(c,t){ const x=24, y=IA_GROUND; iaShadow(c,x,y,7); iaArt(c,'charge',x,y,20); const p=(t%6)/6;
  c.strokeStyle='#ffb347'; c.beginPath(); c.arc(x,y-22,5,-Math.PI/2,-Math.PI/2+(1-p)*Math.PI*2); c.stroke(); if(Math.sin(t*(6+p*20))>0) iaGlow(c,x,y-9,5,'rgba(255,80,60,.9)'); }
function iaUplink(c,t){ const x=24, y=IA_GROUND, p=(t%5)/5; iaArt(c,'uplink',x,y,30); const col=p<0.8?'#ffb347':'#5fe3b0';
  c.strokeStyle='rgba(255,255,255,.15)'; c.beginPath(); c.ellipse(x,y-6,16,7,0,0,Math.PI*2); c.stroke();
  c.strokeStyle=col; c.lineWidth=2; c.beginPath(); c.ellipse(x,y-6,16,7,0,-Math.PI/2,-Math.PI/2+Math.min(1,p/0.8)*Math.PI*2); c.stroke(); c.lineWidth=1;
  if(p>=0.8) iaGlow(c,x,y-10,14,'rgba(95,227,176,.4)'); iaShadow(c,10,y,4); iaSprite(c,'trooper',10,y,1.5,1); }
function iaChargeSite(c,t){ const x=24, y=IA_GROUND; iaArt(c,'chargesite',x,y,22); iaRing(c,x,y-4,6+3*Math.sin(t*3),'#ffb347',0.7); }
/* ---------- the dropship: one landing and take-off, the same in 2D and in 3D (ia3Ship in 21c) ----------
   iaShipAt(t): where it is on a 10 s loop. x and alt in pixels of the ship's art (56 long, nose to the right): it comes in from the
   left high up, turns its engines down, lowers its legs and sets down; the ramp at the tail opens, a Trooper walks off to the left,
   the ramp shuts, it lifts off, turns its engines back and climbs away to the right. man: where the Trooper is (art pixels), or null. */
const iaSm=(a,b,v)=>iaEase((v-a)/(b-a));
function iaShipAt(t){ const s=((t%10)+10)%10; let x=0, alt=0, tilt=1, thrust=0.35, legs=1, ramp=0, pitch=0, gone=false, man=null, walk=false, beams=0;
  if(s<2.6){ const q=s/2.6, k=1-q; x=-62*k*k; alt=6+34*k*k; tilt=iaSm(0.1,0.6,q); thrust=1; legs=iaSm(0.7,1,q); beams=1; }
  else if(s<3.2){ alt=6*(1-iaSm(2.6,3.2,s)); thrust=1-0.65*iaSm(2.9,3.2,s); }
  else if(s<6.4){ ramp=iaSm(3.2,3.6,s)*(1-iaSm(5.9,6.3,s)); thrust=0.35; }
  else if(s<7.2){ const q=iaSm(6.4,7.2,s); alt=8*q; legs=1-q; thrust=1; }
  else if(s<9.6){ const q=(s-7.2)/2.4; x=72*q*q; alt=8+32*q*q; tilt=1-iaSm(0,0.6,q); pitch=Math.sin(Math.min(1,q*2.2)*Math.PI/2)*(1-0.6*q); thrust=1; legs=0; }
  else gone=true;
  if(s>=3.6){ man=-34-Math.min(2.2,s-3.6)*11; walk=s<5.8; }
  return { s, x, alt, tilt, thrust, legs, ramp, pitch, gone, man, walk, beams, manA:s>9.4?Math.max(0,1-(s-9.4)/0.6):1 }; }
/* the ship in 2D, side on: art scaled by sc, its middle at box x cx, the ground at gy */
function iaShip2D(c,t,P,cx,gy,sc){ const a=ARTC.dropship; if(!a||P.gone) return; const w=a.width*sc, h=a.height*sc, x=cx+P.x*sc, by=gy-h*0.5-(P.alt+3*P.legs)*sc;
  c.globalAlpha=Math.max(0.12,0.5-P.alt/80); c.fillStyle='#000'; c.beginPath(); c.ellipse(x+P.alt*sc*0.3,gy,w*0.42,2+sc*2,0,0,Math.PI*2); c.fill(); c.globalAlpha=1;
  if(P.tilt>0.5&&P.alt<14&&P.thrust>0.5) iaRing(c,x,gy,(10+P.alt)*sc*1.4+Math.sin(t*20),'#ffd9a0',0.4*(1-P.alt/14));   /* hot air blowing over the ground */
  if(P.legs>0){ c.fillStyle='#0a0b10'; for(const lx of [-0.3,-0.1,0.18,0.3]) c.fillRect(Math.round(x+lx*w),Math.round(by+h*0.38),Math.max(1,Math.round(1.6*sc)),Math.round(P.legs*5*sc)); }
  if(P.ramp>0){ c.fillStyle='#1e2028'; c.beginPath(); c.moveTo(x-w*0.42,by+h*0.2); c.lineTo(x-w*0.42-P.ramp*12*sc,by+h*0.2+P.ramp*(gy-by-h*0.2)); c.lineTo(x-w*0.3,by+h*0.42); c.fill();
    c.fillStyle='#f2c230'; c.fillRect(Math.round(x-w*0.42-P.ramp*12*sc),Math.round(by+h*0.2+P.ramp*(gy-by-h*0.2))-1,Math.max(1,Math.round(2*sc)),2); }
  c.save(); c.translate(Math.round(x),Math.round(by)); if(P.pitch) c.rotate(-P.pitch*0.25); c.drawImage(a,Math.round(-w/2),Math.round(-h/2),Math.round(w),Math.round(h));
  const f=0.6+0.4*Math.sin(t*25); c.globalCompositeOperation='lighter';
  const down=P.tilt*P.thrust, back=(1-P.tilt)*P.thrust;
  for(const py of [-0.4,0.4]){ if(down>0.02){ const g=c.createRadialGradient(-w*0.09,h*0.45,0,-w*0.09,h*0.45,(4+6*down)*sc*f); g.addColorStop(0,`rgba(255,200,120,${0.8*down})`); g.addColorStop(1,'rgba(255,90,30,0)'); c.fillStyle=g; c.fillRect(-w*0.09-12*sc,h*0.45-12*sc,24*sc,24*sc); }
    if(back>0.02){ const L=(14+18*back)*sc*f, g=c.createLinearGradient(-w*0.32,py*h*0.5,-w*0.32-L,py*h*0.5); g.addColorStop(0,`rgba(255,200,120,${0.8*back})`); g.addColorStop(1,'rgba(255,90,30,0)'); c.fillStyle=g; c.beginPath(); c.ellipse(-w*0.32-L/2,py*h*0.5,L/2,2.5*sc,0,0,Math.PI*2); c.fill(); } }
  c.globalCompositeOperation='source-over';
  if(Math.floor(t*2.5)%2===0){ iaDot(c,-1,-h/2,'#ff5a4f',Math.max(1,Math.round(sc*2))); iaDot(c,-1,h/2-2,'#5fe3b0',Math.max(1,Math.round(sc*2))); }
  c.restore();
  if(P.beams&&P.alt>8) iaGlow(c,x+w*0.6+P.alt*sc*0.4,gy,10*sc,'rgba(255,240,200,.25)'); }
function iaShipMan(c,t,P,cx,gy,sc){ if(P.man==null) return; const x=cx+P.man*sc, ms=Math.max(1,sc*2.2); iaShadow(c,x,gy,5*ms/1.3);
  iaSprite(c,'trooper',x,gy-(P.walk?Math.floor(t*8)%2:0),ms,-1,{ alpha:P.manA }); }
function iaLz(c,t){ const x=24, y=IA_GROUND, P=iaShipAt(t), sc=0.6; iaArt(c,'lz',x,y+4,40); iaShip2D(c,t,P,x,y,sc); iaShipMan(c,t,P,x,y,sc); }
function iaDropship(c,t){ const x=24, y=IA_GROUND, P=iaShipAt(t), sc=0.75; iaShip2D(c,t,P,x,y,sc); iaShipMan(c,t,P,x,y,sc); }
function iaBarricade(c,t){ const cy=iaCyc(t,2.2), hit=cy.s<0.15; iaShadow(c,24,IA_GROUND,10); iaArt(c,'barricade',24+(hit?1:0),IA_GROUND,26);
  if(cy.s<0.4) for(let i=0;i<5;i++){ const q=cy.s/0.4, a=-Math.PI*(0.2+iaHash(i,cy.k)*0.6); c.globalAlpha=1-q; iaDot(c,32+Math.cos(a)*q*8,IA_GROUND-12+Math.sin(a)*q*8,'#ffd23f'); } c.globalAlpha=1; }
function iaShaft(c,t){ const x=24, y=IA_GROUND; iaArt(c,'shaft',x,y+2,36); const cy=iaCyc(t,3.4);
  if(cy.s<1.4) for(let i=0;i<7;i++){ const q=cy.s/1.4; c.globalAlpha=0.5*(1-q); c.fillStyle='#8a7d68'; c.beginPath(); c.arc(x+(iaHash(i,cy.k)-0.5)*16,y-8-q*16*iaHash(i,5),2+q*4,0,Math.PI*2); c.fill(); } c.globalAlpha=1;
  if(cy.s>1&&cy.s<2.2){ c.strokeStyle='#1a1d12'; for(let i=0;i<3;i++){ c.beginPath(); c.moveTo(x-6+i*5,y-12); c.lineTo(x-4+i*5,y-17); c.lineTo(x-2+i*5,y-13); c.stroke(); } } }
function iaTerminal(c,t){ const x=24, y=IA_GROUND; iaShadow(c,x,y,8); const s=iaArt(c,'terminal',x,y,26); const top=s?s.top:16;
  c.fillStyle='#5fe3b0'; for(let i=0;i<3;i++){ const on=iaHash(Math.floor(t*4),i)>0.35; if(on) c.fillRect(x-5,top+5+i*3,4+iaHash(Math.floor(t*4),i+5)*7|0,1); }
  iaGlow(c,x,top+8,10,'rgba(95,227,176,'+(0.15+0.1*Math.sin(t*6))+')'); }
function iaTent(c,t){ const x=24, y=IA_GROUND; iaShadow(c,x,y,14); const s=iaArt(c,'medtent',x,y,36); iaGlow(c,x,(s?s.top:10)+12,10+2*Math.sin(t*1.5),'rgba(255,90,80,'+(0.25+0.15*Math.sin(t*1.5))+')'); }
function iaWreck(c,t){ const x=24, y=IA_GROUND; iaArt(c,'wreck',x,y,40); iaGlow(c,x+4,y-10,8+3*Math.sin(t*9),'rgba(255,140,40,.4)');
  for(let i=0;i<6;i++){ const q=(t*0.35+i/6)%1; c.globalAlpha=0.5*(1-q); c.fillStyle='#4a4d55'; c.beginPath(); c.arc(x+4+Math.sin(q*4+i)*4,y-12-q*28,2+q*5,0,Math.PI*2); c.fill(); } c.globalAlpha=1; }
function iaRubble(c,t){ const cy=iaCyc(t,3.8); iaArt(c,'rubble',24,IA_GROUND,26); if(cy.s<1) for(let i=0;i<3;i++){ const q=cy.s; iaDot(c,18+i*6,4+q*q*34,'#6b6458',2); }
  if(cy.s>0.9&&cy.s<2) { c.globalAlpha=0.5*(2-cy.s); c.fillStyle='#8a7d68'; c.beginPath(); c.ellipse(24,IA_GROUND-3,6+(cy.s-0.9)*10,3,0,0,Math.PI*2); c.fill(); c.globalAlpha=1; } }
function iaDoor(c,t){ const x=24, y=IA_GROUND; iaArt(c,'door',x,y,28); if(Math.sin(t*3)>0.3) iaGlow(c,x+6,y-24,4,'rgba(255,180,70,.9)'); }
function iaMembrane(c,t){ const b=1+0.04*Math.sin(t*2.4); iaArt(c,'membrane',24,IA_GROUND,30,{ sx:2-b, sy:b }); iaGlow(c,24,IA_GROUND-12,10,'rgba(195,139,255,'+(0.12+0.08*Math.sin(t*2.4))+')'); }
/* the loyal Corps' mortar: a thump and smoke at the tube, the shell's arc, the red ring where it will land, then the blast */
function iaMortar(c,t){ const x=12, y=IA_GROUND, cy=iaCyc(t,2.8), p=cy.p, tx=35, ty=IA_GROUND-2; iaShadow(c,x,y,9); iaArt(c,'mortar',x,y,22);
  if(p<0.08){ iaGlow(c,x+5,y-17,7,'rgba(255,210,120,.9)'); }   /* the thump */
  for(let i=0;i<4;i++){ const q=p*4-i*0.15; if(q<=0||q>1) continue; c.globalAlpha=0.5*(1-q); c.fillStyle='#9a9a9a'; c.beginPath(); c.arc(x+5+i*2-q*4,y-17-q*9,1.5+q*2.5,0,Math.PI*2); c.fill(); c.globalAlpha=1; }   /* smoke */
  if(p>=0.06&&p<0.7){ const k=(p-0.06)/0.64; iaRing(c,tx,ty,5+Math.sin(t*14)*0.6,'#ff5a4f',0.5+0.4*k);   /* where it will land */
    const sx=x+5+(tx-x-5)*k, sy=(y-17)+(ty-(y-17))*k-Math.sin(k*Math.PI)*26; c.fillStyle='#0a0b10'; c.fillRect(Math.round(sx)-1,Math.round(sy)-1,3,3); iaDot(c,sx,sy,Math.floor(t*14)%2?'#ff5a4f':'#6f8240'); }
  if(p>=0.7&&p<0.95){ const q=(p-0.7)/0.25; iaGlow(c,tx,ty-3,10*(1-q*0.5),`rgba(255,140,60,${0.9*(1-q)})`);
    for(let i=0;i<7;i++){ const a=iaHash(cy.k,i)*Math.PI, r=q*12; iaDot(c,tx+Math.cos(a)*r,ty-Math.sin(a)*r*1.2+q*q*6,i%2?'#ffd23f':'#8a7a6a'); } } }
function iaChoir(c,t){ iaArt(c,'choirpod',24,IA_GROUND,28,{ sy:1+0.05*Math.sin(t*4) }); for(let i=0;i<3;i++){ const q=(t*0.5+i/3)%1; iaRing(c,24,IA_GROUND-14,3+q*20,'#c38bff',0.8-q); } }
function iaCase(c,t){ const x=24, y=IA_GROUND-2+Math.sin(t*2.2)*1.5; iaShadow(c,24,IA_GROUND,9);
  c.fillStyle='#0a0b10'; c.fillRect(x-10,y-13,21,15); c.fillStyle='#3a6f86'; c.fillRect(x-9,y-12,19,13); c.fillStyle='#7fdfff'; c.fillRect(x-1,y-11,3,11); c.fillRect(x-6,y-8,13,4);
  const g=(t%2.5)/2.5; if(g<0.3){ c.globalAlpha=1-g/0.3; c.fillStyle='#ffffff'; c.fillRect(x-9+g/0.3*19,y-12,2,13); c.globalAlpha=1; } iaGlow(c,x,y-6,12,'rgba(127,223,255,.2)'); }
function iaPad(c,t){ const x=12, y=24; c.fillStyle='#2b2a1a'; c.fillRect(x,y,24,16); for(let i=0;i<6;i++){ c.fillStyle=i%2?'#1a1a12':'#ffd23f'; c.fillRect(x+i*4,y,4,2); c.fillRect(x+i*4,y+14,4,2); }
  c.strokeStyle='#ffd23f'; c.strokeRect(x+0.5,y+0.5,23,15); iaGlow(c,x+12,y+8,10+2*Math.sin(t*2),'rgba(255,210,63,.25)'); }
function iaCrate(c,t){ const y=IA_GROUND-1+Math.sin(t*2)*1; iaShadow(c,24,IA_GROUND,7); iaArt(c,'crate',24,y,20); const g=(t%2.2)/2.2;
  if(g<0.25){ c.globalAlpha=1-g/0.25; c.fillStyle='#fff'; c.fillRect(16+g/0.25*16,y-14,2,13); c.globalAlpha=1; } c.globalAlpha=0.6+0.4*Math.sin(t*2); c.fillStyle='#ffd23f'; c.font='6px monospace'; c.fillText('+',30,y-17-((t*8)%6)); c.globalAlpha=1; }
function iaVial(c,t,col){ const x=24, y=IA_GROUND-4+Math.sin(t*2)*1.5; iaShadow(c,24,IA_GROUND,5); iaGlow(c,x,y-8,12,col==='#c38bff'?'rgba(195,139,255,.35)':'rgba(150,255,90,.35)');
  c.fillStyle='#0a0b10'; c.fillRect(x-4,y-17,9,18); c.fillStyle='#cfd8e0'; c.fillRect(x-3,y-18,7,3); c.fillStyle=col; c.fillRect(x-3,y-12,7,12);
  for(let i=0;i<3;i++){ const q=(t*0.9+i/3)%1; iaDot(c,x-2+i*2,y-1-q*10,'#e8ffd0'); } }
function iaVeil(c,t){ const a=0.45+0.25*Math.sin(t*2); iaGlow(c,24,IA_GROUND-14,18,'rgba(195,139,255,.35)'); iaSprite(c,'crew_trooper',24,IA_GROUND,iaUnitScale('crew_trooper'),1,{ alpha:a });
  c.setLineDash([2,2]); iaRing(c,24,IA_GROUND,9,'#c38bff',0.8); c.setLineDash([]); for(let i=0;i<4;i++){ const q=(t*0.6+i/4)%1; c.globalAlpha=1-q; iaDot(c,18+i*4,IA_GROUND-6-q*22,'#c38bff'); } c.globalAlpha=1; }
function iaTaint(c,t){ iaShooter(c,t,'crew_trooper'); const g=0.3+0.3*Math.sin(t*1.7); c.globalAlpha=g; c.strokeStyle='#8dff4a'; c.beginPath(); c.moveTo(14,26); c.lineTo(16,30); c.lineTo(15,35); c.moveTo(19,27); c.lineTo(18,32); c.stroke(); c.globalAlpha=1; }
function iaBob(c,t,key){ const y=IA_GROUND-1+Math.sin(t*2)*1.5; iaShadow(c,24,IA_GROUND,8); if(SPR[key]) iaSprite(c,key,24,y,iaUnitScale(key),1); else if(ARTC[key]) iaArt(c,key,24,y,30);
  const g=(t%3)/3; if(g<0.2) iaGlow(c,24,y-14,6+g*20,'rgba(255,255,255,'+(0.4-g*2)+')'); }
/* ---------- the units: one loop of states, on the same clock in 2D and in 3D (21c-intel-3d.js) ----------
   Every unit (and every member of the Osprey crew, key crew_<type>) plays the same loop: at rest, walking to and fro, attacking,
   its own special move where it has one (the Medic heals, the Engineer repairs, the Matron screeches, lays eggs and rains acid…),
   and being hit; then the Sporebag bursts and the Matron burrows and breaks out (no dying and no soldier
   falling and being patched up: Von wanted those out, Nov 2026; iaFall stays for a state that may come back).
   iaPlan(key) says which states and how long (INTEL_LOOP), iaAt(plan,t) where the clock is; the 2D picture (iaUnit) and the 3D
   model (ia3Unit) both read the same state, the same walk (iaPos) and the same beats (iaShots, iaStrike, iaSpit, iaRam, iaHits),
   so a shot, a step or a blow falls at the same moment in both pictures. */
const INTEL_LOOP = { rest:2.5, walk:3, attack:3, special:2.6, hit:1, down:2.4, up:0.8, walkRange:12 };
const IA_SOLDIER=['trooper','gunner','pyro','medic','engineer','scientist'];
const IA_MAX={ brute:36, broodmother:40, heir:30, bloater:28, crawler:22, drone:22, grazer:22, seedling:26, spitter:26, husk:26 };
const IA_GUN={ trooper:{ every:1, burst:0.45, step:0.13 }, gunner:{ every:1.5, burst:1.2, step:0.07 }, pyro:{ flame:true, every:1.5, burst:1 },
  medic:{ every:1.2, burst:0.3, step:0.15 }, engineer:{ every:1, burst:0.39, step:0.13 } };
const IA_HERD={ herdbull:{ spr:'grazerbull', max:25 }, herdcalf:{ spr:'grazerwhite', max:14 } };   /* the bull and the calf: grazers with their own coat and moves (Dec 2026) */
const iaBaseType=key=>/^crew_/.test(key)?key.slice(5):IA_HERD[key]?'grazer':key;
const iaMax=P=>IA_HERD[P.key]?IA_HERD[P.key].max:IA_MAX[P.ty]||26;
const iaSprKey=key=>IA_HERD[key]?IA_HERD[key].spr:/^crew_/.test(key)?key:((UNITS[key]&&UNITS[key].sprite)||key);
function iaPlan(key){ const ty=iaBaseType(key), d=UNITS[ty], D=INTEL_LOOP, L=[], add=(st,t,lab)=>L.push({ st, d:t, lab }); if(!d||!SPR[iaSprKey(key)]) return null;
  let kind;
  if(IA_SOLDIER.includes(ty)){ kind='soldier'; add('rest',D.rest,'At rest'); add('walk',D.walk,'Walking');
    if(ty!=='scientist') add('attack',D.attack,ty==='pyro'?'Flamer':ty==='medic'?'Sidearm':ty==='gunner'?'Machine gun':'Rifle');
    if(ty==='medic') add('heal',D.special,'Patching up'); if(ty==='engineer') add('repair',D.special,'Repairing');
    add('hit',D.hit,'Hit'); }   /* no falling and getting up (Von, Nov 2026) */
  else if(d.faction==='swarm'||ty==='grazer'){ kind='creature'; add('rest',D.rest,ty==='grazer'?'Grazing':'At rest'); add('walk',D.walk,'Walking');
    if(key==='herdbull'){ add('paw',3.4,'Scrapes and snorts'); add('kick',D.special,'Kicks'); add('ram',D.special,'Charges'); }
    else if(key==='herdcalf'){ add('yap',D.special,'Barks'); add('drag',3.2,'Drags a fallen soldier'); add('nap',D.special,'Naps'); return { key, ty, kind, L, T:L.reduce((a,x)=>a+x.d,0) }; }
    else if(ty==='grazer') add('flee',D.special,'Bolting');
    else if(ty==='seedling') add('root',D.special,'Digging in');
    else if(ty==='bloater'){}
    else add('attack',D.attack,{ crawler:'Bite', drone:'Claws', husk:'Claws', spitter:'Acid spit', brute:'Ram', broodmother:'Acid spit', heir:'Acid spit' }[ty]||'Attack');
    if(ty==='husk') add('scream',D.special*0.6,'Scream');
    if(ty==='broodmother'||ty==='heir'){ add('screech',D.special*0.7,'Screech'); add('egg',D.special*0.7,'Lays eggs'); add('rain',D.special*0.7,'Acid rain'); }
    add('hit',D.hit,'Hit');
    if(ty==='broodmother'||ty==='heir'){ add('burrow',D.down,'Burrows'); add('rise',D.up*1.5,'Breaks out'); }
    else if(ty==='bloater') add('burst',D.down,'Bursts'); }
  else return null;
  return { key, ty, kind, L, T:L.reduce((a,x)=>a+x.d,0) }; }
function iaAt(P,t){ let s=((t%P.T)+P.T)%P.T; const k=Math.floor(t/P.T);
  for(let i=0;i<P.L.length;i++){ const x=P.L[i]; if(s<x.d||i===P.L.length-1) return { st:x.st, lab:x.lab, s, d:x.d, p:Math.min(1,s/x.d), i, k, at:t-s }; s-=x.d; } }
/* where it stands (box x) and which way it faces: walking goes right, back left and home again; bolting does that twice */
function iaPos(P,S){ const R=INTEL_LOOP.walkRange, n=S.st==='walk'?1:S.st==='flee'||S.st==='ram'?2:0; if(S.st==='drag') return { x:33-iaTug(S)*17, face:1 }; if(!n) return { x:24, face:1 };
  const a=S.p*Math.PI*2*n; return { x:24+Math.sin(a)*R, face:Math.cos(a)>=0?1:-1 }; }
/* the beats of the herd: the bull's scrape and kick (when the last one began), the calf's yap (0 to 1) and its tugs at the fallen soldier (0 to 1 over the whole state) */
const iaBeat=(S,per,o=0.2)=>S.at+o+Math.floor((S.s-o)/per)*per, iaYap=S=>{ const q=((S.s%1.1)<0.7?(S.s%1.1)%0.35:1)/0.16; return q<1?Math.sin(q*Math.PI):0; };
const iaTug=S=>{ const n=6, q=S.p*n, i=Math.floor(q); return Math.min(1,(i+iaEase(Math.min(1,(q-i)/0.55)))/n); };
const iaEase=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
/* the beats both pictures share */
function iaShots(ty,S){ const o=IA_GUN[ty]||IA_GUN.trooper, cy=iaCyc(S.s,o.every), firing=cy.s<o.burst, step=o.step||0.1, n=Math.floor(cy.s/step), ph=(cy.s%step)/step;
  return { o, cy, firing, n, ph, flash:firing&&!o.flame&&ph<0.45 }; }
function iaStrike(S,per=0.75,len=0.18){ const cy=iaCyc(S.s,per); return { on:cy.s<len, q:cy.s/len, k:cy.k }; }
function iaSpit(S,per=1.5){ const cy=iaCyc(S.s,per), s=cy.s; return { wind:s<0.4?s/0.4:0, fly:s>=0.4&&s<1?(s-0.4)/0.6:-1, splash:s>=1&&s<per?(s-1)/(per-1):-1, k:cy.k }; }
function iaRam(S){ const cy=iaCyc(S.s,1.5), s=cy.s; return { wind:s<0.5?s/0.5:0, ram:s>=0.5&&s<0.85?(s-0.5)/0.35:-1, dust:s>=0.7&&s<1.3?(s-0.7)/0.6:-1, cd:s<0.5?0.5-s:2-s, k:cy.k }; }
function iaHits(S){ const s=S.s; return s<0.15?1-s/0.15:s>=0.5&&s<0.65?1-(s-0.5)/0.15:0; }
function iaFall(S){ return S.st==='down'||S.st==='die'?iaEase(Math.min(1,S.s/0.4)):S.st==='up'?1-iaEase(S.p):0; }
function iaFade(P,S){ if(S.st==='die') return 1-Math.max(0,(S.p-0.55)/0.45); if(S.i===0&&P.L[P.L.length-1].st==='burst') return Math.min(1,S.s/0.4); return 1; }   /* the Sporebag comes back after it burst */
function iaDig(S){ return S.st==='burrow'?iaEase(Math.min(1,S.s/1.2)):S.st==='rise'?1-iaEase(Math.min(1,S.s/(S.d*0.6))):0; }
/* the 2D picture of a unit in its state */
function iaUnit(c,t,key){ const P=iaPlan(key); if(!P) return; const S=iaAt(P,t), ty=P.ty, st=S.st, spk=iaSprKey(key), sp=SPR[spk], y=IA_GROUND, soldier=P.kind==='soldier';
  const sc=iaUnitScale(spk,iaMax(P)), w=sp.w*sc, h=sp.h*sc, pos=iaPos(P,S), face=pos.face, crew=/^crew_/.test(key);
  let x=pos.x, lift=0, rot=0, sx=1, sy=1, flash=0, alpha=iaFade(P,S), hidden=false;
  let over=null; if(IA_HERD[key]){ const s0=S.at+S.s, pq=(s0-iaBeat(S,0.85))/0.6, kq=(s0-iaBeat(S,0.8))/0.45, up=q=>q>=0&&q<1?Math.sin(q*Math.PI):0;
    if(st==='paw'){ rot=0.1+0.05*up(pq); x-=up(pq)*1.5; } if(st==='kick') rot=0.4*up(kq); if(st==='ram') rot=0.14*face; if(st==='yap'){ x+=2*iaYap(S); sy=1+0.14*iaYap(S); } if(st==='nap') sy=0.74+0.02*Math.sin(t*1.8); if(st==='drag') rot=0.12;
    if(key==='herdbull') over=(c,w,oy)=>{ const f=face>0?1:-1, at=(a,b,col,n=1)=>{ c.fillStyle=col; c.fillRect(f*(-w/2+(a+(f<0?n:0))*sc),oy+b*sc,n*sc,n*sc); }; at(18,0,'#0a0b10'); at(19,-1,'#e8dcc0'); at(20,0,'#0a0b10'); at(21,-1,'#e8dcc0'); at(22,6,'#ffd23f',1.4); }; }
  if(st==='walk'||st==='flee'||st==='ram') lift=Math.floor(t*(st==='walk'?8:14))%2;
  else if(st==='rest'){ sy=1+0.02*Math.sin(t*2.2); if(ty==='grazer'&&Math.sin(t*4)>0) sy=0.94; }
  const hk=st==='hit'?iaHits(S):0; if(hk){ flash=0.75*hk; x-=face*1.5*hk; }
  const fall=iaFall(S); if(fall){ if(soldier){ rot=-face*Math.PI/2*fall; x+=face*h*0.5*fall; lift+=w*0.45*fall; }   /* he lies across the middle of the picture */ else { sy*=1-0.55*fall; rot=-face*0.18*fall; } }   /* a soldier falls on his back, a creature collapses on its side */
  let dig=0, burst=null, sh=null, strike=null, spit=null, ram=null;
  if(st==='attack'){
    if(soldier) sh=iaShots(ty,S);
    else if(ty==='spitter'||ty==='broodmother'||ty==='heir'){ spit=iaSpit(S); if(spit.wind) sy=1+0.08*spit.wind; }
    else if(ty==='brute'){ ram=iaRam(S); if(ram.wind) sy=1-0.05*ram.wind; if(ram.ram>=0) x+=Math.sin(ram.ram*Math.PI)*5; }
    else { strike=iaStrike(S); if(strike.on) x+=Math.sin(strike.q*Math.PI)*3; } }
  if(st==='scream'||st==='screech'){ const q=S.s; x+=Math.sin(t*60)*(q<1?1-q:0)*0.8; sy=1+0.03*Math.sin(t*20); }
  if(st==='burrow'||st==='rise') dig=iaDig(S);
  if(st==='burst'){ if(S.s<0.5){ const q=S.s/0.5; sx=sy=1+0.3*q; flash=q*0.8; } else { hidden=true; burst=(S.s-0.5)/(S.d-0.5); } }
  if(st==='root') dig=0;
  if(key==='herdbull') iaGlow(c,x,y-h*0.5,w*0.75,'rgba(150,138,120,.34)');   /* black on black: a little light behind him */
  if(st==='drag'){ iaShadow(c,x+15,y,9); iaSprite(c,'trooper',x+15,y-4,1.2,-1,{ rot:-Math.PI/2, mid:true }); }
  /* behind the unit: the patient, the Sentry Gun being repaired */
  if(st==='heal'){ const pat=36; iaShadow(c,pat,y,9); iaSprite(c,crew?'crew_trooper':'trooper',pat,y-4,1.3,-1,{ rot:-Math.PI/2, mid:true, flash:0.25+0.25*Math.sin(t*3) }); }
  if(st==='repair') iaArt(c,'sentry',36,y,16);
  /* a pool under the fallen */
  if(fall&&st!=='up'||st==='up'&&fall>0.2){ const k=st==='up'?fall:Math.min(1,S.s/1.2); c.globalAlpha=0.55*k*alpha; c.fillStyle=soldier?'#5a0d0d':'#3d6b12'; c.beginPath(); c.ellipse(x-face*h*0.45,y,3+k*7,1.5+k*2,0,0,Math.PI*2); c.fill(); c.globalAlpha=1; }
  /* the unit itself */
  if(ty==='seedling'){ const mv=st==='walk', rooting=st==='root', rk=rooting?iaEase(Math.min(1,S.s/1.2)):0, pb=y-TENTACLES.lift*sc/2-(mv?Math.abs(Math.sin(t*4.5)):0)+rk*4,
      b=1+0.07*Math.sin(t*2), cx=x-face*(8*sc-6.5*sc); c.globalAlpha=alpha; iaShadow(c,cx,y,11);
    if(rooting) iaRing(c,cx,y,4+rk*16,'#c38bff',0.7*(1-rk*0.3));
    if(!fall){ drawTentacles(c,cx,pb,y,sc/2,t,mv,false,0,rooting); iaSprite(c,spk,x,pb+2*sc,sc,face,{ sx:2-b, sy:b, flash:flash||undefined }); drawTentacles(c,cx,pb,y,sc/2,t,mv,true,0,rooting); }
    else iaSprite(c,spk,x,y,sc,face,{ rot, alpha, flash:flash||undefined });
    c.globalAlpha=1; }
  else if(!hidden){ if(!fall) iaShadow(c,x,y,Math.max(6,w*0.35));
    if(dig){ c.save(); c.beginPath(); c.rect(0,0,IA_BOX,y+0.5); c.clip(); }
    iaSprite(c,spk,x,y-lift+dig*h*1.05,sc,face,{ rot, sx, sy, alpha, flash:flash||undefined, over });
    if(dig) c.restore(); }
  const top=y-h, mx=x+face*w*0.48, my=top+h*0.5;
  /* the herd: dust under a scraping or kicking hoof and from his nose; the calf's z's */
  if(st==='paw'||st==='kick'||st==='ram'){ const per=st==='paw'?0.85:st==='kick'?0.8:0.3, q=((S.s-0.2)%per+per)%per/per, k0=Math.floor(S.s/per), dx=st==='paw'?x+w*0.18:x-face*w*0.42;
    for(let i=0;i<5;i++){ c.globalAlpha=0.6*(1-q); c.fillStyle='#b3a58f'; c.beginPath(); c.arc(dx-(st==='paw'?1:face)*q*(5+i*1.5)+(iaHash(i,k0)-0.5)*4,y-1-q*4*iaHash(i,k0+3),1+q*2.2,0,7); c.fill(); }
    if(st==='paw'){ const n=((S.s-0.2)%1.7+1.7)%1.7/0.8; if(n<1) for(let i=0;i<4;i++){ c.globalAlpha=0.7*(1-n); c.fillStyle='#e2ded6'; c.beginPath(); c.arc(x+w*0.5+n*(4+i*1.6),y-h*0.5+(i-1.5)*n*1.6,1+n*1.8,0,7); c.fill(); } } c.globalAlpha=1; }
  if(st==='yap'&&iaYap(S)>0.1) for(let i=0;i<2;i++) iaRing(c,x+w*0.6+i*3,y-h*0.7,2+i*2,'#ffd9a0',iaYap(S));
  if(st==='nap'){ c.fillStyle='#dfe6f2'; c.font='5px sans-serif'; for(let i=0;i<3;i++){ const q=(t*0.4+i/3)%1; c.globalAlpha=Math.sin(q*Math.PI)*0.8; c.fillText('z',x+w*0.3+q*5,y-h*0.7-q*10); } c.globalAlpha=1; }
  /* in front: what it does */
  if(sh&&sh.firing){ if(sh.o.flame){ const fx=x+w*0.4; for(let i=0;i<16;i++){ const q=((t*3+iaHash(i,sh.cy.k))%1), d=q*16, s2=(iaHash(i,7)-0.5)*q*10;
        c.globalAlpha=1-q; iaDot(c,fx+d,my+s2,q<0.3?'#fff2a8':q<0.6?'#ffb347':'#ff5a2a',q<0.5?2:3); } c.globalAlpha=1; iaGlow(c,fx+8,my,12,'rgba(255,150,60,.35)'); }
    else { if(sh.flash){ iaGlow(c,mx+1,my,6,'rgba(255,220,120,.8)'); iaDot(c,mx,my-1,'#fff6c8',2); c.strokeStyle='rgba(255,230,150,.7)'; c.beginPath(); c.moveTo(mx+3,my); c.lineTo(mx+40,my+(iaHash(sh.n,sh.cy.k)-0.5)*3); c.stroke(); }
      for(let j=0;j<=sh.n;j++){ const a=(sh.cy.s-j*sh.o.step)/0.5; if(a>1) continue; iaDot(c,mx-6-a*5,my-2-a*9+a*a*14,'#ffd23f'); } } }
  if(strike&&strike.on){ c.strokeStyle='rgba(255,255,255,'+(1-strike.q)+')'; c.beginPath(); c.arc(x+face*(w*0.5+2),y-h*0.5,4,-1.2,1.2); c.stroke(); }
  if(spit){ const ox=x+w*0.4, oy=top+h*0.35, tx=42, ty2=y-2;
    if(spit.wind) iaGlow(c,ox,oy,3+spit.wind*5,'rgba(150,255,80,.6)');
    if(spit.fly>=0){ const q=spit.fly, bx=ox+q*(tx-ox), by=oy-Math.sin(q*Math.PI)*12+q*(ty2-oy); c.fillStyle='#9dff4a'; c.beginPath(); c.arc(bx,by,2,0,Math.PI*2); c.fill(); iaGlow(c,bx,by,5,'rgba(150,255,80,.5)'); }
    if(spit.splash>=0){ const q=spit.splash; c.globalAlpha=1-q; c.fillStyle='rgba(120,220,40,.6)'; c.beginPath(); c.ellipse(tx,ty2+1,3+q*3,1.5+q,0,0,Math.PI*2); c.fill(); c.globalAlpha=1; } }
  if(ram&&ram.dust>=0){ const q=ram.dust; iaRing(c,x+4,y,4+q*16,'#d3c3a6',0.7*(1-q)); for(let i=0;i<6;i++){ const a=iaHash(i,ram.k)*Math.PI; c.globalAlpha=0.6*(1-q); iaDot(c,x+4+Math.cos(a)*(5+q*12)*(i%2?1:-1),y-q*6*iaHash(i,3),'#8a7d68',2); } c.globalAlpha=1; }
  if(st==='heal'){ const pat=36; c.strokeStyle='rgba(125,255,191,'+(0.5+0.3*Math.sin(t*9))+')'; c.beginPath(); c.moveTo(x+6,my); c.lineTo(pat-2,y-6); c.stroke();
    for(let i=0;i<3;i++){ const q=(t*0.8+i/3)%1; c.globalAlpha=1-q; c.fillStyle='#7dffbf'; c.font='7px monospace'; c.fillText('+',pat-3+i*3,y-8-q*14); } c.globalAlpha=1; }
  if(st==='repair'){ const cy=iaCyc(t,0.18); for(let i=0;i<5;i++){ const q=(cy.p+i/5)%1, a=iaHash(i,cy.k)*Math.PI*2; iaDot(c,31+Math.cos(a)*q*7,y-9+Math.sin(a)*q*5-q*3,q<0.5?'#fff6c8':'#ffb347'); }
    iaGlow(c,31,y-9,7,'rgba(160,210,255,'+(0.3+0.3*Math.sin(t*30))+')'); }
  if(st==='scream'||st==='screech'){ const col=st==='scream'?'#e8e8f0':'#c38bff', hy=top+h*0.35; for(let i=0;i<3;i++){ const q=((S.s-i*0.25)%1.2)/1.2; if(S.s<i*0.25) continue; iaRing(c,x+w*0.3,hy,3+q*20,col,0.8*(1-q)); } }
  if(st==='egg'){ const q=Math.min(1,Math.max(0,(S.s-0.6)/0.5)); if(q>0){ iaShadow(c,41,y,4); iaArt(c,'egg',41,y,10+6*q,{ sy:0.6+0.4*q }); } if(S.s>0.4&&S.s<0.9) iaGlow(c,x+w*0.3,top+h*0.6,8,'rgba(166,255,74,.5)'); }
  if(st==='rain'){ for(let i=0;i<10;i++){ const q=(S.s*1.4+iaHash(i,4))%1; iaDot(c,4+iaHash(i,9)*40,2+q*(y-2),'#9dff4a'); if(q>0.92) iaRing(c,4+iaHash(i,9)*40,y,2,'#9dff4a',0.7); } }
  if(hk&&!hidden){ const n=soldier?6:5; for(let i=0;i<n;i++){ const a=iaHash(i,Math.floor(S.s*2))*Math.PI*2, r=(1-hk)*7+1; iaDot(c,x+face*w*0.2+Math.cos(a)*r,my+Math.sin(a)*r*0.7,soldier?(i%2?'#ffd23f':'#e2463a'):'#9dff4a'); } }
  if(burst){ for(let i=0;i<7;i++){ const a=i/7*Math.PI*2, r=3+burst*14; c.globalAlpha=0.55*(1-burst); c.fillStyle='rgba(150,230,60,1)'; c.beginPath(); c.arc(x+Math.cos(a)*r,y-6+Math.sin(a)*r*0.5,2+burst*4,0,Math.PI*2); c.fill(); } c.globalAlpha=1; }
  if(dig&&S.st==='burrow'&&S.s<1.4||S.st==='rise'&&dig>0){ for(let i=0;i<6;i++){ const q=(t*2+i/6)%1; c.globalAlpha=0.6*(1-q); iaDot(c,x-14+iaHash(i,5)*28,y-1-q*8,'#8a7d68',2); } c.globalAlpha=1; } }
/* ---------- Infrastructure (Dec 2026): the station's pipes, tanks and walls ----------
   A small piece of map per entry, in the characters of maps/_structures.js: laid out by structLayout and painted by structPaint, as on a
   real map, so a change there shows here too; 21c builds the same piece in 3D. icon: a smaller piece for the list. at: shifts the piece, because the window and the stencil on a panel depend on its tile. */
const INFRA_PIC = {
  piperun:     { map:['HHHHLLXL'], icon:['HLX'], man:1.5 },   /* man: a Trooper walks under the high run, at this tile */
  manifold:    { map:['LMML','.MM.'], icon:['MM','MM'] },
  rupturedmain:{ map:['ZZZ'], icon:['ZZZ'] },
  tanks:       { map:['GGLUU','GG.UU'], icon:['UU','UU'] },
  habwall:     { map:['VVVvVVV','V......'], icon:['VVV','..V'], dust:true, at:[7,8] },
  concwall:    { map:['KKKxKKK','......K'], icon:['KKK','..K'], dust:true },
  doors:       { map:['VVDDVV..KKDDKK'], icon:['VDDV'], man:3, at:[5,3] },   /* a sliding door that opens for the Trooper on his walk, and a shutter (infraDoor) */
  streetlight: { map:['......','......'], icon:['..','..'], dust:true, furn:[['streetlamp',0,1,0],['crates',3,0,0]], ifurn:[['streetlamp',0,0,0]] },
  labfurn:     { map:['........','........'], icon:['...'], dust:true, furn:[['culture',0,0,0],['freezer',4,0,0],['labtable',6,0,0]], ifurn:[['culture',0,0,0]] },   /* furn: pieces of maps/_furniture.js, in this little map */
  homefurn:    { map:['.......','.......'], icon:['...','...'], dust:true, furn:[['bunks',0,0,0],['kitchen',3,0,0]], ifurn:[['bunks',0,0,0]] },
  yardgoods:   { map:['.........','.........'], icon:['...','...'], dust:true, furn:[['container',0,0,0],['firedrum',3,1,0],['crates',4,0,0],['reel',6,1,0],['cryo',7,0,0]], ifurn:[['container',0,0,0]] },
  fuelgas:     { map:['......','......'], icon:['..','..'], dust:true, furn:[['drums',0,0,0],['drum',2,1,0],['gasrack',4,1,0]], ifurn:[['drums',0,0,0]] }
};
const INFRA_PAD=2, INFRA_DONE={};   /* open ground round the piece: the edge of a layout counts as rock */
function infraPiece(key,icon){ const id=key+(icon?'|i':''); if(INFRA_DONE[id]) return INFRA_DONE[id]; const D=INFRA_PIC[key], rows=icon?D.icon:D.map, P=INFRA_PAD, [ax,ay]=D.at||[0,0], w=rows[0].length+P*2+ax, h=rows.length+P*2+ay;
  const L=structLayout((x,y)=>(rows[y-P-ay]||'')[x-P-ax]||'.',w,h), none=(L.furn=furnLayout(((icon?D.ifurn:D.furn)||[]).map(q=>[q[0],q[1]+P+ax,q[2]+P+ay,q[3]]))), leaks=L.leaks.concat(L.pipes.filter(p=>p.leak).map(p=>({x:p.leak.x,z:p.leak.z,h:p.leak.y})));
  const cv=document.createElement('canvas'); cv.width=w*16; cv.height=h*16; const x=cv.getContext('2d',{ willReadFrequently:true }); x.imageSmoothingEnabled=false; structPaint(x,L,16);
  const d=x.getImageData(0,0,cv.width,cv.height).data; let x0=1e9,y0=1e9,x1=0,y1=0; for(let j=0;j<cv.height;j++) for(let i=0;i<cv.width;i++) if(d[(j*cv.width+i)*4+3]>40){ x0=Math.min(x0,i); x1=Math.max(x1,i+1); y0=Math.min(y0,j); y1=Math.max(y1,j+1); }
  return INFRA_DONE[id]={ L, leaks, cv, w, h, x0, y0, x1, y1, mx:w/2+ax/2, mz:h/2+ay/2 }; }
/* where the Trooper is on his walk under the high run: z in tiles from the run's middle, dir +1 = coming towards you */
function infraWalk(t){ const cy=iaCyc(t,7), there=cy.s<3.5, q=(cy.s%3.5)/3.5, go=Math.min(1,q/0.8); return { z:(there?1:-1)*(go*2-1)*1.3, dir:there?1:-1, moving:q<0.8 }; }
/* the state of the door in the little piece of map: it opens as the Trooper comes near and shuts behind him */
function infraDoor(t,q){ const w=infraWalk(q&&q.k==='K'?t+3.5:t); return { open:clamp((1.2-Math.abs(w.z))/0.45,0,1), pow:true, shut:false, hits:0 }; }
const infraLamp=(t,s)=>{ const k=(t+s)%7; return k<0.4?0:k<1.2?(iaHash(Math.floor(k*16),s+3)>0.45?0.9:0.08):1; };
function iaInfra(c,t,key){ const D=INFRA_PIC[key], cw=c.canvas.width, ch=c.canvas.height, icon=cw<=ch, S=infraPiece(key,icon), H=IA_BOX/(c.canvas._zoom||1), W=H*cw/ch, man=!icon&&D.man;
  const bw=S.x1-S.x0, top=S.y0-(man?12:S.leaks.length&&!icon?(key==='tanks'?22:8):0), bh=S.y1+(man?14:0)-top, k=Math.min(W*0.9/bw,H*0.86/bh), tile=16;
  c.save(); c.translate(24,28); c.scale(k,k); c.translate(-(S.x0+S.x1)/2,-(top+bh/2));
  const soldier=w=>{ const X=(INFRA_PAD+D.man+(D.at?D.at[0]:0))*tile, y=(INFRA_PAD+0.5+w.z+(D.at?D.at[1]:0))*tile+6, sp=SPR.trooper, bob=w.moving?Math.abs(Math.sin(t*9)):0; iaShadow(c,X,y,5); c.drawImage(sp.img,X-sp.w/2,y-sp.h-bob,sp.w,sp.h); }, M=man?infraWalk(t):null;
  if(M&&M.z<0.35) soldier(M); c.drawImage(S.cv,0,0); for(const q of S.L.doors||[]) drawDoor2D(c,q,infraDoor(t,q),tile,t,1); if(M&&M.z>=0.35) soldier(M);
  c.globalCompositeOperation='lighter'; for(const f of S.L.furn) if(f.k==='streetlamp'){ const [lx,lz]=furnAt(f,STREETLAMP.x,STREETLAMP.z), a=icon?1:infraLamp(t,1); if(a>0.05) drawLampLight2D(c,lx,lz,tile,a); } c.globalCompositeOperation='source-over';
  if(key==='manifold'){ const m=S.L.manifolds[0], X=m.x*tile, Y=m.y*tile, on=structLamp(t); c.fillStyle=on?'#ff3a2a':'#4a1511'; c.fillRect(X+27,Y+22,3,2); if(on) iaGlow(c,X+28.5,Y+23,7,'rgba(255,60,40,.7)');
    c.fillStyle='#e8e4d6'; c.fillRect(X+5,Y+3,4,4); c.strokeStyle='#0a0b10'; c.lineWidth=0.8; const a=-0.6+0.5*Math.sin(t*0.7)+0.12*Math.sin(t*17); c.beginPath(); c.moveTo(X+7,Y+5.6); c.lineTo(X+7+Math.sin(a)*2.4,Y+5.6-Math.cos(a)*2.4); c.stroke(); }
  c.globalAlpha=0.6; for(const l of S.leaks) structVapour2D(c,l,t,tile); c.globalAlpha=1; if(S.L.walls.length&&!icon) structWallFx2D(c,S.L,t*1.6,tile,()=>true); if(!icon) furnFx2D(c,S.L,t,tile,()=>true);
  if(D.dust) for(let i=0;i<14;i++){ const q=(t*(0.12+0.1*iaHash(i,2))+iaHash(i,1))%1; c.globalAlpha=0.7*Math.sin(Math.PI*q); iaDot(c,S.x0-8+q*(bw+16),S.y0+iaHash(i,3)*(S.y1-S.y0)+Math.sin(t+i)*2,i%3?'#8a7d68':'#b9ab90',i%4?1:2); }
  c.globalAlpha=1; c.restore(); }
/* which scene for which key */
const INTEL_SCENES = {
  hq:iaHq, relay:iaRelay, sentry:iaSentry, barricade:iaBarricade, lz:iaLz, dropship:iaDropship, uplink:iaUplink, generator:iaGenerator, chargesite:iaChargeSite, charge:iaCharge,
  medtent:iaTent, terminal:iaTerminal, door:iaDoor, wreck:iaWreck, rubble:iaRubble,
  hive:iaHive, egg:iaEgg, cocoon:(c,t)=>iaPulse(c,t,'mound',{ amp:0.1*Math.max(0,Math.sin(t*4.5))**4+0.02, speed:4.5, fit:26 }), membrane:iaMembrane, shaft:iaShaft, choirpod:iaChoir, mortar:iaMortar,
  relaypad:iaPad, salvage:iaCrate, stabcase:iaCase, heart:iaHeart, raiders:iaRaiders, veil:iaVeil, taint:iaTaint,
  ...Object.fromEntries(Object.keys(INFRA_PIC).map(k=>[k,(c,t)=>iaInfra(c,t,k)]))
};   /* every unit (and the Osprey crew, crew_<type>) plays the loop of states instead: iaUnit */
function intelScene(key){ if(iaPlan(key)) return (c,t)=>iaUnit(c,t,key); if(INTEL_SCENES[key]) return INTEL_SCENES[key];
  if(/^vial:/.test(key)){ const col=key.slice(5); return (c,t)=>iaVial(c,t,col); }
  if(/^art:/.test(key)){ const a=key.slice(4); return (c,t)=>iaBob(c,t,a); }
  return (c,t)=>iaBob(c,t,key); }
/* put a canvas in every picture with a data-anim key (Intel calls this after it builds its list and card) */
/* the big card's pictures: wider than high, so a unit can walk; the dropship, the Landing Zone and the wreck get more room (21c adds the 3D one) */
const IA_CARD={ w:120, h:80, zoom:1.25, bigW:260, bigH:140, big:['wreck','lz','dropship','hq','art:relic:lrv','art:relic:evac',...Object.keys(INFRA_PIC)], bigZoom:{ ...Object.fromEntries(Object.keys(INFRA_PIC).map(k=>[k,1])), wreck:1.3, lz:1.1, dropship:0.85, hq:1, 'art:relic:lrv':1.35, 'art:relic:evac':1.35 } };
function intelAnimMount(root){ (root||document).querySelectorAll('#s-intel .pic[data-anim]').forEach(p=>{ if(p.querySelector('canvas.ianim')) return;
  const key=p.dataset.anim, list=!!p.closest('.ili'), card=!!p.closest('.intel-detail'), dual=card&&typeof ia3Ok==='function'&&ia3Ok(key), big=dual&&IA_CARD.big.includes(key);
  const W=list?24:card?(dual?(big?IA_CARD.bigW:IA_CARD.w):80):46, H=list?24:card?(dual?(big?IA_CARD.bigH:IA_CARD.h):80):46, dpr=Math.min(2,window.devicePixelRatio||1);   /* the size of the picture it replaces (css: .ili .pic img, .icard .pic img) */
  const cv=document.createElement('canvas'); cv.className='ianim'; cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); cv.style.width=W+'px'; cv.style.height=H+'px'; cv.setAttribute('aria-hidden','true');
  cv._zoom=list?1.6:big?IA_CARD.bigZoom[key]:dual?IA_CARD.zoom:1.4;   /* the small list pictures zoom in on the subject */
  cv._scene=intelScene(key); const img=p.querySelector('img'); if(img) img.style.display='none'; p.appendChild(cv); iaDraw(cv,iaReduce()?1.3:performance.now()/1000);
  if(dual) ia3Mount(p,cv,big); });   /* the big card: its 3D model beside it (21c-intel-3d.js) */
  if(!iaLoopOn){ iaLoopOn=true; requestAnimationFrame(iaLoop); } }
function iaDraw(cv,t){ const c=cv.getContext('2d'), z=cv._zoom||1, k=cv.height/IA_BOX*z, cx=IA_BOX/2, cy=IA_GROUND-14; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height);
  c.setTransform(k,0,0,k,cv.width/2-cx*k,cv.height/2-cy*k); c.imageSmoothingEnabled=false;   /* zoomed in on the subject, round (24, 28); a wider canvas shows more to the sides */
  try{ cv._scene(c,t); }catch(e){ /* a scene that fails stands still, it never breaks the screen */ } c.globalAlpha=1; c.globalCompositeOperation='source-over'; }
let iaLoopOn=false;
function iaLoop(){ const scr=document.getElementById('s-intel'); if(!scr||scr.hidden){ iaLoopOn=false; return; }
  if(!iaReduce()){ const t=performance.now()/1000; scr.querySelectorAll('canvas.ianim').forEach(cv=>iaDraw(cv,t)); scr.querySelectorAll('canvas.ianim3d').forEach(cv=>ia3Tick(cv,t)); }
  requestAnimationFrame(iaLoop); }
