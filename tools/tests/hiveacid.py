# A hive's acid blood (Dec 2026, HIVE_ACID/WOUNDS in 12-brood-director.js): a hit spatters acid on soldiers within HIVE_ACID.zone tiles
# of the hive's edge on the shooter's side, stronger close; farther off always safe. Drops fly (fx acidDrop) and land as splats (G.acidSplats),
# a hit soldier smokes and burns (u.eatT), the hive tears open at WOUNDS' marks and bleeds more. No rim, no pulse. x DIFFICULTY.acid;
# off when you play the Mycelium; the Pyro gets it too; 2D and 3D draw it.
from playwright.sync_api import sync_playwright
import os
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
os.makedirs('/home/claude/shots',exist_ok=True)
SETUP="""(diff)=>{ localStorage.removeItem('hc-view3d'); ui.diff=diff; startMission(MISSIONS.find(m=>m.id==='burn-the-brood'));
  const G=__hc.G; G.swarm.cfg.guardMax=0; G.swarm.cfg.waves=null; HIVE_DEFENCE.aggro=0; HIVE_DEFENCE.brood=0; HIVE_DEFENCE.help=0;
  for(const e of G.ents) if(e.kind==='unit'&&(e.faction==='swarm'||e.faction==='corps')) e.dead=true;
  for(const h of hives()) h.hp=h.maxHp=1e6; const h=hives()[0]; window._h=h;
  window.put=(type,gap)=>{ const u=makeUnit(type,'corps',h.x+h.size*TILE/2+gap*TILE,h.y); u.hp=u.maxHp=1e5; u.order={type:'hold'}; u.stance='hold'; u.quiet=true; u.target=null; return u; };
  window.step=()=>{ __hc.update(1/30); for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; };   /* no brood in the way: only the acid hurts */
  window.lost=(u,f)=>{ const a=u.hp; f(); return +(a-u.hp).toFixed(2); };
  return [G.side, G.diffKey]; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{}"); r=pg.evaluate(SETUP,'normal'); check('a Corps mission on Normal', r==['corps','normal'], r)
    # acid blood: a far shooter is safe, a close one on the shooter's side gets it, one on the far side does not
    r=J(pg,"""()=>{ const h=_h, far=put('trooper',HIVE_ACID.zone+0.6), near=put('gunner',0.3), rim=put('engineer',HIVE_ACID.zone-0.3);
      const back=makeUnit('trooper','corps',h.x-h.size*TILE/2-0.5*TILE,h.y); back.hp=back.maxHp=1e5; back.order={type:'hold'}; back.quiet=true;
      const a=[far,near,rim,back].map(u=>u.hp); damage(h,10,far); const d=[far,near,rim,back].map((u,i)=>+(a[i]-u.hp).toFixed(2));
      const a2=near.hp; damage(h,10,far); const again=+(a2-near.hp).toFixed(2);
      G.time+=1; const a3=near.hp; damage(h,10,near); const self=+(a3-near.hp).toFixed(2);
      [far,near,rim,back].forEach(u=>u.dead=true); return [d, again, self, HIVE_ACID.spat]; }""")
    d=r[0]
    check('acid blood: the far shooter outside the zone is safe', d[0]==0, r)
    check('acid blood: soldiers in the zone on his side get it, stronger close to the hive', d[1]>d[2]>0, r)
    check('acid blood: a soldier on the hive\'s far side gets nothing', d[3]==0, r)
    check('acid blood: at most once per HIVE_ACID.every s', r[1]==0, r)
    check('acid blood: a close shooter gets his own spatter', r[2]>0, r)
    # the look: drops in the air, splats after they land, the soldier smokes; the wounds open with the hive's health and thicken the spray
    r=J(pg,"""()=>{ const h=_h, G=__hc.G; G.fx=G.fx.filter(f=>f.k!=='acidDrop'); G.acidSplats=[]; h.sprayAt=0; const u=put('pyro',1);
      h.hp=h.maxHp; damage(h,1,u); const d0=G.fx.filter(f=>f.k==='acidDrop'), far=Math.max(...d0.map(f=>gapTo({x:f.tx,y:f.ty},h)/TILE));
      const eat=u.eatT>0; for(let i=0;i<30;i++) step(); const landed=G.acidSplats.filter(s=>G.time>=s.at).length;
      const w0=hiveWounds(h).length; h.hp=h.maxHp*0.3; const w1=hiveWounds(h).length; G.fx=G.fx.filter(f=>f.k!=='acidDrop'); h.sprayAt=0; G.time+=1; damage(h,1,u); const d1=G.fx.filter(f=>f.k==='acidDrop').length;
      let drips=0; G.fx=G.fx.filter(f=>f.k!=='spark'); for(let i=0;i<60;i++){ step(); } drips=G.fx.filter(f=>f.k==='spark'&&f.air).length;
      u.dead=true; return [d0.length, +far.toFixed(2), eat, landed, w0, w1, d1, drips, HIVE_ACID.drops, HIVE_ACID.perWound]; }""")
    check('a hit throws HIVE_ACID.drops drops that never land past the zone', r[0]==r[8] and r[1]<=2.55, r)
    check('the soldier hit smokes and burns (eatT), the drops land as splats', r[2] and r[3]>=4, r)
    check('an unhurt hive has no wounds, at 30% three are open and the spray is thicker', r[4]==0 and r[5]==3 and r[6]==r[0]+3*r[9], r)
    check('open wounds drip', r[7]>=1, r)
    check('no rim and no pulse any more', J(pg,"()=>typeof drawHiveAcid==='undefined'&&typeof hiveAcidTick==='undefined'&&typeof hiveSqueeze==='undefined'"), '')
    # 2D picture: rim drawn, squeeze shows
    J(pg,"()=>{ const G=__hc.G, h=_h; h.hp=h.maxHp*0.2; const u=put('trooper',1); h.sprayAt=0; damage(h,1,u); for(let i=0;i<8;i++) __hc.update(1/30); G.speed=0; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; centerOn(h.x,h.y); }")
    pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/hiveacid-2d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(900)
    r=J(pg,"()=>{ const h=_h; render(performance.now()); const g=V3.objs.get(h), U=g&&g.userData; return U?U.wounds.filter(o=>o.g.visible).length:null; }")
    check('3D: the hive shows its open wounds', r==4, r)
    pg.screenshot(path='/home/claude/shots/hiveacid-3d.png'); pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    # difficulty: Hard hits harder than Easy
    def pulse_on(diff):
        pg.evaluate(SETUP,diff)
        return J(pg,"""()=>{ const h=_h; const u=put('trooper',1); return lost(u,()=>{ damage(h,1,u); }); }""")
    e,hd=pulse_on('easy'),pulse_on('hard')
    check('difficulty: Hard acid is stronger than Easy (0.7 / 1.3)', e>0 and abs(hd/e-1.3/0.7)<0.05, [e,hd])
    # playing the Mycelium: no acid on the AI Corps
    r=J(pg,"""()=>{ const m=SWARM_MISSIONS.find(m=>m.id&&!m.training&&m.start&&m.start.hives); startMission(m); const G=__hc.G, h=hives()[0]; if(!h) return ['no hive',m.id];
      const u=makeUnit('trooper','corps',h.x+h.size*TILE/2+0.5*TILE,h.y); u.hp=u.maxHp=1e5; const a=u.hp; damage(h,10,u); return [G.side, hiveAcidOn(h), a-u.hp]; }""")
    check('playing the Mycelium: hives have no acid', r[0]=='swarm' and r[1]==False and r[2]==0, r)
    check('no page errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
