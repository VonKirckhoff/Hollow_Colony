'use strict';
/* ---------- 2r3. the fourth round of animations (Dec 2026) ----------
   Picked by Von from a page of proposals.
   Moon physics: an explosion makes no smoke cloud (no air): debris flies in clean, slow arcs with a faint trail and the fine dust
   hangs low as a haze (MOON_FX); shell casings tumble long in the low gravity and lie glinting a while; a landing or lifting dropship
   blows a ring of dust over the ground that hides the men near the pad for a moment.
   Combat: a Brute charges at a soldier (faster, a dust trail) and its blow knocks the soldiers round the target flying: they land,
   lie dazed and get up (BRUTE_CHARGE); a Spitter's acid drips on its way and leaves a bubbling puddle (SPIT_FX); a Scuttler leaps at
   a soldier with its claws opening at the top of the jump (LEAP); a Sentry Gun's barrel glows as it heats up and at full heat it stops
   to blow off steam (SENTRY_HEAT); a Pyro's flame scorches the hypha black and it grows back slowly from the edge (SCORCH); a Sporebag
   leaves a slow spore cloud with glowing motes (SPORE_CLOUD).
   A hive's death: its veins go dark from the outside in, one last heavy heartbeat before it caves in (HIVE_DEATH.beat), then the hypha
   withers back towards it in a wave and turns brown (WITHER).
   A living world: the ground round a Brood Shaft bulges and cracks and puffs dust before the Brood comes out (SHAFT_FX); a Relay Tower
   blinks red, sends pulses up when it calls a drop and a light in the sky answers (RELAY_FX); new tendrils creep out from the edge of
   the hypha now and then (CREEPER).
   Feel: hitstop on a heavy blow (HITSTOP), the camera shake (SHAKE, Settings: off/light/strong), slow motion when the Matron dies or
   the last hive burns (SLOWMO, once per mission), a promotion's chevrons rising over the soldier (PROMO).
   What changes the game: the charge, the leap, the overheating and the faster withering. The rest is only to look at.
   2D here; 3D in v3Anim4 (called from 33c) and two small hooks in 33-view3d.js (leap, knock). Every number is in the dev panel (Effects). */
const MOON_FX = { haze:5, hazeGrow:2.2, trails:true, trail:26, casingGravity:70, glint:0.05, ringTime:2.8, ringR:4.5, ringPuffs:80, ringOver:0.55 };
/* haze: seconds the low dust of an explosion hangs · hazeGrow: how much wider it spreads · trails: a faint trail behind flying debris ·
   trail: how many steps of it (60 a second) · casingGravity: how fast casings fall (px/s², 180 is the game's normal) · glint: share of the
   time a casing on the ground catches the light · ringTime: seconds a dropship's dust ring lasts · ringR: how far it spreads (tiles) ·
   ringPuffs: puffs in the ring · ringOver: how thick the ring is over the men standing in it (0..1) */
const BRUTE_CHARGE = { on:true, min:1.5, max:6, speed:1.8, time:2.5, every:9, radius:1.3, push:1.7, fly:0.5, lift:20, stun:1.1, getUp:0.45 };
/* on: Brutes charge · min, max: it charges at a soldier this many tiles away (gap) · speed: how much faster while charging · time: the
   longest a charge lasts (s) · every: seconds before the next charge · radius: soldiers this close to the one it hits fly too (tiles) ·
   push: how far they fly (tiles) · fly: seconds in the air · lift: how high (px) · stun: seconds they lie dazed after landing ·
   getUp: seconds of that spent getting up */
const LEAP = { on:true, min:1.2, max:3.4, every:5, time:0.5, height:28 };
/* on: Scuttlers leap · min, max: at a soldier this many tiles away (gap) · every: seconds before its next leap · time: seconds in the
   air · height: how high (px) */
const SPIT_FX = { drip:0.07, puddle:3.2 };   /* drip: seconds between two drops falling off a Spitter's acid in flight · puddle: seconds the bubbling puddle lasts (only to look at) */
const SENTRY_HEAT = { on:true, perShot:0.019, decay:0.1, cool:1.4 };
/* on: a Sentry Gun heats up · perShot: heat per shot (1 = too hot) · decay: heat lost per second while it waits · cool: seconds it must
   stop and blow off steam when it is too hot */
const SCORCH = { life:16, hold:5, r:0.9, max:40 };   /* scorched hypha: life = seconds until it has grown back · hold: seconds it stays black before it grows back from the edge · r: size (tiles) · max: patches at once */
const SPORE_CLOUD = { time:4.5, spread:1.2, puffs:70, glow:0.25 };   /* time: seconds a Sporebag's spore cloud hangs · spread: how far (× its burst radius) · puffs: puffs in it · glow: share of glowing motes */
const WITHER = { time:3.2, fade:0.45 };   /* after a hive caves in, its hypha withers back from the edge to the middle in time seconds; fade: how fast a tile goes once the wave has passed it (per s; the normal fade is CREEP.fade) */
const SHAFT_FX = { cracks:7, puff:true };   /* cracks: in the ground round a Brood Shaft before the Brood comes out · puff: a puff of dust when it breaks out */
const RELAY_FX = { pulses:3, answer:6, blink:1 };   /* pulses: rings a Relay Tower sends up when it calls a drop · answer: seconds the dropship's light blinks back in the sky · blink: seconds between two blinks of its red lamp */
const CREEPER = { every:3, life:9, len:2.2, max:10 };   /* a new tendril creeps out from the edge of the hypha about every this many seconds (on screen) · life: seconds it lives · len: its length (tiles) · max: at once */
const HITSTOP = { on:true, time:0.12, gap:0.5 };   /* on a heavy blow the game stands still time seconds (real time) · gap: at least this many seconds between two */
const SHAKE = { off:0, light:0.45, strong:1 };   /* how hard the camera shakes for each Settings choice (1 = the old shake) */
const SLOWMO = { on:true, scale:0.25, time:2.4, ease:0.4, vignette:0.6 };   /* when the Matron dies or the last hive burns: the game runs at scale for time real seconds (ease in and out), the screen edges darken by vignette. Once per mission */
const PROMO = { time:2.6, rise:18 };   /* a promotion: seconds its chevrons show over the soldier · how far they rise (px) */

const a4Out=k=>1-(1-k)*(1-k), a4Sm=k=>{ k=clamp(k,0,1); return k*k*(3-2*k); };
const a4Mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(k,0,1)));

/* ================= moon physics ================= */
/* the low dust of an explosion: it spreads wide and flat and hangs (no air to carry it up) */
function moonHaze(x,y,r){ if(!animOnScreen(x,y,120)) return; G.fx.push({k:'haze',x,y,r,t:MOON_FX.haze,max:MOON_FX.haze,seed:Math.random()*99}); }
function hazeR(f){ const k=1-f.t/f.max; return f.r*(1+(MOON_FX.hazeGrow-1)*a4Out(Math.min(1,k*1.6))); }
function hazeA(f){ const k=1-f.t/f.max; return Math.min(1,k*10)*Math.min(1,f.t/(f.max*0.6)); }
function drawHaze(f){ const R=hazeR(f), a=hazeA(f);
  for(let i=0;i<7;i++){ const an=animRnd(f.seed+i)*Math.PI*2, d=R*0.45*animRnd(f.seed+i*3); ctx.fillStyle=`rgba(168,164,156,${0.12*a})`;
    ctx.beginPath(); ctx.ellipse(f.x+Math.cos(an)*d,f.y+Math.sin(an)*d*0.45,R*(0.55+0.3*animRnd(f.seed+i*5)),R*0.22,0,0,Math.PI*2); ctx.fill(); } }
/* a dropship's thrusters blow a ring of dust out over the ground (landing and lifting off) */
function dustRing(x,y){ if(!(MOON_FX.ringPuffs>0)||!animOnScreen(x,y,240)) return; G.fx.push({k:'dustring',x,y,t:MOON_FX.ringTime,max:MOON_FX.ringTime,seed:Math.random()*99}); }
function ringPuffs(f,cb){ const M=MOON_FX, k=1-f.t/f.max, R=M.ringR*TILE*(1-Math.pow(1-Math.min(1,k*1.25),2.2)), a=Math.min(1,k*6)*Math.min(1,f.t/(f.max*0.45));
  for(let i=0;i<M.ringPuffs;i++){ const an=i/M.ringPuffs*Math.PI*2+animRnd(f.seed+i)*0.12, j=animRnd(f.seed+i*7), r=R*(0.78+0.3*j);
    cb(f.x+Math.cos(an)*r,f.y+Math.sin(an)*r*0.62,(5+9*j)*(0.6+0.8*k),a*(0.5+0.5*animRnd(f.seed+i*3)),j); } }
function drawDustRing(f){ ringPuffs(f,(x,y,s,a)=>{ ctx.fillStyle=`rgba(178,170,156,${MOON_FX.ringOver*a})`; ctx.beginPath(); ctx.ellipse(x,y-s*0.3,s,s*0.6,0,0,Math.PI*2); ctx.fill(); }); }

/* ================= combat ================= */
/* ---- the Brute's charge ---- */
function chargeThink(u,t,dd,reach,dt){ const C=BRUTE_CHARGE; if(!C.on||u.type!=='brute'||u.chargeOn||!t||t.kind!=='unit'||!t.def.bio||t.def.boss) return;
  if(G.time<(u.chargeCd||0)||dd<=reach||dd<C.min*TILE||dd>C.max*TILE||u.hidden||fireBlocked(u,t)) return;
  u.chargeOn={t:C.time,id:t.id}; u.dashMul=C.speed; if(isVisible(u)&&animOnScreen(u.x,u.y)) SFX.play('crumble',u.x,u.y); }
function chargeEnd(u){ u.chargeOn=null; u.dashMul=1; u.chargeCd=Math.max(u.chargeCd||0,G.time+BRUTE_CHARGE.every*0.5); }
function chargeImpact(u,t){ const C=BRUTE_CHARGE; u.chargeOn=null; u.dashMul=1; u.chargeCd=G.time+C.every;
  const R=C.radius*TILE, a0=Math.atan2(t.y-u.y,t.x-u.x);
  for(const s of G.ents){ if(s.dead||s.kind!=='unit'||!s.def.bio||s.def.boss||s.downed||s.knock||s.hidden||s.aboard||s.leap||!hostile(u.faction,s.faction)) continue;
    const d=Math.hypot(s.x-t.x,s.y-t.y); if(s!==t&&d>R) continue;
    const a=s===t?a0:Math.atan2(s.y-u.y,s.x-u.x), L=C.push*TILE*(s===t?1:1-0.5*d/R); let x1=s.x, y1=s.y;
    for(let q=1;q<=8;q++){ const x=s.x+Math.cos(a)*L*q/8, y=s.y+Math.sin(a)*L*q/8; if(!walkableP(x,y)) break; x1=x; y1=y; }
    s.knock={x0:s.x,y0:s.y,x1,y1,k:0,fly:Math.max(0.05,C.fly)}; s.stunT=C.fly+C.stun; s.target=null; s.path=null; s.goal=null; s.face=Math.cos(a)>=0?-1:1; }
  if(animOnScreen(t.x,t.y)&&isVisible(u)){ G.fx.push({k:'shockring',x:t.x,y:t.y+2,t:0.5,max:0.5,r:R*1.5}); SFX.play('crack',t.x,t.y);
    G.shake=Math.max(G.shake||0,0.5); hitstop(t.x,t.y,1.5); debrisBurst(t.x,t.y,6,['#8a7a6a','#b3a58f','#5a4632'],60); } }
/* a soldier knocked flying: in the air for knock.fly s, then he lies dazed (stunT) and gets up */
function knockAir(u){ const K=u.knock; return K&&K.k<1?Math.sin(Math.PI*K.k)*(K.lift??BRUTE_CHARGE.lift):0; }
function knockLie(u){ const K=u.knock; if(!K) return 0; if(K.k<1) return Math.min(1,K.k*1.4); const up=BRUTE_CHARGE.getUp; return up>0&&u.stunT<up?Math.max(0,u.stunT/up):1; }
function knockTick(u,dt){ const K=u.knock; if(u.dead||u.downed){ u.knock=null; return; }
  if(K.k<1){ K.k=Math.min(1,K.k+dt/K.fly); const e=a4Out(K.k); u.x=K.x0+(K.x1-K.x0)*e; u.y=K.y0+(K.y1-K.y0)*e;
    if(K.k>=1&&animOnScreen(u.x,u.y)) for(let i=0;i<5;i++) G.fx.push({k:'dust',x:u.x+rand(-6,6),y:u.y+rand(-1,3),vx:rand(-14,14),vy:rand(-10,-3),t:1.6,max:1.6,r0:2,r1:6,col:'#9a968e'}); }
  else if(!(u.stunT>0)) u.knock=null; }
/* ---- the Scuttler's leap ---- */
function leapThink(u,t,dd){ const L=LEAP; if(!L.on||u.type!=='drone'||u.leap||u.hidden||u.carry||!t||t.kind!=='unit'||t.def.boss||G.time<(u.leapCd||0)) return false;
  if(dd<L.min*TILE||dd>L.max*TILE||fireBlocked(u,t)) return false;
  const a=Math.atan2(t.y-u.y,t.x-u.x), stop=(t.r||8)+(u.r||8)*0.6, D=Math.max(0,Math.hypot(t.x-u.x,t.y-u.y)-stop), x1=u.x+Math.cos(a)*D, y1=u.y+Math.sin(a)*D;
  for(let q=1,n=Math.ceil(D/8);q<=n;q++) if(!walkableP(u.x+Math.cos(a)*D*q/n,u.y+Math.sin(a)*D*q/n)) return false;
  u.leap={x0:u.x,y0:u.y,x1,y1,k:0,dur:Math.max(0.1,L.time),id:t.id}; u.leapCd=G.time+L.every; u.path=null; u.goal=null; u.face=Math.cos(a)>=0?1:-1; return true; }
function leapTick(u,dt){ const K=u.leap; u.cd-=dt; u.anim+=dt; u.moving=false; u.flash=Math.max(0,(u.flash||0)-dt);
  K.k=Math.min(1,K.k+dt/K.dur); u.x=K.x0+(K.x1-K.x0)*K.k; u.y=K.y0+(K.y1-K.y0)*K.k;
  if(K.k<1) return; u.leap=null; const t=G.ents.find(e=>e.id===K.id&&!e.dead);
  if(animOnScreen(u.x,u.y)) for(let i=0;i<4;i++) G.fx.push({k:'dust',x:u.x+rand(-5,5),y:u.y+rand(0,3),vx:rand(-12,12),vy:rand(-8,-2),t:1.2,max:1.2,r0:1,r1:5,col:'#9a968e'});
  if(t&&!t.downed&&gapTo(u,t)<=(u.def.range||1)*TILE+u.r+6){ u.target=t; u.cd=0; fire(u,t); if(animOnScreen(t.x,t.y)) G.fx.push({k:'clawslash',x:t.x,y:t.y-10,t:0.3,max:0.3,face:u.face}); } }
function leapAir(u){ return u.leap?Math.sin(Math.PI*u.leap.k)*LEAP.height:0; }
function leapClaw(u){ return u.leap?a4Sm((u.leap.k-0.2)/0.35):0; }
function drawLeapClaws(u,x,y,w,h){ const c=leapClaw(u); if(c<=0) return; const f=u.face||1, hx=u.x+f*w*0.32, hy=y+h*0.45;
  ctx.strokeStyle='#2a2230'; ctx.lineWidth=2; ctx.beginPath();
  for(const s of [-1,1]){ const a=(f>0?0:Math.PI)+s*(0.25+0.5*c)*f, L=4+9*c; ctx.moveTo(hx,hy); ctx.lineTo(hx+Math.cos(a)*L,hy+Math.sin(a)*L*0.7-3*c); } ctx.stroke();
  ctx.fillStyle='#a6ff4a'; ctx.fillRect(Math.round(hx+f*(4+9*c))-1,Math.round(hy-3*c)-1,2,2); }
function drawClawSlash(f){ const a=f.t/f.max, k=1-a; ctx.strokeStyle=`rgba(190,250,150,${a})`; ctx.lineWidth=2;
  for(let i=0;i<3;i++){ ctx.beginPath(); ctx.arc(f.x-f.face*4,f.y+i*3-3,11+i*3,(f.face>0?-2.3:-0.85)+k*0.3,(f.face>0?-0.4:0.85+Math.PI*0.6)+k*0.3); ctx.stroke(); } }
/* ---- the Spitter: drops fall off its acid in flight, and a puddle bubbles where it lands ---- */
function spitDrips(s,dt){ if(!(SPIT_FX.drip>0)||!animOnScreen(s.tx,s.ty,160)) return; s.dripT=(s.dripT??SPIT_FX.drip)-dt; if(s.dripT>0) return; s.dripT=SPIT_FX.drip*rand(0.7,1.3);
  const t=Math.min(1,s.t/s.dur), h=Math.sin(t*Math.PI)*40; if(h<6) return; G.fx.push({k:'drip',x:s.sx+(s.tx-s.sx)*t+rand(-1,1),y:s.sy+8+(s.ty-s.sy)*t,h,h0:h,vh:0,t:1.6,max:1.6}); }
function dripTick(f,dt){ if(f.rest) return; f.vh+=220*dt; f.h-=f.vh*dt; if(f.h<=0){ f.h=0; f.rest=true; f.t=Math.min(f.t,0.6); } }
function drawDrip(f){ const a=Math.min(1,f.t/0.4); if(f.rest){ ctx.fillStyle=`rgba(120,200,70,${0.6*a})`; ctx.beginPath(); ctx.ellipse(f.x,f.y,2.5,1,0,0,Math.PI*2); ctx.fill(); return; }
  ctx.fillStyle='#a6ff4a'; ctx.fillRect(Math.round(f.x),Math.round(f.y-f.h),2,2); }
function acidPuddle(x,y){ if(!(SPIT_FX.puddle>0)||!animOnScreen(x,y,80)) return; G.fx.push({k:'puddle',x,y:y+2,t:SPIT_FX.puddle,max:SPIT_FX.puddle,seed:Math.random()*99}); }
function drawPuddle(f){ const k=1-f.t/f.max, a=Math.min(1,f.t/(f.max*0.45)), g=a4Out(Math.min(1,k*6)), R=17*g;
  ctx.fillStyle=`rgba(90,170,50,${0.5*a})`; ctx.beginPath(); ctx.ellipse(f.x,f.y,R,R*0.42,0,0,Math.PI*2); ctx.fill();
  ctx.fillStyle=`rgba(166,255,74,${0.22*a})`; ctx.beginPath(); ctx.ellipse(f.x-2,f.y-1,R*0.55,R*0.2,0,0,Math.PI*2); ctx.fill();
  for(let i=0;i<6;i++){ const ph=(k*f.max*1.6+animRnd(f.seed+i))%1, bx=f.x+(animRnd(f.seed+i*3)-0.5)*R*1.5, by=f.y+(animRnd(f.seed+i*5)-0.5)*R*0.5;
    ctx.strokeStyle=`rgba(200,245,160,${(1-ph)*a})`; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(bx,by-ph*3,0.8+ph*2.2,0,Math.PI*2); ctx.stroke(); } }
/* ---- the Sentry Gun heats up ---- */
function sentryHeat(b){ const H=SENTRY_HEAT; if(!H.on||b.type!=='sentry') return; b.heat=Math.min(1,(b.heat||0)+H.perShot);
  if(b.heat>=1&&!(b.overheat>0)){ b.overheat=H.cool; b.cd=Math.max(b.cd||0,H.cool); if(animOnScreen(b.x,b.y)) SFX.play('hiss',b.x,b.y); } }
function heatTick(b,dt){ const H=SENTRY_HEAT; if(b.overheat>0){ b.overheat-=dt; b.heat=Math.max(0.35,(b.heat||0)-dt*0.65/Math.max(0.1,H.cool));
    if(animOnScreen(b.x,b.y)&&Math.random()<dt*22){ const a=b.angle??-Math.PI/2; G.fx.push({k:'steam',x:b.x+Math.cos(a)*rand(4,14),y:b.y-3+Math.sin(a)*rand(4,14),vx:rand(-6,6),vy:rand(-34,-20),t:rand(0.8,1.3),max:1.3,r0:1.5,r1:rand(5,8)}); } }
  else if(b.heat>0) b.heat=Math.max(0,b.heat-H.decay*dt); }
function heatCol(h){ return h<0.5?a4Mix([163,180,198],[220,70,40],h*2):a4Mix([220,70,40],[255,224,176],(h-0.5)*2); }
function drawSteam(f){ const a=f.t/f.max, r=f.r0+(1-a)*f.r1; ctx.fillStyle=`rgba(236,238,240,${0.45*a})`; ctx.beginPath(); ctx.arc(f.x,f.y,r,0,Math.PI*2); ctx.fill(); }
/* ---- the Pyro scorches the hypha ---- */
function scorchHypha(x,y){ if(!(SCORCH.max>0)||!(creepAt(x,y)>0.2)) return; const S=G.scorch||(G.scorch=[]), R=SCORCH.r*TILE;
  const n=S.find(s=>Math.hypot(s.x-x,s.y-y)<R*0.6); if(n){ n.at=G.time; n.r=Math.min(R*1.6,n.r+2); return; }
  S.push({x,y,r:R,at:G.time,seed:Math.random()*99}); if(S.length>SCORCH.max) S.shift(); }
function scorchR(s){ const a=G.time-s.at; return a<SCORCH.hold?s.r:s.r*Math.max(0,1-(a-SCORCH.hold)/Math.max(0.1,SCORCH.life-SCORCH.hold)); }
function drawScorch(){ for(const s of G.scorch||[]){ if(!animOnScreen(s.x,s.y)||!animSeen(s.x,s.y)) continue; const R=scorchR(s), c=Math.min(1,creepAt(s.x,s.y)*2+0.2), age=G.time-s.at; if(R<1) continue;
    ctx.fillStyle=`rgba(16,10,8,${0.72*c})`; ctx.beginPath(); ctx.ellipse(s.x,s.y,R,R*0.62,0,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=`rgba(58,42,30,${0.9*c})`; ctx.lineWidth=1; ctx.beginPath();
    for(let i=0;i<7;i++){ const an=animRnd(s.seed+i)*Math.PI*2, d=R*0.75*animRnd(s.seed+i*3), x=s.x+Math.cos(an)*d, y=s.y+Math.sin(an)*d*0.62, r=2+3*animRnd(s.seed+i*5); ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,Math.PI*1.4); } ctx.stroke();   /* threads curled up in the heat */
    if(age<1.6) for(let i=0;i<5;i++){ const an=animRnd(s.seed+i*9)*Math.PI*2, d=R*0.7*animRnd(s.seed+i*11); ctx.fillStyle=`rgba(255,${140+((i*37)%80)},40,${(1-age/1.6)*(0.6+0.4*Math.sin(performance.now()/60+i))})`; ctx.fillRect(Math.round(s.x+Math.cos(an)*d),Math.round(s.y+Math.sin(an)*d*0.62),2,2); } } }
/* ---- the Sporebag's spore cloud ---- */
function sporeCloud(x,y,r){ if(!(SPORE_CLOUD.puffs>0)||!animOnScreen(x,y,120)) return; G.fx.push({k:'sporecloud',x,y,r:r*SPORE_CLOUD.spread,t:SPORE_CLOUD.time,max:SPORE_CLOUD.time,seed:Math.random()*99}); }
function sporePuffs(f,cb){ const tt=f.max-f.t, fade=Math.min(1,f.t/(f.max*0.4)), S=SPORE_CLOUD;
  for(let i=0;i<S.puffs;i++){ const an=animRnd(f.seed+i)*Math.PI*2, d=f.r*(0.15+0.85*Math.pow(animRnd(f.seed+i*3),0.7))*(1-Math.exp(-tt*1.3)), x=f.x+Math.cos(an)*d, y=f.y+Math.sin(an)*d*0.62;
    const glow=animRnd(f.seed+i*7)<S.glow; cb(x,y,glow,glow?(0.5+0.5*Math.sin(tt*5+i))*fade:fade,(4+6*animRnd(f.seed+i*5))*(1+tt*0.35),animRnd(f.seed+i*9)); } }
function drawSporeCloud(f){ sporePuffs(f,(x,y,glow,a,s)=>{ if(glow){ ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(220,255,140,${0.35*a})`; ctx.beginPath(); ctx.arc(x,y-6,3.5,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over'; ctx.fillStyle=`rgba(240,255,190,${a})`; ctx.fillRect(Math.round(x),Math.round(y-6),1,1); }
  else { ctx.fillStyle=`rgba(190,200,110,${0.14*a})`; ctx.beginPath(); ctx.arc(x,y-4,s,0,Math.PI*2); ctx.fill(); } }); }

/* ================= a hive's death ================= */
/* called by hiveDeath (25-hive-life.js): its veins (they go dark from the outside in) and the wave that withers its hypha */
function hiveWither(h){ const D=HIVE_DEATH, R=Math.max(2,h.creepR||CREEP.max)*TILE, at=G.time+D.scream+D.fall;
  const W=G.withers||(G.withers=[]); W.push({x:h.x,y:h.y,R,at}); G.withers=W.filter(w=>G.time<w.at+WITHER.time+20);
  let veins=[]; try{ veins=mycelVeins(h).map(v=>({pts:v.pts.slice(),w:v.w,ph:v.ph})); }catch(err){}
  const life=D.scream+D.fall+WITHER.time+0.6; G.fx.push({k:'deadveins',x:h.x,y:h.y,R,veins,t:life,max:life,s:D.scream,b:Math.min(D.beat||0,D.scream),fl:D.fall,seed:Math.random()*99}); }
/* in updateCreep: is this tile held by a withering wave (0: not yet, 1: the wave passed, fade fast), or none (null) */
function witherAt(tx,ty){ let r=null; for(const w of G.withers){ const d=Math.hypot((tx+0.5)*TILE-w.x,(ty+0.5)*TILE-w.y); if(d>w.R*1.25+TILE) continue;
    const go=w.at+clamp(1-d/w.R,0,1)*WITHER.time; if(G.time<go) return 0; r=1; } return r; }
function drawDeadVeins(f){ if(!animOnScreen(f.x,f.y,f.R+40)) return; const tt=f.max-f.t, wk=(tt-f.s-f.fl)/Math.max(0.1,WITHER.time), front=1-clamp(wk,0,1);
  const b0=f.s-f.b, beat=f.b>0&&tt>=b0&&tt<f.s?Math.sin(Math.PI*(tt-b0)/f.b):0;
  for(const v of f.veins){ const P=v.pts, n=P.length/2, ph=((performance.now()/1000*MYCEL.pulseSpeed+v.ph)%1)*n|0;
    for(let i=0;i<n;i++){ const x=P[i*2], y=P[i*2+1], d=Math.hypot(x-f.x,y-f.y)/f.R; if(d>front||!animSeen(x,y)) continue;
      const darkAt=d<0.25?f.s+0.05:(1-d)/0.75*b0, dk=clamp((tt-darkAt)/0.35,0,1), [r,g,b]=a4Mix([42,15,54],[38,30,24],dk), [r2,g2,b2]=a4Mix([138,90,166],[92,74,52],dk);
      ctx.fillStyle=`rgba(${r},${g},${b},.85)`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,v.w+1,v.w+1); ctx.fillStyle=`rgba(${r2},${g2},${b2},.8)`; ctx.fillRect(Math.round(x),Math.round(y),1,1);
      const p=ph-i; if(dk<0.5&&p>=0&&p<3){ ctx.fillStyle=`rgba(166,255,74,${(0.9-p*0.3)*(1-dk*2)})`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3); }
      if(beat>0&&dk<1){ ctx.fillStyle=`rgba(190,255,140,${beat*(1-dk)*0.9})`; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3); } } }
  if(wk>0&&wk<1){ const R=front*f.R; ctx.strokeStyle='rgba(70,52,36,.85)'; ctx.lineWidth=1; ctx.beginPath();   /* the withering front: threads curling up */
    for(let i=0;i<36;i++){ const an=i/36*Math.PI*2+animRnd(f.seed+i)*0.15, x=f.x+Math.cos(an)*R, y=f.y+Math.sin(an)*R*0.85; if(!(creepAt(x,y)>0.05)||!animSeen(x,y)) continue; const r=1.5+2*animRnd(f.seed+i*3); ctx.moveTo(x+r,y); ctx.arc(x,y,r,0,Math.PI*1.5); } ctx.stroke(); } }
function deadVeinsTick(f){ const tt=f.max-f.t, wk=(tt-f.s-f.fl)/Math.max(0.1,WITHER.time); if(wk<=0||wk>=1||Math.random()>0.5||!animOnScreen(f.x,f.y,f.R)) return;
  const an=rand(0,Math.PI*2), R=(1-wk)*f.R, x=f.x+Math.cos(an)*R, y=f.y+Math.sin(an)*R*0.85; if(creepAt(x,y)>0.05&&animSeen(x,y)) G.fx.push({k:'dust',x,y,vx:rand(-4,4),vy:rand(-12,-5),t:1.4,max:1.4,r0:1,r1:4,col:'#6a5a46'}); }

/* ================= a living world ================= */
/* a Brood Shaft: the bulge and cracks are drawn in drawShaftSpit (25b); the puff of dust when it breaks out is here */
function shaftPuff(f){ f.puffed=true; if(!SHAFT_FX.puff||!animOnScreen(f.x,f.y)||!animSeen(f.x,f.y)) return;
  for(let i=0;i<14;i++){ const a=i/14*Math.PI*2+rand(-0.2,0.2), sp=rand(30,60); G.fx.push({k:'dust',x:f.x+Math.cos(a)*10,y:f.y+Math.sin(a)*6,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*0.6-6,t:rand(1.6,2.4),max:2.4,r0:4,r1:rand(10,16),col:pick(['#8a7a6a','#9a8c78','#77726c'])}); }
  debrisBurst(f.x,f.y,6,['#8a7a6a','#5a4632','#b3a58f'],50); }
/* a Relay Tower calling in a drop: pulses go up, and a light in the sky blinks back */
function relayCallTick(){ for(const b of G.ents){ if(b.dead||!b.def||!b.def.reinforce||!b.flight||b.flight.relayed) continue; b.flight.relayed=true;
    let best=null, bd=Infinity; for(const r of G.ents){ if(r.dead||r.type!=='relay'||!r.built||r.faction==='swarm') continue; const d=Math.hypot(r.x-b.x,r.y-b.y); if(d<bd){ bd=d; best=r; } }
    if(!best) continue; const life=RELAY_FX.answer+2.2; G.fx.push({k:'relaycall',x:best.x,y:best.y,ang:b.flight.ang??-1.5,top:best.size*TILE,t:life,max:life,id:best.id});
    if(animOnScreen(best.x,best.y)) SFX.play('chirp',best.x,best.y); } }
function relayTop(x,y,w){ return { x, y:y-w/2+w*4/32 }; }   /* the top of the mast in the 2D art (32 px) */
function drawRelayCall(f){ const tt=f.max-f.t, T=relayTop(f.x,f.y,f.top);
  for(let w=0;w<RELAY_FX.pulses;w++){ const s=(tt-w*0.4)/1.6; if(s<0||s>1) continue; ctx.strokeStyle=`rgba(232,163,61,${0.9*(1-s)})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(T.x,T.y-s*70,6+s*30,3+s*10,0,Math.PI*1.05,Math.PI*1.95); ctx.stroke(); }
  const q=tt-1.6; if(q>0&&q<RELAY_FX.answer){ const x=T.x+Math.cos(f.ang)*110, y=T.y-150, on=Math.sin(q*12)>0, a=Math.min(1,(RELAY_FX.answer-q)/0.6);
    ctx.globalAlpha=a; ctx.fillStyle=on?'#ffd28a':'#5a4520'; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,3,3);
    if(on){ ctx.globalCompositeOperation='lighter'; ctx.fillStyle='rgba(255,200,120,.35)'; ctx.beginPath(); ctx.arc(x,y,7,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over'; }
    if(q<1.2){ ctx.strokeStyle=`rgba(255,210,140,${0.7*(1-q/1.2)})`; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(x,y,4+q*20,0,Math.PI*2); ctx.stroke(); } ctx.globalAlpha=1; } }
function drawRelayLamp(b,now){ if(!b.built||!(RELAY_FX.blink>0)) return; const T=relayTop(b.x,b.y,b.size*TILE), on=((now/1000+b.id*0.37)%RELAY_FX.blink)<0.15;
  ctx.fillStyle=on?'#ff4a3a':'#5a1e1a'; ctx.fillRect(Math.round(T.x)-1,Math.round(T.y)-3,3,3);
  if(on){ ctx.globalCompositeOperation='lighter'; ctx.fillStyle='rgba(255,70,50,.4)'; ctx.beginPath(); ctx.arc(T.x,T.y-2,7,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over'; } }
/* tendrils that creep out from the edge of the hypha */
function creeperTick(dt){ if(!(CREEPER.every>0)||!G.creep||!G.creepAny) return; G.creeperT=(G.creeperT??rand(1,CREEPER.every))-dt; if(G.creeperT>0) return; G.creeperT=CREEPER.every*rand(0.6,1.4);
  if(G.fx.reduce((n,f)=>n+(f.k==='creeper'),0)>=CREEPER.max) return; const m=G.map, W=m.w;
  for(let i=0;i<40;i++){ const x=G.cam.x+rand(20,viewW()-20), y=G.cam.y+rand(40,viewPlayH()-20), tx=Math.floor(x/TILE), ty=Math.floor(y/TILE);
    if(tx<1||ty<1||tx>=W-1||ty>=m.h-1) continue; const k=ty*W+tx; if(!(G.creep[k]>0.5)||!G.vis[k]) continue;
    const out=[[1,0],[-1,0],[0,1],[0,-1]].filter(([dx,dy])=>{ const kk=(ty+dy)*W+tx+dx; return m.walk[kk]&&G.creep[kk]<0.08; }); if(!out.length) continue;
    const [dx,dy]=pick(out); G.fx.push({k:'creeper',x:(tx+0.5+dx*0.45)*TILE,y:(ty+0.5+dy*0.45)*TILE,a:Math.atan2(dy,dx)+rand(-0.4,0.4),seed:Math.random()*99,t:CREEPER.life,max:CREEPER.life}); return; } }
function creeperPath(f){ if(f.pts) return f; const L=CREEPER.len*TILE, n=Math.max(4,Math.round(L/4)), pts=[]; let x=f.x, y=f.y, a=f.a;
  for(let i=0;i<n;i++){ a+=(animRnd(f.seed+i)-0.5)*0.7; x+=Math.cos(a)*4; y+=Math.sin(a)*3.4; pts.push(x,y); }
  const br=[]; for(let b=0;b<2;b++){ const at=3+Math.floor(animRnd(f.seed+b*13)*(n-5)); let bx=pts[at*2], by=pts[at*2+1], ba=a+(b?0.9:-0.9); const bp=[];
    for(let i=0;i<Math.round(n*0.35);i++){ ba+=(animRnd(f.seed+b*7+i)-0.5)*0.6; bx+=Math.cos(ba)*3.5; by+=Math.sin(ba)*3; bp.push(bx,by); } br.push({at,bp}); }
  f.pts=pts; f.br=br; return f; }
function drawCreeper(f){ if(!animOnScreen(f.x,f.y)||!animSeen(f.x,f.y)) return; creeperPath(f); const tt=f.max-f.t, grow=a4Sm(tt/(f.max*0.45)), fade=Math.min(1,f.t/(f.max*0.25)), P=f.pts, n=P.length/2, L=Math.max(1,Math.floor(n*grow));
  for(let i=0;i<L;i++){ const q=i/n, [r,g,b]=a4Mix([155,224,106],[168,111,208],q); ctx.fillStyle=`rgba(${r},${g},${b},${0.75*fade})`; const s=i<n*0.5?2:1; ctx.fillRect(Math.round(P[i*2]),Math.round(P[i*2+1]),s,s); }
  for(const B of f.br){ if(L<=B.at) continue; const m=Math.min(B.bp.length/2,Math.floor((L-B.at)*0.8)); ctx.fillStyle=`rgba(168,111,208,${0.65*fade})`; for(let i=0;i<m;i++) ctx.fillRect(Math.round(B.bp[i*2]),Math.round(B.bp[i*2+1]),1,1);
    if(m>0){ ctx.fillStyle=`rgba(220,180,255,${fade})`; ctx.fillRect(Math.round(B.bp[m*2-2]),Math.round(B.bp[m*2-1]),1,1); } }
  const pp=Math.floor(((performance.now()/1000*0.4+f.seed)%1)*L); if(pp<L){ ctx.fillStyle=`rgba(230,255,200,${0.9*fade})`; ctx.fillRect(Math.round(P[pp*2])-1,Math.round(P[pp*2+1])-1,3,3); }
  const tip=L-1; ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(200,255,160,${0.45*fade})`; ctx.beginPath(); ctx.arc(P[tip*2],P[tip*2+1],3,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over'; }

/* ================= feel ================= */
function hitstop(x,y,k=1){ if(!HITSTOP.on||!(HITSTOP.time>0)||!animOnScreen(x,y)) return; const now=performance.now()/1000; if(now-(G.hsAt??-99)<HITSTOP.gap) return; G.hsAt=now; G.hitstopT=Math.max(G.hitstopT||0,HITSTOP.time*k); }
function shakeAmt(){ return (G&&G.shake||0)*(SHAKE[ui.shake||'light']??SHAKE.light); }
function slowmo(x,y){ if(!SLOWMO.on||!(SLOWMO.time>0)||G.slowDone||G.demo) return; const k=Math.floor(y/TILE)*G.map.w+Math.floor(x/TILE); if(!(G.vis&&G.vis[k])&&!animOnScreen(x,y)) return; G.slowDone=true; G.slowT=SLOWMO.time; }
function slowK(){ const S=SLOWMO, e=S.time-G.slowT, k=Math.min(a4Sm(e/Math.max(0.01,S.ease)),a4Sm(G.slowT/Math.max(0.01,S.ease))); return 1+(S.scale-1)*k; }
/* the game time this frame (the main loop): a hitstop eats real time, slow motion stretches it */
function frameTime(dt){ if(!G) return dt; let g=dt; if(G.hitstopT>0){ const h=Math.min(G.hitstopT,g); G.hitstopT-=h; g-=h; }
  if(G.slowT>0){ g*=slowK(); G.slowT=Math.max(0,G.slowT-dt); } return g; }
/* a kill that may slow the game down: the Matron, or the last hive of a Corps mission */
function slowmoKill(e){ if(!SLOWMO.on||G.side!=='corps') return; if(e.def&&e.def.boss&&e.faction==='swarm'){ slowmo(e.x,e.y); return; }
  if(e.type==='hive'&&!G.ents.some(h=>!h.dead&&h!==e&&h.type==='hive'&&h.faction==='swarm')) slowmo(e.x,e.y); }
function drawSlowVignette(){ if(!(G&&G.slowT>0)) return; const v=(1-slowK())/Math.max(0.01,1-SLOWMO.scale)*SLOWMO.vignette, W=ui.vw, H=ui.vh;
  const g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.3,W/2,H/2,Math.max(W,H)*0.72); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,`rgba(0,0,0,${v})`); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
/* a promotion: the chevrons light one by one and rise over his head */
function chevron(x,y,w,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.moveTo(x-w,y); ctx.lineTo(x,y-w*0.55); ctx.lineTo(x+w,y); ctx.lineTo(x+w,y+w*0.3); ctx.lineTo(x,y-w*0.25); ctx.lineTo(x-w,y+w*0.3); ctx.closePath(); ctx.fill(); }
function drawPromoAt(x,y,u){ const k=1-u.promoT/PROMO.time, a=Math.min(1,k*6)*Math.min(1,u.promoT/(PROMO.time*0.3)), ry=y-a4Out(Math.min(1,k*1.4))*PROMO.rise, n=u.vet?Math.max(1,Math.min(3,u.vet.rank)):3;
  ctx.globalAlpha=a; ctx.globalCompositeOperation='lighter'; ctx.fillStyle='rgba(232,163,61,.35)'; ctx.beginPath(); ctx.arc(x,ry-4,12,0,Math.PI*2); ctx.fill(); ctx.globalCompositeOperation='source-over';
  for(let i=0;i<n;i++){ const on=k>0.12+i*0.1; chevron(x,ry-i*5,7,'#0a0b10'); chevron(x,ry-i*5-1,6,on?'#e8a33d':'#5a5f66'); }
  const r=k-0.45; if(r>0&&r<0.3){ ctx.strokeStyle=`rgba(232,163,61,${1-r/0.3})`; ctx.lineWidth=1.5; ctx.beginPath(); ctx.ellipse(x,y+22,8+r*90,4+r*40,0,0,Math.PI*2); ctx.stroke(); }
  ctx.globalAlpha=1; }

/* ================= per update, 2D drawing ================= */
function updateAnims4(dt){
  for(const u of G.ents){ if(u.dead) continue;
    if(u.kind==='unit'){ if(u.knock) knockTick(u,dt); if(u.promoT>0) u.promoT-=dt;
      if(u.chargeOn){ const C=u.chargeOn; C.t-=dt; const t=u.target; if(t&&!t.dead&&t.kind==='unit'&&t.def.bio&&t.id!==C.id) C.id=t.id;   /* it may swing onto another soldier of the group */
      if(C.t<=0||!t||t.dead||t.id!==C.id) chargeEnd(u);
        else if(u.moving&&animOnScreen(u.x,u.y)&&Math.random()<dt*16) G.fx.push({k:'dust',x:u.x-(u.face||1)*12+rand(-4,4),y:u.y+rand(0,4),vx:-(u.face||1)*rand(8,18),vy:rand(-12,-4),t:1.4,max:1.4,r0:3,r1:rand(8,12),col:'#8a7a6a'}); } }
    else if(u.kind==='building'&&u.type==='sentry'&&(u.heat>0||u.overheat>0)) heatTick(u,dt); }
  for(const f of G.fx){ if(f.k==='drip') dripTick(f,dt); else if(f.k==='deadveins') deadVeinsTick(f); else if(f.k==='shaftspit'&&!f.puffed&&f.t<0.15) shaftPuff(f); }
  if(G.scorch&&G.scorch.length) G.scorch=G.scorch.filter(s=>G.time-s.at<SCORCH.life);
  if(G.withers&&G.withers.length&&G.withers.every(w=>G.time>w.at+WITHER.time+20)) G.withers=[];
  relayCallTick(); creeperTick(dt); }
/* on the ground (2D: after the hypha; 3D: in the top ground layer) */
function drawAnim4Ground(){ drawBlown(); drawScorch(); for(const f of G.fx){ switch(f.k){ case 'puddle': drawPuddle(f); break; case 'deadveins': drawDeadVeins(f); break; case 'creeper': drawCreeper(f); break;
      case 'shockring': { const a=f.t/f.max, k=1-a; ctx.strokeStyle=`rgba(230,225,210,${0.85*a})`; ctx.lineWidth=3; ctx.beginPath(); ctx.ellipse(f.x,f.y,f.r*(0.15+0.85*a4Out(k)),f.r*(0.15+0.85*a4Out(k))*0.6,0,0,Math.PI*2); ctx.stroke(); break; } } } }
/* in the air (2D drawFx) */
function drawFx4(f){ switch(f.k){ case 'haze': drawHaze(f); break; case 'dustring': drawDustRing(f); break; case 'drip': drawDrip(f); break; case 'steam': drawSteam(f); break;
  case 'sporecloud': drawSporeCloud(f); break; case 'clawslash': drawClawSlash(f); break; case 'relaycall': drawRelayCall(f); break; } }

/* ================= 3D (called from 33c-view3d-weather.js) ================= */
function v3Anim4(now,dt,put,lights){ if(typeof THREE==='undefined') return; const w=V3._a4w||(V3._a4w=new THREE.Vector3());
  for(const f of G.fx){ if(f.x==null) continue; const x=f.x/TILE, z=f.y/TILE; let gy;
    switch(f.k){
      case 'haze': { gy=v3H(x,z); const R=hazeR(f)/TILE, a=hazeA(f); for(let i=0;i<6;i++){ const an=animRnd(f.seed+i)*Math.PI*2, d=R*0.5*animRnd(f.seed+i*3); put(x+Math.cos(an)*d,gy+0.18,z+Math.sin(an)*d,R*1.5,'#6e6a62',0.32*a,true); } break; }   /* darker than in 2D: the 3D ground is lighter */
      case 'dustring': ringPuffs(f,(px,py,s,a,j)=>{ const X=px/TILE, Z=py/TILE; put(X,v3H(X,Z)+0.2+0.45*j,Z,s/TILE*2.6,'#7d776c',Math.min(1,MOON_FX.ringOver*1.3)*a,true); }); break;
      case 'debris': { if(f.h==null) break; const a=Math.min(1,f.t/0.8), gy0=v3H(x,z); put(x,gy0+0.04+f.h/TILE*1.1,z,0.14,'#3e352c',a,true);
        if(MOON_FX.trails&&f.tr&&f.h>2) for(let i=0;i+2<f.tr.length;i+=9){ const q=i/f.tr.length, X=f.tr[i]/TILE, Z=f.tr[i+1]/TILE; put(X,v3H(X,Z)+0.04+f.tr[i+2]/TILE*1.1,Z,0.06,'#ffe0b0',0.45*q*a); } break; }
      case 'drip': { const X=f.x/TILE, Z=f.y/TILE, hy=f.rest?0.03:(0.6+1.3*f.h0/40)*(f.h/Math.max(1,f.h0)); put(X,v3H(X,Z)+hy,Z,f.rest?0.12:0.07,'#a6ff4a',Math.min(1,f.t/0.4)*0.9); break; }
      case 'steam': { gy=v3H(x,z); const a=f.t/f.max; put(x,gy+0.5+(1-a)*0.9,z,(f.r0+(1-a)*f.r1)/TILE*2.2,'#eceef0',0.45*a,true); break; }
      case 'sporecloud': sporePuffs(f,(px,py,glow,a,s,j)=>{ const X=px/TILE, Z=py/TILE, Y=v3H(X,Z)+0.25+0.7*j; if(glow) put(X,Y,Z,0.12,'#e4ffb0',a); else put(X,Y,Z,s/TILE*2.4,'#bec86e',0.16*a,true); }); break;
      case 'clawslash': { gy=v3H(x,z); const a=f.t/f.max; for(let i=0;i<3;i++) put(x+(i-1)*0.1*f.face,gy+0.5+i*0.08,z,0.35,'#c8ffa0',a*0.8); break; }
      case 'relaycall': { gy=v3H(x,z); const tt=f.max-f.t, top=gy+2.3;
        for(let p=0;p<RELAY_FX.pulses;p++){ const s=(tt-p*0.4)/1.6; if(s<0||s>1) continue; for(let i=0;i<10;i++){ const an=i/10*Math.PI*2, r=0.2+s*1.4; put(x+Math.cos(an)*r,top+s*2.5,z+Math.sin(an)*r,0.18,'#e8a33d',0.8*(1-s)); } }
        const q=tt-1.6; if(q>0&&q<RELAY_FX.answer&&Math.sin(q*12)>0) put(x+Math.cos(f.ang)*9,gy+11,z+Math.sin(f.ang)*9,0.9,'#ffd28a',Math.min(1,(RELAY_FX.answer-q)/0.6)); break; }
      case 'casing': { gy=v3H(x,z); if(!f.rest&&f.gy!=null){ const Z=f.gy/TILE; put(x,v3H(x,Z)+0.04+(f.gy-f.y)/TILE*1.2,Z,0.05,'#f2c230',0.9); }
        else if(f.rest&&casingGlint(f)) put(x,gy+0.05,z,0.12,'#fff5d2',0.9); break; }
      case 'hivedeath': { const D=HIVE_DEATH, tt=f.max-f.t, b0=D.scream-(D.beat||0); if(D.beat>0&&tt>=b0&&tt<D.scream){ gy=v3H(x,z); const k=Math.sin(Math.PI*(tt-b0)/D.beat); put(x,gy+1.0,z,0.8+1.4*k,'#b4ff70',0.3*k); } break; }
    } }
  for(const [e,g] of V3.objs){ const U=g.userData; if(!g.visible) continue;
    if(U.sentry&&(e.heat>0||e.overheat>0)&&U.muzzle){ U.muzzle.getWorldPosition(w); const h=e.heat||0; if(h>0.25){ const [r,gg,b]=heatCol(h); put(w.x,w.y,w.z,0.18+0.35*h,`rgb(${r},${gg},${b})`,Math.min(1,(h-0.25)*1.6)); }
      if(e.overheat>0&&Math.random()<dt*20) V3.smoke.push({ x:w.x+rand(-0.05,0.05), y:w.y+0.05, z:w.z+rand(-0.05,0.05), t:0, sz:rand(0.25,0.4), col:'#e8eaec', a:0.5, rise:1.4, life:rand(0.9,1.4) }); }
    if(e.type==='relay'&&e.built&&RELAY_FX.blink>0&&((now/1000+e.id*0.37)%RELAY_FX.blink)<0.15){ const top=g.position.y+(U.top||2.2); put(g.position.x,top,g.position.z,0.45,'#ff4a3a',0.95); lights.push({x:g.position.x,y:top,z:g.position.z,i:0.8,c:0xff4a3a,d:3}); } } }
/* the 3D overlay: a promotion's chevrons over the soldier, and the slow-motion vignette */
function v3Anim4Overlay(){ for(const [e,g] of V3.objs){ if(!g.visible||e.kind!=='unit'||!(e.promoT>0)) continue; const p=v3Screen(e.x,e.y,(g.userData.top||1)+0.25); if(p.ok) drawPromoAt(p.x,p.y-14,e); }
  drawSlowVignette(); }
function v3Lift4(e){ return (leapAir(e)+knockAir(e))/TILE*0.9; }
function casingGlint(f){ return MOON_FX.glint>0&&animRnd(Math.floor(performance.now()/110)+(f.seed||0))<MOON_FX.glint; }
