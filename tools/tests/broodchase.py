# Playing the Swarm: brood you send at one soldier (right-click) goes on to the rest of his squad and their Sentry Gun
# once he is down. It must not walk back to where it hatched (u.guardAt) when the fight lies far from there.
from playwright.sync_api import sync_playwright
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-siege')); }"); pg.wait_for_timeout(500)
    r=pg.evaluate('''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m); try{
      for(let i=0;i<30;i++) __hc.update(1/30); const T=TILE;
      for(const e of G.ents) if(!e.dead&&e.faction==='corps'&&(e.kind==='unit'||e.kind==='building')){ e.dead=true; }   /* only our own little squad and its Sentry Gun */   G.swarm.cfg.spareFauna=true;
      for(const e of G.ents) if(!e.dead&&e.faction==='swarm'&&e.kind==='unit'&&!e.mine) e.dead=true;
      G.swarm.cfg.waves=null; G.swarm.nextWave=Infinity;
      /* a small squad of three and a Sentry Gun, 25 tiles from where the brood hatched */
      const h=hives()[0], hx=Math.floor(h.x/T), hy=Math.floor(h.y/T);
      let far=null; for(let d=26;d<60&&!far;d+=2) for(const [dx,dy] of [[d,0],[-d,0],[0,d],[0,-d],[d*.7,d*.7],[-d*.7,d*.7],[d*.7,-d*.7],[-d*.7,-d*.7]]){ const c=freeTilesNear(Math.round(hx+dx),Math.round(hy+dy),12); if(c.length>=12){ far=c; break; } }
      const sq=far.slice(0,3).map(t=>{ const s=makeUnit('trooper','corps',(t.x+.5)*T,(t.y+.5)*T); s.home={x:s.x,y:s.y}; s.quiet=true; s.order={type:'hold'}; s.stance='hold'; s.invuln=false; return s; });
      const st=far[4]; const sentry=makeBuilding('sentry','corps',st.x,st.y,true); sentry.quiet=true;
      G.devReveal=true; for(let i=0;i<10;i++) __hc.update(1/30);   /* you see the squad you right-click */
      /* the brood hatched by the hive: guardAt there */
      const near=freeTilesNear(hx,hy+3,10).slice(2,8);
      const us=near.map(t=>{ const u=makeUnit('brute','swarm',(t.x+.5)*T,(t.y+.5)*T); u.mine=true; u.role='brood'; u.guardAt={x:u.x,y:u.y}; u.invuln=true; return u; });
      const first=sq[0]; for(const u of us){ freeFromJobs(u); u.role='wave'; u.post=null; u.sent=true; u.target=first; u.order={type:'attack',target:first}; u.path=null; }   /* what swarmRight does with a soldier in sight */
      ok(us.every(u=>u.order&&u.order.type==='attack'),'right-click: they attack the soldier');
      let downAt=-1, dAt=null, minHome=1e9; const fightAt={x:first.x,y:first.y};
      for(let i=0;i<30*120;i++){ __hc.update(1/30);
        if(downAt<0&&(first.dead||first.downed)) downAt=i;
        if(downAt>=0){ const hd=Math.min(...us.filter(u=>!u.dead).map(u=>Math.hypot(u.x-u.guardAt.x,u.y-u.guardAt.y)/T)); if(dAt==null) dAt=hd; minHome=Math.min(minHome,hd); }
        if(sq.every(s=>s.dead||s.downed)&&sentry.dead) break; }
      ok(downAt>=0,'the first soldier went down');
      ok(sq.every(s=>s.dead||s.downed),'the rest of the squad went down too ('+sq.filter(s=>s.dead||s.downed).length+'/3)');
      ok(sentry.dead,'the Sentry Gun was torn down');
      ok(dAt!=null&&minHome>dAt-3,'after the first went down none walked back towards the hatch spot ('+(dAt||0).toFixed(1)+' tiles from it then, closest after '+minHome.toFixed(1)+')');
    }catch(e){ ok(false,'error '+e.stack); } return out; }''')
    for l in r: print(l)
    b.close()
print(errs); print('ALL OK' if all(l.startswith('OK') for l in r) and not errs else 'FAIL')
