# The selection panel never scrolls: a small selection shows a cell per unit, a big one (a whole swarm) one tile per type
# with its count, the type's health together and how many are below half; clicking a tile selects only that type.
from playwright.sync_api import sync_playwright
errs=[]; out=[]
def ok(c,m): out.append(('OK   ' if c else 'FAIL ')+m)
with sync_playwright() as p:
    b=p.chromium.launch()
    for vw,vh in [(1366,800),(1024,768)]:
        pg=b.new_page(viewport={'width':vw,'height':vh}); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
        pg.evaluate("()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-siege')); }"); pg.wait_for_timeout(500)
        r=pg.evaluate('''()=>{ const G=__hc.G, h=hives()[0], made=[]; G.swarm.capExtra=200;
          const kinds=['drone','crawler','spitter','brute','bloater']; for(let i=0;i<60;i++){ const u=makeUnit(kinds[i%5],'swarm',h.x+((i%10)-5)*12,h.y+Math.floor(i/10)*12); u.mine=true; made.push(u); }
          made[0].hp=made[0].maxHp*0.2; made[1].hp=made[1].maxHp*0.3;
          const res={}; const look=()=>{ renderSelection(); const el=document.querySelector('#selection'), box=el.querySelector('.sel-groups');
            return {compact:!!el.querySelector('.sel-compact'), tiles:el.querySelectorAll('.sel-ctile').length, cells:el.querySelectorAll('.sel-cell').length,
              fits:box?box.scrollHeight<=box.clientHeight+1:true, hurt:[...el.querySelectorAll('.sel-ctile .hurt')].map(x=>+x.textContent)}; };
          selectEntities(made.slice(0,5),false); res.small=look();
          selectEntities(made,false); res.big=look();
          res.cnt=[...document.querySelectorAll('.sel-ctile .cnt')].map(x=>+x.textContent);
          return res; }''')
        ok(r['small']['fits'] and (vw<1366 or r['small']['cells']==5),f'{vw}: 5 units fit (cells at 1366)')
        ok(r['big']['compact'] and r['big']['tiles']==5 and r['big']['cells']==0,f'{vw}: 60 units: one tile per type ({r["big"]["tiles"]})')
        ok(r['big']['fits'],f'{vw}: no scrolling')
        ok(sorted(r['cnt'])==[12]*5,f'{vw}: counts {r["cnt"]}')
        ok(sum(r['big']['hurt'])==2,f'{vw}: wounded below half shown {r["big"]["hurt"]}')
        pg.screenshot(path=f'/tmp/selcompact{vw}.png')
        pg.locator('.sel-ctile').first.dispatch_event('pointerdown')
        n=pg.evaluate("()=>{ const s=__hc.G.sel; return [s.length,new Set(s.map(e=>e.type)).size]; }")
        ok(n==[12,1],f'{vw}: click a tile selects only that type {n}')
        pg.close()
    b.close()
print('\n'.join(out)); print('errors',errs[:3]); print('ALL OK' if all(l.startswith('OK') for l in out) and not errs else 'SOME FAILED')
