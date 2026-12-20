# Mending the station's gas supply in Dust Landing (Dec 2026): the first drop brings a pack of flares, the second drop the second Engineer; the torn tanks are mended before
# the Breach point appears; the gas main runs through the tunnel to both hives and has four breaks: the one by the west hive opens when that hive is ash, the
# others when both are; an Engineer never starts by himself; the noise brings a group; whole, the tiles change (2D, 3D, walking, cover); the Icarus only comes
# once all four are done; a lost Engineer is replaced, nobody left = the Icarus risks it; save/load; a new game starts broken again. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/mend',exist_ok=True); errs=[]
HEAD='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), step=s=>{ const G=__hc.G; for(let i=0;i<s*30&&!G.over;i++) __hc.update(1/30); },
  corps=()=>__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'),
  tp=(u,x,y)=>{ u.x=(x+.5)*TILE; u.y=(y+.5)*TILE; u.path=null; u.order=null; u.target=null; u.home={x:u.x,y:u.y}; u.moving=false; },
  swarm=()=>__hc.G.ents.filter(e=>!e.dead&&e.faction==='swarm'&&e.kind==='unit').length, calm=()=>{ for(const e of __hc.G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; },
  eng=()=>__hc.G.ents.find(e=>!e.dead&&e.type==='engineer'), lz=()=>__hc.G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders),
  site=t=>__hc.G.ents.find(e=>!e.dead&&e.type==='mendsite'&&(!t||e.tag===t)), tile=(x,y)=>__hc.G.map.tiles[y*__hc.G.map.w+x], said=r=>__hc.G.msgs.some(m=>r.test(m.text||m.t||'')),
  tank=c=>{ const [x,y,w,h]=DUST_TANKS.box; for(let j=0;j<h;j++) for(let i=0;i<w;i++) if(tile(x+i,y+j)!==c) return false; return true; },   /* the torn tanks, wherever Von put them on the map */
  obj=id=>__hc.G.objectives.find(o=>o.id===id), hive=w=>__hc.G.ents.find(h=>!h.dead&&h.type==='hive'&&(w?h.x/TILE<30:h.x/TILE>50)),
  start=()=>{ __hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); const G=__hc.G; step(0.5); calm(); for(const u of corps()){ u.invuln=true; tp(u,44,34); } G.vars.ambushAt=null; G.vars.ambush=[];
    const r=makeBuilding('relay','corps',36,34,true); r.invuln=true; step(1.5); G.vars.relayUp=true; if(!G.vars.drop1){ G.vars.drop1=true; G.vars.drop1At=G.time; } G.vars.guardAsk=true; G.vars.guarded=true; step(0.6); return G; },
  click=(b,u)=>{ selectEntities([u||eng()]); smartCommand((b.box[0]+b.box[2]/2)*TILE,(b.box[1]+b.box[3]/2)*TILE); },
  mend=(t)=>{ const b=site(t), e=eng(); tp(e,b.box[0]+(b.box[2]>1?1:-1)*1,b.box[1]+b.box[3]); click(b,e); let s=0; for(;s<40&&site(t);s+=0.5){ calm(); step(0.5); } return s; },
  nests=(both)=>{ const G=__hc.G; G.vars.tanksOk=true; G.vars.breach=true; G.charges={breach:{state:'blown'}}; for(const d of G.ents) if(d.type==='door') { d.dead=true; setBlock(d,0); } G.vars.open=true; kill(hive(true),null); step(1); calm(); if(both) kill(hive(false),null); for(let i=0;i<7;i++){ calm(); step(1); } calm(); }; try{ '''
TAIL=''' }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }'''
CASES=[
('the first drop','''__hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); const G=__hc.G; step(0.5); calm(); for(const u of corps()){ u.invuln=true; tp(u,44,34); } G.vars.ambushAt=null; G.vars.ambush=[]; step(0.5); const r=makeBuilding('relay','corps',36,34,true); step(1);
  const c=lz().flight.cargo.slice().sort().join(','); ok(c==='pyro,trooper,trooper,trooper','three Troopers and a Pyro, no second Engineer yet ('+c+')');
  for(let i=0;i<60&&!G.ents.some(e=>!e.dead&&e.flarePack);i++){ calm(); step(1); } const k=G.ents.find(e=>!e.dead&&e.flarePack); ok(!!k,'a pack of flares on the pad'); const f0=G.flares;
  if(k){ tp(corps().find(u=>u.type==='trooper'),k.x/TILE-0.5,k.y/TILE-0.5); step(0.5); ok(G.flares===f0+DUST_FLARES&&k.dead,'a Trooper takes it: '+f0+' -> '+G.flares); }'''),
('the tanks, before the doors','''const G=start(); const b=site('tanks'); ok(b&&b.size===2&&obj('tanks')&&obj('tanks').state==='active','site and objective'); ok(tank('U'),'torn');
  const e=eng(); tp(e,DUST_TANKS.box[0]-1,DUST_TANKS.box[1]+2); for(let i=0;i<20;i++){ calm(); step(0.5); } ok(b.hp===0&&!e.order,'he stands next to it and does not start by himself');
  e.kit={tag:'breach',name:'Breaching kit'}; G.vars.kitOut=true; step(4); ok(G.api.charge('breach')===null,'kit in hand, tanks torn: no Breach point'); ok(said(/First the gas tanks/),'Varga says why');
  calm(); click(b); ok(e.order&&e.order.type==='repair','right-click: he goes to work'); step(3); ok(swarm()>0,'the noise brings a group ('+swarm()+')'); calm(); ok(b.status&&/REPAIR/.test(b.status.txt),'label '+(b.status&&b.status.txt));
  let s=3; for(;s<40&&site('tanks');s+=0.5){ calm(); step(0.5); } ok(s>13&&s<20,'about 15 s ('+s+')'); ok(tank('G'),'whole again'); ok(!G.map.struct.silos.some(q=>q.dmg),'drawn whole'); ok(!walkableT(DUST_TANKS.box[0],DUST_TANKS.box[1]),'still blocks');
  step(1); ok(obj('tanks').state==='done','objective done'); step(4); ok(G.api.charge('breach')==='site','now the Breach point appears');'''),
('the main runs to both hives','''const G=start(); const L=G.map.struct; ok(L.mains.length>=6,'breaks on the map: '+L.mains.length); const P=Object.fromEntries(DUST_PIPES.map(p=>[p.id,p])); ok(DUST_PIPES.every(p=>{ for(let j=0;j<p.box[3];j++) for(let i=0;i<p.box[2];i++) if(tile(p.box[0]+i,p.box[1]+j)!=='Z') return false; return true; })&&tile(DUST_TANKS.box[0],DUST_TANKS.box[1])==='U','every break of the mission lies on a break of the map: '+DUST_PIPES.map(p=>p.id+' '+p.at.x+','+p.at.y).join(' · '));
  ok(P.mouth.at.y>28&&P.tunnel.at.y>15&&P.tunnel.at.y<30&&P.west.at.y<14&&P.west.at.x<35&&P.east.at.y<14&&P.east.at.x>50,'each in its own place');
  { const T=G.map.tiles.slice(), w=G.map.w, set=(b,c)=>{ for(let j=0;j<b[3];j++) for(let i=0;i<b[2];i++) T[(b[1]+j)*w+b[0]+i]=c; }; for(const p of DUST_PIPES) set(p.box,p.ch); const seen=new Set(), q=[[P.mouth.at.x,P.mouth.at.y]]; while(q.length){ const [x,y]=q.pop(), k=x+','+y; if(seen.has(k)||!/[LHM]/.test(T[y*w+x]||'')) continue; seen.add(k); q.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]); }
    ok(DUST_PIPES.every(p=>seen.has(p.at.x+','+p.at.y))&&[...seen].some(k=>{ const [x,y]=k.split(',').map(Number); return T[y*w+x]==='M'; }),'mended, one unbroken main joins the manifold, the tunnel and both hives');
    const L=structLayout((x,y)=>x<0||y<0||x>=w||y>=G.map.h?'#':T[y*w+x],w,G.map.h), ends=L.pipes.filter(p=>seen.has(p.x+','+p.y)&&(p.caps.length||p.mound)); ok(!ends.length,'no loose ends in it'+(ends.length?': '+ends.map(p=>p.x+','+p.y):'')); }
  ok(walkableT(41,20),'you walk under it'); ok(!!findPath(44*TILE,34*TILE,20*TILE,12*TILE),'path stays'); const near=p=>Math.min(...G.ents.filter(h=>h.type==='hive').map(h=>Math.hypot(h.x/TILE-p.at.x,h.y/TILE-p.at.y)));
  ok(near(DUST_PIPES[0])<13&&near(DUST_PIPES[1])<13,'a break by each hive ('+near(DUST_PIPES[0]).toFixed(1)+', '+near(DUST_PIPES[1]).toFixed(1)+' tiles)');'''),
('after the nests: four breaks, then the Icarus','''const G=start(); nests(false); ok(site('pipe-west')&&!site('pipe-mouth')&&!site('pipe-east'),'west nest ash: only the break beside it'); ok(obj('pipes').state==='active','objective: '+obj('pipes').text);
  kill(hive(false),null); step(2); calm(); ok(!site('pipe-mouth')&&!site('pipe-east'),'nothing marked while the hive dies'); step(5); calm(); ok(['west','east','tunnel','mouth'].every(k=>site('pipe-'+k)),'both ash: all four'); ok(said(/cover on the platform/),'Kessler warns about the cover'); ok(!G.vars.homeward&&!G.vars.extract&&!(lz().flight&&lz().flight.pickup),'no pickup yet');
  ok(!walkableT(44,31),'the break at the tunnel mouth still covers'); for(const k of ['east','west','tunnel']){ const s=mend('pipe-'+k); ok(!site('pipe-'+k),k+' mended ('+s+' s)'); ok(G.vars['noise-'+k],k+': noise'); } step(1); ok(/3\\/4/.test(obj('pipes').text)&&!G.vars.extract,obj('pipes').text);
  mend('pipe-mouth'); ok(tile(44,31)==='H'&&walkableT(44,31),'the mouth: high again, you walk under it'); step(1); ok(obj('pipes').state==='done'&&G.pipesOk&&G.map.struct.ok,'all done, green lamp'); step(1); ok(G.vars.extract&&lz().flight&&lz().flight.pickup,'now the Icarus comes'); ok(!G.over,'mission runs on');'''),
('no Engineer left','''const G=start(); nests(true); for(const u of corps()) if(u.type==='engineer') u.dead=true; step(1); ok(!G.over&&lz().flight&&lz().flight.cargo.includes('engineer'),'with the tower up a new one flies in'); for(let i=0;i<40&&!eng();i++){ calm(); step(1); } ok(!!eng(),'he lands');
  for(const r of G.ents) if(r.type==='relay') { r.invuln=false; kill(r,null); } lz().flight=null; for(const u of corps()) if(u.type==='engineer') u.dead=true; step(1); ok(!G.vars.pipesDone&&G.markers.some(m=>m.id==='flare'),'no tower: a flare is asked');
  for(const u of corps()) if(u.type!=='medic') u.dead=true; step(2); ok(!G.over&&G.vars.pipesDone&&obj('pipes').state==='failed'&&!G.ents.some(e=>!e.dead&&/^pipe-/.test(e.tag||'')),'only a Medic left: the repair is let go'); step(1); ok(G.vars.extract,'and the Icarus comes anyway');'''),
('save and load, and a new game','''const G=start(); mend('tanks'); nests(true); mend('pipe-mouth'); const b=site('pipe-tunnel'); b.hp=b.maxHp*0.5; ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const G2=__hc.G; step(0.3);
  ok(tank('G')&&tile(44,31)==='H'&&walkableT(44,31)&&tile(...Object.values(DUST_PIPES.find(p=>p.id==='tunnel').at))==='Z','mended stays mended, the rest broken'); const b2=site('pipe-tunnel'); ok(b2&&b2.hp>=b2.maxHp*0.5,'half done stays half done'); ok(G2.map.struct.mains.length===MAPS.canyons.layout.join('').replace(/[^Z]/g,'').length/3-1,'drawn so');
  goMenu('menu'); __hc.startMission(MISSIONS.find(m=>m.id==='dust-landing')); ok(tank('U')&&tile(44,31)==='Z'&&!walkableT(44,31),'a new game starts broken'); ok(!__hc.G.map.struct.ok,'red lamp');
  mendTiles([43,31,3,1],'H'); __hc.startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-waking')); ok(tile(44,31)==='Z','and so does The Waking'); goMenu('menu');'''),
]
res=[]
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; ui.shots=false; }")
    for name,body in CASES:
        r=pg.evaluate(HEAD+body+TAIL); print('--',name); print(r); res.append(r)
    # 2D and 3D pictures, before and after; a click on the tanks in 3D
    pg.evaluate(HEAD+"const G=start(); nests(true); G.seen.fill(1); G.vis.fill(1); G.paused=true; for(const u of corps()) tp(u,44,33); return 1; }catch(e){return e.message} }")
    for view in ('2d','3d'):
        if view=='3d': pg.evaluate("()=>{ if(!V3.on) toggleView3D(); }"); pg.wait_for_timeout(300)
        for nm,x,y in (('mouth',44,32),('tanks',32,34),('west',29,9),('east',60,9),('tunnel',42,25),('split',42,9)):
            pg.evaluate(f"()=>{{ const G=__hc.G; G.seen.fill(1); G.vis.fill(1); G.cam.x={x}*TILE-viewW()/2; G.cam.y={y}*TILE-viewPlayH()/2; clampCam(); }}"); pg.wait_for_timeout(900); pg.screenshot(path=f'/tmp/mend/{view}-{nm}.png')
    r=pg.evaluate("""()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), G=__hc.G; ok(V3.on&&V3.kit,'3D on'); const b=G.ents.find(e=>!e.dead&&e.tag==='pipe-tunnel'), g=V3.objs.get(b); ok(!!g,'the site is there in 3D');
      const s=v3Screen(b.x,b.y,0.4), w=toWorld(s.x,s.y), t=entityAt(w.x,w.y,e=>e.kind!=='crate'); ok(t===b,'a click on the pipe in 3D finds it ('+(t&&t.type)+')'); const k0=V3.kit, n0=V3.kit.leaks.length;
      const t0=performance.now(); for(const q of G.ents.filter(e=>!e.dead&&e.type==='mendsite')){ q.dead=true; mendTiles(q.box,q.ch); } mendTiles(DUST_TANKS.box,'G'); G.api.pipesOk(); out.push('     rebuilt 6 times in '+Math.round(performance.now()-t0)+' ms');
      ok(V3.kit!==k0&&V3.kit.leaks.length<n0&&V3.kit.anim[0].ok,'the 3D pipes are built again: fewer leaks ('+n0+' -> '+V3.kit.leaks.length+'), green lamp'); return out.join('\\n'); }""")
    print('-- 3D'); print(r); res.append(r)
    for nm,x,y in (('mouth',44,32),('tanks',32,34),('west',29,9),('split',42,9),('east',60,9)):
        pg.evaluate(f"()=>{{ const G=__hc.G; G.cam.x={x}*TILE-viewW()/2; G.cam.y={y}*TILE-viewPlayH()/2; clampCam(); }}"); pg.wait_for_timeout(900); pg.screenshot(path=f'/tmp/mend/3d-{nm}-ok.png')
    pg.evaluate("()=>{ toggleView3D(); }"); pg.wait_for_timeout(600); pg.evaluate("()=>{ const G=__hc.G; G.cam.x=40*TILE-viewW()/2; G.cam.y=32*TILE-viewPlayH()/2; clampCam(); }"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/mend/2d-ok.png')
    b.close()
allok=all('FAIL' not in r for r in res) and not errs
print('errors',errs[:5]); print('ALL OK' if allok else 'SOME FAILED')
