# The objectives panel (Nov 2026): only open objectives stay; a done or failed one shows struck through for OBJ_HUD.linger s, then goes.
# A reopened one (Dust Landing's breaching kit) comes back. Save/load keeps gone ones gone. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30;i++){ __hc.update(1/30); hudTick(); } },
  rows=()=>[...document.querySelectorAll('#obj-list li')].map(l=>l.className+':'+l.textContent);
  try{ __hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); const G=__hc.G; step(0.5);
  ok(rows().length===2,'two open at the start ('+rows().join(' | ')+')');
  G.api.complete('reach'); step(0.3); ok(rows().some(r=>/^done:Reach/.test(r)),'done: struck through for a moment');
  step(OBJ_HUD.linger); ok(!rows().some(r=>/Reach/.test(r))&&rows().length===1,'then gone, the open one stays ('+rows().join(' | ')+')');
  G.api.addObjective('x','Test fail'); step(0.3); G.api.fail('x'); step(OBJ_HUD.linger+0.5); ok(!rows().some(r=>/Test fail/.test(r)),'a failed one goes too');
  ok(G.api.isDone('reach'),'still counts as done');
  G.api.addObjective('kit','Kit'); G.api.complete('kit'); step(OBJ_HUD.linger+0.5); const o=G.objectives.find(o=>o.id==='kit'); o.state='active'; o.gone=false; o.endAt=null; G.objDirty=true; step(0.3);
  ok(rows().some(r=>/^active( newobj)?:Kit/.test(r)),'a reopened one comes back');
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); step(0.5); ok(!rows().some(r=>/Reach/.test(r))&&rows().some(r=>/Kit/.test(r)),'after loading: '+rows().join(' | ')); goMenu('menu');
  }catch(e){ out.push('FAIL error '+e.message); } return out.join('\\n'); }'''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; }")
    r=pg.evaluate(JS); print(r); b.close()
print('errors',errs[:5]); print('ALL OK' if 'FAIL' not in r and not errs else 'SOME FAILED')
