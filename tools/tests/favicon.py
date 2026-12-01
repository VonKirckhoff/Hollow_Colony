# The favicon follows the faction you play (Dec 2026): briefing and mission start set the faction mark,
# the campaign screen follows the side you picked; the main menu and skirmish bring back favicon.svg. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m);
  const ico=()=>document.querySelector('link[rel="icon"]').getAttribute('href'), col=f=>encodeURIComponent(FACTION_MARK[f]);
  try{ ok(ico()==='favicon.svg','start: the eclipse');
  for(const [side,L] of [['corps',MISSIONS],['swarm',SWARM_MISSIONS],['rogue',ROGUE_MISSIONS]]){ ui.campSide=side; goMenu('campaign');
    ok(ico().includes(col(side)),side+' campaign screen: own mark');
    openBriefing(0); ok(ico().startsWith('data:image/svg+xml')&&ico().includes(col(side)),side+' briefing: own mark');
    __hc.startMission(L[0]); ok(ico().includes(col(side)),side+' in the mission: own mark');
    goMenu('menu'); ok(ico()==='favicon.svg',side+' back in the menu: eclipse'); }
  __hc.startMission(TRAINING[Object.keys(TRAINING)[0]]); ok(ico().includes(col('corps')),'training: a mark'); goMenu('skirmish'); ok(ico()==='favicon.svg','skirmish screen: eclipse');
  goMenu('campaign'); for(const side of ['swarm','rogue','corps']){ document.querySelector('#camp-side [data-side="'+side+'"]').click(); ok(ico().includes(col(side)),'side button '+side+': own mark'); } goMenu('menu');
  ok(document.querySelectorAll('link[rel="icon"]').length===1,'one icon link');
  }catch(e){ out.push('FAIL error '+e.message+' '+e.stack); } return out.join('\\n'); }'''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ diffCap=()=>null; devUnlock=true; ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; }")
    r=pg.evaluate(JS); print(r)
    # a look at the three icons at tab size
    html=pg.evaluate("()=>['corps','swarm','rogue'].map(f=>{ setFavicon(f); return document.querySelector('link[rel=icon]').href; })")
    p2=b.new_page(); p2.set_content('<body style="background:#dee1e6;margin:8px">'+''.join(f'<img src="{h}" width="16" height="16" style="margin:6px"><img src="{h}" width="32" height="32" style="margin:6px">' for h in html)+'</body>')
    p2.wait_for_timeout(200); p2.screenshot(path='/tmp/favicons.png',clip={'x':0,'y':0,'width':220,'height':60}); b.close()
print('errors',errs[:5]); print('ALL OK' if 'FAIL' not in r and not errs else 'SOME FAILED')
