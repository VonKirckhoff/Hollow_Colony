# The Matron's Call (Dec 2026): the Corps camp at the cave mouth cannot be taken. The Command Post is sealed (no damage, SEALED,
# the Brood does not go for it), the camp's floodlights (a sealed camp generator) blind the Brood (mission.lightBlind), and every man
# of the garrison who dies is replaced by the Icarus (MC_CAMP), as often as needed; fire teams keep coming; the garrison stays home
# when the wall falls; save/load keeps a flight on its way.
import sys
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++){ const m=G.vars&&G.vars.mother; if(m&&!m.dead) m.hp=Math.max(m.hp,m.maxHp*0.3); __hc.update(1/30); } };
 try{
  step(1); const V=G.vars, hq=V.hq;
  ok(hq&&hq.invuln&&hq.status&&hq.status.txt==='SEALED','the Command Post is sealed');
  const gen=G.ents.find(e=>!e.dead&&e.def&&e.def.generator); ok(gen&&gen.powered&&gen.invuln&&G.mission.lightBlind,'the camp floodlights burn, sealed');
  ok(dist(gen,hq)<gen.def.light*TILE*0.9,'the light covers the Command Post');
  ok(V.camp&&V.camp.length===8&&g_all(),'eight men in the garrison'); function g_all(){ return V.camp.every(sl=>G.ents.some(e=>e.id===sl.id&&e.mcCamp)); }
  /* a Brute at the Command Post: it does not go for it, and a hit does nothing */
  const br=makeUnit('brute','swarm',hq.x+2*TILE,hq.y); br.invuln=true; ok(!validTarget(br,hq,true),'the Brood cannot target it, not even on a click');
  const hp0=hq.hp; damage(hq,5000,br); ok(hq.hp===hp0&&!hq.dead,'a hit does nothing');
  ok(inGeneratorLight(br),'a Brute in the camp stands in the light'); step(0.5); ok(br.blindT>0,'and is blinded (slow and clumsy)'); br.dead=true;
  /* two men of the garrison die: the Icarus brings two of the same kind */
  for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true;   /* no Brood in the way */
  const sls=V.camp.filter(sl=>{ const u=G.ents.find(e=>e.id===sl.id); return u&&(u.type==='trooper'||u.type==='gunner'); }).slice(0,2), types=sls.map(sl=>sl.type).sort().join(',');
  const old=sls.map(sl=>sl.id); for(const sl of sls) G.ents.find(e=>e.id===sl.id).dead=true;
  step(MC_CAMP.gather+1); const lz=G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce); ok(lz&&lz.flight&&lz.flight.cargo.slice().sort().join(',')===types,'a flight for the two ('+(lz&&lz.flight&&lz.flight.cargo.join(','))+')');
  /* save and load while it is on its way */
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const G2=__hc.G, V2=G2.vars; ok(V2.campFlight&&G2.ents.some(e=>!e.dead&&e.def&&e.def.reinforce&&e.flight),'the flight is still on its way after loading');
  const step2=s=>{ for(let i=0;i<s*30&&!G2.over;i++){ const m=V2.mother; if(m&&!m.dead) m.hp=Math.max(m.hp,m.maxHp*0.3); __hc.update(1/30); } };
  let t=0; while(t<60&&V2.campFlight){ step2(0.5); t+=0.5; }
  const nw=sls.map(sl=>V2.camp.find(o=>o.home.x===sl.home.x&&o.home.y===sl.home.y)).map(sl=>G2.ents.find(e=>e.id===sl.id&&!e.dead));
  ok(!V2.campFlight&&nw.every(u=>u&&!old.includes(u.id)),'landed after '+t+' s, both slots filled by new men');
  ok(nw.every(u=>u&&u.invuln&&u.mcCamp),'off the ramp they cannot be hurt');
  step2(MC_CAMP.safe+2); const homeOf=u=>V2.camp.find(sl=>sl.id===u.id).home;
  ok(nw.every(u=>!u.invuln),'after '+MC_CAMP.safe+' s they can');
  ok(nw.every(u=>Math.hypot(u.x-homeOf(u).x,u.y-homeOf(u).y)<1.5*TILE&&u.order&&u.order.type==='hold'),'they hold at their places ('+nw.map(u=>(Math.hypot(u.x-homeOf(u).x,u.y-homeOf(u).y)/TILE).toFixed(1)+':'+(u.order&&u.order.type)).join(' ')+')');
  /* the whole garrison dies: all eight replaced, and fire teams still come */
  for(const sl of V2.camp){ const u=G2.ents.find(e=>e.id===sl.id); if(u) u.dead=true; }
  t=0; while(t<20&&!V2.campFlight){ step2(0.5); t+=0.5; } t=0; while(t<60&&V2.campFlight){ step2(0.5); t+=0.5; }
  ok(V2.camp.every(sl=>G2.ents.some(e=>e.id===sl.id&&!e.dead)),'all eight replaced');
  const n0=(V2.mcSqs||[]).length; V2.raidAt=G2.time-1; for(const S of V2.mcSqs||[]) S.state='held'; step2(1); ok((V2.mcSqs||[]).length===n0+1,'a fire team still goes down');
  /* the wall falls: the garrison stays at the camp */
  for(const e of G2.ents) if(e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true; for(const h of hives()) h.dead=true; step2(1.5);
  ok(V2.open,'the wall is down'); const gar=G2.ents.filter(e=>!e.dead&&e.mcCamp); ok(gar.length===8&&gar.every(u=>!u.mcSq),'the garrison stays home ('+gar.filter(u=>u.mcSq).length+' in a squad)');
 }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
diff=sys.argv[1] if len(sys.argv)>1 else 'hard'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",diff); pg.wait_for_timeout(300)
    out=pg.evaluate(JS); pg.evaluate("()=>{ const G=__hc.G; centerOn(G.vars.hq.x,G.vars.hq.y); }"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/mccamp.png')
    b.close()
print(out); print(errs); print('ALL OK' if 'FAIL' not in out and not errs else 'FAILED')
