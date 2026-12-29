# The Graft (rebuilt Dec 2026): no creature of your own any more, you lead a whole brood from the start (GRAFT_START). GRAFT_SEED.bodies fallen soldiers brought home
# make the old nest lay the Seedling; nothing follows it by itself; F roots it. A dead Seedling is laid again (spares by difficulty). Lost: the last seed dead, or every nest ash.
# A dead tunnel patrol brings a search party (GRAFT_SEARCH), the Seedling a strike team on the nest (GRAFT_RAID). An older save starts the mission again (saveRev).
from playwright.sync_api import sync_playwright
errs=[]
JS_START='''()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-graft')); G.skyHold=false; }'''
HEAD='''()=>{ const G=__hc.G, V=G.vars, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); },
  corps=()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'), safe=()=>{ for(const e of corps()) e.invuln=true; }, calm=()=>{ for(const e of G.ents) if(isGrazer(e)) e.dead=true; },
  body=()=>{ const h=hives()[0]; makeBody({x:h.x+3*TILE,y:h.y+TILE,def:UNITS.trooper,face:1}); return G.ents[G.ents.length-1]; }, home=n=>{ for(let k=0;k<n;k++){ const b=body(); for(let i=0;i<900&&!b.home&&!b.dead;i++) __hc.update(1/30); step(0.4); } },
  obj=id=>G.objectives.find(o=>o.id===id)||{}; try{'''
TAIL=''' }catch(e){ out.push('FAIL error '+e.message+' '+e.stack.split('\\n')[1]); } return out.join('\\n'); }'''
START=HEAD+'''
  const mine0=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'); ok(mine0.length===7,'the brood stands there before the clock runs ('+mine0.length+')');
  step(1); const us=G.ents.filter(e=>!e.dead&&e.mine), n=t=>us.filter(u=>u.type===t).length;
  ok(n('drone')===4&&n('spitter')===2&&n('husk')===1&&us.length===7,'4 Scuttlers, 2 Spitters, 1 Husk, all yours'); const hk=us.find(u=>u.type==='husk');
  ok(hk.stage===HUSK_STAGES.length-1&&!hk.stageName,'the Husk is full grown'); ok(broodCap()===10&&broodUsed()===7,'brood 7/10');
  ok(!G.ents.some(e=>e.kind==='body')&&!graftSeedling(),'no body and no Seedling yet'); ok(obj('feed').state==='active'&&/0\\/3/.test(obj('feed').text)&&!obj('seed').id,'first objective: '+obj('feed').text);
  ok(graftGarrison().length===18,'eighteen at the station'); ok(!swarmButtons().some(b=>b.key==='X'),'no Find me button'); ok(swarmButtons().find(b=>b.key==='F').off,'Take root greyed out');
  selectEntities(us,false); const p0=us.map(u=>u.x); swarmRight(30*TILE,11*TILE); step(5); ok(us.filter((u,i)=>u.x>p0[i]+2*TILE).length>=6,'a right-click moves the whole group');
'''+TAIL
FEED=HEAD+'''
  step(1); calm(); safe(); const bio=G.swarm.biomass; { const h=hives()[0]; makeBody({x:h.x+3*TILE,y:h.y+TILE,def:UNITS.grazer||UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; b.fauna=true; step(20); ok(!V.fed,'a grazer does not count'); }
  home(2); ok(V.fed===2&&!V.seedPhase&&/2\\/3/.test(obj('feed').text),'two bodies home: '+obj('feed').text); const b1=G.swarm.biomass; home(1);
  const sd=graftSeedling(); ok(V.fed===3&&!!sd&&V.seedPhase,'three: the nest lays the Seedling'); ok(obj('feed').state==='done'&&obj('seed').state==='active','objectives moved on: '+obj('seed').text);
  ok(broodCap()===20&&G.swarm.biomass>b1+GRAFT_BROOD.biomass-1&&!broodUnlocked('brute'),'limit 20, biomass +150, no Brutes yet'); { const t0=G.time; G.time+=GRAFT_BROOD.brute+1; ok(broodUnlocked('brute'),'Brutes later'); G.time=t0; }
  { const a=G.swarm.biomass, t=G.time; step(20); const r=(G.swarm.biomass-a)/(G.time-t)*60; ok(r>58&&r<62,'income '+Math.round(r)+' a minute (21 before)'); }
  ok(!V.hunters&&V.raidAt>G.time,'the strike team is only announced'); step(GRAFT_RAID.delay-18); ok(V.hunters&&V.hunters.length===4,'after a minute it moves out: '+(V.hunters||[]).map(h=>h.type)); V.hunters.forEach(h=>h.dead=true);
  const us=G.ents.filter(e=>!e.dead&&e.mine&&!e.def.seed); for(const u of us){ u.claim=null; u.sent=true; } step(2); const at=us.map(u=>[u.x,u.y]);
  selectEntities([sd],false); const x0=sd.x; swarmRight(sd.x+8*TILE,sd.y+TILE); step(12); ok(sd.x>x0+4*TILE,'the Seedling walks where you send it'); ok(us.every((u,i)=>Math.hypot(u.x-at[i][0],u.y-at[i][1])<3*TILE),'nothing follows it by itself');
  ok(!myBrood().includes(sd)&&!idleBrood().includes(sd),'A, H and the gathering point leave the Seedling out');
  const spare=graftSeedSpare(); sd.dead=true; step(1); ok(V.seedAt!=null&&V.spareUsed===1&&/new Seedling/.test(obj('seed').text),'dead: another is coming ('+spare+' spare)'); step(GRAFT_SEED.again+1); const s2=graftSeedling(); ok(!!s2,'and there it is');
  selectEntities([s2],false); graftButtons()[0].act(); ok(s2.rootT==null,'too close to the old nest: refused');
  let spot=null; const S=SWARM_PLAY.seed; for(let ty=4;ty<56&&!spot;ty++) for(let tx=4;tx<80&&!spot;tx++){ let free=true; for(let y=ty-1;y<=ty+1;y++) for(let x=tx-1;x<=tx+1;x++) if(!walkableT(x,y)) free=false; if(!free) continue; const px=(tx+.5)*TILE, py=(ty+.5)*TILE;
    if(hives().some(h=>Math.hypot(h.x-px,h.y-py)<(S.gap+1)*TILE)||G.ents.some(e=>!e.dead&&e.faction==='corps'&&Math.hypot(e.x-px,e.y-py)<(S.clear+2)*TILE)||G.ents.some(e=>!e.dead&&e.kind==='building'&&Math.hypot(e.x-px,e.y-py)<3*TILE)) continue; spot={x:px,y:py}; }
  s2.x=spot.x; s2.y=spot.y; s2.path=null; s2.order=null; s2.post={...spot}; s2.invuln=true; graftButtons()[0].act(); ok(s2.rootT!=null,'a quiet spot: it digs in'); step(S.root-1); const br=G.swarm.biomass; step(3); ok(G.swarm.biomass>br+GRAFT_BROOD.root,'rooted: biomass +'+GRAFT_BROOD.root); { const a=G.swarm.biomass, t=G.time; step(10); const r=(G.swarm.biomass-a)/(G.time-t)*60; ok(r>115&&r<125,'two nests: '+Math.round(r)+' a minute'); } ok(!G.over&&V.rooted&&obj('seed').state==='done','the nest stands, soldiers still live: not won yet');
  kill(graftRelay(),null); step(1); for(const l of G.ents) if(l.type==='lz') l.flight=null; for(const e of corps()){ e.invuln=false; kill(e,null); } step(1); ok(G.over&&G.over.win,'every soldier dead: won');
'''+TAIL
LOSE=HEAD+'''
  step(1); calm(); safe(); home(3); V.raidAt=null; for(const e of G.ents) if(e.type==='husk') e.dead=true; step(1); ok(!G.over,'a dead Husk costs nothing');
  V.spareUsed=graftSeedSpare(); graftSeedling().dead=true; step(1); ok(G.over&&!G.over.win,'the last Seedling dead: lost');
'''+TAIL
LOSE2=HEAD+''' step(1); for(const h of hives()) h.dead=true; step(1); ok(G.over&&!G.over.win,'every nest ash before the Seedling: lost'); '''+TAIL
LAST=HEAD+''' step(1); calm(); kill(graftRelay(),null); step(1); for(const l of G.ents) if(l.type==='lz') l.flight=null; for(const e of corps()) e.dead=true; step(1); ok(V.seedPhase&&!!graftSeedling(),'nobody left to bring home: the nest lays the Seedling all the same'); '''+TAIL
SEARCH=HEAD+'''
  step(6); calm(); for(const u of corps()) if(u.graftPost==='tunnel') u.dead=true; for(const u of G.ents) if(u.mine) u.dead=true;
  step(GRAFT_SEARCH.after+2); const lz=G.ents.find(e=>e.type==='lz'); ok(lz.flight&&lz.flight.cargo.length===3,'patrol dead: a search party of three on its way');
  for(let i=0;i<30*80&&!corps().some(u=>u.graftPost==='tunnel');i++) __hc.update(1/30); step(1); const p=corps().filter(u=>u.graftPost==='tunnel'); ok(p.length===3&&graftGarrison().length===18,'three searchers, the garrison still eighteen');
  let north=false,hurt=false; for(let i=0;i<30*70&&!north;i++){ __hc.update(1/30); north=p.some(u=>u.y<18*TILE); if(p.some(u=>u.y<20*TILE&&!u.invuln)) hurt=true; } ok(north&&hurt,'they walk up the tunnel, without their shield');
'''+TAIL
RAID=HEAD+'''
  step(1); calm(); home(3); for(const u of G.ents) if(u.mine) u.dead=true; const h=V.hive, hp0=h.hp; graftSeedling().invuln=true; step(GRAFT_RAID.delay+1); let near=1e9; for(let i=0;i<30*150&&!G.over&&h.hp>=hp0-100;i++){ __hc.update(1/30); for(const u of V.hunters) if(!u.dead){ u.invuln=true; near=Math.min(near,dist(u,h)); } }
  ok(near<9*TILE,'the strike team reaches the nest ('+(near/TILE).toFixed(1)+' tiles)'); ok(h.hp<hp0-50||h.dead,'and burns it ('+Math.round(h.hp)+'/'+Math.round(hp0)+' at '+Math.round(G.time)+' s)');
'''+TAIL
APART=HEAD+'''
  step(1); calm(); for(const u of G.ents) if(u.mine) u.dead=true; const N=graftSquad('north'), S=graftSquad('south'), T=corps().filter(u=>u.graftPost==='tunnel'), at=u=>[u.x,u.y], s0=S.map(at), n0=N.map(at), far=(q,a)=>Math.max(...q.map((u,i)=>Math.hypot(u.x-a[i][0],u.y-a[i][1])))/TILE;
  for(const u of corps()) u.hp=u.maxHp=1e5; const b=[]; for(let i=0;i<6;i++){ const d=makeUnit('drone','swarm',N[0].x+i*14-40,N[0].y-3*TILE); d.role='wave'; d.mine=true; d.hp=d.maxHp=1e6; b.push(d); } step(10);
  ok(N.some(u=>u.target||u.hitAt!=null)&&S.every(u=>!u.target)&&far(S,s0)<1.5,'squad north under attack: squad south stays put ('+far(S,s0).toFixed(1)+' tiles)'); for(const d of b) d.dead=true; step(12);
  const n1=N.map(at); for(const u of S){ u.hitAt=G.time; } const d=makeUnit('drone','swarm',S[0].x,S[0].y+3*TILE); d.hp=d.maxHp=1e6; for(const u of S) u.hitBy=d; step(3); ok(N.every(u=>u.target!==d),'squad south under attack: squad north stays put'); ok(S.some(u=>u.target===d),'(squad south itself fights it)'); d.dead=true;
  const e=makeUnit('drone','swarm',44.5*TILE,37.5*TILE); e.hp=e.maxHp=1e6; e.role='brood'; e.post={x:e.x,y:e.y}; step(3); ok(S.some(u=>u.target===e),'brood that strays south of squad north is seen by squad south'); e.dead=true;
  const gun=G.ents.find(b=>!b.dead&&b.type==='sentry'); ok(gun&&gun.built&&gun.ty<32&&gun.graftSq==='north','a Sentry Gun at the tunnel mouth');
  const m=N.find(u=>u.def.heal); ok(m.ownSquad&&S.find(u=>u.def.heal).ownSquad,'each Medic looks after his own squad');
'''+TAIL
SAVE=HEAD+'''
  step(1); calm(); safe(); home(3); step(1); const ra=V.raidAt; ok(saveGame(),'saved'); const f=V.fed; loadGame(); ok(__hc.G.vars.fed===f&&__hc.G.vars.seedPhase&&!!graftSeedling()&&__hc.G.vars.raidAt===ra,'loaded in the Seedling phase'); for(let i=0;i<60;i++) __hc.update(1/30); ok(!__hc.G.over,'and it goes on');
  const s=JSON.parse(localStorage.getItem(SAVE_KEY)); delete s.rev; localStorage.setItem(SAVE_KEY,JSON.stringify(s)); loadGame(); for(let i=0;i<60;i++) __hc.update(1/30); ok(__hc.G.time<5&&!__hc.G.vars.seedPhase&&!__hc.G.over&&__hc.G.ents.filter(e=>!e.dead&&e.mine).length===7,'a save from before the rebuild: the mission starts again');
'''+TAIL
RELAY='''()=>{ const G=__hc.G, V=G.vars, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); }; try{
  GRAFT_SEED.bodies=99; for(const u of G.ents) if(u.mine||isGrazer(u)) u.dead=true; step(1); for(const u of G.ents) if(u.mine) u.dead=true; const r=graftRelay(); ok(!!r&&r.clickOnly&&r.ty<12,'a Relay Tower in the north cavern ('+(r&&r.tx)+','+(r&&r.ty)+')');
  ok(graftGarrison().length===18&&G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='tunnel').length===3,'eighteen in the garrison, three in the tunnel');
  ok(!!G.ents.find(e=>!e.dead&&e.type==='lz'),'a Landing Zone at the station');
  for(const k of GRAFT_SQ){ const q=graftSquad(k), f=q[0].formation, p=graftSpot(k), c=t=>q.filter(u=>u.type===t).length, m=q.find(u=>u.def.heal), xs=q.map(u=>u.x), ft=q.filter(u=>!u.def.heal);
    ok(q.length===9&&c('trooper')===6&&c('gunner')===2&&c('medic')===1,k+': 6 Troopers, 2 Gunners, 1 Medic'); ok(f.shape===(k==='north'?'line':'wedge')&&q.every(u=>u.formation===f&&Math.hypot(u.x-p.x,u.y-p.y)<5*TILE),k+': '+f.shape+' on its spot');
    if(k==='north') ok(Math.max(...ft.map(u=>u.y))-Math.min(...ft.map(u=>u.y))<TILE&&m.y>ft[0].y,'a straight line facing the tunnel, the Medic behind it'); else { const top=ft.reduce((a,u)=>u.y<a.y?u:a); ok(ft.filter(u=>Math.abs(u.x-top.x)>2*TILE).every(u=>u.y>top.y+TILE),'the point of the V to the north'); const L=ft.filter(u=>u.x<top.x-4).length, R=ft.filter(u=>u.x>top.x+4).length, gap=Math.min(...q.flatMap((u,i)=>q.slice(i+1).map(v=>dist(u,v))))/TILE; ok(Math.abs(L-R)<=1&&gap>0.8,'the whole V fits: '+L+' left, '+R+' right, '+gap.toFixed(2)+' tiles apart'); } ok(q.every(u=>walkableT(Math.floor(u.x/TILE),Math.floor(u.y/TILE))),k+': all on free ground'); }
  /* the brood leaves the tower alone until you send it */
  const ds=[]; for(let i=0;i<3;i++){ const d=makeUnit('drone','swarm',r.x+30+i*10,r.y+40); d.role='brood'; d.mine=true; d.post={x:d.x,y:d.y}; ds.push(d); }
  const hp0=r.hp; step(6); ok(r.hp===hp0&&!ds.some(d=>d.target===r),'brood next to the tower leaves it alone');
  { const far=[]; for(let i=0;i<4;i++){ const d=makeUnit('crawler','swarm',r.x-3*TILE+i*12,r.y+3*TILE); d.role='wave'; d.mine=true; far.push(d); }
    const d0=far.map(d=>dist(d,r)); step(8); ok(far.every((d,i)=>d.target!==r&&!(d.order&&Math.hypot(d.order.x-r.x,d.order.y-r.y)<Math.min(4*TILE,d0[i]-TILE))),'brood out hunting does not go and gather at the tower (your own attackers with nothing left in sight wait where they are, Nov 2026) '+JSON.stringify(far.map((d,i)=>[Math.round(d0[i]/TILE),Math.round(dist(d,r)/TILE),d.order&&d.order.type,d.order&&Math.round(d.order.x/TILE),d.order&&Math.round(d.order.y/TILE),d.target&&d.target.type]))); for(const d of far) d.dead=true; }
  selectEntities(ds,false); swarmRight(r.x,r.y); step(3); ok(r.hp<hp0,'right-clicked: they tear at it ('+Math.round(r.hp)+'/'+Math.round(hp0)+')');
  for(const d of ds) d.dead=true;
  /* the tower is hurt: a repair team with an Engineer */
  step(1); const lz=G.ents.find(e=>e.type==='lz'); ok(lz.flight&&lz.flight.cargo.includes('engineer')&&lz.flight.cargo.length===4,'the tower is hurt: an Engineer and three Troopers are on their way ('+(lz.flight&&lz.flight.cargo)+')');
  { const s1=ptWorld('1'); let inCamp=null, outCamp=null;
    for(let i=0;i<30*(GRAFT_CORPS.call+60);i++){ __hc.update(1/30); const tm=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='repair'); if(!tm.length) continue;
      for(const u of tm){ const d=Math.hypot(u.x-s1.x,u.y-s1.y)/TILE; if(d<GRAFT_CORPS.campR-1&&inCamp==null) inCamp=!!u.invuln; if(d>GRAFT_CORPS.campR+1&&outCamp==null) outCamp=!!u.invuln; }
      if(inCamp!=null&&outCamp!=null) break; }
    ok(inCamp===true&&outCamp===false,'the repair team is shielded in the camp ('+inCamp+') and can be hurt once out of it ('+outCamp+')'); }
  for(let i=0;i<30*(GRAFT_CORPS.call+120)&&!(r.hp>=r.maxHp);i++) __hc.update(1/30);
  const rt=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='repair'); ok(rt.length===4&&rt.some(e=>e.type==='engineer'),'the repair team is down ('+rt.map(e=>e.type)+')');
  ok(r.hp>=r.maxHp&&rt.every(e=>dist(e,r)<12*TILE),'they walked to the tower and mended it ('+Math.round(r.hp)+'/'+r.maxHp+')');
  /* the garrison loses two: not enough for a ship; four: a ship brings them back, shielded */
  let tr=graftGarrison().filter(u=>u.type==='trooper'&&!u.invuln).slice(0,2); for(const u of tr) kill(u,null); step(2);
  ok(!lz.flight,'two lost: no ship yet (never in ones and twos)');
  tr=graftGarrison().filter(u=>u.type==='trooper'&&!u.invuln).slice(0,2); for(const u of tr) kill(u,null); step(1);
  ok(lz.flight&&lz.flight.cargo.length===4,'four lost: a ship with four is on its way');
  const before=new Set(G.ents); for(let i=0;i<30*(GRAFT_CORPS.call+25)&&graftGarrison().length<18;i++) __hc.update(1/30); step(1);
  const nw=graftGarrison().filter(u=>!before.has(u)); ok(graftGarrison().length===18&&nw.length===4,'they land and join the garrison ('+graftGarrison().length+')');
  step(15); ok(GRAFT_SQ.every(k=>graftSquad(k).length===9&&graftSquad(k).every(u=>u.formation&&u.formation.graft===k)),'the replacements take their place in the squad that missed them');
  { const u=nw[0], h=u.hp; damage(u,50,null); ok(u.invuln&&u.hp===h,'off the ship: they cannot be hurt'); step(GRAFT_CORPS.safe+1); damage(u,10,null); ok(!u.invuln&&u.hp<h,'after '+GRAFT_CORPS.safe+' s they can'); }
  /* a dead patrol: a search party, not part of the garrison (case SEARCH); switched off here */
  V.searchNeed=0; V.seedPhase=true;
  for(const u of G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='tunnel')) kill(u,null); step(2); ok(G.ents.filter(e=>e.type==='lz'&&e.flight).length===0,'once the Seedling is out the tunnel patrol is not replaced');
  /* the tower falls: no more ships */
  kill(r,null); step(1); ok(V.cut&&G.objectives.find(o=>o.id==='relay').state==='done','the tower is down: objective done');
  kill(graftGarrison()[0],null); step(3); ok(!G.ents.some(e=>e.type==='lz'&&e.flight),'no tower: no ship for the next loss');
  }catch(e){ out.push('FAIL error '+e.message+' '+e.stack.split('\\n')[1]); } return out.join('\\n'); }'''
# the tower falls while a repair team lives: they go to the pad all the same and build it again (late Dec 2026)
REBUILD=HEAD+'''
  step(1); calm(); V.searchAt=1e9; V.seedPhase=true; for(const u of G.ents) if(u.mine) u.dead=true; for(const u of corps()) if(u.graftPost==='tunnel') u.dead=true; for(const h of hives()) h.cfg.guardMax=0; const r=graftRelay(), pad=graftPad(), at={x:(pad.x+1)*TILE,y:(pad.y+1)*TILE};
  ok(Math.hypot(r.x-at.x,r.y-at.y)<2,'the pad is where the tower stands'); damage(r,50,null); step(2); kill(r,null); step(1); ok(V.cut&&obj('relay').state==='done','torn down while the team is in the air');
  for(let i=0;i<30*60&&graftTeam().length<4;i++) __hc.update(1/30); ok(graftTeam().length===4,'the team lands');
  { const W=GRAFT_CORPS.teamWait, w={x:(W.x+.5)*TILE,y:(W.y+.5)*TILE}, bl=[]; for(let i=0;i<6;i++){ const d=makeUnit('drone','swarm',(43+i%3)*TILE,(12+(i>>1))*TILE); d.role='brood'; d.mine=true; d.post={x:d.x,y:d.y}; bl.push(d); } step(25);
    ok(graftTeam().length===4&&graftTeam().every(u=>dist(u,w)<4*TILE),'the Brood holds the tunnel: they wait on their own spot in the east'); ok(GRAFT_SQ.every(k=>Math.hypot(graftSpot(k).x-w.x,graftSpot(k).y-w.y)>12*TILE),'far from both squads'); for(const d of bl) d.dead=true; }
  const guard=makeUnit('drone','swarm',at.x+2*TILE,at.y+2*TILE); guard.role='brood'; guard.mine=true; guard.hidden=false; guard.invuln=true; guard.post={x:guard.x,y:guard.y}; const T=graftTeam(); for(let i=0;i<30*90&&!T.some(u=>dist(u,at)<7*TILE);i++) __hc.update(1/30);
  ok(T.some(u=>dist(u,at)<7*TILE),'they walk to the pad, not to the station'); step(3); ok(!graftSite(),'Brood at the pad: no building'); guard.dead=true;
  for(let i=0;i<30*90&&!graftSite()&&!graftRelay();i++) __hc.update(1/30); ok(!!graftSite()&&V.cut,'the Engineer starts on a new tower, no ships yet'); ok(graftSite()&&graftSite().clickOnly,'the Brood leaves it alone until you send it');
  for(let i=0;i<30*60&&!graftRelay();i++) __hc.update(1/30); step(1); ok(!!graftRelay()&&!V.cut&&obj('relay').state==='active'&&!obj('relay').gone,'it stands: the ships come back and the objective is open again');
  ok(graftTeam().every(u=>dist(u,at)<9*TILE)&&graftGarrison().length===18,'the team stays there, the garrison is eighteen');
  /* it can be torn down again, with A too, while the fallen of the team lie round it (they used to walk off with the bodies) */
  { for(const u of T) kill(u,null); G.devReveal=true; computeFog(); const nr=graftRelay(), ds=[]; ok(G.ents.some(e=>!e.dead&&e.kind==='body'),'the fallen lie by the tower'); for(let i=0;i<8;i++){ const d=makeUnit('drone','swarm',at.x-(5+i%4)*TILE,at.y+(4+(i>>2))*TILE); d.role='brood'; d.mine=true; d.post={x:d.x,y:d.y}; ds.push(d); }
    selectEntities(ds,false); sendWave(nr.x,nr.y,false); for(let i=0;i<30*40&&!nr.dead;i++) __hc.update(1/30); ok(nr.dead,'A on the rebuilt tower: it goes down ('+Math.round(nr.hp)+' health left)');
    step(3); ok(ds.some(d=>d.claim||d.haul)||G.ents.some(e=>e.kind==='body'&&(e.home||e.carrier)),'then they fetch the fallen'); for(const d of ds) d.dead=true; }
  step(20); ok(V.cut&&!graftSite()&&obj('relay').state==='done','torn down again with nobody to build it: it stays down');
'''+TAIL
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
    for nm,js in (('start',START),('feed',FEED),('lose',LOSE),('lose2',LOSE2),('last',LAST),('apart',APART),('search',SEARCH),('raid',RAID),('save',SAVE),('relay',RELAY),('rebuild',REBUILD)):
        pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
        pg.evaluate(JS_START); pg.wait_for_timeout(50); r=pg.evaluate(js); print('--',nm); print(r); res.append(r)
    b.close()
r='\n'.join(res); print(errs); print('ALL OK' if 'FAIL' not in r and not errs else 'FAILED')
