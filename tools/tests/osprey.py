# The Osprey crew as the enemy in the Lunar Corps campaign (Nov 2026): Night Shift (Kill Order and The Matron's Seed were cut: 9 missions).
# The crew never dies: they break off below OSPREY.breakAt and run for a way out. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
HEAD='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ const G=__hc.G; for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); },
  osp=()=>__hc.G.ents.filter(e=>!e.dead&&e.osprey), dust=()=>__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'),
  tp=(u,x,y)=>{ u.x=(x+.5)*TILE; u.y=(y+.5)*TILE; u.path=null; u.order=null; u.target=null; u.home={x:u.x,y:u.y}; },
  calm=()=>{ for(const e of __hc.G.ents) if(e.faction==='swarm') e.invuln=true; },
  hives=()=>__hc.G.ents.filter(e=>!e.dead&&e.type==='hive'),
  obj=id=>(__hc.G.objectives.find(o=>o.id===id)||{}).state,
  start=id=>{ __hc.startMission(MISSIONS.find(m=>m.id===id)); return __hc.G; }; try{ '''
TAIL=''' }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
CASES=[
('campaign order','''const ids=MISSIONS.map(m=>m.id); ok(ids.length===9,'nine Corps missions');
  ok(ids[4]==='night-shift'&&ids[7]==='brood-mother'&&ids[8]==='high-ground'&&!ids.includes('mothers-heart')&&!ids.includes('kill-order'),'Night Shift 5, Matron 8, High Ground 9, no Kill Order');
  for(const m of MISSIONS) recordWin(m.id,'normal',500,false); ok(rogueUnlocked(),'all nine won: Rogue open');
  const P=ui.progress; for(const id of ['night-shift']) delete (P.results||P)[id]; ok(rogueUnlocked(),'the eight old ones won before Nov 2026: Rogue stays open');
  for(const id of ['brood-mother']) delete (P.results||P)[id]; ok(!rogueUnlocked()||devUnlock,'one old one missing and the new ones not won: locked'); for(const m of MISSIONS) recordWin(m.id,'normal',500,false);'''),
('the crew: truce, breaking off, never dying','''const G=start('night-shift'); step(0.5); calm(); G.api.ospreyHeal(false); const u=G.api.osprey('trooper',{x:20,y:30},1)[0]; G.api.ospreyExits([{x:2,y:35}]);
  ok(u.sprite==='crew_trooper'&&u.faction==='osprey','crew kit, faction osprey'); ok(u.maxHp>UNITS.trooper.hp*1.2,'tougher than a trooper ('+Math.round(u.maxHp)+')');
  const d=makeUnit('drone','swarm',u.x+30,u.y); ok(!validTarget(d,u)&&!validTarget(u,d),'the Swarm and the crew leave each other alone'); d.dead=true;
  const s=dust()[0]; tp(s,21,30); step(0.4); ok(validTarget(s,u),'Dust may shoot them'); const xp=s.vet.xp; damage(u,u.maxHp*0.5,s); ok(!u.ospBroke,'half health: still fighting');
  damage(u,1e8,s); ok(!u.dead&&u.ospBroke&&u.invuln,'a killing blow: he breaks off instead, out of reach'); ok(s.vet.xp>xp,'XP for breaking him off'); ok(!validTarget(s,u),'nobody can target him any more');
  const x0=Math.hypot(u.x-G.api.where({x:2,y:35}).x,u.y-G.api.where({x:2,y:35}).y); step(3); ok(Math.hypot(u.x-G.api.where({x:2,y:35}).x,u.y-G.api.where({x:2,y:35}).y)<x0,'he runs for the way out');
  step(OSPREY.vanish); ok(u.dead&&G.osprey.gone>=1,'and is gone'); ok(!G.ents.some(e=>e.kind==='body'&&e.faction==='osprey'),'no body left behind');
  for(const x of dust()) x.quiet=true; const c=G.api.osprey('trooper',{x:20,y:30},1)[0]; c.quiet=true; c.hp=c.maxHp*0.5; G.creep[30*G.map.w+20]=1; step(2); ok(c.hp>c.maxHp*0.5,'the creep heals them');'''),
('night shift: the raid','''const G=start('night-shift'); step(1); const J=G.mission.job, W=G.api.where; ok(G.ents.filter(e=>!e.dead&&e.type==='medtent').length===3&&G.vars.term,'three tents and a terminal'); ok(G.vars.cases.length===3,'three cases of stabilizer');
  ok(G.timer&&G.timer.label==='Dawn'&&Math.round(G.timer.end-G.time)>=J.nsHold-2,'hold until dawn: '+J.nsHold+' s'); ok(G.mission.dark,'a night mission'); ok(G.ents.some(e=>!e.dead&&e.type==='lz'),'a Landing Zone for replacements');
  ok(osp().length===0,'quiet at first'); calm(); for(const s of dust()){ s.invuln=true; s.quiet=true; } step(J.nsArrive); ok(osp().length===4,'four raiders from the south-west'); ok(G.msgLog.some(m=>m.who==='Kappa medical'),'Kappa medical sees them');
  const q=osp()[0].ospSquad; ok(q&&osp().every(u=>u.ospSquad===q)&&osp()[0].type==='pyro','one squad, the Pyro at the tip'); step(4); const L=q.members[0]; const sp=q.members.slice(1).map(u=>Math.hypot(u.x-L.x,u.y-L.y)/TILE); ok(sp.every(d=>d<4),'they march together ('+sp.map(d=>d.toFixed(1)).join(', ')+' tiles from the tip)');
  step(J.nsSneak); ok(osp().length===7&&G.vars.doc,'and three out of the old shaft: seven');
  for(const s of dust()) s.quiet=true; const doc=G.vars.doc; doc.invuln=true; tp(doc,20,19); step(3); ok(G.vars.dl>0.02,'their Medic at the terminal: the download runs ('+Math.round(G.vars.dl*100)+'%)'); doc.invuln=false; damage(doc,1e8,dust()[0]); const dl0=G.vars.dl; step(2); ok(G.vars.dl===dl0&&!G.vars.docGo,'she breaks off: the download stops and keeps its place');
  const c=G.vars.cases[0], g1=osp().find(u=>u.type==='trooper'&&!u.ospCapt); g1.invuln=true; g1.quiet=true; tp(g1,Math.floor(c.x/TILE),Math.floor(c.y/TILE)); step(J.nsGrab+1); ok(c.dead&&obj('stab')==='failed','a case is taken: optional failed '+JSON.stringify({dead:g1.dead,broke:g1.ospBroke,d:Math.hypot(g1.x-c.x,g1.y-c.y)/TILE,grab:c.grab,order:g1.order&&g1.order.type,sq:!!g1.ospSquad}));
  g1.invuln=false; const s=dust()[0]; damage(g1,1e8,s); ok(g1.ospBroke&&g1.invuln&&g1.ospViaShaft&&!g1.ospHeal,'broken: he runs for a shaft, out of reach, never to a hive (Dec 2026)');
  const sh=ospreyShafts(); ok(sh.some(p=>Math.hypot(p.x-g1.ospTo.x,p.y-g1.ospTo.y)<1),'his goal is one of the shafts ('+sh.length+': the two old ones and the mine shafts behind the hives)'); ok(!g1.dead,'he does not vanish');
  g1.x=g1.ospTo.x; g1.y=g1.ospTo.y; g1.path=null; step(1); ok(g1.ospTunnel&&g1.ospMend&&g1.invuln,'down the shaft: out of sight and out of reach'); const hp0=g1.hp; step(3); ok(g1.hp>hp0,'he heals underground'); ok(G.msgLog.some(m=>/down the shaft/.test(m.text||m.txt||'')),'Kessler says where he went');
  step(g1.maxHp/OSPREY.hiveHeal+1); ok(!g1.ospBroke&&g1.ospWait&&g1.ospReady&&g1.ospTunnel&&g1.invuln,'healed: he waits down there for the next push'); ok(!osp().some(u=>u.ospBroke&&!u.ospTunnel&&ospreyHives().some(h=>Math.hypot(h.x-u.x,u.y-h.y)<4*TILE)),'nobody stands healing at a hive');
  G.vars.push=0; G.vars.came=G.time-J.nsFirst-0.5; const sw0=G.ents.filter(e=>!e.dead&&e.faction==='swarm'&&e.role==='wave').length; step(1); ok(G.vars.push===1&&g1.ospTunnel&&g1.ospUp&&g1.invuln&&!g1.ospWait,'the next push: from the shaft through the tunnels, out of reach');
  const wv=G.ents.filter(e=>!e.dead&&e.faction==='swarm'&&e.role==='wave'); ok(wv.length>sw0&&wv.some(e=>e.type==='spitter'),'a Swarm wave with Spitters'); const swst=W(NS_SIDES[NS_PAIRS.find(p=>p[0]===G.vars.side&&wv.some(e=>Math.hypot(e.x-W(NS_SIDES[p[1]].stage).x,e.y-W(NS_SIDES[p[1]].stage).y)<5*TILE))?.[1]||'x']?.stage||{x:-99,y:-99});
  ok(swst.x>0,'out of the ground at another side than the raiders');
  const side=NS_SIDES[G.vars.side], st=W(side.stage); step(J.nsUnder+1); ok(!g1.ospTunnel&&Math.hypot(g1.x-st.x,g1.y-st.y)<5*TILE,'up again at the '+side.name+' side'); ok(g1.ospSquad&&Math.abs(g1.ospSquad.goal.x-W(side.hit).x)<TILE,'and as a squad onto the hospital from there');
  const sides=new Set([G.vars.side]); let prev=G.vars.side, same=false; for(let k=0;k<8;k++){ G.vars.came=G.time-J.nsFirst-G.vars.push*J.nsEvery-0.1; step(0.5); if(G.vars.side===prev) same=true; prev=G.vars.side; sides.add(G.vars.side); }
  ok(!same&&sides.size>=3,'never twice the same side in a row, '+sides.size+' sides in 9 pushes'); ok(G.ents.some(e=>!e.dead&&e.type==='brute'&&e.role==='wave'),'a Brute from push '+J.nsBrute+' on');
  const cap=G.api.osprey('trooper',{x:30,y:20},1,{capt:true})[0]; cap.quiet=true; const tr=dust().slice(0,3); tr.forEach((d,k)=>tp(d,27,20+(k%2))); G.shots.length=0; let thrown=false; for(let k=0;k<6&&!thrown;k++){ step(0.25); thrown=G.shots.some(x=>x.k==='grenade'&&x.src===cap); } ok(thrown,'their Captain throws a grenade at three soldiers bunched up');
  ok(hives().every(h=>h.maxHp>=BUILDINGS.hive.hp*8*(G.diff.hiveHp||1)-1),'the hives are tough, as in Hold Kappa (hiveHp 8)');
  const g2=osp().find(u=>u!==doc&&u!==g1); for(const x of hives()){ x.invuln=false; kill(x,null); } step(1); ok(G.ents.some(e=>!e.dead&&e.type==='shaft'&&e.heir),'a burnt hive: the mine shaft behind it takes over');
  damage(g2,1e8,s); ok(g2.ospBroke&&g2.ospViaShaft&&!g2.ospHeal,'no hive left: he still heals down a shaft'); step(OSPREY.vanish+1); ok(!g2.dead&&g2.ospTunnel,'and is not gone');
  G.timer.end=G.time+0.2; step(1); ok(G.over&&G.over.win&&obj('dawn')==='done','dawn: won'); ok(obj('records')==='done','the files kept'); ok(osp().every(u=>u.ospBroke&&u.ospOut),'they all pull out'); ok(/Containment Order 9/.test(G.over.text),'the end tells who they were');'''),
('night shift: never through the camp','''const G=start('night-shift'); step(1); calm(); for(const s of dust()){ s.invuln=true; s.quiet=true; } const W=G.api.where, hc=W({x:20,y:20});
  const u=G.api.osprey('trooper',{x:12,y:27},1)[0]; u.quiet=true; damage(u,1e8,null); ok(u.ospBroke&&u.ospViaShaft&&!u.ospHeal,'south-west of the hospital, the hives behind it: he takes the shaft behind him');
  const ex=W({x:2,y:35}); ok(Math.hypot(u.ospTo.x-ex.x,u.ospTo.y-ex.y)<2*TILE,'the south-west shaft'); let close=99; for(let i=0;i<40&&!u.ospTunnel;i++){ step(0.5); close=Math.min(close,Math.hypot(u.x-hc.x,u.y-hc.y)/TILE); }
  ok(close>7,'never closer than '+close.toFixed(1)+' tiles to the hospital'); ok(u.ospTunnel&&!u.dead,'into the shaft, underground'); step(OSPREY.tunnel+1); ok(u.ospTunnel&&u.ospMend&&!u.ospHeal,'he stays down there, no hive');
  const hp=u.hp; step(3); ok(u.hp>hp,'and heals there'); ok(!u.target,'he does not shoot while he heals');
  const v=G.api.osprey('trooper',{x:40,y:24},1)[0]; v.quiet=true; damage(v,1e8,null); ok(v.ospViaShaft&&!v.ospHeal,'east of the hospital, a hive close by: still to a shaft, not to the hive');
  const w=G.api.osprey('trooper',{x:20,y:21},1)[0]; w.quiet=true; damage(w,1e8,null); const d0=Math.hypot(w.x-hc.x,w.y-hc.y)/TILE; let wmax=d0, back=false; for(let i=0;i<24;i++){ step(0.5); const d=Math.hypot(w.x-hc.x,w.y-hc.y)/TILE; if(d<wmax-1.5) back=true; wmax=Math.max(wmax,d); }
  ok(!back&&wmax>d0+5,'broken in the middle of the hospital: he gets out the shortest way and does not cross back ('+d0.toFixed(1)+' → '+wmax.toFixed(1)+' tiles)');'''),
('the Engineer: charges on your defences','''const G=start('night-shift'); step(1); calm(); for(const s of dust()){ s.invuln=true; s.quiet=true; tp(s,20,20); }
  const sg=makeBuilding('sentry','corps',28,22,true), br=makeBuilding('barricade','corps',33,26,true); sg.quiet=true;
  const e=G.api.osprey('engineer',{x:31,y:24},1)[0]; e.quiet=true; e.invuln=true; step(1); ok(e.demo&&[sg.id,br.id].includes(e.demo.on),'their Engineer goes for the nearest defence');
  const tgt=G.ents.find(x=>x.id===e.demo.on); let set=false; for(let i=0;i<40&&!set;i++){ step(0.25); set=G.osprey.charges.length>0; } ok(set&&G.osprey.charges[0].on===tgt.id,'kneels, and sets a charge');
  ok(G.msgLog.some(m=>/Charge on the/.test(m.text)),'Alert: charge on the '+tgt.def.name); step(OSPREY.demoFuse+0.5); ok(tgt.dead,'it goes off: the '+tgt.def.name+' is gone'); ok(!G.osprey.charges.length,'the charge is spent');
  const other=[sg,br].find(x=>x!==tgt); e.demoAt=0; tp(e,Math.floor(other.x/TILE)+3,Math.floor(other.y/TILE)); step(1); ok(e.demo&&e.demo.on===other.id,'and he goes for the next one'); let k=0; while(e.demo&&!e.demo.t&&k++<40) step(0.25); step(0.5);
  e.quiet=false; e.invuln=false; damage(e,1e8,dust()[0]); step(OSPREY.demoPlant+OSPREY.demoFuse+1); ok(!other.dead&&!G.osprey.charges.length,'break him off while he kneels: no charge'); '''),
('night shift: they get the files','''const G=start('night-shift'); step(1); calm(); for(const s of dust()){ s.invuln=true; s.quiet=true; } step(G.mission.job.nsArrive+G.mission.job.nsSneak+0.5); const doc=G.vars.doc; doc.invuln=true;
  for(let i=0;i<G.mission.job.nsDownload+5&&!G.vars.dlDone;i++){ tp(doc,20,19); step(1); } ok(G.vars.dlDone&&obj('records')==='failed','the download finishes: optional failed');'''),
("mother's blood: she tears free",'''resetRogue(); __hc.startMission(ROGUE_MISSIONS.find(m=>m.id==='rogue-mothers-blood')); const G=__hc.G; step(1); const m=G.vars.mother; m.invuln=false; damage(m,1e8,null); step(1);
  ok(m.dead&&G.vars.heart&&G.vars.heart.heart,'she tears her Seed loose and is gone'); ok(G.msgLog.some(x=>/scream/.test(x.text)),'Varga: something hurt her'); ok(/blood trail/.test(ROGUE_MISSIONS.find(x=>x.id==='rogue-mothers-blood').triggers.map(t=>String(t.do)).join('')),'no dead queen any more');
  ok(/The Matron lived/.test(MISSIONS.find(x=>x.id==='brood-mother').briefing.join(' ')),'Matron: she lived through it');'''),
('save and load, dev panel','''let G=start('night-shift'); step(1); calm(); step(G.mission.job.nsArrive+G.mission.job.nsSneak+1); G.vars.dl=0.3; ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); G=__hc.G; step(0.5);
  ok(osp().length===7&&osp().every(u=>u.truce==='swarm'&&u.sprite==='crew_'+u.type),'the raiders come back as they were'); ok(G.vars.dl>=0.29&&G.vars.term,'and the download'); goMenu('menu');
  for(const k of ['OSPREY|demoPlant','OSPREY|demoFuse','OSPREY|demoDmg','OSPREY|nadeEvery','OSPREY|nadeDmg','M|job.nsUnder','M|job.nsBrute','OSPREY|hiveHeal','OSPREY|healTo','OSPREY|spacing','OSPREY|contact','OSPREY|calm','M|job.nsHold','M|job.nsEvery','OSPREY|breakAt','OSPREY|hp.normal','OSPREY|creepHeal','OSPREY|vanish','M|job.nsDownload']) ok(!!devHelp(k),'dev help: '+k);'''),
('night shift: the Landing Zone on the east pad, replacements walk to the middle of the camp','''const G=start('night-shift'); step(0.5); G.mission.triggers.length=0; for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true;
  const lz=G.ents.find(e=>!e.dead&&e.type==='lz'); ok(Math.floor(lz.x/TILE)===NT_PAD.x&&Math.floor(lz.y/TILE)===NT_PAD.y,'the LZ lies where the relief pad of Needle and Thread lies');
  dust()[0].dead=true; G.salvage=9999; const before=new Set(G.ents.map(e=>e.id)); orderDrop(lz,'trooper'); step(G.mission.landingZone.delay+0.3);
  const u=G.ents.find(e=>!before.has(e.id)&&e.kind==='unit'&&e.faction==='corps'); ok(u&&u.order&&u.order.type==='move','off the ship he walks off at once'); step(8);
  const d=Math.hypot(u.x-20.5*TILE,u.y-20.5*TILE)/TILE; ok(d<1.5,'and stands in the middle of the camp ('+d.toFixed(1)+' tiles)');''')
]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    for name,body in CASES:
        r=pg.evaluate(HEAD+body+TAIL); print('--',name); print(r); res.append(r)
    b.close()
allok=all('FAIL' not in r for r in res) and not errs
print('errors',errs[:5]); print('ALL OK' if allok else 'SOME FAILED')
