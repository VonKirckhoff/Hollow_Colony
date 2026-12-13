# Throwing a flare (Dec 2026, proposal B + D): while aiming (L) the arc and the landing circle show, red past the range;
# the soldier strikes it (burning in his hand), throws it burning in a lunar arc (a parabola, highest in the middle), it lights
# the ground under it in the air (fog), lands on the clamped spot and burns there. 2D and 3D, save/load in the air.
# Screenshots in /tmp/fl.
import os, json
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s,*a: pg.evaluate(s,*a)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
os.makedirs('/tmp/fl',exist_ok=True)
SETUP="""()=>{ const G=__hc.G, m=G.map; SIGHT.rockBlocks=false; G.paused=true; ui.follow=false;
  let me=null; for(const e of G.ents) if(e.kind==='unit'&&e.faction===G.side&&!me&&e.type==='trooper') me=e;
  G.ents.forEach(e=>{ if(e.kind==='unit'&&e!==me) e.dead=true; }); G.ents=G.ents.filter(e=>!e.dead);
  /* an open stretch: find a tile with 10 walkable tiles east of it */
  let spot=null; for(let y=4;y<m.h-4&&!spot;y++) for(let x=4;x<m.w-16&&!spot;x++){ let okk=true; for(let i=0;i<=12;i++) for(let j=-1;j<=1;j++) if(!walkableP((x+i+.5)*TILE,(y+j+.5)*TILE)) okk=false; if(okk) spot={x,y}; }
  me.x=(spot.x+.5)*TILE; me.y=(spot.y+.5)*TILE; me.order={type:'hold'}; me.path=null; G.sel=[me]; G.flares=5; G.flareList=[];
  centerOn(me.x+4*TILE,me.y); window.__f={me,spot}; return spot; }"""
def aim(pg,tx,ty):
    xy=J(pg,"([tx,ty])=>{ const me=__f.me, wx=me.x+tx*TILE, wy=me.y+ty*TILE; if(V3.on){ const q=v3Screen(wx,wy,0); return [q.x,q.y]; } const z=zoom2(); return [(wx-__hc.G.cam.x)*z,(wy-__hc.G.cam.y)*z]; }",[tx,ty])
    pg.mouse.move(xy[0],xy[1]); pg.wait_for_timeout(50)
def frame(pg,ms=300):
    J(pg,"()=>{ stopFollow(); if(V3.on) VIEW3D.dist=9; centerOn(__f.me.x+4*TILE,__f.me.y); __hc.G.paused=false; }"); pg.wait_for_timeout(ms); J(pg,"()=>{ __hc.G.paused=true; }")
def step(pg,secs):
    J(pg,"(s)=>{ for(let i=0;i<Math.round(s/STEP);i++) update(STEP); computeFog(); }",secs)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ startMission(MISSIONS.find(m=>m.id==='blackout')); }"); pg.wait_for_timeout(400)
    J(pg,"()=>{ SKY3D.on=false; EDGE.px=-1; }")   # no edge scrolling under the test mouse
    J(pg,SETUP)
    J(pg,"()=>startFlare()"); check('L: aiming mode',J(pg,"()=>ui.flare"))
    aim(pg,7,0); P=J(pg,"()=>{ const P=flarePlan(ui.mouse.wx,ui.mouse.wy); return {out:P.out,d:Math.hypot(P.x-__f.me.x,P.y-__f.me.y)/TILE,apex:P.apex,dur:P.dur}; }")
    check('aim inside the range: not red, lands on the cursor',not P['out'] and abs(P['d']-7)<0.6,P)
    frame(pg,200); aim(pg,7,0); pg.wait_for_timeout(150); pg.screenshot(path='/tmp/fl/aim2d.png')
    aim(pg,14,0); P=J(pg,"()=>{ const P=flarePlan(ui.mouse.wx,ui.mouse.wy); return {out:P.out,d:Math.hypot(P.x-__f.me.x,P.y-__f.me.y)/TILE}; }")
    check('aim past the range: red, lands on the edge',P['out'] and abs(P['d']-J(pg,"()=>SQUAD.flare.range"))<0.6,P)
    frame(pg,200); aim(pg,14,0); pg.wait_for_timeout(150); pg.screenshot(path='/tmp/fl/aimfar2d.png')
    # throw
    J(pg,"()=>throwFlare(__f.me.x+8*TILE,__f.me.y)")   # the click itself (the mouse may have moved the camera)
    f=J(pg,"()=>{ const f=__hc.G.flareList[0]; return f&&{fly:f.fly,dur:f.dur}; }")
    check('thrown: first struck in the hand (fly < 0), one flare less',f and f['fly']<0 and J(pg,"()=>__hc.G.flares")==4,f)
    check('aiming mode ends',not J(pg,"()=>ui.flare"))
    step(pg,0.2); L=J(pg,"()=>flareGlow(__hc.G.flareList[0]).k"); check('in the hand: a little light',0<L<0.5,L)
    hs=[]; xs=[]
    for i in range(12):
        step(pg,0.12); r=J(pg,"()=>{ const f=__hc.G.flareList[0]; if(!flareFlying(f)) return null; const p=flareAir(f,f.fly); return [p.h,(p.x-f.sx)/TILE,flareGlow(f).k,__hc.G.vis[Math.floor(p.y/TILE)*__hc.G.map.w+Math.floor(p.x/TILE)]]; }")
        if r: hs.append(r[0]); xs.append(r[1])
        if i==4:
            mid=r; frame(pg,40); pg.wait_for_timeout(100); pg.screenshot(path='/tmp/fl/fly2d.png')
    print('heights',[round(h,2) for h in hs])
    top=hs.index(max(hs)) if hs else 0
    check('an arc: up first, then down',len(hs)>=5 and 0<top<len(hs)-1 and max(hs)>1.5,[round(h,2) for h in hs])
    check('it moves toward the spot all the way',all(xs[i]<xs[i+1] for i in range(len(xs)-1)),xs)
    check('in the air it lights the ground under it',mid and mid[2]>=0.4 and mid[3]==1,mid)
    step(pg,1.0); f=J(pg,"()=>{ const f=__hc.G.flareList[0]; return {lit:flareLit(f),d:Math.hypot(f.x-f.sx,f.y-f.sy)/TILE,me:(__f.me.x-f.sx)/TILE}; }")
    check('landed on its spot and burning',f['lit'] and abs(f['d']-8)<0.6,f)
    # 3D
    J(pg,"()=>{ __hc.G.flareList=[]; toggleView3D(); }"); pg.wait_for_timeout(1500)
    J(pg,"()=>{ __hc.G.sel=[__f.me]; startFlare(); }"); frame(pg,800); aim(pg,7,1); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/fl/aim3d.png')
    J(pg,"()=>throwFlare(__f.me.x+7*TILE,__f.me.y+TILE)"); step(pg,0.4+0.5)
    n=J(pg,"()=>{ const f=__hc.G.flareList[0], P=v3FlarePos(f,f.fly); return [P.y-v3H(P.x,P.z), flareFlying(f)]; }")
    check('3D: in the air above the ground',n[1] and n[0]>1.0,n)
    frame(pg,40); pg.wait_for_timeout(300); pg.screenshot(path='/tmp/fl/fly3d.png')
    # save/load in the air
    J(pg,"()=>{ toggleView3D(); }")
    s=J(pg,"()=>{ const f=__hc.G.flareList[0]; return JSON.parse(JSON.stringify(f)); }")
    J(pg,"(f)=>{ __hc.G.flareList=[f]; }",s); step(pg,2.0)
    check('a flare restored mid-flight still lands',J(pg,"()=>flareLit(__hc.G.flareList[0])"))
    J(pg,"(f)=>{ delete f.apex; delete f.u; f.fly=0.2; __hc.G.flareList=[f]; }",s); step(pg,0.1)
    check('an old save (no arc data) does not break',J(pg,"()=>{ const f=__hc.G.flareList[0], p=flareAir(f,f.fly); return isFinite(p.h)&&isFinite(p.x); }"))
    check('no page errors',not errs,errs[:3])
    print('ALL OK' if ok else 'FAILED')
    b.close()
