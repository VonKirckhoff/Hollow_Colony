# A hive that shuts itself (Dec 2026, HIVE_SHELL in 12-brood-director.js): petals fold over it at evenly spread marks of its health
# (closings per difficulty), it takes less damage and births a brood; the other hives come at the first hit (swarm.helpAt); a last brood
# breaks out when it caves in (swarm.lastBrood, G.hiveBursts). Only in Dust Landing, The Hollow Colony, Blackout and High Ground.
from playwright.sync_api import sync_playwright
import os
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
os.makedirs('/tmp/hiveshell',exist_ok=True)
SETUP="""([id,diff])=>{ localStorage.removeItem('hc-view3d'); ui.diff=diff; startMission(MISSIONS.find(m=>m.id===id)); const G=__hc.G; G.triggers=[]; G.skyHold=false; G.api&&0;
  for(const e of G.ents) if(e.kind==='unit'){ if(e.faction==='swarm') e.dead=true; else { e.invuln=true; e.quiet=true; } }
  const h=window._h=hives()[0]; window._u=makeUnit('trooper','corps',h.x+7*TILE,h.y); _u.invuln=true; _u.quiet=true; _u.order={type:'hold'}; _u.stance='hold';
  window.sw=()=>__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm').length; window.step=s=>{ for(let i=0;i<s*30;i++) __hc.update(1/30); }; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    on=pg.evaluate("()=>MISSIONS.filter(m=>m.swarm&&m.swarm.shell).map(m=>m.id)")
    check('only the four Corps missions with weak hives', sorted(on)==['blackout','dust-landing','high-ground','hollow-colony'], on)
    pg.evaluate(SETUP,['blackout','normal'])
    r=pg.evaluate("()=>{ const h=_h, n0=sw(); damage(h,h.maxHp*0.5,_u); const f=h.hp/h.maxHp, shut=hiveShut(h), n1=sw(), a=h.hp; damage(h,100,_u); return [f,shut,n1-n0,a-h.hp,!!h.calledHelp,__hc.G.ents.filter(e=>!e.dead&&e.role==='wave').map(e=>dist(e,h)/TILE)]; }")
    check('a big hit stops at 75% and shuts it', abs(r[0]-0.75)<1e-6 and r[1], r[:2]); check('it births a brood', r[2]>0, r[2]); check('a shut hive takes 15%', abs(r[3]-15)<0.01, r[3])
    check('the first hit calls the other hives, and they send it', r[4] and len(r[5])>0 and min(r[5])>5, r[5])
    r=pg.evaluate("()=>{ const h=_h, c=[]; for(let i=0;i<3;i++){ step(HIVE_SHELL.time+1); c.push(hiveShut(h)); damage(h,h.hp-1,_u); c.push(+(h.hp/h.maxHp).toFixed(2)); } return [c,h.shutN]; }")
    check('it opens again and shuts at 50 and 25%, then no more', r[0][0]==False and r[0][1]==0.5 and r[0][3]==0.25 and r[0][5]<0.01 and r[1]==3, r)
    r=pg.evaluate("()=>{ const h=_h, G=__hc.G; step(1); for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; G.swarm.nextWave=1e9; damage(h,1e5,_u); const booked=G.hiveBursts.length, n0=sw(), s=JSON.stringify(encodeGame().G.hiveBursts||null); step(HIVE_DEATH.scream+0.3); return [h.dead,booked,n0,G.ents.filter(e=>!e.dead&&e.role==='hunt').length,G.hiveBursts.length,s.length>10]; }")
    check('a last brood breaks out once it caves in', r[0] and r[1]==1 and r[2]==0 and r[3]>0 and r[4]==0, r); check('a waiting last brood is saved', r[5])
    pg.evaluate(SETUP,['blackout','easy']); r=pg.evaluate("()=>{ damage(_h,_h.maxHp*0.6,_u); return _h.hp/_h.maxHp; }"); check('Easy: two closings, the first at 67%', abs(r-2/3)<1e-6, r)
    pg.evaluate(SETUP,['burn-the-brood','normal']); r=pg.evaluate("()=>{ damage(_h,_h.maxHp*0.5,_u); return [_h.hp/_h.maxHp,hiveShut(_h),!!_h.calledHelp]; }"); check('Burn the Brood: as before', abs(r[0]-0.5)<1e-6 and not r[1] , r)
    # save and load while shut
    pg.evaluate(SETUP,['hollow-colony','normal']); r=pg.evaluate("()=>{ damage(_h,_h.maxHp*0.5,_u); step(1); const id=_h.id, s=JSON.parse(JSON.stringify(encodeGame())), e=s.ents.find(e=>e.id===id); return [e.shutN,e.shutT>s.time]; }"); check('saved while shut', r==[1,True], r)
    # the look
    pg.evaluate("()=>{ const G=__hc.G; G.fx=[]; G.speed=0; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; centerOn(_h.x,_h.y); }")
    pg.wait_for_timeout(300); pg.screenshot(path='/tmp/hiveshell/2d-shut.png',clip={'x':433,'y':200,'width':500,'height':400})
    pg.keyboard.press('F3'); pg.wait_for_timeout(1500)
    r=pg.evaluate("()=>{ render(performance.now()); const g=V3.objs.get(_h); return g?g.userData.petals.filter(p=>p.visible).length:null; }"); check('3D: seven petals closed', r==7, r)
    pg.screenshot(path='/tmp/hiveshell/3d-shut.png',clip={'x':433,'y':200,'width':500,'height':400})
    pg.evaluate("()=>{ _h.shutAt=G.time-0.25; render(performance.now()); }"); pg.wait_for_timeout(600); pg.screenshot(path='/tmp/hiveshell/3d-half.png',clip={'x':433,'y':200,'width':500,'height':400})
    pg.evaluate("()=>{ _h.shutT=G.time-9; render(performance.now()); }"); pg.wait_for_timeout(600); check('3D: open again', pg.evaluate("()=>V3.objs.get(_h).userData.petals.every(p=>!p.visible)")); pg.screenshot(path='/tmp/hiveshell/3d-open.png',clip={'x':433,'y':200,'width':500,'height':400})
    check('no page errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'SOME FAILED')
