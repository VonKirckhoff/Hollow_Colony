# The rover relics and the Mesh Wheel (Dec 2026; relics.js, 29-relics.js, 33f-view3d-rovers.js).
# The Lunar Roving Vehicle (High Ground) and the Evacuation Rover of Block C (Night Shift) always stand on the map, block the tiles
# under them, are found by coming close and stay there; their tracks and prints lie in the dust (never on rock); the evacuation rover's
# lamp flickers, lights the ground ahead in the dark once seen, and dies for good after it is found. The Mesh Wheel's threads curl back
# from a soldier and it is picked up like any item. 3D: models, the rocking old rover, the lamp beam and lights, the wheel's shader.
# `rovers.py shots` saves /tmp/rovers*.png. Must end with ALL OK.
import sys
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
shots=len(sys.argv)>1 and sys.argv[1]=='shots'
def start(pg,mid,keep=False):
    J(pg,"()=>{ "+("" if keep else "localStorage.removeItem('hc-relics'); ")+"ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; lightSet.shots=false; applyLight(); startMission(MISSIONS.find(m=>m.id==='"+mid+"')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); endShowcase(); const G=__hc.G; G.showQ=[]; ANIM.meteorEvery=0; ANIM.devilEvery=0; }")
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    check('three new relics, items before eggs', J(pg,"()=>{ const i=RELICS.map(r=>r.id); return ['wheel','evac','lrv'].every(x=>i.includes(x))&&RELICS.length===15&&i.indexOf('lrv')<i.indexOf('egg-maw'); }"))
    check('RELIC_SITE, SITE3D, WHEEL3D in the dev panel with help for every key', J(pg,"()=>['RELIC_SITE','SITE3D','WHEEL3D'].every(k=>DEV_ROOTS[k]===window[k]||DEV_ROOTS[k]===eval(k))&&[['RELIC_SITE',RELIC_SITE],['SITE3D',SITE3D],['WHEEL3D',WHEEL3D]].every(([k,o])=>Object.keys(o).every(x=>DEV_HELP[k+'|'+x]))"))
    # ---- the old rover on High Ground
    start(pg,'high-ground')
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='lrv'), foot=siteFoot(c); window._T=performance.now();
      const d=relicDef('lrv'), o=siteCanvas(c), x=o.can.getContext('2d').getImageData(0,0,o.can.width,o.can.height).data; let n=0, rock=0;
      for(let k=0;k<x.length;k+=4) if(x[k+3]>0){ n++; const px=(k/4)%o.can.width, py=Math.floor(k/4/o.can.width), tx=o.x0+Math.floor(px/o.P), ty=o.y0+Math.floor(py/o.P); if(!G.map.walk[ty*G.map.w+tx]) rock++; }
      return [Math.round(c.x/TILE*10)/10, Math.round(c.y/TILE*10)/10, foot.length, foot.every(([x,y])=>G.block[y*G.map.w+x]===2), c.found, n, rock, !!c.dead]; }""")
    check('LRV: stands at the end of its track on High Ground, blocks the tiles under it', r[0]==10.5 and r[1]==21.5 and r[2]>=2 and r[3] and r[4] is False, r)
    check('LRV: tracks, prints and claws in the dust, never painted on rock', r[5]>2000 and r[6]==0, r)
    r=J(pg,"""()=>{ const G=__hc.G, d=relicDef('lrv'), S=RELIC_SITE.lrv, ups=G.ents.filter(e=>e.type==='uplink'); let near=99;
      for(const k of ['track','tracks2']) for(const p of siteSpline(d[k],0.1)) for(const u of ups) near=Math.min(near,Math.hypot(p.x-u.x/TILE,p.y-u.y/TILE)-S.gauge/2-S.tyre);
      return [ups.length, +near.toFixed(2)]; }""")
    check('LRV: its tracks keep clear of the uplink beacons (their capture ring and more)', r[0]==3 and r[1]>1.6, r)
    r=J(pg,"""()=>{ const G=__hc.G, f=G.ents.find(e=>e.relic==='flag'), tx=Math.floor(f.x/TILE), ty=Math.floor(f.y/TILE), u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper');
      let rock=0; for(let y=-2;y<=2;y++) for(let x=-2;x<=2;x++) if(!G.map.walk[(ty+y)*G.map.w+tx+x]) rock++; const blocked=G.block[ty*G.map.w+tx]===2;
      u.x=f.x+TILE*0.8; u.y=f.y; u.path=null; u.order={type:'hold'}; for(let i=0;i<5;i++) __hc.update(1/30); return [rock, blocked, f.found, !f.dead, !!relicsFound().flag]; }""")
    check('Flag: planted on open ground (no rock within 2 tiles), blocks its tile; found by walking up to it, it stays', r[0]==0 and r[1] and r[2] and r[3] and r[4], r)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='lrv'), u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper');
      u.x=c.x+TILE*1.6; u.y=c.y+TILE*0.9; u.path=null; u.order={type:'hold'}; for(let i=0;i<10;i++) __hc.update(1/30);
      return [c.found, c.foundAt!=null, !c.dead, !!relicsFound().lrv, G.fx.filter(f=>f.k==='dust').length]; }""")
    check('LRV: a soldier who comes close finds it; it stays on the map; dust slides off', r[0] and r[1] and r[2] and r[3] and r[4]>=5, r)
    J(pg,"()=>{ const G=__hc.G; G.devReveal=true; computeFog(); G.seen.fill(1); G.vis.fill(1); const c=G.ents.find(e=>e.relic==='lrv'); ui.follow=false; G.following=false; ui.zoom=2; centerOn(c.x,c.y); render(_T+=33); }")
    if shots: pg.screenshot(path='/tmp/rovers-lrv2d.png')
    # 3D: the model and its rocking
    pg.keyboard.press('F3'); pg.wait_for_timeout(700)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='lrv'); c.foundAt=G.time; VIEW3D.dist=4.5; centerOn(c.x,c.y); G.vis.fill(1); const g=V3.objs.get(c), U=g&&g.userData; if(!U) return null; let n=0; g.traverse(o=>{ if(o.isMesh) n++; });
      const ys=[], hg=[]; for(let i=0;i<40;i++){ __hc.update(1/30); render(_T+=33); ys.push(U.car.position.y); hg.push(U.hga.rotation.x); } const puffs=V3.smoke.filter(s=>s.col==='#9a9488').length;
      for(let i=0;i<30*8;i++) __hc.update(1/30); render(_T+=33); return [U.site, n, U.wheels.length, Math.min(...ys), Math.max(...hg)-Math.min(...hg), puffs, Math.abs(U.car.position.y)<1e-4, +(-U.inner.rotation.y).toFixed(2)===+c.face.toFixed(2)]; }""")
    check('3D LRV: its own model (4 mesh wheels, 200+ parts), turned along its track, 1.3x true size like the soldiers', r and r[0]=='lrv' and r[1]>200 and r[2]==4 and r[7], r)
    check('3D LRV: found, it rocks on its wheels, the antennas wobble, dust puffs; then it is still', r and r[3]<-0.005 and r[4]>0.02 and r[5]>=5 and r[6], r)
    if shots:
        J(pg,"()=>{ const c=__hc.G.ents.find(e=>e.relic==='lrv'); VIEW3D.dist=4; centerOn(c.x,c.y); __hc.G.pings.length=0; for(let i=0;i<6;i++) render(_T+=33); }"); pg.screenshot(path='/tmp/rovers-lrv3d.png', timeout=90000)
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    # found in an earlier game: still there, found
    start(pg,'high-ground',keep=True)
    r=J(pg,"()=>{ const c=__hc.G.ents.find(e=>e.relic==='lrv'); return c?[c.found, c.foundAt, c.dead||false]:null; }")
    check('LRV: in a new game it stands there again, already found', r and r[0] is True and r[1] is None and not r[2], r)
    check('Flag: in a new game it stands there again, already found', J(pg,"()=>{ const f=__hc.G.ents.find(e=>e.relic==='flag'); return !!f&&f.found===true&&!f.dead; }"))
    # ---- the evacuation rover in Night Shift
    start(pg,'night-shift')
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'), L=[]; for(let t=0;t<12;t+=0.05) L.push(evacLight(c,t).lamp); const b=[]; for(let t=0;t<6;t+=0.05) b.push(evacLight(c,t).beacon);
      return [Math.round(c.x/TILE*10)/10, Math.round(c.y/TILE*10)/10, +c.face.toFixed(2), Math.max(...L), Math.min(...L), b.filter(x=>x>0).length, siteFoot(c).every(([x,y])=>G.block[y*G.map.w+x]===2)]; }""")
    check('Evac rover: at the end of its track in Night Shift, nose west, blocks its tiles', r[0]==39.5 and r[1]==27.5 and abs(abs(r[2])-3.14)<0.1 and r[6], r)
    check('Evac rover: the lamp flickers and dips, the beacon blinks now and then', r[3]>0.8 and r[4]<0.5 and 0<r[5]<30, r)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'), W=G.map.w, p=evacLamp(c), ahead=[Math.floor((p.x-3*TILE)/TILE),Math.floor(p.y/TILE)], k=ahead[1]*W+ahead[0];
      G.seen.fill(0); computeFog(); const before=G.vis[k]; const ci=Math.floor(c.y/TILE)*W+Math.floor(c.x/TILE); G.seen[ci]=1; let lit=0; for(let t=0;t<40;t++){ G.time=t*0.3; computeFog(); if(G.vis[k]) lit++; } return [before, lit]; }""")
    check('Evac rover: once seen, its beam shows the ground ahead in the dark (not before)', r[0]==0 and r[1]>20, r)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'), u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper'); window._T=performance.now();
      u.x=c.x; u.y=c.y+TILE*1.8; u.path=null; u.order={type:'hold'}; let cab=0, k=0; for(let i=0;i<10;i++) __hc.update(1/30);
      const f=[c.found, !c.dead, !!relicsFound().evac]; for(let i=0;i<30*2;i++){ __hc.update(1/30); const L=evacLight(c,G.time); cab=Math.max(cab,L.cab); }
      for(let i=0;i<30*4;i++) __hc.update(1/30); const end=evacLight(c,G.time); return [...f, cab, end.lamp, end.cab, end.beacon]; }""")
    check('Evac rover: found by coming close, it stays; the cab light comes on, then the battery dies for good', r[0] and r[1] and r[2] and r[3]>0.6 and r[4]==0 and r[5]==0 and r[6]==0, r)
    # 3D: beam, lights, hatch
    start(pg,'night-shift')
    J(pg,"()=>{ const G=__hc.G; window._T=performance.now(); G.devReveal=true; computeFog(); G.seen.fill(1); G.vis.fill(1); const c=G.ents.find(e=>e.relic==='evac'); ui.follow=false; G.following=false; ui.zoom=2; centerOn(c.x,c.y); render(_T+=33); }")
    if shots: pg.screenshot(path='/tmp/rovers-evac2d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(700)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'); VIEW3D.dist=5; centerOn(c.x,c.y); G.vis.fill(1); for(let i=0;i<3;i++) render(_T+=33); const g=V3.objs.get(c), U=g&&g.userData; if(!U) return null;
      let beam=0, door=[]; for(let i=0;i<60;i++){ render(_T+=100); if(U.beam.visible) beam++; door.push(U.door.rotation.y); }
      const lit=V3.lights.some(l=>l.intensity>0&&Math.hypot(l.position.x-c.x/TILE,l.position.z-c.y/TILE)<3.5&&l.color.getHex()===0xfff0c8);
      return [U.site, beam, Math.max(...door)-Math.min(...door), Math.max(...door)<0, lit]; }""")
    check('3D evac: its own model; the lamp beam shows in the dark; the open hatch creaks (outwards)', r and r[0]=='evac' and r[1]>30 and r[2]>0.03 and r[3], r)
    check('3D evac: the lamp lights the ground in front of it', r and r[4], r)
    if shots:
        J(pg,"()=>{ const c=__hc.G.ents.find(e=>e.relic==='evac'); VIEW3D.dist=4.5; centerOn(c.x,c.y); __hc.G.pings.length=0; for(let i=0;i<6;i++) render(_T+=33); }"); pg.screenshot(path='/tmp/rovers-evac3d.png', timeout=90000)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'), U=V3.objs.get(c).userData; c.found=true; c.foundAt=G.time; let cab=0; for(let i=0;i<40;i++){ __hc.update(1/30); render(_T+=33); cab=Math.max(cab,U.cabGlow.material.opacity); }
      for(let i=0;i<30*5;i++) __hc.update(1/30); for(let i=0;i<3;i++) render(_T+=33); return [cab, U.beam.visible, U.cabGlow.material.opacity]; }""")
    check('3D evac: found, the cab glows, then all goes dark', r[0]>0.3 and r[1] is False and r[2]==0, r)
    # the glimmer: rover out of sight in the dark, a soldier within range: drawn without errors
    J(pg,"()=>{ const G=__hc.G; G.devReveal=false; G.vis.fill(0); const c=G.ents.find(e=>e.relic==='evac'); c.found=false; c.foundAt=null; render(_T+=33); }")
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    J(pg,"()=>{ const G=__hc.G; G.vis.fill(0); render(_T+=33); drawRelicGlimmer(_T); }")
    # ---- the Mesh Wheel
    start(pg,'hollow-colony')
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='wheel'); const away=()=>{ for(const u of G.ents) if(u.kind==='unit'&&u.faction==='corps'){ u.x=c.x+TILE*8; u.y=c.y; u.path=null; u.order={type:'hold'}; } };   /* (the Medic walks back to the squad by himself) */
      for(let i=0;i<30*4;i++){ away(); __hc.update(1/30); } const far=c.curl; const u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper'); u.x=c.x+TILE*1.5; u.y=c.y;
      for(let i=0;i<30;i++) __hc.update(1/30); const near=c.curl; return [far, near, c.dead]; }""")
    check('Mesh Wheel: its threads reach out with no soldier near, curl back when one comes close', r[0]==0 and r[1]>0.9 and not r[2], r)
    pg.keyboard.press('F3'); pg.wait_for_timeout(700)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='wheel'); window._T=window._T||performance.now(); G.devReveal=true; computeFog(); G.vis.fill(1); centerOn(c.x,c.y); for(let i=0;i<3;i++) render(_T+=33); const U=V3.objs.get(c).userData;
      const c0=U.reachMat.uniforms.uCurl.value, k0=U.weaveMat.uniforms.uClk.value; render(_T+=500); return [!!U.wheel, c0, U.weaveMat.uniforms.uClk.value>k0, U.spots.length, U.spots.some(s=>s.material.opacity>0)]; }""")
    check('3D Mesh Wheel: its threads pulse, curl back (shader), light spots come and go', r[0] and r[1]>0.5 and r[2] and r[3]>=5 and r[4], r)
    if shots:
        J(pg,"()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='wheel'); for(const u of G.ents) if(u.kind==='unit'&&u.faction==='corps'){ u.x=c.x+TILE*8; } c.curl=0; VIEW3D.dist=2.2; centerOn(c.x,c.y); G.pings.length=0; for(let i=0;i<6;i++) render(_T+=33); }"); pg.screenshot(path='/tmp/rovers-wheel3d.png', timeout=90000)
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='wheel'), u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper'); u.x=c.x; u.y=c.y; for(let i=0;i<5;i++) __hc.update(1/30); return [c.dead, !!relicsFound().wheel]; }""")
    check('Mesh Wheel: picked up like any item', r[0] and r[1], r)
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    # ---- save and load keep a found rover and its blocked tiles
    start(pg,'night-shift')
    r=J(pg,"""()=>{ const G=__hc.G, c=G.ents.find(e=>e.relic==='evac'); c.found=true; c.foundAt=G.time; saveGame(); loadGame(); const d=__hc.G.ents.find(e=>e.relic==='evac'); return [d.found, d.foundAt!=null, siteFoot(d).every(([x,y])=>__hc.G.block[y*__hc.G.map.w+x]===2), __hc.G.ents.filter(e=>e.relic==='evac').length]; }""")
    check('Save and load: the rover is still found and still blocks its tiles (once)', r[0] and r[1] and r[2] and r[3]==1, r)
    b.close()
print('errors',errs)
print('ALL OK' if ok and not errs else 'SOME FAILED')
