# Meteorites of different sizes (Dec 2026): a random size from ANIM.meteorMin (30%) to meteorMax (120%), small ones more often (meteorSkew), stone and crater scale along, in 2D and 3D.
import sys
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':900,'height':560})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); ANIM.meteorEvery=0; ANIM.devilEvery=0; }")
    pg.keyboard.press('F3'); pg.wait_for_timeout(600)
    # a soldier and a spot of open ground next to him
    J(pg,"""()=>{ const G=__hc.G; G.devReveal=true; computeFog(); for(const u of G.ents) if(u.kind==='unit'&&u.faction==='swarm') u.dead=true;
      const u=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.def.bio); window._u=u; ui.follow=false; G.following=false; centerOn(u.x,u.y);
      const f=nearestWalkable(Math.floor(u.x/TILE)+3,Math.floor(u.y/TILE)); window._spot={x:(f.x+.5)*TILE,y:(f.y+.5)*TILE};
      G.devPause=true; G.fx=G.fx.filter(f=>f.k!=='meteor'&&f.k!=='devil'); for(const M of (V3.meteors||new Map()).values()) v3MeteorDone(M); V3.meteors=new Map(); window._T=performance.now(); }""")
    step="""(sec)=>{ const G=__hc.G, t1=G.time+sec; for(let i=0;i<2000&&G.time<t1;i++){ __hc.update(1/30); _T+=1000/30; if(i%4===0) render(_T); } render(_T); }"""
    J(pg,"()=>{ window._step="+step+"; }")
    # sizes (Dec 2026): at random between ANIM.meteorMin and 1, the crater follows the stone
    r=J(pg,"()=>{ const a=Array.from({length:4000},meteorSize); return [Math.min(...a),Math.max(...a),a.filter(x=>x<0.6).length/a.length,a.filter(x=>x>1).length/a.length]; }")
    check('sizes from 30% to 120%, small ones far more often, a big one now and then', 0.3<=r[0]<0.31 and 1.18<r[1]<=1.2 and abs(r[2]-0.644)<0.04 and abs(r[3]-0.096)<0.03, r)
    r=J(pg,"""()=>{ const G=__hc.G, n=G.decals.length; ANIM.meteorEvery=35; G.meteorT=0; meteorTick(0.01); ANIM.meteorEvery=0; const f=G.fx.filter(f=>f.k==='meteor').pop(); if(!f) return null; _step(0.7);
      const d=G.decals.filter(d=>d.k==='impact').pop(); return [f.sz,d.sz,impactShape(d).R/IMPACT.R]; }""")
    check('a meteorite that comes by itself has a size, its crater the same', r and 0.3<=r[0]<=1.2 and r[0]==r[1] and abs(r[2]-r[0])<1e-6, r)
    J(pg,"""()=>{ const G=__hc.G; _step(5); G.decals=G.decals.filter(d=>d.k!=='impact'); [0.3,0.65,1.2].forEach((sz,i)=>G.fx.push({k:'meteor',x:_spot.x+(i+1)*2*TILE,y:_spot.y,t:1.6,max:1.6,dx:1,ang:0.7,sz}));
      centerOn(_spot.x+4*TILE,_spot.y+TILE); window._z=[V3.zoom,VIEW3D.dist]; V3.zoom=9; VIEW3D.dist=9; _step(0.4); }"""); pg.screenshot(path='/tmp/meteor_sizes_flight.png')
    r=J(pg,"()=>[...V3.meteors.values()].map(M=>+M.head.scale.x.toFixed(3))"); check('three stones, three sizes', len(r)==3 and abs(r[0]/r[2]-0.25)<0.02 and r[0]<r[1]<r[2], r)
    J(pg,"()=>_step(0.35)"); pg.screenshot(path='/tmp/meteor_sizes_hit.png')
    J(pg,"()=>_step(4)"); pg.screenshot(path='/tmp/meteor_sizes.png')
    r=J(pg,"()=>[...V3.imp.values()].map(c=>[c.F.out,v3HBase(c.x,c.z)-v3H(c.x,c.z),c.core.scale.x])")
    check('three craters: width, depth and stone in step', len(r)==3 and all(abs(r[0][i]/r[2][i]-0.25)<0.06 and r[0][i]<r[1][i]<r[2][i] for i in range(3)), r)
    J(pg,"()=>_step(8)"); pg.screenshot(path='/tmp/meteor_sizes_cold.png')
    r=J(pg,"()=>{ const d={k:'impact',x:0,y:0,seed:5,ang:1}; return impactShape(d).R===IMPACT.R; }"); check('a crater from an older save (no size) keeps its full size', r, r)
    pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    J(pg,"()=>{ centerOn(_spot.x+4*TILE,_spot.y+TILE); render(_T); }"); pg.screenshot(path='/tmp/meteor_sizes_2d.png')
    J(pg,"()=>{ pause(true); }")
    print('errors',errs[:5]); check('no errors', not errs)
    print('ALL OK' if ok else 'SOME FAILED')
