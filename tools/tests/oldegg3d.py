# Old Eggs in 3D (Nov 2026; v3OldEgg in 33-view3d.js): the Old Eggs of the Mycelium campaign (mission.oldEggs: The Waking,
# Signal in the Dark, Seed the Moon) show the ancient egg's model in their own stone, never the crate; they lie still, beat faster
# and glow brighter while the Brood wakes them, with the green ring (e.wake / SWARM_PLAY.oldEgg.wake). `oldegg3d.py shots` saves
# /tmp/oldegg3d.png. Must end with ALL OK.
import sys
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
shots=len(sys.argv)>1 and sys.argv[1]=='shots'
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    for mid,n in [('swarm-signal',2),('swarm-waking',1),('swarm-seed',3)]:
        if not J(pg,f"()=>!!SWARM_MISSIONS.find(m=>m.id==='{mid}')"):
            mid=J(pg,f"()=>(SWARM_MISSIONS.find(m=>(m.oldEggs||[]).length==={n})||{{}}).id")
        J(pg,"id=>{ localStorage.removeItem('hc-view3d'); ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; startMission(SWARM_MISSIONS.find(m=>m.id===id)); }".replace('id=>','()=>').replace('m.id===id',f"m.id==='{mid}'"))
        pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        J(pg,"()=>{ if(ui.mode==='pause') pause(false); ANIM.meteorEvery=0; ANIM.devilEvery=0; endShowcase&&endShowcase(); }")
        J(pg,"""()=>{ const G=__hc.G; window._T=performance.now(); for(let i=0;i<30;i++){ __hc.update(1/30); _T+=33; render(_T); } G.devReveal=true; computeFog(); G.seen.fill(1); G.vis.fill(1);
          window._E=G.ents.filter(e=>e.oldEgg&&!e.dead); ui.follow=false; G.following=false; if(_E[0]) centerOn(_E[0].x,_E[0].y); }""")
        if not J(pg,"()=>!!V3.on"): pg.keyboard.press('F3'); pg.wait_for_timeout(600)
        J(pg,"()=>{ if(_E[0]) centerOn(_E[0].x,_E[0].y); VIEW3D.dist=Math.min(VIEW3D.dist,6); __hc.G.vis.fill(1); render(_T+=33); }")
        r=J(pg,"""()=>_E.map(c=>{ const g=V3.objs.get(c), U=g&&g.userData; if(!U) return null; let n=0, crate=false; g.traverse(o=>{ if(o.isMesh){ n++; if(o.material&&o.material.color&&['5a4632','f2c230'].includes(o.material.color.getHexString())) crate=true; } }); return [U.relic, n, !!U.bob, crate, U.seams.length]; })""")
        check(f'{mid}: {n} Old Egg(s), each the egg model, no crate, no bob', len(r)==n and all(x and x[0]=='old-egg' and x[1]>=10 and not x[2] and not x[3] for x in r), r)
        r=J(pg,"""()=>{ const e=_E[0], U=V3.objs.get(e).userData, sw=()=>{ const o=[]; for(let i=0;i<60;i++){ render(_T+=33); o.push(U.halo.material.opacity); } return o; };
          const calm=sw(), r0=U.rings.map(m=>m.visible); e.wake=SWARM_PLAY.oldEgg.wake*0.5; const hot=sw(), r1=U.rings.map(m=>m.visible), arc=U.rings[1].geometry.parameters.thetaLength; e.wake=0; render(_T+=33);
          return [r0, r1, +arc.toFixed(2), Math.min(...calm), Math.min(...hot)]; }""")
        check(f'{mid}: no ring at rest; while waking only the green ring, half round, and brighter', r[0]==[False,False] and r[1]==[False,True] and abs(r[2]-3.14)<0.15 and r[4]>r[3]*1.3, r)
        if shots and mid=='swarm-signal':
            J(pg,"()=>{ VIEW3D.dist=3.4; _E[1].wake=SWARM_PLAY.oldEgg.wake*0.6; centerOn(_E[0].x,_E[0].y); __hc.G.pings.length=0; for(let i=0;i<6;i++) render(_T+=33); }"); pg.screenshot(path='/tmp/oldegg3d.png', timeout=90000)
            J(pg,"()=>{ centerOn(_E[1].x,_E[1].y); for(let i=0;i<6;i++) render(_T+=33); }"); pg.screenshot(path='/tmp/oldegg3d-waking.png', timeout=90000)
        J(pg,"()=>{ quitToMenu&&quitToMenu(); }") if J(pg,"()=>typeof quitToMenu==='function'") else None
    b.close()
print('errors',errs)
print('ALL OK' if ok and not errs else 'SOME FAILED')
