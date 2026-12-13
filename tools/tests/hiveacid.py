# A hive's acid (Dec 2026, HIVE_ACID in 12-brood-director.js): one zone of HIVE_ACID.zone tiles round a hive.
# Acid blood: a hit spatters acid on soldiers in the zone on the shooter's side, stronger right against the hive.
# The pulse: soldiers in the zone a while -> the hive squeezes, then a ring hits everyone in the zone. Outside the zone: always safe.
# Damage x DIFFICULTY.acid; off when you play the Mycelium; the Pyro gets it too; 2D and 3D draw the rim and the squeeze.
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
    # the pulse: hits everyone in the zone (also the far side), never outside; the hive squeezes first
    r=J(pg,"""()=>{ const h=_h, G=__hc.G; h.pulse=null; h.pulseAt=0; h.acidIn=0;
      const inA=put('pyro',1.5), inB=makeUnit('medic','corps',h.x-h.size*TILE/2-1*TILE,h.y), out=put('trooper',HIVE_ACID.zone+0.4); inB.hp=inB.maxHp=1e5; inB.order={type:'hold'}; inB.quiet=true;
      const a=[inA,inB,out].map(u=>u.hp); let sq=1, t=0, started=null;
      for(let i=0;i<30*4;i++){ step(); t+=1/30; sq=Math.min(sq,hiveSqueeze(h)); if(h.pulse&&started==null) started=+t.toFixed(2); }
      const d=[inA,inB,out].map((u,i)=>+(a[i]-u.hp).toFixed(2)); [inA,inB,out].forEach(u=>u.dead=true); return [d, started, +sq.toFixed(3), HIVE_ACID.pulse]; }""")
    d=r[0]
    check('the pulse starts after HIVE_ACID.delay s in the zone', r[1] is not None and abs(r[1]-2)<0.2, r)
    check('the hive squeezes before the pulse', r[2]<0.95, r)
    check('the pulse hits everyone in the zone, the Pyro too (guards off: only acid)', 7.9<=d[0]<20 and 7.9<=d[1]<20, r)
    check('the pulse never reaches outside the zone', d[2]==0, r)
    # nobody in the zone: no pulse
    r=J(pg,"""()=>{ const h=_h; h.pulse=null; h.pulseAt=0; h.acidIn=0; const out=put('trooper',HIVE_ACID.zone+0.4); for(let i=0;i<30*12;i++) step(); const r=[!!h.pulse, out.hp===out.maxHp]; out.dead=true; return r; }""")
    check('a squad at range never sets off a pulse', r==[False,True], r)
    # 2D picture: rim drawn, squeeze shows
    J(pg,"()=>{ const G=__hc.G, h=_h; const u=put('trooper',1); h.pulse={t:0.6,hit:true}; G.speed=0; G.devReveal=true; computeFog(); ui.follow=false; G.following=false; centerOn(h.x,h.y); }")
    pg.wait_for_timeout(300); pg.screenshot(path='/home/claude/shots/hiveacid-2d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(900)
    r=J(pg,"()=>{ const h=_h; h.pulse={t:0.6,hit:true}; render(performance.now()); const g=V3.objs.get(h); return g?[+g.scale.x.toFixed(3), +g.scale.y.toFixed(3)]:null; }")
    check('3D: the hive squeezes too', r and r[0]<0.97 and r[1]>1.0, r)
    J(pg,"()=>{ const h=_h; h.pulse={t:0.95,hit:true}; render(performance.now()); }"); pg.wait_for_timeout(200)
    pg.screenshot(path='/home/claude/shots/hiveacid-3d.png'); pg.keyboard.press('F3'); pg.wait_for_timeout(300)
    # difficulty: Hard hits harder than Easy
    def pulse_on(diff):
        pg.evaluate(SETUP,diff)
        return J(pg,"""()=>{ const h=_h; const u=put('trooper',1); h.pulseAt=0; return lost(u,()=>{ for(let i=0;i<30*3.5;i++) step(); }); }""")
    e,hd=pulse_on('easy'),pulse_on('hard')
    check('difficulty: Hard acid is stronger than Easy (0.7 / 1.3)', e>0 and abs(hd/e-1.3/0.7)<0.05, [e,hd])
    # playing the Mycelium: no acid on the AI Corps
    r=J(pg,"""()=>{ const m=SWARM_MISSIONS.find(m=>m.id&&!m.training&&m.start&&m.start.hives); startMission(m); const G=__hc.G, h=hives()[0]; if(!h) return ['no hive',m.id];
      const u=makeUnit('trooper','corps',h.x+h.size*TILE/2+0.5*TILE,h.y); u.hp=u.maxHp=1e5; const a=u.hp; damage(h,10,u); return [G.side, hiveAcidOn(h), a-u.hp]; }""")
    check('playing the Mycelium: hives have no acid', r[0]=='swarm' and r[1]==False and r[2]==0, r)
    check('no page errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
