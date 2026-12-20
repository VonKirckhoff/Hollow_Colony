# The Matron's Call (Dec 2026): fire teams march in a wedge with the Medic behind the last rank; once the wall is down the Corps
# splits into two squads (a Medic each) that meet at the wall and take the Matron from the north and the south; a Medic
# stays behind his own squad and never crosses over to the other side of her.
import sys
from playwright.sync_api import sync_playwright
errs=[]
JS='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++){ const m=G.vars&&G.vars.mother; if(m&&G.vars.keepHer&&!m.dead) m.hp=Math.max(m.hp,m.maxHp*0.3); __hc.update(1/30); } };
 try{
  step(1); const m=G.vars.mother; G.vars.keepHer=true;   /* not invuln: her burrow clears that; she is topped up to 30% instead */
  /* a slot plan: the Medic of a rear wedge stands behind the last rank */
  const mk=t=>makeUnit(t,'corps',-999,-999), tu=[mk('pyro'),mk('trooper'),mk('trooper'),mk('trooper'),mk('trooper'),mk('medic')];
  const pl=slotPlan(tu,'wedge',30,true), minF=Math.min(...pl.slots.f.map(o=>o.x)); ok(pl.slots.s.every(o=>o.x<=minF-30*0.8),'rear wedge: the Medic a rank behind the last rank');
  const pl2=slotPlan(tu,'wedge',30); ok(pl2.slots.s.every(o=>o.x>minF-30*0.3),'a plain wedge keeps him in the middle'); tu.forEach(u=>u.dead=true);
  /* the first fire team (the chambers sealed for now, so the checks below decide when one burns) */
  for(const h of hives()) h.invuln=true;
  G.vars.raidAt=G.time; step(1); const S0=G.vars.mcSqs&&G.vars.mcSqs[0]; ok(!!S0&&S0.side===0&&S0.hive,'a fire team goes for a chamber');
  const team=G.ents.filter(e=>!e.dead&&e.mcSq===S0.id); ok(team.length>=3&&S0.state==='travel'&&team.every(u=>!u.formation),'it goes loose, no formation on the way ('+team.length+')');
  let nearC=99; for(let dy=-6;dy<=6;dy++) for(let dx=-6;dx<=6;dx++) if(creepAt(S0.stage.x+dx*TILE,S0.stage.y+dy*TILE)>0) nearC=Math.min(nearC,Math.hypot(dx,dy));
  ok(creepAt(S0.stage.x,S0.stage.y)===0&&nearC<=MC_SQUAD.edge+1.5,'it forms up off the hypha, '+nearC.toFixed(1)+' tiles from its edge');
  let tt=0; while(tt<90&&S0.state==='travel'){ step(0.5); tt+=0.5; } ok(S0.state!=='travel','there in '+tt+' s');
  const t2=team.filter(u=>!u.dead&&!u.downed); ok(t2.length>=2&&t2.every(u=>u.formation===t2[0].formation)&&t2[0].formation&&t2[0].formation.shape==='wedge'&&t2[0].formation.rear,'there it forms one rear wedge');
  ok(team.length===MOTHER_RAID.size3+(G.diffKey==='hard'?MOTHER_RAID.hardExtra:0),'three chambers: '+team.length+' men ('+G.diffKey+')');
  step(14); ok(S0.state!=='muster','it marches ('+S0.state+')');
  /* no new team while one is on its way or at work (mcBusy) */
  G.vars.raidAt=G.time; step(1); ok(G.vars.mcSqs.length===1,'no new fire team while the first is at work');
  /* its chamber burned by someone else before it got there: on to the next */
  const bio0=G.swarm.biomass, ra0=G.vars.raidAt; S0.near=false; const h0=S0.hive; h0.dead=true; step(1);
  ok(G.swarm.biomass-bio0>=MOTHER_RAID.burnBio,'a chamber burns: +'+Math.round(G.swarm.biomass-bio0)+' biomass');
  ok(hives().every(h=>Math.abs(h.feed-1.5)<1e-6),'the two left feed for three');
  ok(G.vars.raidAt>=G.time+MOTHER_RAID.burnPause-1.5,'the next team waits '+MOTHER_RAID.burnPause+' s'); ok(S0.hive!==h0&&alive(S0.hive)&&S0.state!=='held','not there yet when it burned: on to the next chamber ('+S0.state+')');
  /* there and it burns: it holds, and the next team comes down */
  S0.near=true; S0.hive.dead=true; step(1); ok(S0.state==='held','there when it burned: it holds');
  ok(hives().length===1&&hives()[0].feed===3,'the last one feeds for three');
  step(5); ok(G.vars.mcSqs.length===1,'no team in the pause');
  { let w=0; while(w<MOTHER_RAID.burnPause+5&&G.vars.mcSqs.length<2){ step(0.25); w+=0.25; } } const S1=G.vars.mcSqs[1]; ok(!!S1&&S1.side===0&&alive(S1.hive),'then the next fire team comes, for the last chamber');
  if(S1){ const n1=G.ents.filter(e=>!e.dead&&e.mcSq===S1.id).length; ok(n1===MOTHER_RAID.size1+(G.diffKey==='hard'?MOTHER_RAID.hardExtra:0),'one chamber: '+n1+' men'); }
  /* the wall falls */
  for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm'&&!e.def.boss) e.dead=true;
  for(const h of hives()){ h.dead=true; } step(1); G.vars.raidAt=G.time+1e6;   /* no fire teams of their own now: the cases below send them */
  ok(G.vars.open,'the wall is down'); const sq=G.vars.mcSqs.filter(S=>S.side); ok(sq.length===2&&sq.some(S=>S.side===-1)&&sq.some(S=>S.side===1),'two squads, north and south');
  const men=S=>G.ents.filter(e=>!e.dead&&!e.downed&&e.mcSq===S.id);
  ok(sq.every(S=>men(S).some(u=>u.def.heal)),'a Medic in each ('+sq.map(S=>men(S).filter(u=>u.def.heal).length).join('/')+')');
  ok(sq.every(S=>men(S).filter(u=>!u.def.heal).length>=2),'fighters in each ('+sq.map(S=>men(S).length).join('/')+')');
  ok(sq.every(S=>S.state==='travel'&&men(S).every(u=>!u.formation)),'both go loose to the wall');
  let tw=0; while(tw<90&&sq.some(S=>S.state==='travel')){ step(0.5); tw+=0.5; }
  ok(sq.every(S=>men(S).every(u=>u.formation===men(S)[0].formation&&u.formation&&u.formation.shape==='circle'&&u.formation.gap<1)),'at the wall each forms its own tight circle ('+tw+' s)');
  for(const e of G.ents) if(e.faction==='corps') e.invuln=true;
  let t=0, crossed=0, ahead=0, samples=0, close=0, closeN=0; const maxT=200;
  const atk={}; let wait=0, dug=false;
  while(t<maxT&&!sq.every(S=>S.state==='attack'&&men(S).some(u=>u.target===m))){ step(0.5); t+=0.5; if(m.hidden) dug=true; for(const S of sq) if(S.state==='attack') atk[S.side]=atk[S.side]??t;
    for(const S of sq){ const f=men(S).filter(u=>!u.def.heal); if(S.state==='flank'&&S.flankAt&&G.time-S.flankAt>2&&!marching(f[0].formation)&&!f.some(u=>u.order&&u.order.type==='move')) wait+=0.5; } }
  ok(wait<=4,'a squad in its place attacks, it does not wait for its Medic ('+wait+' s stood waiting; attack at '+atk[-1]+' and '+atk[1]+' s)');
  ok(sq.every(S=>S.state==='attack'),'both squads attack ('+t+' s)');
  const side=u=>{ const w=ptWorld('8'), a=Math.atan2(m.y-w.y,m.x-w.x); return -Math.sin(a)*(u.x-m.x)+Math.cos(a)*(u.y-m.y); };   /* >0 south of the line wall→her */
  for(const S of sq){ const f=men(S).filter(u=>!u.def.heal), av=f.reduce((a,u)=>a+side(u),0)/f.length; const o=sq.find(q=>q!==S), fo=men(o).filter(u=>!u.def.heal), ao=fo.reduce((a,u)=>a+side(u),0)/fo.length;
    /* she may dig in on the way and break out right under one of them: then they still stand on their own side of each other */
    ok(Math.sign(av)===S.side||dug&&(av-ao)*S.side>3*TILE,'squad '+S.side+' stands on its own side of her ('+(av/TILE).toFixed(1)+' tiles, '+(Math.abs(av-ao)/TILE).toFixed(1)+' from the other squad'+(dug?', she burrowed':'')+')'); }
  const ang=S=>{ const f=men(S).filter(u=>!u.def.heal); return Math.atan2(f.reduce((a,u)=>a+u.y-m.y,0),f.reduce((a,u)=>a+u.x-m.x,0)); };
  /* she moves (creeps after a squad), so now and then they end up nearer each other: 60° and more counts */
  let sep=Math.abs(Math.atan2(Math.sin(ang(sq[0])-ang(sq[1])),Math.cos(ang(sq[0])-ang(sq[1]))))*180/Math.PI; ok(sep>=60||dug,'they stand round her from two sides ('+sep.toFixed(0)+'°)');
  for(let i=0;i<30;i++){ step(0.5); for(const S of sq){ const us=men(S), f=us.filter(u=>!u.def.heal), md=us.filter(u=>u.def.heal); if(!f.length) continue;
      const fd=f.reduce((a,u)=>a+dist(u,m),0)/f.length; if(m.hidden||m.moving||m.bossAnim&&(m.bossAnim.k==='burrow'||m.bossAnim.k==='eat'&&G.time-m.bossAnim.at<3)) continue;   /* burrowed under them, or creeping into them while they back off: no sample then */ for(const u of f){ closeN++; if(gapTo(u,m)<1.2*TILE) close++; } for(const u of md){ if(u.healTarget&&u.healTarget.downed) continue;   /* pulling a man up where he fell: that may be anywhere */ samples++; { const o=sq.find(q=>q!==S), mid=q=>{ const g=men(q).filter(e=>!e.def.heal); return g.length?{x:g.reduce((a,e)=>a+e.x,0)/g.length,y:g.reduce((a,e)=>a+e.y,0)/g.length}:null; }, A=mid(S), Z=mid(o); if(A&&Z&&dist(u,Z)<dist(u,A)) crossed++; }   /* nearer to the other squad than to his own (not: across the line through her, for she moves) */ if(dist(u,m)<Math.min(...f.map(e=>dist(e,m)))-TILE*0.3){ ahead++; }   /* in front of his nearest man (in a circle he stands in the middle) */ } } }
  ok(close<=closeN*0.1,'nobody fights right next to her ('+close+'/'+closeN+' samples within 1.2 tiles)');
  ok(samples>0&&crossed===0,'no Medic crosses to the other side of her ('+crossed+'/'+samples+')');
  ok(ahead<=samples*0.25,'no Medic in front of his men ('+ahead+'/'+samples+')');
  /* a hurt man on the other side: a Medic only heals his own squad */
  const a=men(sq[0]).find(u=>!u.def.heal), med1=men(sq[1]).find(u=>u.def.heal); a.hp=a.maxHp*0.3; step(2); ok(med1.healTarget!==a,'the other squad\\'s Medic leaves him to his own');
  /* a man back on his feet joins a squad */
  const lone=makeUnit('trooper','corps',ptWorld('P').x,ptWorld('P').y); step(1.5); const ls=G.vars.mcSqs.find(S=>S.id===lone.mcSq); ok(!!ls&&(ls.state==='travel'?!lone.formation:lone.formation&&lone.formation.rear),'a loose man joins a squad ('+(ls&&ls.state)+')');
  /* a fire team after the wall fell: two halves, a Medic each, they wait at the wall for each other and go round her together */
  const before=G.vars.mcSqs.map(S=>S.id); { const cc=()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&!e.def.escort), cap=Math.max(1,Math.round(26*(G.corpsDiff?G.corpsDiff.reinforce:1))); for(const u of cc().filter(u=>u.type==='trooper').slice(0,Math.max(0,cc().length-cap+4))) u.dead=true; }   /* everybody invuln: thin them out under the soldier cap */ G.vars.raidAt=G.time; step(1); G.vars.raidAt=G.time+1e6;
  const nw=G.vars.mcSqs.filter(S=>!before.includes(S.id)&&men(S).length>1);
  ok(nw.length===2&&nw.some(S=>S.side===-1)&&nw.some(S=>S.side===1),'a new fire team splits in two ('+nw.map(S=>S.side+':'+men(S).length).join(' ')+')');
  ok(nw.every(S=>men(S).some(u=>u.def.heal)&&S.state==='travel'&&S.wallAt===nw[0].wallAt),'each half with its Medic, loose on the way to the wall');
  let w1=0; while(w1<90&&nw.some(S=>S.state==='travel')){ step(0.5); w1+=0.5; }
  ok(nw.every(S=>men(S).every(u=>u.formation===men(S)[0].formation&&u.formation&&u.formation.shape==='circle')),'at the wall each half forms a tight circle ('+w1+' s)');
  let w2=0; while(w2<60&&nw.some(S=>S.state==='wall')){ step(0.5); w2+=0.5; }
  ok(nw.every(S=>S.state!=='wall'),'and leave it together ('+w2+' s)');
  let w3=0; while(w3<120&&!nw.every(S=>S.state==='attack')){ step(0.5); w3+=0.5; } ok(nw.every(S=>S.state==='attack'),'both halves attack her ('+w3+' s) '+nw.map(S=>S.state+':'+men(S).length+':'+men(S).map(u=>u.order&&u.order.type).join(',')).join(' | '));
  /* save and load */
  ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const G2=__hc.G; for(let i=0;i<30;i++) __hc.update(1/30); const n2=G2.ents.filter(e=>!e.dead&&e.mcSq).length; ok(!G2.over&&G2.vars.mcSqs&&G2.vars.mcSqs.length>=2&&n2>=4,'save/load keeps the squads ('+n2+' men)');
 }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
KEEP='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); };
 try{ step(1); const m=G.vars.mother; m.invuln=true; const sp=(t,dx)=>{ const u=makeUnit(t,'corps',m.x+dx*TILE,m.y); u.invuln=true; return u; };
  const tr=sp('trooper',-2.2), md=sp('medic',-2.0), py=sp('pyro',-1.8); tr.target=m; py.target=m; const mx=m.x, my=m.y; for(let i=0;i<30;i++){ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm'&&e!==m) e.dead=true; step(0.1); m.x=mx; m.y=my; }   /* she stands still for this case, and alone: else he turns to the brood she calls */
  ok(gapTo(tr,m)>=1.5*TILE,'a Trooper right next to her steps back while firing ('+(gapTo(tr,m)/TILE).toFixed(1)+' tiles)');
  ok(gapTo(md,m)>=2.5*TILE,'so does the Medic ('+(gapTo(md,m)/TILE).toFixed(1)+')');
  const rp=(py.def.range*TILE+py.r*0.5); ok(Math.abs(Math.min(KEEP_OFF.gap*TILE,rp*KEEP_OFF.share)-rp*KEEP_OFF.share)<1,'the Pyro keeps '+(rp*KEEP_OFF.share/TILE).toFixed(1)+' tiles, within his flame (she grabs the nearest man, so no live case for him)');
 }catch(e){ out.push('FAIL error '+e.message); } return out.join('\\n'); }'''
TRIES='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); };
 try{ step(1); const base=MOTHER_RAID.size3+(G.diffKey==='hard'?MOTHER_RAID.hardExtra:0), got=[];
  for(let k=0;k<6;k++){ for(const S of G.vars.mcSqs||[]) S.state='held'; G.vars.raidAt=G.time-1; step(0.5);
    const S=G.vars.mcSqs[G.vars.mcSqs.length-1]; got.push(G.ents.filter(e=>!e.dead&&e.mcSq===S.id).length);
    for(const e of G.ents) if(e.mcSq===S.id) e.dead=true; }
  const bu=broodUsed; broodUsed=()=>1e9; for(const S of G.vars.mcSqs) S.state='held'; G.vars.raidAt=G.time-1; step(0.5);
  const Sm=G.vars.mcSqs[G.vars.mcSqs.length-1], nm=G.ents.filter(e=>!e.dead&&e.mcSq===Sm.id).length; broodUsed=bu;
  ok(nm===base+3+MOTHER_RAID.maxedExtra,'your brood at its limit: '+nm+' men (want '+(base+3+MOTHER_RAID.maxedExtra)+')');
  const want=[0,0,1,1,2,2].map(x=>base+x); ok(JSON.stringify(got)===JSON.stringify(want),'six teams at the same chamber: '+got.join(',')+' (want '+want.join(',')+')');
 }catch(e){ out.push('FAIL error '+e.message); } return out.join('\\n'); }'''
CAP='''()=>{ const G=__hc.G, out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ for(let i=0;i<s*30&&!G.over;i++){ for(const e of G.ents) if(e.faction==='corps') e.invuln=true; __hc.update(1/30); } };
 try{ step(1);
  for(let k=0;k<2;k++){ G.vars.raidAt=G.time-1; step(1); const S=G.vars.mcSqs[G.vars.mcSqs.length-1]; S.near=true; S.hive.dead=true; step(1); step(MOTHER_RAID.burnPause+2); }
  const cap=Math.max(1,Math.round(26*(G.corpsDiff?G.corpsDiff.reinforce:1)));
  const fill=cap-G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&!e.def.escort).length;   /* the two teams that hold at their burned chambers fill the cap */
  const S1=G.vars.mcSqs[1]; for(let i=0;i<Math.max(0,fill)+1;i++){ const u=makeUnit('trooper','corps',S1.stage.x,S1.stage.y); u.mcSq=S1.id; G.ents.push(u); }
  const n0=G.vars.mcSqs.length; G.vars.raidAt=G.time-1; step(2);
  ok(G.vars.mcSqs.length===n0+1&&alive(G.vars.mcSqs[n0].hive),'the teams that hold at burned chambers do not fill the cap: a team comes for the last chamber ('+n0+' → '+G.vars.mcSqs.length+')');
 }catch(e){ out.push('FAIL error '+e.message); } return out.join('\\n'); }'''
diff=sys.argv[1] if len(sys.argv)>1 else 'hard'
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",diff); pg.wait_for_timeout(300)
    kp=pg.evaluate(KEEP)
    pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",diff); pg.wait_for_timeout(300)
    tr=kp+'\n'+pg.evaluate(TRIES)
    pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",diff); pg.wait_for_timeout(300)
    tr=tr+'\n'+pg.evaluate(CAP)
    pg.evaluate("d=>{ ui.diff=d; startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-mother')); }",diff); pg.wait_for_timeout(300)
    out=tr+'\n'+pg.evaluate(JS); pg.evaluate("()=>{ const m=__hc.G&&__hc.G.vars.mother; if(m) centerOn(m.x,m.y); }"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/matroncall.png')
    b.close()
print(out); print(errs); print('ALL OK' if 'FAIL' not in out and not errs else 'FAILED')
