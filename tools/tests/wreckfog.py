# Dead Man's Frequency (Dec 2026): no fog at the crashed Osprey. The wreck and the ground round it are in sight from the
# first moment (also during the 3D opening shot), for the whole job, and after save/load; far from it the fog stays. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/wreckfog', exist_ok=True)
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J=lambda s,a=None: pg.evaluate(s,a)
    J("()=>{ ui.roster=emptyRoster(); enlistSelf('Vonk','f','trooper'); resetRogue(); }")
    FOG="""()=>{ const G=__hc.G, W=G.map.w, w=G.ents.find(e=>e.type==='wreck'); const at=(x,y)=>G.vis[y*W+x];
      let all=1; for(let j=-4;j<=4;j++) for(let i=-4;i<=4;i++) if(i*i+j*j<=16) all&=at(42+i,10+j);
      return { wreck:!!w, around:!!all, far:at(56,30), time:+G.time.toFixed(2), shot:SKY.shot&&SKY.shot.k }; }"""
    # 2D
    J("()=>{ V3.on=false; __hc.startMission(ROGUE_MISSIONS.find(m=>m.id==='rogue-osprey-down')); for(let i=0;i<10;i++) __hc.update(1/30); }")
    r=J(FOG); check('2D: wreck and ground round it in sight at once', r['wreck'] and r['around'], r)
    check('2D: far away the fog stays', r['far']==0, r)
    J("()=>{ for(const e of __hc.G.ents) if(e.crew||e.faction==='swarm') e.invuln=true; for(let i=0;i<30*60&&!__hc.G.over;i++) __hc.update(1/30); }")
    r=J(FOG); check('2D: still in sight a minute later', r['around'], r)
    J("()=>saveGame()"); J("()=>{ __hc.G.reveals=[]; }"); J("()=>loadGame()"); pg.wait_for_timeout(300)
    J("()=>{ for(let i=0;i<10;i++) __hc.update(1/30); }")
    r=J(FOG); check('save/load: the wreck stays in sight', r['around'], r)
    # 3D with the opening shot
    J("()=>{ V3.on=true; SKY3D.on=true; __hc.startMission(ROGUE_MISSIONS.find(m=>m.id==='rogue-osprey-down')); }"); pg.wait_for_timeout(1500)
    r=J(FOG); check('3D opening shot: the wreck is in sight while the camera looks', r['shot']=='open' and r['wreck'] and r['around'], r)
    pg.screenshot(path='/tmp/wreckfog/open3d.png')
    pg.wait_for_function("()=>!SKY.shot",timeout=180000); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/wreckfog/after3d.png')
    r=J(FOG); check('3D after the shot: still in sight', r['shot'] is None and r['around'], r)
    check('no page errors', not errs, errs[:3])
    print('ALL OK' if ok else 'SOME FAILED')
