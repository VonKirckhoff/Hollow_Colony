# Uplink beacons that can be torn down (Dec 2026, 10b-beacons.js): High Ground (an Engineer sets one up, the Brood tears it down, waves, small groups,
# drops only with a Relay Tower by the Command Post, no Engineer left), Signal in the Dark, Hunted as before, the beams and their Morse, 2D/3D, save/load.
import os
from playwright.sync_api import sync_playwright
SHOT='/tmp/beacons/'; os.makedirs(SHOT,exist_ok=True); errs=[]; ok=True
def check(n,c,v=''):
    global ok; print('OK  ' if c else 'FAIL',n,v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':1280,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter'); J=pg.evaluate
    J("""()=>{ window.T=s=>{ for(let i=0;i<30*s&&!G.over;i++) __hc.update(1/30); };
      window.HG=(clean)=>{ startMission(MISSIONS.find(m=>m.id==='high-ground')); G.paused=true; if(clean){ for(const e of G.ents) if(e.faction==='swarm'&&(e.kind==='unit')) e.dead=true; G.swarm.cfg={...G.swarm.cfg,waves:null,rate:0}; G.swarm.biomass=0; G.api.wave=()=>[]; T(0.1); } return beacons(); }; }""")
    r=J("""()=>{ const bs=HG(true), b=bs[0], tr=G.api.corps().filter(u=>u.type==='trooper').slice(0,3), en=G.api.corps().find(u=>u.def.builder); G.vars.raidAt=1e9;
      const start=bs.map(b=>[b.owned,b.wrecked,G.block[b.ty*G.map.w+b.tx]]); tr.forEach((u,i)=>{ u.x=b.x+60+i*20; u.y=b.y+60; u.order={type:'hold'}; }); T(22); const alone=b.cap;
      en.x=b.x+170; en.y=b.y+90; G.sel=[en]; smartCommand(b.x,b.y); T(6); const part=b.cap; const d=makeUnit('drone','swarm',b.x-90,b.y-20); d.role='guard'; d.hp=d.maxHp=1e6; d.def={...d.def,damage:0}; T(2); const c0=b.cap, st=b.state; T(4); const c1=b.cap; d.dead=true; tr.forEach(u=>u.target=null); T(20);
      return { n:bs.length, start, alone, part, st, held:Math.abs(c1-c0)<0.01, on:b.owned, hp:b.hp===b.maxHp, up:G.api.uplinks() }; }""")
    check('three beacons, off at the start, solid', r['n']==3 and all(s[0] is False and s[2]==2 for s in r['start']),r['start'])
    check('soldiers alone do not set it up', not r['alone'],r['alone'])
    check('an Engineer does, with a right-click; the Brood close by stops him', 0.05<r['part']<0.5 and r['st']=='contested' and r['held'] and r['on'] and r['hp'] and r['up']==1,r)
    r=J("""()=>{ const bs=HG(true), b=bs[0]; beaconOn(b); G.vars.raidAt=1e9; T(0.5); const ds=[0,1,2,3,4].map(i=>{ const d=makeUnit('drone','swarm',b.x+200+i*16,b.y); d.role='wave'; d.order={type:'amove',x:b.x,y:b.y}; return d; }); const dr=makeUnit('spitter','swarm',bs[1].x+60,bs[1].y+60); dr.role='guard'; dr.guardAt={x:dr.x,y:dr.y}; T(6); const hurt=b.hp<b.maxHp; let t=6; while(b.owned&&t<90){ T(1); t++; }
      const r={ hurt, t, owned:b.owned, wrecked:b.wrecked, dead:!!b.dead, off:!deadGen(ds[0],bs[1])===false, spit:dr.target===bs[1] }; ds.forEach(d=>d.dead=true); dr.dead=true; const s0=G.salvage, en=G.api.corps().find(u=>u.def.builder); en.x=b.x+70; en.y=b.y+60; en.home={x:en.x,y:en.y}; en.order=null; G.ents.forEach(e=>{ if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; }); const Q=s=>{ for(let i=0;i<s;i++){ for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; T(1); } }; Q(32); r.again=b.owned&&!b.wrecked; r.free=G.salvage>=s0;
      b.hp=b.maxHp*0.5; Q(20); r.mended=b.hp>b.maxHp*0.9; return r; }""")
    check('the Brood tears it down (a wreck, never gone)', r['hurt'] and not r['owned'] and r['wrecked'] and not r['dead'] and r['t']<60,r)
    check('a beacon that is off is left alone', r['off'] and not r['spit'])
    check('an Engineer near sets it up again by himself, free, and mends a hurt one', r['again'] and r['free'] and r['mended'],r)
    r=J("""()=>{ HG(true); const lz=G.ents.find(e=>e.type==='lz'&&!e.noOrders); T(1); G.mends.tanks='done'; G.salvage=1000; orderDrop(lz,'trooper'); const no=!lz.flight&&G.salvage===1000; const far=makeBuilding('relay','corps',19,18,true); orderDrop(lz,'trooper'); const no2=!lz.flight; G.sel=[lz]; const off=cmdButtons().filter(c=>c.row==='Dropship').every(c=>c.off);
      const tw=makeBuilding('relay','corps',HG_PADS[1].x,HG_PADS[1].y,true); G.ents.filter(e=>e.def&&e.def.builder).forEach(e=>e.dead=true); T(1); orderDrop(lz,'trooper'); const yes=!!lz.flight, done=G.api.isDone('relay'); kill(tw); T(1); const lost=!dropSignal(lz), mk=G.markers.filter(m=>m.id.startsWith('pad')).length; const n=G.api.corps().length; T(30); return { pads:HG_PADS.every(p=>G.map.sites.some(s=>s.x===p.x&&s.y===p.y)), no, no2, off, yes, done, lost, mk, landed:G.api.corps().length>n }; }""")
    check('drops need a Relay Tower on a pad by the Command Post, no Engineer to order', r and all(r[k] for k in ('pads','no','no2','off','yes','done','lost','landed')) and r['mk']==2,r)
    r=J("""()=>{ HG(true); T(1); const lz=G.ents.find(e=>e.type==='lz'&&!e.noOrders), t=hgTanks(), site=G.ents.find(e=>!e.dead&&e.type==='mendsite'), ch=()=>G.map.tiles[t.y*G.map.w+t.x]; G.salvage=1000; makeBuilding('relay','corps',HG_PADS[0].x,HG_PADS[0].y,true); T(1); orderDrop(lz,'trooper'); const no=!lz.flight, why=dropWhy(lz), torn=ch()==='U', shown=G.objectives.some(o=>o.id==='tanks')&&G.markers.some(m=>m.id==='tanks');
      T(8); const alone=site.hp===0; const en=G.api.corps().find(u=>u.def.builder); G.sel=[en]; smartCommand(site.x,site.y); let s=0; while(!site.dead&&s<60){ T(1); s++; } T(1); orderDrop(lz,'trooper');
      const r={ no, why:/gas/.test(why), torn, shown, alone, whole:ch()==='G', done:G.api.isDone('tanks'), yes:!!lz.flight, s }; HG(true); r.again=G.map.tiles[t.y*G.map.w+t.x]==='U'; return r; }""")
    check('drops also wait for the gas tanks: an Engineer walks there and mends them on your order, a new game starts torn', all(r.values()),r)
    r=J("""()=>{ HG(true); for(const e of G.ents) if(e.def&&e.def.builder) e.dead=true; G.salvage=10; G.time=40; T(1); return [G.salvage, G.msgs?1:1, hgEngineer()]; }""")
    check('no Engineer and no salvage: the Command Post scrapes one together', r[0]>=60 and r[2] is False,r)
    r=J("""()=>{ const bs=HG(false); G.vars.raidAt=0; beaconOn(bs[0]); bs[0].invuln=true; T(1); const w0=G.vars.raidAt>0; T(130); const raid=G.vars.raidN||0; const bs2=HG(false); bs2.forEach(b=>{ beaconOn(b); b.invuln=true; }); T(240); return { w0, raid, waves:G.vars.w, guards:swarmCount()-roamCount() }; }""")
    check('small groups before the upload, a steady row of waves during it', r['w0'] and r['raid']>=1 and r['waves']>=5,r)
    r=J("""()=>{ const bs=HG(true); bs.forEach(beaconOn); T(10); const a=G.vars.upload; bs[2].hp=0.5; T(0.1); const off=!bs[2].owned; T(5); const s=G.vars.upload; T(3); const s2=G.vars.upload; beaconOn(bs[2]); T(5); return { a, off, stall:s===s2&&s>=a, on:G.vars.upload>s2 }; }""")
    check('the upload waits for a torn-down beacon and goes on after it, nothing lost', r['off'] and r['stall'] and r['on'],r)
    # Morse and the beams
    r=J("""()=>{ const M=morseOf('SOS',5), bits=[...M.bits].map(v=>v?1:0).join(''); const bs=HG(true); beaconOn(bs[0]); beaconOn(bs[1]); T(2); const two=netPlan().segs.map(s=>netFade(s.id)>0.9?s.id:0).filter(Boolean); beaconOn(bs[2]); T(3); const all=netPlan().segs.filter(s=>netFade(s.id)>0.9).length;
      const heard=[], p0=SFX.play; SFX.play=(n,...a)=>{ if(/^morse/.test(n)) heard.push(n==='morseDah'?'-':'.'); else p0(n,...a); }; G.netAt=G.time; NET.t=-1; T(24); SFX.play=p0; bs[1].hp=0.5; T(2); return { bits, two, all, heard:heard.join(''), down:netPlan().segs.filter(s=>netFade(s.id)>0).map(s=>s.id) }; }""")
    check('Morse: SOS in dots and dashes', r['bits'].startswith('101010001110111011100010101'),r['bits'])
    check('two beacons: one beam; three: all joined, the middle and the sky', r['two']==['0-1'] and r['all']==7,r)
    check('the message sounds out', r['heard'].startswith('.'+'.-'+'.-.'+'-'+'....'),r['heard'])
    check('a beacon torn down takes its beams along', r['down']==['0-2'],r['down'])
    check('help for every number in the dev panel', J("()=>[['BEACON',BEACON],['UPLINK_FX',UPLINK_FX],['HIGH_GROUND',HIGH_GROUND]].every(([k,o])=>DEV_ROOTS[k]===o&&Object.keys(o).every(q=>DEV_HELP[k+'|'+q]))"))
    # repairStay: with the whole squad selected only the Engineers go
    r=J("""()=>{ HG(true); T(6); const site=G.ents.find(e=>!e.dead&&e.type==='mendsite'), all=G.api.corps(); const at=all.map(u=>[u.x,u.y]); G.sel=all.slice(); smartCommand(site.x,site.y); T(4);
      const eng=all.filter(u=>u.def.builder), rest=all.filter(u=>!u.def.builder); return { flag:!!G.mission.repairStay, eng:eng.every(u=>u.order&&u.order.type==='repair'), rest:rest.every(u=>Math.hypot(u.x-at[all.indexOf(u)][0],u.y-at[all.indexOf(u)][1])<TILE) }; }""")
    check('a repair ordered with the whole squad sends only the Engineers', all(r.values()),r)
    # the dev panel's button
    r=J("""()=>{ const bs=HG(false), press=()=>document.querySelector('#dev [data-dv="beacons"]'); devToggle(true); dev.tab='live'; devRender(); const b=press(); bs[1].wrecked=true; const n0=roamCount(); b.click(); T(20); const up=bs.every(b=>b.owned&&!b.wrecked), sends=netFade('up')>0.9&&G.netAt!=null&&G.vars.phase2, calm=roamCount()<=n0;
      startMission(MISSIONS.find(m=>m.id==='hold-kappa')); G.paused=true; devToggle(true); devRender(); const none=!press(); devToggle(false); return { up, sends, calm, none }; }""")
    check('dev panel: All beacons online starts the transmission, only where there are beacons', all(r.values()),r)
    # Signal in the Dark and Hunted
    r=J("""()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-signal')); G.paused=true; T(1); const bs=beacons(), on=bs.length===3&&bs.every(b=>b.owned), eng=G.api.corps().find(u=>u.def.builder); const u=G.api.corps().filter(u=>dist(u,bs[0])<8*TILE); G.ents.filter(e=>e.type==='sentry'&&dist(e,bs[0])<6*TILE).concat(u).forEach(e=>e.dead=true); T(0.1);
      const ds=[0,1,2,3,4].map(i=>makeUnit('drone','swarm',bs[0].x+80+i*14,bs[0].y+60)); ds.forEach(d=>{ d.role='brood'; d.mine=true; }); G.sel=ds; swarmRight(bs[0].x,bs[0].y); let t=0; while(bs[0].owned&&t<90){ T(1); t++; } const down=!bs[0].owned, txt=G.objectives[0].text; ds.forEach(d=>d.dead=true); let k=0; while(!bs[0].owned&&k<150){ T(1); k++; } const back=bs[0].owned; G.sel=[];
      bs.forEach(b=>{ b.hp=0.5; }); for(const e of G.api.corps()) e.dead=true; G.ents.filter(e=>e.type==='sentry').forEach(e=>e.dead=true); T(64); return { on, eng:!!eng, t, down, txt, k, back, win:!!(G.over&&G.over.win) }; }""")
    check('Signal in the Dark: your brood tears one down, their Engineer raises it again, three silent for a minute wins', all(r[k] for k in ('on','eng','down','back','win')) and '1/3' in r['txt'],r)
    r=J("()=>{ startMission(ROGUE_MISSIONS.find(m=>m.id==='rogue-hunted')); G.paused=true; T(1); return [beacons().length, G.ents.filter(e=>e.type==='uplink').length]; }")
    check('Hunted keeps the old capture points', r==[0,3],r)
    # save and load
    r=J("""()=>{ const bs=HG(true); bs.forEach(beaconOn); T(8); bs[1].hp=0.5; T(1); bs[0].hp=300; const s=JSON.parse(JSON.stringify(encodeGame())); const d=decodeGame(s), q=d.ents.filter(e=>e.type==='beacon'); return q.map(b=>[b.owned,!!b.wrecked,Math.round(b.hp),b.def===BUILDINGS.beacon]); }""")
    check('save and load', r==[[True,False,300,True],[False,True,1,True],[True,False,600,True]],r)
    # pictures
    def look(n,js): J(js); pg.wait_for_timeout(900); pg.screenshot(path=SHOT+n+'.png')
    pg.evaluate("()=>{ lightSet.shots=false; applyLight(); }")
    J("()=>{ const bs=HG(true); window.B=bs; G.devReveal=true; bs.forEach(beaconOn); T(6); bs[0].cap=1; }")
    look('2d_beacon',"()=>centerOn(B[2].x,B[2].y-60)"); look('2d_mid',"()=>{ const m=netPlan().mid; centerOn(m.x,m.y-60); }")
    look('2d_wreck',"()=>{ B[2].hp=0.5; T(3); centerOn(B[2].x,B[2].y); }"); J("()=>{ beaconOn(B[2]); T(6); }")
    pg.keyboard.press('F3'); pg.wait_for_timeout(2500); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
    look('3d_beacon',"()=>centerOn(B[2].x,B[2].y-60)"); look('3d_mid',"()=>{ const m=netPlan().mid; centerOn(m.x,m.y); }")
    r=J("()=>({ net:!!V3.net, ms:V3.net&&V3.net.ms.filter(m=>m.visible).length, prog:V3.r.info.programs.filter(p=>p.diagnostics).length })"); check('3D: the beams stand', r['net'] and r['ms']==21 and r['prog']==0,r)
    look('3d_low',"()=>{ centerOn(B[2].x,B[2].y-100); VIEW3D.pitch=VIEW3D.minPitch; }")
    look('3d_wreck',"()=>{ B[2].hp=0.5; T(3); centerOn(B[2].x,B[2].y); }")
    check('no errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'NOT OK')
