# The 3D opening and closing shot with the sky (Dec 2026, 33e-view3d-sky.js). Must end with ALL OK. Screenshots in /tmp/sky3d.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/sky3d', exist_ok=True)
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
ALL="[...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS]"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J=lambda s,a=None: pg.evaluate(s,a)
    check('the setting is in Menu → Settings, on by default', J("()=>LIGHT_SET.some(o=>o.k==='shots'&&o.check&&o.def===true)&&SKY3D.on===true"))
    check('SKY3D in the dev panel, with help for every key', J("()=>DEV_ROOTS.SKY3D===SKY3D&&Object.keys(SKY3D).every(k=>DEV_HELP['SKY3D|'+k])"))
    # the sky is drawn in the menus, a little at a time
    try: pg.wait_for_function("()=>SKY.jobs.length===0",timeout=180000)
    except Exception: pass
    check('stars, Milky Way and three Earths drawn in the menu', J("()=>SKY.jobs.length===0&&!!SKY.tex&&SKY.stars.every(a=>a.length>0)&&['half','crescent','eclipse'].every(k=>!!SKY.earth[k])"))
    def start(mid,view3d=True,opts=None):
        J("([id,v,o])=>{ V3.on=v; __hc.startMission("+ALL+".find(m=>m.id===id),o||undefined); }",[mid,view3d,opts]); pg.wait_for_timeout(200)
    # which sky goes with which light
    r=J("()=>{ const out={}; for(const id of ['hold-kappa','dust-landing','rogue-among-them','night-shift','blackout','swarm-lights','brood-mother','swarm-mother']){ const m="+ALL+".find(x=>x.id===id); const g=G; G={mission:m}; out[id]=skyViewKey(); G=g; } return out; }")
    check('sky by light: A normal, B dark, C eclipse, none in caves', r=={'hold-kappa':'A','dust-landing':'A','rogue-among-them':'A','night-shift':'B','blackout':'C','swarm-lights':'C','brood-mother':None,'swarm-mother':None}, r)
    # opening shot
    J("()=>{ VIEW3D.dist=40; }"); start('hold-kappa'); pg.wait_for_timeout(1200)   # zoomed far out before: the opening ends zoomed in
    r=J("""()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); const P=V3.cam.position, f=Math.atan2(SKY.dir.x,SKY.dir.z), el=Math.asin(SKY.dir.y)*180/Math.PI;
      return { shot:SKY.shot&&SKY.shot.k, hold:G.skyHold, time:G.time, up:+v.y.toFixed(3), low:+(P.y-v3H(V3.look.x,V3.look.z)).toFixed(2), sky:SKY.group.visible, far:V3.cam.far,
        earth:SKY.sprite.material.map===SKY.earth.half, aboveSkyline:el>skySkyline(f), mode:ui.mode }; }""")
    check('opening: the battle waits (after its first moments)', r['shot']=='open' and r['hold'] and 0<r['time']<=0.5, r)
    check('opening: low camera looking up a little, sky on', r['up']>0 and r['low']<6 and r['sky'] and r['far']==J('()=>SKY3D.far'), r)
    check('opening: the half Earth above the skyline', r['earth'] and r['aboveSkyline'], r)
    turned=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('opening: the camera stands turned round the squad', 45<turned<=91, turned)
    pg.screenshot(path='/tmp/sky3d/open_hold-kappa.png')
    pg.wait_for_function("()=>!SKY.shot",timeout=180000); pg.wait_for_timeout(600)
    try: pg.wait_for_function("()=>G.time>0",timeout=30000)   # a slow machine: wait for the first step of the battle
    except Exception: pass
    r=J("()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); return { hold:G.skyHold, time:G.time>0, far:V3.cam.far, sky:SKY.group.visible, ready:!!(V3.scen&&V3.scen.ready), down:+v.y.toFixed(2), want:+(-Math.sin(VIEW3D.pitch*Math.PI/180)).toFixed(2) }; }")
    z=J("()=>{ const us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'), cx=us.reduce((a,e)=>a+e.x,0)/us.length/TILE, cz=us.reduce((a,e)=>a+e.y,0)/us.length/TILE; return [VIEW3D.dist,+Math.hypot(V3.look.x-cx,V3.look.z-cz).toFixed(1)]; }")
    yw=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('after the opening: the camera faces as normal again', yw<=1, yw)
    check('after the opening: zoomed in on the squad', z[0]==J('()=>SKY3D.zoomTo') and z[1]<2.5, z)
    check('after the opening: the battle runs, normal camera, sky gone, land built', (not r['hold']) and r['time'] and r['far']==300 and not r['sky'] and r['ready'] and abs(r['down']-r['want'])<0.03, r)
    # closing shot: the end screen waits for it
    J("()=>{ G.api.win('Test over.'); }"); pg.wait_for_timeout(2600)
    r=J("()=>({ shot:SKY.shot&&SKY.shot.k, mode:ui.mode, sky:SKY.group.visible })")
    check('closing: tilts up first, no end screen yet', r['shot']=='close' and r['mode']=='game' and r['sky'], r)
    turned=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('closing: the camera circles on', 3<=turned<=46, turned)
    pg.screenshot(path='/tmp/sky3d/close_hold-kappa.png')
    pg.wait_for_function("()=>ui.mode==='end'",timeout=180000); pg.wait_for_timeout(2500)
    check('closing: then the end screen, once', J("()=>ui.mode==='end'&&!SKY.shot&&G.endShown===true&&V3.cam.far===300"))
    # a key skips the opening; a click skips the closing
    start('night-shift'); pg.wait_for_timeout(800)
    check('night: the crescent Earth', J("()=>SKY.shot&&SKY.sprite.material.map===SKY.earth.crescent"))
    check('no eclipse fire round a normal Earth', J("()=>{ const E=SKY.eclSprites; return !!E&&!E.corona.visible&&!E.burst.visible; }"))
    pg.screenshot(path='/tmp/sky3d/open_night-shift.png')
    pg.keyboard.press('a'); pg.wait_for_timeout(300)
    check('a key skips the opening', J("()=>!SKY.shot&&!G.skyHold&&ui.mode==='game'&&!ui.amove"), J("()=>[!!SKY.shot,G.skyHold,ui.mode,ui.amove]"))
    J("()=>{ G.api.lose('Test lost.'); }"); pg.wait_for_timeout(300)
    try: pg.wait_for_function("()=>SKY.shot&&SKY.shot.k==='close'",timeout=60000)
    except Exception: pass
    pg.mouse.click(683,300); pg.wait_for_timeout(400)
    check('a click skips the closing: end screen at once', J("()=>!SKY.shot&&ui.mode==='end'"), J("()=>[!!SKY.shot,ui.mode]"))
    pg.wait_for_timeout(2000); check('and it is not shown twice', J("()=>G.endShown===true&&ui.mode==='end'"))
    start('blackout'); pg.wait_for_timeout(800)
    check('eclipse mission: the Earth in front of the sun', J("()=>SKY.shot&&SKY.sprite.material.map===SKY.earth.eclipse"))
    pg.wait_for_timeout(600)
    check('eclipse: corona, two layers of fire and the bead glare shown', J("()=>{ const E=SKY.eclSprites; return !!E&&E.corona.visible&&E.flames.length===2&&E.flames.every(o=>o.visible)&&E.burst.visible; }"))
    pg.screenshot(path='/tmp/sky3d/open_blackout.png'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    check('Escape skips it and does not open the menu', J("()=>!SKY.shot&&ui.mode==='game'"))
    # no shot: in a cave, in 2D, switched off, in Watch mode
    start('rogue-osprey-down'); pg.wait_for_timeout(600)
    check("Dead Man's Frequency: the Osprey wreck stands there during the opening", J("()=>!!SKY.shot&&G.skyHold&&G.ents.some(e=>!e.dead&&e.type==='wreck')"), J("()=>[!!SKY.shot,G.time,G.ents.filter(e=>e.type==='wreck').length]"))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    start('brood-mother'); pg.wait_for_timeout(500)
    check('no shot in a cave', J("()=>!SKY.shot&&!G.skyHold"))
    # a smooth line over rock (Dec 2026): in the canyons of Dust Landing the camera never jumps and stays above the rock
    for mid in ['dust-landing','swarm-waking','hollow-colony']:
        start(mid); pg.wait_for_timeout(1500)
        r=J("""()=>{ const s=SKY.shot; if(!s||!s.rise) return null; const L=V3.look, ty=Math.max(0,v3H(L.x,L.z)), N=400, dur=s.rise.dur, ys=[]; let under=99;
          for(let i=0;i<=N;i++){ const T=i/N*dur, q=skyPose(s,T), hd=q.dist*Math.cos(q.p), cx=L.x+hd*Math.sin(q.a), cz=L.z+hd*Math.cos(q.a), y=ty+q.dist*Math.sin(q.p)+skyRiseAt(s,T); ys.push(y); under=Math.min(under,y-v3H(cx,cz)); }
          let jerk=0; for(let i=1;i<N;i++) jerk=Math.max(jerk,Math.abs(ys[i+1]-2*ys[i]+ys[i-1])/((dur/N)**2));
          return [+jerk.toFixed(2),+under.toFixed(2)]; }""")
        print('   ', mid, 'jerk, lowest above rock', r)
        check(mid+': the opening camera moves in a smooth line, above the rock', r and r[0]<25 and r[1]>0.6, r)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    start('rogue-cold-harvest'); pg.wait_for_timeout(500)
    check('no opening shot in Cold Harvest (the crew starts in a corridor)', J("()=>!SKY.shot&&!G.skyHold"))
    start('hold-kappa',False); pg.wait_for_timeout(500)
    check('no shot in 2D', J("()=>!SKY.shot&&!G.skyHold&&G.time>0"))
    J("()=>{ lightSet.shots=false; applyLight(); }"); start('hold-kappa'); pg.wait_for_timeout(500)
    check('no shot when switched off in Settings', J("()=>!SKY.shot&&!G.skyHold&&SKY3D.on===false"))
    J("()=>{ lightSet.shots=true; applyLight(); }")
    r=J("()=>{ const t=Object.values(TRAINING).find(m=>m&&m.id==='training-corps'); if(!t) return 'none'; V3.on=true; __hc.startMission(t,{demo:true}); return [!!SKY.shot,!!G.skyHold]; }")
    check('no shot in Watch mode', r==[False,False], r)
    b.close()
real=[e for e in errs if 'GPU stall' not in e]
check('no page errors', not real, real[:3])
print('ALL OK' if ok else 'SOME FAILED')
