# Playing the Swarm (Dec 2026): H sends a creature to the body nearest to it, not the first one in the list across the map;
# a Husk (or Sporebag) crawling out of a cocoon stays on the hypha where it was born, not at the gathering point.
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-siege')); }"); pg.wait_for_timeout(500)
    r=pg.evaluate('''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); }; try{
      step(1); const h=hives()[0], T=TILE;
      for(const e of G.ents) if(!e.dead&&e.faction==='corps'){ e.invuln=true; if(e.kind==='unit'){ e.quiet=true; e.order={type:'hold'}; } }   G.swarm.cfg.spareFauna=true;
      for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true;
      for(const e of G.ents) if(e.kind==='body') e.dead=true;
      /* a far body first in the list, then one right by the hive */
      const far=G.ents.filter(e=>!e.dead&&e.kind==='building'&&e.faction==='corps').reduce((a,e)=>dist(e,h)>dist(a,h)?e:a);
      const ff=freeTilesNear(Math.floor(far.x/T)+2,Math.floor(far.y/T)+2,1)[0]; makeBody({x:(ff.x+.5)*T,y:(ff.y+.5)*T,type:'trooper',def:UNITS.trooper}); const bFar=G.ents[G.ents.length-1];
      const fn=freeTilesNear(Math.floor(h.x/T)+3,Math.floor(h.y/T)+1,1)[0]; makeBody({x:(fn.x+.5)*T,y:(fn.y+.5)*T,type:'trooper',def:UNITS.trooper}); const bNear=G.ents[G.ents.length-1];
      const fa=freeTilesNear(Math.floor(h.x/T)+2,Math.floor(h.y/T)+2,1)[0]; const a=makeUnit('drone','swarm',(fa.x+.5)*T,(fa.y+.5)*T); a.mine=true; a.role='brood';
      ok(G.ents.indexOf(bFar)<G.ents.indexOf(bNear),'the far body comes first in the list ('+(dist(bFar,a)/T).toFixed(0)+' vs '+(dist(bNear,a)/T).toFixed(0)+' tiles)');
      selectEntities([a],false); swarmHarvest(); ok(a.claim===bNear,'H: the one selected goes for the nearest body');
      /* two creatures, two bodies: each the one nearest to it */
      a.claim=null; a.claimMode=null; bNear.ordered=false; const c=makeUnit('drone','swarm',bFar.x+T,bFar.y); c.mine=true; c.role='brood';
      const d=makeUnit('drone','swarm',bFar.x-T,bFar.y); d.mine=true; d.role='brood'; const e2=makeUnit('drone','swarm',a.x,a.y+T); e2.mine=true; e2.role='brood';
      selectEntities([c,a,d,e2],false); swarmHarvest(); ok(bNear.carrier===a||a.claim===bNear&&a.claimMode==='haul','four creatures: the one by the hive carries the near body');
      ok(c.claim===bFar&&d.claim===bFar,'the two by the far body take that one ('+c.claimMode+', '+d.claimMode+')'); ok(e2.claim===bNear&&e2.claimMode==='guard','the other one by the hive guards the near one');
      d.dead=e2.dead=true;
      a.claim=c.claim=null; a.dead=c.dead=true; bNear.dead=bFar.dead=true;
      /* a Husk out of a cocoon on the hypha, the gathering point far away */
      const rf=freeTilesNear(Math.floor(far.x/T)-4,Math.floor(far.y/T),1)[0]; G.swarm.rally={x:(rf.x+.5)*T,y:(rf.y+.5)*T};
      const cp=freeTilesNear(Math.floor(h.x/T)+2,Math.floor(h.y/T)-2,1)[0]; const co=makeBuilding('cocoon','swarm',cp.x,cp.y,true); co.hatchT=0.05; co.hatchType='husk'; co.husk=true;
      step(1.5); const hk=G.ents.find(e=>!e.dead&&e.type==='husk'&&e.faction==='swarm');
      ok(!!hk,'a Husk crawled out'); if(hk){ const x0=hk.x, y0=hk.y; step(15); ok(Math.hypot(hk.x-co.x,hk.y-co.y)<2.5*T,'it stays where it was born ('+(Math.hypot(hk.x-co.x,hk.y-co.y)/T).toFixed(1)+' tiles), the gathering point is '+(dist(hk,G.swarm.rally)/T).toFixed(0)+' tiles off');
        setRally(h.x+3*T,h.y); ok(!hk.post,'a new gathering point calls it away'); }
      /* a batch laid with the hive selected stays by the hive; one laid without goes to the gathering point */
      for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true; G.swarm.biomass=2000; G.swarm.hatchTeam=null;
      G.swarm.rally={x:(rf.x+.5)*T,y:(rf.y+.5)*T}; selectEntities([h],false); swarmBreed('crawler',3); ok(h.batch&&h.batch.stay,'eggs laid at the selected hive: the batch stays');
      batchRelease(h); step(5); let us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.mine); step(10);
      ok(us.length===3&&us.every(u=>dist(u,h)<5*T),'they wait by the hive ('+us.map(u=>(dist(u,h)/T).toFixed(1)).join(', ')+' tiles)');
      for(const u of us) u.dead=true; selectEntities([],false); const r2=freeTilesNear(Math.floor(h.x/T)+10,Math.floor(h.y/T)+1,1)[0]; G.swarm.rally={x:(r2.x+.5)*T,y:(r2.y+.5)*T}; const n2=nestHive(); swarmBreed('crawler',2); ok(n2.batch&&!n2.batch.stay,'no hive selected: no stay');
      batchRelease(n2); step(5); us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.mine); step(25);
      ok(us.length===2&&us.every(u=>dist(u,G.swarm.rally)<4*T||u.tunnel),'they go to the gathering point ('+us.map(u=>(dist(u,G.swarm.rally)/T).toFixed(1)).join(', ')+' tiles)');
    }catch(e){ ok(false,'error '+e.stack); } return out; }''')
    for l in r: print(l)
    b.close()
print(errs); print('ALL OK' if all(l.startswith('OK') for l in r) and not errs else 'FAIL')
