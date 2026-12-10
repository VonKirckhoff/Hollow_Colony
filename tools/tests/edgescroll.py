# Calm edge scrolling (Dec 2026): no scroll before EDGE.delay, slow then full speed, never over a button,
# arrow keys unchanged, 2D and 3D. Must end with ALL OK.
from playwright.sync_api import sync_playwright
ok=True
def check(n,c,info=''):
    global ok
    print(('OK   ' if c else 'FAIL ')+n, '' if c else info)
    ok=ok and c
def J(pg,s): return pg.evaluate(s)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
    pg=b.new_page(viewport={'width':1366,'height':800})
    errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(1500)
    J(pg,"()=>{ diffCap=()=>null; localStorage.removeItem('hc-view3d'); SKY3D.on=false; __hc.startMission(MISSIONS[0]); }")
    pg.wait_for_timeout(400); J(pg,"()=>{ if(ui.mode==='pause') pause(false); if(__hc.G.vars) __hc.G.vars.cardOpen=false; }"); pg.wait_for_timeout(200)
    # all timing in one synchronous call, so the main loop cannot add time in between
    r=J(pg,"""()=>{ const G=__hc.G; G.following=false; G.show=null; G.showQ=[];
      const reset=()=>{ G.cam.x=G.map.w*TILE/2-ui.vw/2; G.cam.y=G.map.h*TILE/2-ui.vh/2; clampCam(); };
      const run=(n,dt)=>{ const x0=G.cam.x; for(let i=0;i<n;i++) updateCamera(dt); return G.cam.x-x0; };
      reset(); ui.mouse.x=ui.vw-3; ui.mouse.y=ui.vh/2; ui.mouse.inWin=true; ui.mouse.overBtn=false; EDGE_ST.t=0; EDGE_ST.dx=EDGE_ST.dy=0;
      const wait=run(10,0.03), slow=run(5,0.03); run(20,0.03); const full=run(10,0.03);
      ui.mouse.x=600; run(1,0.03); ui.mouse.x=ui.vw-3; const again=run(5,0.03);
      ui.mouse.x=ui.vw-3; EDGE_ST.t=0; ui.mouse.overBtn=true; reset(); const btn=run(60,0.03); cursorTick(performance.now()); const arrow=document.body.classList.contains('hc-edge'); ui.mouse.overBtn=false;
      ui.mouse.x=600; ui.keys.ArrowRight=true; reset(); const key=run(1,0.1); ui.keys.ArrowRight=false;
      return {wait,slow,full,again,btn,arrow,key,expFull:EDGE.speed*0.3/zoom2()}; }""")
    check('no scroll during the first 0.3 s at the edge', abs(r['wait'])<0.01, r)
    check('then starts slowly', 0<r['slow']<0.15*r['expFull'], r)
    check('then full speed', abs(r['full']-r['expFull'])<1, r)
    check('leaving the edge resets the wait', abs(r['again'])<0.01, r)
    check('no scroll and no arrow over a button at the edge', abs(r['btn'])<0.01 and not r['arrow'], r)
    check('arrow keys move at once', r['key']>30, r)
    # a real pointer over the Menu button sets overBtn, the bare top bar does not
    m=J(pg,"()=>{ const b=document.getElementById('btn-menu').getBoundingClientRect(); return [b.left+b.width/2,b.top+b.height/2]; }")
    pg.mouse.move(m[0],m[1]); o1=J(pg,"()=>ui.mouse.overBtn")
    pg.mouse.move(683,400); o2=J(pg,"()=>ui.mouse.overBtn")
    check('pointer over the Menu button counts as over a button', o1 and not o2, [o1,o2])
    # 3D with a turned camera
    J(pg,"()=>document.getElementById('btn-view').click()"); pg.wait_for_timeout(2000)
    if J(pg,"()=>typeof v3Active==='function'&&v3Active()"):
        r=J(pg,"""()=>{ const G=__hc.G; G.skyHold=false; G.following=false; V3.yawR=0.7; G.cam.x=G.map.w*TILE/2-ui.vw/2; G.cam.y=G.map.h*TILE/2-ui.vh/2;
          ui.mouse.x=ui.vw-3; ui.mouse.y=ui.vh/2; ui.mouse.overBtn=false; EDGE_ST.t=0; EDGE_ST.dx=EDGE_ST.dy=0;
          const c0={x:G.cam.x,y:G.cam.y}; for(let i=0;i<10;i++) updateCamera(0.03); const a=Math.hypot(G.cam.x-c0.x,G.cam.y-c0.y);
          for(let i=0;i<40;i++) updateCamera(0.03); return [a, Math.hypot(G.cam.x-c0.x,G.cam.y-c0.y)]; }""")
        check('3D: waits, then scrolls along the turned camera', r[0]<0.01 and r[1]>100, r)
    else: check('3D view on', False)
    check('no page errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
