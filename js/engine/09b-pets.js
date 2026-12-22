'use strict';
/* ---------- 2h-b. petting the lunar fauna (Dec 2026; explained in Intel and in the Field Manual, tab The herd) ----------
   A plain click on a grazer still attacks it. Shift + click (left or right) with soldiers selected sends the nearest of them to pet it
   instead, in all campaigns you lead soldiers in (the Lunar Corps and the Rogue crew). The game itself never mentions it.
   The soldier walks up beside her neck, slings his weapon and strokes her (order type 'pet', petThink); she stands still and enjoys it.
   He stops after PET.time seconds, on any new order, when he is hit or when an enemy comes in sight.
   From then on she is his pet (cow.pet = { by, mode, … }, petLife, called from wildThink) and follows him wherever he goes: she frolics round him
   for a little while (romp), grazes near him for about a minute (graze), then comes and stands beside him (beg). If he has nothing to do he gives
   her a short stroke by himself (order pet with short:true, PET.pat seconds), and off she hops again. She also fetches the flares he throws (petFetch).
   A pet can still be hit: she bolts like any grazer and comes back once she has calmed down. When her soldier dies she settles where she is;
   while he is down or gone she stays near. Another soldier who pets her becomes her new friend.
   State the drawing reads: petK (0..1, how far into the petting a soldier or grazer is), lookHd (the heading it must face, 0 = +y, as in 3D),
   hop (frolicking), begging. Drawn in drawPetHand/petLift (2D, below) and v3PetSoldier/v3PetGrazer (33a-view3d-units.js). */
const PET = { time:7, side:0.6, ahead:0.2, sight:1, moo:3.4, mooType:0, near:1.1, far:2.7, leash:4.2, hop:2.1, rest:0.9, restMax:2.2,
  romp:8, rompMax:13, graze:60, pastNear:4.5, pastFar:7.5, pastSquad:3.4, grazeLeash:11, beg:4, pat:2.6, reach:0.5, fetch:3.4, lie:1, lay:1.35, fetchMax:20, hot:0.85 };
const petHead=(a,b)=>Math.atan2(b.x-a.x,b.y-a.y);
const isGrazer=e=>!!e&&!e.dead&&e.kind==='unit'&&e.type==='grazer'&&e.faction==='wild';
const canPet=u=>u.kind==='unit'&&u.faction==='corps'&&!u.dead&&!u.downed&&!u.def.escort&&!u.def.boss&&!(u.feral>0);
function grazerAt(wx,wy){ const t=entityAt(wx,wy,e=>e.kind!=='crate'); return isGrazer(t)?t:null; }
/* the order: true when it was one (the click is used up) */
function petOrder(units,cow){ if(!G||G.side!=='corps'||!isGrazer(cow)) return false; const us=units.filter(canPet); if(!us.length) return false;
  us.sort((a,b)=>dist(a,cow)-dist(b,cow)); const u=us[0];
  for(const o of G.ents) if(o!==u&&o.order&&o.order.type==='pet'&&o.order.target===cow) o.order=null;
  if(u.order&&u.order.type==='pet'&&u.order.target===cow){ const o=u.order; if(!o.on||o.short||o.t>1.5){ if(o.on) petCounted(u,cow); o.t=0; o.short=false; } }   /* clicked again: one more stroke; faster than 1.5 s changes nothing (it used to start the count over) */
  else { u.order={type:'pet',target:cow,t:0}; u.target=null; u.path=null; u.goal=null; }
  SFX.play('ack'); G.pings.push({x:cow.x,y:cow.y,t:2.2,col:'#e8c78a'}); return true; }
/* every tick, before anything else a unit does: the pose eases out again, the heading is free */
function petReset(u,dt){ if(u.petK>0) u.petK=Math.max(0,u.petK-dt*1.8); u.lookHd=u.glance&&G.time<u.glance.t?u.glance.hd:null; }   /* glance: he looks at her when she brings him something */
function petSpot(u,cow,o){ const f=cow.face<0?-1:1, at=s=>({x:cow.x+f*PET.ahead*TILE,y:cow.y+s*PET.side*TILE});
  if(o.side&&walkableP(at(o.side).x,at(o.side).y)) return at(o.side);
  const ok=[1,-1].filter(s=>walkableP(at(s).x,at(s).y)).sort((a,b)=>Math.hypot(at(a).x-u.x,at(a).y-u.y)-Math.hypot(at(b).x-u.x,at(b).y-u.y));
  if(!ok.length) return null; o.side=ok[0]; return at(o.side); }
function petDone(u){ const o=u.order; u.order=o&&o.prev&&o.prev.type==='hold'?o.prev:null; u.path=null; u.goal=null; u.home={x:u.x,y:u.y}; }
function petThink(u,dt){ const o=u.order, cow=o.target;
  if(!isGrazer(cow)){ petDone(u); return; }
  o.look=(o.look||0)-dt; if(o.look<=0){ o.look=0.3; const e=u.quiet||!u.def.damage?null:findTarget(u,u.def.sight*PET.sight,true); if(e){ petDone(u); u.acq=0; return; } }
  if(o.hp!=null&&u.hp<o.hp-0.5){ petDone(u); return; } o.hp=u.hp;   /* he is hit: no time for this */
  if(cow.fleeT>0){ if(o.short){ petDone(u); return; } o.on=false; o.t=0; if(dist(u,cow)>2*TILE) goTo(u,cow.x,cow.y,dt,0.5); return; }
  cow.callT=0.4;   /* she has seen him coming and waits (petLife) */
  const s=petSpot(u,cow,o); if(!s){ petDone(u); return; }
  const d=Math.hypot(u.x-s.x,u.y-s.y);
  if(!o.on){ if(d>6&&!(dist(u,cow)<TILE&&(o.near=(o.near||0)+dt)>1.2)){ goTo(u,s.x,s.y,dt,0.5); return; } o.on=true; o.moo=0.9; u.path=null; petCounted(u,cow,o.short); }
  const k=o.short?0:Math.min(1,dt*6), nx=u.x+(s.x-u.x)*k, ny=u.y+(s.y-u.y)*k; if(walkableP(nx,ny)){ u.x=nx; u.y=ny; }
  u.moving=false; u.lookHd=o.side>0?Math.PI:0; if(Math.abs(cow.x-u.x)>1) u.face=cow.x>u.x?1:-1;
  u.petK=Math.min(1,(u.petK||0)+dt*(1.8+1.3)); cow.petT=0.25; cow.petBy=u;
  o.t+=dt; o.moo-=dt; if(o.moo<=0){ o.moo=PET.moo*rand(0.85,1.2); petMoo(cow,1); }
  if(cow.pet) cow.pet.by=u;
  if(o.t>=(o.short?PET.pat:PET.time)){ if(!cow.pet) cow.pet={}; cow.pet.by=u; if(cow.pet.mode!=='fetch') petTo(cow,o.short&&!cow.calf&&cow.pet.still>PETX.sleepAfter?'sleep':'romp'); petDone(u); } }
function petMoo(c,v){ if(isVisible(c)) SFX.play(c.calf?'calfMoo':v<1?'grazerAsk':isBull(c)?'bullPurr':'grazerPurr',c.x,c.y); }
/* ---------- the grazer's side; true = it has decided what she does this tick ---------- */
function petLife(c,dt){
  if(c.petT>0) c.petT-=dt; if(c.callT>0) c.callT-=dt;
  c.sleep=false; if(c.fleeT>0){ c.hop=false; c.begging=false; c.bow=false; if(c.pet) c.pet.flower=false; petDropFlare(c); return false; }   /* bolting comes first (wildFlee) */
  if(c.calf&&(c.petT>0||c.callT>0)&&calfHot(c.x,c.y)) c.petT=c.callT=0;   /* no time for that now (calfFlee) */
  if(c.petT>0){ petStand(c); c.petK=Math.min(1,(c.petK||0)+dt*(1.8+0.9)); c.lookHd=c.face<0?-Math.PI/2:Math.PI/2; return true; }
  if(c.callT>0){ petStand(c); c.lookHd=c.face<0?-Math.PI/2:Math.PI/2; return true; }
  if(bullLife(c,dt)) return true;   /* Endgame and the Brood (09c-pet-tricks.js) */
  if(c.calf&&calfLife(c,dt)) return true;   /* the calf goes after its mother (09c-pet-tricks.js) */
  const p=c.pet; if(!p) return false;
  const by=p.by; if(!by||by.dead){ petDropFlare(c); c.pet=null; c.bow=false; petStand(c); c.home={x:c.x,y:c.y}; c.speedMul=1; return false; }
  if(by.aboard||by.hidden){ c.hop=false; c.begging=false; c.speedMul=1; if(!p.away){ petDropFlare(c); petTo(c,'romp'); p.away=true; } c.home={x:c.x,y:c.y}; return false; } p.away=false;   /* he is out of reach: she grazes where she is */
  c.order=null; const d=dist(c,by), L=PET.leash*TILE; c.begging=false; c.bow=false;
  p.still=by.moving||(by.target&&!by.target.dead)||by.downed?0:(p.still||0)+dt;   /* how long he has stood there */
  if(p.mode==='fetch') return petFetchTick(c,by,p,dt);
  if(p.mode==='sing') return petSingTick(c,p,dt);
  if(p.mode==='love'||p.mode==='home') return petLoveTick(c,by,p,dt);
  if(p.mode==='gift') return petGiftTick(c,by,p,dt);
  if(c.watch){ petStand(c); c.lookHd=c.watch.hd; return true; }
  if(c.conga>0) return petConga(c,by,p,dt);
  if(p.mode==='sleep') return petSleepTick(c,by,p,dt);
  if(p.mode==='beg') return petBegTick(c,by,p,d,dt);
  p.left-=dt; if(p.left<=0&&p.mode==='romp'){ p.mode='graze'; p.left=PET.graze*rand(0.85,1.15); p.go=null; p.past=null; p.jig=0; petStand(c); p.wait=rand(0.5,1.5); }   /* tired of hopping: time to graze */
  if(p.left<=0&&!by.moving&&!by.target&&!by.downed&&!petsOf(by).some(o=>o!==c&&o.pet.mode==='beg')){ petTo(c,p.mode==='graze'&&Math.random()<PETX.gift?'gift':'beg'); return true; }   /* one at a time; now and then with a flower */
  if(d>(p.mode==='graze'?PET.grazeLeash*TILE:L)){ p.go=null; petRun(c,by,d); goTo(c,by.x,by.y,dt,0.5); p.behind=true; return true; }   /* left behind: catch up */
  if(p.behind){ if(d>2*TILE){ petRun(c,by,d); goTo(c,by.x,by.y,dt,0.5); return true; } p.behind=false; petStand(c); p.wait=0.8; }
  const romp=p.mode==='romp';
  if(p.go){ if(romp) petRun(c,by,d); else { c.hop=false; c.speedMul=p.trot?1.7:1; } if(stepMove(c,dt)||(p.max-=dt)<=0){ p.go=null; petStand(c); p.wait=romp?rand(PET.rest,PET.restMax):rand(4,10); p.jig=romp&&Math.random()<0.45?0.9:0; } return true; }
  if(p.jig>0){ p.jig-=dt; c.hop=true; return true; }   /* a few hops on the spot */
  c.hop=false; p.wait-=dt; if(p.wait<=0){ const a0=Math.atan2(c.y-by.y,c.x-by.x), dir=Math.random()<0.5?-1:1;   /* on round him, not straight through him; grazing only a few steps */
    if(!romp){ if(!p.past||petCrowded(c)||Math.hypot(p.past.x-by.x,p.past.y-by.y)>(PET.pastFar+2)*TILE) p.past=petPasture(c,by);   /* her pasture: well away from him and the squad (petPasture); there only a few steps at a time */
      if(p.past){ const there=Math.hypot(c.x-p.past.x,c.y-p.past.y)<1.6*TILE; let q=there?null:p.past; for(let i=0;i<6&&!q;i++){ const a=rand(0,6.283), r=rand(0.5,1.5)*TILE, x=p.past.x+Math.cos(a)*r, y=p.past.y+Math.sin(a)*r; if(walkableP(x,y)&&cowFree(c,x,y)) q={x,y}; }
        if(q){ setPath(c,q.x,q.y); if(c.path&&c.path.length){ p.go=true; p.max=there?6:16; p.trot=!there; } } } if(!p.go) p.wait=2; return true; }
    for(let i=0;i<12;i++){ const a=a0+dir*rand(0.6,1.9), r=rand(PET.near+0.3,PET.far)*TILE, x=by.x+Math.cos(a)*r, y=by.y+Math.sin(a)*r;
      if(walkableP(x,y)&&lineClear(by.x,by.y,x,y)&&cowFree(c,x,y,1.6)){ setPath(c,x,y); if(c.path&&c.path.length){ p.go=true; p.max=4; } break; } }
    if(!p.go) p.wait=0.6; }
  return true; }
/* her day: romp (a little while) → graze (about a minute) → beg (beside him, for a stroke) → romp … ; a flare he throws breaks in (fetch) */
function petTo(c,mode){ const p=c.pet; petStand(c); p.mode=mode; p.go=null; p.jig=0; p.behind=false; p.at=false; p.spot=null; p.past=null; p.stuck=0; p.flower=false; p.t=0; p.t2=0; p.wait=0.3; c.speedMul=1; if(mode==='romp') p.left=rand(PET.romp,PET.rompMax); }
/* he has nothing to do: standing about or holding his ground, no foe, nobody to patch up */
function petIdle(u){ return canPet(u)&&!u.moving&&(!u.target||u.target.dead)&&(!u.order||u.order.type==='hold')&&!u.boarding&&!u.carry&&!(u.def.heal&&u.healTarget&&!u.healTarget.dead&&u.healTarget.hp<u.healTarget.maxHp); }
/* she comes and stands right beside him, so he only has to reach out; if he is idle he gives her a short stroke by himself */
function petBegTick(c,by,p,d,dt){
  if(by.moving&&d>PET.near*TILE*1.5){ p.at=false; p.spot=null; }   /* he walks on: after him again */
  if(!p.at){ p.t2+=dt; if(p.t2>12){ petTo(c,'romp'); return true; }
    if(!p.spot||Math.hypot(p.spot.bx-by.x,p.spot.by-by.y)>6){ const f0=c.x>by.x?-1:1, s0=c.y<by.y?1:-1, hot=q=>G.flareList.some(f=>flareLit(f)&&Math.hypot(f.x-q.x,f.y-q.y)<PET.hot*TILE)?1:0;   /* never on top of a burning flare */
      const qs=[[f0,s0],[f0,-s0],[-f0,s0],[-f0,-s0]].map(([f,s])=>({x:by.x-f*PET.ahead*TILE,y:by.y-s*PET.side*TILE,f,bx:by.x,by:by.y})).filter(q=>walkableP(q.x,q.y)&&!G.ents.some(o=>o!==c&&isGrazer(o)&&!o.calf&&cowFixed(o)&&Math.hypot(o.x-q.x,o.y-q.y)<(Math.abs(o.x-q.x)<TILE?1.05:1.7)*TILE)); if(!qs.length){ petTo(c,'graze'); p.left=4; return true; }   /* no room beside him just now: a moment later again */ p.spot=qs.sort((a,b)=>hot(a)-hot(b))[0]||{x:by.x,y:by.y,f:f0,bx:by.x,by:by.y}; p.near=0; }
    const q=p.spot, r=Math.hypot(c.x-q.x,c.y-q.y); if(d<PET.near*TILE) p.near+=dt;
    if(r>5&&p.near<1.6){ petRun(c,by,d); if(r<1.5*TILE){ c.hop=false; c.speedMul=1.6; } goTo(c,q.x,q.y,dt,0.4); return true; }
    petStand(c); p.at=true; p.t=0; c.face=q.f; petMoo(c,0.5); }
  c.begging=true; c.lookHd=c.face<0?-Math.PI/2:Math.PI/2; p.t+=dt;
  if(p.t>0.9&&petIdle(by)&&!(by.order&&by.order.type==='pet')){ const o={type:'pet',target:c,t:0,short:true,prev:by.order}, s=petSpot(by,c,o);   /* the short stroke: only when she really stands within reach */
    if(s&&Math.hypot(by.x-s.x,by.y-s.y)<PET.reach*TILE&&!(by.def.damage&&findTarget(by,by.def.sight*PET.sight,true))){ by.order=o; by.path=null; by.goal=null; return true; } }
  if(p.t>PET.beg) petTo(c,'romp');
  return true; }
/* ---------- fetch: the flare her own soldier throws (petFetch, called from throwFlare in 22-squad-life.js) ----------
   She is off the moment it leaves his hand, lets it lie for PET.lie seconds (a flare thrown as a signal has done its work by then), takes it in her mouth, brings it
   back burning (the light comes along) and lays it on the ground in front of him; then she hopes for a stroke. f.by = the grazer that has it. */
function petFetch(u,f){ let cs=petsOf(u).filter(c=>!petBusy(c)&&!(c.fleeT>0)); const S=petState(), ks=G.ents.filter(k=>k.calf&&isGrazer(k)&&calfBoss(k)===u&&!k.scout&&!k.drag&&!k.dread&&!(k.pet&&k.pet.mode==='fetch'));
  if(ks.length&&(!cs.length||!S.cowTurn)){ cs=ks; S.cowTurn=true; } else S.cowTurn=false; if(!cs.length) return;   /* the calf and the grown ones take turns */
  const c=cs.reduce((a,b)=>Math.hypot(a.x-f.x,a.y-f.y)<=Math.hypot(b.x-f.x,b.y-f.y)?a:b); if(!c.pet) c.pet={ by:u, loan:true }; if(c.calf){ c.visit=null; c.nap=0; c.bed=null; c.go=false; c.tumble=0; } petTo(c,'fetch'); if(u.order&&u.order.type==='pet'){ u.order.target.petT=0; u.order.target.callT=0; petDone(u); }   /* he throws: the stroking is over */ c.pet.flare=f; c.pet.step='go'; c.pet.lie=0; }
function flareHolder(f){ const c=f.by; return c&&!c.dead&&c.pet&&c.pet.flare===f&&c.pet.step!=='go'?c:null; }
function petDropFlare(c){ const p=c.pet; if(!p||!p.flare) return; p.flare.by=null; p.flare=null; if(p.mode==='fetch') petTo(c,'romp'); }
function petFetchTick(c,by,p,dt){ const f=p.flare; p.t2+=dt;
  if(!f||!(f.t>0)||p.t2>PET.fetchMax){ petDropFlare(c); petTo(c,f&&f.t>0?'romp':'beg'); return true; }   /* burnt out on the way, or no way to it */
  const run=k=>{ c.hop=k<PET.fetch; c.speedMul=k; };
  if(p.step==='go'){ if(f.fly<=0){ c.lookHd=petHead(c,f); c.hop=true; return true; }   /* he swings his arm: she cannot wait */
    const d=Math.hypot(c.x-f.x,c.y-f.y); if(d>0.75*TILE){ run(PET.fetch); if(goTo(c,f.x,f.y,dt,0.6)&&d>1.6*TILE) p.t2+=dt*6; if(d>1.6*TILE||!(p.stuck=(p.stuck||0)+dt)||p.stuck<1) return true; }
    petStand(c); c.lookHd=petHead(c,f); if(!flareLit(f)) return true; p.lie+=dt; c.bow=p.lie>PET.lie-0.45; if(p.lie<PET.lie) return true;
    p.step='back'; p.stuck=0; f.by=c; p.t2=0; petMoo(c,0.5); }
  if(p.step==='back'){ const d=dist(c,by);
    if(d>PET.lay*TILE){ run(PET.fetch*0.85); goTo(c,by.x,by.y,dt,0.4); }
    else if(by.moving){ petStand(c); c.lookHd=petHead(c,by); }   /* he is still walking: she keeps it and trots along */
    else { petStand(c); p.step='lay'; p.t=0; } }
  if(p.step==='lay'){ p.t+=dt; c.bow=true; if(petIdle(by)) by.glance={ hd:petHead(by,c), t:G.time+1.2 }; c.lookHd=petHead(c,by);
    if(p.t>=0.55){ const a=petHead(by,c), k=dist(c,by)*0.55; f.x=by.x+Math.sin(a)*k; f.y=by.y+Math.cos(a)*k; f.by=null; p.flare=null; f.fetched=true; if(c.calf) pepState().flares++; if(Math.abs(c.x-by.x)>2&&petIdle(by)) by.face=c.x>by.x?1:-1; petTo(c,'beg'); return true; } }
  if(f.by===c){ const a=c.lookHd!=null?c.lookHd:c.face<0?-Math.PI/2:Math.PI/2; f.x=c.x+Math.sin(a)*16; f.y=c.y+Math.cos(a)*(c.lookHd!=null?10:0); }   /* the light goes with her */
  return true; }
function petStand(c){ c.sleep=false; c.order=null; c.path=null; c.goal=null; c.moving=false; c.hop=false; c.begging=false; }
/* her pace: a lively hop, and never slower than a soldier on the march once he gets ahead */
function petRun(c,by,d){ c.hop=true; c.speedMul=Math.max(PET.hop,d>2.5*TILE?speedOf(by)*1.35/c.def.speed:0); }
/* nobody is pushed aside by a pet (separate in 07-movement.js): she gives way */
const petSoft=(u,v)=>(u.pet||u.petT>0)&&v.faction!=='wild';
/* ---------- 2D ---------- */
function petLift(u){ return u.hop?Math.abs(Math.sin(G.time*9+u.id))*7:0; }
/* closed eye on a grazer who enjoys it; the soldier's arm going up and down her neck */
/* the burning flare across her mouth */
function drawPetFlare(u,x,y,w,h){ const s=u.def.scale||2, mx=u.face>0?x+22*s:x+w-22*s, my=y+(u.bow?9:5.5)*s; ctx.fillStyle='#b8322a'; ctx.fillRect(Math.round(mx)-2,Math.round(my)-5,3,9); ctx.fillStyle='#fff2d0'; ctx.fillRect(Math.round(mx)-2,Math.round(my)-8,3,3);
  ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(mx,my-6,0,mx,my-6,10); g.addColorStop(0,'rgba(255,220,180,.9)'); g.addColorStop(0.4,'rgba(255,90,70,.55)'); g.addColorStop(1,'rgba(255,60,40,0)'); ctx.fillStyle=g; ctx.fillRect(mx-10,my-16,20,20); ctx.globalCompositeOperation='source-over'; }
function drawPetHand(u,x,y,w,h){ const k=u.petK||0; if(k<=0.15) return;
  if(u.type==='grazer'){ const s=u.def.scale||2, ex=u.face>0?x+19*s:x+w-20*s, ey=y+3*s; ctx.fillStyle=u.calf?'#e9e4da':isBull(u)?'#2d2925':'#a87a42'; ctx.fillRect(ex,ey,s,2*s); ctx.fillStyle='#2e2218'; ctx.fillRect(ex-1,ey+s,s+2,1); return; }
  const c=u.order&&u.order.type==='pet'?u.order.target:null; if(!c||c.dead) return; const p=strokeAt(G.time), f=c.face<0?-1:1;
  const hx=c.x+f*(16-p.st*9)-f*2, hy=c.y-15+p.st*4-p.lift*5, sx=u.x+(hx>u.x?4:-4), sy=u.y-13;
  ctx.globalAlpha=Math.min(1,k*1.4); ctx.lineCap='round'; ctx.strokeStyle='#0a0b10'; ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(hx,hy); ctx.stroke(); ctx.strokeStyle='#4a5d80'; ctx.lineWidth=3; ctx.stroke();
  ctx.fillStyle='#23262e'; ctx.fillRect(Math.round(hx)-2,Math.round(hy)-2,4,4); ctx.lineCap='butt'; ctx.globalAlpha=1; }
/* one stroke: st 0 (by her head) → 1 (her shoulder), then the hand lifts and goes back */
function strokeAt(T){ const q=(T*0.75)%1, e=x=>x*x*(3-2*x); return q<0.68?{ st:e(q/0.68), lift:0 }:{ st:1-e((q-0.68)/0.32), lift:Math.sin((q-0.68)/0.32*Math.PI) }; }
