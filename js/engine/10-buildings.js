'use strict';
/* ---------- 2i. buildings ---------- */
function updateBuilding(b,dt){
  b.flash=Math.max(0,b.flash-dt);
  if(b.type==='volatile'){ volTick(b,dt); return; }   /* 10c-volatile.js */
  if(b.type==='cocoon'){ b.hatchT-=dt; if(b.husk||b.mound) huskCocoonThink(b,dt); if(b.hatchT<=0){ b.dead=true; const u=makeUnit(b.hatchType,'swarm',b.x,b.y); u.role='hunt'; if(b.mound) moundBurst(b,u); if(u.def.founder) huskHatched(u,!!b.avatar); if(G.side==='swarm'&&!b.avatar){ u.role='brood'; u.guardAt={x:u.x,y:u.y}; u.post={x:u.x,y:u.y}; }   /* playing the Mycelium: what crawls out of a cocoon (Husk, Sporebag) stays on the hypha where it was born (Dec 2026), until you send it or set a new gathering point */ if(b.avatar){ u.role='avatar'; setAvatar(u); } if(isVisible(b)) SFX.play('hatch',b.x,b.y); G.fx.push({k:'boom',x:b.x,y:b.y,t:0.3,max:0.3,r:16,col:'#a6ff4a'}); addDecal(b.x,b.y,10,'rgba(90,190,30,.55)'); if(G.sel.includes(b)){G.sel=G.sel.filter(x=>x!==b);G.selDirty=true;} } return; }
  if(b.def.smoke && Math.random()<dt*10){   /* a smouldering wreck: smoke rising, now and then a spark */
    G.fx.push({k:'dust',wr:1,x:b.x+rand(-26,26),y:b.y+rand(-14,10),vx:rand(-6,6),vy:rand(-34,-18),t:rand(2.2,3.6),max:3.6,r0:rand(5,9),r1:rand(16,28),col:pick(['#77726c','#8a857e','#5e5a55'])});
    if(Math.random()<0.25) G.fx.push({k:'ember',wr:1,x:b.x+rand(-14,14),y:b.y+rand(-10,4),vx:rand(-20,20),vy:rand(-60,-30),t:0.8,max:0.8,col:pick(['#ff8a2a','#ffd23f'])}); }
  if(!b.built) return;
  const d=b.def;
  if(d.generator) updateGenerator(b,dt);
  if(d.armTime) updateChargeSite(b,dt);
  if(d.mend) updateMendSite(b,dt);
  if(d.fuse) updateCharge(b,dt);
  if(d.regen){ b.calm=(b.calm||0)+dt; if(b.calm>d.regenDelay && b.hp<b.maxHp) b.hp=Math.min(b.maxHp,b.hp+d.regen*dt); }
  if(d.income&&b.faction==='corps') G.salvage+=d.income*dt;   /* a loyal relay (Rogue) pays the other side */
  if(b.type==='beacon') updateBeacon(b,dt);   /* 10b-beacons.js */
  else if(d.capture){
    const R1=2.5*TILE, R2=3.5*TILE;
    const ours=G.ents.some(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&dist(e,b)<R1);
    const theirs=G.ents.some(e=>!e.dead&&e.kind==='unit'&&(e.faction==='swarm'||(e.faction==='osprey'&&!e.ospBroke))&&dist(e,b)<R2);   /* the Osprey crew can take a beacon from you too */
    b.state = ours&&theirs ? 'contested' : ours ? 'ours' : theirs ? 'theirs' : 'idle';
    if(b.state==='ours'){ b.cap=Math.min(1,(b.cap||0)+dt/d.captureTime); if(b.cap>=1 && !b.owned){ b.owned=true; SFX.play('complete'); say('Uplink',`${b.label||'Beacon'} secured.`,'sys'); G.pings.push({x:b.x,y:b.y,t:0,col:'#5fe3b0'}); } }
    if(b.state==='theirs'){ b.cap=Math.max(0,(b.cap||0)-dt/d.loseTime); if(b.cap<=0 && b.owned){ b.owned=false; SFX.play('alarm'); say('Alert',`${b.label||'Beacon'} lost to ${G.ents.some(e=>!e.dead&&e.osprey&&!e.ospBroke&&dist(e,b)<R2)?'the Osprey crew':'the Mycelium\'s Brood'}!`,'alert'); G.pings.push({x:b.x,y:b.y,t:0,col:'#ff5a4f'}); } }
  }
  if(d.reinforce) updateShip(b,dt);
  if(d.reinforce && b.flight){ b.flight.t-=dt; if(b.ship&&b.flight.t<5.01) b.flight.t=5.01;   /* the last ship is still on the pad or lifting off: the next one waits before its approach (Nov 2026) */ if(b.flight.ang===undefined) b.flight.ang=rand(-2.7,-0.45);
    if(b.flight.t<5 && !b.flight.heard){ b.flight.heard=true; SFX.play('engine',b.x,b.y); }
    if(b.flight.t<1.6 && Math.random()<dt*30) dustPuff(b.x,b.y,1);
    if(b.flight.t<=0){ const cargo=b.flight.cargo, rally=b.flight.rally||b.rally, otype=b.flight.rally?'amove':'move', pickup=b.flight.pickup, wait=b.flight.wait, sname=b.flight.name, ang=b.flight.ang; b.flight=null; if(rally!==b.rally) b.rallyN=0;
      b.ship={ phase:pickup?'parked':'ground', t:2.6, ang }; b.shipLeft=null; if(pickup){ b.ship.wait=wait; b.ship.name=sname; pickupLand(b,b.ship); } dustPuff(b.x,b.y,22); dustRing(b.x,b.y); G.fx.push({k:'landring',x:b.x,y:b.y+6,t:0.8,max:0.8}); SFX.play('land',b.x,b.y);   /* dustRing: the thrusters blow a ring of dust out (MOON_FX) */
      for(const type of cargo){ if(!UNITS[type]){ dropSupply(b,type); continue; }   /* a folded-up structure (a Sentry Gun): set down on the pad for an Engineer */ const u=spawnNearBuilding(type,'corps',b,rally); if(!u) continue; fromReserve(u); G.stats.trained++;
        if(rally){ const n=(b.rallyN=(b.rallyN||0)+1), a=n*2.4, r=n===1?0:12+4*Math.sqrt(n), rx=rally.x+Math.cos(a)*r, ry=rally.y+Math.sin(a)*r; u.order={type:otype,x:walkableP(rx,ry)?rx:rally.x,y:walkableP(rx,ry)?ry:rally.y}; setPath(u,u.order.x,u.order.y); } else u.home={x:u.x,y:u.y}; }
      const men=cargo.filter(t=>UNITS[t]).length; if(men){ SFX.play('complete'); say('Dropship Icarus',`${men} reinforcement${men>1?'s':''} on the ground.`,'sys'); } G.selDirty=true; } }
  if(d.trains && b.queue.length){
    b.prodT+=dt; const type=b.queue[0];
    if(b.prodT>=UNITS[type].buildTime){
      const u=spawnNearBuilding(type,b.faction,b,b.rally); if(u) fromReserve(u);
      if(u){ b.prodT=0; b.queue.shift(); G.stats.trained++; SFX.play('ready'); G.selDirty=true; if(b.rally){ const n=(b.rallyN=(b.rallyN||0)+1), a=n*2.4, r=n===1?0:12+4*Math.sqrt(n); const rx=b.rally.x+Math.cos(a)*r, ry=b.rally.y+Math.sin(a)*r; const ok=walkableP(rx,ry); u.order={type:'move',x:ok?rx:b.rally.x,y:ok?ry:b.rally.y}; setPath(u,u.order.x,u.order.y); } else u.home={x:u.x,y:u.y}; }
    }
  }
  if(d.attack){
    b.cd-=dt; b.acq-=dt;
    if(b.acq<=0){ b.acq=0.25; if(!validTarget(b,b.target) || dist(b,b.target)-b.target.r>d.range*TILE || fireBlocked(b,b.target)) b.target=findTarget(b,d.range); }   /* not through rock */
    if(b.target && validTarget(b,b.target)){ b.angle=Math.atan2(b.target.y-b.y,b.target.x-b.x); if(b.cd<=0 && dist(b,b.target)-b.target.r<=d.range*TILE) fire(b,b.target); }
  }
}

/* Mend sites (Dec 2026): a break in the station's pipes or tanks that an Engineer makes whole, g.mendSite(tag,box,ch,opt) in 14. Only on your order
   (noBlock keeps him from starting by himself), as an ordinary repair: b.hp climbs, the rest of the squad covers him. Whole: the tiles change (mendTiles). */
const MEND={ sec:15 };   /* seconds one Engineer needs for a break (a Lieutenant half of it, two Engineers together half of it) */
function updateMendSite(b,dt){ const f=b.hp/b.maxHp, busy=b.hp>(b.hp0||0)+1e-6; b.hp0=b.hp; if(busy&&G.mends[b.tag]==='site') G.mends[b.tag]='busy';
  b.status=busy||f>0.02?{ txt:`REPAIR ${Math.floor(f*100)}%`, col:busy?'#5fe3b0':'#ffb347', size:busy?CHARGE_LABEL.size:0 }:null;
  if(b.hp<b.maxHp) return; b.dead=true; G.mends[b.tag]='done'; G.sel=G.sel.filter(x=>x!==b); mendTiles(b.box,b.ch); SFX.play('complete',b.x,b.y); G.selDirty=true;
  const [x,y,w,h]=b.box; for(let i=0;i<14;i++) G.fx.push({k:'steam',x:(x+Math.random()*w)*TILE,y:(y+Math.random()*h)*TILE,vx:rand(-20,20),vy:rand(-40,-12),t:rand(0.7,1.3),max:1.3}); G.fx.push({k:'landring',x:b.x,y:b.y,t:0.8,max:0.8}); }
/* the sign round it: an amber dashed frame that turns into a green bar while he works (2D ground, and the 3D top layer) */
function drawMendSite(b,now){ const [bx,by,w,h]=b.box, x=bx*TILE, y=by*TILE, W=w*TILE, H=h*TILE, f=b.hp/b.maxHp, p=0.5+0.5*Math.sin(now/260);
  ctx.save(); ctx.lineWidth=2; ctx.setLineDash([7,5]); ctx.lineDashOffset=-now/60; ctx.strokeStyle='rgba(0,0,0,.6)'; ctx.strokeRect(x-3,y-3,W+6,H+6); ctx.strokeStyle=`rgba(255,179,71,${0.45+0.4*p})`; ctx.strokeRect(x-4,y-4,W+8,H+8); ctx.setLineDash([]);
  if(f>0.02){ ctx.fillStyle='#000'; ctx.fillRect(x-1,y+H+7,W+2,7); ctx.fillStyle='#5fe3b0'; ctx.fillRect(x,y+H+8,Math.round(W*f),5); } ctx.restore(); }
/* Generators (mission objects): start broken, come online when fully repaired, shut down when badly damaged.
   A running generator lights the area around it (see computeFog). */
function updateGenerator(b,dt){
  const d=b.def;
  if(b.powered===undefined){ b.powered=false; b.hp=b.maxHp*d.startHp; }
  if(!b.powered && b.hp>=b.maxHp-0.5){ b.powered=true; SFX.play('complete',b.x,b.y); say('Colony grid',`${b.label||'Generator'} online.`,'sys'); G.pings.push({x:b.x,y:b.y,t:0,col:'#ffd23f'}); G.selDirty=true; }
  else if(b.powered && b.hp<b.maxHp*d.failAt){ b.powered=false; b.flickT=1.4;   /* its lights flicker out */ SFX.play('alarm',b.x,b.y); say('Alert',`${b.label||'Generator'} is down! Repair it.`,'alert'); G.pings.push({x:b.x,y:b.y,t:0,col:'#ff5a4f'}); G.selDirty=true; }
  b.status = b.powered ? {txt:'ONLINE',col:'#ffd23f'} : {txt:`OFFLINE ${Math.floor(b.hp/b.maxHp*100)}%`,col:'#ff9a3c'};
}
/* Seismic charges: an Engineer standing still on a site arms a charge; the charge must survive its fuse.
   b.opt (from g.chargeSite(at,tag,opt), Dust Landing's breaching charge): arm/fuse seconds, blast radius, reset (a hit or a step off starts the arming over),
   own (damage to your own soldiers in the blast, with a red ring while the fuse burns), opens (the wall tag it blows away), name (what the barks call it). */
/* label size (px) of a charge being armed and of its fuse countdown; other status labels stay 10 px */
const CHARGE_LABEL={ size:16 };
function chargeOpt(b){ return b.opt||{}; }
function updateChargeSite(b,dt){
  const o=chargeOpt(b), armTime=o.arm||b.def.armTime;
  let eng=G.ents.find(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.faction==='corps'&&e.def.builder&&!e.moving&&Math.hypot(e.x-b.x,e.y-b.y)<1.6*TILE);
  if(eng&&o.reset&&G.time-(eng.hitAt??-9)<0.3) eng=null;   /* hit while arming: he flinches and loses his place */
  const C=G.charges&&G.charges[b.tag];
  if(eng){ b.arm+=dt*(hasPerk(eng)?PERKS.engineer.speed:1)/armTime; if(C) C.state='arming'; eng.face=b.x>eng.x?1:-1; if(Math.random()<dt*6) G.fx.push({k:'spark',x:b.x+rand(-6,6),y:b.y-4,vx:rand(-30,30),vy:rand(-50,-10),t:0.3,max:0.3,col:'#ffd23f'}); }
  else if(b.arm>0){ if(C && C.state==='arming') C.state='site';
    if(o.reset){ b.arm=0; G.fx.push({k:'text',x:b.x,y:b.y-20,t:1.2,max:1.2,txt:'INTERRUPTED',col:'#ff5a4f'}); if(C) C.resets=(C.resets||0)+1;
      if(G.time>(b.resetSaid||-99)){ b.resetSaid=G.time+8; say('Engineer',`Lost the ${o.name||'charge'}! I have to start over.`,'alert'); } } }
  b.status={ txt: b.arm>0 ? `ARMING ${Math.floor(b.arm*100)}%` : (o.label||'CHARGE SITE'), col:'#ff9a3c', size: b.arm>0?CHARGE_LABEL.size:0 };   /* arming: a big label, easy to read */
  if(b.arm>=1){ b.dead=true; const c=makeBuilding('charge','corps',b.tx,b.ty,true); c.tag=b.tag; c.opt=b.opt; c.fuse=o.fuse||c.def.fuse; G.stats.built--;
    if(o.own){ c.ring={ x:c.x, y:c.y, r:(o.blast||c.def.blast)*TILE, col:'#ff5a4f', label:'BLAST', fill:0.12, blink:120, charge:c.tag }; (G.rings=G.rings||[]).push(c.ring); }
    if(C){ C.state='armed'; C.charge=c; } SFX.play('ack',b.x,b.y);
    say('Engineer',o.own?`${o.name?o.name[0].toUpperCase()+o.name.slice(1):'Charge'} armed. ${c.fuse} seconds. Get clear!`:`Charge armed. ${c.fuse} seconds. Keep them off it!`,'sys'); G.selDirty=true; }
}
function chargeRingOff(c){ if(G.rings&&c.ring){ const i=G.rings.findIndex(z=>z.charge===c.tag); if(i>=0) G.rings.splice(i,1); } c.ring=null; }
function updateCharge(b,dt){
  b.fuse-=dt; b.status={ txt:`${Math.ceil(b.fuse)}`, col: b.fuse<10 && Math.floor(b.fuse*4)%2 ? '#ffffff' : '#ff5a4f', size:CHARGE_LABEL.size };
  if(b.fuse>0) return;
  const d=b.def, o=chargeOpt(b), R=(o.blast||d.blast)*TILE; b.blown=true; b.dead=true; setBlock(b,0); chargeRingOff(b);
  for(const e of G.ents){ if(e.dead||e.kind==='crate'||e.invuln||(e.def&&e.def.scenery)) continue; const r=Math.hypot(e.x-b.x,e.y-b.y); if(r>=R) continue;
    if(e.faction!=='corps') damage(e,d.blastDamage,{faction:'corps',dead:true});
    else if(o.own&&e.kind==='unit') damage(e,o.own*(1-0.5*r/R),{faction:'none',dead:true});   /* your own soldiers: full near the charge, half at the rim */ }
  for(let i=0;i<60;i++) G.fx.push({k:'ember',x:b.x+rand(-20,20),y:b.y+rand(-20,20),vx:rand(-220,220),vy:rand(-260,40),t:rand(.6,1.4),max:1.4,col:pick(['#ff8a2a','#ffd23f','#ffffff','#8a8f9c'])});
  G.fx.push({k:'boom',x:b.x,y:b.y,t:0.9,max:0.9,r:R}); addDecal(b.x,b.y,R*0.7,'rgba(10,10,12,.7)'); SFX.play('boom',b.x,b.y); G.shake=Math.max(G.shake||0,0.8); hitstop(b.x,b.y,1.2); debrisBurst(b.x,b.y,30,['#8a7a6a','#5a4632','#b3a58f','#3a3c43'],170);   /* rock hangs in the air a long time */
  if(o.opens) blowWall(o.opens);
  if(G.charges&&G.charges[b.tag]) G.charges[b.tag].state='blown';
}
/* a blast takes a wall away: every tile of it bursts into twisted steel, sparks and smoke, and leaves a black scar */
function blowWall(tag){ for(const e of G.ents){ if(e.dead||e.tag!==tag||!(e.type==='membrane'||e.def&&e.def.scenery)) continue;
    e.dead=true; e.hp=0; e.blownUp=true; setBlock(e,0); addDecal(e.x,e.y,TILE*0.8,'rgba(14,14,16,.75)');
    debrisBurst(e.x,e.y,10,e.type==='door'?['#59616f','#3a3c43','#ffd23f','#8a8f9c']:['#6b3b7a','#3a1f44','#a6ff4a'],200);
    for(let i=0;i<10;i++) G.fx.push({k:'spark',x:e.x+rand(-12,12),y:e.y+rand(-8,8),vx:rand(-120,120),vy:rand(-160,-20),t:0.7,max:0.7,col:pick(['#ffd23f','#ff8a2a','#ffffff'])});
    for(let i=0;i<4;i++) G.fx.push({k:'ember',x:e.x+rand(-10,10),y:e.y,vx:rand(-20,20),vy:rand(-50,-20),t:rand(1.5,2.5),max:2.5,col:pick(['#5a5a62','#3a3c43','#8a8f9c'])}); } }
/* A destroyed charge leaves its site behind, so an Engineer can arm a new one. */
function chargeLost(c){ chargeRingOff(c); const s=makeBuilding('chargesite','corps',c.tx,c.ty,true); s.tag=c.tag; s.opt=c.opt; s.invuln=true; s.arm=0; G.stats.built--;
  if(G.charges&&G.charges[c.tag]) G.charges[c.tag].state='site'; say('Alert','The charge is destroyed! Arm it again.','alert'); }

/* ---------- supply drops: a folded-up structure flown in by dropship (g.supplyDrop) ----------
   It is set down on the pad as a crate. An Engineer with free hands who walks onto it picks it up and carries it,
   exactly like a sentry he packed up himself (D to deploy). The Mycelium leaves it alone. */
function dropSupply(lz,type){ const a=rand(0,Math.PI*2), r=TILE*0.6, x=lz.x+Math.cos(a)*r, y=lz.y+TILE*0.4+Math.sin(a)*r*0.4;
  G.ents.push({ id:NEXT_ID++, kind:'crate', supply:type, x, y, r:10, faction:'none', hp:toughHp(type) });
  G.pings.push({x,y,t:0,col:'#ffb347'}); SFX.play('complete');
  say('Dropship Icarus',`${BUILDINGS[type].name} is on the pad, folded up. Send an Engineer to pick it up.`,'sys'); }
/* an Engineer with free hands who walks onto a supply crate takes it */
function supplyPickup(c){ const u=G.ents.find(e=>e.kind==='unit'&&!e.dead&&!e.downed&&e.faction==='corps'&&e.def.builder&&!e.carry&&dist(e,c)<e.r+16); if(!u) return;
  c.dead=true; u.carry={type:c.supply,hp:c.hp}; SFX.play('ready'); bark(u,'build');
  G.fx.push({k:'text',x:c.x,y:c.y-14,t:1.4,max:1.4,txt:BUILDINGS[c.supply].name.toUpperCase(),col:'#ffb347'});
  say('Engineer',`Got the ${BUILDINGS[c.supply].name}. Tell me where you want it.`,'sys'); G.selDirty=true; }
/* ---------- mission kits (Nov 2026, Dust Landing's breaching kit) ----------
   dropKit(x,y,kit): a case on the ground, kit = { tag, name }. Only an Engineer takes it (u.kit = kit); the Brood leaves it alone.
   The mission decides what the kit does and drops it again where its carrier fell. */
function dropKit(x,y,kit,quiet){ const c={ id:NEXT_ID++, kind:'crate', kit, x, y, r:10, faction:'none', value:0 }; G.ents.push(c);
  G.pings.push({x,y,t:0,col:'#ff5a4f'}); if(!quiet) SFX.play('complete'); return c; }
function kitPickup(c){ const u=G.ents.find(e=>e.kind==='unit'&&!e.dead&&!e.downed&&e.faction==='corps'&&e.def.builder&&!e.kit&&dist(e,c)<e.r+16); if(!u) return;
  c.dead=true; u.kit=c.kit; SFX.play('ready'); bark(u,'build');
  G.fx.push({k:'text',x:c.x,y:c.y-14,t:1.4,max:1.4,txt:c.kit.name.toUpperCase(),col:'#ff8a6a'}); G.selDirty=true; }
/* a pack of flares (Dec 2026): any soldier takes it, crate.flarePack = how many */
function dropFlares(x,y,n){ const c={ id:NEXT_ID++, kind:'crate', flarePack:n, x, y, r:10, faction:'none', value:0 }; G.ents.push(c); G.pings.push({x,y,t:0,col:'#ff9a3c'}); return c; }
function flarePickup(c){ const u=G.ents.find(e=>e.kind==='unit'&&!e.dead&&!e.downed&&e.faction==='corps'&&dist(e,c)<e.r+12); if(!u) return; c.dead=true; G.flares+=c.flarePack; SFX.play('pickup'); G.selDirty=true;
  G.fx.push({k:'text',x:c.x,y:c.y-12,t:1.4,max:1.4,txt:`+${c.flarePack} FLARES`,col:'#ff9a3c'}); }
function drawFlarePack(c,now){ const x=Math.round(c.x-10), y=Math.round(c.y-8+Math.sin(now/300+c.id)*1.5); ctx.fillStyle='#2b3038'; ctx.fillRect(x,y,20,14); ctx.fillStyle='#3d4552'; ctx.fillRect(x+1,y+1,18,3);
  for(let i=0;i<4;i++){ ctx.fillStyle='#c0392b'; ctx.fillRect(x+3+i*4,y-4,3,9); ctx.fillStyle='#ffd7a0'; ctx.fillRect(x+3+i*4,y-5,3,2); } ctx.fillStyle='#ff9a3c'; ctx.fillRect(x+2,y+9,16,2); }
function drawKit(c,now){ const bob=Math.sin(now/300+c.id)*1.5, p=0.5+0.5*Math.sin(now/240);
  ctx.strokeStyle=`rgba(255,90,79,${0.35+0.45*p})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(c.x,c.y+4,15,8,0,0,Math.PI*2); ctx.stroke();
  const x=Math.round(c.x-12), y=Math.round(c.y-10+bob); ctx.fillStyle='#6a2a22'; ctx.fillRect(x,y,24,16); ctx.fillStyle='#f2c230'; ctx.fillRect(x,y+3,24,2); ctx.fillRect(x,y+11,24,2);
  ctx.fillStyle='#2a1210'; ctx.fillRect(x+9,y-2,6,2); ctx.fillStyle=`rgba(255,90,79,${0.6+0.4*p})`; ctx.fillRect(x+10,y+6,4,4); }
/* how many of a portable type the Lunar Corps has anywhere: standing, being set up, on an Engineer's back, on a pad or on a dropship */
function suppliesOf(type){ let n=0; for(const e of G.ents){ if(e.dead) continue;
    if(e.kind==='building'&&e.faction==='corps'&&e.type===type) n++;
    else if(e.kind==='unit'&&e.carry&&e.carry.type===type) n++;
    else if(e.kind==='crate'&&e.supply===type) n++;
    if(e.flight&&e.flight.cargo) n+=e.flight.cargo.filter(t=>t===type).length; } return n; }
function drawSupply(c,now){ const a=ARTC[BUILDINGS[c.supply].art], bob=Math.sin(now/300+c.id)*1.5, p=0.5+0.5*Math.sin(now/260);
  ctx.strokeStyle=`rgba(255,179,71,${0.35+0.45*p})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(c.x,c.y+4,15,8,0,0,Math.PI*2); ctx.stroke();
  ctx.drawImage(ARTC.crate,Math.round(c.x-13),Math.round(c.y-8+bob),26,21);
  ctx.globalAlpha=0.95; ctx.drawImage(a,Math.round(c.x-9),Math.round(c.y-24+bob),18,18); ctx.globalAlpha=1; }
