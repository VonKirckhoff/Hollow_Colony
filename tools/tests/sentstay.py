# Playing the Swarm: brood you send somewhere with a right-click holds that spot and fetches no bodies by itself (u.sent, Nov 2026).
# Another, free creature nearby fetches the body instead; a new gathering point or A frees the sent one again; H still works on it.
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
      for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true;   /* only the brood of this test */
      /* (Dec 2026) the body must lie off the hypha: on it the hypha drags it home by itself (bodyPull) and no creature is needed */
      const hx=Math.floor(h.x/T), hy=Math.floor(h.y/T), offHypha=(x,y)=>walkableT(x,y)&&!creepAt((x+.5)*T,(y+.5)*T);
      let f=null; for(let r=6;r<30&&!f;r++) for(let dy=-r;dy<=r&&!f;dy++) for(const dx of [r,-r]) if(!f&&offHypha(hx+dx,hy+dy)&&offHypha(hx+dx+(dx>0?6:-6),hy+dy)&&offHypha(hx+dx+(dx>0?1:-1),hy+dy)) f={x:hx+dx,y:hy+dy};
      const goal={x:f.x+(f.x>hx?6:-6),y:f.y}, back=f.x>hx?-1:1; ok(!creepAt((f.x+.5)*T,(f.y+.5)*T),'the body lies off the hypha');
      /* one Scuttler sent with a right-click, walking right past a body */
      const a=makeUnit('drone','swarm',(f.x+.5)*T+back*T,(f.y+.5)*T); a.mine=true; a.role='brood';
      selectEntities([a],false); swarmRight((goal.x+.5)*T,(goal.y+.5)*T); ok(a.sent,'right-click marks it as sent');
      makeBody({x:(f.x+.5)*T,y:(f.y+.5)*T,type:'trooper',def:UNITS.trooper}); const body=G.ents[G.ents.length-1];
      let claimed=false; for(let i=0;i<30*20;i++){ __hc.update(1/30); if(a.claim) claimed=true; }
      ok(!claimed&&!a.haul,'the sent one leaves the body alone');
      ok(Math.hypot(a.x-(goal.x+.5)*T,a.y-(goal.y+.5)*T)<2*T,'it reached its spot and holds it ('+(Math.hypot(a.x-(goal.x+.5)*T,a.y-(goal.y+.5)*T)/T).toFixed(1)+' tiles)');
      /* a free one nearby: it fetches the body */
      const c=makeUnit('drone','swarm',body.x-back*T,body.y); c.mine=true; c.role='brood'; c.post={x:c.x,y:c.y};
      let byC=false; for(let i=0;i<30*40&&!body.home;i++){ __hc.update(1/30); if(body.carrier===c) byC=true; if(a.claim) claimed=true; }
      ok(byC&&!!body.home,'another, free one fetched it'); ok(!claimed,'the sent one still did not');
      /* H with the sent one selected: it goes */
      const f2=freeTilesNear(goal.x-2,goal.y+2,1)[0]; makeBody({x:(f2.x+.5)*T,y:(f2.y+.5)*T,type:'trooper',def:UNITS.trooper}); const b2=G.ents[G.ents.length-1];
      selectEntities([a],false); swarmHarvest(); ok(a.claim===b2,'H sends the selected one after all');
      /* A frees it, a new gathering point too */
      a.sent=true; selectEntities([a],false); sendWave(a.x,a.y,false); ok(!a.sent,'A frees it');
      a.sent=true; a.role='brood'; setRally(h.x,h.y); ok(!a.sent,'a new gathering point frees it');
      ok(!bodyFree(Object.assign(makeUnit('drone','swarm',h.x,h.y),{sent:true})),'bodyFree skips a sent one');
    }catch(e){ ok(false,'error '+e.stack); } return out; }''')
    for l in r: print(l)
    b.close()
print(errs); print('ALL OK' if all(l.startswith('OK') for l in r) and not errs else 'FAIL')
