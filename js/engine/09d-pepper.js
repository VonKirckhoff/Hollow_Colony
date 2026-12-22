'use strict';
/* ---------- 2h-d. Pepper's extras (Dec 2026, on top of the calf's life in 09c-pet-tricks.js) ----------
   When its soldier has nothing for it to do, the calf now and then starts one of its own plans (c.act = { k, step, t, … }, calfAct, called from calfLife):
   · ram     it plays bull: a run-up, scraping, and head first into a crate or a barricade; it falls over, shakes its head and struts off (nothing is damaged)
   · steal   it takes the wrench of an Engineer and runs about with it until somebody pets it (or PEPPER.thiefKeep s); then it brings the wrench back. The Engineer works on as before
   · dig     it sniffs about, digs, and now and then brings its soldier a bit of salvage (at most PEPPER.digMax a mission)
   · relic   a relic you have not found yet within PEPPER.relicR tiles: it walks up to it and barks, with a ping on the map
   Anything more urgent (rescue, fetch, acid, a grenade, the Brood) breaks it off: pepperTick sees that calfAct was not called and cleans up.
   Besides: it howls along with the choir (calfSing), gets purple hooves on the hypha and sneezes them clean (c.hoof), carries a lamp in dark missions, and goes
   aboard a waiting dropship with its soldier (calfBoard). Once that mission is won it comes along on every mission you start afterwards ('hc-pepper', spawnPepper).
   What it did is counted in G.petS.pep for the end screen (pepperEndHtml); 'pet:goodboy' in hc-trophies is the trophy Good Boy. 3D in 33h-view3d-pepper.js. */
const PEPPER = { acts:1, always:0, first:[25,45], every:[45,80], ramR:8, ramRun:4.2, ramBack:2.8, thiefEvery:240, thiefKeep:45, thiefRun:2.8, digEvery:100, digLuck:0.65, digGive:[10,20], digMax:60,
  relicR:14, relicAgain:75, relicTimes:3, sing:14, sneezeOn:8, hoofClean:3, lamp:2, shipWait:12, shipR:30 };
const pepState=()=>{ const S=petState(); return S.pep||(S.pep={ flares:0, saved:0, salvage:0, relics:0, wrenches:0, rams:0, dug:0, sniffed:{} }); };
const calfSneeze=c=>{ c.shakeAt=G.time; if(isVisible(c)) SFX.play('calfSnort',c.x,c.y); };
function calfSparks(x,y,cols,n){ if(animOnScreen(x,y)) for(let i=0;i<n;i++) G.fx.push({k:'spark',x:x+rand(-7,7),y:y+rand(-5,3),vx:rand(-45,45),vy:rand(-60,-10),t:0.7,max:0.7,col:pick(cols)}); }

/* ---------- its own plans ---------- */
function calfActEnd(c,wait){ const A=c.act; c.act=null; c.guard=null; c.strut=false; c.bow=false; c.loot=null; c.hop=false; if(A) c.actAt=G.time+(wait||rand(...PEPPER.every)); }
function calfAct(c,u,dt){ const S=pepState();
  if(!c.act){ if(!PEPPER.acts||c.visit||c.nap>0||c.tumble>0||c.begging) return false; if(c.actAt==null) c.actAt=G.time+rand(...PEPPER.first); if(G.time<c.actAt) return false;
    if(u.moving||u.target&&!u.target.dead||dist(c,u)>10*TILE){ c.actAt=G.time+3; return false; }
    const A=calfPlan(c,u,S); if(!A){ c.actAt=G.time+8; return false; } c.act=A; A.t=0; c.go=false; petStand(c); }
  const A=c.act; A.seen=G.time; A.t+=dt; c.bow=false; c.sleep=false;
  if(u.moving&&A.k!=='steal'&&dist(c,u)>9*TILE||A.t>70){ if(c.loot) calfHandOver(c,u); calfActEnd(c); petStand(c); return false; }   /* he walks off: after him */
  if(!CALF_ACT[A.k](c,u,A,dt,S)){ calfActEnd(c); petStand(c); return false; } return true; }
/* what now? a relic first, then whatever it has not done for a while */
function calfPlan(c,u,S){ const T=G.time, L=[];
  const r=calfRelic(c,u,S); if(r) return { k:'relic', step:'go', o:r };
  if(S.dug<PEPPER.digMax&&T>(S.digAt||0)) L.push('dig','dig'); if(T>(S.ramAt||0)) L.push('ram','ram'); if(T>(S.thiefAt??60)) L.push('steal');
  while(L.length){ const k=pick(L); for(let i=L.length-1;i>=0;i--) if(L[i]===k) L.splice(i,1);
    if(k==='dig'){ const q=calfSpot(c,u); if(q){ S.digAt=T+PEPPER.digEvery; return { k, step:'go', x:q.x, y:q.y, sniff:0 }; } }
    else if(k==='ram'){ const q=calfRamSpot(c,u); if(q){ S.ramAt=T+90; return { k, step:'go', ...q }; } }
    else { const e=calfEngineer(c,u); if(e){ S.thiefAt=T+PEPPER.thiefEvery; return { k, step:'go', o:e }; } } }
  return null; }
const calfWalk=(c,x,y,k,dt,near)=>{ if(Math.hypot(c.x-x,c.y-y)<=near) return true; const done=calfRun(c,x,y,k,dt); return done&&Math.hypot(c.x-x,c.y-y)<=near+TILE*0.6?true:done?null:false; };   /* true: there; null: no way; false: on its way */
const calfSniff=(c,A,dt)=>{ c.bow=true; if((A.sniff=(A.sniff||0)-dt)<=0){ A.sniff=rand(0.5,0.8); if(isVisible(c)) SFX.play('calfSniff',c.x,c.y); } };

/* --- the bull in small --- */
function calfRamSpot(c,u){ const L=[]; for(const o of G.ents){ if(o.dead) continue; let k=0; if(o.kind==='crate'&&!o.relic&&!o.rogue&&!o.site) k=1; else if(o.kind==='building'&&o.faction==='corps'&&o.built&&o.size&&!o.hidden&&!o.def.noBlock&&!o.def.ground) k=o.type==='barricade'?1:2; if(!k||dist(o,c)>PEPPER.ramR*TILE||dist(o,u)>(PEPPER.ramR+2)*TILE) continue; L.push({ o, k:k*20+dist(o,c)/TILE }); }
  L.sort((a,b)=>a.k-b.k);
  for(const { o } of L.slice(0,4)){ const h=o.kind==='building'?o.size/2:0.15, a0=Math.atan2(c.y-o.y,c.x-o.x);
    for(const q of [0,0.5,-0.5,1,-1,1.6,-1.6,2.3,-2.3,3.1]){ const a=a0+q, ca=Math.cos(a), sa=Math.sin(a), e=(h/Math.max(Math.abs(ca),Math.abs(sa))+0.42)*TILE, hx=o.x+ca*e, hy=o.y+sa*e, x=hx+ca*PEPPER.ramBack*TILE, y=hy+sa*PEPPER.ramBack*TILE;
      if(walkableP(x,y)&&walkableP(hx,hy)&&lineClear(x,y,hx,hy)&&!calfHot(x,y,0.5)&&!calfHot(hx,hy,0.5)&&!G.ents.some(m=>m!==c&&m.kind==='unit'&&!m.dead&&!m.hidden&&segNear(m,x,y,hx,hy)<m.r+10)) return { o, x, y, hx, hy }; } }
  return null; }
function segNear(m,x0,y0,x1,y1){ const dx=x1-x0, dy=y1-y0, k=clamp(((m.x-x0)*dx+(m.y-y0)*dy)/(dx*dx+dy*dy||1),0,1); return Math.hypot(m.x-x0-dx*k,m.y-y0-dy*k); }
const CALF_ACT={
  ram(c,u,A,dt,S){ const to={ x:A.hx, y:A.hy }, a=Math.atan2(A.hy-A.y,A.hx-A.x), next=s=>{ A.step=s; A.s=0; }; A.s=(A.s||0)+dt; if(A.o.dead&&A.step!=='down'&&A.step!=='strut') return false;
    if(A.step==='go'){ const w=calfWalk(c,A.x,A.y,1.5,dt,7); if(w===null||A.s>9) return false; if(w){ petStand(c); next('paw'); A.n=0; } return true; }
    if(A.step==='paw'){ petStand(c); calfFace(c,to); c.guard={ step:'paw' }; if(A.s>0.25+A.n*0.55&&A.n<4){ A.n++; if(A.n===3){ c.snortAt=G.time; if(isVisible(c)) SFX.play('calfSnort',c.x,c.y); } else { c.pawAt=G.time; bullSfx(c,'bullPaw'); bullDust(c.x,c.y+3,-Math.cos(a)*18,-Math.sin(a)*12,3); } } if(A.s>2.4) next('run'); return true; }
    if(A.step==='run'){ const d=Math.hypot(A.hx-c.x,A.hy-c.y), v=c.def.speed*PEPPER.ramRun*dt; c.guard={ step:'charge' }; c.hop=true; c.path=[to]; c.pi=0; c.goal=null; c.moving=true; c.lookHd=petHead(c,to); if(Math.abs(to.x-c.x)>2) c.face=to.x>c.x?1:-1; if(A.s>2) return false;
      if(d>v){ moveBy(c,(A.hx-c.x)/d*v,(A.hy-c.y)/d*v); if(Math.random()<dt*14) bullDust(c.x,c.y+4,0,-4,1); return true; }
      petStand(c); c.guard=null; c.speedMul=1; c.tumble=1.5; next('down'); S.rams++; if(isVisible(c)) SFX.play('calfBonk',c.x,c.y); bullDust(A.hx+Math.cos(a)*8,A.hy+Math.sin(a)*8,0,-10,6); calfSparks(A.hx+Math.cos(a)*6,A.hy-8,['#ffe27a','#ffd23f','#ffffff'],9); return true; }   /* bonk */
    if(A.step==='down'){ petStand(c); if(c.tumble>0){ c.tumble-=dt; if(c.tumble>1.15) moveBy(c,-Math.cos(a)*55*dt,-Math.sin(a)*55*dt); if(c.tumble<=0){ c.tumble=0; calfSneeze(c); A.s=0; } return true; } if(A.s<1.1) return true; next('strut'); const b=Math.atan2(u.y-c.y,u.x-c.x), r=Math.min(3*TILE,Math.max(0,dist(c,u)-1.4*TILE)); A.x=c.x+Math.cos(b)*r; A.y=c.y+Math.sin(b)*r; if(isVisible(c)) SFX.play('calfMoo',c.x,c.y); return true; }
    c.strut=true; const w=calfWalk(c,A.x,A.y,0.9,dt,6); c.hop=false; return w===false&&A.s<5; },   /* as if it had meant to do that */

  /* --- the thief --- */
  steal(c,u,A,dt,S){ const e=A.o; A.s=(A.s||0)+dt; if(e.dead||e.downed||e.aboard||e.hidden) return false; const next=s=>{ A.step=s; A.s=0; };
    if(A.step==='go'){ const w=calfWalk(c,e.x,e.y,1.1,dt,1.05*TILE); c.hop=false; c.bow=dist(c,e)<3*TILE; if(w===null||A.s>14) return false;
      if(w){ petStand(c); calfFace(c,e); c.loot={ k:'wrench' }; S.wrenches++; SFX.play('pickup'); calfYapNow(c); nameSay(e,'Hey! My wrench!',[['Hey! My wrench!']]); next('run'); A.w=0; A.back=false; } return true; }
    if(A.step==='run'){ if(A.back||A.s>PEPPER.thiefKeep){ next('back'); return true; }
      if(c.callT>0) return true; if(A.q&&(A.w-=dt)>0){ const w=calfWalk(c,A.q.x,A.q.y,PEPPER.thiefRun,dt,8); if(w===false) return true; A.q=null; A.w=rand(0.8,1.8); if(Math.random()<0.6) calfYapNow(c); }
      if(!A.q){ petStand(c); calfFace(c,e); if((A.w-=dt)<=0){ A.q=calfSpot(c,dist(c,e)<6*TILE?e:u); A.w=A.q?6:1; } } return true; }   /* it stops and looks round: is he coming? */
    if(A.step==='back'){ const w=calfWalk(c,e.x,e.y,2,dt,1.05*TILE); if(w===null||A.s>15) return false; if(w){ petStand(c); next('give'); } return true; }
    petStand(c); calfFace(c,e); c.bow=true; if(A.s<0.7) return true; c.loot=null; SFX.play('pickup'); nameSay(e,'There it is. Good boy. Sort of.',[['There it is. Good boy. Sort of.']]); return false; },

  /* --- the nose --- */
  dig(c,u,A,dt,S){ A.s=(A.s||0)+dt; const next=s=>{ A.step=s; A.s=0; };
    if(A.step==='go'){ const w=calfWalk(c,A.x,A.y,1.3,dt,7); c.hop=false; calfSniff(c,A,dt); if(w===null||A.s>12) return false; if(w){ petStand(c); next('dig'); A.n=0; A.face=c.face<0?-1:1; } return true; }
    if(A.step==='dig'){ petStand(c); c.bow=true; if(A.s>A.n*0.28){ A.n++; c.pawAt=G.time; if(A.n%2) bullSfx(c,'bullPaw'); bullDust(c.x+A.face*9,c.y+3,-A.face*34,-10,3); } if(A.s<2.6) return true;
      addDecal(c.x+A.face*12,c.y+3,6,'rgba(20,18,16,.45)'); if(Math.random()>PEPPER.digLuck){ calfSneeze(c); next('none'); return true; }
      const v=Math.min(PEPPER.digMax-S.dug,Math.round(rand(...PEPPER.digGive))); if(v<=0) return false; S.dug+=v; c.loot={ k:'scrap', v }; calfYapNow(c); next('bring'); return true; }
    if(A.step==='none'){ petStand(c); return A.s<1.2; }   /* only dust up its nose */
    if(A.step==='bring'){ const w=calfWalk(c,u.x,u.y,2.2,dt,1.25*TILE); if(w===null||A.s>14){ calfHandOver(c,u); return false; } if(w){ petStand(c); next('lay'); } return true; }
    petStand(c); calfFace(c,u); c.bow=true; if(A.s<0.6) return true; if(petIdle(u)) u.glance={ hd:petHead(u,c), t:G.time+1.5 }; calfHandOver(c,u); return false; },
  relic(c,u,A,dt,S){ const o=A.o; A.s=(A.s||0)+dt; if(o.dead||o.found||dist(c,u)>(PEPPER.relicR+3)*TILE) return false;
    if(A.step==='go'){ const w=calfWalk(c,o.x,o.y,2,dt,1.8*TILE); c.hop=false; calfSniff(c,A,dt); if(w===null&&dist(c,o)>3.2*TILE||A.s>16) return false; if(w!==false){ petStand(c); A.step='point'; A.s=0; A.next=0;
      const q=S.sniffed[o.relic]=S.sniffed[o.relic]||{ n:0, at:0 }; if(!q.n) S.relics++; q.n++; q.at=G.time; G.pings.push({ x:o.x, y:o.y, t:0, col:'#ffd23f' }); } return true; }
    petStand(c); calfFace(c,o); c.watch={ t:1, hd:c.lookHd, mine:true }; if((A.next-=dt)<=0){ A.next=rand(0.35,0.7); calfYapNow(c); } if(A.s<4) return true; c.watch=null; return false; } };
function calfHandOver(c,u){ const L=c.loot; c.loot=null; if(!L||L.k!=='scrap') return; const S=pepState(); S.salvage+=L.v; G.salvage+=L.v; SFX.play('pickup'); G.fx.push({k:'text',x:c.x,y:c.y-14,t:1.4,max:1.4,txt:'+'+L.v,col:'#ffb347'}); }
function calfEngineer(c,u){ let e=null, best=10*TILE; for(const o of G.ents){ if(o.dead||o.downed||o.aboard||o.hidden||o.kind!=='unit'||o.faction!=='corps'||!o.def.builder||o.moving||o.feral>0||dist(o,u)>12*TILE) continue; const d=dist(o,c); if(d<best){ best=d; e=o; } } return e; }
function calfRelic(c,u,S){ let r=null, best=PEPPER.relicR*TILE; for(const o of G.ents){ if(o.dead||!o.relic||o.found||relicFound(o.relic)||dist(o,u)>PEPPER.relicR*TILE||calfHot(o.x,o.y,0.5)) continue; const q=S.sniffed[o.relic]; if(q&&(q.n>=PEPPER.relicTimes||G.time-q.at<PEPPER.relicAgain)) continue; const d=dist(o,c); if(d<best){ best=d; r=o; } } return r; }

/* ---------- it sits down beside the choir and howls along, never quite in tune; when they stop it is not done yet ---------- */
function calfSing(c,dt){ const K=petState().choir; let H=c.howl;
  if(!H){ if(!K||K.step==='pend'||c.tumble>0||!K.cows[0].pet||!K.cows[0].pet.spot) return false; const L=K.cows.map(k=>k.pet&&k.pet.spot).filter(Boolean).sort((a,b)=>a.x-b.x); if(L.length<3||Math.hypot(L[1].x-c.x,L[1].y-c.y)>PEPPER.sing*TILE) return false;
    const q=[[L[2].x+1.5*TILE,L[2].y+0.35*TILE],[L[0].x-1.5*TILE,L[0].y+0.35*TILE],[L[1].x,L[1].y+1.5*TILE]].map(([x,y])=>({x,y})).find(q=>walkableP(q.x,q.y)); if(!q) return false; H=c.howl={ x:q.x, y:q.y, i:0, t:0, at:false }; c.visit=null; c.nap=0; c.bed=null; c.go=false; }
  H.t+=dt; if(H.t>45){ c.howl=null; return false; }
  if(!H.at){ if(!K){ c.howl=null; return false; } const w=calfWalk(c,H.x,H.y,2.4,dt,8); if(w===null){ c.howl=null; return false; } if(w){ petStand(c); H.at=true; } return true; }
  petStand(c); c.sit=true; c.lookHd=0; c.choirOn=true; const howl=(d,s)=>{ c.singUntil=G.time+d; if(isVisible(c)) SFX.play(s,c.x,c.y); };
  if(K){ if(K.step==='sing'&&K.i>H.i){ H.i=K.i; if(K.i%2===0) H.due=G.time+0.18; } if(H.due&&G.time>=H.due){ H.due=0; howl(0.55,'calfHowl'); } return true; }
  if(!H.solo){ H.solo=G.time; } const s=G.time-H.solo; if(s>0.7&&!H.done){ H.done=true; howl(1.5,'calfHowlL'); } if(s<2.8) return true; c.howl=null; c.sit=false; c.choirOn=false; return false; }

/* ---------- aboard: its soldier goes up the ramp of a waiting dropship, and it runs after him ---------- */
function calfShip(c){ const u=calfBoss(c); if(!u||c.aboard) return null; const b=u.aboard&&u.aboard.ship?u.aboard:u.boarding; return b&&!b.dead&&b.ship&&b.ship.pickup&&b.ship.phase==='parked'?b:null; }
function calfBoard(c,dt){ const b=calfShip(c); if(!b) return false; const F=rampFoot(b); if(Math.hypot(c.x-F.x,c.y-F.y)<0.9*TILE){ petDropFlare(c); petStand(c); boardShip(c,b); if(isVisible(b)) SFX.play('calfYap',b.x,b.y); return true; }
  c.visit=null; c.nap=0; c.bed=null; c.tumble=0; c.go=false; c.scout=c.watch=c.dread=null; c.ghostT=0.1; return !calfRun(c,F.x,F.y,PETX.calfFlee,dt,0.4)||Math.hypot(c.x-F.x,c.y-F.y)<3*TILE; }
/* everybody is aboard: does the pilot hold the ramp for the calf a moment longer? (liftOff, 14-mission-api-triggers.js) */
function pepperComing(b){ return G.ents.some(c=>c.calf&&!c.dead&&!c.aboard&&calfShip(c)===b&&dist(c,b)<PEPPER.shipR*TILE); }
function shipHold(b,s,dt){ if(!(s.calfT>0)) return false; s.calfT-=dt; if(s.calfT<=0||!pepperComing(b)){ s.calfT=0; pickupLeave(b,s,'done'); } return true; }

/* ---------- along on every mission after that ---------- */
const pepperAlong=()=>store.get('hc-pepper',null);
function pepperGoes(m){ return !!m&&m.side!=='swarm'&&!m.training&&m.id!=='skirmish'&&(!!pepperAlong()||PEPPER.always>0); }
function spawnPepper(){ if(!pepperGoes(G.mission)||G.ents.some(e=>e.calf)) return true; const us=G.ents.filter(canPet); if(!us.length) return false;
  const u=us.find(e=>e.vet&&(e.vet.hero||e.vet.self||e.vet.id==='osp-self'))||us.find(e=>e.type==='trooper')||us[0], s=freeTilesNear(Math.floor(u.x/TILE),Math.floor(u.y/TILE),14).find(q=>!G.ents.some(e=>e.kind!=='building'&&!e.dead&&Math.hypot(e.x-(q.x+.5)*TILE,e.y-(q.y+.5)*TILE)<0.8*TILE))||nearestWalkable(Math.floor(u.x/TILE),Math.floor(u.y/TILE)); if(!s) return false;
  const c=makeUnit('grazer','wild',(s.x+.5)*TILE,(s.y+.5)*TILE); Object.assign(c,{ calf:true, named:CALF_NAME, sprite:'grazerwhite', r:5, met:true, travel:true, tripAt:G.time+rand(...PETX.calfTrip), pet:{ by:u } }); c.home={ x:c.x, y:c.y }; petTo(c,'romp'); petState(); return true; }

/* ---------- every tick, after the grazers have moved ---------- */
function pepperTick(dt){ if(!G||G.side!=='corps') return; if(G.pepperDue&&(G.pepperDue-=dt)<=0) G.pepperDue=spawnPepper()?0:1;
  for(const c of G.ents){ if(!c.calf||c.dead||c.aboard) continue;
    if(c.act&&c.act.seen!==G.time&&!(c.act.k==='steal'&&c.loot&&(c.petT>0||c.callT>0))){ calfHandOver(c); calfActEnd(c); }   /* something more urgent came between */
    if(c.sit&&!c.howl){ c.sit=false; c.choirOn=false; }
    if(c.travel&&!calfBoss(c)&&(c.lost=(c.lost||0)+dt)>2){ c.lost=0; const u=G.ents.filter(canPet).sort((a,b)=>dist(a,c)-dist(b,c))[0]; if(u) petBind(u,c); }   /* its soldier is dead: it goes on with the next */
    if(creepAt(c.x,c.y)>0.3){ c.hoof=Math.min(1,(c.hoof||0)+dt*1.2); c.offT=0; if((c.onT=(c.onT||0)+dt)>PEPPER.sneezeOn){ c.onT=rand(-4,0); calfSneeze(c); } }
    else if(c.hoof>0){ c.onT=0; c.offT=(c.offT||0)+dt; if(c.offT>PEPPER.hoofClean&&(!c.moving||c.offT>12)&&c.hoof>0.3||c.offT>12){ calfSneeze(c); c.hoof=0; calfSparks(c.x,c.y,['#b98cff','#8a5ab0','#d8b8ff'],12); bullDust(c.x,c.y+3,0,-6,5,'#8a6aa8'); } } } }

/* ---------- its lamp, in the dark ---------- */
const pepperLit=c=>!!c.calf&&!c.dead&&!c.aboard&&!!G.mission.dark&&PEPPER.lamp>0&&G.side==='corps'&&!!calfBoss(c)&&!(G.petS&&G.petS.love&&G.petS.love.calf===c);
function pepperReveal(mark){ if(G.mission.dark) for(const c of G.ents) if(pepperLit(c)) mark(c.x,c.y,PEPPER.lamp); }
function drawPepperLamp(){ if(!G.mission.dark) return; for(const c of G.ents){ if(!pepperLit(c)||!animOnScreen(c.x,c.y,90)) continue; const x=c.x+(c.face<0?-8:8), y=c.y-6, R=PEPPER.lamp*TILE, g=ctx.createRadialGradient(x,y,1,x,y,R); g.addColorStop(0,'rgba(255,226,150,.5)'); g.addColorStop(0.3,'rgba(255,205,120,.2)'); g.addColorStop(1,'rgba(255,190,100,0)');
    ctx.globalCompositeOperation='lighter'; ctx.fillStyle=g; ctx.fillRect(x-R,y-R,2*R,2*R); ctx.fillStyle='rgba(255,244,205,.95)'; ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2); ctx.globalCompositeOperation='source-over'; } }
/* 2D: what it carries and its hooves (from drawPetExtras; dot(column, row, colour, size) on the sprite) */
function drawPepperExtras(u,dot){ if(u.hoof>0.15) for(const a of [4,8,12,16]) for(const b of [0,1]) dot(a+b-1,u.hoof>0.6?11:12,'#8f5fc0'), dot(a+b-1,12,'#a578d8');
  if(u.loot){ const b=u.bow?9:6; if(u.loot.k==='wrench'){ for(let i=0;i<4;i++) dot(23,b-2+i,'#c9d2dc'); dot(22,b-3,'#e8eef4'); dot(24,b-3,'#e8eef4'); dot(22,b+2,'#e8eef4'); dot(24,b+2,'#e8eef4'); } else { dot(23,b-1,'#8d99a6'); dot(24,b-1,'#c98a3a'); dot(23,b,'#5d6772'); dot(24,b,'#8d99a6'); dot(25,b,'#ffb347'); } } }

/* ---------- the end screen and the trophy ---------- */
function pepperSettle(win){ const c=G.ents.find(e=>e.calf&&!e.dead), S=G.petS&&G.petS.pep; G.pepperEnd=null; if(G.side!=='corps'||G.demo) return; let fresh=false, boy=false;
  if(win&&c&&c.aboard&&G.mission.id!=='skirmish'&&!G.mission.training&&!pepperAlong()){ store.set('hc-pepper',{ at:Date.now(), mission:G.mission.id }); fresh=true; }
  if(win&&S&&S.saved>0&&!G.mission.training){ const T=trophies(); if(!T['pet:goodboy']){ T['pet:goodboy']={ at:Date.now(), mission:G.mission.title }; store.set('hc-trophies',T); boy=true; } }
  if(c||S&&(S.flares||S.saved||S.salvage||S.relics)) G.pepperEnd={ ...(S||{}), fresh, boy }; }
function pepperEndHtml(E){ const n=(k,one,many)=>E[k]>0?[`${E[k]} ${E[k]===1?one:many}`]:[], L=[...n('flares','flare fetched','flares fetched'),...n('saved','soldier dragged to safety','soldiers dragged to safety'),...n('salvage','salvage dug up','salvage dug up'),...n('relics','relic sniffed out','relics sniffed out'),...n('wrenches','wrench stolen','wrenches stolen'),...n('rams','duel with a crate or a wall lost','duels with crates and walls lost')];
  return (E.boy?`<div class="vsec troph"><span class="lbl">🏆 Trophy earned</span><div>Good Boy: Pepper dragged a fallen soldier to safety. It hangs on the Trophy wall.</div></div>`:'')
    +`<div class="vsec" id="e-pepper"><span class="lbl">Pepper</span><div>${L.length?L.join(', '):'Kept everybody company'}.</div>${E.fresh?'<div>He went aboard with the squad. From now on he comes along on every mission.</div>':''}</div>`; }
