# The walls (Dec 2026): hab walls and reinforced concrete (33k-view3d-walls.js, structLayout/structPaint in maps/_structures.js), walls that fell over
# (v x: walkable, no cover, nothing built on them, away from a crater), a wall built onto rock or a crater rim, lamps, sparks, grit, bullet marks,
# Intel and the Map Editor. Pictures in /tmp/walls. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/walls',exist_ok=True); errs=[]; ok=True; R='file:///home/claude/hollow_colony/'
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto(R+'index.html'); pg.evaluate("()=>{ diffCap=()=>null; SKY3D.on=false; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=pg.evaluate("""()=>{ const lay=rows=>{ const w=Math.max(...rows.map(q=>q.length))+6, h=rows.length+6; return structLayout((x,y)=>(rows[y-3]||'')[x-3]||'.',w,h); }, W=(L,x,y)=>L.walls.find(w=>w.x===x+3&&w.y===y+3), o={};
      let L=lay(['VVV#','....','.KK)','....','##..','VVV.']); o.rock=W(L,2,0).join.join(); o.str=W(L,2,0).straight; o.runs=W(L,2,0).runs[0].b; o.other=W(L,0,0).join.length+','+W(L,0,0).free; o.rim=W(L,2,2).join.join()+W(L,2,2).runs[0].rimB; o.bank=W(L,1,5).bank.join(); o.bankJoin=W(L,1,5).join.length; o.end=W(L,0,5).join.join();
      const w=W(L,2,2), q=w.runs[0]; o.drop=structWallTop(w,q,0.85)<structWallTop(w,q,0)*0.75;
      L=lay(['VVvvVV','......','))))))']); o.away=L.fallen.map(f=>f.dir.join()).join(' '); L=lay(['))))))','......','KKxxKK']); o.away2=L.fallen.map(f=>f.dir.join()).join(' '); L=lay(['V.)','v.)','x.)','V.)']); o.away3=L.fallen.map(f=>f.dir.join()).join(' ');
      const F=L.fallen[0]; let mx=0; for(let s=-0.5;s<0.5;s+=0.05) for(let d=0;d<F.len;d+=0.05) mx=Math.max(mx,structFallTop(F,s,d)); o.high=mx; o.lift=structLift(L,F.x+0.5,F.y+0.5); o.none=structLift(L,F.x+5,F.y+0.5); return o; }""")
    check('a wall that ends against rock runs on into it, the other end stays loose', r['rock']=='E' and r['str'] and r['runs']>0.8 and r['other']=='0,W', r); check('a wall that ends in a crater rim breaks down towards it', r['rim']=='Etrue' and r['drop'], r)
    check('rock along a wall: a bank of stones, only the loose end turns into it', 'N' in r['bank'] and r['bankJoin']==0 and r['end']=='N', r)
    check('fallen walls fall away from a crater', r['away']=='0,-1 0,-1' and r['away2']=='0,1 0,1' and r['away3']=='-1,0 -1,0', r); check('they lie flat, and feet stand on them', 0.1<r['high']<0.3 and 0.1<r['lift']<0.25 and r['none']==0, r)
    # in the game: The Hollow Colony
    r=pg.evaluate("""()=>{ startMission(MISSIONS.find(m=>m.id==='hollow-colony')); const m=G.map, o={}, st=(s,f)=>{ for(let i=0;i<s*30;i++){ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps') e.hp=e.maxHp; update(1/30); if(f&&f()) return true; } return false; };
      o.n=m.struct.fallen.length; o.walk=m.struct.fallen.every(f=>m.walk[f.y*m.w+f.x]===1); const F=m.struct.fallen.find(f=>f.x===51&&f.y===14); o.build=canPlace('barricade',51,14,true); o.fire=!!FIRE_BLOCK[tileAt(m,51,14)]; o.rock=[48,49,50].map(x=>tileAt(m,x,14)).join('');
      st(0.5); const u=G.ents.find(e=>e.type==='trooper'); u.x=51.5*TILE; u.y=17.5*TILE-3*TILE+3*TILE; u.x=50.2*TILE; u.y=16.4*TILE; u.home={x:u.x,y:u.y}; u.order={type:'move',x:51.6*TILE,y:12.4*TILE}; setPath(u,u.order.x,u.order.y); let on=false; o.through=st(12,()=>{ if(Math.floor(u.y/TILE)===14&&Math.floor(u.x/TILE)>=51) on=true; return u.y<12.9*TILE; }); o.on=on;
      /* bullets: a stray round at a target in front of a wall leaves a mark on the side of the shooter */
      const w=m.struct.walls.find(w=>w.x===47&&w.y===14); u.x=47.5*TILE; u.y=18.5*TILE; ui.mode='game'; centerOn(47.5*TILE,16*TILE); const keep=ANIM.strays, rnd=Math.random; ANIM.strays=1; for(let i=0;i<20;i++) strayRound(u.x,u.y,{x:47.5*TILE,y:16.5*TILE}); ANIM.strays=keep; const M=WALL_MARKS.list; o.marks=M.length; o.side=M.filter(q=>q.nz===1&&q.z>14.5).length; o.max=(()=>{ for(let i=0;i<200;i++) wallHit(M[0]); return M.length; })(); o.rockstop=wallAhead(28*TILE,16*TILE,-1,0,40*TILE);
      const X=m.struct.wfx, T=[...Array(400)].map((_,i)=>i*0.1); o.fx=[X.lamps.length,X.sparks.length,X.grit.length]; o.lampFlick=new Set(T.map(t=>structLampOn(X.lamps[0],t))).size; o.grit=T.filter(t=>structGrit(X.grit[0],t)).length/T.length; o.spark=T.filter(t=>structSparks(X.sparks[0],t)).length/T.length; o.apart=X.lamps.every((a,i)=>X.lamps.every((c,j)=>i===j||Math.hypot(a.x-c.x,a.z-c.z)>=STRUCT.lampGap)); return o; }""")
    check('the fallen walls (at least ten; Von moves them in the editor), all walkable, no cover, nothing built on them', r['n']>=10 and r['walk'] and not r['build'] and not r['fire'], r); check('the lab\'s south wall is wall now', r['rock']=='VKK', r); check('a soldier walks over the fallen wall into the lab', r['through'] and r['on'], r)
    check('stray rounds leave marks on the shooter\'s side, at most max', r['marks']>=10 and r['side']>=r['marks']*0.8 and r['max']==90, r); check('lamps (kept apart), torn cables and grit', all(n>=3 for n in r['fx']) and r['apart'] and r['lampFlick']==2 and 0.1<r['grit']<0.6 and 0.02<r['spark']<0.6, r)
    see="([x,y])=>{ ui.follow=false; G.camT=null; for(let i=0;i<G.vis.length;i++) G.vis[i]=G.seen[i]=1; G.devReveal=true; computeFog(); if(typeof V3!=='undefined'&&V3.on){ VIEW3D.dist=11; VIEW3D.pitch=42; } centerOn(x*TILE,y*TILE); }"
    for q in range(3): pg.evaluate(see,[53,11]); pg.wait_for_timeout(250)
    pg.screenshot(path='/tmp/walls/2d.png'); pg.keyboard.press('F3'); pg.wait_for_timeout(2500)
    for q in range(3): pg.evaluate(see,[53,13]); pg.wait_for_timeout(500)
    pg.screenshot(path='/tmp/walls/3d.png')
    r=pg.evaluate("""()=>{ const K=V3.kit; let tri=0; K.g.traverse(o=>{ if(o.isMesh&&o.geometry&&!o.userData.chunk) tri+=o.geometry.attributes.position.count/3; }); const g=K.marks, vis=g.children.filter(o=>o.visible).length; let bad=0; K.g.traverse(o=>{ if(o.geometry) for(const v of o.geometry.attributes.position.array) if(!isFinite(v)) bad++; }); return { tri, n:K.g.children.length, lamps:K.lamps.length, vis, bad, up:v3H(51.5,14.4)-v3HBase(51.5,14.4) }; }""")
    check('3D: walls, lamps and marks built, a sane size', 20000<r['tri']<750000 and r['lamps']>=3 and r['vis']==90 and not r['bad'], r); check('3D: feet on top of the slabs', 0.1<r['up']<0.25, r)
    # the hypha on the walls: near a hive only, follows the hypha on the ground, off on Kappa Canyons
    r=pg.evaluate("""()=>{ const o={}, px=(x,y)=>{ const d=WALL_MYC.cv.getContext('2d').getImageData(x*16,y*16-12,16,28).data; let n=0; for(let i=3;i<d.length;i+=4) if(d[i]>30) n++; return n; }, paint=()=>{ G.creepT=0; updateCreep(0.1); WALL_MYC.wait=0; drawWallMycel(0,0,0,9999,9999); };
      for(let i=0;i<G.seen.length;i++) G.seen[i]=1; paint(); o.near=px(25,19); o.far=px(8,14); o.thread=V3.kit.g.children.some(q=>q.material===K3W.thread&&!q.castShadow); o.on=V3.u.wallM.value;
      G.creep.fill(0); const n0=nests; nests=()=>[]; paint(); o.gone=G.creepAny?px(25,19):0; nests=n0; return o; }""")
    check('hypha climbs the walls by a hive, not far from it, and goes with the hypha on the ground', r['near']>60 and r['far']==0 and r['gone']==0 and r['thread'] and r['on']>0, r)
    r=pg.evaluate("()=>{ startMission(MISSIONS.find(m=>m.id==='dust-landing')); return 0; }"); pg.wait_for_timeout(2500); r=pg.evaluate("()=>({ on:V3.u.wallM.value, th:V3.kit.g.children.some(q=>q.material===K3W.thread) })"); check('Kappa Canyons: the walls stay clean', r['on']==0 and not r['th'], r)
    ed=b.new_page(viewport={'width':1200,'height':800}); ed.on('pageerror',lambda e: errs.append('editor: '+str(e))); ed.goto(R+'map-editor/index.html'); ed.wait_for_timeout(700)
    r=ed.evaluate("""()=>{ const Y=Math.floor(S.h/2), X=Math.floor(S.w/2); for(let y=Y-3;y<Y+3;y++) for(let x=X-5;x<X+5;x++) S.g[y][x]='.'; const pic=()=>{ GROUND&&(GROUND.dirty=true); const c=groundCanvas(); return c.getContext('2d').getImageData((X-5)*16,(Y-3)*16,160,96).data.join(); }; const a=pic(); [...'#VVvvKKx#'].forEach((c,i)=>S.g[Y][X-4+i]=c); const c=pic(); draw(); return { diff:a!==c, pal:['v','x'].every(k=>document.querySelector(`#pal-struct [data-paint="${k}"]`)) }; }"""); ed.screenshot(path='/tmp/walls/editor.png')
    check('Map Editor: the fallen walls are in the palette and painted', r['diff'] and r['pal'], r); check('no errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'FAILED')
