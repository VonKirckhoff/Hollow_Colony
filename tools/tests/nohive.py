# No nest left (Hold Kappa, every hive burnt and the hypha taken off its shafts): the Brood lets go of bodies and goes for the soldiers.
# With a hive alive, and with a shaft that has hypha of its own (High Ground), bodies are still fetched and guarded. As the Mycelium: your brood just waits.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(n,c,x=''):
    global ok; ok&=bool(c); print('ok  ' if c else 'FAIL',n,x)
SETUP="""window.T={
  run:s=>{ for(let i=0;i<30*s;i++) __hc.update(1/30); },
  cow:()=>{ const q=G.ents.find(e=>e.type==='hq')||G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'); const t=freeTilesNear(Math.floor(q.x/TILE)+16,Math.floor(q.y/TILE),1)[0];
    makeBody({x:(t.x+.5)*TILE,y:(t.y+.5)*TILE,def:UNITS.grazer,sprite:UNITS.grazer.sprite,face:1},true); return G.ents[G.ents.length-1]; },
  brood:(b,n)=>{ const out=[]; for(const t of freeTilesNear(Math.floor(b.x/TILE),Math.floor(b.y/TILE),n)){ const u=makeUnit('drone','swarm',(t.x+.5)*TILE,(t.y+.5)*TILE); u.role='wave'; u.invuln=true; out.push(u); } return out; },
  calm:()=>{ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps'||e.type==='hq') e.invuln=true; G.swarm.cfg.hunt=false; for(const e of G.ents) if(e.faction==='wild') e.dead=true; } };   /* no herd: they would hunt a living grazer first */"""
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    def start(i): pg.evaluate("i=>{ startMission([...MISSIONS,...SWARM_MISSIONS].find(m=>m.id===i)); G.paused=true; }",i); pg.evaluate("()=>{"+SETUP+" T.run(1); T.calm(); }")
    start('hold-kappa')
    pg.evaluate("()=>{ for(const s of shafts()) s.cfg=null; }")
    r=pg.evaluate("""()=>{ const c=T.cow(), us=T.brood(c,4); T.run(2); const claimed=us.filter(u=>u.claim===c).length, hauling=!!c.carrier;
      for(const h of hives()) kill(h); T.run(2); const busy=()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.claim), after=busy().length, who=busy().map(u=>[u.type,u.claimMode,!!u.tunnel,u.role]);
      const d0=us.map(u=>Math.hypot(u.x-c.x,u.y-c.y)); T.run(8);
      return { nests:nests().length, claimed, hauling, after, who, still:busy().length, carrier:!!c.carrier, body:!c.dead, gone:us.map(u=>+(Math.hypot(u.x-c.x,u.y-c.y)/TILE).toFixed(1)), order:us.map(u=>u.target?'target':u.order&&u.order.type) }; }""")
    check('hive alive: fetched and guarded',r['claimed']>=2,r)
    check('no nest left',r['nests']==0)
    check('all let go of the body',r['after']==0 and r['still']==0 and not r['carrier'] and r['body'])
    check('they go for the soldiers',all(g>3 for g in r['gone']))
    r=pg.evaluate("""()=>{ const c=T.cow(), us=T.brood(c,4); T.run(8); return { claims:us.filter(u=>u.claim).length, gone:us.map(u=>+(Math.hypot(u.x-c.x,u.y-c.y)/TILE).toFixed(1)) }; }""")
    check('a new carcass calls nobody',r['claims']==0 and all(g>3 for g in r['gone']),r)
    start('high-ground')
    r=pg.evaluate("""()=>{ for(const h of hives()) kill(h); T.run(2); const s=nests()[0]; const t=freeTilesNear(Math.floor(s.x/TILE),Math.floor(s.y/TILE),160)[159];
      makeBody({x:(t.x+.5)*TILE,y:(t.y+.5)*TILE,def:UNITS.grazer,sprite:UNITS.grazer.sprite,face:1},true); const c=G.ents[G.ents.length-1], us=T.brood(c,3); let cl=0; for(let i=0;i<20;i++){ T.run(0.2); cl=Math.max(cl,us.filter(u=>u.claim===c).length); }
      return { hives:hives().length, nests:nests().length, cl, home:!!c.home }; }""")
    check('High Ground: a shaft with hypha still takes bodies',r['hives']==0 and r['nests']>0 and (r['cl']>0 or r['home']),r)
    start('swarm-siege')
    r=pg.evaluate("""()=>{ if(G.side!=='swarm') return {side:G.side}; const h=hives()[0]; const t=freeTilesNear(Math.floor(h.x/TILE),Math.floor(h.y/TILE)+4,1)[0];
      makeBody({x:(t.x+.5)*TILE,y:(t.y+.5)*TILE,def:UNITS.grazer,sprite:UNITS.grazer.sprite,face:1},true); const c=G.ents[G.ents.length-1], us=T.brood(c,2); us.forEach(u=>{ u.mine=true; u.role='brood'; u.claim=c; }); us[0].claimMode='haul'; us[1].claimMode='guard';
      for(const x of nests()) x.dead=true; for(let i=0;i<30;i++) for(const u of us) claimThink(u,1/30); return { side:G.side, claims:us.filter(u=>u.claim||u.haul).length, roles:us.map(u=>u.role) }; }""")
    check('as the Mycelium: they let go and wait',r.get('side')=='swarm' and r['claims']==0 and r['roles']==['brood','brood'],r)
    b.close()
print(errs); print('ALL OK' if ok and not errs else 'FAIL')
