'use strict';
/* ---------- 2g. combat ---------- */
function hostile(a,b){ if(a===b||a==='none'||b==='none') return false; if(a==='wild') return false; if(b==='wild') return a==='swarm'; return true; }
function visibleTo(faction,e){ if(faction!==(G?G.side:'corps')) return true; return isVisible(e); }   /* the computer's side sees everything its units could */
function isVisible(e){ if(e.faction===G.side) return true; if(e.def&&e.def.cloak&&!(e.revealT>0)) return false; const tx=Math.floor(e.x/TILE), ty=Math.floor(e.y/TILE), i=ty*G.map.w+tx; return (e.kind==='building'&&e.type!=='cocoon') ? G.seen[i]>0 : G.vis[i]>0; }
/* the Mycelium leaves a generator alone once it is off: there is nothing left in it to break (it cannot be destroyed) */
function deadGen(u,t){ return u.faction==='swarm' && !!t.def && (t.def.generator ? !t.powered : t.type==='beacon' && !t.owned); }   /* nor a beacon that is off (10b-beacons.js) */
/* Line of fire: a rock wall (#, high rock ^, crystal *, cliff %) and a Swarm membrane stop gunfire, acid, flame, either way.
   Low rock does not: you shoot over a crater rim ( ) ). Lobbed things (grenades, the Matron's eggs and acid rain) fly over.
   The thing you aim at itself never blocks (you can shoot the membrane). Membrane tiles are gathered once per frame. */
const FIRE_BLOCK = { '#':1, '^':1, '*':1, '%':1, 'V':1, 'K':1, 'G':1, 'U':1 };   /* V, K: the walls of Kappa Station's ruins (Dec 2026), G, U: its gas tanks, stop bullets and sight; pipe runs do not */
function membraneTiles(){ if(G._membT===G.time&&G._memb) return G._memb; const S=new Set(); for(const e of G.ents) if(!e.dead&&e.type==='membrane') S.add(e.ty*G.map.w+e.tx); G._memb=S; G._membT=G.time; return S; }
function fireBlocked(u,t){ const m=G.map, W=m.w, S=membraneTiles(), dx=t.x-u.x, dy=t.y-u.y, L=Math.hypot(dx,dy), n=Math.ceil(L/6); if(n<2) return false;
  const k0=Math.floor(u.y/TILE)*W+Math.floor(u.x/TILE), k1=Math.floor(t.y/TILE)*W+Math.floor(t.x/TILE), own=t.kind==='building'&&t.size?t:null;
  for(let i=1;i<n;i++){ const x=u.x+dx*i/n, y=u.y+dy*i/n, tx=Math.floor(x/TILE), ty=Math.floor(y/TILE), k=ty*W+tx; if(k===k0||k===k1) continue;
    if(own&&tx>=own.tx&&tx<own.tx+own.size&&ty>=own.ty&&ty<own.ty+own.size) continue;   /* the structure you aim at */
    if(FIRE_BLOCK[m.tiles[k]]||furnStops(m,k)||doorShutAt(k)||(S.has(k)&&t.type!=='membrane')) return true; } return false; }
const NEST_PARTS=new Set(['hive','egg','cocoon']);   /* what a squad with u.noNest leaves alone: the nest itself and what lies at its foot */
function validTarget(u,t,explicit){ return t && !t.dead && !t.calf && !petSafe(t) && !t.invuln && !deadGen(u,t) && !(t.downed&&spareDowned(u)) && !(u.truce&&t.faction===u.truce) && !(u.spare&&t===u.spare) && (explicit||!outLeash(u,t)) && !(t.truce&&t.truce===u.faction) && t.kind!=='crate' && !(t.clickOnly&&u.faction==='swarm'&&!explicit) && !(u.noNest&&NEST_PARTS.has(t.type)&&!explicit) && t.faction!==u.faction && (explicit||hostile(u.faction,t.faction)) && visibleTo(u.faction,t) && !(t.crew&&u.faction==='swarm'&&veiled(t)); }   /* Rogue: the veil (Among Them) */
/* the Mycelium (except the Matron) leaves a downed soldier alone: it wants the body */
function spareDowned(u){ return u.faction==='swarm'&&!(u.def&&u.def.boss); }
/* the Mycelium wants the escort (Dr. Maas) above all: in a fight it picks her over a soldier up to pull tiles closer, and hunters within hunt tiles of her go for her */
const SWARM_VIP = { pull:3, hunt:22 };
/* u.leash {x,y,r} (px): a unit that guards a spot (Needle and Thread's garrison) never picks a target standing further than r from it */
const outLeash=(u,t)=>!!u.leash&&Math.hypot(t.x-u.leash.x,t.y-u.leash.y)>u.leash.r;
function findTarget(u,rangeTiles,unitsOnly){
  const R=rangeTiles*TILE; let best=null, bs=Infinity;
  for(const e of G.ents){ if(e.dead||e.calf||petSafe(e)||e.kind==='crate'||!hostile(u.faction,e.faction)) continue;   /* nothing ever harms the calf (09c-pet-tricks.js) */
    if(unitsOnly && (e.kind!=='unit'||e.def.passive)) continue;
    if(e.downed&&spareDowned(u)) continue;
    if(deadGen(u,e)) continue;
    if(e.faction==='wild'&&u.faction==='swarm'&&G.swarm.cfg.spareFauna) continue;   /* a mission can leave the grazers alone until you send the brood at them */   /* the Mycelium wants the body, not a corpse full of holes */
    if(outLeash(u,e)) continue;   /* a garrison on a leash only fights what comes near its camp */
    if(e.clickOnly&&u.faction==='swarm') continue;   /* The Graft's Relay Tower: the Brood only goes for it when you send it */
    if(u.noNest&&NEST_PARTS.has(e.type)) continue;   /* The Hollow Choir: a search team on its way into a nest's room holds its fire on the nest (hive, eggs, cocoons) until the circle stands */
    if(e.invuln || (u.truce&&e.faction===u.truce) || (e.truce&&e.truce===u.faction)) continue;
    if(e.crew&&u.faction==='swarm'&&veiled(e)) continue;   /* Rogue: the brood looks right through one of its own (the veil, Among Them) */
    const d=dist(u,e)-e.r; if(d>R) continue; if(!visibleTo(u.faction,e)) continue; if(fireBlocked(u,e)) continue;   /* not through rock or a membrane */
    let score=d + (e.downed ? 90 : 0) + (e.kind==='building' ? 70 : 0) + (e.def.boss ? 80 : 0) + (e.type==='cocoon' ? -40 : 0) + (e.faction==='wild' ? 90 : 0) + (e.def.escort&&u.faction==='swarm' ? -SWARM_VIP.pull*TILE : 0) + (e.scent&&u.faction==='swarm' ? 4*TILE : 0);   /* Hive Scent (Rogue): the brood picks him last */   /* the Mycelium goes for an escort (Dr. Maas) first */
    if(score<bs){ bs=score; best=e; } }
  return best;
}
function fire(u,t){ u.firedAt=G.time;   /* a shield that strikes lets its hiders loose (12b-brood-screen.js) */
  const d=u.def; u.cd=d.cooldown*rand(0.9,1.1)/(u.enrage||1)/(u.rateMul||1)/(u.auraT>0?AURA.rate:1)*(u.waverT>0?AURA.waver.rate:1)*(u.dazeT>0?(UNITS.broodmother.screechSlow||1):1);   /* dazeT: the Matron's screech */ const dm=(u.dmgMul||1)*(u.blindT>0?SWARM_LIGHT.dmg:1)*(u.crew?feverOf(u)*(u.feral>0?1.3:1):1);   /* Rogue: taint is fever, feral hits harder */
  if(u.crew) breakVeil(u);   /* Rogue: a shot tears the veil (Among Them) */
  if(u.type==='trooper'&&hasPerk(u)&&t.kind==='unit') throwGrenade(u,t);
  if(u.faction==='corps'&&u.kind==='unit'){ if(G.time-(G.lastFight||-99)>8) bark(u,u.crew&&t.faction==='loyal'?'loyal':'contact'); G.lastFight=G.time; }
  const ang=Math.atan2(t.y-u.y,t.x-u.x); u.angle=ang;
  const mx = u.kind==='building' ? u.x+Math.cos(ang)*12 : u.x+u.face*12, my = u.kind==='building' ? u.y-4+Math.sin(ang)*12 : u.y-8;
  if(u.faction==='corps'||isVisible(u)) SFX.play(d.attack==='bullet'?(u.type==='gunner'?'gunner':u.type==='sentry'?'sentry':'rifle'):d.attack==='flame'?'flame':d.attack==='acid'?'spit':d.attack==='plasma'?'plasma':'slash',u.x,u.y);
  if(d.attack==='bullet'){
    const hx=t.x+rand(-5,5), hy=t.y-6+rand(-5,5);
    G.fx.push({k:'tracer',x1:mx,y1:my,x2:hx,y2:hy,t:0.06,max:0.06});
    G.fx.push({k:'flash',x:mx,y:my,t:0.05,max:0.05}); if(u.faction==='corps') muzzleLight(mx,my);
    strayRound(mx,my,t);   /* now and then a round goes past: dust or rock chips */
    if(Math.random()<0.35) G.fx.push({k:'spark',x:hx,y:hy,vx:rand(-40,40),vy:rand(-60,0),t:0.25,max:0.25,col:'#ffe2a8'});
    damage(t,d.damage*dm,u); volStray(u,t,d.damage*dm); if(u.acidRounds) acidRound(u,t); if(u.type==='gunner'){ suppress(t); ejectCasing(u); } if(u.type==='sentry') sentryFired(u);
  } else if(d.attack==='flame'){ if(Math.random()<0.4) muzzleLight(mx,my);
    for(let i=0;i<3;i++){ const a=ang+rand(-0.25,0.25), sp=rand(140,200)*(1+(u.rangeBonus||0)/(d.range||1)*0.8); G.fx.push({k:'flame',x:mx,y:my,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:0.38,max:0.38}); }
    const R=(d.splash||1)*TILE;
    for(const e of G.ents){ if(e.dead||e.kind==='crate'||(!hostile(u.faction,e.faction)||(u.truce&&e.faction===u.truce))&&e!==t) continue; if(dist(e,t)<=R+e.r*0.5){ damage(e,d.damage*dm*((d.bonus&&d.bonus[e.type])||1),u); } }
    volSplash(t.x,t.y,R,d.damage*dm,u,t);
    if(u.faction==='corps') for(const b of G.ents){ if(!b.dead&&b.kind==='body'&&dist(b,t)<=R+TILE*0.5) burnBody(b); }
    if(u.faction==='corps') groundFire(t.x+rand(-6,6),t.y+rand(-4,4),u);   /* the ground keeps burning where the flame lands (FIRE) */
  } else if(d.attack==='plasma'){
    u.revealT=Math.max(u.revealT||0,1.5); const dd=dist(u,t); G.shots.push({k:'plasma',sx:mx,sy:my,tx:t.x,ty:t.y-6,t:0,dur:dd/460+0.05,src:u,dmg:d.damage*dm,splash:0.4*TILE,faction:u.faction});
  } else if(d.attack==='acid'){
    const dd=dist(u,t), ch=ANIM.spitCharge||0; u.chargeT=ch;   /* its throat swells first: the acid leaves ch seconds later (you can step aside) */
    G.shots.push({k:'acid',sx:mx,sy:my,tx:t.x+rand(-6,6),ty:t.y+rand(-6,6),t:-ch,dur:dd/230+0.15,src:u,dmg:d.damage*dm,splash:(d.splash||0.6)*TILE,faction:u.faction});
  } else {
    damage(t,d.damage*dm,u); u.lunge=0.12; if(u.def.heavyTurn) u.hd=Math.atan2(t.x-u.x,t.y-u.y); if(u.faction==='swarm') clawed(t,u);   /* claws on metal */
    if(u.type==='brute'&&t.kind==='unit'){ if(u.chargeOn) chargeImpact(u,t); else hitstop(t.x,t.y); }   /* a Brute's blow: a charge knocks them flying (BRUTE_CHARGE), every blow a hitstop */
    G.fx.push({k:'slash',x:t.x,y:t.y-8,t:0.16,max:0.16,face:u.face});
  }
}
function damage(t,amt,src){
  if(!t||t.dead||t.calf||petSafe(t)) return;
  if(t.type==='volatile'){ volHit(t,amt,src); return; }   /* fuel drums, gas bottles (10c-volatile.js) */
  if(t.kind==='building' && !t.built) amt*=1.25;
  if(t.def.ground) return;
  if(t.invuln){ if(Math.random()<0.05) G.fx.push({k:'text',x:t.x,y:t.y-12,t:0.8,max:0.8,txt:'SEALED',col:'#ff9a3c'}); return; }
  if(t.bossState) t.bossState.calm=0;
  if(t.bossState&&t.bossState.retreat==='go') amt*=1-t.def.fleeArmor;   /* on her way back to her lair she takes less */
  if(t.def.boss&&t.bossState&&t.bossState.phase>=3&&src&&src.faction==='corps'){   /* her brood throws itself in the way: a share of the hit lands on a shield */
    const sh=G.ents.filter(e=>!e.dead&&e.shieldOf===t&&Math.hypot(e.x-t.x,e.y-t.y)<t.r+3*TILE);
    if(sh.length){ const s=pick(sh), part=amt*t.def.shieldShare; damage(s,part,src); amt-=part; } }
  t.calm=0; t.hitAt=G.time;
  if(t.faction==='wild'&&src&&src.x!=null) t.scareFrom={x:src.x,y:src.y};   /* a grazer bolts away from what hit it (FAUNA in 09-unit-behaviour.js) */
  if(t.type==='grazer'&&src&&src.kind==='unit'&&src.faction!=='swarm'&&src.faction!=='wild'&&[src.target,src.order&&src.order.target].some(isGrazer)){ t.aimedBy=src; t.aimedAt=G.time; }   /* shot at on purpose: the bull comes for him (bullPrey, 09c-pet-tricks.js) */
  if(t.type==='grazer'&&amt>0) grazerCry(t);   /* and bellows */
  const armor=t.armor!=null?t.armor:t.def.armor; if(armor) amt*=1-armor;   /* t.armor: per mission (mission.tough) */
  if(t.hitMul&&src&&src.faction==='corps') amt*=t.hitMul;   /* t.hitMul: a mission makes the Corps hit harder on this one (The Matron's Call: incendiary rounds, mcPace) */
  amt=coverDamage(t,amt,src);
  if(t.type==='hive') amt=hiveShell(t,amt,src);   /* it folds shut at its marks (HIVE_SHELL, 12-brood-director.js) */
  if(t.auraT>0) amt*=1-AURA.armor;   /* the Captain's leadership */
  if(t.molt>0) amt*=MOLT.vuln;   /* a Husk shedding its skin is soft */
  if(t.downed&&!(src&&src.def&&src.def.boss)){ const D=SQUAD.downed, d=t.downed; t.flash=0.07;   /* down: splash, acid and pools no longer finish him off on the spot; they shorten his time, never below minLeft */
    if(d.t>D.minLeft) d.t=Math.max(D.minLeft,d.t-amt/t.maxHp*D.hitTime); return; }
  if(t.kind==='unit'&&t.faction==='swarm'&&t.def.bio!==false&&!(t.splatT>G.time)){ t.splatT=G.time+0.12; hitSplat(t,src); }   /* green ichor */
  if(t.faction===G.side&&!t.def.ground) hurtNote(t,amt,src);   /* heavy damage: the screen edge glows red */
  const was=t.hp; t.hp-=amt; if((t.def.noDestroy||t.noDestroy)&&t.hp<1) t.hp=1; if(t.hpFloor!=null&&t.hp<t.hpFloor) t.hp=Math.min(was,t.hpFloor); t.flash=0.07;   /* t.hpFloor: a mission keeps it alive above this (The Matron's Call, mcPace) */
  if(t.osprey&&!t.ospBroke&&t.hp<t.maxHp*OSPREY.breakAt){ ospreyBreak(t,src); return; }   /* the Osprey crew never dies in a Corps mission: he breaks off and runs (32-osprey.js) */
  /* a drill soldier (training): inside his zone he gets up again at once; outside it he falls like anyone (or, with t.drill.noBody(), dies without leaving a body) */
  if(t.drill&&t.hp<1){ const z=t.drill; if(!z.r||Math.hypot(t.x-z.x,t.y-z.y)<=z.r){ t.hp=t.maxHp*z.rise; z.held=(z.held||0)+1; G.fx.push({k:'text',x:t.x,y:t.y-24,t:1,max:1,txt:'HOLDS',col:'#ffb347'}); }
    else if(z.noBody&&z.noBody()){ t.noBody=true; kill(t,src); return; } }
  if(t.kind==='unit'&&t.faction==='corps'&&t.hp>0&&was>=t.maxHp*0.3&&t.hp<t.maxHp*0.3) bark(t,'hurt'); if(t.def.cloak) t.revealT=Math.max(t.revealT||0,2);
  if(t.faction===G.side && src && src.faction && hostile(src.faction,t.faction)) raiseAlert(t);
  if(src&&src.faction){ t.hitF=src.faction; t.hitFAt=G.time; }   /* which side hit it last (Needle and Thread: the crew hitting the garrison raises the alarm) */
  if(t.kind==='building') t.hitBy=src;
  else if(t.kind==='unit'&&src&&src.kind==='unit'){ t.shotBy=src; t.shotAt=G.time; }   /* who hit him last, and when (Needle and Thread's garrison reads it) */
  if(t.kind==='unit' && src && !src.dead){
    if(t.def.passive){ if(!isBull(t)){ const a=Math.atan2(t.y-src.y,t.x-src.x); t.order={type:'move',x:t.x+Math.cos(a)*120,y:t.y+Math.sin(a)*120}; setPath(t,t.order.x,t.order.y); } }   /* a bull keeps on coming */
    else if((!t.target||t.target.kind==='building') && src.kind==='unit' && (!t.order||t.order.type!=='move') && t.def.damage && hostile(t.faction,src.faction) && !(t.truce&&src.faction===t.truce) && !(src.truce&&src.truce===t.faction)) t.target=src;
  }
  if(t.type==='hive' && src){ hiveAlarm(t,src); hiveSpatter(t,src); }   /* acid blood: soldiers too close get it back (HIVE_ACID, 12-brood-director.js) */
  if(t.hp<=0&&t.kind==='unit'){ t.fellTo=src&&src.faction||null; if(G.mission&&G.mission.onFall) G.mission.onFall(t,src); }   /* which side brought him down, and the mission hears of it (Needle and Thread counts only the crew's) */
  if(t.hp<=0 && canGoDown(t,src)){ goDown(t,src); if(src&&src.type==='husk'&&!src.dead) huskScream(src); return; }   /* a Husk screams when it brings one down, too */   /* a soldier first goes down; a Medic can still patch him up */
  if(t.hp<=0) kill(t,src);
}
function kill(e,src){
  if(e.dead) return; e.dead=true; e.hp=0;
  if(e.kind==='building'){ if(e.type==='relay'&&e.built) toppleFx(e);   /* its mast collapses into the box */
    if(!e.def.noBlock) setBlock(e,0);
    const big=e.size*TILE;
    if(e.type==='hive'){ hiveDeath(e); hiveLastBrood(e); slowmoKill(e); }   /* the last hive of a mission: slow motion (SLOWMO) */   /* the last scream: it shakes and shrieks, its brood flees, then it caves in under smoke */
    else { if(e.type!=='cocoon') SFX.play('boom',e.x,e.y); else SFX.play('squelch',e.x,e.y);
      for(let i=0;i<(e.size*10);i++) G.fx.push({k:'ember',x:e.x+rand(-big/3,big/3),y:e.y+rand(-big/3,big/3),vx:rand(-60,60),vy:rand(-90,-10),t:rand(.4,1),max:1,col:e.faction==='swarm'?'#a6ff4a':pick(['#ff8a2a','#ffd23f','#ffffff'])});
      if(e.type!=='relay'||!e.built) G.fx.push({k:'boom',x:e.x,y:e.y,t:0.5,max:0.5,r:big*0.8}); }   /* a tower collapses instead (toppleFx) */
    addDecal(e.x,e.y,big*0.55,e.faction==='swarm'?'rgba(48,90,20,.55)':'rgba(10,10,12,.6)');
    if(e.type==='charge' && e.tag) chargeLost(e);
    if(e.type==='hive') G.stats.hives++;
    if(e.type==='hive') rogueKill(e,src);   /* Rogue: a hive killed without fire is harvested */
    if(e.type==='hive' && src && src.faction==='corps') gainXP(src,VET_XP.hive);
    if(e.faction===G.side){ G.stats.lost++; G.stats.assets=(G.stats.assets||0)+1; }   /* a building of yours: towers, sentries, barricades, charges */
    if(e.type==='cocoon' && src && src.faction==='corps') G.fx.push({k:'text',x:e.x,y:e.y-14,t:1,max:1,txt:'PURGED',col:'#a6ff4a'});
  } else { if(e.def.boss) slowmoKill(e);   /* the Matron dies: slow motion (SLOWMO) */
    const col = e.faction==='swarm' ? 'rgba(90,190,30,.6)' : e.faction==='wild' ? 'rgba(150,120,80,.55)' : 'rgba(120,24,24,.6)';
    addDecal(e.x,e.y,e.r*1.1,col);
    if(e.faction==='corps'||isVisible(e)) SFX.play(e.faction==='swarm'?'squelch':e.type==='grazer'?'grazerDie':'death',e.x,e.y);
    for(let i=0;i<8;i++) G.fx.push({k:'spark',x:e.x,y:e.y-6,vx:rand(-70,70),vy:rand(-90,10),t:0.45,max:0.45,col:e.faction==='swarm'?'#a6ff4a':'#d23a3a'});
    if(e.faction===G.side){ G.stats.lost++; G.stats.soldiers=(G.stats.soldiers||0)+1; }
    rogueKill(e,src);   /* Rogue: samples, the loyal Corps, a fallen crew member (31-rogue.js) */
    if(e.faction==='corps') obituary(e); if(e.faction==='corps'&&e.def.bio&&e.fallT==null) soldierFalls(e);
    if(src&&src.type==='husk'&&!src.dead&&e.faction==='corps'&&e.kind==='unit') huskScream(src);   /* a Husk screams over its kill */   /* the creature you steer grows by feeding */
    if(G.side==='swarm' && e.faction==='corps' && !e.def.escort){ G.stats.kills++; G.swarm.biomass+=SWARM_PLAY.kill; }   /* playing the Mycelium: every soldier who dies (also one who bleeds out) feeds the brood */
    if(e.faction==='swarm' && e.def.bio!==false) splashAcid(e);
    if(e.faction==='swarm' && !e.def.boss) meltFx(e);   /* it curls up and melts into its own acid */
    if(e.def.burst) bloaterBurst(e);
    if(e.faction==='swarm' && src && src.faction==='corps'){ if(G.side==='corps') G.stats.kills++; if(src.vet){ src.vet.kills++; gainXP(src, VET_XP[e.type]||VET_XP.kill); } }
    if(e.order && e.order.type==='build' && !e.order.site && !e.order.deploy) G.salvage+=BUILDINGS[e.order.btype].cost;
    if(e.faction==='corps' && e.def.bio && src && src.def && src.def.boss && src.def.feedHeal && !src.dead){ src.hp=Math.min(src.maxHp,src.hp+src.def.feedHeal*src.maxHp); if(typeof bossAnim==='function') bossAnim(src,'eat'); G.fx.push({k:'text',x:src.x,y:src.y-80,t:1.2,max:1.2,txt:'FEEDS',col:'#a6ff4a'}); }   /* what she kills, she eats: it heals her */
    if((e.faction==='corps'||e.faction==='loyal') && e.def.bio && !e.noBody && !(e.vet&&e.vet.risen) && !(src&&src.def&&src.def.boss) && walkableP(e.x,e.y)) makeBody(e);   /* the Mycelium can claim it later */
    else if(e.faction==='wild' && e.def.bio && !(src&&src.def&&src.def.boss) && walkableP(e.x,e.y)) makeBody(e,true);   /* fauna: whoever killed it (Dec 2026: the Corps too), the carcass lies until a Pyro burns it or the Mycelium drags it home and the hive turns it into a Bloater */
    else if(e.faction!=='corps' && e.def.bio && src && src.faction==='swarm' && !(src.def&&src.def.boss) && walkableP(e.x,e.y) && creepAt(e.x,e.y)>0.3){   /* nothing hatches off the creep */
      const c=makeBuilding('cocoon','swarm',Math.floor(e.x/TILE),Math.floor(e.y/TILE),true); c.x=e.x; c.y=e.y; c.r=9;
      c.hatchT=BUILDINGS.cocoon.hatch; c.hatchType=e.faction==='wild'?'bloater':(e.def.supply||1)>=2?'drone':'crawler'; G.swarm.biomass+=12; G.stats.cocoons++;   /* fauna becomes a Bloater */
    }
  }
  if(G.sel.includes(e)){ G.sel=G.sel.filter(x=>x!==e); G.selDirty=true; }
}
function addDecal(x,y,r,col){ G.decals.push({x,y,r,col,seed:Math.random()*1000,t:0}); if(G.decals.length>180) G.decals.shift(); }
function raiseAlert(t){ if(G.time-G.alertT<10) return; G.alertT=G.time; G.alert={x:t.x,y:t.y}; G.pings.push({x:t.x,y:t.y,t:0,col:'#ff5a4f'});
  /* late Dec 2026: the sound and the red ping say enough; text only for a building (or a hive) that is off the screen */
  const far=t.kind==='building'&&!onScreen(t);
  if(G.side==='swarm'){ SFX.play('heartbeat'); if(far) say('The Mycelium', t.type==='hive' ? 'A hive is burning.' : 'They are tearing down what we grew.', 'swarm alert'); return; }
  SFX.play('alarm');
  if(far) say('Alert', `${t.def.name} under attack.`, 'alert'); }
function hiveAlarm(h,src){ for(const e of G.ents){ if(e.kind==='unit'&&!e.dead&&e.faction==='swarm'&&!e.target&&!e.def.seed&&dist(e,h)<12*TILE) e.target=src; } hiveScream(h,src); }
/* Lieutenant Trooper: a grenade now and then, aimed at the thickest group near his target */
/* a human soldier (any side): a grenade hurts him less (PERKS.trooper.vsSoldier) */
const isSoldier=e=>e.kind==='unit'&&isSoldierType(e.type);
function throwGrenade(u,t){
  const P=PERKS.trooper; if(u.quiet) return;   /* hold fire (Q): no grenades either, not even with an attack order */ if(G.time<(u.nadeAt||0)) return; if(dist(u,t)>P.throw*TILE) return;
  let best=t, bn=0; for(const e of G.ents){ if(e.dead||e.kind!=='unit'||!hostile(u.faction,e.faction)||dist(e,t)>3*TILE) continue;
    let n=0; for(const o of G.ents) if(!o.dead&&o.kind==='unit'&&hostile(u.faction,o.faction)&&Math.hypot(o.x-e.x,o.y-e.y)<P.radius*TILE) n++; if(n>bn){ bn=n; best=e; } }
  if(bn<2 && !(t.def.supply>=2)) return;   /* not worth a grenade on a single small target */
  u.nadeAt=G.time+P.every; const dd=dist(u,best);
  G.shots.push({k:'grenade',sx:u.x,sy:u.y-10,tx:best.x,ty:best.y,t:0,dur:dd/260+0.25,src:u,dmg:P.damage*(u.dmgMul||1),splash:P.radius*TILE,faction:u.faction});
  bark(u,'grenade');
}
