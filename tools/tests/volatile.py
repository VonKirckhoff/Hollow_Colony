# Fuel drums and gas bottles (Dec 2026, js/engine/10c-volatile.js, boom in _furniture.js): an order shoots one, nobody picks one by himself, it burns first,
# the blast hurts both sides but not through a wall, sets off its neighbour, frees its tiles; grenades, acid, fire and stray rounds; save/load, a new game,
# an old save; the pointer; 2D and 3D. Pictures in /tmp/volatile. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/volatile',exist_ok=True); errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text[:300]))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; SKY3D.on=false; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    # an open field of our own: drums at (10,8) 2x2, a drum at (13,9), gas at (10,14), a wall between (16,8) and a drum at (18,9)
    pg.evaluate("""()=>{ const rows=Array.from({length:26},(_,y)=>[...Array(36)].map((_,x)=>x===0||y===0||x===35||y===25?'#':(y>=5&&y<=12&&x===22)?'V':'.').join('')); rows[22]='#...P'+'.'.repeat(30)+'#';
      MAPS.vtest={name:'V',desc:'',layout:rows,furniture:[['drums',10,8,0],['drum',13,9,0],['gasrack',10,14,0],['drum',23,8,0],['drum',28,18,0],['crates',5,5,0],['firedrum',30,4,0]]};
      window.fresh=()=>{ const M=MISSIONS.find(m=>m.id==='hold-kappa'); window.VM=window.VM||{...M,id:'vtest',map:'vtest',landingZone:null,triggers:[],objectives:[],start:{salvage:0,camera:'P'},swarm:{hives:[]},dark:null}; startMission(VM); G.ents=G.ents.filter(e=>e.type==='volatile'); G.devReveal=true; computeFog(); G.over=null; };
      window.put=(t,f,x,y)=>{ const u=makeUnit(t,f,x*TILE,y*TILE); u.role='guard'; return u; }; window.run=(s,f)=>{ for(let i=0;i<s*30;i++){ G.over=null; update(1/30); if(f&&f()) return i/30; } return null; }; window.vol=k=>G.ents.find(e=>e.type==='volatile'&&!e.dead&&e.vk===k); }""")
    r=pg.evaluate("""()=>{ fresh(); const o={ n:G.ents.length, blocked:!walkableT(10,8)&&!walkableT(11,9)&&!walkableT(28,18), fm:G.map.fmask[8*G.map.w+10] };
      const near=put('trooper','corps',13.5,12), far=put('trooper','corps',13.5,16.5); put('drone','swarm',15.6,9.5).stunT=99; run(4); o.auto=vol('drum,28,18').hp===45; const t2=put('trooper','corps',28.5,15); run(3); o.auto2=vol('drum,28,18').hp===45; t2.dead=true;
      G.ents.filter(e=>e.faction==='swarm').forEach(e=>e.dead=true); G.blown.length||0; return o; }""")
    check('5 drums and racks as entities, tiles blocked, low cover',r['n']==5 and r['blocked'] and r['fm']==1,r); check('nobody shoots at a drum by himself',r['auto2'],r)
    r=pg.evaluate("""()=>{ fresh(); const g=put('gunner','corps',28.5,13.5), a=put('trooper','corps',29.6,18.5), z=put('brute','swarm',27.2,19), h0=z.hp; z.stunT=99; a.order={type:'hold'}; const o={}, d=vol('drum,28,18'); G.sel=[g]; const wx=28.5*TILE, wy=18.5*TILE;
      ui.mouse.wx=wx; ui.mouse.wy=wy; o.cur=cursorKind(); smartCommand(wx,wy); o.order=g.order&&g.order.type; o.t=run(12,()=>{ z.x=27.2*TILE; z.y=19*TILE; if(d.hp<d.maxHp*VOLATILE.burnAt&&o.burn==null){ o.burn=d.hp; } return d.dead; }); o.fuse=d.fuse!=null; o.gone=G.map.furn.find(f=>f.k==='drum'&&f.x===28).gone; o.walk=walkableT(28,18); o.fm=G.map.fmask[18*G.map.w+28]; o.brute=h0-z.hp; o.own=a.hp/a.maxHp; o.ownDown=!!a.downed; o.blown=G.blown.length; o.fires=(G.fires||[]).length; run(1); o.ord=g.order&&g.order.type; return o; }""")
    check('right-click: the attack pointer, an attack order, it burns, it blows',r['cur'] in('attack','far') and r['order']=='attack' and r['t'] is not None and r['burn'],r)
    check('its tile is free, cover gone, fuel burns, the order is over',r['gone'] and r['walk'] and r['fm']==0 and r['blown']==1 and r['fires']>0 and r['ord']!='attack',r); check('the blast hurts the Brood and your own man',r['brute']>30 and (r['own']<0.6 or r['ownDown']),r)
    r=pg.evaluate("""()=>{ fresh(); const o={}, A=vol('drums,10,8'), B=vol('drum,13,9'), C=vol('gasrack,10,14'); damage(A,1000,{faction:'corps',dead:true}); o.fuse=A.fuse; o.not=!A.dead; o.a=run(3,()=>A.dead); o.b=run(3,()=>B.dead); o.c=run(2,()=>C.dead);
      fresh(); const w=put('trooper','corps',21.2,8.5), s=put('trooper','corps',24.6,8.5), D=vol('drum,23,8'); damage(D,999,null); run(2,()=>D.dead); o.wall=w.hp===w.maxHp; o.open=s.hp<s.maxHp||!!s.downed;
      fresh(); const E=vol('drum,28,18'); G.shots.push({k:'grenade',sx:0,sy:0,tx:E.x+20,ty:E.y,t:0,dur:0.1,src:null,dmg:55,splash:1.5*TILE,faction:'corps'}); o.nade=run(3,()=>E.dead);
      fresh(); const F=vol('gasrack,10,14'); for(let i=0;i<3;i++) G.shots.push({k:'acid',sx:0,sy:0,tx:F.x,ty:F.y,t:0,dur:0.1,src:null,dmg:12,splash:0.8*TILE,faction:'swarm'}); run(0.3); o.acid=F.hp<F.maxHp; o.burnout=run(8,()=>F.dead);
      fresh(); const H=vol('drum,28,18'); groundFire(H.x+18,H.y,{faction:'corps',dead:true}); run(1); o.fire=H.hp<H.maxHp;
      fresh(); const I=vol('drum,28,18'), t=put('brute','swarm',29.7,18.5), u=put('gunner','corps',28.5,14); t.hp=t.maxHp=1e5; u.quiet=false; const rr=VOLATILE.stray; run(12,()=>{ t.x=29.7*TILE; t.y=18.5*TILE; t.stunT=1; return I.dead||I.hp<I.maxHp; }); o.stray=I.dead||I.hp<I.maxHp; return o; }""")
    check('a short fuse, then the neighbour goes up; the rack out of reach stays',r['not'] and r['fuse'] and r['a'] is not None and r['b'] is not None and r['c'] is None,r); check('no blast through a wall',r['wall'] and r['open'],r)
    check('grenade, acid (it burns out by itself), burning ground and a stray round set one off',r['nade'] is not None and r['acid'] and r['burnout'] is not None and r['fire'] and r['stray'],r)
    # a real mission: save, load, new game, an old save without them
    r=pg.evaluate("""()=>{ const o={}, M=MISSIONS.find(m=>m.id==='hollow-colony'); startMission(M); const n=()=>G.ents.filter(e=>e.type==='volatile'&&!e.dead).length, B=G.map.furn.filter(f=>FURNITURE[f.k].boom), f=B[0], g=B[B.length-1]; o.n0=n(); o.all=B.length; volBlow(G.ents.find(e=>e.vk===volKey(f))); G.ents.find(e=>e.vk===volKey(g)).hp-=9; update(1/30); saveGame(); startMission(M); o.fresh=n()===o.all&&!f.gone&&!walkableT(...f.tiles[0]); loadGame(); o.load=n()===o.all-1&&f.gone&&walkableT(...f.tiles[0])&&G.map.fmask[f.y*G.map.w+f.x]===0; o.hp=G.ents.find(e=>e.vk===volKey(g)).hp===G.ents.find(e=>e.vk===volKey(g)).maxHp-9;
      const s=JSON.parse(localStorage.getItem(SAVE_KEY)); s.ents=s.ents.filter(e=>e.type!=='volatile'); delete s.G.blown; s.G.block.d=s.G.block.d.map(v=>v===2?0:v); localStorage.setItem(SAVE_KEY,JSON.stringify(s)); loadGame(); const c=G.map.furn.find(f=>f.k==='container'); o.old=n()===o.all&&!walkableT(...c.tiles[0]); localStorage.removeItem(SAVE_KEY); return o; }""")
    check('save, load, a new game and an old save',r['n0']==r['all'] and r['fresh'] and r['load'] and r['hp'] and r['old'],r)
    # playing the Mycelium
    r=pg.evaluate("""()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-lights')); const e=G.ents.find(q=>q.type==='volatile'), u=makeUnit('spitter','swarm',e.x+3*TILE,e.y); run(2); u.x=e.x+3*TILE; u.y=e.y; G.sel=[u]; G.devReveal=true; computeFog(); swarmRight(e.x,e.y); const o={ ord:u.order&&u.order.type, t:u.target===e }; let i=0; for(;i<30*25&&!e.dead;i++) update(1/30); o.dead=e.dead; return o; }""")
    check('the Mycelium\'s player can have a Spitter set one off',r['ord']=='attack' and r['dead'],r)
    # looks
    look="([x,y,d])=>{ ui.follow=false; G.camT=null; if(typeof V3!=='undefined'&&V3.on){ VIEW3D.dist=d; VIEW3D.pitch=46; } centerOn(x*TILE,y*TILE); }"
    pg.evaluate("()=>{ fresh(); G.paused=false; put('trooper','corps',18,16); ui.mode='game'; document.getElementById('s-end').hidden=true; }"); pg.evaluate(look,[14,10,9]); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/volatile/2d-before.png')
    pg.evaluate("()=>{ volHit(vol('drums,10,8'),999,null); }")
    for i in range(5): pg.wait_for_timeout(220); pg.screenshot(path=f'/tmp/volatile/2d-{i}.png')
    pg.evaluate("()=>{ fresh(); put('trooper','corps',18,16); }"); pg.keyboard.press('F3'); pg.wait_for_timeout(2500)
    for q in range(10): pg.evaluate(look,[12,11,9]); pg.wait_for_timeout(400)
    pg.screenshot(path='/tmp/volatile/3d-before.png')
    r=pg.evaluate("""()=>{ const q=V3.kit.furn.find(q=>q.f.k==='drums'), e=vol('drums,10,8'), o={ own:!!q.sh&&q.sh.visible&&q.sh.children.length>3, pick:!!V3.objs.get(e) }; return o; }"""); check('3D: its own model, and something to click on',r['own'] and r['pick'],r)
    pg.evaluate("()=>{ volHit(vol('drums,10,8'),999,null); }")
    for i in range(4): pg.wait_for_timeout(350); pg.screenshot(path=f'/tmp/volatile/3d-{i}.png')
    pg.wait_for_timeout(3000); r=pg.evaluate("()=>{ const q=V3.kit.furn.find(q=>q.f.k==='drums'), c=V3.kit.furn.find(q=>q.f.k==='gasrack'); return [q.sh.visible,q.g.visible,c.sh.visible]; }"); check('3D: gone after the blast, the others stay',r==[False,False,True],r); pg.screenshot(path='/tmp/volatile/3d-after.png')
    check('no errors',not errs,errs[:3]); b.close()
print('ALL OK' if ok else 'FAILED')
