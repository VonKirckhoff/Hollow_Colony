# Room at the hive and the hypha's pull (Dec 2026): bodies brought home lie at least BODY_SPACE.gap tiles apart (and from mounds),
# a body on the hypha but not by the hive is dragged there slowly by threads (b.pulling) to a spot with room, a soldier next to it
# holds it, then it is home and turns as usual; 2D and 3D draw the pulling threads; the Field Manual shows the faction marks.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=J(pg,"""()=>{ const fs=[...document.querySelectorAll('[data-mpanel="factions"] .faction b .fmark')].length, cs=[...document.querySelectorAll('[data-mpanel="campaigns"] .note b .fmark')].length,
      notes=document.querySelector('[data-mpanel="notes"]').textContent; return [fs, cs, /Grafter|egg|Twitcher|takes root/.test(notes), /pulled there slowly by threads/.test(notes)]; }""")
    check('Field Manual: a mark per faction, marks on the campaign notes, no old words in the notes', r[0]==3 and r[1]>=4 and not r[2] and r[3], r)
    pg.evaluate("()=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id==='burn-the-brood')); }"); pg.wait_for_timeout(300)
    # three bodies dropped by the hive at once: each gets its own spot, far enough apart
    r=J(pg,"""()=>{ const G=__hc.G; for(const e of G.ents) if(e.faction==='corps'&&e.kind==='unit'){ e.x=4*TILE; e.y=44*TILE; e.order=null; e.path=null; }
      for(let i=0;i<30*5;i++) __hc.update(1/30); const h=hives()[0]; window._h=h; const bs=[];
      for(let k=0;k<3;k++){ const f=freeTilesNear(Math.floor(h.x/TILE)+h.size,Math.floor(h.y/TILE),1)[0]; makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); bs.push(G.ents[G.ents.length-1]); }
      let n=0; for(let i=0;i<30*40&&bs.some(b=>!b.home&&!b.dead);i++){ __hc.update(1/30); }
      const P=bs.map(b=>b.dead?(G.ents.find(c=>c.type==='cocoon'&&!c.dead&&Math.hypot(c.x-b.x,c.y-b.y)<3)||b):b); let m=99; for(const a of P) for(const c of P) if(a!==c) m=Math.min(m,Math.hypot(a.x-c.x,a.y-c.y)/TILE);
      return [bs.every(b=>b.home||b.dead), +m.toFixed(2), BODY_SPACE.gap]; }""")
    check('three bodies at the hive lie apart (at least BODY_SPACE.gap)', r[0] and r[1]>=r[2]-0.05, r)
    # a body on the hypha, far from the hive: pulled slowly to the hive, held by a soldier next to it
    r=J(pg,"""()=>{ const G=__hc.G, h=_h, R=(h.creepR||3); let f=null; for(let d=R-1;d>=3&&!f;d--) for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]]){ const x=Math.floor(h.x/TILE)+dx*d, y=Math.floor(h.y/TILE)+dy*d; if(walkableT(x,y)&&creepAt((x+.5)*TILE,(y+.5)*TILE)>CREEP.at){ f={x,y}; break; } }
      if(!f) return null; for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true;   /* no carrier: the hypha alone */
      makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; window._b=b; const d0=gapTo(b,h)/TILE;
      for(let i=0;i<30*2;i++) __hc.update(1/30); const d1=gapTo(b,h)/TILE, pulling=b.pulling, speed=(d0-d1)/2;
      const s=makeUnit('trooper','corps',b.x+10,b.y); s.invuln=true; s.order={type:'hold'}; s.stance='hold'; s.quiet=true; const x0=b.x,y0=b.y; for(let i=0;i<30;i++){ s.x=b.x+10; s.y=b.y; __hc.update(1/30); } const held=Math.hypot(b.x-x0,b.y-y0)<2; s.dead=true;
      let t=0; for(;t<30*60&&!b.home&&!b.dead;t++) __hc.update(1/30);
      return [+d0.toFixed(1), pulling, +speed.toFixed(2), held, !!b.home, +(t/30).toFixed(1), +(gapTo(b,h)/TILE).toFixed(2)]; }""")
    check('a body on the hypha is dragged slowly towards the hive', r and r[1] and 0.2<r[2]<0.8, r)
    check('a soldier next to it holds it', r and r[3], r)
    check('it reaches its spot and is home (then it turns)', r and r[4], r)
    J(pg,"()=>{ const G=__hc.G, h=_h, f=freeTilesNear(Math.floor(h.x/TILE)+5,Math.floor(h.y/TILE)+1,1)[0]; makeBody({x:(f.x+.5)*TILE,y:(f.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; for(let i=0;i<20;i++) __hc.update(1/30); window._p=b; G.speed=0; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; centerOn(b.x,b.y); }")
    pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/pull-2d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(700)
    r=J(pg,"()=>{ const b=_p; for(let i=0;i<3;i++) render(performance.now()+i*16); const g=V3.objs.get(b), U=g&&g.userData; return [b.pulling, !!(U&&U.pull), U&&U.pull?U.pull.th.filter(o=>o.visible).length:0]; }")
    check('3D: threads drag the body', r[0] and r[1] and r[2]==5, r)
    pg.screenshot(path='/home/claude/shots/pull-3d.png')
    b.close()
print(errs); check('no errors', not errs); print('ALL OK' if ok else 'FAIL')
