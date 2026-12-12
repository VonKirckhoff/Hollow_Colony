# The soldiers' natural gait in 3D (Dec 2026, GAIT3D): deeper knee bend, the boot rolling heel to toe and flat under a bent knee,
# a forward lean around his own side axis, a hip sway; toned down the same night: every soldier his own pace (start, rate, stride), easing into and out of
# the walk; standing still, downed and the risen keep their own pose; on:false = the old walk.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); localStorage.setItem('hc-shots','0'); startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); J(pg,"()=>{ if(ui.mode==='pause') pause(false); }")
    pg.keyboard.press('F3'); pg.wait_for_timeout(800)
    r=J(pg,"""()=>{ const G=__hc.G, u=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.type==='trooper'); window._u=u; render(performance.now()); const g=V3.objs.get(u), U=g.userData;
      const pose=(mv,T)=>{ u.moving=mv; v3Pose(u,g,T); return { lean:+g.rotation.x.toFixed(3), order:g.rotation.order, knee:Math.max(...U.legs.map(l=>l.userData.knee.rotation.x)), boot:Math.max(...U.legs.map(l=>Math.abs(l.userData.knee.userData.boot.rotation.x))), z:g.rotation.z }; };
      let T=100, maxK=0, maxB=0, minZ=9, maxZ=-9, lean=0, ord='';
      for(let i=0;i<60;i++){ T+=1/60; const q=pose(true,T); maxK=Math.max(maxK,q.knee); maxB=Math.max(maxB,q.boot); minZ=Math.min(minZ,q.z); maxZ=Math.max(maxZ,q.z); lean=q.lean; ord=q.order; }
      let st; for(let i=0;i<90;i++){ T+=1/60; st=pose(false,T); }
      const first=(()=>{ U.gw=0; T+=1/60; return pose(true,T).lean; })(); for(let i=0;i<90;i++){ T+=1/60; pose(false,T); }
      u.downed=true; const dn=pose(true,T+2); u.downed=false; u.moving=false;
      GAIT3D.on=false; let oldK=0, oldB=0; for(let i=0;i<60;i++){ T+=1/60; const q=pose(true,T); oldK=Math.max(oldK,q.knee); oldB=Math.max(oldB,q.boot); } GAIT3D.on=true; for(let i=0;i<90;i++){ T+=1/60; pose(false,T); }
      return { soldier:!!U.soldier, maxK:+maxK.toFixed(2), maxB:+maxB.toFixed(2), sway:+(maxZ-minZ).toFixed(3), lean, ord, still:[+st.lean.toFixed(4),st.order,+st.boot.toFixed(4)], first:+first.toFixed(4), downed:[+dn.lean.toFixed(2),dn.order], old:[+oldK.toFixed(2),+oldB.toFixed(2)] }; }""")
    check('the soldier model is marked', r['soldier'], r)
    check('walking: deeper knee bend, the boot rolls, a forward lean around his own axis, a hip sway', r['maxK']>0.6 and r['maxB']>0.08 and r['lean']>0.03 and r['ord']=='YXZ' and r['sway']>0.012, r)
    check('standing still: upright, boots level', r['still'][0]==0 and r['still'][1]=='XYZ' and r['still'][2]<0.002, r)
    check('he eases into the walk (no sudden lean)', 0<=r['first']<0.01, r)
    check('downed: lies as before', r['downed'][0]<-1.3 and r['downed'][1]=='XYZ', r)
    check('GAIT3D.on false: the old walk', r['old'][0]<0.65 and r['old'][1]==0, r)
    # every soldier his own pace: same moment, different phase and rate
    r=J(pg,"""()=>{ const L=__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps').slice(0,4); render(performance.now()); let T=500;
      for(let i=0;i<120;i++){ T+=1/60; for(const u of L){ u.moving=true; v3Pose(u,V3.objs.get(u),T); } }
      const ph=L.map(u=>V3.objs.get(u).userData.gp%(Math.PI*2)); for(const u of L) u.moving=false; let d=9; for(let a=0;a<ph.length;a++) for(let b=a+1;b<ph.length;b++){ const x=Math.abs(ph[a]-ph[b]); d=Math.min(d,Math.min(x,Math.PI*2-x)); }
      return [L.length, +d.toFixed(2), ph.map(v=>+v.toFixed(2))]; }""")
    check('soldiers do not walk in step', r[0]>=3 and r[1]>0.15, r)
    # the risen keep their shamble
    r=J(pg,"""()=>{ const u=makeUnit('trooper','corps',_u.x+40,_u.y); u.vet={ name:'Test', rank:0, risen:true }; render(performance.now()); const g=V3.objs.get(u); if(!g) return null; u.moving=true; let T=200; for(let i=0;i<20;i++){ T+=1/60; v3Pose(u,g,T); }
      return [g.rotation.order, Math.max(...g.userData.legs.map(l=>Math.abs(l.userData.knee.userData.boot.rotation.x)))]; }""")
    check('the risen shamble without the gait', r and r[0]=='XYZ' and r[1]==0, r)
    # a side view of a walking squad
    J(pg,"""()=>{ const G=__hc.G, u=_u; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; VIEW3D.minDist=2; VIEW3D.minPitch=10; V3.yaw=90; VIEW3D.dist=4; VIEW3D.pitch=18; centerOn(u.x,u.y);
      const g=V3.objs.get(u); u.moving=true; let T=300.13; v3Pose(u,g,T); render(performance.now()); v3Pose(u,g,T); V3.renderer&&V3.renderer.render&&0; }""")
    pg.wait_for_timeout(100); pg.screenshot(path='/home/claude/shots/gait.png')
    check('no errors', not errs, errs)
    print('ALL OK' if ok else 'FAILED')
    b.close()
