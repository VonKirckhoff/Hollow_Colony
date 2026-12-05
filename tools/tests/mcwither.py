# The Matron's Call (Dec 2026): after the wall falls the teams rope down a borehole MOTHER_RAID.fwd tiles short of the wall; fire teams come as fast on Easy and Normal as on Hard; once the wall is down she withers only
# down to MC_MATRON.last and never dies by herself; with no fire team man standing, the next team comes after MOTHER_RAID.gone s.
import sys
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); };
 try{
  step(1); const m=G.vars.mother; for(const h of hives()) h.invuln=true;
  G.vars.raidAt=G.time; step(0.5); const gap=G.vars.raidAt-G.time;
  ok(Math.abs(gap-MOTHER_RAID.every/MOTHER_RAID.reinforce)<1,G.diffKey+': next team in '+gap.toFixed(0)+' s, as on Hard');
  for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true;
  for(const h of hives()){ h.invuln=false; h.dead=true; } step(1); ok(G.vars.open,'the wall is down');
  /* nobody fights her: every man of a fire team is taken away as soon as he comes */
  const wipe=()=>{ for(const u of G.ents.filter(u=>!u.dead&&u.kind==='unit'&&u.faction==='corps')) if(!u.mcCamp&&!u.def.builder) u.dead=true; };
  let t=0, teams=0, waits=[], last=G.time; const r0=G.vars.raids;
  while(t<220&&!m.dead){ const r=G.vars.raids; step(0.5); t+=0.5; if(G.vars.raids>r){ teams++; waits.push(G.time-last); } if(mcFighters()){ last=G.time; wipe(); } }
  ok(!m.dead,'no fight: she is still alive after '+t+' s');
  ok(m.hp<=G.vars.paceHp*MC_MATRON.last+1&&m.hp>0,'withered down to '+Math.round(100*m.hp/G.vars.paceHp)+'% of what she had, no further');
  ok(teams>=20,'fire teams keep coming ('+teams+')'); ok(Math.max(...waits.slice(1))<=MOTHER_RAID.gone+1.5,'each within '+MOTHER_RAID.gone+' s once the last is gone (max '+Math.max(...waits.slice(1)).toFixed(1)+')');
  { const E=G.vars.fwd, w=ptWorld('8'); ok(!!E&&Math.hypot((E.x+.5)*TILE-w.x,(E.y+.5)*TILE-w.y)/TILE<=MOTHER_RAID.fwd+3,'they rope down near the wall ('+(E&&Math.round(Math.hypot((E.x+.5)*TILE-w.x,(E.y+.5)*TILE-w.y)/TILE))+' tiles), not at the cave mouth'); }
  ok(G.vars.fire&&m.hitMul===MC_MATRON.fireMul,'after '+MC_MATRON.fireAt+' s incendiary rounds: the Corps hits her '+m.hitMul+'x as hard');
  { const keep=G.ents.filter(u=>!u.dead&&u.kind==='unit'&&u.faction==='corps'&&!u.mcCamp&&!u.def.builder); let w=0; while(w<20&&mcFighters()<=MOTHER_RAID.low){ step(0.5); w+=0.5; }
    for(const u of G.ents.filter(u=>!u.dead&&u.kind==='unit'&&u.faction==='corps'&&!u.mcCamp&&!u.def.builder).slice(MOTHER_RAID.low)) u.dead=true; for(const u of G.ents) if(u.faction==='corps') u.invuln=true;
    const r=G.vars.raids; let t2=0; while(t2<15&&G.vars.raids===r){ step(0.5); t2+=0.5; } ok(G.vars.raids>r&&t2<=MOTHER_RAID.gone+1.5,'with '+MOTHER_RAID.low+' of them still up the next team comes ('+t2+' s)'); for(const u of G.ents) if(u.faction==='corps'&&!u.campSafe) u.invuln=false; }
  /* now let them fight: they finish her */
  let k=0, log=[]; while(k<90&&!m.dead){ step(1); k++; if(k%10==0) log.push(k+':'+Math.round(m.hp)+'/'+mcFighters()+'/'+G.vars.mcSqs.filter(S=>S.side).map(S=>S.state).join(',')+'/'+(G.vars.raidAt-G.time).toFixed(0)+'/'+(G.over?'over':'')); } out.push(log.join(' ')); ok(m.dead,'a fire team kills her in '+k+' s'); step(1); ok(G.over&&!G.over.win,'mission lost');
 }catch(e){ ok(false,'error '+e.message+' '+e.stack); } return out.join('\\n'); }'''
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    for d in (sys.argv[1:] or ['easy','normal','hard']):
        pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",d); pg.wait_for_timeout(300)
        res.append(f'--- {d}\n'+pg.evaluate(JS))
    b.close()
out='\n'.join(res); print(out); print(errs); print('ALL OK' if 'FAIL' not in out and not errs else 'FAILED')
