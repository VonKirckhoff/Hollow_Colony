# The objective band (Dec 2026, OBJ_BAND in 18-hud.js): a reached objective shows OBJECTIVE COMPLETE at the top of the screen with
# the objective's text, below the boss bar when that shows, two reached at once queue up, a new mission clears it. Must end with ALL OK.
from playwright.sync_api import sync_playwright
import sys
errs=[]; ok=True; SHOT=sys.argv[1] if len(sys.argv)>1 else None
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1200,'height':760}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ startMission(MISSIONS.find(m=>m.id==='hold-kappa')); OBJ_BAND.time=1.2; OBJ_BAND.gap=0.2; }"); pg.wait_for_timeout(300)
    r=J(pg,"()=>{ const G=__hc.G, o=G.objectives.filter(o=>o.state==='active'); return o.map(o=>o.id); }")
    check('mission has active objectives', len(r)>=2, r)
    J(pg,f"()=>{{ const A=__hc.G.api; A.complete('{r[0]}'); A.complete('{r[1]}'); }}")
    pg.wait_for_timeout(500)
    r1=J(pg,"""()=>{ const el=document.querySelector('#obj-band'), b=el.getBoundingClientRect(), tb=document.querySelector('#topbar').getBoundingClientRect(); return [el.hidden, el.classList.contains('show'), el.querySelector('.ob-t').textContent, el.querySelector('.ob-s').textContent, Math.round(b.top), Math.round(tb.bottom), Math.round(b.left+b.width/2), innerWidth/2, obBand.q.length]; }""")
    if SHOT: pg.screenshot(path=SHOT+'/objband.png',clip={'x':300,'y':0,'width':600,'height':160})
    check('band shows OBJECTIVE COMPLETE + the objective, at the top under the top bar, centred, the second queued', (not r1[0]) and r1[1] and r1[2]=='OBJECTIVE COMPLETE' and len(r1[3])>3 and r1[5]<=r1[4]<130 and abs(r1[6]-r1[7])<3 and r1[8]==1, r1)
    pg.wait_for_timeout(1300)
    r2=J(pg,"()=>{ const el=document.querySelector('#obj-band'); return [el.hidden, el.querySelector('.ob-s').textContent, obBand.q.length]; }")
    check('the second one follows', (not r2[0]) and r2[1]!=r1[3] and r2[2]==0, r2)
    pg.wait_for_timeout(1600)
    r3=J(pg,"()=>[document.querySelector('#obj-band').hidden, obBand.busy]")
    check('then it is gone', r3[0] and not r3[1], r3)
    J(pg,"()=>{ document.querySelector('#bossbar').hidden=false; objBand({text:'Kill the Matron'}); }"); pg.wait_for_timeout(200)
    r4=J(pg,"()=>{ const a=document.querySelector('#obj-band').getBoundingClientRect(), bb=document.querySelector('#bossbar').getBoundingClientRect(); return [Math.round(a.top),Math.round(bb.bottom)]; }")
    check('below the boss bar when it shows', r4[0]>=r4[1]-1, r4)
    J(pg,"()=>{ objBand({text:'x'}); startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }"); pg.wait_for_timeout(200)
    r5=J(pg,"()=>[document.querySelector('#obj-band').hidden, obBand.q.length]")
    check('a new mission clears it', r5[0] and r5[1]==0, r5)
    r6=J(pg,"()=>Object.keys(OBJ_BAND).filter(k=>!DEV_HELP['OBJ_BAND|'+k])")
    check('dev panel help', r6==[], r6)
    check('no errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
