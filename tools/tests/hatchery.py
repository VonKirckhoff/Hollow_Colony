# Hive life (Dec 2026: no eggs and no Grafter any more): a body is carried up to the hive; the hive spits a glob of spores on it
# ('sporelob'); the threads crawl over it and pull it under (b.claim), a soldier next to it stops that; it becomes a Cocoon mound
# (c.mound) that beats; a Husk tears out full grown and rises out of the ground (u.emergeAt); a grazer carcass gives a Sporebag;
# creep is smaller (CREEP.max 8); the 2D and 3D pictures of every stage draw without errors.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("()=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id==='burn-the-brood')); }"); pg.wait_for_timeout(300)
    r=pg.evaluate("""()=>{ const G=__hc.G; for(const e of G.ents) if(e.faction==='corps'&&e.kind==='unit') { e.x=4*TILE; e.y=44*TILE; e.order=null; e.path=null; }
      for(let i=0;i<30*20;i++) __hc.update(1/30);
      const h=hives()[0];
      const f=freeTilesNear(Math.floor(h.x/TILE)+6,Math.floor(h.y/TILE)+3,1)[0]; makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); const body=G.ents[G.ents.length-1];
      let homeGap=null, spit=false, spored=false, maxClaim=0, cocoon=null, eggs=0, grafters=0;
      for(let i=0;i<30*60&&!cocoon;i++){ __hc.update(1/30);
        if(body.home&&homeGap==null) homeGap=gapTo(body,h)/TILE;
        if(G.shots.some(s=>s.k==='sporelob'&&s.body===body)) spit=true; if(body.spored) spored=true; maxClaim=Math.max(maxClaim,body.claim||0);
        eggs+=G.ents.filter(x=>!x.dead&&x.type==='egg').length; grafters+=G.ents.filter(x=>!x.dead&&x.type==='grafter').length;
        if(body.dead) cocoon=G.ents.find(c=>!c.dead&&c.type==='cocoon'&&Math.hypot(c.x-body.x,c.y-body.y)<4); }
      window._c=cocoon; return { creepMax:CREEP.max, home:homeGap==null?null:+homeGap.toFixed(2), spit, spored, maxClaim:+maxClaim.toFixed(2), cocoon:!!cocoon, mound:!!(cocoon&&cocoon.mound), husk:!!(cocoon&&cocoon.husk), eggs, grafters, grafterDef:'grafter' in UNITS }; }""")
    print(r)
    check('creep max 8, carried up to the hive', r['creepMax']==8 and r['home'] is not None and r['home']<1.3, r)
    check('the hive spits spores on it, then the threads pull it under', r['spit'] and r['spored'] and r['maxClaim']>0.95, r)
    check('it becomes a Cocoon mound for a Husk', r['cocoon'] and r['mound'] and r['husk'], r)
    check('no eggs, no Grafter (not even defined)', r['eggs']==0 and r['grafters']==0 and not r['grafterDef'], r)
    # a soldier next to the body stops the threads, and they slowly let go
    r=pg.evaluate("""()=>{ const G=__hc.G, h=hives()[0]; const f=freeTilesNear(Math.floor(h.x/TILE)+5,Math.floor(h.y/TILE)+4,1)[0]; makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1];
      b.home=h; b.spored=true; for(let i=0;i<30;i++) __hc.update(1/30); const c0=b.claim; const s=makeUnit('trooper','corps',b.x+8,b.y); s.invuln=true; s.order={type:'hold'};
      for(let i=0;i<30;i++){ s.x=b.x+8; s.y=b.y; __hc.update(1/30); } const c1=b.claim; s.dead=true; b.dead=true; return [+c0.toFixed(2),+c1.toFixed(2)]; }""")
    check('a soldier next to it stops the threads (they let go)', r[0]>0.15 and r[1]<r[0], r)
    # the mound beats, the Husk tears out full grown and rises out of the ground
    r=pg.evaluate("""()=>{ const G=__hc.G, c=_c; let beat=0, u=null; const n0=G.ents.length;
      for(let i=0;i<30*12&&!c.dead;i++){ __hc.update(1/30); beat=Math.max(beat,c.beat||0); }
      u=G.ents.slice(n0-50).find(e=>e.type==='husk'&&!e.dead&&Math.hypot(e.x-c.x,e.y-c.y)<20); return [+beat.toFixed(2), !!u, u?u.stage===HUSK_STAGES.length-1:null, u?u.emergeAt!=null:null]; }""")
    check('the mound beats and a full-grown Husk tears out, rising out of the ground', r[0]>0.5 and r[1] and r[2] and r[3], r)
    # a grazer carcass: the same way, a Sporebag
    r=pg.evaluate("""()=>{ const G=__hc.G, h=hives()[0]; const f=freeTilesNear(Math.floor(h.x/TILE)+4,Math.floor(h.y/TILE)-2,1)[0]; const gz=makeUnit('grazer','wild',(f.x+.5)*TILE,(f.y+.5)*TILE); makeBody(gz,true); gz.dead=true; const b=G.ents[G.ents.length-1];
      let c=null; for(let i=0;i<30*40&&!c;i++){ __hc.update(1/30); if(b.dead) c=G.ents.find(x=>!x.dead&&x.type==='cocoon'&&x.hatchType==='bloater'&&Math.hypot(x.x-b.x,x.y-b.y)<4); }
      return [!!c, !!(c&&c.mound), b.spored]; }""")
    check('a grazer carcass is spat on and becomes a mound for a Sporebag', r[0] and r[1] and r[2], r)
    # pictures: 2D and 3D of a body in every stage and of a mound
    r=pg.evaluate("""()=>{ const G=__hc.G, h=hives()[0]; const f=freeTilesNear(Math.floor(h.x/TILE)+5,Math.floor(h.y/TILE)+5,1)[0]; makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1];
      b.home=h; b.spored=true; b.claim=0.8; G.speed=0;   /* the game stands still while the pictures are taken: the body must not finish turning meanwhile */ G.devReveal=true; computeFog(); centerOn(b.x,b.y); render(performance.now()); window._b=b; return true; }""")
    pg.screenshot(path='/home/claude/shots/turn-2d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(700)
    r=pg.evaluate("""()=>{ const b=_b; for(let i=0;i<3;i++) render(performance.now()+i*16); const g=V3.objs.get(b), U=g&&g.userData;
      const c=bodyTurned(b); c.hatchT=c.hatchMax*0.3; c.beat=1; for(let i=0;i<3;i++) render(performance.now()+i*16); const m=V3.objs.get(c);
      return [!!(U&&U.turn), !!(U&&U.turn&&U.turn.sp.visible), !!(m&&m.userData.mound), m?m.userData.cracks.filter(x=>x.visible).length:-1]; }""")
    check('3D: threads and spores on the body; the mound with cracks near the end', r[0] and r[1] and r[2] and r[3]>0, r)
    pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/turn-3d.png')
    b.close()
print(errs); check('no errors', not errs); print('ALL OK' if ok else 'FAIL')
