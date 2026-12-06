# The Brood's shield and its Spitters (Dec 2026, 12b-brood-screen.js):
# 1. playing the Mycelium, A on a squad with a Brute, Crawlers, Scuttlers and Spitters: the weaker ones stay behind the Brute
#    until it strikes, then they attack too; the Spitters walk behind the knot
# 2. a right-click attack on a soldier does the same
# 3. without a shield the group marches as one pack: the Crawlers do not run ahead, the Spitter walks at the back
# 4. a Spitter that a Pyro walks up to backs off and spits again from range; it never stands long within the close fight
# 5. the Spitters start with the Brute's first blow, on the Brute's foe, and follow it to its next one (Dec 2026)
# 6. a wave of the computer (Corps side) with a Brute: its weaker ones hide behind it too
from playwright.sync_api import sync_playwright
errs=[]
SETUP='''
  const G=__hc.G, T=TILE;
  for(let i=0;i<30;i++) __hc.update(1/30);
  for(const e of G.ents) if(!e.dead&&(e.faction==='corps'||e.faction==='osprey'||e.faction==='loyal')&&(e.kind==='unit'||e.kind==='building')) e.dead=true;
  for(const e of G.ents) if(!e.dead&&e.faction==='swarm'&&e.kind==='unit') e.dead=true;
  for(const e of G.ents) if(!e.dead&&e.faction==='wild') e.dead=true;
  G.swarm.cfg.spareFauna=true; G.swarm.cfg.waves=null; G.swarm.nextWave=Infinity; G.devReveal=true;
  /* an open stretch: a row of free tiles a long way apart */
  const free=(x,y)=>freeTilesNear(x,y,1)[0];
  let A=null, B=null; const W=G.map.w, H=G.map.h, L=20; let ax=1, ay=0;
  const open=(tx,ty)=>tx>0&&ty>0&&tx<W-1&&ty<H-1&&G.map.walk[ty*W+tx]&&!G.block[ty*W+tx]&&G.map.height[ty*W+tx]===0;
  outer: for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]) for(let y=2;y<H-2;y++) for(let x=2;x<W-2;x++){ let ok=true; for(let k=0;k<=L&&ok;k++) for(let j=-2;j<=2&&ok;j++) if(!open(x+dx*k-dy*j,y+dy*k+dx*j)) ok=false; if(ok){ A={x,y}; B={x:x+dx*L,y:y+dy*L}; ax=dx; ay=dy; break outer; } }
  /* (along, across) to tiles: along runs from A to B */
  const at=(a,c)=>({x:A.x+ax*a-ay*c,y:A.y+ay*a+ax*c});
  const P=(tx,ty)=>({x:(tx+.5)*T,y:(ty+.5)*T});
  const brood=(type,a,c)=>{ const q=at(a,c), p=P(q.x,q.y), u=makeUnit(type,'swarm',p.x,p.y); u.mine=true; u.role='brood'; u.invuln=true; keep.add(u); return u; };
  const keep=new Set(), mine=[];   /* the hives of the mission keep their own brood: it must not take part */
  const tick=()=>{ __hc.update(1/30); for(const s of mine) if(!s.dead) s.hp=s.maxHp; for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!keep.has(e)) e.dead=true; };
  const soldier=(type,a,c)=>{ const q=at(a,c), p=P(q.x,q.y), s=makeUnit(type,'corps',p.x,p.y); s.home={x:s.x,y:s.y}; s.quiet=true; s.order={type:'hold'}; s.stance='hold'; mine.push(s); return s; };
'''
def run(pg,mission,body):
    pg.evaluate("(id)=>{ const m=[...SWARM_MISSIONS,...MISSIONS].find(m=>m.id===id); startMission(m); }",mission); pg.wait_for_timeout(400)
    return pg.evaluate("()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m); try{"+SETUP+body+"}catch(e){ ok(false,'error '+e.stack); } return out; }")

SHIELD='''
  ok(!!A,'an open stretch of 21 tiles');
  const tgt=[soldier('trooper',L,0),soldier('trooper',L,+1),soldier('gunner',L,-1)];
  const brute=brood('brute',0,0);
  const weak=[brood('crawler',+2,-1),brood('crawler',+2,+1),brood('crawler',+3,0),brood('drone',+1,-2),brood('drone',+1,+2)];
  const spit=[brood('spitter',+2,-2),brood('spitter',+2,+2)];
  for(let i=0;i<5;i++) tick();
  G.sel=[brute,...weak,...spit];
  SEND;
  ok(weak.every(u=>u.screen)&&spit.every(u=>u.screen),'the weaker ones and the Spitters hide behind the Brute');
  ok(!brute.screen&&!brute.pack,'the Brute walks in front');
  const d=u=>Math.hypot(tgt[0].x-u.x,tgt[0].y-u.y);
  let ahead=0, worst=0, firedAt=-1, spitAhead=0, i=0;
  for(;i<30*60;i++){ tick();
    if(brute.firedAt!=null&&firedAt<0){ firedAt=i; break; }
    if(i>45){ for(const u of weak){ const a=d(brute)-d(u); if(a>worst) worst=a; if(a>0.3*T) ahead++; }
      for(const s of spit){ const k=Math.min(...weak.map(d)); if(d(s)<k-0.2*T) spitAhead++; } } }
  ok(firedAt>0,'the Brute reached the soldiers and struck ('+(firedAt/30).toFixed(1)+' s)');
  ok(ahead===0,'no weaker one walked ahead of the Brute before it struck (furthest '+(worst/T).toFixed(2)+' tiles)');
  ok(spitAhead<30,'the Spitters walked behind the knot ('+spitAhead+' frames ahead)');
  for(let k=0;k<30*4;k++) tick();
  ok(weak.every(u=>!u.screen),'after the strike nobody hides any more');
  ok(weak.filter(u=>u.target&&tgt.includes(u.target)).length>=3,'after the strike the weaker ones attack ('+weak.filter(u=>u.target&&tgt.includes(u.target)).length+'/5)');
  ok(spit.some(s=>s.firedAt!=null),'the Spitters spit');
  ok(spit.every(s=>Math.min(...tgt.map(t=>Math.hypot(t.x-s.x,t.y-s.y)/T))>SCREEN.spitFlee-0.6),'the Spitters stand out of the close fight ('+spit.map(s=>Math.min(...tgt.map(t=>Math.hypot(t.x-s.x,t.y-s.y)/T)).toFixed(1)).join(', ')+' tiles)');
'''
PACKB='''
  ok(!!A,'an open stretch');
  const tgt=[soldier('trooper',L,0)];
  const crawl=[brood('crawler',+2,-1),brood('crawler',+2,+1)], scut=[brood('drone',0,-1),brood('drone',0,+1)], sp=brood('spitter',+3,0);
  for(let i=0;i<5;i++) tick();
  G.sel=[...crawl,...scut,sp]; sendWave(tgt[0].x,tgt[0].y,false);
  ok([...crawl,...scut,sp].every(u=>u.pack&&!u.screen),'no shield: one pack');
  const d=u=>Math.hypot(tgt[0].x-u.x,tgt[0].y-u.y); let spread=0, spitBack=0, n=0;
  for(let i=0;i<30*40;i++){ tick(); if(!crawl[0].pack) break;
    if(i>60){ n++; const lead=Math.min(...crawl.map(d)), tail=Math.max(...scut.map(d)); spread=Math.max(spread,(tail-lead)/T); const mid=[...crawl,...scut].reduce((s,u)=>s+d(u),0)/4; if(d(sp)>mid+0.5*T) spitBack++; } }
  ok(n>60,'the pack marched a while ('+n+' frames)');
  ok(spread<2*PACK.lead+0.6,'the Crawlers did not run ahead of the Scuttlers (at most '+spread.toFixed(1)+' tiles)');
  ok(spitBack>n*0.6,'the Spitter walked behind the middle ('+spitBack+'/'+n+')');
'''
SPIT='''
  ok(!!A,'an open stretch');
  const tg=soldier('trooper',L,0), py=soldier('pyro',L-2,+2); py.stance=null;
  const sp=brood('spitter',L-6,0);
  for(let i=0;i<5;i++) tick();
  G.sel=[sp]; swarmRight(tg.x,tg.y);
  let close=0, backed=0, i=0;
  for(;i<30*4;i++) tick();   /* it spits at the Trooper from range */
  const spot={x:sp.x,y:sp.y}; py.order={type:'move',x:spot.x,y:spot.y}; setPath(py,spot.x,spot.y);   /* the Pyro storms its spot */
  for(i=0;i<30*12;i++){ tick(); if(sp.backP) backed++; if(Math.hypot(py.x-sp.x,py.y-sp.y)/T<UNITS.pyro.range) close++; }
  const end=Math.hypot(py.x-sp.x,py.y-sp.y)/T;
  ok(backed>0,'the Spitter backed off from the Pyro');
  ok(close<30,'the Pyro hardly had it within his flame ('+(close/30).toFixed(1)+' s)');
  ok(end>=SCREEN.spitFlee-0.3,'it ends out of the close fight ('+end.toFixed(1)+' tiles from the Pyro)');
  ok(sp.firedAt!=null,'it still spat');
  /* your own move order: it walks right past him */
  py.order={type:'hold'}; py.path=null; const goal={x:py.x+T,y:py.y}; G.sel=[sp]; swarmRight(goal.x,goal.y);
  let minD=99; for(let i=0;i<30*8;i++){ tick(); minD=Math.min(minD,Math.hypot(py.x-sp.x,py.y-sp.y)/T); }
  ok(minD<SCREEN.spitFlee,'your own move order is obeyed, also close to the enemy ('+minD.toFixed(1)+' tiles)');
'''
FOCUS='''
  ok(!!A,'an open stretch');
  const tgt=[soldier('trooper',L-2,0),soldier('trooper',L,+2),soldier('gunner',L,-2),soldier('medic',L+1,0)];
  for(const s of tgt){ s.quiet=false; }
  const brute=brood('brute',0,0); brute.invuln=false; brute.hp=brute.maxHp=4000;
  const spit=[brood('spitter',+2,-2),brood('spitter',+2,+2),brood('spitter',+1,0)];
  for(let i=0;i<5;i++) tick();
  G.sel=[brute,...spit]; SEND;
  let bf=-1, first=spit.map(()=>-1), on=spit.map(()=>null), shots=0, same=0, foe=null;
  for(let i=0;i<30*40;i++){ tick();
    if(bf<0&&brute.firedAt!=null){ bf=i; foe=brute.target; }
    spit.forEach((s,k)=>{ if(s.firedAt!=null&&Math.abs(s.firedAt-G.time)<1e-6){ if(first[k]<0){ first[k]=i; on[k]=s.target; } if(bf>0){ shots++; if(s.target===brute.target) same++; } } });
    if(bf>0&&i>bf+30*8) break; }
  ok(bf>0,'the Brute struck ('+(bf/30).toFixed(1)+' s)');
  ok(first.every(f=>f>0&&Math.abs(f-bf)<=30*1.2),'every Spitter spat with the first blow ('+first.map(f=>((f-bf)/30).toFixed(1)).join(', ')+' s from it)');
  ok(on.every(t=>t===foe),'their first spit went at the Brute\\'s foe');
  ok(shots>6&&same>=shots*0.8,'while the Brute fights they spit at what it fights ('+same+'/'+shots+')');
  /* the Brute's foe falls: they follow it to its next one */
  if(foe&&!foe.dead){ foe.dead=true; }
  let follow=0, n=0; for(let i=0;i<30*6;i++){ tick(); if(i>30*2&&brute.target&&!brute.target.dead){ n++; if(spit.every(s=>s.target===brute.target)) follow++; } }
  ok(n>0&&follow>=n*0.7,'after its foe fell they spit at the Brute\\'s next one ('+follow+'/'+n+')');
'''
AIWAVE='''
  ok(!!A,'an open stretch');
  const tg=soldier('trooper',L,0); tg.quiet=true;
  const out=launchWaveAt(400,{x:A.x,y:A.y},{x:tg.x,y:tg.y},['crawler','drone','spitter'],['brute']);
  for(const u of out) keep.add(u); const brute=out.find(u=>u.type==='brute'), weak=out.filter(u=>u!==brute);
  ok(brute&&weak.length>=3,'the wave has a Brute and '+weak.length+' others');
  ok(weak.every(u=>u.screen),'the weaker ones of the computer\\'s wave hide behind the Brute');
  const d=u=>Math.hypot(tg.x-u.x,tg.y-u.y); let ahead=0, fired=false;
  for(let i=0;i<30*60;i++){ tick(); if(brute.firedAt!=null){ fired=true; break; }
    if(i>90&&!(brute.emergeT>0)) for(const u of weak) if(!u.dead&&d(brute)-d(u)>0.3*T) ahead++; }
  ok(fired,'the Brute struck');
  ok(ahead<10,'nobody walked ahead of the Brute ('+ahead+' frames)');
'''
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=[]
    r+=['-- A on the squad']+run(pg,'swarm-siege',SHIELD.replace('SEND',"sendWave(tgt[0].x,tgt[0].y,false);"))
    r+=['-- right-click on a soldier']+run(pg,'swarm-siege',SHIELD.replace('SEND',"swarmRight(tgt[0].x,tgt[0].y);"))
    r+=['-- Spitters with the first blow (A)']+run(pg,'swarm-siege',FOCUS.replace('SEND',"sendWave(tgt[0].x,tgt[0].y,false);"))
    r+=['-- Spitters with the first blow (right-click)']+run(pg,'swarm-siege',FOCUS.replace('SEND',"swarmRight(tgt[0].x,tgt[0].y);"))
    r+=['-- no shield']+run(pg,'swarm-siege',PACKB)
    r+=['-- Spitter and Pyro']+run(pg,'swarm-siege',SPIT)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; }")
    r+=['-- the computer\'s wave']+run(pg,'swarm-siege',AIWAVE.replace("u.screen)","u.screen)") )
    for l in r: print(l)
    b.close()
res=[l for l in r if not l.startswith('--')]
print(errs); print('ALL OK' if all(l.startswith('OK') for l in res) and not errs else 'FAIL')
