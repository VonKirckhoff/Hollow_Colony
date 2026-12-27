# Every Brood shaft has hypha of its own (CREEP.shaft): a nest, so with the hives gone the dead still go somewhere and turn there.
from playwright.sync_api import sync_playwright
import os
os.makedirs('/tmp/shafthypha',exist_ok=True); errs=[]; ok=True
def check(n,c,x=''):
    global ok; ok&=bool(c); print('ok  ' if c else 'FAIL',n,x)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("""()=>{ window.T={ run:s=>{ for(let i=0;i<30*s;i++) __hc.update(1/30); },
      go:id=>{ startMission([...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS].find(m=>m.id===id)); G.paused=true; T.run(0.7); },
      calm:()=>{ for(const e of G.ents){ if(e.faction==='corps'&&(e.kind==='unit'||e.kind==='building')) e.invuln=true; if(e.faction==='wild') e.dead=true; } G.swarm.cfg.hunt=false; G.swarm.cfg.waves=null; } }; }""")
    r=pg.evaluate("""()=>{ const out=[]; for(const m of [...MISSIONS,...ROGUE_MISSIONS]){ if(!(m.start.shafts||[]).length) continue; T.go(m.id);
      for(const s of G.ents.filter(e=>e.type==='shaft')) out.push({m:m.id,exit:!!s.exit,wait:!!(s.under||s.creepLate),nest:isNest(s),r:s.creepR||0,grown:G.ents.length&&!!nests().length}); } return out; }""")
    bad=[x for x in r if x['nest']!=(not x['exit'] and not x['wait']) or (x['nest'] and x['r']!=3)]
    check('every shaft a nest with 3 tiles from the start (not exits, tunnels under a hive, Dust Landing)',not bad and len({x['m'] for x in r})>10,bad or len(r))
    r=pg.evaluate("""()=>{ T.go('dust-landing'); const n0=nests().length; T.calm(); const hs=hives(); kill(hs[0]); T.run(1); const n1=shafts().filter(isNest).length; kill(hs[1]); T.run(2); return [n0,n1,shafts().filter(isNest).length,shafts().map(s=>s.creepR)]; }""")
    check('Dust Landing: only once both nests are ash',r[0]==2 and r[1]==0 and r[2]==2 and all(x>=2 for x in r[3]),r)
    r=pg.evaluate("""()=>{ T.go('dead-signal'); T.calm(); const u=shafts().find(s=>s.under), h=hives().find(h=>dist(h,u)<2*TILE); const a=isNest(u); kill(h); T.run(2); const c=isNest(u); G.api.bury({x:Math.floor(u.x/TILE),y:Math.floor(u.y/TILE)},3); T.run(1); return [a,c,isNest(u)]; }""")
    check('Dead Signal: the tunnel under a hive after it burnt, gone once buried',r==[False,True,False],r)
    r=pg.evaluate("""()=>{ T.go('hold-kappa'); T.calm(); for(const h of hives()) kill(h); T.run(2); const s=shafts()[1], t=freeTilesNear(Math.floor(s.x/TILE)-12,Math.floor(s.y/TILE)-2,1)[0];
      const body=f=>{ const d=f?UNITS.grazer:UNITS.trooper; makeBody({x:(t.x+.5)*TILE,y:(t.y+.5)*TILE,def:d,type:f?'grazer':'trooper',sprite:d.sprite,face:1},f); return G.ents[G.ents.length-1]; };
      const n=k=>G.ents.filter(e=>!e.dead&&e.type===k).length, c=body(true), d0=dist(c,s)/TILE; let home=null, spored=false, slow=0;
      const count=k=>new Set(G.ents.filter(e=>e.type===k).map(e=>e.id)), before=count('bloater'); let got=false;
      for(let i=0;i<240&&!got;i++){ T.run(0.5); if(c.home&&!home) home={type:c.home.type,t:i/2,d:+(dist(c,c.home)/TILE).toFixed(1)}; if(c.spored) spored=true; got=[...count('bloater')].some(x=>!before.has(x)); }
      window.S=s; return {nests:nests().length,d0,home,spored,got,over:!!G.over,guards:G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.claim&&e.claim.home).length}; }""")
    check('Hold Kappa, hives burnt: a carcass goes to a shaft and a Sporebag comes out',r['nests']==4 and r['home'] and r['home']['type']=='shaft' and r['spored'] and r['got'] and not r['over'],r)
    # a picture in 2D and 3D, with a second carcass just brought home
    pg.evaluate("""()=>{ G.devReveal=true; G.seen.fill(1); const s=S, t=creepSpot(s,{x:s.x-3*TILE,y:s.y}); makeBody({x:t.x,y:t.y,def:UNITS.grazer,type:'grazer',sprite:UNITS.grazer.sprite,face:1},true); T.run(2); centerOn(s.x-2*TILE,s.y); if(VIEW3D.on!==false&&typeof v3Active==='function'&&v3Active()) set3D&&0; }""")
    pg.wait_for_timeout(2500); pg.screenshot(path='/tmp/shafthypha/a.png'); pg.keyboard.press('F3'); pg.wait_for_timeout(4000); pg.evaluate("()=>centerOn(S.x-2*TILE,S.y)"); pg.wait_for_timeout(2500); pg.screenshot(path='/tmp/shafthypha/b.png')
    b.close()
print(errs); print('ALL OK' if ok and not errs else 'FAIL')
