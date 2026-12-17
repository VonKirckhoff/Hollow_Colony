# Structures (Dec 2026, js/content/maps/_structures.js + 33g): pipe runs (L low, H high, X broken), the Pressure Manifold (M), the Ruptured Main (Z),
# hab wall panels (V) and concrete ruin walls (K) on Kappa Canyons (Dust Landing and The Waking). A low run blocks the way but not bullets or sight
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
    r=J(pg,"""()=>{ const m=__hc.G.map, t=(x,y)=>m.tiles[y*m.w+x], w=(x,y)=>m.walk[y*m.w+x]; return { L:[t(26,31),w(26,31)], H:[t(40,31),w(40,31)], X:[t(24,31),w(24,31)], M:[t(31,31),w(31,31)], Z:[t(21,31),w(21,31)], V:[t(7,33),w(7,33)], K:[t(26,43),w(26,43)], Hx:[t(73,31),w(73,31)], Le:[t(78,33),w(78,33)] }; }""")
    check('low run blocks the way', r['L']==['L',0], r['L']); check('high run can be walked under', r['H']==['H',1] and r['Hx']==['H',1], r)
    check('the broken stretch between low pipes is low (blocks)', r['X']==['X',0], r['X']); check('manifold and Ruptured Main block', r['M']==['M',0] and r['Z']==['Z',0], r)
    check('walls block', r['V']==['V',0] and r['K']==['K',0], r)
    r=J(pg,"""()=>{ const L=__hc.G.map.struct; return { pipes:L.pipes.length, man:L.manifolds.length, ports:L.manifolds[0]&&L.manifolds[0].ports.map(p=>[p.vx,p.vz,+p.h.toFixed(2)]), mains:L.mains.length, walls:L.walls.length,
      rock:L.pipes.filter(p=>p.rock).length, ramp:L.pipes.filter(p=>p.lanes.length&&Math.abs(p.lanes[0].pts[0][1]-p.lanes[0].pts[p.lanes[0].pts.length-1][1])>0.8).length,
      bends:L.pipes.filter(p=>!p.straight).length, broken:L.pipes.filter(p=>p.broken).length, leaks:L.pipes.filter(p=>p.leak).length }; }""")
    check('every pipe tile laid out', r['pipes']==(22+6+1+10), r); check('one manifold, with a high and a low run in', r['man']==1 and sorted(r['ports'] or [])==[[-1,0,0.34],[1,0,1.62]], r)
    check('one Ruptured Main', r['mains']==1, r); check('wall tiles', r['walls']==7+5+6, r)
    check('the runs go into the rock (station north edge, both ends in the east corridor)', r['rock']==3, r); check('a bend and a ramp in the east corridor', r['bends']==1 and r['ramp']==1, r); check('one broken stretch, leaking', r['broken']==1 and r['leaks']==1, r)
    # a lonely test map: T junction, loose ends, two parallel runs of different height stay apart
    r=J(pg,"""()=>{ const rows=['..........','.HHH......','..H..LLLL.','..H..HHHH.','..........','.VVV.KK...','...V......'], at=(x,y)=>rows[y][x]||'.'; const L=structLayout(at,10,7);
      const t=L.pipes.filter(p=>p.y===2&&p.x>=5).every(p=>p.straight&&p.lanes[0].pts.every(q=>q[1]<1)), u=L.pipes.filter(p=>p.y===3&&p.x>=5).every(p=>p.lanes[1].pts.every(q=>q[1]>1.4||q[1]<-0.1));
      return { j:L.jboxes.length, low:t, high:u, caps:L.pipes.filter(p=>p.caps.length).length, dive:L.pipes.filter(p=>p.mound).length, posts:L.walls.filter(w=>w.post).length, free:L.walls.filter(w=>w.free).length }; }""")
    check('three runs meeting get a junction box', r['j']==1, r); check('a low and a high run side by side stay apart', r['low'] and r['high'], r)
    check('loose ends: blind flanges up high, a dive into the ground down low', r['caps']>=2 and r['dive']==2, r); check('wall corner gets a post, loose wall ends break off', r['posts']>=1 and r['free']>=2, r)
    # combat: walls stop bullets and sight, pipes do not; cover behind a low run
    r=J(pg,"""()=>{ const G=__hc.G, U=(t,x,y,f)=>{ const u=makeUnit(t,f,(x+.5)*TILE,(y+.5)*TILE); return u; };
      const a=U('trooper',7,34,'corps'), b2=U('spitter',7,30,'swarm'), c=U('trooper',40,33,'corps'), d=U('spitter',40,28,'swarm'), e=U('trooper',27,32,'corps'), f=U('spitter',27,27,'swarm');
      const res={ wall:fireBlocked(a,b2), pipeHigh:fireBlocked(c,d), pipeLow:fireBlocked(e,f), coverLow:inCover(e,f), coverWall:inCover(a,b2), noCover:inCover(c,d) };
      for(const u of [a,b2,c,d,e,f]) u.dead=true; return res; }""")
    check('a wall stops bullets', r['wall']==True, r); check('pipe runs do not', r['pipeHigh']==False and r['pipeLow']==False, r)
    check('cover behind a low run and a wall, none under a high run', r['coverLow'] and r['coverWall'] and not r['noCover'], r)
    r=J(pg,"""()=>{ const m=__hc.G.map; let s=0; for(let y=0;y<m.h;y++) for(let x=0;x<m.w;x++){ const c=m.tiles[y*m.w+x]; if((c==='V'||c==='K')&&FIRE_BLOCK[c]) s++; } return [s, !!FIRE_BLOCK.L, !!FIRE_BLOCK.H]; }""")
    check('walls block sight (FIRE_BLOCK), pipes do not', r[0]==18 and not r[1] and not r[2], r)
    r=J(pg,"""()=>!__hc.G.ents.some(e=>e.type&&/^[LHXMZVK]$/.test(e.type))""")
    check('no entities: nothing to target or destroy', r)
    # 2D: painted on the 2D ground only
    r=J(pg,"""()=>{ const m=__hc.G.map, a=m.ground.getContext('2d').getImageData(40*16,31*16-12,16,28).data, b=m.ground2d.getContext('2d').getImageData(40*16,31*16-12,16,28).data; let d=0; for(let i=0;i<a.length;i+=4) d+=Math.abs(a[i]-b[i]); return [m.ground2d!==m.ground, d]; }""")
    check('the 2D ground has the pipes, the 3D ground not', r[0] and r[1]>2000, r)
    J(pg,"()=>{ const G=__hc.G; centerOn(34*TILE,33*TILE); }"); pg.wait_for_timeout(400); pg.screenshot(path='/tmp/st2d.png')
    J(pg,"()=>{ const G=__hc.G; for(let i=0;i<G.seen.length;i++){ G.seen[i]=1; G.vis[i]=1; } }")
    # 3D
    pg.keyboard.press('F3'); pg.wait_for_timeout(1500)
    r=J(pg,"""()=>({ on:V3.on, kit:!!V3.kit, meshes:V3.kit&&V3.kit.g.children.length, leaks:V3.kit&&V3.kit.leaks.length, anim:V3.kit&&V3.kit.anim.length })""")
    check('3D: the structures are built, merged into a few meshes', r['on'] and r['kit'] and 0<r['meshes']<60, r); check('3D: two leaks and the manifold moving', r['leaks']==2 and r['anim']==1, r)
    for name,x,y,yaw in [('station',38,33,20),('manifold',30,33,-30),('east',75,35,40),('walls',9,36,10),('corner',27,45,-20)]:
        J(pg,f"()=>{{ centerOn({x}*TILE,{y}*TILE); V3.yaw={yaw}; V3.yawR={yaw}*Math.PI/180; VIEW3D.pitch=42; }}"); pg.wait_for_timeout(900); pg.screenshot(path=f'/tmp/st3d_{name}.png')
    r=J(pg,"()=>{ const n=V3.smoke.length; return n; }")
    check('vapour from the leaks', r>0, r)
    # The Waking: same map, same structures
    J(pg,"()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-waking')); }"); pg.wait_for_timeout(800)
    r=J(pg,"()=>({ id:__hc.G.mission.id, map:__hc.G.map.id, s:!!__hc.G.map.struct, k:!!V3.kit })")
    check('The Waking has them too', r['map']=='canyons' and r['s'], r)
    check('no errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
