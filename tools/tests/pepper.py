# Pepper the calf (Dec 2026, 09c-pet-tricks.js): he snorts for a moment between rounds of barking (calfVoice), and runs to his soldier out of a hive's
# acid zone or a grenade's circle (calfFlee), waits at a safe place when his soldier stands in it himself, 2D/3D pictures in /tmp/pepper, save and load. Must end with ALL OK.
import os
from playwright.sync_api import sync_playwright
os.makedirs('/tmp/pepper',exist_ok=True)
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
SETUP="""(a)=>{ const [list,id]=a; localStorage.removeItem('hc-view3d'); SKY3D.on=false; startMission((list==='R'?ROGUE_MISSIONS:MISSIONS).find(m=>m.id===id)); const G=__hc.G; G.skyHold=false; G.devPause=true; ui.mode='game'; ui.follow=false;
  for(const e of G.ents) if(e.kind==='unit'&&(e.faction==='swarm'||e.faction==='wild'||e.faction==='loyal')) e.dead=true; G.triggers.length=0; G.swarm.cfg.waves=false; for(const e of G.ents) if(e.type==='hive'||e.kind==='building'&&e.faction==='swarm') e.dead=true;
  const m=G.map, s=G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.type==='trooper'); let best=null;
  for(let R=0;R<60&&!best;R++) for(let j=-R;j<=R&&!best;j++) for(let i=-R;i<=R;i++){ const x=Math.floor(s.x/TILE)+i,y=Math.floor(s.y/TILE)+j; let o=x>6&&y>6&&x<m.w-7&&y<m.h-7; if(o) for(let dy=-3;dy<=3&&o;dy++)for(let dx=-5;dx<=5;dx++) if(!walkableT(x+dx,y+dy)){ o=false; break; } if(o){ best={x:(x+.5)*TILE,y:(y+.5)*TILE}; break; } }
  for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps'&&e!==s){ e.away=1; e.x=best.x-5*TILE; e.y=best.y+2*TILE; e.order=null; e.home={x:e.x,y:e.y}; }
  s.x=best.x-3*TILE; s.y=best.y; s.order=null; s.formation=null; s.home={x:s.x,y:s.y}; const c=makeUnit('grazer','wild',best.x,best.y); c.home={x:c.x,y:c.y}; c.wait=99;
  window.heard=[]; if(!window._sfx){ window._sfx=SFX.play; SFX.play=function(n,...r){ heard.push(n); return _sfx.call(SFX,n,...r); }; }
  window._s=s; window._c=c; window._b=best; window.peace=true; window.run=(t,f)=>{ for(let i=0;i<t*30;i++){ if(window.peace){ G.swarm.nextWave=G.time+999; for(const e of G.ents) if(e.faction==='swarm') e.dead=true; } window._in=true; __hc.update(1/30); window._in=false; if(G.barks.some(b=>b.u.calf)) window._bub=true; if(f&&f(i)===false) return i/30; } return t; };
  if(!window._mk){ window._mk=makeUnit; makeUnit=function(t,f,...r){ const u=_mk(t,f,...r); if(window.peace&&window._in&&f==='swarm') u.dead=true; return u; }; }   /* peace: the mission's own Brood never turns up while the clock runs */
  selectEntities([s],false); centerOn(best.x,best.y); computeFog(); return [best.x,best.y,s.hp]; }"""
CALF="""()=>{ _c.dead=true; const k=makeUnit('grazer','wild',_s.x+40,_s.y); Object.assign(k,{calf:true,named:CALF_NAME,sprite:'grazerwhite',mum:_c,dad:_c,r:5,met:true,tripAt:1e9,visitAt:1e9,pet:{by:_s}}); petTo(k,'romp'); window._k=k; _s.invuln=true; _s.quiet=true; _s.order={type:'hold'}; peace=false;
  window.only=(...a)=>{ G.swarm.nextWave=G.time+999; for(const e of G.ents) if(e.faction==='swarm'&&!a.includes(e)) e.dead=true; }; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400)
    start=lambda: (pg.evaluate(SETUP,['C','hold-kappa']),pg.evaluate(CALF),pg.wait_for_timeout(150))
    start()
    r=J(pg,"""()=>{ const d=makeUnit('drone','swarm',_s.x+8*TILE,_s.y), px=d.x, py=d.y; d.hp=d.maxHp=1e6; const L=[]; let n0=0; heard.length=0; run(50,()=>{ only(d); d.x=px; d.y=py; d.moving=true; d.order=null; d.target=null; for(;n0<heard.length;n0++) if(heard[n0]==='calfYap'||heard[n0]==='calfSnort') L.push([heard[n0]==='calfYap'?'y':'s',G.time]); });
      const R=[]; for(const [k,t] of L){ const q=R[R.length-1]; if(q&&q.k===k) q.b=t; else R.push({k,a:t,b:t}); } window._d=d; return R.map(q=>[q.k,+(q.b-q.a).toFixed(1),+q.a.toFixed(1)]); }""")
    y=[x for x in r if x[0]=='y']; s=[x for x in r[:-1] if x[0]=='s']; gaps=[b[2]-a[2] for a,b in zip(s,s[1:])]
    check('about 10 s of barking, a few seconds of snorting, barking again', len(s)>=3 and len(y)>=3 and all(x[1]<=10.2 for x in y) and all(1<=x[1]<=3.5 for x in s) and all(11<g<16 for g in gaps), r)
    # a picture of the snort, 2D and 3D
    for v3 in (False,True):
        J(pg,"()=>{ const on=%s; if(on!==!!V3.on) toggleView3D(); G.devReveal=true; computeFog(); centerOn(_k.x,_k.y); run(40,()=>{ only(_d); _d.moving=true; return !(calfHuffs(_k)&&G.time-(_k.snortAt??-9)<0.2&&G.time-_k.snortAt>0.12); }); for(let i=0;i<25;i++) render(performance.now()+i*16); }"%str(v3).lower())
        pg.screenshot(path='/tmp/pepper/snort%s.png'%('3d' if v3 else '2d')); check('snorting '+('3D' if v3 else '2D'), J(pg,"()=>calfHuffs(_k)"))
    J(pg,"()=>{ if(V3.on) toggleView3D(); }")
    # a hive
    start()
    hive="()=>{ const h=makeBuilding('hive','swarm',Math.floor(_b.x/TILE)+2,Math.floor(_b.y/TILE)-1,true); h.cfg={spawn:0}; h.hp=h.maxHp=1e7; for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps'&&e!==_s) e.dead=true; window._h=h; return [h.dead,hiveAcidOn(h),+(gapTo(_s,h)/TILE).toFixed(1)]; }"
    r=J(pg,hive); check('a hive with acid blood, the soldier outside its zone', r[1] and r[2]>3.5, r)
    r=J(pg,"""()=>{ _k.x=_h.x-(_h.size/2+0.8)*TILE; _k.y=_h.y; const hot=calfHot(_k.x,_k.y); let out=null; const T=G.time; heard.length=0; run(5,()=>{ only(_h); if(!calfHot(_k.x,_k.y)&&out==null) out=G.time-T; }); const home=dist(_k,_s)/TILE; let bad=0; run(60,()=>{ only(_h); if(calfHot(_k.x,_k.y)) bad+=1/30; }); return [hot,out,+home.toFixed(1),+bad.toFixed(1),!!_k.dread]; }""")
    check('in the acid zone he runs to his soldier, and keeps out of it afterwards', r[0] and r[1] is not None and r[1]<2 and r[2]<7.1 and r[3]<1.5, r)
    r=J(pg,"""()=>{ _k.dread=null; _k.x=_h.x; _k.y=_h.y+(_h.size/2+1)*TILE; const o=[]; let near=9; run(6,()=>{ only(_h); near=Math.min(near,dist(_k,_s)/TILE); }); return +near.toFixed(1); }"""); check('all the way to him', r<2.1, r)
    r=J(pg,"""()=>{ _s.x=_h.x-(_h.size/2+1.2)*TILE; _s.y=_h.y; _s.home={x:_s.x,y:_s.y}; _k.x=_s.x; _k.y=_s.y+20; run(3,()=>only(_h)); let bad=0; run(20,()=>{ only(_h); if(calfHot(_k.x,_k.y)) bad++; }); const w=[!!_k.dread,+(dist(_k,_s)/TILE).toFixed(1)]; saveGame(); loadGame(); G.devPause=true; _k=G.ents.find(e=>e.calf); _s=_k.pet.by; _h=G.ents.find(e=>e.type==='hive'&&!e.dead); const sv=!!_k.dread; _s.x-=4*TILE; _s.home={x:_s.x,y:_s.y}; _s.order={type:'hold'}; run(4,()=>only(_h)); return [bad,...w,sv,!!_k.dread]; }""")
    check('his soldier stands in the zone himself: he waits at a safe place nearby (also across a save), and is himself again when he comes out', r[0]==0 and r[1] and r[2]<7 and r[3] and not r[4], r)
    # a grenade
    for near in (False,True):
        start()
        r=J(pg,"""()=>{ const near=%s, k=_k; k.x=_s.x+(near?1:5)*TILE; k.y=_s.y; const gx=k.x+10, R=PERKS.trooper.radius*TILE, s={k:'grenade',sx:gx+200,sy:k.y,tx:gx,ty:k.y,t:0,dur:1.0,src:null,dmg:0,splash:R,faction:'osprey'}; G.shots.push(s); const g0=Math.hypot(k.x-gx,k.y-s.ty); let at=null; run(4,()=>{ only(); if(at==null&&s.t>=s.dur*0.95) at=Math.hypot(k.x-gx,k.y-s.ty); }); return [g0<R,at/R,+(dist(k,_s)/TILE).toFixed(1),!!k.dread]; }"""%str(near).lower())
        check('a grenade about to land on him: out of the blast in time, then with his soldier%s'%(' (who stands in it too)' if near else ''), r[0] and r[1]>1 and r[2]<7.1 and not r[3], r)
    check('no speech bubble over Pepper, not when he barks, snorts, flees or is petted', J(pg,"()=>{ petCounted(_s,_k,false); return !window._bub&&!G.barks.some(b=>b.u.calf); }"))
    check('no errors', not errs, errs[:4]); b.close()
print('ALL OK' if ok else 'SOMETHING FAILED')
