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
    # wait ms, and also as many drawn frames as the shot needs for it (a frame counts for 0.25 s at most): a busy computer draws only one or two a second
    def W(ms): pg.wait_for_timeout(ms); J("(n)=>new Promise(r=>{ const f=()=>n--?requestAnimationFrame(f):r(); f(); })",3+int(ms/250))
    check('the setting is in Menu → Settings, on by default', J("()=>LIGHT_SET.some(o=>o.k==='shots'&&o.check&&o.def===true)&&SKY3D.on===true"))
    check('SKY3D in the dev panel, with help for every key', J("()=>DEV_ROOTS.SKY3D===SKY3D&&Object.keys(SKY3D).every(k=>DEV_HELP['SKY3D|'+k])"))
    # the sky is drawn in the menus, a little at a time
    try: pg.wait_for_function("()=>SKY.jobs.length===0",timeout=180000)
    except Exception: pass
    check('stars, Milky Way and three Earths drawn in the menu', J("()=>SKY.jobs.length===0&&!!SKY.tex&&SKY.stars.every(a=>a.length>0)&&['half','crescent','eclipse'].every(k=>!!SKY.earth[k])"))
    def start(mid,view3d=True,opts=None):
        J("([id,v,o])=>{ V3.on=v; __hc.startMission("+ALL+".find(m=>m.id===id),o||undefined); }",[mid,view3d,opts]); W(200)
    # which sky goes with which light
    r=J("()=>{ const out={}; for(const id of ['hold-kappa','dust-landing','rogue-among-them','night-shift','blackout','high-ground','swarm-lights','brood-mother','swarm-mother','rogue-mothers-blood','rogue-cold-harvest']){ const m="+ALL+".find(x=>x.id===id); const g=G; G={mission:m}; out[id]=skyViewKey(); G=g; } return out; }")
    check('sky by light: A normal, B dark and the pit of Maw Depths, C eclipse', r=={'hold-kappa':'A','dust-landing':'A','rogue-among-them':'A','night-shift':'B','blackout':'B','high-ground':'C','swarm-lights':'B','brood-mother':'B','swarm-mother':'C','rogue-mothers-blood':'C','rogue-cold-harvest':'B'}, r)
    # opening shot
    J("()=>{ VIEW3D.dist=40; }"); start('hold-kappa'); W(1200)   # zoomed far out before: the opening ends zoomed in
    r=J("""()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); const P=V3.cam.position, f=Math.atan2(SKY.dir.x,SKY.dir.z), el=Math.asin(SKY.dir.y)*180/Math.PI;
      return { shot:SKY.shot&&SKY.shot.k, hold:G.skyHold, time:G.time, up:+v.y.toFixed(3), low:+(P.y-v3H(V3.look.x,V3.look.z)).toFixed(2), sky:SKY.group.visible, far:V3.cam.far,
        earth:SKY.sprite.material.map===SKY.earth.half, aboveSkyline:el>skySkyline(f), mode:ui.mode }; }""")
    check('opening: the battle waits (after its first moments)', r['shot']=='open' and r['hold'] and 0<r['time']<=0.5, r)
    check('opening: low camera looking up a little, sky on', r['up']>0 and r['low']<6 and r['sky'] and r['far']==J('()=>SKY3D.far'), r)
    check('opening: the half Earth above the skyline', r['earth'] and r['aboveSkyline'], r)
    turned=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('opening: the camera stands turned round the squad', 20<turned<=91, turned)
    pg.screenshot(path='/tmp/sky3d/open_hold-kappa.png')
    pg.wait_for_function("()=>!SKY.shot",timeout=180000); W(600)
    try: pg.wait_for_function("()=>G.time>0",timeout=30000)   # a slow machine: wait for the first step of the battle
    except Exception: pass
    r=J("()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); return { hold:G.skyHold, time:G.time>0, far:V3.cam.far, sky:SKY.group.visible, ready:!!(V3.scen&&V3.scen.ready), down:+v.y.toFixed(2), want:+(-Math.sin(VIEW3D.pitch*Math.PI/180)).toFixed(2) }; }")
    z=J("()=>{ const us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'), cx=us.reduce((a,e)=>a+e.x,0)/us.length/TILE, cz=us.reduce((a,e)=>a+e.y,0)/us.length/TILE; return [VIEW3D.dist,+Math.hypot(V3.look.x-cx,V3.look.z-cz).toFixed(1)]; }")
    yw=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('after the opening: the camera faces as normal again', yw<=1, yw)
    check('after the opening: zoomed in on the squad', z[0]==J('()=>SKY3D.zoomTo') and z[1]<2.5, z)
    check('after the opening: the battle runs, normal camera, sky gone, land built', (not r['hold']) and r['time'] and r['far']==300 and not r['sky'] and r['ready'] and abs(r['down']-r['want'])<0.03, r)
    # closing shot: the end screen waits for it
    J("()=>{ G.api.win('Test over.'); }"); W(2600)
    r=J("()=>({ shot:SKY.shot&&SKY.shot.k, mode:ui.mode, sky:SKY.group.visible })")
    check('closing: tilts up first, no end screen yet', r['shot']=='close' and r['mode']=='game' and r['sky'], r)
    turned=J("()=>{ const P=V3.cam.position, L=V3.look; let d=Math.atan2(P.x-L.x,P.z-L.z)-(V3.yawR||0); d=Math.atan2(Math.sin(d),Math.cos(d)); return Math.round(Math.abs(d)*180/Math.PI); }")
    check('closing: the camera circles on', 3<=turned<=46, turned)
    pg.screenshot(path='/tmp/sky3d/close_hold-kappa.png')
    pg.wait_for_function("()=>ui.mode==='end'",timeout=180000); W(2500)
    check('closing: then the end screen, once', J("()=>ui.mode==='end'&&!SKY.shot&&G.endShown===true&&V3.cam.far===300"))
    # a key skips the opening; a click skips the closing
    start('night-shift'); W(800)
    check('night: the crescent Earth', J("()=>SKY.shot&&SKY.sprite.material.map===SKY.earth.crescent"))
    check('no eclipse fire round a normal Earth', J("()=>{ const E=SKY.eclSprites; return !!E&&!E.corona.visible&&!E.burst.visible; }"))
    pg.screenshot(path='/tmp/sky3d/open_night-shift.png')
    pg.keyboard.press('a'); W(300)
    check('a key skips the opening', J("()=>!SKY.shot&&!G.skyHold&&ui.mode==='game'&&!ui.amove"), J("()=>[!!SKY.shot,G.skyHold,ui.mode,ui.amove]"))
    J("()=>{ G.api.lose('Test lost.'); }"); W(300)
    try: pg.wait_for_function("()=>SKY.shot&&SKY.shot.k==='close'",timeout=60000)
    except Exception: pass
    pg.mouse.click(683,300); W(400)
    check('a click skips the closing: end screen at once', J("()=>!SKY.shot&&ui.mode==='end'"), J("()=>[!!SKY.shot,ui.mode]"))
    W(2000); check('and it is not shown twice', J("()=>G.endShown===true&&ui.mode==='end'"))
    start('high-ground'); W(800)
    check('eclipse mission: the Earth in front of the sun', J("()=>SKY.shot&&SKY.sprite.material.map===SKY.earth.eclipse"))
    W(600)
    check('eclipse: corona, two layers of fire and the bead glare shown', J("()=>{ const E=SKY.eclSprites; return !!E&&E.corona.visible&&E.flames.length===2&&E.flames.every(o=>o.visible)&&E.burst.visible; }"))
    pg.screenshot(path='/tmp/sky3d/open_highground.png'); pg.keyboard.press('Escape'); W(300)
    check('Escape skips it and does not open the menu', J("()=>!SKY.shot&&ui.mode==='game'"))
    # no shot: in a cave, in 2D, switched off, in Watch mode
    start('rogue-osprey-down'); W(600)
    check("Dead Man's Frequency: the Osprey wreck stands there during the opening", J("()=>!!SKY.shot&&G.skyHold&&G.ents.some(e=>!e.dead&&e.type==='wreck')"), J("()=>[!!SKY.shot,G.time,G.ents.filter(e=>e.type==='wreck').length]"))
    pg.keyboard.press('Escape'); W(200)
    # Maw Depths (Dec 2026): a pit open to the sky, the lair under a rock roof, the three finales with their own camera paths
    J("()=>{ const o=v3SkyTick; v3SkyTick=function(n){ const s=SKY.shot; if(s&&s.freeze!=null)s.T=s.freeze-Math.min(0.25,Math.max(0,(n-(s.last??n))/1000)); return o(n); }; }")   # hold a shot at a given moment (less the frame's own time, which the shot adds again: a slow frame is 0.25 s, past the end of a shot)
    def at(t):
        pg.wait_for_function("()=>SKY.shot&&SKY.shot.t0!=null",timeout=180000)   # the shot has drawn its first frame
        J("(t)=>{ const s=SKY.shot; if(s){ s.T=t; s.freeze=t; } }",t); W(450)
    def go(): J("()=>{ const s=SKY.shot; if(s){ s.freeze=null; s.T=99; } }"); pg.wait_for_function("()=>!SKY.shot",timeout=180000); W(700)
    start('brood-mother'); W(500)
    r=J("()=>{ const S=V3.scen, R=S.rect, h=d=>v3ScHeight(S,R.x1+d,(R.z0+R.z1)/2); return { pit:!!S.pit, cave:!!S.cave, wall:+h(SCENERY3D.pitRise+2).toFixed(1), out:+h(SCENERY3D.pitRise+SCENERY3D.pitCrest+SCENERY3D.pitFall+8).toFixed(1) }; }")
    check('Maw Depths is a pit: a crater wall round it that falls away to the open land', r['pit'] and not r['cave'] and r['wall']>4 and r['out']<r['wall']-3, r)
    check('The Matron: the plain opening at the cave mouth, the crescent Earth', J("()=>!!SKY.shot&&!SKY.shot.path&&G.skyHold"))
    at(2); check('the crescent Earth over the rim', J("()=>SKY.group.visible&&SKY.sprite.material.map===SKY.earth.crescent"))
    go(); check('the lair roof is gone in play', J("()=>!SKY.shot&&(!V3.roof||!V3.roof.visible)"))
    J("()=>{ G.devReveal=true; G.time+=5; const m=G.vars.mother; m.hp=0; m.dead=true; G.api.win('t'); }"); W(300)
    check('The Matron won: the closing follows its own path', J("()=>!!(SKY.shot&&SKY.shot.k==='close'&&SKY.shot.P&&SKY.shot.P.morph)"))
    at(2); r=J("()=>{ const m=G.vars.mother; return [Math.hypot(V3.cam.position.x-m.x/TILE,V3.cam.position.z-m.y/TILE)<14, !V3.roof.visible]; }")
    check('first at her body, the roof not in the way', r==[True,True], r)
    at(7.5); r=J("()=>({ sky:SKY.group.visible, roof:+V3.roof.material.opacity.toFixed(2), out:!skyInRoof(V3.cam.position.x,V3.cam.position.z) })")
    check('then low before the lair: sky out, the lair under its rock', r['sky'] and r['roof']>0.5 and r['out'], r)
    pg.screenshot(path='/tmp/sky3d/close_brood-mother.png')
    at(9.8); r=J("()=>({ half:SKY.sprite2.visible&&SKY.sprite2.material.map===SKY.earth.half&&SKY.sprite2.material.opacity>0.9, first:+SKY.sprite.material.opacity.toFixed(2) })")
    check('the crescent Earth grows to half', r['half'] and r['first']<0.1, r)
    go(); check('then the end screen', J("()=>!SKY.shot&&ui.mode==='end'"))
    start('brood-mother'); W(300); go()
    J("()=>{ const R=SKY_ROOF.maps.depths; stopFollow(); centerOn(R.x*TILE,R.y*TILE); }"); W(300)
    J("()=>{ G.time+=5; G.api.lose('t'); }"); W(300)
    check('lost while looking into the roofed lair: no shot (no sky under the rock)', J("()=>!SKY.shot"))
    start('swarm-mother'); W(300)
    r=J("()=>{ const s=SKY.shot; return s&&{ path:!!s.path, inLair:skyInRoof(V3.cam.position.x,V3.cam.position.z), roof:V3.roof?V3.roof.visible:false }; }")
    check("The Matron's Call: the opening starts at her in the lair", r and r['path'] and r['inLair'] and not r['roof'], r)
    at(7.6); r=J("()=>{ const F=SKY_FINALE; return { sky:SKY.group.visible, nearCamp:Math.hypot(V3.cam.position.x-F.camp.x,V3.cam.position.z-F.camp.z)<22 }; }")
    check('then low at the cave mouth with the sky the Corps comes from', r['sky'] and r['nearCamp'], r)
    pg.screenshot(path='/tmp/sky3d/open_swarm-mother.png')
    go(); r=J("()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); const R=G.swarm.rally; return { hold:G.skyHold, down:+v.y.toFixed(2), want:+(-Math.sin(VIEW3D.pitch*Math.PI/180)).toFixed(2), rally:Math.hypot(V3.look.x-R.x/TILE,V3.look.z-R.y/TILE)<3 }; }")
    check('and ends on the normal camera at the gathering point', (not r['hold']) and abs(r['down']-r['want'])<0.05 and r['rally'], r)
    n0=J("()=>G.ents.filter(e=>!e.dead&&e.type==='cocoon').length")
    J("()=>{ G.time+=5; G.api.win('t'); }"); W(300)
    at(3.5); check('won: low with the sky over her lair first', J("()=>SKY.group.visible&&!skyInRoof(V3.cam.position.x,V3.cam.position.z)"))
    at(9); r=J("(n0)=>({ eggs:G.ents.filter(e=>!e.dead&&e.type==='cocoon').length-n0, inLair:skyInRoof(V3.cam.position.x,V3.cam.position.z), roof:V3.roof.visible, sky:SKY.group.visible })",n0)
    check('then down into her lair, where she lays her first new eggs', r['eggs']==3 and r['inLair'] and not r['roof'] and not r['sky'], r)
    pg.screenshot(path='/tmp/sky3d/close_swarm-mother.png')
    go()
    start('rogue-mothers-blood'); W(300)
    at(1); r=J("()=>({ path:!!SKY.shot.path, high:+(V3.cam.position.y-v3H(V3.look.x,V3.look.z)).toFixed(1), sky:SKY.group.visible, land:!V3.scen.job })")
    check('The Seed Wakes: the opening starts high in the sky over Tycho Maw, the land all there', r['path'] and r['high']>30 and r['sky'] and r['land'], r)
    pg.screenshot(path='/tmp/sky3d/open_rogue-mothers-blood.png')
    at(5.2); check('then straight down the borehole', J("()=>{ const v=new THREE.Vector3(); V3.cam.getWorldDirection(v); return v.y<-0.95&&!SKY.group.visible; }"))
    go(); check('and the battle begins', J("()=>!SKY.shot&&!G.skyHold"))
    J("()=>{ G.time+=5; G.drags=[]; G.api.win('t'); }"); W(300)
    at(3); check('Ascension: a last low look at the light', J("()=>SKY.group.visible"))
    at(8.4); r=J("()=>{ const el=document.getElementById('sky-fade'); return { fade:el&&+el.style.opacity, blood:(G.drags||[]).filter(d=>d.blood).length, mode:ui.mode }; }")
    check('then down a blood trail into the dark', r['fade']>0.95 and r['blood']>5 and r['mode']=='game', r)
    go(); check('then the end screen, the dark lifts', J("()=>ui.mode==='end'&&document.getElementById('sky-fade').style.opacity==='0'"))
    # a smooth line over rock (Dec 2026): in the canyons of Dust Landing the camera never jumps and stays above the rock
    for mid in ['dust-landing','swarm-waking','hollow-colony']:
        start(mid); W(1500)
        r=J("""()=>{ const s=SKY.shot; if(!s||!s.rise) return null; const L=V3.look, ty=Math.max(0,v3H(L.x,L.z)), N=400, dur=s.rise.dur, ys=[]; let under=99;
          for(let i=0;i<=N;i++){ const T=i/N*dur, q=skyPose(s,T), hd=q.dist*Math.cos(q.p), cx=L.x+hd*Math.sin(q.a), cz=L.z+hd*Math.cos(q.a), y=ty+q.dist*Math.sin(q.p)+skyRiseAt(s,T); ys.push(y); under=Math.min(under,y-v3H(cx,cz)); }
          let jerk=0; for(let i=1;i<N;i++) jerk=Math.max(jerk,Math.abs(ys[i+1]-2*ys[i]+ys[i-1])/((dur/N)**2));
          return [+jerk.toFixed(2),+under.toFixed(2)]; }""")
        print('   ', mid, 'jerk, lowest above rock', r)
        check(mid+': the opening camera moves in a smooth line, above the rock', r and r[0]<25 and r[1]>0.6, r)
        pg.keyboard.press('Escape'); W(200)
    start('rogue-cold-harvest'); W(500)
    check('no opening shot in Cold Harvest (the crew starts in a corridor)', J("()=>!SKY.shot&&!G.skyHold"))
    start('hold-kappa',False); W(500)
    check('no shot in 2D', J("()=>!SKY.shot&&!G.skyHold&&G.time>0"))
    J("()=>{ lightSet.shots=false; applyLight(); }"); start('hold-kappa'); W(500)
    check('no shot when switched off in Settings', J("()=>!SKY.shot&&!G.skyHold&&SKY3D.on===false"))
    J("()=>{ lightSet.shots=true; applyLight(); }")
    r=J("()=>{ const t=Object.values(TRAINING).find(m=>m&&m.id==='training-corps'); if(!t) return 'none'; V3.on=true; __hc.startMission(t,{demo:true}); return [!!SKY.shot,!!G.skyHold]; }")
    check('no shot in Watch mode', r==[False,False], r)
    b.close()
real=[e for e in errs if 'GPU stall' not in e]
check('no page errors', not real, real[:3])
print('ALL OK' if ok else 'SOME FAILED')
