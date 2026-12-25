# Structures (Dec 2026, js/content/maps/_structures.js + 33g): pipe runs (L low, H high, X broken), the Pressure Manifold (M), the Ruptured Main (Z),
# gas storage (G intact, U torn: the Twin Bullet Tanks, blocking way, bullets and sight), hab wall panels (V) and concrete ruin walls (K) on Kappa Canyons (Dust Landing and The Waking). A low run blocks the way but not bullets or sight
# and gives cover; a high run blocks nothing; walls block the way, bullets and sight and give cover; nothing can be destroyed or targeted.
# The layout joins neighbours (bends, ramps, T's, ports, ends into rock); the 2D ground gets them painted on, the 3D view builds them merged.
# Screenshots in /tmp/st2d.png and /tmp/st3d*.png. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c or v else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); const L=JSON.parse(localStorage.getItem('hc-light')||'{}'); L.shots=false; localStorage.setItem('hc-light',JSON.stringify(L)); SKY3D.on=false; startMission(MISSIONS.find(m=>m.id==='dust-landing')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200); J(pg,"()=>{ if(ui.mode==='pause') pause(false); }")
    # the tiles
    r=J(pg,"""()=>{ const m=__hc.G.map, t=(x,y)=>m.tiles[y*m.w+x], w=(x,y)=>m.walk[y*m.w+x], at=c=>{ const i=m.tiles.indexOf(c); return [m.tiles[i],m.walk[i]]; };   /* the tanks stand where Von puts them */ return { L:[t(26,31),w(26,31)], H:[t(40,31),w(40,31)], X:[t(24,31),w(24,31)], M:[t(29,31),w(29,31)], Z:[t(21,31),w(21,31)], V:[t(7,33),w(7,33)], K:[t(40,45),w(40,45)], G:at('G'), U:at('U'), Hx:[t(73,31),w(73,31)], Le:[t(78,33),w(78,33)] }; }""")
    check('low run blocks the way', r['L']==['L',0], r['L']); check('high run can be walked under', r['H']==['H',1] and r['Hx']==['H',1], r)
    check('the broken stretch between low pipes is low (blocks)', r['X']==['X',0], r['X']); check('manifold and Ruptured Main block', r['M']==['M',0] and r['Z']==['Z',0], r)
    check('walls block', r['V']==['V',0] and r['K']==['K',0], r); check('the gas tanks block', r['G']==['G',0] and r['U']==['U',0], r)
    r=J(pg,"""()=>{ const m=__hc.G.map, L=m.struct, cnt=re=>m.tiles.filter(c=>re.test(c)).length; return { pipes:L.pipes.length+L.jboxes.length, tiles:cnt(/[LHX]/), man:L.manifolds.length, ports:L.manifolds[0]&&L.manifolds[0].ports.map(p=>[p.vx,p.vz,+p.h.toFixed(2)]), mains:L.mains.length, zt:cnt(/Z/), walls:L.walls.length, wt:cnt(/[VK]/),
      rock:L.pipes.filter(p=>p.rock).length, jb:L.jboxes.length, broken:L.pipes.filter(p=>p.broken).length, xt:cnt(/X/), leaks:L.pipes.filter(p=>p.leak).length, silos:L.silos.map(q=>[q.x,q.y,q.dmg,q.ports.length]) }; }""")
    check('every pipe tile laid out', r['pipes']==r['tiles'], r); check('one manifold with its two low runs', r['man']==1 and sorted(r['ports'] or [])==[[-1,0,0.34],[1,0,0.34]], r)
    check('Ruptured Mains (3 tiles each)', r['mains']*3==r['zt'], r); check('every wall tile', r['walls']==r['wt'], r)
    check('runs go into the rock', r['rock']>=3, r); check('T junctions get a box', r['jb']>=2, r); check('broken stretches leak', r['broken']==r['xt'] and r['leaks']==r['xt'], r)
    check('the gas tanks south of the manifold, intact and torn, each fed', sorted(q[2:] for q in r['silos'])==[[False,1],[True,1]] and all(q[1]>31 for q in r['silos']), r)
    # a run with an apparatus at both ends gets a coupling at each (Dec 2026); every tile still laid out once
    r=J(pg,"""()=>{ const out={}; for(const [k,rows] of Object.entries({ one:['GGLUU','GG.UU'], long:['MMLLLGG','MM...GG'], bend:['MML..','MML..','..LGG','...GG'], high:['GGHHMM','GG..MM'], ramp:['GGLHHLMM','GG....MM'], broken:['GGLXLUU','GG...UU'], loop:['LLL','L.L','LLL'], ring:['MMLL','MM.L','...L','GG.L','GGLL'] })){
      const w=rows.reduce((n,q)=>Math.max(n,q.length),0)+4, L=structLayout((x,y)=>(rows[y-2]||'')[x-2]||'.',w,rows.length+4), ports=[...L.manifolds,...L.silos].map(q=>q.ports.length).sort();
      const tiles=rows.join('').replace(/[^LHX]/g,'').length, laid=L.pipes.length+L.jboxes.length, uniq=new Set(L.pipes.concat(L.jboxes).map(p=>p.x+','+p.y)).size; out[k]=[ports.join(),tiles===laid&&uniq===laid]; } return out; }""")
    check('a run between two apparatuses has a coupling at both ends', all(r[k]==['1,1',True] for k in ('one','long','high','ramp','broken','ring')) and r['bend'][1] and r['loop']==['',True], r)
    # a line keeps its colour through every joint: at each edge two pipe tiles share, the main of one meets the main of the other;
    # and the lines going straight through a junction box keep their side
    r=J(pg,"""()=>{ const L=__hc.G.map.struct, ends={}, bad=[], key=q=>(Math.round(q[0]*20))+','+(Math.round(q[2]*20));
      for(const p of L.pipes) for(const l of p.lanes){ if(l.pts.length<2) continue; for(const q of [l.pts[0],l.pts[l.pts.length-1]]){ if(Math.abs(q[0]-Math.round(q[0]))>0.01&&Math.abs(q[2]-Math.round(q[2]))>0.01) continue; (ends[key(q)]=ends[key(q)]||[]).push(l.k); } }
      for(const k in ends) if(ends[k].length===2&&ends[k][0]!==ends[k][1]) bad.push(k);
      const jb=[]; for(const j of L.jboxes){ const s=j.stubs.filter(t=>t.k==='rust').map(t=>t.pts[1]); for(const a of s) for(const b of s){ const ex=Math.abs(a[0]-b[0])>0.9&&Math.abs(a[2]-b[2])<0.5, ey=Math.abs(a[2]-b[2])>0.9&&Math.abs(a[0]-b[0])<0.5; if((ex&&Math.abs(a[2]-b[2])>0.05)||(ey&&Math.abs(a[0]-b[0])>0.05)) jb.push([j.x,j.y]); } }
      return {bad,jb,n:Object.keys(ends).length}; }""")
    check('every line keeps its colour at every joint', r['bad']==[] and r['n']>20, r); check('straight through a junction box the main keeps its side', r['jb']==[], r)
    # a lonely test map: T junction, loose ends, two parallel runs of different height stay apart
    r=J(pg,"""()=>{ const rows=['..........','.HHH......','..H..LLLL.','..H..HHHH.','..........','.VVV.KK...','...V......'], at=(x,y)=>rows[y][x]||'.'; const L=structLayout(at,10,7);
      const t=L.pipes.filter(p=>p.y===2&&p.x>=5).every(p=>p.straight&&p.lanes[0].pts.every(q=>q[1]<1)), u=L.pipes.filter(p=>p.y===3&&p.x>=5).every(p=>p.lanes[1].pts.every(q=>q[1]>1.4||q[1]<-0.1));
      return { j:L.jboxes.length, low:t, high:u, caps:L.pipes.filter(p=>p.caps.length).length, dive:L.pipes.filter(p=>p.mound).length, posts:L.walls.filter(w=>w.post).length, free:L.walls.filter(w=>w.free).length }; }""")
    check('three runs meeting get a junction box', r['j']==1, r); check('a low and a high run side by side stay apart', r['low'] and r['high'], r)
    check('loose ends: blind flanges up high, a dive into the ground down low', r['caps']>=2 and r['dive']==2, r); check('wall corner gets a post, loose wall ends break off', r['posts']>=1 and r['free']>=2, r)
    # combat: walls stop bullets and sight, pipes do not; cover behind a low run
    r=J(pg,"""()=>{ const G=__hc.G, U=(t,x,y,f)=>{ const u=makeUnit(t,f,(x+.5)*TILE,(y+.5)*TILE); return u; };
      const a=U('trooper',7,34,'corps'), b2=U('spitter',7,30,'swarm'), c=U('trooper',40,33,'corps'), d=U('spitter',40,28,'swarm'), e=U('trooper',26,32,'corps'), f=U('spitter',25,29,'swarm');
      const g1=U('trooper',34,34,'corps'), g2=U('spitter',30,34,'swarm'); const res={ tanks:fireBlocked(g1,g2), coverTanks:inCover(g1,g2), wall:fireBlocked(a,b2), pipeHigh:fireBlocked(c,d), pipeLow:fireBlocked(e,f), coverLow:inCover(e,f), coverWall:inCover(a,b2), noCover:inCover(c,d) };
      for(const u of [a,b2,c,d,e,f,g1,g2]) u.dead=true; return res; }""")
    check('a wall stops bullets', r['wall']==True, r); check('the gas tanks stop bullets and give cover', r['tanks']==True and r['coverTanks'], r); check('pipe runs do not', r['pipeHigh']==False and r['pipeLow']==False, r)
    check('cover behind a low run and a wall, none under a high run', r['coverLow'] and r['coverWall'] and not r['noCover'], r)
    r=J(pg,"""()=>{ const m=__hc.G.map; let s=0,n=0; for(const c of m.tiles){ if('VKGU'.includes(c)){ n++; if(FIRE_BLOCK[c]) s++; } } return [s,n, !!FIRE_BLOCK.L, !!FIRE_BLOCK.H]; }""")
    check('walls and gas tanks block sight (FIRE_BLOCK), pipes do not', r[0]==r[1] and r[0]>0 and not r[2] and not r[3], r)
    r=J(pg,"""()=>!__hc.G.ents.some(e=>e.type&&/^[LHXMZVKGU]$/.test(e.type))""")
    check('no entities: nothing to target or destroy', r)
    # 2D: painted on the 2D ground only
    r=J(pg,"""()=>{ const m=__hc.G.map, a=m.ground.getContext('2d').getImageData(40*16,31*16-12,16,28).data, b=m.ground2d.getContext('2d').getImageData(40*16,31*16-12,16,28).data; let d=0; for(let i=0;i<a.length;i+=4) d+=Math.abs(a[i]-b[i]); return [m.ground2d!==m.ground, d]; }""")
    check('the 2D ground has the pipes, the 3D ground not', r[0] and r[1]>2000, r)
    J(pg,"()=>{ const G=__hc.G; centerOn(34*TILE,33*TILE); }"); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/st2d.png')
    J(pg,"()=>{ const G=__hc.G; for(let i=0;i<G.seen.length;i++){ G.seen[i]=1; G.vis[i]=1; } }")
    # 3D
    pg.keyboard.press('F3'); pg.wait_for_timeout(1500)
    r=J(pg,"""()=>({ on:V3.on, kit:!!V3.kit, meshes:V3.kit&&V3.kit.g.children.filter(c=>c.isMesh).length, leaks:V3.kit&&V3.kit.leaks.length, anim:V3.kit&&V3.kit.anim.length })""")
    check('3D: the structures are built, merged into a few meshes', r['on'] and r['kit'] and 0<r["meshes"]<110, r); check('3D: the leaks and the manifold moving', r['leaks']>=2 and r['anim']==1, r)
    for name,x,y,yaw in [('station',38,33,20),('manifold',28,33,-30),('tanks',33,35,20),('east',75,35,40),('walls',9,36,10),('corner',27,45,-20)]:
        J(pg,f"()=>{{ centerOn({x}*TILE,{y}*TILE); V3.yaw={yaw}; V3.yawR={yaw}*Math.PI/180; VIEW3D.pitch=42; }}"); pg.wait_for_timeout(900); pg.screenshot(path=f'/tmp/st3d_{name}.png')
    r=J(pg,"()=>{ const n=V3.smoke.length; return n; }")
    check('vapour from the leaks', r>0, r)
    # The Waking: same map, same structures
    J(pg,"()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-waking')); }"); pg.wait_for_timeout(800)
    r=J(pg,"()=>({ id:__hc.G.mission.id, map:__hc.G.map.id, s:!!__hc.G.map.struct, k:!!V3.kit })")
    check('The Waking has them too', r['map']=='canyons' and r['s'], r)
    # the torn tanks: built and leaking
    r=J(pg,"""()=>{ const rows=['LLLLL','..L..','..UU.','..UU.'], L=structLayout((x,y)=>(rows[y]||'')[x]||'.',5,4); return L.silos.map(q=>[q.dmg,q.ports.length,q.ports[0]&&q.ports[0].vz]); }""")
    check('U: the torn tanks, fed from the north', r==[[True,1,-1]], r)
    check('no errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
