# The Brood attacks as one (late Dec 2026, 12c-brood-assault.js), in The Graft against squad north and its Sentry Gun:
# 1. A: the group gathers out of reach, nobody hit, shields in front, Spitters at the back, then storms faster than it walks
# 2. a right-click goes straight in · 3. a hit while they gather makes them storm at once · 4. Shift+A: two groups from different places
# storm at the same moment · 5. saved and loaded halfway · 6. ASSAULT.on = 0: the old way · 7. a wave of the computer (Corps side) gathers too, hive help does not
from playwright.sync_api import sync_playwright
errs=[]
HEAD='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), T=TILE; try{
  startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-graft')); G.skyHold=false; ASSAULT.on=1; const step=s=>{ for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); }; step(1);
  for(const e of G.ents) if(e.kind==='unit'&&(e.faction!=='corps'||e.graftPost==='tunnel')) e.dead=true; G.vars.searchAt=1e9; G.vars.searched=true; for(const h of hives()) h.cfg.guardMax=0; G.swarm.cfg.guardMax=0;
  const mk=(ty,x,y)=>{ const f=freeTilesNear(x,y,1)[0], u=makeUnit(ty,'swarm',(f.x+.5)*T,(f.y+.5)*T); u.role='brood'; u.mine=true; u.guardAt={x:u.x,y:u.y}; u.post={x:u.x,y:u.y}; return u; };
  const team=(x,y)=>['crawler','drone','spitter','brute','brute','drone','spitter','brute','crawler'].map((t,i)=>mk(t,x+i%3-1,y+Math.floor(i/3)-1));
  const foes=()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.faction==='corps'&&(e.kind==='unit'||e.type==='sentry')), near=u=>Math.min(...foes().map(e=>dist(e,u)))/T;
  const goal={x:44.5*T,y:32.5*T}, until=(f,s)=>{ for(let i=0;i<s*30;i++){ if(f()) return i/30; __hc.update(1/30); } return null; };
'''
TAIL=''' }catch(e){ ok(false,'error '+e.message+' '+e.stack.split('\\n')[1]); } return out; }'''
A=HEAD+'''
  const us=team(44,12); selectEntities(us,false); sendWave(goal.x,goal.y,false); const As=us[0].assault; ok(us.every(u=>u.assault===As),'one group');
  ok(until(()=>As.phase==='gather',30)!=null,'it stops to gather'); ok(us.every(u=>near(u)>ASSAULT.near),'out of reach ('+Math.min(...us.map(near)).toFixed(1)+' tiles)');
  const w=until(()=>As.phase==='storm',30); ok(w!=null&&w<=ASSAULT.wait+1,'it storms after '+(w||0).toFixed(1)+' s'); ok(us.every(u=>u.hitAt==null),'nobody was hit while they gathered');
  const m=k=>{ const l=us.filter(k).map(near); return l.reduce((a,b)=>a+b,0)/l.length; }, b=m(u=>u.type==='brute'), c=m(u=>u.def.attack==='melee'&&u.type!=='brute'), s=m(u=>u.type==='spitter'); ok(b<c&&c<s,'Brutes in front, then the small ones, the Spitters last ('+[b,c,s].map(x=>x.toFixed(1)).join(' < ')+')');
  const br=us.filter(u=>u.type==='brute').map(near); ok(Math.max(...br)-Math.min(...br)<1.5,'the Brutes stand level');
  let fast=0; until(()=>{ for(const u of us) if(!u.dead&&u.storm>fast) fast=u.storm; return us.some(u=>u.firedAt!=null&&u.type==='brute'); },20); ok(Math.abs(fast-ASSAULT.sprint)<0.01,'they run '+fast.toFixed(2)+' times as fast'); ok(us.some(u=>u.type==='brute'&&u.firedAt!=null),'a Brute struck');
'''+TAIL
RIGHT=HEAD+''' G.devReveal=true; computeFog(); const us=team(44,12), t=foes().find(e=>e.graftSq==='north'&&e.kind==='unit'); selectEntities(us,false); swarmRight(t.x,t.y); ok(us.every(u=>u.order&&u.order.type==='attack'),'an attack order'); let g=0; until(()=>{ if(us.some(u=>u.assault&&u.assault.phase==='gather')) g++; return us.some(u=>u.hitAt!=null); },30); ok(g===0&&us.some(u=>u.hitAt!=null),'right-click: straight in, no gathering'); '''+TAIL
HIT=HEAD+''' const us=team(44,12); selectEntities(us,false); sendWave(goal.x,goal.y,false); const A=us[0].assault; until(()=>A.phase==='gather',30); step(0.5); damage(us[0],1,foes()[0]); step(0.4); ok(A.phase==='storm','a hit: they storm at once');
  const a=us.map(u=>u.x); selectEntities(us,false); swarmRight(44*T,12*T); ok(us.filter(u=>!u.dead).every(u=>!u.assault&&!u.storm),'your own move order calls them out of it'); '''+TAIL
SYNC=HEAD+''' const a=team(44,17), b=team(32,9); for(const e of foes()) e.invuln=false; selectEntities([...a,...b],false); sendWave(goal.x,goal.y,true); const A=a[0].assault, B=b[0].assault; ok(A&&B&&A!==B&&A.link===B.link,'two groups that belong together');
  let ta=null,tb=null; until(()=>{ if(ta==null&&A.phase==='storm') ta=G.time; if(tb==null&&B.phase==='storm') tb=G.time; return ta!=null&&tb!=null; },90); ok(ta!=null&&tb!=null&&Math.abs(ta-tb)<1,'Shift+A: they storm together ('+(ta==null||tb==null?'never':Math.abs(ta-tb).toFixed(1)+' s apart')+')'); '''+TAIL
SAVE=HEAD+''' const us=team(44,12); selectEntities(us,false); sendWave(goal.x,goal.y,false); const A=us[0].assault; until(()=>A.phase==='gather',30); step(0.3); saveGame(); ok(loadGame(),'loaded'); G.skyHold=false; G.paused=false;
  const v=G.ents.filter(e=>!e.dead&&e.assault); ok(v.length===us.length&&v.every(u=>u.assault===v[0].assault&&u.assault.phase==='gather'&&u.assault.members.includes(u)),'the group is still gathering ('+v.length+')'); let hit=false; for(let i=0;i<30*30&&!hit;i++){ __hc.update(1/30); hit=v.some(u=>u.firedAt!=null); } ok(hit,'and storms after loading'); '''+TAIL
OFF=HEAD+''' ASSAULT.on=0; const us=team(44,12); selectEntities(us,false); sendWave(goal.x,goal.y,false); ok(us.every(u=>!u.assault),'switched off: no gathering'); ok(until(()=>us.some(u=>u.hitAt!=null),30)!=null,'they walk straight in'); ASSAULT.on=1; '''+TAIL
AI='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), T=TILE; try{ startMission(MISSIONS.find(m=>m.id==='burn-the-brood')); G.skyHold=false; for(let i=0;i<20;i++) __hc.update(1/30);
  const hq=G.ents.find(e=>e.type==='hq'); for(const e of G.ents) if(e.kind==='unit'&&e.faction!=='corps') e.dead=true; for(const u of G.ents) if(u.kind==='unit'&&u.faction==='corps'){ u.x=hq.x; u.y=hq.y+2*T; u.order={type:'hold'}; u.path=null; }
  TACTICS.weights={direct:1,lure:0,flank:0}; G.swarm.cfg.waves.types=['crawler','drone','brute']; G.swarm.nextWave=1e9; const w=launchWave(350,{x:hq.x,y:hq.y}); let g=false; for(let i=0;i<30*90&&!g;i++){ __hc.update(1/30); g=w.some(u=>u.assault&&u.assault.phase==='gather'); } ok(g,'a wave of the computer gathers too ('+w.length+')');
  const h=launchWave(200,{x:hq.x,y:hq.y},hives()[0]); ok(h.length&&h.every(u=>u.assault&&!u.assault.gather),'brood called to the help of a hive does not wait');
  TACTICS.weights={direct:0,lure:1,flank:0}; for(const u of [...w,...h]) u.dead=true; G.swarm.cfg.waves.types=["crawler","drone"]; const l=launchWave(350,{x:hq.x,y:hq.y}), bait=l.filter(u=>!(u.waveDelay>0)); ok(bait.length>=2&&bait.every(u=>!u.assault.gather)&&l.some(u=>u.waveDelay>0&&u.assault.gather),'a lure: the bait goes straight in, the rest gathers'); }catch(e){ ok(false,'error '+e.stack); } return out; }'''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=[]
    for n,j in [('A',A),('right-click',RIGHT),('hit',HIT),('Shift+A',SYNC),('save',SAVE),('off',OFF),('computer',AI)]:
        r.append('-- '+n); r+=pg.evaluate(j)
    for l in r: print(l)
    b.close()
print(errs); print('ALL OK' if all(l.startswith(('OK','--')) for l in r) and not errs else 'FAIL')
