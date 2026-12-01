# The Husk in 3D (Dec 2026, the Zwamkraag): bracket fungi in clusters on mycel flesh (3 left shoulder, 2 right, 3 spine) with green
# warts and glowing gills, a cracked visor, gloved hands (no claws), threads from the seams trailing on the ground and a beard of
# threads (green to purple, pulses running outward), the scream (u.screamAt) flares the caps and throws the head back, the top
# left-shoulder cap breaks off below HUSK3D.breakAt and grows back above regrowAt, the 2D sprite, Intel 3D for the Husk.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); }")
    J(pg,"""()=>{ const G=__hc.G, m=G.map, u=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); let best=null;
      for(let R=3;R<60&&!best;R++) for(let j=-R;j<=R&&!best;j++) for(let i=-R;i<=R;i++){ const x=Math.floor(u.x/TILE)+i,y=Math.floor(u.y/TILE)+j; let ok=x>8&&y>8&&x<m.w-9&&y<m.h-9; if(ok) for(let dy=-3;dy<=3;dy++)for(let dx=-6;dx<=6;dx++) if(!m.walk[(y+dy)*m.w+x+dx]) ok=false; if(ok&&!G.ents.some(e=>!e.dead&&e.kind!=='crate'&&Math.hypot(e.x-(x+.5)*TILE,e.y-(y+.5)*TILE)<7*TILE)){ best={x:(x+.5)*TILE,y:(y+.5)*TILE}; break; } }
      const h=makeUnit('husk','swarm',best.x,best.y); h.stage=HUSK_STAGES.length-1; h.order={type:'hold'}; h.face=1; window._t={best,h}; return !!best; }""")
    pg.keyboard.press('F3'); pg.wait_for_timeout(800)
    r=J(pg,"""()=>{ const G=__hc.G, {h,best}=_t; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; centerOn(best.x,best.y); for(let i=0;i<4;i++) render(performance.now()+i*16);
      const g=V3.objs.get(h), U=g&&g.userData; if(!U||!U.husk) return null; let claws=0, thr=0; g.traverse(o=>{ if(o.isMesh&&o.geometry===GEO.claw) claws++; if(o.isMesh&&o.material===U.husk.thrM) thr++; });
      const left=U.caps.filter(c=>c.c.position.x<-0.1).length, right=U.caps.filter(c=>c.c.position.x>0.1).length, spine=U.caps.length-left-right;
      return [left,right,spine,claws,thr,U.harms.length,U.hlegs.length,GEO.huskSeams.attributes.aPh.count>0,GEO.huskBeard.attributes.aPh.count>0]; }""")
    check('model: 3+2+3 caps, no claws, seam threads + beard, 2 arms, 2 legs', r and r[:3]==[3,2,3] and r[3]==0 and r[4]==2 and r[5]==2 and r[6]==2 and r[7] and r[8], r)
    r=J(pg,"""()=>{ const g=V3.objs.get(_t.h); const box=new THREE.Box3(); g.updateMatrixWorld(true); const gp=g.position; let minY=9;
      const p=GEO.huskSeams.attributes.position; for(let i=0;i<p.count;i++) minY=Math.min(minY,p.getY(i)); const u=GEO.huskSeams.attributes.uv; let tipLow=0,n=0; for(let i=0;i<p.count;i++) if(u.getX(i)>0.98){ n++; if(p.getY(i)<0.03) tipLow++; }
      return [+minY.toFixed(3), tipLow, n]; }""")
    check('seam threads end on the ground', r[0]<0.02 and r[1]>=r[2]*0.9, r)
    # pulses: the thread clock runs, faster while it screams; the scream throws the head back and flares the caps
    r=J(pg,"""()=>{ const {h}=_t, g=V3.objs.get(h), U=g.userData, u=U.husk.thrM.uniforms; let T=performance.now()/1000+5;
      for(let i=0;i<30;i++){ T+=1/60; v3Pose(h,g,T); } const c0=u.uClk.value; for(let i=0;i<60;i++){ T+=1/60; v3Pose(h,g,T); } const calm=u.uClk.value-c0, neck0=U.hneck.rotation.x, cap0=U.caps[3].t.rotation.z, gill0=U.husk.gillM.color.g;
      h.screamAt=12345; let c1=u.uClk.value; for(let i=0;i<50;i++){ T+=1/60; v3Pose(h,g,T); } const loud=u.uClk.value-c1;
      const r=[+calm.toFixed(3), +loud.toFixed(3), +(neck0-U.hneck.rotation.x).toFixed(2), +(U.caps[3].t.rotation.z-cap0).toFixed(2), +(U.husk.gillM.color.g-gill0).toFixed(2), +U.harms[1].sh.rotation.z.toFixed(2)];
      for(let i=0;i<200;i++){ T+=1/60; v3Pose(h,g,T); } r.push(U.scrT==null); return r; }""")
    check('pulses run along the threads', r[0]>0.2, r)
    check('scream: pulses faster, head back, caps flare, gills brighter, arms out', r[1]>r[0]*0.83*1.5 and r[2]>0.4 and r[3]>0.3 and r[4]>0.1 and r[5]>0.5, r)
    check('scream ends', r[6], r)
    r=J(pg,"""()=>{ const {h}=_t; const n0=G.fx.length; huskScream(h); return [h.screamAt===G.time]; }""")
    check('huskScream sets screamAt', r[0], r)
    # the attack: both hands up, then a lunge
    r=J(pg,"""()=>{ const {h}=_t, g=V3.objs.get(h), U=g.userData; let T=performance.now()/1000+30; for(let i=0;i<200;i++){ T+=1/60; v3PoseHusk(h,g,U,T,false,false); } h.target={x:h.x+10,y:h.y,dead:false,kind:'unit'}; h.cd=0.1;
      for(let i=0;i<30;i++){ T+=1/60; v3PoseHusk(h,g,U,T,false,true); } const raised=U.harms[0].sh.rotation.x; h.lunge=0.2; for(let i=0;i<12;i++){ T+=1/60; v3PoseHusk(h,g,U,T,false,true); }
      const lunge=U.htorso.rotation.x; h.lunge=0; h.target=null; h.cd=1; for(let i=0;i<60;i++){ T+=1/60; v3PoseHusk(h,g,U,T,false,false); } return [+raised.toFixed(2), +lunge.toFixed(2), +U.harms[0].sh.rotation.x.toFixed(2)]; }""")
    check('raises its hands before the blow, leans into the lunge, then rests', r[0]<-1.2 and r[1]>0.6 and r[2]>-0.3, r)
    # the cap breaks off below breakAt, falls to the ground, and grows back
    r=J(pg,"""()=>{ const {h}=_t, g=V3.objs.get(h), U=g.userData; let T=performance.now()/1000+60; h.hp=h.maxHp*0.4; const n0=(V3.huskBits||[]).length; v3Pose(h,g,T);
      const out=[U.broke, U.breaker.c.visible, (V3.huskBits||[]).length-n0]; const bit=V3.huskBits[V3.huskBits.length-1], y0=bit.o.position.y; for(let i=0;i<90;i++) v3HuskBits(1/60);
      out.push(+(y0-bit.o.position.y).toFixed(2), +Math.abs(bit.o.position.y-bit.gy).toFixed(3)); h.hp=h.maxHp*0.9; for(let i=0;i<120;i++){ T+=1/60; v3Pose(h,g,T); } out.push(U.broke, U.breaker.c.visible, +U.breaker.c.scale.x.toFixed(2));
      for(let i=0;i<400;i++) v3HuskBits(1/60); out.push(V3.huskBits.includes(bit)); return out; }""")
    check('below breakAt the top shoulder cap breaks off and a copy falls', r[0] and not r[1] and r[2]==1, r)
    check('it lands on the ground', r[3]>0.3 and r[4]<0.01, r)
    check('healed: it grows back', (not r[5]) and r[6] and r[7]>0.9, r)
    check('the fallen cap is cleaned up', not r[8], r)
    # a walk with no errors, screenshot
    J(pg,"()=>{ const {h,best}=_t; h.hp=h.maxHp; h.order={type:'move',x:best.x+4*TILE,y:best.y+2*TILE}; setPath(h,best.x+4*TILE,best.y+2*TILE); V3.yaw=-35; VIEW3D.dist=VIEW3D.dist*0.45; }")
    pg.wait_for_timeout(1500); J(pg,"()=>{ const {h}=_t; centerOn(h.x,h.y); }"); pg.wait_for_timeout(600)
    pg.screenshot(path='/home/claude/shots/husk-game.png')
    J(pg,"()=>{ huskScream(_t.h); }"); pg.wait_for_timeout(500); pg.screenshot(path='/home/claude/shots/husk-scream.png')
    # 2D sprite
    r=J(pg,"()=>{ const s=SPRITES.husk; return [s.length, s.join('').includes('e'), s.join('').includes('p'), !s.join('').includes('s')]; }")
    check('2D sprite: 14 rows, green and purple', r[0]==14 and r[1] and r[2], r)
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    J(pg,"()=>{ const {h}=_t; ui.follow=false; G.following=false; centerOn(h.x,h.y); ui.zoom=2.5; }"); pg.wait_for_timeout(400)
    pg.screenshot(path='/home/claude/shots/husk-2d.png')
    print('errors',errs[:5]); check('no errors', not errs)
    print('ALL OK' if ok else 'SOME FAILED')
