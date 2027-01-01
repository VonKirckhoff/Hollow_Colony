# The colonists' furniture (Dec 2026): js/content/maps/_furniture.js (pieces, rules, 2D), 33l-view3d-furniture.js (3D, the hypha over it), MAPS.hollow.furniture.
# Free ground, every tile still reachable, what bullets and sight do, cover, a unit standing in one gets out, the hypha in 2D and 3D, Maas's freezer,
# custom maps, the Map Editor. Pictures in /tmp/furniture. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/furniture',exist_ok=True); errs=[]; ok=True; R='file:///home/claude/hollow_colony/'
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text[:300]))
    pg.goto(R+'index.html'); pg.evaluate("()=>{ diffCap=()=>null; SKY3D.on=false; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=pg.evaluate("""()=>{ startMission(MISSIONS.find(m=>m.id==='hollow-colony')); const m=G.map, lay=MAPS.hollow.layout, W=m.w, o={ kinds:new Set(m.furn.map(f=>f.k)).size, all:Object.keys(FURNITURE).filter(k=>k!=='streetlamp'&&k!=='shrine').length, bad:[], kitchens:m.furn.filter(f=>f.k==='kitchen').length }, seen=new Set();
      for(const f of m.furn) for(const [x,y] of f.room){ if(!'=.,'.includes(lay[y][x])||seen.has(x+','+y)) o.bad.push(f.k+x+','+y+lay[y][x]); seen.add(x+','+y); }
      const lab=f=>f.x>=46&&f.y<=14; o.lab=m.furn.every(f=>FURNITURE[f.k].room!=='home'||!lab(f))&&Object.keys(FURNITURE).every(k=>FURNITURE[k].room!=='lab'||m.furn.some(f=>f.k===k&&lab(f)));   /* a lab piece may stand elsewhere too (Von put a bench in the sickbay) */ o.n=m.furn.length;
      /* reachable: nothing walkable that was reachable without the furniture is cut off now */
      const flood=w=>{ const s=new Uint8Array(W*m.h), p=pt('P'), q=[p.y*W+p.x]; s[q[0]]=1; while(q.length){ const k=q.pop(); for(const d of [1,-1,W,-W]) if(!s[k+d]&&w(k+d)){ s[k+d]=1; q.push(k+d); } } return s; };
      const now=flood(k=>!G.block[k]), before=flood(k=>m.walk[k]||m.fmask[k]); o.cut=0; for(let k=0;k<W*m.h;k++) if(before[k]&&!now[k]&&!G.block[k]) o.cut++;
      o.block=m.furn.every(f=>f.tiles.every(([x,y])=>!walkableT(x,y))); o.mat=walkableT(m.furn.find(f=>f.k==='play').x+1,m.furn.find(f=>f.k==='play').y+1);
      const at=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE}), see=(a,c)=>Array.from(sightMask(m,a[0],a[1],8)).includes(c[1]*W+c[0]);
      const F=k=>m.furn.find(f=>f.k===k), up=(k,dx=0)=>{ const f=F(k), x=f.x+dx; return [fireBlocked(at(x,f.y-1),at(x,f.y+f.h)),see([x,f.y+f.h],[x,f.y-1])]; };
      o.low=up('labtable'); o.low2=up('canteen',1); const B=F('bunks'); o.glass=[fireBlocked(at(B.x+2,B.y),at(B.x-0,B.y-0)),0]; const L=m.furn.find(f=>f.k==='lockers'&&f.r===3); o.solid=[fireBlocked(at(L.x+2,L.y+1),{x:(L.x-0.6)*TILE,y:(L.y+1.5)*TILE}),see([L.x+2,L.y+1],[L.x-1,L.y+1])];
      const b1=m.furn.filter(f=>f.k==='bunks')[1]; o.glass=[fireBlocked(at(b1.x-1,b1.y),at(b1.x+b1.w,b1.y)),see([b1.x-1,b1.y],[b1.x+b1.w,b1.y])];
      const T=F('labtable'), u=G.ents.find(e=>e.type==='trooper'); Object.assign(u,at(T.x,T.y+1)); o.cover=inCover(u,at(T.x,T.y-3)); o.open=inCover(u,at(T.x,T.y+5)); o.build=canPlace('barricade',T.x,T.y,true);
      /* an old save can have a man where a table stands now */
      for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; Object.assign(u,at(T.x,T.y)); u.order={type:'move',...at(53,10)}; setPath(u,u.order.x,u.order.y); for(let i=0;i<30*12;i++) update(1/30); o.out=Math.hypot(u.x/TILE-53.5,u.y/TILE-10.5); return o; }""")
    N=r['n']
    check('all 24 pieces (the street lamps and the shrine stand in Mare Colony: doors.py, shrine.py), on free ground, one kitchen, the lab has all of its own and no beds',r['kinds']==24 and r['all']==24 and not r['bad'] and r['kitchens']==1 and r['lab'],r)
    check('nothing is cut off, the pieces block, the children\'s mat does not',r['cut']==0 and r['block'] and r['mat'],r)
    check('low: shoot and see over it',r['low']==[False,True] and r['low2']==[False,True],r); check('bunk beds: stop bullets, not sight',r['glass']==[True,True],r); check('lockers: stop bullets and sight',r['solid']==[True,False],r)
    check('cover behind a bench, none in the open, no building on it',r['cover'] and not r['open'] and not r['build'],r); check('a man standing in a piece walks out of it',r['out']<1.5,r)
    see="([x,y])=>{ ui.follow=false; G.camT=null; G.devReveal=true; for(let i=0;i<G.vis.length;i++) G.vis[i]=G.seen[i]=1; computeFog(); if(typeof V3!=='undefined'&&V3.on){ VIEW3D.dist=10; VIEW3D.pitch=46; } centerOn(x*TILE,y*TILE); }"
    for q in range(4): pg.evaluate(see,[53,9]); pg.wait_for_timeout(250)
    pg.screenshot(path='/tmp/furniture/2d-lab.png')
    r=pg.evaluate("""()=>{ const n=f=>{ const S=furnSprite(f.k,f.r), d=WALL_MYC.cv.getContext('2d').getImageData(Math.round(f.x*16),Math.round(f.y*16),f.w*16,f.h*16).data; let c=0,t=0; for(let i=3;i<d.length;i+=4){ t++; if(d[i]>30) c++; } return c/t; }; G.creepT=0; updateCreep(0.1); WALL_MYC.wait=0; drawWallMycel(0,0,0,9999,9999);
      const F=G.map.furn, rot=[0,1,2,3].map(r=>furnSprite('kitchen',r).cv.width>0&&furnSprite('kitchen',r).A.reduce((a,b)=>a+b)); return { near:n(F.find(f=>f.k==='kitchen')), far:n(F.find(f=>f.k==='freezer')), rot }; }""")
    check('2D: hypha on the kitchen by the hive, with much of it still in sight; none in the lab',0.1<r['near']<0.75 and r['far']==0 and all(n>300 for n in r['rot']),r)
    pg.keyboard.press('F3'); pg.wait_for_timeout(2500)
    for i,c in enumerate(([53,8],[30,24])):
        for q in range(16): pg.evaluate(see,c); pg.wait_for_timeout(400)
        pg.screenshot(path=f'/tmp/furniture/3d-{i}.png')
    r=pg.evaluate("""()=>{ const K=V3.kit, o={ n:K.furn.length, moves:K.furn.filter(q=>q.moves).map(q=>q.f.k), film:!!K.film&&K.film.visible }; let bad=0, tri=0; K.g.traverse(q=>{ if(q.geometry&&!q.userData.chunk){ for(const v of q.geometry.attributes.position.array) if(!isFinite(v)) bad++; tri+=q.geometry.attributes.position.count/3; } }); o.bad=bad; o.tri=tri;
      const c=K.furn.find(q=>q.f.k==='culture'), m=c.g.children[0].children.find(x=>x.isGroup), a=[]; for(const t of [1,2,3]){ furnAnim(K,t); a.push(m.rotation.y); } o.turn=new Set(a).size; const at=(f,lx,lz)=>furnAt({...f},lx,lz).join(); o.turned=[0,1,2,3].map(r=>furnAt({k:'freezer',r,cx:0,cz:0},0,1).map(v=>v+0).join(' ')).join('|');
      const n0=nests; nests=()=>[]; G.creep.fill(0); G.creepTgt.fill(0); K.filmT=0; v3FurnFx(performance.now(),0.1,()=>{},[]); o.gone=!K.film.visible; nests=n0; return o; }""")
    check('3D: every piece built, a sane size, the tanks\' spores turn',r['n']==N and not r['bad'] and r['tri']<900000 and 'culture' in r['moves'] and r['turn']==3,r); check('a turned piece faces south, west, north, east',r['turned']=='0 1|-1 0|0 -1|1 0',r)
    check('3D: the film shows with the hypha and goes with it',r['film'] and r['gone'],r)
    # Dead Man's Frequency: the marker stands at the freezer
    r=pg.evaluate("""()=>{ const f=loadMap('hollow').furn.find(f=>f.k==='freezer'); return { at:f.x===FREEZER_SPOT.x&&f.y+1===FREEZER_SPOT.y }; }"""); check('Maas\'s freezer stands where the job wants it',r['at'],r)
    # the other maps (Dec 2026): free ground, apart from each other, nothing cut off, the start of every mission still works
    r=pg.evaluate("""()=>{ const bad=[]; for(const id of ['kappa','canyons','convoy','depths','high','maw','mare']){ const m=loadMap(id), W=m.w, lay=MAPS[id].layout, seen=new Set(), T=new Set(m.furn.flatMap(f=>f.tiles.map(([x,y])=>y*W+x))); if(m.furn.length<7||m.furn.length!==MAPS[id].furniture.length) bad.push(id+' '+m.furn.length);
        for(const f of m.furn) for(const [x,y] of f.room){ if(!'=.,'.includes(lay[y][x])||seen.has(x+','+y)||m.relief&&m.relief.tiles[y*W+x]) bad.push(id+' '+f.k+' '+x+','+y); seen.add(x+','+y); }
        const flood=w=>{ let n=0; const s=new Uint8Array(W*m.h); for(let k=0;k<W*m.h;k++) if(!s[k]&&w(k)){ n++; const q=[k]; s[k]=1; while(q.length){ const a=q.pop(); for(const d of [1,-1,W,-W]) if(!s[a+d]&&w(a+d)){ s[a+d]=1; q.push(a+d); } } } return n; }, base=k=>TILE_DEF[m.tiles[k]].walk===1; if(flood(k=>base(k)&&!T.has(k))!==flood(base)) bad.push(id+' cuts something off'); } return bad; }"""); check('the other maps have theirs, on free ground, nothing cut off',not r,r)
    # a custom map keeps its furniture, rubbish in it is left out
    r=pg.evaluate("""()=>{ const rows=Array.from({length:22},(_,y)=>[...Array(30)].map((_,x)=>x===0||y===0||x===29||y===21?'#':'.').join('')); rows[10]='#.........P..................#'; const k=addCustomMap(JSON.stringify({key:'furn',name:'Furn',layout:rows,furniture:[['bunks',3,3,1],['nonsense',4,4,0],['rack','x',2,0]]})); const m=loadMap(k), o={ n:m.furn.length, blocked:!m.walk[3*m.w+3], pic:m.ground2d!==m.ground }; removeCustomMap(k); return o; }""")
    check('a custom map brings its furniture along',r['n']==1 and r['blocked'] and r['pic'],r)
    ed=b.new_page(viewport={'width':1366,'height':900}); ed.on('pageerror',lambda e: errs.append('editor: '+str(e))); ed.goto(R+'map-editor/index.html'); ed.wait_for_timeout(800); ed.click('#b-open'); ed.click('[data-open-game=hollow]'); ed.wait_for_timeout(500)
    pos=lambda x,y: ed.evaluate("([x,y])=>{ const r=stage.getBoundingClientRect(); return [r.left+S.ox+(x+.5)*S.zoom,r.top+S.oy+(y+.5)*S.zoom]; }",[x,y]); st=lambda: ed.evaluate("()=>[S.furn.length,(S.furn.at(-1)||[]).join()]")
    check('Map Editor: opens the map with its furniture, no complaints',st()[0]==N and ed.evaluate("()=>S.checks.every(c=>c.lvl==='ok')"),ed.evaluate("()=>S.checks"))
    ed.click('[data-paint="f:kitchen"]'); ed.mouse.move(*pos(54,34)); ed.keyboard.press('r'); ed.mouse.click(*pos(54,34)); a=st(); ed.mouse.click(*pos(54,34)); c=st(); ed.keyboard.press('Control+z'); ed.mouse.move(*pos(54,34)); ed.keyboard.press('r'); d=st(); ed.keyboard.press('Delete'); e=st(); ed.mouse.move(*pos(50,8)); ed.mouse.click(*pos(26,3)); g=st()
    check('put down, pick up, undo, turn, remove; not on a wall',a==[N+1,'kitchen,54,33,1'] and c[0]==N and d==[N+1,'kitchen,53,34,2'] and e[0]==N and g[0]==N,(a,c,d,e,g)); ed.screenshot(path='/tmp/furniture/editor.png')
    r=ed.evaluate("""()=>{ const code=exportCode(), js=exportJSON(), n=JSON.stringify(S.furn), M={}; new Function('MAPS',code)(M); const o={ code:JSON.stringify(M.hollow.furniture)===n }; for(const [k,t] of [['c2',code],['j2',js]]){ $('#i-text').value=t; $('#i-go').click(); o[k]=JSON.stringify(S.furn)===n; } load(GAME_MAPS.canyons.layout,{...GAME_MAPS.canyons,key:'canyons'}); o.hyp=/wallHypha:false/.test(exportCode()); return o; }""")
    check('export and import keep the furniture, and wallHypha on Kappa Canyons',all(r.values()),r)
    check('no errors',not errs,errs[:3]); b.close()
print('ALL OK' if ok else 'FAILED')
