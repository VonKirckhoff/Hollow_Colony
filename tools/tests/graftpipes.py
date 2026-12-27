# The Graft (Dec 2026): every broken pipe and tank on Kappa Canyons is whole from the start (mission.pipesMended); Dust Landing, The Waking and Dead Air keep theirs broken
import os
from playwright.sync_api import sync_playwright
errs=[]; os.makedirs('/tmp/graftpipes',exist_ok=True)
JS='''()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m), S=id=>[...SWARM_MISSIONS,...MISSIONS,...ROGUE_MISSIONS].find(m=>m.id===id);
  const cnt=()=>{ const n={Z:0,X:0,U:0,G:0}; for(const c of G.map.tiles) if(c in n) n[c]++; return n; }, start=id=>{ startMission(S(id)); G.skyHold=false; };
  try{ start('dust-landing'); const b0=cnt(), z0=JSON.stringify(b0); ok(b0.Z>0&&b0.U>0,'Dust Landing: broken '+z0);
  const under=[]; G.map.tiles.forEach((c,i)=>{ if(c==='Z'||c==='X') under.push(i); });
  start('swarm-graft'); let n=cnt(); ok(!n.Z&&!n.X&&!n.U&&n.G===b0.G+b0.U,'The Graft: nothing broken '+JSON.stringify(n));
  ok(G.map.struct.ok,'the manifold lamp is green');
  ok(under.every(i=>G.map.tiles[i]==='H'&&G.map.walk[i]&&!G.block[i]),'every mended pipe is a high one: walk under it, no cover');
  ok(tileAt(G.map,44,31)==='H'&&tileAt(G.map,27,43)==='H','the one before the platform, and the gap in the south run');
  { const a=ptWorld('1'), f={x:44.5*TILE,y:29.5*TILE}; ok(findPath(a.x,a.y,f.x,f.y)?.length>0,'a way under it from the station'); }
  for(let i=0;i<60;i++) __hc.update(1/30); ok(saveGame(),'saved'); start('dust-landing'); ok(JSON.stringify(cnt())===z0,'Dust Landing after it: broken again');
  loadGame(); n=cnt(); ok(G.mission.id==='swarm-graft'&&!n.Z&&!n.U&&under.every(i=>!G.block[i]),'loaded: still whole');
  { const s=JSON.parse(localStorage.getItem(SAVE_KEY)); delete s.G.mended; delete s.G.pipesOk; const bl=s.G.block; if(bl&&bl.d) for(const i of under) bl.d[i]=1; localStorage.setItem(SAVE_KEY,JSON.stringify(s)); loadGame(); n=cnt(); ok(!n.Z&&under.every(i=>!G.block[i]),'an old save from before: whole too'); }
  for(const id of ['swarm-waking','rogue-dead-air']){ start(id); ok(JSON.stringify(cnt())===z0,id+': still broken'); }
  }catch(e){ out.push('FAIL error '+e.message+' '+e.stack.split('\\n')[1]); } return out.join('\\n'); }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; ui.shots=false; }")
    r=pg.evaluate(JS); print(r)
    pg.evaluate("()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-graft')); G.devReveal=true; computeFog(); __hc.update(1/30); G.paused=true; }")
    for view in ('2d','3d'):
        if view=='3d': pg.evaluate("()=>{ if(!V3.on) toggleView3D(); }"); pg.wait_for_timeout(500)
        for nm,x,y in (('platform',42,33),('west',24,33),('south',27,43),('cavern',29,9)):
            pg.evaluate(f"()=>{{ G.following=false; G.cam.x={x}*TILE-viewW()/2; G.cam.y={y}*TILE-viewPlayH()/2; clampCam(); }}"); pg.wait_for_timeout(1000); pg.screenshot(path=f'/tmp/graftpipes/{view}-{nm}.png')
    b.close()
print('errors',errs[:5]); print('ALL OK' if 'FAIL' not in r and not errs else 'SOME FAILED')
