# The moon round the map in 3D (Dec 2026, 33d-view3d-scenery.js): the land past the rock border, landmarks, the mood of a mission, dust.
# Must end with ALL OK. Screenshots in /tmp/scenery3d.
import os, sys
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/scenery3d', exist_ok=True)
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
ALL="[...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS]"
# one mission per map (and a dark one, a Swarm one with veins)
PICK=[('dust-landing','canyons'),('hold-kappa','kappa'),('burn-the-brood','maw'),('hollow-colony','hollow'),('blackout','mare'),('dead-signal','convoy'),('brood-mother','depths'),('high-ground','high'),('night-shift','kappa'),('swarm-waking','canyons')]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J=lambda s,a=None: pg.evaluate(s,a)
    J("()=>{ lightSet.shots=false; applyLight(); }")   # the opening shot is tested in sky3d.py
    # the tables: every mission has a mood (or the default), every map its landmarks, every landmark a known kind
    r=J("()=>{ const kinds=['dome','ruin','mast','dish','beacons','headframe','gantry','plume','crystals','veins'], bad=[];"
        " for(const m of "+ALL+"){ const s=SCENERY_MISSIONS[m.id]; if(s&&!SCENERY_MOODS[s.mood]) bad.push('mood '+m.id); if(!SCENERY_MAPS[m.map]) bad.push('map '+m.map); for(const q of (s&&s.add)||[]) if(!kinds.includes(q.k)) bad.push(m.id+' '+q.k); }"
        " for(const [k,v] of Object.entries(SCENERY_MAPS)) for(const q of v.pieces) if(!kinds.includes(q.k)||!'nsew'.includes(q.side)) bad.push(k+' '+q.k);"
        " const missing=["+ALL+"].filter(m=>m&&m.id&&!SCENERY_MISSIONS[m.id]).map(m=>m.id); return [bad,missing]; }")
    check('every map and mood known, every landmark a known kind', not r[0], r[0])
    check('every campaign mission has its own mood', not r[1], r[1])
    check('the setting is in Menu → Settings', J("()=>LIGHT_SET.some(o=>o.k==='scenery'&&o.check&&o.def===true)"))
    check('SCENERY3D in the dev panel, with help for every key', J("()=>DEV_ROOTS.SCENERY3D===SCENERY3D&&Object.keys(SCENERY3D).every(k=>DEV_HELP['SCENERY3D|'+k])"))
    for mid,mapk in PICK:
        J("([id])=>{ localStorage.setItem('hc-view3d','true'); V3.on=true; __hc.startMission("+ALL+".find(m=>m.id===id)); }",[mid])
        pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(150); J("()=>{ if(ui.mode==='pause') pause(false); }"); pg.wait_for_timeout(1800)
        s=J("""()=>{ v3SceneryFinish(); render(performance.now()); const S=V3.scen, G=__hc.G; if(!S) return null; const p=S.land.geometry.attributes.position, R=S.rect; let hole=0, holeBad=0, edgeMax=0;
          for(let k=0;k<p.count;k++){ const x=p.getX(k), z=p.getZ(k), y=p.getY(k); const inside=x>R.x0+0.01&&x<R.x1-0.01&&z>R.z0+0.01&&z<R.z1-0.01;
            if(inside){ hole++; if(y>-5) holeBad++; } else if(v3ScOut(R,x,z)<0.01) edgeMax=Math.max(edgeMax,Math.abs(y-v3H(clamp(x,R.x0,R.x1),clamp(z,R.z0,R.z1)))); }
          const def=SCENERY_MAPS[G.mission.map], add=(SCENERY_MISSIONS[G.mission.id]||{}).add||[], want=def.pieces.length+add.length;
          const kids=S.group.children.filter(o=>o.userData.kind).length, M=sceneryMood();
          const onLand=S.pieces.every(q=>Math.abs(q.y-v3ScHeight(S,q.x,q.z))<0.01);
          return { map:G.mission.map, want, kids, lamps:S.lamps.length, hole, holeBad, edge:+edgeMax.toFixed(3), onLand, verts:p.count,
            sun:'#'+V3.sun.color.getHexString(), moodSun:M.sun, sky:'#'+V3.hemi.color.getHexString(), moodSky:M.sky, dark:!!G.mission.dark, dim:v3ScU().scDim.value,
            cave:S.cave, pit:!!S.pit, wisp:!!S.wisp&&S.wisp.visible, inG:V3.g.children.filter(o=>o.name==='scenery').length,
            pick:S.land.raycast.toString().length<20, big:S.big.length, out:[+V3.u.out.value.x.toFixed(3),V3.u.out.value.z], hmax:Math.max(...Array.from(p.array).filter((v,i)=>i%3===1)) }; }""")
        if not s: check(mid+': built', False); continue
        check(mid+': built for its map', s['map']==mapk, s['map'])
        check(mid+': every landmark placed', s['kids']==s['want'], [s['kids'],s['want'],s['lamps']])
        check(mid+': the land sinks under the map and meets the rock border', s['holeBad']==0 and s['hole']>0 and s['edge']<0.08, [s['hole'],s['holeBad'],s['edge']])
        check(mid+': landmarks stand on the land', s['onLand'])
        check(mid+': the mood lights it', s['sun']==s['moodSun'].lower() and s['sky']==s['moodSky'].lower(), [s['sun'],s['moodSun'],s['sky']])
        want_dim=max(0.22,1-232/255) if s['dark'] else 1-140/255
        check(mid+': dimmed like a place seen before', abs(s['dim']-want_dim)<0.01, [s['dim'],want_dim])
        check(mid+': once, not clickable, dust on', s['inG']==1 and s['pick'] and s['wisp'], [s['inG'],s['pick'],s['wisp']])
        check(mid+': the rock border turns into the land (its darkness)', s['out'][1]==1 and abs(s['out'][0]-(1-s['dim']))<0.01, [s['out'],s['dim']])
        if mapk!='depths': check(mid+': big craters and hills outside', s['big']>=4 and s['hmax']>8, [s['big'],round(s['hmax'],1)])
        if mapk=='depths': check(mid+': a pit open to the sky (Dec 2026), no cave', s['pit'] and not s['cave'])
        # look out over the edge (north) and keep a picture
        J("()=>{ const m=__hc.G.map; VIEW3D.pitch=40; VIEW3D.dist=34; V3.yaw=0; V3.yawR=0; __hc.G.devReveal=true; computeFog(); centerOn(m.w/2*TILE,6*TILE); }")
        pg.wait_for_timeout(2200); pg.screenshot(path=f'/tmp/scenery3d/{mid}.png')
    # the Explored areas setting darkens the land outside with the map; the switch hides land, landmarks and dust, the mood stays
    r=J("()=>{ const a=v3ScU().scDim.value; lightSet.fog=1.3; applyLight(); render(performance.now()); const b=v3ScU().scDim.value; lightSet.fog=1; applyLight(); return [a,b]; }")
    check('Explored areas setting darkens it too', r[1]<r[0]-0.05, r)
    r=J("""()=>{ lightSet.scenery=false; applyLight(); render(performance.now()); const S=V3.scen, off=[S.group.visible,S.wisp.visible,'#'+V3.sun.color.getHexString()];
      lightSet.scenery=true; applyLight(); render(performance.now()); return [off,[S.group.visible,S.wisp.visible]]; }""")
    check('switched off: no land, landmarks or dust', r[0][0] is False and r[0][1] is False, r)
    check('switched on again', r[1]==[True,True], r)
    check('switched off: the rock border stays as it was', J("()=>{ lightSet.scenery=false; applyLight(); render(performance.now()); const z=V3.u.out.value.z; lightSet.scenery=true; applyLight(); render(performance.now()); return [z,V3.u.out.value.z]; }")==[0,1])
    check('the switch is saved', J("()=>{ lightSet.scenery=false; store.set('hc-light',lightSet); const v=store.get('hc-light',{}).scenery; lightSet.scenery=true; store.set('hc-light',lightSet); applyLight(); return v; }") is False)
    # a new mission builds it anew (one group, the old one is gone with V3.g)
    J("()=>{ __hc.startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }"); pg.wait_for_timeout(1500)
    check('a new mission: built once again', J("()=>V3.g.children.filter(o=>o.name==='scenery').length")==1)
    # 2D is unchanged
    pg.keyboard.press('F3'); pg.wait_for_timeout(500)
    check('2D view still draws', J("()=>!V3.on&&document.getElementById('game3d').style.display==='none'"))
    b.close()
real=[e for e in errs if 'GPU stall' not in e]
check('no page errors', not real, real[:3])
print('ALL OK' if ok else 'SOME FAILED')
