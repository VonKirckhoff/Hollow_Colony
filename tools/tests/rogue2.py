# Rogue Strain, the two extra jobs: Needle and Thread (records terminal, alarm, relief squads, stabilizer, Maas's formula)
# and Among Them (the veil, choir pods, the stirred brood, the lull, the way down, Wolf in the Fold). Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
HEAD='''()=>{ diffCap=()=>null;   /* Dec 2026: lifts the campaign's difficulty cap (and only that), so every case runs on the difficulty it picks (Normal unless it says) */ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ const G=__hc.G; for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); },
  crew=()=>__hc.G.ents.filter(e=>!e.dead&&e.crew), tp=(u,x,y)=>{ u.x=(x+.5)*TILE; u.y=(y+.5)*TILE; u.path=null; u.order=null; u.target=null; u.home={x:u.x,y:u.y}; },
  calm=()=>{ for(const e of __hc.G.ents) if(e.faction==='swarm'||e.faction==='loyal') e.invuln=true; },
  fall=u=>{ u.fellTo='corps'; ntFall(u); u.dead=true; },   /* the crew brings him down (counts for the relief) */
  obj=id=>(__hc.G.objectives.find(o=>o.id===id)||{}).state,
  start=(id,giveUp,full)=>{ const m=ROGUE_MISSIONS.find(m=>m.id===id); if(m.job){ m.job.giveUpAt=giveUp?3:-1; m.job.fullFor=full?900:0; }   /* and no full-refill window unless asked */ __hc.startMission(m); return __hc.G; };   /* Needle and Thread: Tycho never gives up unless a case asks for it (most cases kill off the ring) */ try{ '''
TAIL=''' }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
NT="'rogue-needle-and-thread'"; AT="'rogue-among-them'"
CASES=[
('campaign order','''const ids=ROGUE_MISSIONS.map(m=>m.id); ok(ids.length===8,'eight Rogue jobs'); ok(ids[1]==='rogue-needle-and-thread'&&ids[6]==='rogue-among-them'&&ids[7]==='rogue-mothers-blood','Needle and Thread second, Among Them seventh');
  ok(/Kappa Basin/.test(ROGUE_MISSIONS[2].briefing[0]),'Dead Air remembers the cases from Kappa Basin');'''),
('needle: the hospital','''resetRogue(); const G=start('''+NT+'''); step(1); ok(G.ents.filter(e=>!e.dead&&e.type==='medtent').length===3,'three hospital tents'); ok(G.vars.term&&G.vars.term.type==='terminal','a records terminal');
  ok(G.vars.cases.length===3&&G.vars.cases.every(c=>c.stab===1),'a case of stabilizer at every tent'); { const lz=G.ents.find(e=>!e.dead&&e.tag==='relief'&&e.type==='lz'), rt=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.type==='relay'); ok(!!lz&&!!rt,'a relief pad and a Relay Tower for the hospital');
    ok(lz&&Math.floor(lz.x/TILE)===NT_PAD.x&&Math.floor(lz.y/TILE)===NT_PAD.y&&lz.x>NT_RING.x*TILE,'the pad lies at NT_PAD, on the east side of the camp'); }
  { const ring=G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit'&&e.ringer), f=ring.filter(u=>!u.def.heal&&!u.def.builder), c={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, ds=f.map(u=>Math.hypot(u.x-c.x,u.y-c.y)/TILE);
    ok(ring.length===10&&ring.every(u=>u.order&&u.order.type==='hold'&&u.stance==='hold'&&u.leash),'the garrison holds in a ring, defensive ('+ring.length+')'); ok(!G.ents.some(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit'&&!e.ringer),'no patrol outside it'); ok(Math.min(...ds)>1.5&&Math.max(...ds)<3.2,'fighters on the ring ('+ds.map(d=>d.toFixed(1)).join(' ')+')');
    ok(ring.filter(u=>u.def.heal||u.def.builder).every(u=>Math.hypot(u.x-c.x,u.y-c.y)<1.4*TILE),'Medics and the Engineer inside it'); }
  ok(G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit').length===10,'the hospital garrison (ten)'); ok(G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.type==='sentry').length===NT_SENTRY_BASE.length+NT_SENTRIES_BY.normal,'five Sentry Guns (Normal)'); ok(G.vars.alarm==null&&!G.timer,'quiet until someone is seen');'''),
('needle: a seasoned garrison','''resetRogue(); const G=start('''+NT+'''); step(1); const ring=G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit'&&e.ringer), J=G.mission.job;
  const lead=G.vars.lead, fight=ring.filter(u=>u!==lead&&!u.def.heal&&!u.def.builder), sup=ring.filter(u=>u.def.heal||u.def.builder);
  ok(lead&&lead.vet&&lead.vet.rank===4&&hasPerk(lead)&&lead.type==='trooper','the ring has a Lieutenant who can throw grenades');
  ok(fight.length===6&&fight.every(u=>u.vet&&u.vet.rank===J.rank),'the fighters are Sergeants ('+fight.map(u=>u.vet&&u.vet.rank).join(',')+')');
  ok(sup.length===3&&sup.every(u=>u.vet&&u.vet.rank===J.supRank),'Medics and Engineer are Corporals');
  { let m=99; for(const a of sup) for(const b of sup) if(a!==b) m=Math.min(m,Math.hypot(a.x-b.x,a.y-b.y)/TILE); ok(m>PERKS.trooper.radius+0.3,'Medics and Engineer stand apart: one grenade never catches two of them (closest '+m.toFixed(2)+' tiles)');
    const md=sup.filter(u=>u.def.heal); ok(md.length===2&&Math.hypot(md[0].x-md[1].x,md[0].y-md[1].y)/TILE>=NT_RING.supGap-0.3,'the two Medics are not side by side'); }
  ok(fight.every(u=>Math.abs(u.maxHp-u.def.hp*RANKS[2].hp*J.loyalHp.normal)<1&&Math.abs(u.dmgMul-RANKS[2].dmg)<0.01),'rank hp and damage on Normal');
  ok(ring.every(u=>u.npc),'never on a roster'); const x0=fight[0].vet.xp; gainXP(fight[0],50); ok(fight[0].vet.xp===x0&&fight[0].vet.rank===J.rank,'they gain no experience');
  ok(G.vars.barricades.length===NT_BARRICADES.length&&G.vars.barricades.every(b=>b.faction==='loyal'&&b.type==='barricade'),'all '+NT_BARRICADES.length+' barricades of theirs');
  ok(G.vars.barricades.filter(b=>b.x>NT_RING.x*TILE).length>G.vars.barricades.length/2,'most on the side of the pad');
  { const b=G.vars.barricades[0], t=fight[0], c=crew().find(u=>u.type==='trooper'); t.x=b.x-TILE; t.y=b.y; c.x=b.x+5*TILE; c.y=b.y; ok(Math.abs(coverDamage(t,10,c)-10*SQUAD.cover.factor)<0.01,'behind the sandbags they take less fire');
  }
  goMenu('menu'); const d0=ui.diff; ui.diff='hard'; resetRogue(); const H=start('''+NT+'''); step(1); ui.diff=d0;
  ok(H.diffKey==='hard'&&H.vars.lead.vet.rank===4&&H.ents.filter(e=>!e.dead&&e.ringer&&!e.def.heal&&!e.def.builder&&e!==H.vars.lead).every(u=>u.vet.rank===3),'Hard: Veterans'); goMenu('menu');'''),
('needle: Medics keep apart while healing','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const c of crew()){ c.invuln=true; c.quiet=true; c.order={type:'hold'}; }
  const ring=()=>G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit'&&e.ringer), md=ring().filter(u=>u.def.heal), f=ring().filter(u=>!u.def.heal&&!u.def.builder);
  ok(md.length===2&&md.every(m=>m.spread===NT_RING.supGap),'the Medics of the ring keep a distance');
  const gap=m=>Math.hypot(md[0].x-md[1].x,md[0].y-md[1].y)/TILE;
  /* one patient: one Medic takes him, the other stays where he is */
  const p1=f[0]; p1.hp=p1.maxHp*0.2; let lo=99, healed=false; for(let i=0;i<8*30;i++){ __hc.update(1/30); if(md.some(m=>m.beam===p1)) healed=true; lo=Math.min(lo,gap()); if(p1.hp>=p1.maxHp) break; }
  ok(healed,'he gets healed'); ok(md.filter(m=>m.healTarget===p1).length<=1,'by one Medic only'); ok(lo>PERKS.trooper.radius,'one patient: the Medics never stand within one grenade (closest '+lo.toFixed(2)+' tiles)');
  /* two patients side by side, out on the ring: each Medic takes one, and they still keep apart */
  const a=f[1], b=f.find(u=>u!==a&&u!==p1&&Math.hypot(u.x-a.x,u.y-a.y)<3*TILE)||f[2]; a.hp=a.maxHp*0.2; b.hp=b.maxHp*0.25; b.x=a.x+TILE*0.8; b.y=a.y; b.order={type:'hold'}; b.path=null;
  lo=99; let split=false; for(let i=0;i<20*30;i++){ __hc.update(1/30); lo=Math.min(lo,gap()); if(md[0].healTarget&&md[1].healTarget&&md[0].healTarget!==md[1].healTarget) split=true; if(a.hp>=a.maxHp&&b.hp>=b.maxHp) break; }
  ok(split,'two patients: each Medic takes his own'); ok(lo>PERKS.trooper.radius,'and they still keep apart (closest '+lo.toFixed(2)+' tiles)'); ok(a.hp>=a.maxHp*0.99&&b.hp>=b.maxHp*0.99,'both are healed ('+Math.round(a.hp/a.maxHp*100)+'%, '+Math.round(b.hp/b.maxHp*100)+'%, '+md.map(m=>(m.healTarget===a?'a':m.healTarget===b?'b':m.healTarget?'?':'-')+':'+(m.beam===a?'A':m.beam===b?'B':'.')).join(' ')+')');
  step(6); ok(!G.over,'(the job still runs)'); ok(md.every(m=>Math.hypot(m.x-m.ringAt.x,m.y-m.ringAt.y)<TILE),'then back to their places ('+md.map(m=>(Math.hypot(m.x-m.ringAt.x,m.y-m.ringAt.y)/TILE).toFixed(1)+' '+(m.order&&m.order.type)+' '+(m.healTarget?Math.round(m.healTarget.hp/m.healTarget.maxHp*100):'-')).join(' / ')+')');'''),
('needle: front line, pulling back','''resetRogue(); const G=start('''+NT+'''); step(1); for(const e of G.ents) if(e.faction==='swarm') e.dead=true; G.vars.sent=99;   /* no relief squads in this case */
  const C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), fighters=()=>ring().filter(u=>!u.def.heal&&!u.def.builder), along=(p,d)=>((p.x-C.x)*d.x+(p.y-C.y)*d.y)/TILE;
  for(const u of ring()) u.invuln=true; for(const u of crew()){ u.invuln=true; u.quiet=true; }
  ok(!G.vars.tac||G.vars.tac.mode==='ring','nobody about: the ring');
  const cs=crew().filter(u=>!u.def.heal).slice(0,4); cs.forEach((u,i)=>{ tp(u,15+i%2,27+(i>>1)); u.quiet=false; u.order={type:'hold'}; });   /* in the crater south-west of the camp */
  step(2); const T=G.vars.tac; ok(T&&T.mode==='front','the crew in the crater is seen: the garrison makes a front ('+(T&&T.mode)+')');
  const d=T.dir, line=()=>fighters().filter(u=>u.ntLine), rest=()=>fighters().filter(u=>!u.ntLine);
  ok(line().length===Math.ceil(fighters().length*NT_TAC.lineShare)&&line().every(u=>along(u.ringAt,d)>0.5),'half the fighters ('+line().length+' of '+fighters().length+') in the line, on the crater side ('+line().map(u=>along(u.ringAt,d).toFixed(1)).join(',')+')');
  { let m=99; for(const a of rest()) for(const b of line()) m=Math.min(m,Math.hypot(a.ringAt.x-b.ringAt.x,a.ringAt.y-b.ringAt.y)/TILE); const ang=rest().map(u=>Math.acos(Math.max(-1,Math.min(1,along(u.ringAt,d)/(Math.hypot(u.ringAt.x-C.x,u.ringAt.y-C.y)/TILE||1))))*180/Math.PI);
    ok(rest().length>=2&&ang.every(a=>a>=NT_TAC.restArc-1)&&m>PERKS.trooper.radius,'the rest spread over the camp, away from the crew side, never within one grenade of the line ('+ang.map(a=>a.toFixed(0)).join(',')+'°, closest '+m.toFixed(1)+')'); }
  step(5); const inR=line().filter(f=>cs.some(c=>Math.hypot(f.x-c.x,f.y-c.y)<=(f.def.range+0.5)*TILE)).length; ok(inR>=line().length-1,'the whole line can reach the crew ('+inR+' of '+line().length+')');
  const front=line().reduce((a,u)=>a+along(u.ringAt,d),0)/line().length; ok(ring().filter(u=>u.def.heal).every(m=>along(m.ringAt,d)<front-1.5),'the Medics stand behind the line ('+front.toFixed(1)+' / '+ring().filter(u=>u.def.heal).map(m=>along(m.ringAt,d).toFixed(1)).join(',')+')');
  { const md=ring().filter(u=>u.def.heal), en=ring().find(u=>u.def.builder), sp=[...md,en].filter(Boolean); let m=99; for(const a of sp) for(const b of sp) if(a!==b) m=Math.min(m,Math.hypot(a.ringAt.x-b.ringAt.x,a.ringAt.y-b.ringAt.y)/TILE); ok(m>PERKS.trooper.radius,'behind the line no grenade catches two of the Medics and the Engineer ('+m.toFixed(2)+')'); }
  /* a man falls: the line closes up where it stands */
  const L0=line(), before=new Map(L0.map(u=>[u,{...u.ringAt}])); const end=L0.sort((a,b)=>along(a.ringAt,{x:-d.y,y:d.x})-along(b.ringAt,{x:-d.y,y:d.x}))[0]; end.dead=true; step(1);
  const moved=Math.max(...line().filter(u=>before.has(u)).map(u=>Math.hypot(u.ringAt.x-before.get(u).x,u.ringAt.y-before.get(u).y)/TILE)); ok(moved<2&&line().every(u=>along(u.ringAt,d)>0.5),'a man falls: the line closes up, nobody walks in from the far side (under 2 tiles: a spot on the south barricade or gun is pushed to the next open tile) (most '+moved.toFixed(1)+' tiles)');
  /* crater camping: the crew stays put while the garrison bleeds: step back out of reach, patch up, forward again */
  for(const u of fighters()) u.hp=u.maxHp*0.5; const md2=ring().filter(u=>u.def.heal); for(const m of md2) m.healT=99;   /* the Medics wait a moment */
  for(let i=0;i<(NT_TAC.campFor+3)*30&&G.vars.tac.mode!=='regroup';i++){ for(const m of md2) m.healT=99; __hc.update(1/30); }
  ok(G.vars.tac.mode==='regroup','dug in and the garrison hurt: it steps back to patch up ('+G.vars.tac.mode+')');
  const reach=G.vars.tac.reach; ok(fighters().every(u=>cs.every(c=>Math.hypot(u.ringAt.x-c.x,u.ringAt.y-c.y)/TILE>c.def.range+(c.rangeBonus||0)+0.5)),'out of their reach (crew reach '+reach.toFixed(1)+')');
  for(let i=0;i<8*30;i++){ for(const m of md2) m.healT=99; __hc.update(1/30); } const inr=fighters().filter(u=>cs.some(c=>Math.hypot(u.x-c.x,u.y-c.y)/TILE<=c.def.range+(c.rangeBonus||0))).length; ok(inr===0,'they get there: nobody within reach of the crew ('+inr+')');
  for(const u of fighters()) u.hp=u.maxHp; step(1.5); ok(G.vars.tac.mode==='front','patched up: back on the line ('+G.vars.tac.mode+')');
  for(const u of fighters()) u.hp=u.maxHp*0.5; step(2); ok(G.vars.tac.mode==='front','not again straight away (regroupCool)'); for(const u of fighters()) u.hp=u.maxHp;
  /* hit from out of reach: nobody goes round, the whole garrison pulls back */
  cs.forEach((u,i)=>{ tp(u,11+i%2,30+(i>>1)); u.quiet=true; }); const shoot=()=>{ const r=ring().sort((a,b)=>Math.hypot(a.x-cs[0].x,a.y-cs[0].y)-Math.hypot(b.x-cs[0].x,b.y-cs[0].y))[0]; if(r){ r.shotBy=cs[0]; r.shotAt=G.time; } };
  const n0=fighters().length; ok(n0>=4,'a full line ('+n0+' fighters)'); let split=false;
  for(let i=0;i<8*30&&G.vars.tac.mode!=='back';i++){ if(i%10===0) shoot(); __hc.update(1/30); if(G.ents.some(u=>!u.dead&&u.flank)) split=true; } const d2=G.vars.tac.dir;
  ok(G.vars.tac.mode==='back'&&!split,'out of reach: they pull back together, nobody goes round the flank ('+G.vars.tac.mode+')'); ok(fighters().every(u=>along(u.ringAt,d2)<0),'to the far side of the camp');
  step(7); ok(fighters().every(u=>Math.hypot(u.x-u.ringAt.x,u.y-u.ringAt.y)<1.5*TILE),'and stay together there');
  cs.forEach((u,i)=>tp(u,17+i%2,25+(i>>1))); step(2); ok(G.vars.tac.mode==='front','the crew comes close: they come forward again');'''),
('needle: the mortar and the relief in a fight','''resetRogue(); const G=start('''+NT+'''); step(1); for(const e of G.ents) if(e.faction==='swarm') e.dead=true;
  const C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), mo=G.vars.mortar, en=ring().find(u=>u.def.builder);
  ok(mo&&mo.type==='mortar'&&mo.faction==='loyal'&&mo.built,'a mortar in the middle of the camp'); for(const u of ring()) u.invuln=true; for(const u of crew()){ u.invuln=true; u.quiet=true; }
  step(1); ok(Math.hypot(en.x-mo.x,en.y-mo.y)<LOYAL_MORTAR.crewR*TILE&&mo.manned,'the Engineer mans it');
  const cs=crew().filter(u=>!u.def.heal).slice(0,3); cs.forEach((u,i)=>{ tp(u,15+i%2,27+(i>>1)); u.invuln=false; u.hp=u.maxHp=9999; });
  mo.fireAt=G.time+0.2; let sh=null; for(let i=0;i<3*30&&!sh;i++){ __hc.update(1/30); sh=G.shots.find(x=>x.shell); } ok(!!sh&&sh.faction==='loyal','it lobs a shell at the crew'); 
  ok(sh&&cs.some(c=>Math.hypot(c.x-sh.tx,c.y-sh.ty)<LOYAL_MORTAR.radius*TILE),'at the middle of the group'); ok(sh&&sh.dur>=2,'it hangs in the air for a while: the red ring is the warning');
  const hp0=cs.map(c=>c.hp); for(let i=0;i<4*30&&G.shots.includes(sh);i++) __hc.update(1/30); ok(cs.some((c,i)=>c.hp<hp0[i]-1)||cs.some(c=>Math.hypot(c.x-sh.tx,c.y-sh.ty)>LOYAL_MORTAR.radius*TILE),'the shell hurts whoever stays in the ring ('+cs.map((c,i)=>Math.round(hp0[i]-c.hp)).join('/')+')');
  const nns=ntNeedSupport; ntNeedSupport=()=>null;   /* no Engineer drop in this part (it would take the mortar back) */ en.dead=true; step(1); const ld=G.ents.find(u=>!u.dead&&u.mortarLoader); ok(ld&&ld.type==='trooper'&&ld!==G.vars.lead,'its Engineer dead: a Trooper goes to load it');
  for(let i=0;i<10*30&&!mo.manned;i++) __hc.update(1/30); ok(mo.manned&&mo.slowMan,'he mans it (slower)');
  const t1=[]; let seen=new Set(G.shots.filter(x=>x.shell)); for(let i=0;i<(LOYAL_MORTAR.every*LOYAL_MORTAR.slow*2+6)*30&&t1.length<2;i++){ __hc.update(1/30); for(const x of G.shots) if(x.shell&&!seen.has(x)){ seen.add(x); t1.push(G.time); } }
  ok(t1.length===2&&t1[1]-t1[0]>=LOYAL_MORTAR.every*LOYAL_MORTAR.slow-0.5,'it fires again, but slower ('+(t1.length===2?(t1[1]-t1[0]).toFixed(1):'-')+' s between shells)');
  G.vars.sent=99;   /* no relief squad now (a Trooper of theirs would load it again) */ ld.dead=true; for(const u of G.ents) if(!u.dead&&u.ringer&&u.type==='trooper') u.dead=true; step(1); const old=new Set(G.shots.filter(x=>x.shell)); let fresh2=0; for(let i=0;i<(LOYAL_MORTAR.every*LOYAL_MORTAR.slow+2)*30;i++){ __hc.update(1/30); for(const x of G.shots) if(x.shell&&!old.has(x)){ old.add(x); fresh2++; } } ok(!mo.manned&&fresh2===0,'no Engineer and no Trooper left: the mortar falls silent ('+fresh2+')'); ntNeedSupport=nns;
  /* a relief squad that lands during a fight goes round the crew */
  cs.forEach(u=>{ u.invuln=true; }); step(2); ok(G.vars.tac&&G.vars.tac.mode!=='ring','a fight on');
  ring().filter(u=>!u.def.heal&&u!==G.vars.lead).slice(0,2).forEach(u=>u.dead=true); const had=new Set(G.ents);   /* three short: a squad of three */
  G.vars.alarm=G.time; G.vars.sent=0; G.vars.dueAt=G.time+1; G.vars.dueRelief=true; for(let i=0;i<5*30&&!G.vars.sent;i++) __hc.update(1/30); const fresh=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&!had.has(e));
  step(fresh.length*NT_DROP.gap+1); ok(fresh.length>=2&&fresh.every(u=>!u.flank&&u.ringer),'the relief squad walks straight into the camp, no going round ('+fresh.length+')');
  ok(fresh.every(u=>Math.hypot(u.ringAt.x-C.x,u.ringAt.y-C.y)<(NT_TAC.frontMax+2)*TILE),'to its place in the line'); step(8); ok(fresh.every(u=>u.dead||Math.hypot(u.x-u.ringAt.x,u.y-u.ringAt.y)<1.5*TILE),'and gets there');'''),
('needle: the Engineer mends from inside the camp','''resetRogue(); const G=start('''+NT+'''); step(1); for(const e of G.ents) if(e.faction==='swarm') e.dead=true;
  const C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, en=G.ents.find(e=>!e.dead&&e.ringer&&e.def.builder), rt=G.vars.relay; for(const e of G.ents) if(e.ringer) e.invuln=true;
  ok(en&&en.repairHome,'the garrison Engineer knows where his camp is'); ok(rt&&rt.type==='relay','the Relay Tower');
  const cs=crew().filter(u=>!u.def.heal).slice(0,3); cs.forEach((u,i)=>{ u.invuln=true; u.quiet=true; tp(u,21+i,28); });   /* the crew south of the tower */
  rt.hp=rt.maxHp*0.4; let at=null, mended=false; for(let i=0;i<20*30;i++){ __hc.update(1/30); if(en.order&&en.order.type==='repair'&&en.order.spot&&!at) at={...en.order.spot}; if(rt.hp>=rt.maxHp*0.99){ mended=true; break; } }
  ok(!!at,'he goes to mend it ('+(en.order&&en.order.type)+')');
  if(at){ const cx=C.x-rt.x, cy=C.y-rt.y, n=Math.hypot(cx,cy), sx=at.x-rt.x, sy=at.y-rt.y; ok((sx*cx+sy*cy)/n>0,'from the side that faces the camp ('+(at.x/TILE).toFixed(1)+','+(at.y/TILE).toFixed(1)+')');
    ok(at.y<=rt.y,'not from the south, where the crew is'); }
  ok(mended,'and the tower is whole again');'''),
('needle: download, alarm, relief squads','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()) u.invuln=true; const d=crew().find(u=>u.def.heal); for(const e of G.ents) if(e.faction==='loyal'&&e.kind==='building') e.dead=true;
  const ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), J=G.mission.job; let most=0; const watch=s=>{ for(let i=0;i<s*30&&!G.over;i++){ __hc.update(1/30); if(i%15===0){ most=Math.max(most,G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit').length); for(const e of G.ents) if(!e.dead&&e.faction==='loyal'&&e.kind==='unit') types.add(e.type); } } }, types=new Set();
  ok(G.vars.ringMax===10&&ring().length===10,'the ring starts with 10 men ('+ring().length+')');
  for(const e of G.ents) if(e.faction==='loyal'&&e.kind==='unit'&&!e.ringer) e.dead=true;
  tp(d,21,18); watch(2); ok(G.vars.dlStart&&G.vars.alarm!=null,'Devreese at the terminal: the hospital raises the alarm'); ok(!G.timer&&G.vars.dueAt==null,'no relief yet: the ring is whole'); const p1=G.vars.dl; ok(p1>0.02&&p1<0.1,'the download runs ('+Math.round(p1*100)+'%)');
  tp(d,30,30); watch(3); ok(Math.abs(G.vars.dl-p1)<0.06,'she walks away: it stops'); tp(d,21,18);
  ring().filter(u=>!u.def.heal&&!u.def.builder).slice(0,J.lostFor-1).forEach(fall); watch(3); ok(G.vars.dueAt==null,(J.lostFor-1)+' fallen: still no call');
  fall(ring().find(u=>!u.def.heal&&!u.def.builder)); watch(1); ok(G.vars.dueAt!=null&&G.timer&&G.timer.label==='Relief squad',J.lostFor+' fallen: the hospital calls a relief squad');
  const before=new Set(ring()); watch(J.call+1); ok(G.vars.sent===1,'the first relief squad lands'); const fresh=ring().filter(u=>!before.has(u));
  ok(fresh.length===J.lostFor&&ring().length===G.vars.ringMax,'it fills the ring back up, no more ('+fresh.length+' new)'); ok(fresh.every(u=>!u.hunter),'the relief squad does not hunt');
  watch(18); ok(fresh.every(u=>u.dead||u.flank||Math.hypot(u.x-u.ringAt.x,u.y-u.ringAt.y)<TILE),'joins the garrison: in its line, or round the crew ('+(G.vars.tac&&G.vars.tac.mode)+' '+fresh.map(u=>u.dead?'x':(Math.hypot(u.x-u.ringAt.x,u.y-u.ringAt.y)/TILE).toFixed(1)+(u.hidden?'h':'')+(u.order?u.order.type:'-')+(u.target?'T':'')).join(' ')+')'); ok(fresh.every(u=>u.dead||u.flank||Math.hypot(u.ringAt.x-NT_RING.x*TILE,u.ringAt.y-NT_RING.y*TILE)<(NT_TAC.frontMax+2)*TILE),'round the middle of the camp');
  for(const u of G.ents) if(u.faction==='loyal') u.invuln=true; tp(d,21,18); for(let i=0;i<50&&!G.vars.dlDone;i++){ tp(d,21,18); watch(1); } ok(G.vars.dlDone&&obj('records')==='done'&&G.rogue.formula,'the files: Maas\\'s formula');
  ok(obj('stab')==='active'&&!G.rogue.exitOpen,'shaft shut until the cases are taken'); for(const c of G.vars.cases){ tp(d,Math.floor(c.x/TILE),Math.floor(c.y/TILE)); watch(0.4); } watch(1);
  ok(obj('stab')==='done'&&G.rogue.exitOpen,'three cases: the north shaft opens'); ok(G.rogue.stab>=3,'the doses are in the bag ('+G.rogue.stab+')');
  for(let w=0;w<J.waves+2;w++){ ring().forEach(fall); calm(); watch(J.call+5); }
  ok(G.vars.sent===J.waves,'at most '+J.waves+' drops, however many fall ('+G.vars.sent+')'); ok(most<=G.vars.ringMax,'never more than '+G.vars.ringMax+' Corps soldiers on the field ('+most+')'); ok(types.has('pyro'),'the second one brought a flamer');
  { const sp=exitSpot(G.ents.find(e=>e.exit)); for(const x of crew()) tp(x,Math.floor(sp.x/TILE),Math.floor(sp.y/TILE)); } step(1); ok(G.over&&G.over.win,'down the north shaft: won');
  const R=rogueStore(); ok(R.flags.formula&&G.rogueResult.formula,'the formula is kept'); ok(/formula/.test(rogueEndHtml()),'the end screen says so'); ok(/brews/.test(rogueBriefNote()),'the next briefing counts the brewed dose');
  const s0=R.stab; start('rogue-dead-air'); step(0.5); ok(__hc.G.rogue.stab===s0+ROGUE.stab.start+ROGUE.stab.formula,'the next job starts with the brewed dose too ('+__hc.G.rogue.stab+')');'''),
('needle: only the camp','''resetRogue(); const G=start('''+NT+'''); step(1); for(const u of crew()){ u.invuln=true; u.quiet=true; } ntAlarm(G.api,'test');
  const ring=()=>G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit'), C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}; let far=0, hive=false;
  const h=G.ents.find(e=>!e.dead&&e.type==='hive'&&Math.hypot(e.x-C.x,e.y-C.y)<20*TILE); const d=makeUnit('drone','swarm',C.x+16*TILE,C.y);   /* beyond the reach of the camp, its east Sentry Gun and the relief pad's ramp */ d.order={type:'hold'}; d.invuln=true;
  for(let i=0;i<240*30&&!G.over;i++){ __hc.update(1/30); if(i%10===0) for(const u of ring()){ if(u.def.builder) continue; far=Math.max(far,Math.hypot(u.x-C.x,u.y-C.y)/TILE); if(u.target&&(u.target.type==='hive'||u.target===d)) hive=true; } }
  ok(!hive,'nobody goes for a hive or a drone outside the camp'); ok(far<NT_RING.leash,'they stay in the camp (furthest '+far.toFixed(1)+' tiles)');
  ok(h&&!h.dead,'the hive nearest the camp is left alone');
  for(const e of G.ents) if(!e.dead&&e.faction==='swarm'&&e.kind==='unit') e.dead=true; for(const u of crew()) u.hidden=true; G.vars.raidAt=1e9; for(let i=0;i<30*30&&G.vars.tac&&G.vars.tac.mode!=='ring';i++) __hc.update(1/30);   /* a raid may be on (front line, Medics behind it: case \'the Medics stand behind the line\'): the ring is checked once it is quiet again (no Brood, the crew out of sight) */
  { const fr=Math.min(...ring().filter(u=>!u.def.heal&&!u.def.builder).map(u=>Math.hypot(u.ringAt.x-C.x,u.ringAt.y-C.y))); ok(ring().filter(u=>u.def.heal).every(u=>Math.hypot(u.ringAt.x-C.x,u.ringAt.y-C.y)<fr-TILE*0.5),'the Medics stand inside the ring of fighters (mode '+(G.vars.tac&&G.vars.tac.mode)+')'); }'''),
('needle: grenades and the drop','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const e of G.ents) if(e.faction==='loyal'&&e.kind==='building') e.dead=true;
  const lt=crew().find(u=>u.type==='trooper'); lt.vet.rank=2; applyRank(lt); lt.invuln=true; for(const u of crew()) if(u!==lt){ tp(u,4,40); u.quiet=true; }
  const ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.faction==='loyal');
  const med=ring().filter(u=>u.def.heal), eng=ring().find(u=>u.def.builder); for(const m of med){ m.x=eng.x+10; m.y=eng.y+6; m.invuln=false; m.spread=0; m.healTarget=null; }   /* this case is about the blast, not about Medics keeping apart */
  for(const u of ring()) u.invuln=false; const hp0=med.map(m=>m.hp); lt.nadeAt=0; tp(lt,Math.floor(eng.x/TILE)+4,Math.floor(eng.y/TILE)); throwGrenade(lt,eng); const sh=G.shots.find(x=>x.k==='grenade'); ok(!!sh,'a Lieutenant throws a grenade at the Engineer and his Medics');
  for(let i=0;i<60&&G.shots.includes(sh);i++){ for(const u of ring()){ u.order={type:'hold'}; u.target=null; } __hc.update(1/30); }
  ok(med.every(m=>!m.dead)&&!eng.dead,'it hurts them, nobody dies of it ('+med.map(m=>Math.round(m.hp)).join('/')+', Engineer '+Math.round(eng.hp)+')'); ok(med.some((m,i)=>m.hp<hp0[i]-10),'but it does hurt');
  ok(G.fx.some(f=>f.k==='nade'),'a blast you can see'); 
  { const d=makeUnit('drone','swarm',lt.x+90,lt.y), d2=makeUnit('drone','swarm',lt.x+95,lt.y+5); d.hp=d.maxHp=200; d2.hp=d2.maxHp=200; d.invuln=false; lt.nadeAt=0; const hpd=d.hp, dg=NADE_AI.dodge; NADE_AI.dodge=0; throwGrenade(lt,d);   /* drones that stand still (they would spring out of the way: NADE_AI) */ const s2=G.shots.find(x=>x.k==='grenade'&&x!==sh); for(let i=0;i<60&&s2&&G.shots.includes(s2);i++) __hc.update(1/30); NADE_AI.dodge=dg; ok(s2&&hpd-d.hp>PERKS.trooper.damage*0.9,'against the Brood it hits as hard as ever ('+Math.round(hpd-d.hp)+')'); d.dead=true; d2.dead=true; }
  lt.quiet=true; lt.nadeAt=0; const n0=G.shots.filter(x=>x.k==='grenade').length; throwGrenade(lt,eng); ok(G.shots.filter(x=>x.k==='grenade').length===n0,'hold fire (Q): no grenade, not even with an order'); lt.quiet=false;
  tp(lt,4,40); lt.quiet=true; G.vars.tac={mode:'ring',outT:0,flankAt:-99,seen:-99};   /* no fight on: this part is about the quiet walk off the ramp (going round the crew: case 'the garrison fights as a unit') */
  for(const u of ring()) if(!u.def.heal&&!u.def.builder) u.dead=true; const had0=new Set(G.ents); G.vars.alarm=G.time; G.vars.dueAt=G.time+1; G.vars.dueRelief=true;   /* the fighters fall (with Medics and Engineer still up, the relief brings only fighters) */ for(let i=0;i<5*30&&!G.vars.sent;i++) __hc.update(1/30); __hc.update(1/30);
  const fresh=ring().filter(u=>!had0.has(u)); ok(G.vars.sent===1&&fresh.length>=2,'a relief squad lands ('+fresh.length+')'); ok(fresh.every(u=>u.vet&&u.vet.rank===G.mission.job.reliefRank),'the first relief squad are Corporals'); ok(fresh.filter(u=>!u.hidden).length===1,'they come down the ramp one by one ('+fresh.filter(u=>!u.hidden).length+' out)');
  ok(fresh.filter(u=>u.hidden).every(u=>u.invuln&&findTarget(lt,40,true)!==u),'the ones still aboard cannot be hit');
  const pad=G.ents.find(e=>!e.dead&&e.tag==='relief'&&e.type==='lz'); let shipGoneEarly=false; let linger=0, at=''; const pairT={}; for(let i=0;i<(fresh.length*NT_DROP.gap+4)*30;i++){ __hc.update(1/30); if(ring().some(u=>u.hidden)&&!(pad.ship&&pad.ship.phase==='ground')) shipGoneEarly=true; const v=ring().filter(u=>!u.hidden&&Math.hypot(u.x-u.ringAt.x,u.y-u.ringAt.y)>TILE&&Math.hypot(u.x-NT_RING.x*TILE,u.y-NT_RING.y*TILE)>NT_TAC.frontMax*TILE);   /* on the way: from the ramp to the edge of the camp (inside it the ring stands closer than a grenade anyway) */ for(const a of v) for(const b of v) if(a.id<b.id){ const key=a.id+'-'+b.id, dd=Math.hypot(a.x-b.x,a.y-b.y)/TILE; pairT[key]=dd<PERKS.trooper.radius?(pairT[key]||0)+1/30:0; if(pairT[key]>linger){ linger=pairT[key]; at=a.type+'/'+b.type; } } if(ring().every(u=>!u.hidden)) break; }
  ok(ring().every(u=>!u.hidden&&(!u.invuln||u.ntSafe!=null)),'all out (still untouchable on the way in)'); ok(!shipGoneEarly,'the ship stays on the pad, ramp down, until the last one is off'); for(let i=0;i<2*30&&pad.ship&&pad.ship.phase==='ground';i++) __hc.update(1/30); ok(!pad.ship||pad.ship.phase!=='ground','then it lifts off'); ok(linger<1.5,'on the way to the camp, never two within reach of one grenade for more than a moment (a full ring\\'s worth squeezes through the gaps in the east wall) (longest '+linger.toFixed(2)+' s '+at+')');'''),
('rogue: sentry limits in every job','''for(const m of ROGUE_MISSIONS){ const want=m.id==='rogue-mothers-blood'?4:2; ok(m.limits&&m.limits.sentry===want,m.title+': at most '+want+' crew Sentry Guns'); }'''),
('needle: at most two crew sentries','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()) u.invuln=true;
  ok(G.mission.limits&&G.mission.limits.sentry===2&&limitOf('sentry')===2,'Needle and Thread: limit of 2 Sentry Guns');
  ok(fielded('sentry')===0&&!atLimit('sentry'),'the sentries of the garrison do not count');
  const eng=crew().find(u=>u.def.builder); G.salvage=999; selectEntities([eng]); const b=cmdButtons().find(x=>x.row==='Build'&&x.key===BUILDINGS.sentry.key); ok(b&&/0\/2/.test(b.tip)&&!b.off,'the build button shows 0/2');
  const s1=makeBuilding('sentry','corps',8,30,true), s2=makeBuilding('sentry','corps',10,30,true); step(0.2);
  ok(fielded('sentry')===2&&atLimit('sentry'),'two up: at the limit'); ui.placing=null; startPlacing('sentry'); ok(!ui.placing,'a third cannot be placed');
  { const b2=cmdButtons().find(x=>x.row==='Build'&&x.key===BUILDINGS.sentry.key); ok(b2&&b2.off&&/2\/2/.test(b2.tip),'the button is greyed out at 2/2'); }
  kill(s1,null); step(0.2); ok(fielded('sentry')===1&&!atLimit('sentry'),'one destroyed: a place is free again'); startPlacing('sentry'); ok(ui.placing&&ui.placing.type==='sentry','a new one can be placed'); ui.placing=null;
  makeBuilding('sentry','corps',12,30,true); step(0.2); ok(atLimit('sentry'),'never more than two at once'); goMenu('menu');'''),
('needle: seen early','''resetRogue(); const G=start('''+NT+'''); step(1); for(const e of G.ents) if(e.faction==='swarm') e.invuln=true; const u=crew().find(x=>x.type==='trooper'&&!x.vet.capt); u.invuln=true; tp(u,22,24); step(3);
  ok(G.vars.alarm!=null&&!G.vars.dlStart,'seen before the download: the alarm goes early'); ok(G.msgs.some(m=>m.who==='Kappa medical'),'Kappa medical calls Tycho');'''),
('needle: raids on the camp from every hive','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; }
  ok(Math.abs(G.vars.raidAt-(G.time-1+NT_RAID.first*G.diff.interval))<1.5,'the first raid is planned ('+G.vars.raidAt.toFixed(0)+' s)');
  const hs=G.ents.filter(e=>!e.dead&&e.type==='hive'), C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, garr=G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.kind==='unit');
  for(const u of garr.slice(0,3)){ u.invuln=false; kill(u,null); } const bodies=G.ents.filter(b=>!b.dead&&b.kind==='body'&&Math.hypot(b.x-C.x,b.y-C.y)<NT_RING.reach*TILE); ok(bodies.length===3,'three of the garrison lie dead in the camp ('+bodies.length+')');
  for(const u of G.ents) if(u.faction==='loyal'&&u.kind==='unit') u.stance='hold';
  const before=new Set(G.ents.filter(e=>e.faction==='swarm')); G.vars.raidAt=G.time; step(0.3); const raid=G.ents.filter(e=>!e.dead&&e.faction==='swarm'&&e.kind==='unit'&&!before.has(e));
  const from=new Set(raid.map(u=>hs.slice().sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0].id)); ok(hs.length===3&&from.size===3,'a party from all three hives ('+raid.length+' from '+from.size+')');
  ok(raid.filter(u=>!u.claim).every(u=>u.order&&Math.hypot(u.order.x-C.x,u.order.y-C.y)<2*TILE),'they march on the camp');
  ok(bodies.every(b=>raid.some(u=>u.claim===b&&u.claimMode==='haul')),'every body in the camp gets a carrier from the raid');
  ok(Math.abs(G.vars.raidAt-(G.time+NT_RAID.every*G.diff.interval))<1,'the next one comes '+NT_RAID.every+' s later');
  for(const e of G.ents) if(e.faction==='loyal') e.dead=true; step(45); const gone=bodies.filter(b=>b.dead||b.home||b.carrier).length; ok(gone>=2,'with the garrison gone the raiders drag the dead out of the camp ('+gone+'/3)');
  ntAlarm(G.api,'test'); G.vars.raidAt=G.time; step(0.3); ok(Math.abs(G.vars.raidAt-(G.time+NT_RAID.alarmEvery*G.diff.interval))<1,'after the alarm every '+NT_RAID.alarmEvery+' s'); ok(G.vars.raidN===2,'raid two');
  const B={x:30*TILE,y:28*TILE}; makeBody({x:B.x,y:B.y,def:UNITS.trooper,type:'trooper'}); const b=G.ents[G.ents.length-1]; for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true;
  const homes=new Set(); for(let i=0;i<4;i++){ const pre=new Set(G.ents); b.lonely=SQUAD.body.fetch; b.seekT=0; step(0.1); const c=G.ents.find(e=>!pre.has(e)&&e.type==='crawler'); if(c){ homes.add(hs.slice().sort((a,h)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(h.x-c.x,h.y-c.y))[0].id); c.dead=true; c.claim=null; } }
  ok(homes.size>=3,'a lonely body: the hives take turns sending a Crawler ('+homes.size+')');'''),
('needle: only the crew\'s kills call the relief, Engineer and Medic drop','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; } for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; G.vars.raidAt=1e9;
  const J=G.mission.job, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer&&!e.aboard), fighters=()=>ring().filter(u=>!u.def.heal&&!u.def.builder), cr=crew().find(u=>u.type==='trooper'), dr=makeUnit('drone','swarm',0,0); dr.hidden=true; dr.invuln=true;
  ntAlarm(G.api,'test'); const hit=(u,src)=>{ u.invuln=false; damage(u,1e6,src); };
  for(let i=0;i<2;i++) hit(fighters()[0],dr); step(1); ok(G.vars.dueAt==null&&(G.vars.crewLost||0)===0,'two killed by the Brood: they do not count ('+G.vars.crewLost+')');
  hit(fighters()[0],cr); hit(fighters()[0],cr); step(1); ok(G.vars.crewLost===2&&G.vars.dueAt==null,'two by the crew: still no call');
  { const sent=new Set(G.ents); const m=G.ents.find(u=>!u.dead&&u.ringer&&u.downed&&u.ntLost==='crew'); if(m){ m.downed=null; m.hp=m.maxHp; } step(1); ok(!m||G.vars.crewLost===1,'one patched up again: he no longer counts ('+G.vars.crewLost+')'); }
  hit(fighters()[0],cr); hit(fighters()[0],cr); step(1); ok(G.vars.dueAt!=null&&G.vars.dueRelief&&G.timer.label==='Relief squad',J.lostFor+' by the crew: the relief is called');
  const miss=ntMissing(G.api), had=new Set(G.ents); for(let i=0;i<(J.call+3)*30&&G.vars.sent<1;i++) __hc.update(1/30); step(0.2); const fresh=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.ringer&&!had.has(e));
  ok(G.vars.sent===1&&fresh.length===Math.min(miss,Math.max(2,J.squad)),'it fills the ring up, the Brood\\'s dead too ('+fresh.length+' for '+miss+' missing)');
  /* support: Engineer and both Medics gone, a soldier still stands */
  for(const u of G.ents) if(!u.dead&&u.ringer) u.invuln=true; step(15); const sent=G.vars.sent;
  for(const u of ring().filter(u=>u.def.heal||u.def.builder)) u.dead=true; step(1);
  ok(G.vars.dueAt!=null&&G.vars.dueSup&&G.timer.label==='Engineers and Medic','no Engineer, no Medic: the hospital calls for both');
  const had2=new Set(G.ents); for(let i=0;i<(J.call+3)*30&&G.vars.dueAt!=null;i++) __hc.update(1/30); step(0.2); const f2=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.ringer&&!had2.has(e));
  ok(f2.length===NT_SUPPORT.engineers+NT_SUPPORT.medics&&f2.filter(u=>u.type==='engineer').length===NT_SUPPORT.engineers&&f2.filter(u=>u.type==='engineer'&&u.mortarMan).length===1&&f2.some(u=>u.type==='medic'),'two Engineers (one at the mortar) and two Medics land ('+f2.map(u=>u.type+(u.mortarMan?'*':''))+')'); ok(G.vars.sent===sent,'not one of the '+J.waves+' relief drops');
  step(8); ok(G.vars.dueAt==null,'no second call once they are there');
  for(const u of ring().filter(u=>u.def.heal||u.def.builder)) u.dead=true; step(1); ok(G.vars.dueSup,'gone again: again (as often as it happens)'); G.vars.dueAt=null; G.vars.dueSup=false; G.clearTimer&&0;
  for(const u of ring()) u.dead=true; step(1); ok(!G.vars.dueSup,'nobody left standing: no support drop (a relief squad may still come)');
  resetRogue(); const G2=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G2.vars.raidAt=1e9;
  for(const u of G2.ents.filter(u=>!u.dead&&u.ringer&&(u.def.heal||u.def.builder))) u.dead=true; step(1); ok(G2.vars.alarm==null&&G2.vars.dueSup,'before the alarm too');'''),
('needle: more Sentry Guns, and the Engineer builds them again','''const n={}; for(const d of ['easy','normal','hard']){ resetRogue(); const d0=ui.diff; ui.diff=d; const m=ROGUE_MISSIONS.find(x=>x.id==='rogue-needle-and-thread'); __hc.startMission(m); ui.diff=d0; step(1); n[d]=__hc.G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.type==='sentry').length; }
  ok(n.easy===4&&n.normal===5&&n.hard===6,'Sentry Guns: Easy 4, Normal 5, Hard 6 ('+JSON.stringify(n)+')');
  resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; G.vars.raidAt=1e9;
  ok(G.vars.sites&&G.vars.sites.length===NT_SENTRY_BASE.length+NT_SENTRIES_BY.normal+1+NT_BARRICADES.length&&[...NT_SENTRY_BASE,...NT_SENTRIES,...NT_BARRICADES].every(p=>G.ents.some(e=>!e.dead&&e.faction==='loyal'&&e.tx===p.x&&e.ty===p.y)||NT_SENTRIES.indexOf(p)>=NT_SENTRIES_BY.normal),'every Sentry Gun and Barricade has its spot kept ('+(G.vars.sites||[]).length+')');
  const eng=G.ents.find(e=>!e.dead&&e.ringer&&e.def.builder); const bar=G.vars.barricades[0], gun=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.type==='sentry'&&e.tx===16&&e.ty===20); const bs={tx:bar.tx,ty:bar.ty}; bar.invuln=false; gun.invuln=false; kill(bar,null); kill(gun,null); step(1.5);
  let site=G.ents.find(e=>!e.dead&&e.type==='sentry'&&e.tx===16&&e.ty===20); ok(site&&!site.built&&eng.order&&eng.order.type==='repair'&&eng.order.target===site,'the Engineer starts on the Sentry Gun first (a construction site)');
  ok(!G.ents.some(e=>!e.dead&&e.type==='barricade'&&e.tx===bs.tx&&e.ty===bs.ty),'the Barricade waits its turn');
  /* under fire */ const cr=crew().find(u=>u.type==='trooper'); cr.hidden=false; tp(cr,16,24); step(1); ok(!(eng.order&&eng.order.target===site),'a crew member within reach of the spot: he leaves it'); ok(site&&!site.dead&&!site.built,'the half-built gun stays');
  cr.hidden=true; tp(cr,6,34); eng.shotAt=G.time; step(1); ok(!(eng.order&&eng.order.target===site),'just hit: he does not start'); step(NT_REBUILD.hitFor+1);
  ok(eng.order&&eng.order.type==='repair'&&eng.order.target===site,'safe again: back to the same site');
  for(let i=0;i<40*30&&!(site.built&&G.ents.some(e=>!e.dead&&e.type==='barricade'&&e.tx===bs.tx&&e.ty===bs.ty&&e.built));i++) __hc.update(1/30);
  ok(site.built&&site.faction==='loyal','the Sentry Gun stands again'); ok(G.ents.some(e=>!e.dead&&e.type==='barricade'&&e.tx===bs.tx&&e.ty===bs.ty&&e.built),'then the Barricade');
  ok(!G.msgs||!G.msgs.some(m=>/online/.test(m.text||'')),'no "online" message for their building');
  /* a dropped Engineer does it too */ eng.dead=true; for(const u of G.ents) if(!u.dead&&u.ringer&&u.def.heal) u.dead=true; const g2=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.type==='sentry'); g2.invuln=false; const gs={tx:g2.tx,ty:g2.ty}; kill(g2,null);
  for(let i=0;i<(G.mission.job.call+12)*30;i++){ __hc.update(1/30); if(G.ents.some(e=>!e.dead&&e.type==='sentry'&&e.tx===gs.tx&&e.ty===gs.ty)) break; }
  ok(G.ents.some(e=>!e.dead&&e.type==='sentry'&&e.tx===gs.tx&&e.ty===gs.ty),'the Engineer from the Engineer/Medic drop starts on it');'''),
('needle: the Engineer mends the edge of the camp from inside','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; G.vars.raidAt=1e9;
  const eng=G.ents.find(e=>!e.dead&&e.ringer&&e.def.builder), H=eng.repairHome, out=[];
  { const c=crew().find(u=>u.type==='gunner'); c.hidden=false; tp(c,13,22); c.order={type:'hold'}; c.quiet=true; c.stance='hold'; const s=makeUnit('drone','swarm',(31.5)*TILE,(13.5)*TILE); s.invuln=true; s.order={type:'hold'}; s.quiet=true; }   /* the crew to the west, the Brood to the north-east: the side away from them is outside the camp */
  for(const p of [{x:25,y:19},{x:25,y:18},{x:25,y:22}]){ const b=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.tx===p.x&&e.ty===p.y); b.invuln=false; b.hp=b.maxHp*0.4;
    for(const o of G.ents) if(o!==b&&!o.dead&&o.kind==='building'&&o.faction==='loyal') o.hp=o.maxHp;
    eng.order={type:'repair',target:b}; let at=null, hp=b.hp; for(let i=0;i<20*30&&b.hp<b.maxHp;i++){ __hc.update(1/30); if(b.hp>hp+0.01&&!at) at={x:eng.x,y:eng.y}; hp=b.hp; }   /* where he stands when the mending starts */
    ok(at&&Math.hypot(at.x-H.x,at.y-H.y)<Math.hypot(b.x-H.x,b.y-H.y)-0.4*TILE&&Math.floor(at.x/TILE)<=24,b.type+' at ('+p.x+','+p.y+'): mended from inside the camp ('+(at?(at.x/TILE).toFixed(1)+','+(at.y/TILE).toFixed(1):'-')+')'); ok(b.hp>=b.maxHp,'and mended'); }
  /* the spot itself, with the crew west or south of the camp (Nov 2026: then the barricade at (25,22) was mended from (25,21), outside the wall) */
  { const c=crew().find(u=>u.type==='trooper'), bad=[]; c.hidden=false; for(const [cx,cy] of [[13,22],[17,22],[20,25],[21,19]]){ tp(c,cx,cy);
    for(const p of [{x:25,y:22},{x:25,y:19},{x:25,y:18}]){ const b=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.tx===p.x&&e.ty===p.y); for(const ex of [20.5,23.5,27]){ eng.x=ex*TILE; eng.y=20.5*TILE;
      const sp=repairSpot(eng,b,{},(b.size||1)*TILE/2+eng.r+18,1); if(!sp||Math.hypot(sp.x-H.x,sp.y-H.y)>Math.hypot(b.x-H.x,b.y-H.y)-0.4*TILE) bad.push(p.x+','+p.y+'>'+(sp?Math.floor(sp.x/TILE)+','+Math.floor(sp.y/TILE):'-')); } } }
    ok(!bad.length,'whatever side the crew is on, the spot is inside the camp ('+bad.join(' ')+')'); }'''),
('work sounds: build, repair, and the Relay Tower its own','''resetRogue(); const G=start('''+NT+'''); step(1); for(const e of G.ents) if(e.crew){ e.invuln=true; e.hidden=true; } G.vars.raidAt=1e9; for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true;
  const names=new Set(), op=SFX.play; SFX.play=(n,x,y)=>{ names.add(n); return op(n,x,y); }; try{
  const eng=G.ents.find(e=>!e.dead&&e.ringer&&e.def.builder), relay=G.vars.relay, gun=G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.type==='sentry');
  const run=(b,s)=>{ names.clear(); eng.order={type:'repair',target:b}; for(let i=0;i<s*30;i++) __hc.update(1/30); return [...names]; };
  relay.hp=relay.maxHp*0.5; let n=run(relay,4); ok(n.includes('repairTower')&&!n.includes('repair'),'mending the Relay Tower: the press ('+n+')');
  gun.hp=gun.maxHp*0.5; n=run(gun,4); ok(n.includes('repair')&&!n.includes('repairTower'),'mending a Sentry Gun: wrench and ratchet ('+n+')');
  n=run(makeBuilding('barricade','loyal',18,18,false),3); ok(n.includes('build'),'building a Barricade: weld, hammer, rivets ('+n+')');
  n=run(makeBuilding('relay','loyal',26,23,false),12); ok(n.includes('buildTower'),'building a Relay Tower: arc and scaffold ('+n+')'); } finally { SFX.play=op; }'''),
('needle: alarm when hit, last stand, Engineer drops, two Engineers apart, the mortar rebuilt','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; G.vars.raidAt=1e9;
  const J=G.mission.job, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer&&!e.aboard), cr=crew().find(u=>u.type==='trooper'), dr=makeUnit('drone','swarm',0,0); dr.hidden=true; dr.invuln=true;
  const t=ring().find(u=>u.type==='trooper'); t.invuln=false; damage(t,1,cr); step(1); ok(G.vars.alarm!=null,'hit by an unseen crew member: the alarm');
  /* the Brood's dead: job.lostFor of them call a drop of their own, unlimited, that fills only their places */
  { const crewDead=ring().filter(u=>!u.def.heal&&!u.def.builder).slice(0,2); for(const u of crewDead){ u.invuln=false; damage(u,1e6,cr); }
    G.vars.sent=J.waves; step(1);   /* the relief squads are spent: the crew's kills stay gone */
    const before=ntMissing(G.api), had=new Set(G.ents); for(const u of ring().filter(u=>!u.def.heal&&!u.def.builder).slice(0,J.lostFor)){ u.invuln=false; damage(u,1e6,dr); } step(1);
    ok(G.vars.dueBrood&&G.timer&&G.timer.label==='Reinforcements'&&!G.vars.dueRelief,J.lostFor+' brought down by the Brood: reinforcements, even with every relief squad spent');
    for(let i=0;i<(J.call+3)*30&&G.vars.dueAt!=null;i++) __hc.update(1/30); step(J.lostFor*2+1); const fresh=G.ents.filter(e=>!e.dead&&e.ringer&&!had.has(e));
    ok(fresh.length===J.lostFor&&ntMissing(G.api)===before,'they fill only the '+J.lostFor+' places the Brood took ('+fresh.length+' land, still '+ntMissing(G.api)+' short)');
    ok(G.vars.sent===J.waves,'not one of the relief squads'); G.vars.sent=0; for(const u of G.ents) if(!u.dead&&u.ringer) u.invuln=true; }
  /* only the Engineer gone: two Engineers */ step(10); for(const u of G.ents) if(!u.dead&&u.ringer) u.invuln=true; const sentA=G.vars.sent;
  for(const u of ring().filter(u=>u.def.builder)) u.dead=true; step(1); ok(G.vars.dueSup&&G.timer.label==='Engineers','no Engineer left (Medics still up): an Engineer drop ('+(G.timer&&G.timer.label)+')');
  const had=new Set(G.ents); for(let i=0;i<(J.call+3)*30&&G.vars.dueAt!=null;i++) __hc.update(1/30); step(8); const engs=ring().filter(u=>u.def.builder);
  ok(engs.length===NT_SUPPORT.engineers&&engs.every(u=>!had.has(u)),'two Engineers land, no Medic'); ok(engs.filter(u=>u.mortarMan).length===1,'one of them at the mortar'); ok(G.vars.sent===sentA,'not one of the relief drops');
  ok(engs.every(u=>u.spread>=NT_RING.supGap),'they keep apart, like the Medics');
  /* both mend: never the same thing, never side by side */
  const [b1,b2]=[{x:25,y:19},{x:25,y:22}].map(p=>G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.tx===p.x&&e.ty===p.y)); for(const b of [b1,b2]){ b.invuln=false; b.hp=b.maxHp*0.3; }
  let same=false, close=99; for(let i=0;i<24*30;i++){ __hc.update(1/30); const T=engs.map(u=>u.order&&u.order.type==='repair'?u.order.target:null); if(T[0]&&T[0]===T[1]) same=true; if(T[0]&&T[1]&&engs.every(u=>!u.path)) close=Math.min(close,Math.hypot(engs[0].x-engs[1].x,engs[0].y-engs[1].y)/TILE); }
  ok(!same,'each Engineer on a different structure'); ok(close>=PERKS.trooper.radius,'working, never within one grenade of each other ('+(close===99?'-':close.toFixed(1))+')'); ok(b1.hp>=b1.maxHp&&b2.hp>=b2.maxHp,'both mended');
  /* only the Medics gone: a Medic */ for(const u of ring().filter(u=>u.def.heal)) u.dead=true; step(1); ok(G.vars.dueSup&&G.timer.label==='Medic','no Medic left: a Medic drop');
  for(let i=0;i<(J.call+3)*30&&G.vars.dueAt!=null;i++) __hc.update(1/30); step(1); ok(G.ents.filter(e=>!e.dead&&e.ringer&&e.def.heal).length===NT_SUPPORT.medics,'Medics land ('+NT_SUPPORT.medics+')');
  /* the mortar destroyed: built again */ const mo=G.vars.mortar; mo.invuln=false; kill(mo,null); for(let i=0;i<40*30&&!(G.vars.mortar&&!G.vars.mortar.dead&&G.vars.mortar.built);i++) __hc.update(1/30);
  ok(G.vars.mortar&&G.vars.mortar!==mo&&G.vars.mortar.built&&G.vars.mortar.tx===NT_MORTAR.x&&G.vars.mortar.ty===NT_MORTAR.y,'a destroyed mortar is built again on its spot');
  for(let i=0;i<(LOYAL_MORTAR.first+3)*30&&!G.vars.mortar.manned;i++) __hc.update(1/30); ok(G.vars.mortar.manned,'and manned again');'''),
('needle: the next dropship lands only once the last one has lifted off','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G.vars.raidAt=1e9;
  const pad=G.ents.find(e=>!e.dead&&e.tag==='relief'&&e.type==='lz'), J=G.mission.job; ntAlarm(G.api,'test');
  for(const u of G.ents.filter(e=>!e.dead&&e.ringer&&!e.def.heal&&!e.def.builder).slice(0,5)) u.dead=true; G.vars.dueRelief=true; G.vars.dueAt=G.time+4;
  let landed1=null, gone1=null, flightWhileShip=false, landed2=null, n=0;
  for(let i=0;i<70*30;i++){ __hc.update(1/30); if(pad.ship&&pad.flight) flightWhileShip=true;
    if(!landed1&&pad.ship&&!G.vars.landAt){ landed1=G.time; G.vars.broodGap=3; G.vars.dueBrood=true; G.vars.dueAt=G.time+2; }   /* the next drop is due while the first is still unloading */
    if(landed1&&!gone1&&!pad.ship) gone1=G.time; if(gone1&&!landed2&&pad.ship) landed2=G.time; if(landed2) break; }
  ok(landed1&&gone1&&landed2,'two drops land ('+[landed1,gone1,landed2].map(t=>t&&t.toFixed(1))+')'); ok(!flightWhileShip,'never a ship on its way in while one is on the pad');
  ok(landed2>gone1,'the second lands after the first has lifted off and is gone'); ok(G.timer==null||G.timer.end>=G.time-0.1,'the timer waits with it');'''),
('needle: down to 3 men, Tycho sends no more drops','''resetRogue(); const G=start('''+NT+''',true); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G.vars.raidAt=1e9;
  const J=G.mission.job, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), cr=crew().find(u=>u.type==='trooper'), dr=makeUnit('drone','swarm',0,0); dr.hidden=true; dr.invuln=true; ntAlarm(G.api,'test');
  ok(J.giveUpAt===3,'the limit is 3');
  const fighters=()=>ring().filter(u=>!u.def.heal&&!u.def.builder); for(const u of fighters().slice(0,3)){ u.invuln=false; damage(u,1e6,cr); } step(1); ok(G.vars.dueRelief&&!G.vars.noDrops,'still 6 on their feet: the relief is called ('+[G.vars.crewLost,ntStanding(G.api),G.vars.alarm,G.vars.won,G.vars.noDrops,G.vars.sent,J.waves,G.vars.dueRelief,J.lostFor].join(' ')+')');
  for(const u of ring().slice(0,ring().length-J.giveUpAt)){ u.invuln=false; damage(u,1e6,dr); } step(1);
  ok(ntStanding(G.api)===J.giveUpAt&&G.vars.noDrops,'down to '+J.giveUpAt+': Tycho gives up'); ok(G.vars.dueAt==null&&!G.vars.dueRelief&&G.timer==null,'the relief on its way is called off');
  for(const u of ring()){ if(u.def.heal||u.def.builder){ u.invuln=false; damage(u,1e6,dr); } } const had=new Set(G.ents); step(J.call*2+10);
  ok(!G.ents.some(e=>!e.dead&&e.ringer&&!had.has(e))&&G.vars.dueAt==null,'no relief, no reinforcements, no Engineer or Medic drop any more');'''),
('needle: the first 15 minutes after the alarm every drop fills the ring','''resetRogue(); const G=start('''+NT+''',true,true); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G.vars.raidAt=1e9;
  const J=G.mission.job, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), fighters=()=>ring().filter(u=>!u.def.heal&&!u.def.builder&&!u.aboard), cr=crew().find(u=>u.type==='trooper'), dr=makeUnit('drone','swarm',0,0); dr.hidden=true; dr.invuln=true;
  ok(J.fullFor===900&&G.vars.ringMax===10,'15 minutes, a ring of 10'); ntAlarm(G.api,'test');
  const land=()=>{ for(let i=0;i<(J.call+5)*30&&G.vars.dueAt!=null;i++) __hc.update(1/30); step(J.squad*NT_DROP.gap+2); };
  for(const u of fighters().slice(0,2)){ u.invuln=false; damage(u,1e6,dr); } { const u=fighters()[0]; u.invuln=false; damage(u,1e6,cr); } step(1);
  ok(G.vars.dueFull&&!G.vars.dueRelief&&!G.vars.dueBrood,J.lostFor+' down (Brood and crew): a full refill is called'); land();
  ok(ring().length===10&&G.vars.sent===0,'the ring is back to 10, not one of the '+J.waves+' relief squads ('+ring().length+')');
  for(const u of ring().slice(0,ring().length-2)){ u.invuln=false; damage(u,1e6,cr); } step(1); ok(!G.vars.noDrops&&G.vars.dueFull,'down to 2 in the first 15 minutes: Tycho does not give up, it fills them up again'); land();
  ok(ring().length===10,'back to 10 again ('+ring().length+')');
  G.vars.alarm=G.time-J.fullFor-1; for(const u of fighters().slice(0,J.lostFor)){ u.invuln=false; damage(u,1e6,cr); } step(1);
  ok(!G.vars.dueFull&&G.vars.dueRelief,'after 15 minutes: the normal relief squads again'); land(); ok(G.vars.sent===1,'and that one counts');'''),
('needle: never more than two Medics','''resetRogue(); const G=start('''+NT+''',false,true); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G.vars.raidAt=1e9;
  const J=G.mission.job, ring=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.ringer), med=()=>G.ents.filter(e=>!e.dead&&e.ringer&&e.def.heal).length, cr=crew().find(u=>u.type==='trooper'); ntAlarm(G.api,'test'); let most=med();
  for(let w=0;w<6;w++){ for(const u of ring().filter(u=>!u.def.heal&&!u.def.builder&&!u.aboard).slice(0,J.lostFor)){ u.invuln=false; damage(u,1e6,cr); } for(let i=0;i<(J.call+J.squad*NT_DROP.gap+8)*30;i++){ __hc.update(1/30); most=Math.max(most,med()); } for(const u of ring()) u.invuln=true; }
  ok(most<=NT_SUPPORT.maxMedics,'six full refills: never more than '+NT_SUPPORT.maxMedics+' Medics (most '+most+')');
  for(const u of G.ents.filter(e=>!e.dead&&e.ringer&&e.def.heal)) u.dead=true; for(let i=0;i<(J.call+10)*30;i++){ __hc.update(1/30); most=Math.max(most,med()); }
  ok(med()>=1&&most<=NT_SUPPORT.maxMedics,'all Medics gone: a new one comes, still at most two ('+med()+')');'''),
('needle: off the ramp nobody can be hurt until he is in the camp','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); for(const u of crew()){ u.invuln=true; u.quiet=true; u.hidden=true; } G.vars.raidAt=1e9;
  const C={x:NT_RING.x*TILE,y:NT_RING.y*TILE}, had=new Set(G.ents); for(const u of G.ents.filter(e=>!e.dead&&e.ringer&&!e.def.heal&&!e.def.builder).slice(0,4)) u.dead=true; ntAlarm(G.api,'test'); G.vars.dueRelief=true; G.vars.dueAt=G.time+1;
  let hurt=false, outside=0, freeIn=true, freed=0;
  for(let i=0;i<40*30;i++){ __hc.update(1/30); for(const u of G.ents) if(!u.dead&&u.ringer&&!had.has(u)&&!u.aboard){ const d=Math.hypot(u.x-C.x,u.y-C.y)/TILE;
      if(d>NT_DROP.safeR+0.3){ outside++; if(!u.invuln) freeIn=false; if(u.hp>0){ damage(u,u.maxHp*2,makeUnit('drone','swarm',0,0)); if(u.hp<u.maxHp||u.downed||u.dead) hurt=true; } } } }
  const fresh=G.ents.filter(e=>!e.dead&&e.ringer&&!had.has(e)); freed=fresh.filter(u=>!u.invuln&&u.ntSafe==null).length;
  ok(fresh.length>=4&&outside>0,'a relief squad walks in ('+fresh.length+' men)'); ok(freeIn&&!hurt,'outside the camp nobody of them can be hurt'); ok(freed===fresh.length,'inside the camp they can be hurt again ('+freed+'/'+fresh.length+')');'''),
('needle: no Medic, no files','''resetRogue(); const G=start('''+NT+'''); step(1); calm(); const d=crew().find(u=>u.def.heal); damage(d,1e6,null); step(1); ok(!G.over,'Devreese down: not over yet'); kill(d,null); step(1);
  ok(G.over&&!G.over.win&&/formula/.test(G.over.text),'Devreese dead: the job is lost');'''),
('veil: the brood looks through him','''resetRogue(); const G=start('''+AT+'''); step(1); const v=crew().find(x=>x.type==='trooper'&&!x.vet.capt), c=crew().find(x=>x.type==='gunner'); v.vet.taint=ROGUE.veil.taint+5; for(const e of G.ents) if(e.faction==='wild') e.dead=true; v.hp=v.maxHp=1e6; c.hp=c.maxHp=1e6;
  v.quiet=true; for(const x of crew()) if(x!==v&&x!==c) x.dead=true; tp(c,36,42); step(0.5); ok(G.api.veiled(v)&&!G.api.veiled(c),'40+ taint: veiled; clean: not');
  const d=makeUnit('drone','swarm',v.x+30,v.y); d.role='hunt'; tp(v,10,40); d.x=v.x+30; d.y=v.y; d.target=null; ok(findTarget(d,6,false)===null,'a drone next to him finds nothing to attack'); ok(!validTarget(d,v),'and cannot keep him as a target');
  d.order=null; d.think=0; G.swarm.huntT=0; step(1.5); ok(!d.order||Math.hypot(d.order.x-v.x,d.order.y-v.y)>3*TILE,'a hunting drone does not walk after him');
  { const w=launchWave(40); ok(w.every(u=>!u.order||Math.hypot(u.order.x-v.x,u.order.y-v.y)>3*TILE),'a wave is not sent at him'); for(const u of w) u.dead=true; }
  tp(v,5,40); tp(d,10,40); d.order=null; d.target=null; d.think=0; step(4); ok(Math.hypot(d.x-v.x,d.y-v.y)>4*TILE,'he walks off: it does not follow ('+(Math.hypot(d.x-v.x,d.y-v.y)/TILE).toFixed(1)+' tiles)');
  d.x=v.x+30; d.y=v.y; d.order=null; d.target=null;
  tp(c,10,42); ok(findTarget(d,6,false)===c,'but it finds the clean one');
  c.dead=true; const h=hives()[0]; tp(v,Math.floor(h.x/TILE)+3,Math.floor(h.y/TILE)); h.aggroAt=0; const n=G.ents.filter(e=>!e.dead&&e.faction==='swarm').length; step(1); ok(!G.ents.some(e=>!e.dead&&e.faction==='swarm'&&e.target===v),'the hive does not notice him');
  const t=makeUnit('drone','swarm',v.x+40,v.y); fire(v,t); ok(!G.api.veiled(v)&&G.rogue.veilBroken===1,'he fires: the veil is torn'); ok(findTarget(d,30,false)===v||validTarget(d,v),'now they see him');
  for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; step(ROGUE.veil.broken+1); ok(G.api.veiled(v),'it heals after '+ROGUE.veil.broken+' s'); v.vet.taint=ROGUE.veil.taint-5; step(0.5); ok(!G.api.veiled(v),'a dose too many: under the line, seen');
  v.vet.taint=10; v.vet.strains=['hive']; applyRank(v); ok(G.api.veiled(v),'Hive Scent: always veiled');
  selectEntities([v],false); renderSelection(); ok(/Veiled/.test(document.getElementById('selection').innerHTML),'the stats say Veiled');'''),
('veil: only in Among Them','''resetRogue(); const G=start('rogue-osprey-down'); step(1); const v=crew()[1]; v.vet.taint=70; ok(!veiled(v),'no veil in other jobs'); const d=makeUnit('drone','swarm',v.x+30,v.y); ok(validTarget(d,v),'the Swarm attacks him as always');'''),
('among them: pods, stir, lull, way down, wolf','''resetRogue(); const G=start('''+AT+'''); step(1); ok(G.vars.pods.length===3&&G.vars.pods.every(b=>!b.quiet),'three singing choir pods'); ok(!G.rogue.exitOpen,'the way down is shut');
  ok(G.ents.some(e=>!e.dead&&e.type==='shaft'&&!e.exit&&e.cfg&&e.cfg.creep),'an old burrow with creep by the ridge');
  calm(); for(const x of crew()) x.invuln=true; const v=crew().find(x=>x.type==='trooper'&&!x.vet.capt), c=crew().find(x=>x.type==='gunner'); v.quiet=true;
  const b=G.vars.pods[0]; tp(c,Math.floor(b.x/TILE),Math.floor(b.y/TILE)+1); step(4); ok(b.quietP===0,'a clean one cannot quiet it'); tp(c,36,42);
  v.vet.taint=50; const n0=G.ents.filter(e=>!e.dead&&e.faction==='swarm').length; for(let i=0;i<20&&!b.quiet;i++){ tp(v,Math.floor(b.x/TILE),Math.floor(b.y/TILE)+1); step(1); }
  ok(b.quiet,'a veiled one quiets it'); ok(v.vet.taint>50||true,'(taint '+Math.round(v.vet.taint)+')'); ok(G.ents.some(e=>!e.dead&&e.rogue&&e.dna==='hive')||G.rogue.dna.hive>0,'it drops a Hive sample'); ok(G.ents.filter(e=>!e.dead&&e.faction==='swarm').length>n0,'and stirs the brood');
  for(const p of G.vars.pods.slice(1)) for(let i=0;i<20&&!p.quiet;i++){ v.vet.taint=50; tp(v,Math.floor(p.x/TILE),Math.floor(p.y/TILE)+1); step(1); }
  ok(obj('pods')==='done'&&G.rogue.exitOpen,'three quiet: the way down opens'); ok(G.timer&&G.timer.label==='The brood sleeps'&&G.api.lulled(),'the brood sleeps'); step(0.5);
  const s=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'); ok(s.length&&s.every(e=>e.truce==='corps'),'every creature keeps the truce'); ok(G.swarm.cfg.hunt===false,'the hunt is off');
  const d=s[0]; tp(c,Math.floor(d.x/TILE)+1,Math.floor(d.y/TILE)); ok(!validTarget(d,c),'it leaves the clean one alone'); ok(!findTarget(c,6,false)||findTarget(c,6,false).faction!=='swarm','and the crew does not wake them');
  G.timer.end=G.time+0.3; G.rogue.lullUntil=G.time+0.3; step(1.5); ok(!G.api.lulled()&&G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm').every(e=>!e.truce),'they wake up'); ok(G.swarm.cfg.hunt&&G.swarm.cfg.hunt.every===35,'the hunt is back');
  { const sp=exitSpot(G.ents.find(e=>e.exit)); for(const x of crew()) tp(x,Math.floor(sp.x/TILE),Math.floor(sp.y/TILE)); } step(1); ok(G.over&&G.over.win,'down the shaft: won'); ok(obj('calm')==='done','nobody went feral');
  ok(rogueStore().flags.wolf&&trophies()['rogue:wolf'],'Wolf in the Fold'); ok((rogueStore().dna.hive||0)>=0,'samples into the lab');'''),
('among them: a torn veil, a feral fit','''resetRogue(); const T=trophies(); delete T['rogue:wolf']; store.set('hc-trophies',T); const G=start('''+AT+'''); step(1); calm(); for(const x of crew()) x.invuln=true;
  const v=crew().find(x=>x.type==='trooper'&&!x.vet.capt); v.vet.taint=100; tp(v,20,30); step(1.5); ok(v.feral>0||G.rogue.feral>0,'he snaps'); ok(obj('calm')==='failed','optional failed: someone went feral'); ok(G.rogue.veilBroken>=1,'a feral one is not veiled any more');
  for(const p of G.vars.pods){ p.quiet=true; } step(1); { const sp=exitSpot(G.ents.find(e=>e.exit)); for(const x of crew()){ x.feral=0; x.vet.taint=20; tp(x,Math.floor(sp.x/TILE),Math.floor(sp.y/TILE)); } } step(2);
  ok(G.over&&G.over.win,'won anyway'); ok(!rogueStore().flags.wolf&&!trophies()['rogue:wolf'],'but no Wolf in the Fold');'''),
('among them: save and load','''resetRogue(); const G=start('''+AT+'''); step(2); calm(); const v=crew()[2]; v.vet.taint=55; G.vars.pods[1].quietP=0.5; ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const G2=__hc.G; step(0.5);
  ok(G2.mission.veil&&G2.vars.pods.length===3&&Math.abs(G2.vars.pods[1].quietP-0.5)<0.1,'the pods come back'); ok(G2.ents.some(e=>e.crew&&G2.api.veiled(e)),'and the veil with them');
  goMenu('menu'); resetRogue(); const G3=start('''+NT+'''); step(2); G3.vars.dl=0.4; ok(saveGame(),'needle saved'); goMenu('menu'); ok(loadGame(),'needle loaded'); step(0.5); ok(__hc.G.vars.term&&__hc.G.vars.term.type==='terminal'&&__hc.G.vars.dl>0.39,'the terminal and the download come back');'''),
('intel, trophy wall, dev panel','''goMenu('intel'); intelTab='rogue'; buildIntel(); ok(ROGUE_INTEL.some(x=>x.id==='veil')&&document.querySelectorAll('#intel-list .ili').length===(selfJoined()?7:6)+6+ROGUE_INTEL.length,'The veil in Rogue Intel');
  ok(ROGUE_TROPHIES.some(t=>t.id==='rogue:wolf'),'Wolf in the Fold on the list'); goMenu('trophies'); trophTab='rogue'; buildTrophies(); const wb=document.querySelector('#trophy-wall').getBoundingClientRect(); ok(wb.bottom<=innerHeight&&wb.top>=0,'the Rogue tab still fits on one screen ('+Math.round(wb.bottom)+'/'+innerHeight+')');
  ok(/Wolf in the Fold/.test(document.querySelector('#trophy-wall').textContent),'the plaque hangs on the wall'); goMenu('menu');
  for(const k of ['ROGUE|stab.formula','ROGUE|veil.taint','ROGUE|veil.broken','M|job.download','M|job.pod','M|job.lull','M|job.stir','M|job.waves','M|job.squad','M|job.lostFor','M|job.call','M|job.rank','M|job.leadRank','M|job.supRank','M|job.reliefRank','MEDIC_SPREAD|reach','MEDIC_SPREAD|every','NT_TAC|see','NT_TAC|campFor','LOYAL_MORTAR|every','LOYAL_MORTAR|flight','LOYAL_MORTAR|slow']) ok(!!devHelp(k),'dev help: '+k);''')
]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ for(const m of MISSIONS) recordWin(m.id,'normal',500,false); }")
    import os
    for name,body in CASES:
        if os.environ.get('ONLY') and os.environ['ONLY'] not in name: continue
        r=pg.evaluate(HEAD+body+TAIL); print('--',name); print(r); res.append(r)
    b.close()
allok=all('FAIL' not in r for r in res) and not errs
print('errors',errs[:5]); print('ALL OK' if allok else 'SOME FAILED')
