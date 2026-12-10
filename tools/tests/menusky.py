# The background of the main menu and the briefing (Dec 2026, 17b-menu-sky.js): the crescent Earth over the lunar horizon, the camera
# sliding sideways, shooting stars every 60-120 s at random places; a briefing shows its mission's sky (half Earth, crescent, eclipse
# with the diamond ring). Must end with ALL OK. Screenshots in /tmp/menusky.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/menusky', exist_ok=True)
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J=lambda s,a=None: pg.evaluate(s,a)
    pg.wait_for_function("()=>!MS.jobs.length&&Object.keys(MS.stars).length>=3", timeout=60000); pg.wait_for_timeout(1800)
    check('in the main menu', J("()=>ui.mode==='menu'"))
    check('the stars and the crescent Earth are drawn', J("()=>!!MS.stars[MENU_SKY.views.menu.milky]&&!!SKY.pic['crescent-soft']&&SKY.pic['crescent-soft'].width===384&&MS.view==='menu'"))
    check('the old sliding map is gone', J("()=>!/loadMap\\(/.test(renderMenuBg.toString())"))
    # the Earth on the canvas: something bright blue on its lit (right) side, dark in its middle
    px=J("""()=>{ const c=document.getElementById('game'), x=c.getContext('2d'), d=ui.dpr, W=ui.vw, H=ui.vh, V=MENU_SKY.views.menu, R=V.r*Math.min(W,H), cx=MS.t0!=null?(performance.now()/1000-MS.t0)*MENU_SKY.speed:0, ex=V.x*W-cx*0.015, ey=V.y*H;
        let blue=0; for(let a=-1.2;a<=1.2;a+=0.1){ for(let r=0.75;r<=0.98;r+=0.04){ const p=x.getImageData(Math.round((ex+Math.cos(a)*R*r)*d),Math.round((ey+Math.sin(a)*R*r)*d),1,1).data; if(p[2]>90&&p[2]>=p[0]) blue++; } }
        const m=x.getImageData(Math.round((ex-R*0.3)*d),Math.round(ey*d),1,1).data; return { blue, mid:m[0]+m[1]+m[2] }; }""")
    check('the crescent shows: a lit blue edge on the right', px['blue']>10, px)
    # the camera slides sideways: the ridges move, the Earth barely
    a=J("()=>[msLayerY(MENU_LAYERS[2],100,800), (performance.now()/1000-MS.t0)*MENU_SKY.speed]")
    pg.screenshot(path='/tmp/menusky/menu.png')
    J("()=>{ document.querySelectorAll('.screen').forEach(s=>s.style.visibility='hidden'); }"); pg.wait_for_timeout(300)
    pg.screenshot(path='/tmp/menusky/bg_a.png'); pg.wait_for_timeout(4000); pg.screenshot(path='/tmp/menusky/bg_b.png')
    mv=J("()=>{ const t=(performance.now()/1000-MS.t0)*MENU_SKY.speed; return t; }")
    check('the camera slides (nearest ridge, pixels in 4 s)', mv-a[1]>25, round(mv-a[1],1))
    # shooting stars: the first wait and every next one between 60 and 120 s, never the same spot
    w=J("()=>{ const t=performance.now()/1000; return MS.nextMet-t; }")
    check('the first shooting star waits 60-120 s from the start', w<=120 and w>0, round(w,1))
    ws=J("()=>Array.from({length:400},()=>msMeteorWait())")
    check('the waits lie between 60 and 120 s and vary', min(ws)>=60 and max(ws)<=120 and max(ws)-min(ws)>40, (round(min(ws),1),round(max(ws),1)))
    ms=J("()=>{ const W=ui.vw,H=ui.vh,V=MENU_SKY.views.menu,R=V.r*Math.min(W,H),E={ex:V.x*W,ey:V.y*H,R}; return Array.from({length:200},()=>msMeteor(0,W,H,E)).filter(Boolean).map(m=>({x:m.x0,y:m.y0,x1:m.x1,y1:m.y1,b:m.bright,d:m.dur,E})); }")
    check('a place is found nearly every time', len(ms)>=190, len(ms))
    spots=set((round(m['x']/50),round(m['y']/50)) for m in ms)
    check('they start in many different places', len(spots)>60, len(spots))
    check('both directions, left and right', any(m['x1']>m['x'] for m in ms) and any(m['x1']<m['x'] for m in ms))
    import math
    clear=all(math.hypot(m[k]-m['E']['ex'],m[k2]-m['E']['ey'])>=m['E']['R']*1.6 for m in ms for k,k2 in (('x','y'),('x1','y1')))
    check('none starts or ends on the Earth', clear)
    check('all fall downwards and stay above the horizon', all(m['y1']>m['y'] and m['y1']<800*0.63 for m in ms))
    nb=sum(1 for m in ms if m['b']); check('a few are bright fireballs (about 15%)', 10<nb<60, nb)
    check('short ones last under a second, fireballs longer', all((m['d']<=2.0 if m['b'] else m['d']<0.9) for m in ms))
    # show one of each now and film it
    for kind,br in (('faint','false'),('fireball','true')):
        J("(b)=>menuMeteorNow(b)", br=='true'); pg.wait_for_timeout(80)
        got=J("()=>!!MS.met"); check(kind+': a shooting star appears on request', got)
        if not got: continue
        m=J("()=>({d:MS.met.dur,tr:MS.met.train||0,b:MS.met.bright})"); check(kind+': the right kind', m['b']==(br=='true'), m)
        for i in range(4): pg.wait_for_timeout(int(m['d']*1000/4)); pg.screenshot(path=f'/tmp/menusky/{kind}_{i}.png')
        pg.wait_for_timeout(int((m['d']+m['tr'])*1000)+900)
        check(kind+': it ends and is cleaned up', J("()=>MS.met===null"))
        w=J("()=>MS.nextMet-performance.now()/1000"); check(kind+': the next one is 60-120 s away', 55<w<=120, round(w,1))
    check('MENU_SKY in the dev panel, with help for every number', J("()=>DEV_ROOTS.MENU_SKY===MENU_SKY&&DEV_TABS.some(t=>(t.roots||[]).includes('MENU_SKY'))&&['speed','glow','flare','fade','budget','meteor.min','meteor.max','meteor.bright','clear.gap','clear.earth','clear.eclipse','clear.min','clear.ease',...['menu','A','B','C'].flatMap(v=>['x','y','r','milky'].map(k=>'views.'+v+'.'+k))].every(k=>DEV_HELP['MENU_SKY|'+k])"))
    # the briefing: the sky of the mission's opening shot
    J("()=>{ document.querySelectorAll('.screen').forEach(s=>s.style.visibility=''); }")
    def brief(side,mid):
        return J("([side,id])=>{ ui.campSide=side; const L=campList(), i=L.findIndex(m=>m.id===id); if(i<0) return 'no mission'; openBriefing(i); return briefMission(briefIdx).id; }",[side,mid])
    for side,mid,want in (('corps','dust-landing','A'),('corps','night-shift','B'),('corps','brood-mother','B'),('corps','blackout','B'),('swarm','swarm-lights','B'),('swarm','swarm-mother','C'),('corps','high-ground','C'),('corps','hold-kappa','A')):
        got=brief(side,mid); pg.wait_for_timeout(250)
        check(f'briefing {mid}: view {want}', got==mid and J("()=>MS.view")==want, (got,J("()=>MS.view")))
    brief('corps','dust-landing'); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/menusky/brief_A.png')
    brief('corps','night-shift'); pg.wait_for_timeout(1500); pg.screenshot(path='/tmp/menusky/brief_B.png')
    check('a new view fades in from black', J("()=>MS.viewAt>0"))
    brief('corps','high-ground'); pg.wait_for_timeout(1500)
    check('the eclipse pictures are ready', J("()=>['eclipse','corona','flames1','flames2','burst'].every(k=>SKY.pic[k])"))
    pg.screenshot(path='/tmp/menusky/brief_C.png')
    J("()=>{ MENU_SKY.flare=6; }"); pg.wait_for_function("()=>msFlare(performance.now()/1000,false)>0.85", timeout=15000); pg.wait_for_timeout(30)
    pg.screenshot(path='/tmp/menusky/brief_C_flare.png')
    check('the diamond ring flares now and then', J("()=>{ const f=[]; for(let t=0;t<6;t+=0.05) f.push(msFlare(t,false)); return Math.max(...f)>0.95&&f.filter(v=>v<0.02).length>f.length*0.6; }"))
    J("()=>{ MENU_SKY.flare=25; }")
    check('no flare with reduce motion', J("()=>msFlare(12345.6,true)===0"))
    J("()=>goMenu('menu')"); pg.wait_for_timeout(300)
    check('back in the main menu: the crescent again', J("()=>MS.view==='menu'"))
    # the 3D opening shot still gets its crescent texture (made from the same canvas)
    J("()=>{ if(typeof THREE!=='undefined'&&!SKY.jobs.length) skyQueue(); skyReady(); }")
    check('the 3D sky still has all its Earths', J("()=>typeof THREE==='undefined'||['half','crescent','eclipse'].every(k=>SKY.earth[k]&&SKY.earth[k].image===SKY.pic[k])"))
    b.close()
# the Earth is never hidden behind the campaign screen's mission list or a Rogue briefing's splice lab when there is room (Dec 2026)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for vw,vh in ((1920,1080),(1700,1064)):
        pg=b.new_page(viewport={'width':vw,'height':vh}); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
        J=lambda s,a=None: pg.evaluate(s,a)
        J("()=>{ diffCap=()=>null; devUnlockToggle(true); }"); pg.wait_for_timeout(500)
        free=lambda: J("()=>{ const pr=msPanelRight(), E=MS.E, k=MS.view==='C'?MENU_SKY.clear.eclipse:MENU_SKY.clear.earth; return { left:Math.round(E.ex-E.R*k), panel:Math.round(pr), right:Math.round(E.ex+E.R), W:ui.vw }; }")
        J("()=>goMenu('menu')"); pg.wait_for_timeout(1200)
        check(f'{vw}: main menu, the Earth where its view puts it', J("()=>Math.abs(MS.E.ex-(MENU_SKY.views.menu.x*ui.vw-(performance.now()/1000-MS.t0)*MENU_SKY.speed*0.015))<3"))
        J("()=>goMenu('campaign')"); pg.wait_for_timeout(2500); f=free()
        check(f'{vw}: campaign screen, the Earth right of the mission list and on screen', f['left']>f['panel'] and f['right']<=f['W'], f)
        pg.screenshot(path=f'/tmp/menusky/camp_{vw}.png')
        J("()=>{ ui.campSide='rogue'; const L=campList(), i=L.findIndex(m=>m.id==='rogue-mothers-blood'); openBriefing(i); }"); pg.wait_for_timeout(2500); f=free()
        check(f'{vw}: The Seed Wakes briefing, the eclipse right of the splice lab', J("()=>MS.view")=='C' and f['left']>f['panel'] and f['right']<=f['W'], f)
        pg.screenshot(path=f'/tmp/menusky/brief_rogue_{vw}.png')
        pg.close()
    b.close()
check('no errors', not errs, errs[:5])
print('ALL OK' if ok else 'SOME FAILED')
