# Slab rock and shallow pools (Dec 2026): _relief.js (shapes, shared with the Map Editor), 07b-relief.js (rules, 2D), 33i-view3d-relief.js (3D).
# Heights, who stands where, sight/range on the rock, speed in the pools, fire put out, the Brood heals in sap, no building, no hypha, a pool round a rock,
# save/load, 2D and 3D, the Map Editor. Pictures in /tmp/relief.
from playwright.sync_api import sync_playwright
import os
os.makedirs('/tmp/relief',exist_ok=True); errs=[]; ok=True
J=lambda pg,s,*a: pg.evaluate(s,*a)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL','' if c else v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); J(pg,"()=>{ diffCap=()=>null; localStorage.setItem('hc-shots','0'); localStorage.setItem('hc-view3d','0'); localStorage.removeItem('hc-save'); }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>startMission(MISSIONS.find(m=>m.id==='dust-landing'))"); pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); J(pg,"()=>{ if(ui.mode==='pause') pause(false); G.paused=true; }")
    r=J(pg,"()=>{ const L=G.map.relief; return { n:L.length, bad:L.bad.length, ring:L.filter(q=>q.rock).length, kinds:[...new Set(L.map(q=>q.liquid||'rock'))].sort(), t:Math.round((()=>{ const t=performance.now(), d=MAPS.canyons.layout; reliefMake((x,y)=>(d[y]||'')[x]||'#',(x,y)=>tileAt(G.map,x,y),G.map.w,G.map.h); return performance.now()-t; })()) }; }")
    check('Dust Landing has rock, both pools and a rock in a pool',r['n']==8 and r['bad']==0 and r['ring']==1 and r['kinds']==['mirror','rock','sap'],r); print('  baking ms',r['t'])
    r=J(pg,"()=>({ rock:reliefH(61,40), pool:reliefH(56,40), isle:reliefH(28,54), moat:reliefH(28,51), flat:reliefH(40,52), k:[reliefKind(61*TILE,40*TILE),reliefKind(56*TILE,40*TILE),reliefKind(28*TILE,54*TILE),reliefKind(21*TILE,10*TILE),reliefKind(40*TILE,52*TILE)], walk:G.map.walk[39*G.map.w+60]&&G.map.walk[39*G.map.w+55] })")
    check('higher on the rock, lower in the pool, flat beside it',r['rock']>0.15 and r['pool']<-0.2 and r['isle']>0.15 and r['flat']==0,r); check('each place knows its kind',r['k']==['rock','mirror','rock','sap',None],r); check('all of it walkable',r['walk']==1,r)
    # rules
    r=J(pg,"""()=>{ const R={}; for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; const mk=(t,f,x,y)=>makeUnit(t,f,x*TILE,y*TILE);
      const a=mk('trooper','corps',61,40), c=mk('trooper','corps',56,40), s=mk('scientist' in UNITS?'medic':'medic','corps',21,10), d=mk('drone','swarm',21.3,10), e=mk('drone','swarm',56.3,40), f=mk('trooper','corps',40,52);
      const base=speedOf(f), rb=f.rangeBonus||0; d.hp=10; const h0=d.hp; e.burnT=5; reliefTick(1/30);
      R.on=[a,c,s,d,e,f].map(u=>u.onG||null); R.range=(a.rangeBonus||0)-rb; R.slow=speedOf(c)/base; R.sap=speedOf(s)/s.def.speed; R.brood=speedOf(d)/(d.def.speed*(d.speedMul||1)); R.burn=e.burnT; for(let i=0;i<30;i++) reliefTick(1/30); R.heal=d.hp-h0;
      if(a.vet) applyRank(a); R.rank=(a.rangeBonus||0)-rb; a.x=40*TILE; a.y=51*TILE; reliefTick(1/30); R.off=(a.rangeBonus||0)-rb;
      const n=(G.fires||[]).length; groundFire(56*TILE,40*TILE,null); R.fire=(G.fires||[]).length-n; groundFire(40*TILE,52*TILE,null); R.fire2=(G.fires||[]).length-n; G.fires=[];
      const see=(x,y)=>{ f.x=x*TILE; f.y=y*TILE; reliefTick(1/30); return reliefSight(f); }; R.sight=[see(61,40),see(40,52)];
      G.seen.fill(1); R.place=[canPlace('sentry',60,39),canPlace('sentry',55,39),canPlace('barricade',40,51)]; R.msg=placeRuleMsg('sentry',55,39);
      const W=G.map.w; updateCreep(1); R.creep=[...G.map.relief.tiles].reduce((m,t,k)=>t?Math.max(m,G.creep[k]):m,0); R.creepAny=Math.max(...G.creep);
      for(const u of [a,c,s,d,e,f]) u.dead=true; return R; }""")
    check('units know what they stand on',r['on']==['rock','mirror','sap','sap','mirror',None],r); check('rock: range +0.5, kept through a promotion, gone beside it',abs(r['range']-0.5)<1e-6 and abs(r['rank']-0.5)<1e-6 and r['off']==0,r)
    check('rock: sees further',r['sight']==[1.5,0],r); check('mirror pool slows everyone, sap slows soldiers, not the Brood',abs(r['slow']-0.75)<0.01 and abs(r['sap']-0.7)<0.01 and abs(r['brood']-1)<0.01,r)
    check('water puts out fire; no ground fire on it',r['burn']==0 and r['fire']==0 and r['fire2']==1,r); check('the Brood heals in sap',5<r['heal']<7,r); check('no building on rock or in a pool, and it says why',r['place']==[False,False,True] and 'pool' in (r['msg'] or ''),r); check('no hypha over it',r['creep']==0 and r['creepAny']>0.5,r)
    # a real walk through the moat and over the rock
    r=J(pg,"""()=>{ const u=makeUnit('trooper','corps',28*TILE,49*TILE), f=makeUnit('trooper','corps',38*TILE,49*TILE); u.order={type:'move',x:28*TILE,y:57.4*TILE}; setPath(u,28*TILE,58*TILE-20); const S=new Set(); let lo=9, hi=-9, t=0; for(;t<900;t++){ G.time+=1/30; reliefTick(1/30); if(stepMove(u,1/30)) break; S.add(u.onG||'-'); const h=reliefH(u.x/TILE,u.y/TILE); lo=Math.min(lo,h); hi=Math.max(hi,h); } const R={ s:[...S].sort(), lo, hi, t, wakes:WAKES.length }; u.dead=f.dead=true; return R; }""")
    check('walking: down into the water, up on the rock, down again',r['s']==['-','mirror','rock'] and r['lo']<-0.15 and r['hi']>0.15 and r['t']<899,r)
    J(pg,"()=>{ G.ents=G.ents.filter(e=>!e.dead); G.paused=false; G.devReveal=true; window.SQ=G.ents.filter(e=>e.kind==='unit'&&e.faction==='corps'); SQ.forEach((u,i)=>{ const q=[[28,54],[27,53],[25,54],[31,55],[29,57],[24,56]][i]; u.x=q[0]*TILE; u.y=q[1]*TILE; }); ui.follow=false; centerOn(28*TILE,54*TILE); }"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/relief/2d.png')
    # save and load while on the rock
    J(pg,"()=>{ pause(true); }"); pg.wait_for_timeout(200); pg.click('#p-save'); pg.wait_for_timeout(300); pg.reload(); J(pg,"()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(600); pg.keyboard.press('Enter'); pg.wait_for_timeout(300); pg.click('#m-continue'); pg.wait_for_timeout(800)
    r=J(pg,"()=>{ const u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&e.onG==='rock'); if(!u) return null; const a=u.rangeBonus; u.x=40*TILE; u.y=51*TILE; reliefTick(1/30); return [a,u.rangeBonus]; }"); check('save and load on the rock keeps the bonus right',r and r[0]-r[1]==0.5,r)
    # 3D
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); G.devReveal=true; ui.follow=false; }"); pg.keyboard.press('F3'); pg.wait_for_timeout(2500)
    r=J(pg,"""()=>{ const u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'); G.paused=true; const y=(x,z)=>{ u.x=x*TILE; u.y=z*TILE; u.path=null; u.order=null; render(performance.now()); return V3.objs.get(u).position.y; }; const R={ pools:V3.pools.length, patches:V3.fxg.children.filter(o=>o.name==='relief').length, rock:y(61,40), pool:y(56,40), flat:y(40,52) }; G.paused=false; return R; }""")
    check('3D: patches and water, soldiers up and down',r['pools']==4 and r['patches']==8 and r['rock']>r['flat']+0.15 and r['pool']<r['flat']-0.2,r)
    r=J(pg,"""()=>{ const n=k=>V3.fxg.children.filter(o=>o.name===k).length, L=G.map.relief.filter(q=>q.liquid); return { shore:n('shore'), pools:L.length, stones:n('stones'), bubbles:n('bubbles'), few:L.filter(q=>reliefShore(q).length<4).length, dry:L.filter(q=>reliefShore(q).some(s=>Math.abs(reliefGrid(q,q.H,s.x,s.y)+RELIEF.level)>0.2)).length }; }""")
    check('3D: every pool has its shore, stones round the water, bubbles in the sap',r['shore']==r['pools']==r['stones']+r['bubbles'] and r['stones']==2 and r['few']==0 and r['dry']==0,r)
    # the mirror pool shows the sky of the mission's opening and closing shot: half Earth, crescent, eclipse; black under rock
    r=J(pg,"""()=>{ skyReady(); const S=SCENERY_MISSIONS['dust-landing'], m0=S.mood, out={}; for(const m of ['lowsun','earthlight','eclipse','cave']){ S.mood=m; render(performance.now()); const p=V3.pools.find(p=>p.q.liquid==='mirror'), t=p.u.uSky.value; out[m]=t?[t.key,skyViewKey(),p.u.uEarth.value>0]:[null,skyViewKey(),p.u.uEarth.value>0]; } S.mood=m0; return out; }""")
    check('3D: the mirror pool shows the sky of the opening shot',r=={'lowsun':['A','A',True],'earthlight':['B','B',True],'eclipse':['C','C',True],'cave':[None,None,False]},r)
    # the dust wisps and the hypha's mist lie over rock and water, not under them
    r=J(pg,"""()=>{ const low=[]; const chk=(o,n)=>{ const A=o.geometry.attributes.position; for(let k=0;k<A.count;k++){ const x=A.getX(k), z=A.getZ(k), q=reliefSpotAt(G.map.relief,x,z); if(!q) continue; const top=v3HBase(x,z)+Math.max(reliefGrid(q,q.H,x,z),q.liquid?-RELIEF.level:0); if(A.getY(k)<top-0.01){ low.push(n); return; } } }; chk(V3.scen.wisp,'wisps'); V3.myc.mist.forEach((o,i)=>chk(o,'mist'+i)); return low; }""")
    check('3D: dust wisps and hypha mist lie over the rock and the pools',r==[],r)
    J(pg,"()=>{ centerOn(28*TILE,54*TILE); VIEW3D.dist=12; VIEW3D.pitch=48; }"); pg.wait_for_timeout(900); pg.screenshot(path='/tmp/relief/3d.png')
    # every map has at least one of each, on free ground, and no building, crate or pad of its missions stands on one
    r=J(pg,"""()=>{ const out=[]; for(const id in MAPS){ const d=MAPS[id].layout; if(!d) continue; const L=reliefSpots((x,y)=>(d[y]||'')[x]||'#',d[0].length,d.length), k=new Set(); for(const q of L){ k.add(q.liquid||'rock'); if(q.rock) k.add('rock'); } if(k.size<3||L.bad.length) out.push(id+': '+[...k]+' bad '+L.bad.length); }
      localStorage.setItem('hc-shots','0'); for(const m of [...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS]){ startMission(m); for(let i=0;i<60;i++) update(1/30); for(const e of G.ents) if(!e.dead&&e.kind==='building'&&reliefNoBuild(e.tx??Math.floor(e.x/TILE),e.ty??Math.floor(e.y/TILE),e.def.size||1)) out.push(m.id+': '+e.type+' on a rock or pool'); } return out; }""")
    check('every map has a rock, a mirror pool and a sap pool, clear of what its missions build',r==[],r)
    # the Map Editor
    ed=b.new_page(viewport={'width':1366,'height':860}); ed.on('pageerror',lambda e: errs.append('editor '+str(e))); ed.goto('file:///home/claude/hollow_colony/map-editor/index.html'); ed.wait_for_timeout(600)
    r=J(ed,"""()=>{ load(Array.from({length:40},(_,y)=>Array.from({length:60},(_,x)=>x&&y&&x<59&&y<39?'.':'#').join('')),{key:'reliefmap',name:'Test'}); S.brush=5; S.paint='T'; brushAt(20,20); S.paint='{'; brushAt(21,20); S.paint=']'; brushAt(40,20); S.paint='}'; brushAt(42,22); S.paint='['; brushAt(4,20); S.g[20][3]='#'; S.paint='.'; changed(true); validate(); draw();
      return { tiles:document.querySelectorAll('#pal-relief .tile').length, n:S.relief.length, ring:S.relief.filter(q=>q.rock).length, one:S.g.flat().filter(c=>c==='T').length, warn:S.checks.filter(c=>/overlap|touches/.test(c.msg)).map(c=>c.msg) }; }""")
    check('editor: six in the palette, one click = one, pool beside rock runs round it',r['tiles']==6 and r['n']==3 and r['ring']==1 and r['one']==1,r); check('editor: warns about overlap and about rock too close',any('overlap' in w for w in r['warn']) and any('touches' in w for w in r['warn']),r); print('  ',r['warn'])
    ed.wait_for_timeout(300); ed.screenshot(path='/tmp/relief/editor.png')
    check('no errors',not errs,errs[:4]); b.close()
print('ALL OK' if ok else 'FAILED')
