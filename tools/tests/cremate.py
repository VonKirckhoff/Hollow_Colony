# Cremate (Dec 2026): your own Pyro never burns a body by himself, only on an order (K + click, or right-click a body with a Pyro selected,
# Shift for several in a row). Dust Landing opens it with Containment Order 1 when the Brood first takes one of ours home; Rogue Strain has none;
# the computer's Corps (playing the Mycelium) still burns bodies by itself; a flame near a body still burns it by accident; the order survives save/load.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
SETUP="""(id)=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id===id)); const G=__hc.G; G.skyHold=0; SQUAD.body.fetch=9999;
  for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true;
  const me=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'&&!e.dead); window._p0={x:me.x,y:me.y}; return [cremateOn(), G.side]; }"""
CLEAN="()=>{ for(const e of __hc.G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; }"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400)

    r=J(pg,SETUP.replace('(id)=>','()=>').replace('m.id===id',"m.id==='hold-kappa'"))
    check('Hold Kappa: Cremate is open from the start', r[0] and r[1]=='corps', r)
    r=J(pg,"""()=>{ const G=__hc.G, P=_p0; const py=makeUnit('pyro','corps',P.x,P.y); window._py=py;
      const sp=freeTilesNear(Math.floor(P.x/TILE)+1,Math.floor(P.y/TILE),1)[0]; makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; window._b=b;
      py.x=b.x-24; py.y=b.y; py.order=null; py.path=null;
      for(let i=0;i<30*5;i++){ __hc.update(1/30); } return [b.dead, +b.burn.toFixed(2)]; }""")
    check('an idle Pyro right next to a body does not burn it by himself', not r[0] and r[1]==0, r)
    r=J(pg,"""()=>{ const G=__hc.G; selectEntities([_py],false); renderCmdCard(); const k=CMDS.find(c=>c.key==='K'); return [!!k, k&&k.row]; }""")
    check('a Pyro selected: the Cremate button (K) is on the card', r[0], r)
    r=J(pg,"""()=>{ const G=__hc.G, b=_b; _py.x=b.x-6*TILE; _py.y=b.y; const fs=freeTilesNear(Math.floor(_py.x/TILE),Math.floor(_py.y/TILE),1)[0]; _py.x=(fs.x+.5)*TILE; _py.y=(fs.y+.5)*TILE;
      ui.shift=false; smartCommand(b.x,b.y-2); const o=_py.order&&_py.order.type; let t=0; for(;t<30*20&&!b.dead;t++) __hc.update(1/30);
      return [o, b.dead, +(t/30).toFixed(1), G.fx.some(f=>f.txt==='CREMATED'), _py.order]; }""")
    check('right-click a body with the Pyro selected: he walks there and cremates it', r[0]=='cremate' and r[1] and r[3] and r[4] is None, r)
    r=J(pg,"""()=>{ const G=__hc.G, P={x:_py.x,y:_py.y}, bs=[];
      for(const dx of [3,5]){ const sp=freeTilesNear(Math.floor(P.x/TILE)+dx,Math.floor(P.y/TILE),1)[0]; makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); bs.push(G.ents[G.ents.length-1]); }
      selectEntities([_py],false); renderCmdCard(); CMDS.find(c=>c.key==='K').act(); const picking=ui.picking;
      const seen=bodyAt(bs[0].x,bs[0].y)===bs[0];
      cremateOrder([_py],bs[0],false); cremateOrder([_py],bs[1],true); const q=(_py.cremQ||[]).length; ui.picking=null;
      let t=0; for(;t<30*30&&bs.some(b=>!b.dead);t++) __hc.update(1/30); return [picking, q, bs.map(b=>b.dead), +(t/30).toFixed(1), seen]; }""")
    check('K opens picking; Shift queues a second body; both burn one after the other', r[0]=='cremate' and r[1]==1 and all(r[2]) and r[4], r)
    r=J(pg,"""()=>{ const G=__hc.G, P={x:_py.x,y:_py.y}; const sp=freeTilesNear(Math.floor(P.x/TILE)+4,Math.floor(P.y/TILE),1)[0];
      makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; window._b2=b; cremateOrder([_py],b,false);
      saveGame(); return [_py.order.type, _py.order.target===b]; }""")
    pg.evaluate("()=>{ loadGame ? loadGame() : continueGame(); }"); pg.wait_for_timeout(300)
    r=J(pg,"""()=>{ const G=__hc.G, py=G.ents.find(e=>e.type==='pyro'&&e.order&&e.order.type==='cremate'); if(!py) return null; const b=py.order.target;
      let t=0; for(;t<30*20&&!b.dead;t++) __hc.update(1/30); return [b.kind, b.dead]; }""")
    check('save/load: the Cremate order and its body come back, and he finishes it', r and r[0]=='body' and r[1], r)
    r=J(pg,"""()=>{ const G=__hc.G, P={x:_py.x,y:_py.y}; _py.order=null; const sp=freeTilesNear(Math.floor(P.x/TILE)+2,Math.floor(P.y/TILE),1)[0];
      makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1];
      const d=makeUnit('drone','swarm',b.x,b.y); d.hp=d.maxHp=1; const py=G.ents.find(e=>e.type==='pyro'&&!e.dead); py.x=b.x-30; py.y=b.y; py.order=null; py.cd=0; fire(py,d); return [b.dead]; }""")
    check('by accident: a flame hitting an enemy next to a body still burns it', r[0], r)

    r=J(pg,SETUP.replace('(id)=>','()=>').replace('m.id===id',"m.id==='dust-landing'"))
    check('Dust Landing: no Cremate at the start', not r[0], r)
    r=J(pg,"""()=>{ const G=__hc.G, P=_p0; const py=makeUnit('pyro','corps',P.x,P.y); const sp=freeTilesNear(Math.floor(P.x/TILE)+3,Math.floor(P.y/TILE),1)[0];
      makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1]; window._db=b; window._dpy=py;
      selectEntities([py],false); renderCmdCard(); const k=!!CMDS.find(c=>c.key==='K'); smartCommand(b.x,b.y-2); const o=py.order&&py.order.type;
      for(let i=0;i<30*6;i++) __hc.update(1/30); return [k, o, b.dead]; }""")
    check('before the order: no K button, a right-click on a body is just a move, the body is not burnt', not r[0] and r[1]!='cremate' and not r[2], r)
    r=J(pg,"""()=>{ const G=__hc.G; G.stats.fed=(G.stats.fed||0)+1; for(let i=0;i<30*2;i++) __hc.update(1/30);
      const said=(G.log||[]).some?JSON.stringify(G.log||'').includes('Containment Order 1'):null; selectEntities([_dpy],false); renderCmdCard();
      return [!!G.cremateOrder, cremateOn(), !!CMDS.find(c=>c.key==='K'), document.body.textContent.includes('Containment Order 1')]; }""")
    check('the Brood takes one home: Containment Order 1, Cremate opens', r[0] and r[1] and r[2], r)

    r=J(pg,SETUP.replace('(id)=>','()=>').replace("startMission(MISSIONS.find(m=>m.id===id))","startMission(ROGUE_MISSIONS.find(m=>m.id==='rogue-osprey-down'))"))
    check('Rogue Strain: no Cremate', not r[0], r)
    r=J(pg,"""()=>{ const G=__hc.G, P=_p0; const py=makeUnit('pyro','corps',P.x,P.y); py.crew=true; selectEntities([py],false); renderCmdCard(); return [!!CMDS.find(c=>c.key==='K'), cremateOrder([py],null,false)]; }""")
    check('Rogue Strain: no K on a crew Pyro', not r[0] and not r[1], r)

    r=J(pg,"""()=>{ localStorage.removeItem('hc-view3d'); startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-waking')); const G=__hc.G; G.skyHold=0; SQUAD.body.fetch=9999;
      const py=G.ents.find(e=>e.type==='pyro'&&e.faction==='corps'&&!e.dead)||makeUnit('pyro','corps',20*TILE,20*TILE);
      for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true;
      const sp=freeTilesNear(Math.floor(py.x/TILE)+1,Math.floor(py.y/TILE),1)[0]; makeBody({x:(sp.x+.5)*TILE,y:(sp.y+.5)*TILE,def:UNITS.trooper,face:1}); const b=G.ents[G.ents.length-1];
      py.target=null; let t=0; for(;t<30*8&&!b.dead;t++){ for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit'&&!e.def.boss) e.dead=true; py.target=null; __hc.update(1/30); } return [G.side, b.dead]; }""")
    check('playing the Mycelium: the computer\'s Pyro still burns bodies by himself', r[0]=='swarm' and r[1], r)

    check('no page errors', not errs, errs[:3])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
