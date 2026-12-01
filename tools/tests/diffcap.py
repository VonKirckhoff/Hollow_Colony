# Difficulty cap (Dec 2026): a campaign mission can be played at most on the best difficulty the previous mission was won on.
# Mission 1, trainings and skirmish are free; Shift-click (previous not won) = Easy only; the dev unlock lifts the cap. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m);
  const btns=()=>[...document.querySelectorAll('#s-brief .diff-seg button')].map(b=>b.dataset.diff+(b.disabled?'-':'')+(b.classList.contains('on')?'*':'')).join(' ');
  try{ ui.progress={results:{}}; ui.diff='hard';
  for(const [side,L] of [['corps',MISSIONS],['swarm',SWARM_MISSIONS],['rogue',ROGUE_MISSIONS]]){ ui.campSide=side; ui.diff='hard';
    openBriefing(0); ok(btns()==='easy normal hard*',side+' mission 1 free: '+btns()); ok($('#b-diffcap').hidden,side+' no note on mission 1');
    recordWin(L[0].id,'normal',100,false); openBriefing(1);
    ok(btns()==='easy normal* hard-',side+' mission 2 after Normal: '+btns()); ok(!$('#b-diffcap').hidden&&/Hard opens once/.test($('#b-diffcap').textContent),side+' note: '+$('#b-diffcap').textContent);
    ok(diffFor(L[1])==='normal',side+' starts on Normal, not Hard'); ok(ui.diff==='hard',side+' your choice stays Hard');
    document.querySelector('#s-brief [data-diff="hard"]').click(); ok(ui.diff==='hard'&&btns()==='easy normal* hard-',side+' clicking locked Hard does nothing');
    document.querySelector('#s-brief [data-diff="easy"]').click(); ok(ui.diff==='easy'&&diffFor(L[1])==='easy',side+' Easy can still be picked');
    ui.diff='hard'; openBriefing(2); ok(btns()==='easy* normal- hard-',side+' mission 3 via Shift-click (2 not won): Easy only: '+btns()); ok(/Normal and Hard open/.test($('#b-diffcap').textContent),side+' note 2: '+$('#b-diffcap').textContent);
    recordWin(L[1].id,'hard',100,false); openBriefing(2); ok(btns()==='easy normal hard*',side+' mission 3 after Hard on 2: free');
    devUnlock=true; recordWin(L[0].id,'easy',1,false); delete ui.progress.results[L[1].id]; openBriefing(2); ok(btns()==='easy normal hard*',side+' dev unlock lifts the cap'); devUnlock=false; }
  ui.campSide='corps'; ui.progress={results:{}}; ui.diff='hard'; recordWin(MISSIONS[0].id,'easy',1,false);
  __hc.startMission(MISSIONS[1]); ok(__hc.G.diffKey==='easy','a started mission really plays on the cap: '+__hc.G.diffKey); goMenu('menu');
  __hc.startMission(TRAINING[Object.keys(TRAINING)[0]]); ok(__hc.G.diffKey==='hard','a training stays free'); goMenu('menu');
  goMenu('skirmish'); ok(![...document.querySelectorAll('#s-skirmish .diff-seg button')].some(b=>b.disabled),'skirmish free'); goMenu('menu');
  }catch(e){ out.push('FAIL error '+e.message+' '+e.stack); } return out.join('\\n'); }'''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; }")
    r=pg.evaluate(JS); print(r)
    pg.evaluate("()=>{ ui.campSide='corps'; ui.progress={results:{}}; recordWin(MISSIONS[0].id,'normal',1,false); ui.diff='hard'; goMenu('campaign'); openBriefing(1); }")
    pg.screenshot(path='/tmp/diffcap.png'); b.close()
print('errors',errs[:5]); print('ALL OK' if 'FAIL' not in r and not errs else 'SOME FAILED')
