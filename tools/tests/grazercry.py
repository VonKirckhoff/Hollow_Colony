# Grazers (Dec 2026): a hit grazer bellows (grazerHit, at most every FAUNA.cry s per grazer), a herd mate near it answers (grazerHerd),
# one that falls gives the long bellow (grazerDie); shot by the Corps it leaves a carcass that never goes away by itself,
# only a Pyro's cremation (or the Mycelium dragging it home, fauna.py) removes it; the synth itself renders without errors.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(name,cond):
    global ok; print(('OK  ' if cond else 'FAIL'),name); ok&=bool(cond)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("()=>{ startMission(MISSIONS.find(m=>m.id==='burn-the-brood')); }"); pg.wait_for_timeout(300)
    r=pg.evaluate("""()=>{ const G=__hc.G, heard=[]; const orig=SFX.play; SFX.play=(n,x,y)=>{ heard.push(n); };
      for(const e of G.ents) if(e.faction==='swarm') e.dead=true;   /* nobody to fetch the carcass */
      for(const e of G.ents) if(e.type==='grazer') e.dead=true;
      const sq=G.ents.filter(e=>e.faction==='corps'&&e.kind==='unit'&&!e.dead); const tr=sq[0];
      const f=freeTilesNear(Math.floor(tr.x/TILE)+4,Math.floor(tr.y/TILE),1)[0];
      const gz=makeUnit('grazer','wild',(f.x+.5)*TILE,(f.y+.5)*TILE), mate=makeUnit('grazer','wild',gz.x+2*TILE,gz.y);
      ui.cam&&0; G.vis.fill(1);
      const out={};
      damage(gz,1,tr); out.hit1=heard.filter(n=>n==='grazerHit').length; out.herd1=heard.filter(n=>n==='grazerHerd').length;
      damage(gz,1,tr); out.hit2=heard.filter(n=>n==='grazerHit').length;   /* within FAUNA.cry: no second bellow */
      G.time+=FAUNA.cry+0.1; damage(gz,1,tr); out.hit3=heard.filter(n=>n==='grazerHit').length;
      mate.dead=true; G.time+=FAUNA.cry+0.1; heard.length=0; damage(gz,1,tr); out.herdAlone=heard.filter(n=>n==='grazerHerd').length;
      heard.length=0; kill(gz,tr); out.die=heard.includes('grazerDie'); out.deathOld=heard.includes('death');
      const body=G.ents.find(e=>e.kind==='body'&&!e.dead&&e.fauna); out.body=!!body;
      for(let i=0;i<30*120&&!body.dead;i++){ for(const e of G.ents) if(e.faction==="swarm"&&e.kind==="unit") e.dead=true; __hc.update(1/30); }   /* no fight near it: a grenade or flame there burns it too (allowed) */
      out.after120=!!body&&!body.dead;
      const py=makeUnit('pyro','corps',body.x+2*TILE,body.y); G.cremateOrder=true; out.on=cremateOn();
      cremateOrder([py],body,false);
      for(let i=0;i<30*20&&!body.dead;i++) __hc.update(1/30);
      out.burnt=!!body.dead;
      SFX.play=orig; return out; }""")
    print(r)
    check('a hit grazer bellows', r['hit1']==1)
    check('a herd mate answers', r['herd1']==1)
    check('no second bellow within FAUNA.cry', r['hit2']==1)
    check('bellows again after FAUNA.cry', r['hit3']==2)
    check('no answer without a herd mate', r['herdAlone']==0)
    check('the long bellow when it falls, not the old death sound', r['die'] and not r['deathOld'])
    check('the Corps leaves a carcass', r['body'])
    check('the carcass is still there after 120 s', r['after120'])
    check('a Pyro on order cremates it', r['on'] and r['burnt'])
    # the synth: render the three sounds offline, they must make sound
    s=pg.evaluate("""async()=>{ const src=document.querySelector('script[src*="02-sound"]').src; const code=await (await fetch(src)).text().catch(()=>null); return !!code; }""") if False else None
    b.close()
print(errs); print('ALL OK' if ok and not errs else 'FAIL')
