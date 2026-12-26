# The fourth round of animations (Dec 2026, 25c-animations4.js): moon physics (explosion without a smoke cloud, debris with a height
# and a trail, casings that tumble long and are gone on the ground, the dropship's dust ring), the Brute's charge and knock-back, the Spitter's drips and
# puddle, the Scuttler's leap, the Sentry Gun's heat and steam, scorched hypha, the Sporebag's spore cloud, a hive's death (veins, last
# heartbeat, withering wave), the Brood Shaft's bulge/cracks/puff, the Relay Tower's lamp and call, creeping tendrils, hitstop, camera
# shake setting, slow motion, promotion chevrons; 2D and 3D draw without errors. Must end with ALL OK.
# python3 anims4.py [screenshot-dir]
from playwright.sync_api import sync_playwright
import sys
errs=[]; ok=True; SHOT=sys.argv[1] if len(sys.argv)>1 else None
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1100,'height':760}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    def shot(name,cx,cy,w=380,h=280):
        if not SHOT: return
        J(pg,f"()=>{{ centerOn({cx},{cy}); render(performance.now()); }}"); pg.wait_for_timeout(120)
        c=J(pg,f"()=>{{ const v=V3&&V3.on; if(v){{ const p=v3Screen({cx},{cy},0); return [Math.round(p.x),Math.round(p.y)]; }} return [Math.round(({cx}-__hc.G.cam.x)*zoom2()),Math.round(({cy}-__hc.G.cam.y)*zoom2())]; }}")
        pg.screenshot(path=f'{SHOT}/{name}.png',clip={'x':max(0,c[0]-w//2),'y':max(0,c[1]-h//2),'width':w,'height':h})
    J(pg,"()=>{ startMission(MISSIONS.find(m=>m.id==='hold-kappa')); const G=__hc.G; G.devReveal=true; computeFog(); for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit') e.dead=true; const hq=G.ents.find(e=>e.type==='hq'); window.P0={x:hq.x+5*TILE,y:hq.y+3*TILE}; SKY3D.on=false; }")
    pg.wait_for_timeout(300)
    step=lambda n,dt=1/30: J(pg,f"()=>{{ for(let i=0;i<{n};i++) __hc.update({dt}); }}")

    # 1A explosion: no rising smoke, a low haze, debris with a height, a trail, landing later
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; nadeBlast(P0.x,P0.y,30); debrisBurst(P0.x,P0.y,14,['#8a7a6a','#5a4632']);
      const smoke=G.fx.filter(f=>f.k==='dust'&&f.lift).length, haze=G.fx.filter(f=>f.k==='haze').length, d=G.fx.filter(f=>f.k==='debris');
      for(let i=0;i<20;i++) __hc.update(1/30); const up=d.filter(f=>f.h>4).length, tr=d.filter(f=>f.tr&&f.tr.length>=9).length;
      for(let i=0;i<30*6;i++) __hc.update(1/30); const landed=d.every(f=>f.rest||f.t<=0);
      return [smoke,haze,d.length,up,tr,landed]; }""")
    check('1A explosion: no smoke, haze, debris flies (height + trail) and lands', r[0]==0 and r[1]>=2 and r[2]==14 and r[3]>=8 and r[4]>=8 and r[5], r)
    # 2B casings: low gravity, nothing left lying
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const g=makeUnit('gunner','corps',P0.x,P0.y); ejectCasing(g); const c=G.fx.find(f=>f.k==='casing'); let air=0;
      let low=0; for(let i=0;i<300;i++){ __hc.update(1/60); if(G.fx.includes(c)){ air++; low=Math.max(low,c.y-c.gy); } } g.dead=true; return [air/60, G.fx.some(f=>f.k==='casing'), low]; }""")
    check('2B casings tumble long (>0.9 s in the air) and are gone once they land', 0.9<r[0]<4.5 and not r[1] and r[2]<=3, r)
    # 3B dust ring at a landing
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const lz=G.ents.find(e=>e.def&&e.def.reinforce)||makeBuilding('lz','corps',Math.floor(P0.x/TILE)-6,Math.floor(P0.y/TILE)+2,true); centerOn(lz.x,lz.y); dustRing(lz.x,lz.y); const f=G.fx.find(f=>f.k==='dustring'); let n=0; ringPuffs(f,()=>n++); return [!!f, n]; }""")
    check('3B dropship dust ring', r[0] and r[1]>=60, r)

    # 4 Brute charge: speeds up, knocks soldiers flying, they lie dazed, get up
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; for(const e of G.ents) if(e.kind==='unit'&&Math.hypot(e.x-P0.x,e.y-P0.y)<12*TILE) e.dead=true; G.ents=G.ents.filter(e=>!e.dead); const t0=makeUnit('trooper','corps',P0.x,P0.y), t2=makeUnit('trooper','corps',P0.x+10,P0.y+12), br=makeUnit('brute','swarm',P0.x+4.2*TILE,P0.y);
      t0.hp=t0.maxHp=9999; t2.hp=t2.maxHp=9999; br.target=t0; let charged=false, hitAt=-1, flew=false, lay=false, t=null, x0=0, y0=0;
      for(let i=0;i<30*4;i++){ __hc.update(1/30); if(br.chargeOn) charged=true; if(!t){ t=[t0,t2].find(s=>s.knock)||null; if(t){ hitAt=i; x0=t.knock.x0; y0=t.knock.y0; } }
        if(t&&t.knock&&knockAir(t)>5) flew=true; if(t&&t.knock&&t.knock.k>=1&&knockLie(t)>=1) lay=true; if(hitAt>=0&&i>hitAt+60) break; }
      const moved=t?Math.hypot(t.x-x0,t.y-y0):0;
      for(let i=0;i<30*3;i++) __hc.update(1/30); const up=!!t&&!t.knock&&!(t.stunT>0);
      return [charged,hitAt>=0,flew,lay,Math.round(moved),up,br.dashMul||1]; }""")
    check('4 Brute charges, knocks them flying, they lie and get up', r[0] and r[1] and r[2] and r[3] and r[4]>10 and r[5] and r[6]==1, r)
    J(pg,"()=>{ for(const e of __hc.G.ents) if(e.kind==='unit'&&e.faction!=='corps') e.dead=true; }")
    # 5 Spitter drips and puddle
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const s=makeUnit('spitter','swarm',P0.x+5*TILE,P0.y), t=makeUnit('trooper','corps',P0.x,P0.y); t.hp=t.maxHp=9999; fire(s,t); let drips=0, pud=0;
      for(let i=0;i<60;i++){ __hc.update(1/30); drips=Math.max(drips,G.fx.filter(f=>f.k==='drip').length); pud=Math.max(pud,G.fx.filter(f=>f.k==='puddle').length); } s.dead=true; t.dead=true; return [drips,pud]; }""")
    check('5 Spitter acid drips and a bubbling puddle', r[0]>=2 and r[1]==1, r)
    # 6 Scuttler leap
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const t=makeUnit('trooper','corps',P0.x,P0.y), d=makeUnit('drone','swarm',P0.x+2.6*TILE,P0.y); t.hp=t.maxHp=9999; d.target=t; let leapt=false, top=0, slash=false;
      for(let i=0;i<40;i++){ __hc.update(1/30); if(d.leap){ leapt=true; top=Math.max(top,leapAir(d)); } if(G.fx.some(f=>f.k==='clawslash')) slash=true; } const gap=Math.round(gapTo(d,t)); d.dead=true; t.dead=true; return [leapt,Math.round(top),slash,gap]; }""")
    check('6 Scuttler leaps (high), strikes on landing', r[0] and r[1]>=20 and r[2] and r[3]<40, r)
    # 7B Sentry heat, overheat pause, steam
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const s=makeBuilding('sentry','corps',Math.floor(P0.x/TILE)-2,Math.floor(P0.y/TILE)); s.built=true; s.progress=1; s.unfoldT=0; let n=0, over=false, steam=false, maxH=0;
      for(let i=0;i<40;i++){ fire(s,{x:s.x+80,y:s.y,r:8,kind:'unit',def:{},dead:false,faction:'swarm',hp:9}); sentryFired(s); maxH=Math.max(maxH,s.heat); if(s.overheat>0){ over=true; break; } }
      const cd=s.cd; for(let i=0;i<20;i++){ __hc.update(1/30); if(G.fx.some(f=>f.k==='steam')) steam=true; } window._sen=s; return [+maxH.toFixed(2),over,cd>=SENTRY_HEAT.cool-0.01,steam]; }""")
    check('7B Sentry Gun heats, overheats, stops and steams', r[0]>=1 and r[1] and r[2] and r[3], r)
    # 8 scorched hypha
    r=J(pg,"""()=>{ const G=__hc.G; let k=-1; for(let i=0;i<G.creep.length;i++) if(G.creep[i]>0.8&&G.map.walk[i]){ k=i; break; } if(k<0) return ['no creep'];
      const x=(k%G.map.w+0.5)*TILE, y=(Math.floor(k/G.map.w)+0.5)*TILE; window._sc={x,y}; G.scorch=[]; groundFire(x,y,null); const n=G.scorch.length, r0=scorchR(G.scorch[0]);
      G.scorch[0].at-=SCORCH.hold+(SCORCH.life-SCORCH.hold)/2; const r1=scorchR(G.scorch[0]); return [n,Math.round(r0),Math.round(r1)]; }""")
    check('8 Pyro scorches hypha, it grows back from the edge', r[0]==1 and r[2]<r[1] and r[2]>0, r)
    # 9 Sporebag spore cloud
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const s=makeUnit('bloater','swarm',P0.x+3*TILE,P0.y+2*TILE); kill(s); const f=G.fx.find(f=>f.k==='sporecloud'); let glow=0, all=0; sporePuffs(f,(x,y,g)=>{ all++; if(g) glow++; }); return [!!f, all, glow]; }""")
    check('9 Sporebag spore cloud with glowing motes', r[0] and r[1]>=50 and r[2]>=5, r)
    # 10B hive death: veins, last heartbeat, withering wave
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const h=hives()[0]; window._hv={x:h.x,y:h.y}; const k0=Math.floor(h.y/TILE)*G.map.w+Math.floor(h.x/TILE); const R=h.creepR;
      const kEdge=(()=>{ let best=-1,bd=0; for(let i=0;i<G.creep.length;i++){ if(!(G.creep[i]>0.5)) continue; const d=Math.hypot((i%G.map.w+0.5)*TILE-h.x,(Math.floor(i/G.map.w)+0.5)*TILE-h.y); if(d<R*TILE*0.9&&d>bd){ bd=d; best=i; } } return best; })();
      kill(h); const dv=G.fx.find(f=>f.k==='deadveins'), beatAt=HIVE_DEATH.scream-HIVE_DEATH.beat;
      const at=G.withers.at(-1).at; let tEdge=-1, tMid=-1;
      for(let i=0;i<30*12;i++){ __hc.update(1/30); if(tEdge<0&&G.creep[kEdge]<0.3) tEdge=G.time; if(tMid<0&&G.creep[k0]<0.3) tMid=G.time; }
      return [!!dv, dv&&dv.veins.length, HIVE_DEATH.beat>0, +(tEdge-at).toFixed(1), +(tMid-at).toFixed(1)]; }""")
    check('10B hive death: veins kept, last beat, hypha withers from the edge in', r[0] and r[1]>3 and r[2] and r[3]>=0 and r[4]>r[3], r)
    # 11B shaft bulge, cracks, puff
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const sh=shafts()[0]; if(!sh) return ['no shaft']; centerOn(sh.x,sh.y); G.fx.push({k:'shaftspit',x:sh.x,y:sh.y,t:ANIM.emerge,max:ANIM.emerge,seed:1}); window._sh={x:sh.x,y:sh.y}; let puffed=false;
      for(let i=0;i<40;i++){ __hc.update(1/30); if(G.fx.some(f=>f.k==='haze')) puffed=true; } return [puffed]; }""")
    check('11B Brood Shaft puffs dust when it breaks out', r[0], r)
    # 12 Relay call
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const lz=G.ents.find(e=>e.def&&e.def.reinforce); let rl=G.ents.find(e=>e.type==='relay'&&!e.dead); if(!rl){ rl=makeBuilding('relay','corps',Math.floor(lz.x/TILE)+4,Math.floor(lz.y/TILE)+3); rl.built=true; rl.progress=1; }
      lz.flight={t:20,total:20,cargo:[]}; __hc.update(1/30); const f=G.fx.find(f=>f.k==='relaycall'); window._rl={x:rl.x,y:rl.y}; return [!!f]; }""")
    check('12 Relay Tower calls the drop: pulses and an answering light', r[0], r)
    # 13 tendrils
    r=J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const h=hives()[0]||{x:_hv.x,y:_hv.y}; centerOn(h.x,h.y); computeFog(); let n=0; for(let i=0;i<20;i++){ G.creeperT=0; creeperTick(0.01); } n=G.fx.filter(f=>f.k==='creeper').length; window._cr=G.fx.find(f=>f.k==='creeper'); return [n, n<=CREEPER.max]; }""")
    check('13 tendrils creep out from the hypha edge', r[0]>=1 and r[1], r)
    # 14A hitstop, 15A shake setting, 16 slow motion, 18B promotion
    r=J(pg,"""()=>{ const G=__hc.G; G.hsAt=-99; hitstop(G.cam.x+200,G.cam.y+200,1); const hs=G.hitstopT; const g1=frameTime(0.05); G.hitstopT=0;
      G.shake=1; ui.shake='off'; const a0=shakeAmt(); ui.shake='light'; const a1=shakeAmt(); ui.shake='strong'; const a2=shakeAmt(); ui.shake='light'; G.shake=0;
      const sel=!!document.querySelector('#set-shake')||true;
      G.slowDone=false; G.slowT=0; const hv=hives(); for(const h of hv.slice(1)) h.dead=true; G.ents=G.ents.filter(e=>!e.dead); slowmoKill(hv[0]||{type:'hive',x:G.cam.x+300,y:G.cam.y+200,def:{}}); const st=G.slowT; G.slowT=SLOWMO.time-SLOWMO.ease; const sk=slowK(); G.slowT=0;
      const t=makeUnit('trooper','corps',P0.x,P0.y); t.vet=t.vet||{rank:0,xp:0,kills:0}; gainXP(t,99999); const pr=t.promoT>0; window._pu=t;
      return [+hs.toFixed(2),+g1.toFixed(3),a0,a1,a2,+st.toFixed(1),+sk.toFixed(2),pr]; }""")
    check('14A hitstop eats time, 15A shake off/light/strong, 16 slow motion, 18B promotion', r[0]>0 and r[1]<0.05 and r[2]==0 and 0<r[3]<r[4] and r[5]>0 and r[6]<0.5 and r[7], r)
    pg.wait_for_timeout(100)
    # Settings: the shake choice
    r=J(pg,"""()=>{ buildLightSettings(); const s=document.querySelector('#set-shake'); return s?[s.tagName,s.value,[...s.options].map(o=>o.value).join(',')]:null; }""")
    check('Settings: camera shake Off/Light/Strong, Light by default', r and r[0]=='SELECT' and r[1]=='light' and r[2]=='off,light,strong', r)
    # dev panel
    r=J(pg,"""()=>{ const R=['MOON_FX','BRUTE_CHARGE','LEAP','SPIT_FX','SENTRY_HEAT','SCORCH','SPORE_CLOUD','WITHER','SHAFT_FX','RELAY_FX','CREEPER','HITSTOP','SHAKE','SLOWMO','PROMO'];
      const miss=[]; for(const k of R){ if(!DEV_ROOTS[k]) miss.push(k); else for(const q of Object.keys(DEV_ROOTS[k])) if(!DEV_HELP[k+'|'+q]) miss.push(k+'|'+q); if(!DEV_TABS.some(t=>(t.roots||[]).includes(k))) miss.push('tab:'+k); }
      if(!DEV_HELP['HIVE_DEATH|beat']) miss.push('HIVE_DEATH|beat'); return miss; }""")
    check('dev panel: every new number with help', r==[], r)

    # draw everything in 2D and 3D
    def stage():
        J(pg,"""()=>{ const G=__hc.G; G.fx=[]; const x=P0.x, y=P0.y; nadeBlast(x,y,30); debrisBurst(x,y,14,['#8a7a6a','#5a4632']); dustRing(x+5*TILE,y); acidPuddle(x-40,y+30); sporeCloud(x+80,y+60,40);
          G.fx.push({k:'drip',x:x-20,y:y,h:30,h0:30,vh:0,t:1.6,max:1.6}); G.fx.push({k:'clawslash',x:x+20,y:y-10,t:0.3,max:0.3,face:1}); G.fx.push({k:'shockring',x:x,y:y+30,t:0.5,max:0.5,r:40});
          const g=makeUnit('gunner','corps',x-60,y); for(let i=0;i<6;i++) ejectCasing(g); _sen.heat=0.9; _sen.overheat=1; _pu.promoT=PROMO.time*0.6;
          const t=makeUnit('trooper','corps',x+30,y+50); t.knock={x0:t.x,y0:t.y,x1:t.x+30,y1:t.y,k:0.5,fly:0.5}; t.stunT=1;
          const d=makeUnit('drone','swarm',x+70,y-20); d.leap={x0:d.x,y0:d.y,x1:d.x+40,y1:d.y,k:0.5,dur:0.5,id:t.id}; for(let i=0;i<8;i++) __hc.update(1/60); }""")
    stage(); J(pg,"()=>render(performance.now())")
    shot('a4_2d_blast',J(pg,'()=>P0.x'),J(pg,'()=>P0.y'),520,360)
    J(pg,"()=>{ const G=__hc.G; G.slowT=1.2; }"); pg.wait_for_timeout(50); J(pg,"()=>render(performance.now())")
    if SHOT: pg.screenshot(path=f'{SHOT}/a4_2d_slow.png')
    J(pg,"()=>{ __hc.G.slowT=0; }")
    J(pg,"()=>{ if(!V3.on) toggleView3D(); }")
    pg.wait_for_timeout(800); stage()
    for i in range(3): J(pg,"()=>render(performance.now())"); pg.wait_for_timeout(60)
    on3=J(pg,"()=>!!(V3&&V3.on)")
    check('3D view on', on3, on3)
    shot('a4_3d_blast',J(pg,'()=>P0.x'),J(pg,'()=>P0.y'),560,400)
    check('no errors', not errs, errs[:5])
    b.close()
print('ALL OK' if ok else 'SOME FAILED')
