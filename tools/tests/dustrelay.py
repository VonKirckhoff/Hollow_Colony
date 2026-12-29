# Dust Landing's Relay Tower (Nov 2026): the squad starts with an Engineer (3 Troopers, Gunner, Medic, Engineer); after the ambush no ship lands
# until he has built a Relay Tower on the station's relay pad (the only pad that counts here, 120 salvage from the crates); then the first drop
# (3 Troopers + Pyro) brings the breaching kit; only an Engineer picks it up, and only then does the Breach point appear; he falls with it: it drops
# where he fell. Engineer lost before the tower, or with the tower down and the doors shut: lost. Every drop needs the tower; the station's spare
# parts make up the salvage when nothing is left to collect. Save/load with the kit carried. Dec 2026: nothing else is built until the tower has stood (mission.buildFirst); then a Sentry Gun beside the tower (DUST_GUARD, mission.placeRule/placeZone) before the Breach point appears; he may pack it up later. Dec 2026: no extra crates by the east hive any more; with the tower down at the end a flare on the landing pad brings the pickup (DUST_FLARE), the second drop too (and it holds the platform, DUST_HOLD); a blind approach only when nobody can throw one and no Engineer is left. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
HEAD='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ const G=__hc.G; for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); },
  corps=()=>__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'),
  tp=(u,x,y)=>{ u.x=(x+.5)*TILE; u.y=(y+.5)*TILE; u.path=null; u.order=null; u.target=null; u.home={x:u.x,y:u.y}; u.moving=false; },
  calm=()=>{ for(const e of __hc.G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; },
  eng=()=>__hc.G.ents.find(e=>!e.dead&&e.type==='engineer'),
  lz=()=>__hc.G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders),
  kit=()=>__hc.G.ents.find(e=>!e.dead&&e.kind==='crate'&&e.kit),
  site=()=>__hc.G.ents.find(e=>!e.dead&&e.type==='chargesite'&&e.tag==='breach'),
  relay=()=>__hc.G.ents.find(e=>!e.dead&&e.type==='relay'),
  start=()=>{ __hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); const G=__hc.G; step(0.5); calm(); for(const u of corps()){ u.invuln=true; tp(u,44,33); }
    G.vars.ambushAt=null; G.vars.ambush=[]; step(1); return G; },
  build=(open)=>{ const G=__hc.G, e=eng(); G.salvage=Math.max(G.salvage,120); G.salvage-=120; e.order={type:'build',btype:'relay',tx:36,ty:34}; e.path=null;
    for(let i=0;i<60&&!(relay()&&relay().built);i++){ calm(); step(1); } const up=relay()&&relay().built;
    G.vars.tanksOk=true;   /* the torn gas tanks (Dec 2026): mend.py */
    if(up&&!open&&!G.vars.guarded){ step(0.5); G.vars.guarded=true; G.vars.tanksOk=true; G.api.complete('guard'); }   /* the tower's Sentry Gun (Dec 2026) is tested in its own cases */
    return up; },
  sentryAt=(tx,ty)=>{ const G=__hc.G, e=eng(); selectEntities([e]); startPlacing('sentry'); if(!ui.placing) return 'no placing'; ui.mouse.wx=(tx+.5)*TILE; ui.mouse.wy=(ty+.5)*TILE; const s0=G.salvage; tryPlace(false); ui.placing=null; return G.salvage<s0?'ordered':'refused'; },
  guardUp=()=>{ for(let i=0;i<40&&!__hc.G.vars.guarded;i++){ calm(); step(1); } return __hc.G.vars.guarded; },
  piped=()=>{ const G=__hc.G; G.mends=G.mends||{}; for(const p of DUST_PIPES) G.mends['pipe-'+p.id]='done'; for(const e of G.ents) if(e.type==='mendsite') e.dead=true; step(1); },   /* the gas main (Dec 2026) is tested in mend.py */
  landed=()=>{ for(let i=0;i<70&&!kit();i++){ calm(); step(1); } const first=eng(); for(const u of corps()) if(u.type==='engineer'&&u!==first) u.dead=true;   /* the second Engineer of the first drop (Dec 2026) is out of these cases */ return kit(); }; try{ '''
TAIL=''' }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
CASES=[
('the squad and the pad','''__hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); const G=__hc.G; step(0.5); const c=t=>corps().filter(u=>u.type===t).length;
  ok(c('trooper')===3&&c('gunner')===1&&c('medic')===1&&c('engineer')===1,'3 Troopers, a Gunner, a Medic and an Engineer ('+corps().map(u=>u.type).join(',')+')');
  ok(canPlace('relay',36,34,true),'the relay pad on the station platform takes a tower'); ok(!canPlace('relay',17,46,true)&&!canPlace('relay',48,4,true),'the pads by the drop zone and in the north cavern do not count here');
  ok(G.map.sites.length===3,'three pads on the map ('+G.map.sites.length+')'); ok(relaySites().length===1,'one counts');'''),
('stragglers behind the blast doors do not hold up the ambush (Dec 2026)','''__hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); let G=__hc.G; G.devPause=true; step(0.5); calm(); for(const e of G.ents) if(e.faction==='wild') e.dead=true; for(const u of corps()){ u.invuln=true; tp(u,42,36); } step(6); const st=()=>G.objectives.find(o=>o.id==='ambush').state;
  const keep=(x,y)=>{ for(const e of G.vars.ambush.slice(0,2)){ e.x=(x+.5)*TILE; e.y=(y+.5)*TILE; e.target=null; e.order=null; e.hp=e.maxHp; } }, go=(t,x,y)=>{ for(let i=0;i<t*30;i++){ for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit'&&!G.vars.ambush.slice(0,2).includes(e)) e.dead=true; keep(x,y); __hc.update(1/30); } };
  ok(G.vars.ambush.length===7&&st()==='active','the ambush has begun'); go(60,43,31); ok(st()==='active','two of them still near: not over'); go(5,43,13); saveGame(); loadGame(); G=__hc.G; G.devPause=true; ok(st()==='active'&&G.vars.ambush.filter(e=>!e.dead).length===2,'saved and loaded with two behind the doors'); go(25,43,13); ok(st()==='done'&&G.objectives.some(o=>o.id==='relay'),'they gave up: over, on to the Relay Tower');'''),
('no tower: no ship','''const G=start(); ok(G.objectives.some(o=>o.id==='relay'&&o.state==='active'),'objective: build a Relay Tower'); ok(G.markers.some(m=>m.id==='relay'),'the pad is marked');
  step(10); const o=G.objectives.find(o=>o.id==='relay'); ok(/salvage \\d+\\/120/.test(o.text),'it shows the salvage ('+o.text+')');
  ok(G.objectives.some(o=>o.id==='relay'&&/\\(R\\)/.test(o.text)),'Kessler explains how to build it'); step(40); ok(!lz().flight&&!lz().ship&&!G.vars.drop1,'no drop without a tower');'''),
('the tower brings the first drop and the kit','''const G=start(); ok(build(),'the Engineer builds the tower'); step(1); ok(G.vars.drop1&&lz().flight,'the drop is on its way');
  const cargo=lz().flight.cargo.slice().sort().join(','); ok(cargo==='pyro,trooper,trooper,trooper','three Troopers and a Pyro ('+cargo+')'); ok(G.objectives.find(o=>o.id==='relay').state==='done','tower objective done');
  ok(!site(),'no Breach point yet'); const k=landed(); ok(!!k,'the kit lies by the pad'); ok(G.objectives.some(o=>o.id==='kit'&&o.state==='active'),'objective: pick up the kit');
  const tr=corps().find(u=>u.type==='trooper'); tp(tr,k.x/TILE-0.5,k.y/TILE-0.5); step(2); ok(kit()&&!tr.kit,'a Trooper leaves it lying');
  tp(tr,44,33); const e=eng(); tp(e,k.x/TILE-0.5,k.y/TILE-0.5); step(1); ok(!kit()&&e.kit&&e.kit.tag==='breach','the Engineer takes it'); step(3);
  ok(site()&&site().tx===44&&site().ty===26,'now the Breach point appears'); ok(G.objectives.some(o=>o.id==='breach'),'objective: blow the doors');
  tp(e,44,26); for(let i=0;i<15&&G.api.charge('breach')!=='armed';i++){ calm(); step(1); } ok(G.api.charge('breach')==='armed'&&!e.kit,'armed, the kit is used up');'''),
('he falls with the kit: it drops where he fell, a new Engineer comes','''const G=start(); build(); const k=landed(); const e=eng(); tp(e,k.x/TILE-0.5,k.y/TILE-0.5); step(4); ok(site(),'site up');
  tp(e,43,30); step(0.5); const at={x:e.x,y:e.y}; e.invuln=false; e.dead=true; step(1); const k2=kit(); ok(!!k2&&Math.hypot(k2.x-at.x,k2.y-at.y)<TILE*1.2,'the kit lies where he fell');
  ok(!site()&&G.api.charge('breach')===null,'the Breach point is gone'); ok(G.objectives.find(o=>o.id==='kit').state==='active','pick it up again'); ok(G.vars.engCalled&&!G.over,'with the tower up, Varga sends another');
  for(let i=0;i<60&&!eng();i++){ calm(); step(1); } const e2=eng(); ok(!!e2,'he lands'); e2.invuln=true; tp(e2,k2.x/TILE-0.5,k2.y/TILE-0.5); step(4); ok(e2.kit&&site(),'he picks it up and the Breach point is back');
  ok(G.ents.filter(x=>!x.dead&&x.type==='chargesite').length===1,'only one Breach point');'''),
('Engineer lost before the tower: lost','''const G=start(); const e=eng(); e.invuln=false; e.dead=true; step(2); ok(G.over&&!G.over.win,'the mission is lost'); ok(/Relay Tower/.test(G.over&&G.over.text||''),'and says why');'''),
('a downed Engineer is not lost yet','''const G=start(); const e=eng(); e.invuln=false; damage(e,9999,{faction:'swarm',dead:true}); step(1); ok(e.downed&&!G.over,'downed: the Medic can still get him up');'''),
('tower down, doors shut, no Engineer: lost','''const G=start(); build(); landed(); const r=relay(); r.invuln=false; kill(r,null); step(1); ok(G.msgLog.some(m=>/Relay Tower is down/.test(m.text||m.t||'')),'Kessler: the tower is down');
  ok(!G.over,'not lost while the Engineer lives'); const e=eng(); e.invuln=false; e.dead=true; step(2); ok(G.over&&!G.over.win,'no tower and no Engineer: lost');'''),
('later drops wait for the tower','''const G=start(); build(); landed(); const r=relay(); kill(r,null); step(1); G.vars.open=true; for(const h of G.ents) if(!h.dead&&h.type==='hive'&&Math.hypot(h.x/TILE-16,h.y/TILE-8)<4) kill(h,null);
  for(let i=0;i<5&&!G.vars.second;i++) step(1); ok(G.vars.second&&G.vars.drop2Due&&!lz().flight,'nest burnt, no tower: the Medic waits'); step(15); ok(!lz().flight,'still nothing');
  ok(build(),'a new tower'); step(1); ok(!G.vars.drop2Due&&lz().flight&&lz().flight.cargo.includes('medic'),'then the Medic and the rifles come');'''),
('the second drop: a flare on the pad is enough (Dec 2026)','''const G=start(); build(); landed(); const r=relay(); kill(r,null); step(1); G.vars.open=true; for(const h of G.ents) if(!h.dead&&h.type==='hive'&&Math.hypot(h.x/TILE-16,h.y/TILE-8)<4) kill(h,null);
  for(let i=0;i<5&&!G.vars.second;i++) step(1); ok(G.vars.drop2Due&&!lz().flight,'no tower: the Medic waits'); ok(G.markers.some(m=>m.id==='flare'),'the pad is marked for a flare');
  ok(G.msgLog.some(m=>/one flare on the landing pad/.test(m.text||m.t||'')),'Varga says a flare will do');
  const t=corps().find(u=>u.type==='trooper'), p=lz(); tp(t,p.x/TILE-0.5,p.y/TILE-6.5); G.flares=Math.max(G.flares,1); selectEntities([t]); throwFlare(p.x,p.y); step(2);
  ok(!G.vars.drop2Due&&lz().flight&&lz().flight.cargo.includes('medic'),'a flare on the pad: the Medic and the rifles come'); ok(!G.markers.some(m=>m.id==='flare'),'marker gone');
  G.flares=0; step(1); ok(G.flares===0,'no more locker flares once the drop is on its way');'''),
('the second drop holds the station platform (Dec 2026)','''const G=start(); build(); landed(); const ids=new Set(corps().map(u=>u.id)); G.vars.open=true; for(const h of G.ents) if(!h.dead&&h.type==='hive'&&Math.hypot(h.x/TILE-16,h.y/TILE-8)<4) kill(h,null);
  for(let i=0;i<5&&!G.vars.second;i++) step(1); ok(lz().flight&&lz().flight.rally,'the drop has a rally point'); ok(G.msgLog.some(m=>/hold the station platform/.test(m.text||m.t||'')),'Varga says so'); const rp=lz().flight.rally;
  ok(Math.hypot(rp.x/TILE-DUST_HOLD.x-0.5,rp.y/TILE-DUST_HOLD.y-0.5)<1,'on the platform, not the tunnel');
  for(let i=0;i<70&&corps().filter(u=>!ids.has(u.id)).length<4;i++){ calm(); step(1); } const nw=corps().filter(u=>!ids.has(u.id)); ok(nw.length===4&&nw.some(u=>u.type==='engineer'),'four came off, the second Engineer too ('+nw.map(u=>u.type)+')');
  for(let i=0;i<40;i++){ calm(); step(1); } const far=nw.filter(u=>Math.hypot(u.x/TILE-DUST_HOLD.x,u.y/TILE-DUST_HOLD.y)>5||u.y/TILE<30);
  ok(!far.length,'they stand on the platform ('+nw.map(u=>Math.round(u.x/TILE)+','+Math.round(u.y/TILE)).join(' ')+')');
'''),
('nothing left to pay with: spare parts','''const G=start(); for(const c of G.ents) if(c.kind==='crate'&&c.value) c.dead=true; G.salvage=30; step(1); ok(G.salvage>=120,'the station makes up the rest ('+G.salvage+')');
  ok(G.msgLog.some(m=>/spare parts/i.test(m.text||m.t||'')),'Kessler says so');'''),
('the pickup needs the tower: rebuild it first','''const G=start(); build(); landed(); G.vars.second=true; G.vars.open=true; const r=relay(); kill(r,null); step(1);
  for(const h of G.ents) if(!h.dead&&h.type==='hive') kill(h,null); for(let i=0;i<7;i++){ calm(); step(1); } piped(); ok(G.vars.homeward&&!G.vars.extract,'nests ash, tower down: no pickup yet');
  ok(G.objectives.some(o=>o.id==='rerelay'&&o.state==='active'),'objective: rebuild the tower'); ok(!lz().flight&&!lz().ship,'no ship on her way'); step(20); ok(!G.vars.extract,'still none');
  ok(build(),'a new tower'); step(1); ok(G.vars.extract&&lz().flight&&lz().flight.pickup,'then the Icarus comes for the pickup'); ok(G.timer&&Math.round(G.timer.end-G.time)>=55,'in about 60 s');'''),
('tower standing: the pickup comes at once','''const G=start(); build(); landed(); G.vars.second=true; G.vars.open=true; for(const h of G.ents) if(!h.dead&&h.type==='hive') kill(h,null); for(let i=0;i<7;i++){ calm(); step(1); } piped();
  ok(G.vars.extract&&!G.objectives.some(o=>o.id==='rerelay'),'no rebuild needed, the ship is called');'''),
('no tower, no Engineer: a flare on the pad brings the pickup (Dec 2026)','''const G=start(); build(); landed(); G.vars.second=true; G.vars.open=true; G.vars.breach=true; G.charges={breach:{state:'blown'}}; kill(relay(),null); step(1); const e=eng(); e.invuln=false; e.dead=true; step(1);
  for(const h of G.ents) if(!h.dead&&h.type==='hive') kill(h,null); for(let i=0;i<7;i++){ calm(); step(1); } piped(); ok(!G.over,'not lost'); ok(G.vars.homeward&&!G.vars.extract&&!G.vars.blind,'no ship yet, no blind approach');
  const o=G.objectives.find(o=>o.id==='rerelay'); ok(o&&o.state==='active'&&/flare/.test(o.text),'objective: a flare on the pad ('+(o&&o.text)+')'); ok(G.markers.some(m=>m.id==='flare'),'the pad is marked');
  ok(G.objectives.some(o=>/\\(L\\)/.test(o.text)),'the objective says how');
  const t=corps().find(u=>u.type==='trooper'), p=lz(); tp(t,p.x/TILE-0.5,p.y/TILE-6.5); selectEntities([t]); const f0=G.flares;
  throwFlare(p.x+TILE*8,p.y-TILE*6); step(3); ok(G.flares===f0-1&&!G.vars.extract,'a flare far from the pad does nothing');
  selectEntities([t]); throwFlare(p.x,p.y); step(2); ok(G.vars.padLit&&G.vars.extract&&p.flight&&p.flight.pickup,'a flare on the pad: the Icarus comes');
  ok(G.timer&&Math.round(G.timer.end-G.time)>=55&&Math.round(G.timer.end-G.time)<=60,'in about 60 s ('+Math.round(G.timer.end-G.time)+')'); ok(o.state==='done','objective done');
  ok(G.msgLog.some(m=>/sees your flare/.test(m.text||m.t||'')),'Varga says so');'''),
('out of flares with the tower down: one more from the locker (Dec 2026)','''const G=start(); build(); landed(); G.vars.second=true; G.vars.open=true; kill(relay(),null); step(1); G.flares=0;
  for(const h of G.ents) if(!h.dead&&h.type==='hive') kill(h,null); for(let i=0;i<7;i++){ calm(); step(1); } piped(); ok(G.flares===1,'one flare given ('+G.flares+')');
  G.flares=0; step(1); ok(G.flares===1,'and again once it is gone'); ok(!G.vars.extract,'no ship without the flare');'''),
('nobody can throw a flare and no Engineer: a blind approach','''const G=start(); build(); landed(); G.vars.second=true; G.vars.open=true; G.vars.breach=true; G.charges={breach:{state:'blown'}}; kill(relay(),null); step(1);
  for(const u of corps()) if(u.type!=='medic'){ u.invuln=false; u.dead=true; } step(1);
  for(const h of G.ents) if(!h.dead&&h.type==='hive') kill(h,null); for(let i=0;i<7;i++){ calm(); step(1); } piped(); ok(!G.over,'not lost'); ok(G.vars.blind&&G.vars.extract,'the Icarus comes in blind');
  ok(G.timer&&Math.round(G.timer.end-G.time)>=DUST_BLIND-3,'slower ('+Math.round(G.timer.end-G.time)+' s)'); ok(G.objectives.find(o=>o.id==='rerelay').state==='failed','the flare objective fails');'''),
('the tower comes first: no Sentry Gun before it stands (Dec 2026)','''const G=start(); const e=eng(); G.salvage=120; selectEntities([e]);
  ok(waitsFirst('sentry')&&!waitsFirst('relay'),'a Sentry Gun waits for the tower, the tower does not');
  startPlacing('sentry'); ok(!ui.placing&&G.salvage===120,'placing a Sentry Gun is refused, the salvage stays');
  startPlacing('relay'); ok(!!ui.placing&&ui.placing.type==='relay','the tower can be placed'); ui.placing=null;
  e.order={type:'build',btype:'relay',tx:36,ty:34}; e.path=null; G.salvage-=120; for(let i=0;i<5;i++){ calm(); step(1); } ok(relay()&&!relay().built&&waitsFirst('sentry'),'tower still going up: still no Sentry Gun');
  for(let i=0;i<60&&!(relay()&&relay().built);i++){ calm(); step(1); } ok(relay()&&relay().built,'the tower stands'); ok(!waitsFirst('sentry'),'now Sentry Guns are free');
  G.salvage=100; selectEntities([e]); startPlacing('sentry'); ok(!!ui.placing,'a Sentry Gun can be placed'); ui.placing=null;
  kill(relay(),null); step(1); ok(!waitsFirst('sentry'),'the tower falls later: Sentry Guns stay free');
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame()&&!waitsFirst('sentry'),'it survives save/load'); goMenu('menu');
  __hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); ok(waitsFirst('sentry'),'a new game starts over'); goMenu('menu');'''),
('the tower gets its Sentry Gun first (Dec 2026)','''const G=start(); ok(build(true),'tower up'); step(1); const o=()=>G.objectives.find(o=>o.id==='guard');
  ok(o()&&o().state==='active','objective: a Sentry Gun beside the tower ('+(o()&&o().text)+')'); ok(!!G.mission.placeZone('sentry'),'a green ring shows where it may go');
  G.salvage=300; const e=eng(); tp(e,39,36); ok(sentryAt(46,38)==='refused'&&G.salvage===300,'too far from the tower: refused, no salvage spent');
  ok(/Relay Tower/.test(placeRuleMsg('sentry',46,38)||''),'the message names the tower'); ok(sentryAt(39,37)==='ordered','beside the tower: ordered');
  ok(guardUp()&&o().state==='done','built: objective done'); ok(G.msgLog.some(m=>/pack it up/.test(m.text||m.t||'')),'Kessler: he may take it along later');
  ok(!G.mission.placeZone('sentry')&&!placeRuleMsg('sentry',66,38),'after that a Sentry Gun may go anywhere');
  const k=landed(); tp(e,k.x/TILE-0.5,k.y/TILE-0.5); step(4); ok(e.kit&&site(),'kit picked up: the Breach point appears');
  const sg=G.ents.find(x=>!x.dead&&x.type==='sentry'); e.order={type:'pack',target:sg}; for(let i=0;i<20&&!e.carry;i++){ calm(); step(0.5); } ok(!!e.carry,'he can pack the guard up');
  selectEntities([e]); startPlacing('sentry',true); ok(!!ui.placing,'and set it down elsewhere'); ui.placing=null; ok(G.vars.guarded,'the job stays done');'''),
('kit before the Sentry Gun: the doors wait (Dec 2026)','''const G=start(); build(true); const k=landed(); const e=eng(); tp(e,k.x/TILE-0.5,k.y/TILE-0.5); step(4);
  ok(e.kit&&!site(),'he has the kit, but no Breach point yet'); ok(G.msgLog.some(m=>/Sentry Gun beside the tower first/.test(m.text||m.t||'')),'Varga: the tower needs its guard first');
  G.salvage=100; tp(e,40,35); ok(sentryAt(39,37)==='ordered','sentry ordered'); ok(guardUp(),'guard up'); step(3); ok(site()&&G.objectives.some(o=>o.id==='breach'),'now the Breach point appears');'''),
('nothing left for the Sentry Gun: spare parts (Dec 2026)','''const G=start(); for(const c of G.ents) if(c.kind==='crate'&&c.value&&!c.relic) c.dead=true; build(true); G.salvage=0; step(2);
  ok(G.salvage>=BUILDINGS.sentry.cost,'the locker pays for it ('+G.salvage+')'); ok(G.msgLog.some(m=>/spare parts/i.test(m.text||m.t||'')),'Kessler says so');'''),
('no extra crates by the east hive (Dec 2026)','''const G=start(); const ex=()=>G.ents.filter(c=>!c.dead&&c.kind==='crate'&&c.value&&Math.hypot(c.x/TILE-70.5,c.y/TILE-9.5)<8);
  const n0=ex().length; build(); G.vars.open=true; for(const h of G.ents) if(!h.dead&&h.type==='hive'&&Math.hypot(h.x/TILE-16,h.y/TILE-8)<4) kill(h,null); for(let i=0;i<5&&!G.vars.second;i++) step(1);
  ok(G.vars.second&&ex().length===n0,'still '+n0+' crate(s) round the east hive ('+ex().length+')');'''),
('carrying a Sentry Gun he can still build the tower (Dec 2026)','''const G=start(); ok(build(true),'tower up'); G.salvage=100; const e=eng(); tp(e,40,35); ok(sentryAt(39,37)==='ordered','sentry ordered'); ok(guardUp(),'guard up');
  const sg=G.ents.find(x=>!x.dead&&x.type==='sentry'); e.order={type:'pack',target:sg}; for(let i=0;i<20&&!e.carry;i++){ calm(); step(0.5); } ok(!!e.carry,'he carries the Sentry Gun');
  kill(relay(),null); step(1); G.salvage=150; selectEntities([e]); const bs=cmdButtons(); const rb=bs.find(b=>b.row==='Build'&&/Relay Tower/.test(b.tip));
  ok(!!rb&&!rb.off,'the Relay Tower button shows and is usable ('+bs.filter(b=>b.row==='Build').map(b=>b.tip.split('|')[0]).join(',')+')'); ok(bs.some(b=>b.row==='Carry'&&b.key==='D'),'Deploy sentry still there'); ok(!bs.some(b=>b.key==='U'),'no Pack up with full hands');
  startPlacing('relay'); ok(ui.placing&&ui.placing.type==='relay','placing the tower'); ui.mouse.wx=36.5*TILE; ui.mouse.wy=34.5*TILE; const s0=G.salvage; tryPlace(false); ok(G.salvage<s0&&e.order&&e.order.btype==='relay','he takes the order');
  for(let i=0;i<60&&!(relay()&&relay().built);i++){ calm(); step(1); } ok(relay()&&relay().built,'the tower stands again'); ok(e.carry&&e.carry.type==='sentry','and he still carries the Sentry Gun');'''),
('save and load with the kit carried','''const G=start(); build(); const k=landed(); const e=eng(); tp(e,k.x/TILE-0.5,k.y/TILE-0.5); step(4); ok(e.kit&&site(),'carried, site up');
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const G2=__hc.G; step(0.5); const e2=eng(); ok(e2&&e2.kit&&e2.kit.tag==='breach'&&site(),'still carried, the site is still there');
  e2.invuln=false; e2.dead=true; step(1); ok(kit()&&!site(),'and still drops'); goMenu('menu');'''),
]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; }")
    for name,body in CASES:
        r=pg.evaluate(HEAD+body+TAIL); print('--',name); print(r); res.append(r)
    b.close()
allok=all('FAIL' not in r for r in res) and not errs
print('errors',errs[:5]); print('ALL OK' if allok else 'SOME FAILED')
