# Faction cursors (Dec 2026, 20c-cursors.js): each faction its own pointer, the pointer follows what lies under it
# (attack in range / out of range, repair, heal, pack, flare, drag, burrow, not allowed, move), edge-scroll arrows,
# the Rogue flicker with taint, dark-mission halo, click pings on the effects canvas, the menu eclipse pointer,
# the Settings switch, and a right-click on a body sends one creature to drag it home.
import sys
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
def start(pg,mid,rogue=False):
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); SKY3D.on=false; const L=[...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS].find(m=>m.id==='%s'); __hc.startMission(L); }"%mid)
    pg.wait_for_timeout(300); J(pg,"()=>{ if(ui.mode==='pause') pause(false); if(__hc.G.vars) __hc.G.vars.cardOpen=false; __hc.G.devPause=true; }")   # the game stands still: nobody walks off or takes the body between two looks; pg.wait_for_timeout(150)
def kindAt(pg,wx,wy):
    # put the mouse on a world spot (2D) and let the cursor look again
    return J(pg,"""()=>{ const G=__hc.G, z=zoom2(); const sx=(%f-G.cam.x)*z, sy=(%f-G.cam.y)*z; ui.mouse.x=sx; ui.mouse.y=sy; ui.mouse.wx=%f; ui.mouse.wy=%f; ui.mouse.inWin=true;
      CUR.nextLook=0; cursorTick(performance.now()); return CUR.kind; }"""%(wx,wy,wx,wy))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(500)
    r=J(pg,"()=>[getComputedStyle(document.body).cursor, document.documentElement.style.getPropertyValue('--hc-hand').slice(0,30)]")
    check('menu eclipse pointer', 'svg' in r[0] and 'svg' in r[1], r[0][:60])
    pg.keyboard.press('Enter')
    # ---- Corps ----
    start(pg,'hold-kappa')
    r=J(pg,"""()=>{ const G=__hc.G, us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); selectEntities(us,false); centerOn(us[0].x,us[0].y);
      const u=us.find(x=>x.def.damage&&!x.def.heal); return [u.id,u.x,u.y,us.length]; }""")
    uid,ux,uy=r[0],r[1],r[2]
    check('corps pointer over ground', kindAt(pg,ux+40,uy+60)=='point')
    check('svg cursor on the canvas', 'data:image/svg' in J(pg,"()=>cv.style.cursor"))
    # an enemy close by and one far away
    r=J(pg,"""()=>{ const G=__hc.G, u=G.ents.find(e=>e.id===%d); const near=makeUnit('drone','swarm',u.x+TILE*1.5,u.y); const far=makeUnit('drone','swarm',u.x+TILE*12,u.y);
      for(const e of [near,far]){ e.passive=true; e.def={...e.def}; } G.seen.fill(1); computeFog(); for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps'&&e.id!==%d) e.x+=TILE*40;
      selectEntities([u],false); return [near.x,near.y,far.x,far.y,isVisible(near),isVisible(far)]; }"""%(uid,uid))
    J(pg,"()=>{ for(const e of __hc.G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.vis=true; isVisible=()=>true; }")
    check('attack in range', kindAt(pg,r[0],r[1]-8)=='attack')
    check('grey out of range', kindAt(pg,r[2],r[3]-8)=='far')
    css=J(pg,"()=>cv.style.cursor"); check('grey reticle colour', '8b92a5' in css.replace('%23','#'))
    J(pg,"()=>{ ui.amove=true; }"); check('attack mode over ground', kindAt(pg,ux+30,uy+90)=='attack'); J(pg,"()=>{ ui.amove=false; }")
    J(pg,"()=>{ ui.flare=true; }"); check('flare', kindAt(pg,ux+30,uy+90)=='flare'); J(pg,"()=>{ ui.flare=false; }")
    # repair, pack and no
    r=J(pg,"""()=>{ const G=__hc.G; const s=G.ents.find(e=>!e.dead&&e.type==='sentry'&&e.faction==='corps')||makeBuilding('sentry','corps',Math.floor(G.ents.find(e=>e.id===%d).x/TILE)+3,Math.floor(G.ents.find(e=>e.id===%d).y/TILE)+3,true);
      let eng=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.def.builder); if(!eng) eng=makeUnit('engineer','corps',s.x-40,s.y); selectEntities([eng],false); s.hp=s.maxHp; s.built=true; return [s.id,s.x,s.y]; }"""%(uid,uid))
    sid,sx,sy=r
    check('pack an undamaged sentry', kindAt(pg,sx,sy)=='pack')
    J(pg,"()=>{ const s=__hc.G.ents.find(e=>e.id===%d); s.hp=s.maxHp*0.5; }"%sid); check('repair a damaged one', kindAt(pg,sx,sy)=='repair')
    J(pg,"()=>{ ui.picking='pack'; }"); check('pack mode over ground = not allowed', kindAt(pg,sx+160,sy+160)=='no'); J(pg,"()=>{ ui.picking=null; }")
    # heal
    r=J(pg,"""()=>{ const G=__hc.G; let m=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.def.heal); if(!m) m=makeUnit('medic','corps',%f,%f); const w=makeUnit('trooper','corps',m.x+30,m.y+30); w.hp=w.maxHp*0.4; selectEntities([m],false); return [w.x,w.y]; }"""%(ux,uy))
    check('heal a wounded soldier', kindAt(pg,r[0],r[1]-8)=='heal')
    # building selected: rally
    J(pg,"()=>{ const h=__hc.G.ents.find(e=>!e.dead&&e.kind==='building'&&e.faction==='corps'&&(e.def.trains||e.def.reinforce)); selectEntities(h?[h]:[],false); window.__hasHq=!!h; }")
    if J(pg,"()=>window.__hasHq"): check('rally point with a building', kindAt(pg,ux+30,uy+90)=='move')
    # hold fire badge and click ping
    J(pg,"()=>{ const G=__hc.G; const u=G.ents.find(e=>e.id===%d); selectEntities([u],false); u.quiet=true; CUR.overGame=true; }"%uid)
    kindAt(pg,ux+30,uy+90)
    cv_box=J(pg,"()=>[ui.mouse.x,ui.mouse.y]")
    pg.mouse.move(cv_box[0],cv_box[1]); pg.mouse.down(button='right'); pg.mouse.up(button='right'); pg.wait_for_timeout(60)
    check('click ping', J(pg,"()=>CUR.pings.length")>=1)
    px=J(pg,"""()=>{ const c=document.getElementById('cursor-fx'), x=c.getContext('2d'), d=ui.dpr||1; const im=x.getImageData((ui.mouse.x-30)*d,(ui.mouse.y-30)*d,70*d,70*d).data; let n=0; for(let i=3;i<im.length;i+=4) if(im[i]>20) n++; return n; }""")
    check('ping and badge drawn on the effects canvas', px>20, px)
    pg.screenshot(path='/home/claude/scratch/cursor-corps.png', clip={'x':cv_box[0]-80,'y':cv_box[1]-80,'width':180,'height':180})
    # edge scroll
    r=J(pg,"()=>{ ui.mouse.x=ui.vw-3; ui.mouse.y=ui.vh/2; ui.mouse.inWin=true; cursorTick(performance.now()); return [document.body.classList.contains('hc-edge'), cv.style.cursor.includes('rotate(0'), getComputedStyle(document.getElementById('topbar')).cursor.slice(0,20)]; }")
    check('edge arrow (right)', r[0] and r[1], r)
    r=J(pg,"()=>{ ui.mouse.x=3; ui.mouse.y=3; cursorTick(performance.now()); return [cv.style.cursor.includes('rotate(225'), getComputedStyle(document.getElementById('topbar')).cursor.includes('rotate(225')]; }")
    check('edge arrow up-left, over the top bar too', r[0] and r[1], r)
    r=J(pg,"()=>{ ui.mouse.x=600; ui.mouse.y=400; cursorTick(performance.now()); return document.body.classList.contains('hc-edge'); }")
    check('arrow gone away from the edge', not r)
    # settings switch
    r=J(pg,"()=>{ lightSet.cursors=false; applyLight(); cursorTick(performance.now()); const off=[cv.style.cursor, getComputedStyle(document.body).cursor]; lightSet.cursors=true; applyLight(); cursorTick(performance.now()); return [off, cv.style.cursor.slice(0,20)]; }")
    check('settings switch off and on', r[0][0]=='' and r[0][1] in ('default','auto') and 'url' in r[1], r)
    check('settings row', J(pg,"()=>LIGHT_SET.some(o=>o.k==='cursors')"))
    check('png fallback made', J(pg,"()=>[...CUR_PNG.values()].some(v=>v&&v.startsWith('data:image/png'))"))
    # ---- dark mission halo ----
    start(pg,'blackout')
    J(pg,"()=>{ const us=__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); selectEntities(us,false); centerOn(us[0].x,us[0].y); }")
    J(pg,"()=>{ ui.mouse.x=600; ui.mouse.y=400; ui.mouse.inWin=true; CUR.nextLook=0; cursorTick(performance.now()); }")
    check('dark halo', 'radialGradient' in J(pg,"()=>decodeURIComponent(cv.style.cursor)"))
    # ---- Mycelium ----
    start(pg,'swarm-waking')
    r=J(pg,"""()=>{ const G=__hc.G; const us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss&&!e.def.seed&&!e.avatar); selectEntities(us,false); centerOn(us[0].x,us[0].y);
      const u=us[0]; return [u.id,u.x,u.y,us.length]; }""")
    sw,sx,sy=r[0],r[1],r[2]
    check('mycelium claw', kindAt(pg,sx+50,sy+50)=='point' and 'C8 8' in J(pg,"()=>decodeURIComponent(cv.style.cursor)"))
    r=J(pg,"""()=>{ const G=__hc.G; G.seen.fill(1); const s=makeUnit('trooper','corps',%f+60,%f); makeBody(s); s.dead=true; return G.ents.filter(e=>!e.dead&&e.kind==='body').map(b=>[b.x,b.y,b.carrier?1:0,b.home?1:0]); }"""%(sx,sy))
    bodies=[x for x in r if not x[2] and not x[3]]
    if bodies:
        bx,by=bodies[-1][0],bodies[-1][1]
        check('drag hook over a body', kindAt(pg,bx,by)=='drag')
        r=J(pg,"()=>{ swarmRight(%f,%f); const G=__hc.G; return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.claimMode==='haul').length; }"%(bx,by))
        check('right-click on the body: one drags it home', r>=1, r)
    else: check('a body to drag', False, r)
    J(pg,"()=>{ ui.burrow=true; }"); check('burrow', kindAt(pg,sx+50,sy+50)=='burrow'); J(pg,"()=>{ ui.burrow=false; ui.rallyPick=true; }")
    check('gathering point', kindAt(pg,sx+50,sy+50)=='move'); J(pg,"()=>{ ui.rallyPick=false; }")
    J(pg,"()=>{ CUR.overGame=true; }"); pg.wait_for_timeout(100)
    pg.screenshot(path='/home/claude/scratch/cursor-swarm.png')
    # ---- Rogue ----
    J(pg,"()=>{ if(typeof devUnlock==='function') try{ devUnlock(); }catch(e){} }")
    start(pg,'rogue-dead-air',True)
    r=J(pg,"""()=>{ const G=__hc.G; const crew=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.crew); selectEntities(crew,false); centerOn(crew[0].x,crew[0].y); return [crew.length, markOf(G.mission)]; }""")
    check('rogue mission', r[0]>0 and r[1]=='rogue', r)
    J(pg,"()=>{ ui.mouse.x=600; ui.mouse.y=400; ui.mouse.inWin=true; CUR.nextLook=0; cursorTick(performance.now()); }")
    check('rogue pointer (armband)', 'M3.8 10' in J(pg,"()=>decodeURIComponent(cv.style.cursor)"))
    r=J(pg,"""()=>{ const G=__hc.G; for(const u of G.sel) u.vet.taint=95; let n=0, t=performance.now(); for(let i=0;i<400;i++){ t+=33; cursorTick(t); if(CUR.glitchT>0&&decodeURIComponent(cv.style.cursor).includes('opacity=".5"')) n++; }
      for(const u of G.sel) u.vet.taint=0; let m=0; for(let i=0;i<200;i++){ t+=33; cursorTick(t); if(decodeURIComponent(cv.style.cursor).includes('opacity=".5"')) m++; } return [n,m]; }""")
    check('flicker with high taint, none without', r[0]>3 and r[1]<=3, r)
    # ---- 3D: the cursor still follows the canvas ----
    start(pg,'hold-kappa'); pg.keyboard.press('F3'); pg.wait_for_timeout(1200)
    J(pg,"()=>{ const us=__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); selectEntities(us,false); centerOn(us[0].x,us[0].y); }")
    pg.mouse.move(683,420); pg.wait_for_timeout(200)
    check('3D: cursor on the canvas', J(pg,"()=>v3Active()") and 'svg' in J(pg,"()=>cv.style.cursor"))
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    # ---- the faction pointer outside the battlefield (Dec 2026): command bar, top bar, pause, Settings ----
    dec=lambda sel: J(pg,"()=>{ cursorTick(performance.now()); const e=document.querySelector('%s'); return e?decodeURIComponent(getComputedStyle(e).cursor):''; }"%sel)
    J(pg,"()=>{ ui.mouse.x=600; ui.mouse.y=400; }")
    c=dec('#hud'); check('corps pointer over the command bar', 'M4 12 L12 13' in c, c[:80])
    c=dec('.cmd'); check('corps pointer (lit) over a command button', 'M4 12 L12 13' in c and 'filter' in c, c[:80])
    c=dec('#topbar'); check('corps pointer over the top bar', 'M4 12 L12 13' in c)
    J(pg,"()=>pause(true)"); c=dec('#p-resume'); check('pause menu keeps the faction', 'M4 12 L12 13' in c, c[:80])
    J(pg,"()=>openSettings()"); c=dec('#s-settings'); check('Settings in a mission keeps the faction', 'M4 12 L12 13' in c, c[:80])
    J(pg,"()=>{ show('pause'); pause(false); }")
    start(pg,'swarm-waking'); c=dec('#hud'); check('mycelium pointer over the command bar', 'C8 8' in c, c[:80])
    J(pg,"()=>pause(true)"); J(pg,"()=>openSettings()"); c=dec('#s-settings'); check('Settings while playing the Mycelium', 'C8 8' in c)
    J(pg,"()=>{ show('pause'); pause(false); }")
    # back to the menu: the canvas cursor goes
    J(pg,"()=>{ goMenu('menu'); }"); pg.wait_for_timeout(150)
    check('menu: no game cursor', J(pg,"()=>cv.style.cursor")=='')
    c=dec('#s-menu'); check('main menu: eclipse pointer', '#161a21' in c and 'M4 12 L12 13' not in c and 'C8 8' not in c)
    J(pg,"()=>openSettings()"); c=dec('#s-settings'); check('Settings from the main menu: eclipse pointer', '#161a21' in c); J(pg,"()=>goMenu('menu')")
    # the campaign screen: the side you picked
    for side,mark in (('swarm','C8 8'),('rogue','M3.8 10'),('corps','M4 12 L12 13')):
        J(pg,"()=>{ goMenu('campaign'); document.querySelector('[data-side=\"%s\"]').click(); }"%side)
        c=dec('#s-campaign'); check('campaign screen: %s pointer'%side, mark in c, c[:80])
    J(pg,"()=>{ ui.campSide='swarm'; buildCampaign(); document.querySelector('#mission-list [data-mission=\"0\"]').click(); }"); pg.wait_for_timeout(150)
    c=dec('#s-brief'); check('briefing: the mission\'s faction', not J(pg,"()=>document.getElementById('s-brief').hidden") and 'C8 8' in c, c[:80])
    J(pg,"()=>goMenu('menu')")
    errs=[e for e in errs if 'favicon' not in e and 'Failed to load resource' not in e]
    check('no errors', not errs, errs[:5])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
