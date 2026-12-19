# Dust Landing (Dec 2026, mission.repairStay): a repair ordered with the whole squad selected sends only the Engineers; the rest keep their places, and the
# Engineers walk back afterwards (in a formation, without one, after a chain of repairs, after the squad moved on, save/load); other missions as before.
# The second Engineer comes with the second drop. The breaks are marked DUST_MEND_WAIT s after a nest burns. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; res=[]
src=open(__file__.replace('repairstay','mend')).read(); ns={}
exec(src[src.index("HEAD='''"):src.index('CASES=[')],ns); HEAD,TAIL=ns['HEAD'],ns['TAIL']
SQ='''const G=start(); const add=G.api.spawn('engineer',{x:44,y:36},1)[0]; add.invuln=true; const S=corps(); const P=[[40,36],[42,36],[44,36],[40,38],[42,38],[44,38],[41,37]]; S.forEach((u,i)=>{ tp(u,...P[i]); u.formation=null; u.slot=null; });
  const pos=()=>S.map(u=>({x:u.x,y:u.y})), off=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/TILE, run=s=>{ for(let i=0;i<s*2;i++){ calm(); step(0.5); } }, E=S.filter(u=>u.type==='engineer'), R=S.filter(u=>u.type!=='engineer'), hit=b=>smartCommand((b.box[0]+b.box[2]/2)*TILE,(b.box[1]+b.box[3]/2)*TILE); '''
CASES=[
('loose squad',SQ+'''ok(E.length===2&&R.length===5,'two Engineers, five others'); run(1); const p0=pos(); selectEntities(S); hit(site('tanks')); ok(E.every(e=>e.order&&e.order.type==='repair')&&R.every(u=>!u.order||u.order.type!=='move'),'only the Engineers get the order');
  let far=0; for(let i=0;i<60&&site('tanks');i++){ calm(); step(0.5); R.forEach(u=>{ far=Math.max(far,off(u,p0[S.indexOf(u)])); }); } ok(!site('tanks'),'mended'); ok(far<0.6,'the rest never left ('+far.toFixed(2)+' tiles)'); run(12); const d=E.map(e=>off(e,p0[S.indexOf(e)]).toFixed(2)); ok(d.every(x=>x<0.8),'both Engineers back in their place ('+d+')');'''),
('in formation',SQ+'''selectEntities(S); setFormation('circle'); run(8); const p0=pos(); hit(site('tanks')); let far=0; for(let i=0;i<60&&site('tanks');i++){ calm(); step(0.5); R.forEach(u=>{ far=Math.max(far,off(u,p0[S.indexOf(u)])); }); } ok(!site('tanks')&&far<0.6,'mended, the rest stayed ('+far.toFixed(2)+')'); run(12); const d=E.map(e=>off(e,p0[S.indexOf(e)]).toFixed(2)); ok(d.every(x=>x<0.9),'back in the circle ('+d+')');'''),
('the squad moved on',SQ+'''run(1); const p0=pos(); selectEntities(S); hit(site('tanks')); run(3); selectEntities(R); smartCommand(50*TILE,37*TILE); for(let i=0;i<60&&site('tanks');i++){ calm(); step(0.5); } run(25); const c={x:R.reduce((a,u)=>a+u.x,0)/R.length,y:R.reduce((a,u)=>a+u.y,0)/R.length}; const d=E.map(e=>off(e,c).toFixed(1)); ok(off(c,p0[1])>5,'the rest moved'); ok(d.every(x=>x<5),'the Engineers follow them ('+d+' tiles)');'''),
('a chain, and save/load',SQ+'''run(1); const p0=pos(), e=E[0], ids=E.map(x=>x.id); const r=G.ents.find(q=>q.type==='relay'); r.invuln=false; r.hp=r.maxHp*0.9; selectEntities(S); hit(site('tanks')); run(3); selectEntities(S); smartCommand(r.x,r.y); ok(E.every(x=>x.order.target===r),'on to the tower'); ok(E.every(x=>off(x.order.back,p0[S.indexOf(x)])<0.3),'still knows his first place'); r.hp=r.maxHp*0.5;
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); run(40); const d=ids.map((id,i)=>off(__hc.G.ents.find(q=>q.id===id),p0[S.indexOf(E[i])]).toFixed(2)); ok(d.every(x=>x<0.8),'back in place after both ('+d+')');'''),
('elsewhere as before','''__hc.startMission(MISSIONS.find(m=>m.id==='hold-kappa')); const G=__hc.G; step(0.5); const s=G.ents.find(b=>b.kind==='building'&&b.faction==='corps'&&b.maxHp>50); s.hp=s.maxHp*0.5; const e=makeUnit('engineer','corps',s.x+5*TILE,s.y), t=corps().find(u=>u.type==='trooper'); selectEntities([e,t]); smartCommand(s.x,s.y); ok(e.order&&e.order.type==='repair'&&!e.order.back&&t.order&&t.order.x!=null,'in Hold Kappa the rest still come along');'''),
('the second drop',SQ+'''lz().flight=null; nests(false); const c=lz().flight.cargo.slice().sort().join(','); ok(c==='engineer,medic,trooper,trooper','Medic, two Troopers, Engineer ('+c+')');'''),
('no double Engineer','''const G=start(); for(const u of corps()) if(u.type==='engineer') u.dead=true; G.vars.tanksOk=true; G.charges={breach:{state:'blown'}}; G.vars.open=true; kill(hive(true),null); step(0.5); kill(hive(false),null); for(let i=0;i<9;i++){ calm(); step(1); } const c=lz().flight.cargo; ok(G.vars.nestsOut&&c.filter(x=>x==='engineer').length===1,'one Engineer on the way ('+c+')');'''),
('the marks wait','''const G=start(); G.vars.tanksOk=true; G.charges={breach:{state:'blown'}}; G.vars.open=true; kill(hive(true),null); let s=0; for(;s<12&&!site('pipe-west');s+=0.25){ calm(); step(0.25); if(s>0.5&&s<4) if(G.markers.some(m=>/^pipe/.test(m.id))||obj('pipes')) ok(false,'marked too soon'); } ok(s>=DUST_MEND_WAIT&&s<DUST_MEND_WAIT+1.5,'marked after '+s+' s'); ok(obj('pipes')&&obj('nest').state==='done','objectives');'''),
]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; ui.shots=false; }")
    for n,body in CASES: r=pg.evaluate(HEAD+body+TAIL); print('--',n); print(r); res.append(r)
    b.close()
print('errors',errs[:5]); print('ALL OK' if all('FAIL' not in r for r in res) and not errs else 'SOME FAILED')
