# Skirmish on the Trophy wall (Dec 2026): best win per map, seven trophies, the end screen, the map list, custom maps count for nothing,
# Start fresh keeps it with the wall, an old wall without it still opens, one screen at 1366x800 and 1024x768. Must end with ALL OK.
from playwright.sync_api import sync_playwright
import os
os.makedirs('/tmp/skt',exist_ok=True); errs=[]
JS=r'''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m);
  const T=()=>trophies(), have=k=>!!T()['skirmish:'+k];
  /* a skirmish won through the game's own trigger: every hive killed, at a chosen mission time */
  const win=(map,diff,time,opt={})=>{ ui.diff=diff; startMission(skirmishMission(map)); if(G.skyHold) G.skyHold=false; G.time=time;
    if(opt.before) opt.before(); for(const h of hives()) kill(h,null); for(let i=0;i<60&&!G.over;i++) update(0.05); const r=G.skirmishWon; showEnd(); return r; };
  const soldier=()=>G.ents.find(e=>!e.dead&&e.type==='trooper'&&e.faction==='corps');
  const lose1=()=>kill(soldier(),null), gun=()=>{ G.builtNew={sentry:1}; }, txt=()=>$('#e-vets').textContent;
  try{ localStorage.removeItem('hc-trophies'); store.set('hc-trophies',{'swarm:easy':{at:1}});
  goMenu('trophies'); trophTab='skirmish'; buildTrophies(); ok(document.querySelectorAll('.skmap').length===8&&!document.querySelector('.skmap.won'),'an old wall opens: 8 grey battlefields');
  let r=win('kappa','easy',500); ok(r.news==='first'&&!r.won.length,'Easy win: recorded, no feat'); ok(/First win here: Easy/.test(txt()),'end screen: '+txt()); ok(G.over.win&&!$('#s-end').hidden,'victory screen');
  r=win('kappa','normal',1000,{before:()=>{lose1();gun();}}); ok(r.news==='diff'&&!r.won.length,'slow Normal win with a loss and a gun: new difficulty, no feat'); ok(G.stats.soldiers===1,'the loss was counted');
  r=win('kappa','normal',940,{before:()=>{lose1();gun();}}); ok(r.news==='time'&&/New record on Normal/.test(txt()),'faster: '+txt());
  r=win('kappa','easy',60); ok(r.news===null&&skirmishBest('kappa').diff==='normal'&&/remains Normal/.test(txt()),'a fast Easy win does not replace Normal');
  r=win('kappa','normal',1000,{before:()=>{gun(); const s=soldier(); goDown(s,null);}}); ok(r.won.join()==='skirmish:whole','nobody lost (one only down): '+r.won); ok(/Trophy earned/.test(txt())&&/All Accounted For/.test(txt()),'end screen names it');
  r=win('kappa','normal',890,{before:()=>{lose1();gun();}}); ok(r.won.join()==='skirmish:fast','within 15 minutes: '+r.won);
  r=win('kappa','normal',901,{before:()=>{lose1();}}); ok(r.won.join()==='skirmish:boots','no Sentry Gun: '+r.won);
  for(const m of skirmishMaps()) if(m!=='convoy'&&m!=='maw') win(m,'hard',1200);
  ok(!have('easy'),'6 of 8 maps: no Foothold yet'); r=win('convoy','hard',1200); ok(!r.won.length,'one of two five-hive maps');
  r=win('maw','hard',1300); ok(r.won.slice().sort().join()==='skirmish:easy,skirmish:hard,skirmish:last,skirmish:normal','the last map on Hard: all four at once: '+r.won);
  ok(SKIRMISH_LAST.every(id=>skirmishMission(id).start.hives.length===5),'both Last Light maps have five hives');
  ok(!!T()['swarm:easy'],'other trophies stay');
  ok(!Object.keys(ui.progress.results).includes('skirmish'),'skirmish stays out of the campaign progress');
  /* a real Sentry Gun order counts through builtNew */
  startMission(skirmishMission('kappa')); ok(!(G.builtNew&&G.builtNew.sentry),'a new skirmish starts without built guns');
  G.over=null; G.skirmishWon=undefined; endGame(false,'x'); ok(!G.skirmishWon,'a defeat records nothing');
  /* maps of your own */
  const code=l=>JSON.stringify({key:'tt',name:'My map',desc:'d',layout:l}), L=MAPS.kappa.layout.slice();
  const keep=T(); store.set('hc-trophies',{}); const id=addCustomMap(code(L)); r=win(id,'hard',100); ok(r.news==='first'&&!r.won.length&&!!skirmishBest(id)&&/counts for no trophy/.test(txt()),'own map: best win, no trophy'); ok(skirmishCount('easy')===0,'own map does not count');
  addCustomMap(code(L)); ok(!!skirmishBest(id),'the same map again keeps it'); addCustomMap(code([...L,L[0]])); ok(!skirmishBest(id),'a changed map starts over'); win(id,'easy',100); removeCustomMap(id); ok(!skirmishBest(id),'a removed map is forgotten'); store.set('hc-trophies',keep);
  ok(!!devHelp('SKIRMISH_TROPHY|fast'),'dev help');
  }catch(e){ out.push('FAIL error '+e.message+' '+e.stack); } return out.join('\n'); }'''
FIT=r'''()=>{ const s=document.querySelector('#s-trophies'), r=document.querySelector('#trophy-wall').getBoundingClientRect(), bad=[...document.querySelectorAll('#trophy-wall .plaque,#trophy-wall .skmap')].filter(e=>e.scrollHeight>e.clientHeight+1||e.scrollWidth>e.clientWidth+1).length, t=[...document.querySelectorAll('#troph-tabs button')].map(b=>b.getBoundingClientRect().top);
  return [Math.round(r.bottom),innerHeight,bad,s.scrollHeight<=s.clientHeight+1, new Set(t.map(Math.round)).size]; }'''
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':800}); pg=c.new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
    def boot():
        pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        pg.evaluate("()=>{ diffCap=()=>null; }")
    boot(); r=pg.evaluate(JS); print(r); res.append(r)
    for mix in (0,1):
        if mix: pg.evaluate('''()=>store.set('hc-trophies',{'skirmish:maps':{kappa:{diff:'hard',time:860,at:1},canyons:{diff:'normal',time:1145,at:1},hollow:{diff:'easy',time:1421,at:1}},'skirmish:fast':{at:Date.now(),map:'Kappa Basin'}})''')
        for w,h in ((1366,800),(1024,768),(1920,1080)):
            pg.set_viewport_size({'width':w,'height':h})
            for tab in ('skirmish','corps'):
                pg.evaluate("t=>{ goMenu('trophies'); trophTab=t; buildTrophies(); }",tab); pg.wait_for_timeout(250); f=pg.evaluate(FIT)
                good=f[0]<=f[1] and f[3] and f[2]==0; l=('OK   ' if good else 'FAIL ')+f'{tab} fits at {w}x{h}: {f}'; print(l); res.append(l)
                if tab=='skirmish': pg.screenshot(path=f'/tmp/skt/wall{mix}-{w}.png')
            pg.evaluate("()=>goMenu('skirmish')"); pg.wait_for_timeout(200); pg.screenshot(path=f'/tmp/skt/list{mix}-{w}.png')
    pg.set_viewport_size({'width':1366,'height':800})
    pg.evaluate('''()=>{ ui.diff='normal'; startMission(skirmishMission('canyons')); G.time=800; for(const h of hives()) kill(h,null); for(let i=0;i<60&&!G.over;i++) update(0.05); showEnd(); }'''); pg.wait_for_timeout(2500); pg.screenshot(path='/tmp/skt/end.png')
    # save, reload, continue, win: the sentry and the loss are remembered
    r=pg.evaluate('''()=>{ store.set('hc-trophies',{}); ui.diff='normal'; startMission(skirmishMission('kappa')); G.time=100; G.builtNew={sentry:1}; kill(G.ents.find(e=>e.type==='trooper'&&e.faction==='corps'),null); saveGame(); G.builtNew={}; G.stats.soldiers=0; loadGame(); for(const h of hives()) kill(h,null); for(let i=0;i<60&&!G.over;i++) update(0.05); return G.skirmishWon.won.join(); }''')
    l=('OK   ' if r=='skirmish:fast' else 'FAIL ')+'after save/load only Lightning: '+r; print(l); res.append(l)
    # Start fresh with the wall kept
    pg.evaluate("()=>{ $('#fresh-troph').checked=true; $('#btn-fresh').click(); $('#btn-fresh').click(); }"); pg.wait_for_timeout(900)
    r=pg.evaluate("()=>!!skirmishBest('kappa')"); l=('OK   ' if r else 'FAIL ')+'Start fresh with the wall kept keeps the best wins'; print(l); res.append(l)
    b.close()
print('errors',errs[:5]); print('ALL OK' if not any('FAIL' in x for x in res) and not errs else 'SOME FAILED')
