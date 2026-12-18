# Moving and dismantling Barricades (Dec 2026): U folds one up, the Engineer carries it (2D and 3D), D sets it down again for free with its
# damage; G takes it apart for half its cost times its health, Shift + click gives him a row; no right-click pick-up; no loss on the end screen;
# an interrupted job leaves it standing; not the loyal Corps' ones; save/load. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
SETUP='''(o)=>{ diffCap=()=>null; SKY3D.on=false; const L=[...MISSIONS,...SWARM_MISSIONS,...ROGUE_MISSIONS].find(m=>m.id===o); startMission(L); if(ui.mode==='pause') pause(false); const G=__hc.G; G.skyHold=0;
  window.calm=()=>{ for(const e of G.ents) if(e.faction!=='corps'&&e.kind==='unit') e.dead=true; G.salvage=Math.floor(G.salvage); };
  window.step=s=>{ for(let i=0;i<s*30;i++){ calm(); __hc.update(1/30); } };
  window.until=(f,s)=>{ for(let i=0;i<s*30&&!f();i++){ calm(); __hc.update(1/30); } return !!f(); };
  calm(); for(const e of G.ents) if(e.kind==='unit') e.dead=true; for(const e of G.ents) if(e.type==='barricade'||e.type==='relay') { e.dead=true; setBlock(e,0); }
  G.seen.fill(1); let c=null; for(let r=0;r<30&&!c;r++) for(let y=8;y<G.map.h-8&&!c;y++) for(let x=8;x<G.map.w-8&&!c;x++){ let f=true; for(let j=-3;j<=3&&f;j++) for(let i=-5;i<=5&&f;i++) if(!walkableT(x+i,y+j)) f=false; if(f) c={x,y}; }
  window.C=c; window.bar=(dx,dy,f)=>makeBuilding('barricade',f||'corps',c.x+dx,c.y+dy,true); window.man=(dx,dy,t)=>makeUnit(t||'engineer','corps',(c.x+dx+.5)*TILE,(c.y+dy+.5)*TILE);
  window.key=k=>window.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
  window.clickAt=(dx,dy,opt)=>{ const r=cv.getBoundingClientRect(), wx=(c.x+dx+.5)*TILE, wy=(c.y+dy+.5)*TILE, z=zoom2(); centerOn(c.x*TILE,c.y*TILE); const X=(wx-G.cam.x)*z+r.left, Y=(wy-G.cam.y)*z+r.top;
    ui.mouse.wx=wx; ui.mouse.wy=wy; cv.setPointerCapture=()=>{}; for(const t of ['pointerdown','pointerup']) cv.dispatchEvent(new PointerEvent(t,{clientX:X,clientY:Y,button:0,buttons:1,pointerType:'mouse',bubbles:true,...(opt||{})})); };
  window.sel=u=>{ selectEntities([].concat(u),false); renderCmdCard(); }; window.btn=k=>CMDS.find(b=>b.key===k);
  window.makeG=()=>__hc.G; return c; }'''
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; localStorage.removeItem('hc-view3d'); ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; }"); pg.wait_for_timeout(400)
    pg.keyboard.press('Enter'); J=pg.evaluate
    check('a free field', J(SETUP,'hold-kappa'))
    # ---- pick up and set down
    r=J("""()=>{ const G=__hc.G, e=window.e1=man(-3,0), w=window.b1=bar(0,0); sel(e); const u0=btn('U'), g0=btn('G'); b1.hp=b1.maxHp*0.5;
      const out={u:!!u0&&!u0.off,g:!!g0&&!g0.off,d0:!!btn('D')}; smartCommand(b1.x,b1.y+2); out.right=e.order&&e.order.type; e.order=null; b1.hp=b1.maxHp; smartCommand(b1.x,b1.y+2); out.right2=e.order&&e.order.type; e.order=null; e.path=null; b1.hp=b1.maxHp*0.5;
      key('u'); out.pick=ui.picking; clickAt(0,0); out.order=e.order&&e.order.type; return out; }""")
    check('U and G on the card, no D without a load', r['u'] and r['g'] and not r['d0'], r)
    check('right-click: damaged = repair, whole = just a move, never packed', r['right']=='repair' and r['right2']=='move', r)
    check('U + click: he goes to fold it up', r['pick']=='pack' and r['order']=='pack', r)
    r=J("""()=>{ const G=__hc.G, e=e1; const lost=G.stats.assets||0, got=until(()=>e.carry,15); sel(e); return { got, t:e.carry&&e.carry.type, hp:e.carry&&e.carry.hp, half:b1.maxHp*0.5, free:walkableT(C.x,C.y), gone:b1.dead, lost:(G.stats.assets||0)-lost, d:btn('D')&&btn('D').tip, u:!!btn('U'), slow:speedOf(e)/e.def.speed, build:!!btn('B') }; }""")
    check('folded up: carried with its damage, the tile is free, no loss counted', r['got'] and r['t']=='barricade' and abs(r['hp']-r['half'])<8 and r['free'] and r['gone'] and r['lost']==0, r)
    check('he walks slower, D says Deploy Barricade, no U with full hands, still builds', abs(r['slow']-0.6)<0.01 and 'Deploy Barricade' in r['d'] and not r['u'] and r['build'], r)
    pg.wait_for_timeout(250); pg.screenshot(path='/tmp/bar_2d.png')
    r=J("""()=>{ const G=__hc.G, e=e1, s0=Math.floor(G.salvage), n0=buildsSpent('barricade'); key('d'); const pl=ui.placing&&ui.placing.type+ui.placing.deploy; clickAt(3,1);
      const oh=e.order&&e.order.deploy; const hp=e.carry.hp; let first=null; const got=until(()=>{ const x=G.ents.find(x=>!x.dead&&x.type==='barricade'&&x.built); if(x&&first==null) first=x.hp; return x; },20); const x=G.ents.find(x=>!x.dead&&x.type==='barricade');
      return { pl, oh, got, at:x&&[x.tx-C.x,x.ty-C.y], hp, first, max:x&&x.maxHp, carry:e.carry, cost:s0-Math.floor(G.salvage), n:buildsSpent('barricade')-n0, blocked:!walkableT(C.x+3,C.y+1) }; }""")
    check('D + click: it stands there, free, not a new build, damage kept', r['got'] and r['at']==[3,1] and r['cost']<=0 and r['n']==0 and not r['carry'] and r['blocked'] and r['first']<r['max']*0.6, r)
    # ---- dismantle
    r=J("""()=>{ const G=__hc.G, e=e1; for(const x of G.ents) if(x.type==='barricade'&&!x.dead){ x.dead=true; setBlock(x,0); } e.order=null; e.x=(C.x-2.5)*TILE; e.y=(C.y+.5)*TILE; const w=bar(0,0), lost=G.stats.assets||0; sel(e); G.salvage=100; key('g'); const pick=ui.picking; clickAt(0,0); const o=e.order&&e.order.type, off=ui.picking;
      let s=0; until(()=>w.dead,15); s=G.salvage; const h=bar(1,1); h.hp=h.maxHp*0.5; G.salvage=100; dismantleOrder([e],h,false); until(()=>h.dead,15); return { pick, o, off, full:s, half:G.salvage, lost:(G.stats.assets||0)-lost, free:walkableT(C.x,C.y)&&walkableT(C.x+1,C.y+1) }; }""")
    check('G + click: taken apart, 15 back, 7 at half health, no loss counted', r['pick']=='dismantle' and r['o']=='dismantle' and r['off'] is None and r['full']==115 and r['half']==107 and r['lost']==0 and r['free'], r)
    r=J("""()=>{ const G=__hc.G, e=e1, e2=window.e2=man(4,-2), row=[-1,0,1,2].map(i=>bar(i,1)); G.salvage=100; sel([e,e2]); key('g'); for(const i of [-1,0,1,2]) clickAt(i,1,{shiftKey:true}); clickAt(2,1,{shiftKey:true}); const pick=ui.picking, q=[e,e2].map(u=>(u.order&&u.order.type==='dismantle'?1:0)+(u.disQ||[]).length);
      key('Escape'); until(()=>row.every(x=>x.dead),40); step(0.2); return { pick, after:ui.picking, q, all:row.every(x=>x.dead), s:G.salvage, idle:!e.order||e.order.type!=='dismantle' }; }""")
    check('Shift: a row shared by two Engineers, none twice, 60 back', r['pick']=='dismantle' and r['after'] is None and r['q']==[2,2] and r['all'] and r['s']==160, r)
    r=J("""()=>{ const G=__hc.G, e=e1, w=window.b2=bar(0,0); e2.dead=true; sel(e); dismantleOrder([e],w,false); until(()=>w.packing>0.4,15); const p=w.packing; sel(e); cmdStop(); step(1); const a={p,left:w.packing,alive:!w.dead};
      G.salvage=100; e.order={type:'build',btype:'barricade',tx:C.x+4,ty:C.y+2}; packSentry(w); a.refund=G.salvage; until(()=>e.carry,15); a.carry=e.carry&&e.carry.type; const w2=window.b3=bar(1,0); dismantleOrder([e],w2,false); until(()=>w2.dead,15); a.both=w2.dead&&!!e.carry; return a; }""")
    check('called away: it stands as it was; a build he drops is paid back; he dismantles with a load on his back', r['p']>0.4 and not r['left'] and r['alive'] and r['refund']==130 and r['carry']=='barricade' and r['both'], r)
    r=J("""()=>{ const G=__hc.G, l=bar(2,2,'loyal'); const a=[packableAt(l.x,l.y),dismantlableAt(l.x,l.y)]; l.dead=true; setBlock(l,0); const s=makeBuilding('sentry','corps',C.x+2,C.y-2,true); const r=[dismantlableAt(s.x,s.y),packableAt(s.x,s.y)===s]; const f=man(1,-2); packSentry.call(null,s); sel([e1,f]); packSentry(s); until(()=>f.carry,15); sel([e1,f]);
      const ds=CMDS.filter(b=>b.key==='D').map(b=>b.tip.split('|')[0]); key('d'); const p1=ui.placing.type; renderCmdCard(); key('d'); const p2=ui.placing.type; key('Escape'); window.f1=f; return { a, r, ds, p1, p2, sc:document.querySelector('#cmdcard').scrollHeight-document.querySelector('#cmdcard').clientHeight }; }""")
    check('not the loyal Corps\' Barricades; a Sentry Gun cannot be dismantled', r['a']==[None,None] and r['r'][0] is None and r['r'][1], r)
    check('both loads: two D buttons, D again switches', r['ds']==['Deploy Sentry Gun','Deploy Barricade'] and r['p1']=='sentry' and r['p2']=='barricade', r)
    r=J("""()=>{ const w=bar(3,0), w2=bar(4,0); dismantleOrder([e1],w,false); dismantleOrder([e1],w2,true); const s=saveGame(); goMenu('menu'); const l=loadGame(); const G=__hc.G, e=G.ents.find(x=>x.id===e1.id); window.e1=e; window.f1=G.ents.find(x=>x.id===f1.id); G.skyHold=0; const c=e.carry&&e.carry.type; step2=0; for(let i=0;i<30*25&&G.ents.some(x=>x.type==='barricade'&&!x.dead);i++){ for(const x of G.ents) if(x.faction!=='corps'&&x.kind==='unit') x.dead=true; __hc.update(1/30); } return { s, l, c, left:G.ents.filter(x=>x.type==='barricade'&&!x.dead).length }; }""")
    check('save/load: the load and the list survive', r['s'] and r['l'] and r['c']=='barricade' and r['left']==0, r)
    # ---- 3D
    J("()=>{ const G=__hc.G; G.paused=false; G.devPause=true; e1.order=null; f1.order=null; e1.x=(C.x-1)*TILE; e1.y=(C.y+.5)*TILE; f1.x=(C.x+1)*TILE; f1.y=(C.y+.5)*TILE; const w=makeBuilding('barricade','corps',C.x+3,C.y,true); w.packing=0.5; w.packAt=1e9; window.b4=w; toggleView3D(); VIEW3D.dist=7; selectEntities([e1],false); centerOn(C.x*TILE,(C.y+1)*TILE); }")
    pg.wait_for_timeout(3500); J("()=>{ for(const u of [e1,f1]){ const g=V3.objs.get(u); if(g) g.userData.want=Math.PI*0.8; } }"); pg.wait_for_timeout(2500)
    r=J("()=>{ const a=V3.objs.get(e1), f=V3.objs.get(f1), w=V3.objs.get(b4); return [a&&a.userData.loadT, f&&f.userData.loadT, w&&w.scale.y]; }"); check('3D: the load on his back, the Barricade sinks', r[0]=='barricade' and r[1]=='sentry' and 0.6<r[2]<0.7, r)
    pg.screenshot(path='/tmp/bar_3d.png')
    J("()=>{ e1.carry=null; }"); pg.wait_for_timeout(1500); check('3D: gone once set down', J("()=>{ const U=V3.objs.get(e1).userData; return !U.load&&!U.loadT; }"))
    # ---- Boot Camp teaches both
    J("()=>{ if(V3.on) toggleView3D(); startMission(TRAINING.corps); }"); pg.wait_for_timeout(500)
    r=J("""()=>{ const G=__hc.G, out={}; const step=(s,f)=>{ for(let i=0;i<s*30&&!(f&&f());i++) __hc.update(1/30); }; const obj=()=>G.objectives.find(o=>o.id==='tut').text;
      const next=()=>{ if(G.vars.cardOpen) tutConfirm(); }; for(let k=0;k<400&&!/Pack up a Barricade/.test(obj());k++){ next(); G.vars.skip=true; step(0.5,()=>/Pack up a Barricade/.test(obj())); } G.vars.skip=false; out.o1=obj(); next(); step(0.5);
      const eng=tut.corpsUnits().find(u=>u.def.builder), b=tut.built('barricade')[0]; out.placed=!!b; eng.order=null; selectEntities([eng],false); renderCmdCard(); tutApplyHighlight(); out.lit=!!document.querySelector('.cmd.tut-hl[data-key="U"]');
      packSentry(b); step(20,()=>eng.carry); out.carry=!!eng.carry; out.still=/Pack up a Barricade/.test(obj()); startPlacing('barricade',true); const t=freeTilesNear(Math.floor(eng.x/TILE)+2,Math.floor(eng.y/TILE),9).find(p=>canPlace('barricade',p.x,p.y)); ui.mouse.wx=(t.x+.5)*TILE; ui.mouse.wy=(t.y+.5)*TILE; tryPlace(false);
      for(let k=0;k<60&&!/Dismantle/.test(obj());k++){ step(0.5); next(); } out.o2=obj(); next(); step(0.5); dismantleOrder([eng],tut.built('barricade')[0],false); for(let k=0;k<60&&/Dismantle/.test(obj());k++){ step(0.5); next(); } out.o3=obj(); return out; }""")
    check('Boot Camp: move and dismantle steps, one set down if none stands', 'Pack up a Barricade' in r['o1'] and r['placed'] and r['lit'] and r['carry'] and r['still'] and 'Dismantle' in r['o2'] and 'rally' in r['o3'], r)
    check('no page errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'SOME FAILED')
