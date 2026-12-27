# Petting the lunar fauna (Dec 2026, 09b-pets.js): a plain right-click on a grazer still attacks, Shift + click (left or right) pets her:
# the nearest soldier walks up, she stands still, petK rises, no harm done; afterwards she is his pet: stays near, hops a little, grazes about a minute, comes
# for a stroke (idle: he gives a short one by himself), fetches the flares he throws, catches up when he walks off, bolts when hit and comes back, settles when he dies; an enemy in sight stops the petting; Medic, formation, Rogue crew,
# save/load, the cursor, the sounds and the 3D pose. Must end with ALL OK.
from playwright.sync_api import sync_playwright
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
  window._s=s; window._c=c; window._b=best; window.peace=true; window.run=(t,f)=>{ for(let i=0;i<t*30;i++){ if(window.peace){ G.swarm.nextWave=G.time+999; for(const e of G.ents) if(e.faction==='swarm') e.dead=true; } window._in=true; __hc.update(1/30); window._in=false; if(f&&f(i)===false) return i/30; } return t; };
  if(!window._mk){ window._mk=makeUnit; makeUnit=function(t,f,...r){ const u=_mk(t,f,...r); if(window.peace&&window._in&&f==='swarm') u.dead=true; return u; }; }   /* peace: the mission's own Brood never turns up while the clock runs */
  selectEntities([s],false); centerOn(best.x,best.y); computeFog(); return [best.x,best.y,s.hp]; }"""
POS="()=>{ const r=cv.getBoundingClientRect(); return [(_c.x-G.cam.x)/(ui.zoom||1)+r.left,(_c.y-8-G.cam.y)/(ui.zoom||1)+r.top]; }"
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e))); pg.on('console',lambda m: m.type=='error' and 'ERR_' not in m.text and errs.append(m.text))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400)
    start=lambda l,i: (pg.evaluate(SETUP,[l,i]),pg.wait_for_timeout(200))
    start('C','hold-kappa'); x,y=J(pg,POS)
    pg.mouse.move(x,y); pg.wait_for_timeout(200); k0=J(pg,"()=>CUR.kind"); pg.keyboard.down('Shift'); pg.wait_for_timeout(200); k1=J(pg,"()=>CUR.kind"); pg.keyboard.up('Shift'); pg.wait_for_timeout(200); k2=J(pg,"()=>CUR.kind")
    check('cursor: attack, with Shift a hand, then attack again', k0 in('attack','far') and k1=='pet' and k2==k0,[k0,k1,k2])
    pg.mouse.click(x,y,button='right'); r=J(pg,"()=>{ const o=_s.order&&_s.order.type, h=_c.hp; run(6,()=>!_c.dead); return [o,h,_c.hp,_c.dead]; }")
    check('a plain right-click still attacks her', r[0]!='pet' and (r[3] or r[2]<r[1]), r)
    for btn in ('right','left'):
        start('C','hold-kappa'); x,y=J(pg,POS); pg.keyboard.down('Shift'); pg.mouse.click(x,y,button=btn); pg.keyboard.up('Shift')
        r=J(pg,"""()=>{ const c0={x:_c.x,y:_c.y}, o=_s.order&&_s.order.type, sel=G.sel.includes(_s); let t=run(8,()=>!(_s.petK>=1)); const d=Math.hypot(_c.x-c0.x,_c.y-c0.y); const near=dist(_s,_c)/TILE; const ck=_c.petK; run(PET.time+1); return [o,sel,+t.toFixed(1),+d.toFixed(1),+near.toFixed(2),ck,_c.hp===_c.maxHp,!!_c.pet&&_c.pet.by===_s,_s.order&&_s.order.type,heard.filter(n=>n==='grazerPurr').length,heard.includes('grazerHit')]; }""")
        check(f'Shift + {btn} click: he walks up and pets her, she stands still and is unhurt', r[0]=='pet' and r[1] and r[2]<7 and r[3]<1 and r[4]<0.8 and r[5]>0.5 and r[6], r)
        check('then she is his pet, he is free again, she mooed softly', r[7] and r[8]!='pet' and r[9]>=2 and not r[10], r)
    r=J(pg,"""()=>{ let far=0,hop=0,beg=0,begN=0,was=false,n=0,mx=0; const x0=_s.x,y0=_s.y; PET.graze=12; PETX.gift=0; /* no moonflower now and then: pettricks.py tests it */ run(60,()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; n++; far=Math.max(far,dist(_s,_c)/TILE); if(_c.hop) hop++; if(_c.begging){ beg++; mx=Math.max(mx,dist(_s,_c)/TILE); if(!was) begN++; } was=_c.begging; }); PET.graze=60; return [+far.toFixed(2),+(hop/n).toFixed(2),begN,+(beg/30).toFixed(1),+mx.toFixed(2),+(Math.hypot(_s.x-x0,_s.y-y0)).toFixed(1),heard.filter(n=>n==='grazerAsk').length]; }""")
    check('a minute as his pet (short grazing): stays near, hops, comes to him, never pushes him', r[0]<10 and 0.05<r[1]<0.6 and 1<=r[2]<=6 and r[4]<1.7 and r[5]<3 and r[6]>=r[2]-1, r)
    r=J(pg,"""()=>{ const kill=()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; }; _s.order=null; _c.petT=0; _c.pet.still=0; /* not in the middle of a stroke, or she lies down to sleep after it */ petTo(_c,'romp'); const x0=_s.x,y0=_s.y,h0=heard.length; const tm={romp:0,graze:0,beg:0,gift:0,sleep:0}; let hopG=0,pat=0,seq=[],min=9; run(90,()=>{ kill(); const m=_c.pet.mode; tm[m]+=1/30; if(seq[seq.length-1]!==m) seq.push(m); if(m==='graze'&&_c.hop&&!_c.pet.behind) hopG++; if(_s.order&&_s.order.type==='pet'){ pat+=1/30; min=Math.min(min,dist(_s,_c)/TILE); } });
      return [seq.slice(0,5).join('>'),+tm.romp.toFixed(1),+tm.graze.toFixed(1),hopG,+pat.toFixed(1),+(Math.hypot(_s.x-x0,_s.y-y0)/TILE).toFixed(2)]; }""")
    check('her day: a little hopping, about a minute of calm grazing, then to him; idle, he gives her a short stroke by himself without walking', r[0].startswith('romp>graze>') and 'beg>' in r[0]+'>' and 8<=r[1]<30 and 50<r[2]<72 and r[3]==0 and 2<r[4]<4 and r[5]<0.5, r)
    r=J(pg,"""()=>{ const kill=()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; }; petTo(_c,'beg'); moveGroup([_s],_s.x+0,_s.y+0,'move'); _s.order={type:'attack',target:{dead:false,kind:'building',def:{},x:_s.x,y:_s.y}}; const busy=petIdle(_s); _s.order=null; _s.stance='hold'; _s.order={type:'hold'}; petTo(_c,'beg'); let pat=false; run(10,()=>{ kill(); pat=pat||!!(_s.order&&_s.order.type==='pet'); }); const o=_s.order&&_s.order.type; _s.stance=null; _s.order=null; return [busy,pat,o]; }""")
    check('busy: no stroke; holding position: a stroke, and he keeps holding', not r[0] and r[1] and r[2]=='hold', r)
    r=J(pg,"""()=>{ const kill=()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; }; petTo(_c,'graze'); _c.pet.left=40; selectEntities([_s],false); G.flares=3; const tgt={x:_b.x+3*TILE,y:_b.y+TILE}; throwFlare(tgt.x,tgt.y); const f=G.flareList[G.flareList.length-1], at={x:f.x,y:f.y}, out={mode:_c.pet.mode}; let held=0, landed=null, took=null, t=0; const h0=heard.length;
      run(25,()=>{ kill(); t+=1/30; if(flareLit(f)&&landed==null) landed=t; if(flareHolder(f)){ held+=1/30; if(took==null) took=t; } return !f.fetched; }); out.t=+t.toFixed(1); out.lay=+(took-landed).toFixed(1); out.held=+held.toFixed(1); out.from=+(Math.hypot(f.x-at.x,f.y-at.y)/TILE).toFixed(1); out.to=+(Math.hypot(f.x-_s.x,f.y-_s.y)/TILE).toFixed(2); out.lit=flareLit(f); let pat=false; run(8,()=>{ kill(); pat=pat||!!(_s.order&&_s.order.type==='pet'); }); out.pat=pat; out.still=+(Math.hypot(f.x-_s.x,f.y-_s.y)/TILE).toFixed(2); out.mode2=_c.pet.mode; return out; }""")
    check('he throws a flare: she fetches it and lays it burning before him, and gets her stroke', r['mode']=='fetch' and r['lay']>=0.9 and r['held']>0.5 and r['from']>1.5 and 0.4<r['to']<1.2 and r['lit'] and r['pat'] and r['mode2']!='fetch', r)
    r=J(pg,"""()=>{ const kill=()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; }; G.flares=3; throwFlare(_b.x-3*TILE,_b.y); let f=G.flareList[G.flareList.length-1]; run(15,()=>{ kill(); return !flareHolder(f); }); saveGame(); loadGame(); G.devPause=true; _c=G.ents.find(e=>e.type==='grazer'&&e.pet&&e.pet.flare); if(!_c) return ['gone']; _s=_c.pet.by; f=_c.pet.flare; const same=G.flareList.includes(f), hold=!!flareHolder(f);
      const d=makeUnit('drone','swarm',_c.x+20,_c.y); damage(_c,1,d); d.dead=true; updateUnit(_c,1/30); const dropped=!flareHolder(f)&&!_c.pet.flare; f.t=0.1; run(8,kill); G.flares=3; throwFlare(_b.x-3*TILE,_b.y); f=G.flareList[G.flareList.length-1]; run(3,kill); f.t=0.05; run(4,kill); const burnt=_c.pet.mode; const o=makeUnit('trooper','corps',_s.x,_s.y+TILE); selectEntities([o],false); petTo(_c,'romp'); throwFlare(_b.x+2*TILE,_b.y); run(1,kill); const other=_c.pet.mode; o.dead=true; selectEntities([_s],false); return [same,hold,dropped,burnt,other]; }""")
    check('flare: saved while in her mouth, dropped when hit, forgotten when it burns out; not for another thrower', r[0] and r[1:3]==[True,True] and r[3]!='fetch' and r[4]!='fetch', r)
    r=J(pg,"""()=>{ const hq=G.ents.find(e=>e.type==='hq')||{x:_b.x+15*TILE,y:_b.y}; moveGroup([_s],hq.x+4*TILE,hq.y+3*TILE,'move'); let far=0; const a={x:_s.x,y:_s.y}; run(25,()=>{ far=Math.max(far,dist(_s,_c)/TILE); }); return [+(Math.hypot(a.x-_s.x,a.y-_s.y)/TILE).toFixed(1),+far.toFixed(1),+(dist(_s,_c)/TILE).toFixed(1)]; }""")
    check('he walks off: she follows', r[0]>3 and r[1]<11.5 and r[2]<11, r)
    r=J(pg,"""()=>{ const d=makeUnit('drone','swarm',_c.x+20,_c.y); damage(_c,1,d); d.dead=true; updateUnit(_c,1/30); const f=_c.fleeT>0; run(8,()=>true); return [f,!!_c.pet,+(dist(_s,_c)/TILE).toFixed(1),_c.dead]; }""")
    check('hit she bolts, then comes back', r[0] and r[1] and r[2]<11 and not r[3], r)
    r=J(pg,"""()=>{ saveGame(); loadGame(); G.devPause=true; const c=G.ents.find(e=>e.type==='grazer'&&e.pet), s=c&&c.pet.by; const same=!!s&&G.ents.includes(s); _c=c; _s=s; run(5); petOrder([s],c); run(4,()=>!(s.petK>0.5)); saveGame(); loadGame(); G.devPause=true; const s2=G.ents.find(e=>e.order&&e.order.type==='pet'), ok2=!!s2&&G.ents.includes(s2.order.target); if(s2){ _s=s2; _c=s2.order.target; run(10); } return [same,ok2,!!_c.pet&&_c.pet.by===_s]; }""")
    check('save and load keep the pet, also halfway a petting', all(r), r)
    r=J(pg,"""()=>{ petOrder([_s],_c); run(6,()=>!(_s.petK>=1)); const was=_s.petK; peace=false; const d=makeUnit('drone','swarm',_s.x+3*TILE,_s.y); d.hp=d.maxHp=9999; run(1); const o=_s.order&&_s.order.type, t=_s.target===d; d.dead=true; peace=true; run(2); return [was,o,t,_s.petK]; }""")
    check('an enemy in sight: he drops it and fights', r[0]>=1 and r[1]!='pet' and r[2] and r[3]==0, r)
    r=J(pg,"""()=>{ _s.dead=true; run(3); const p=_c.pet, x=_c.x,y=_c.y; run(10); return [p,_c.hop,+(Math.hypot(_c.x-x,_c.y-y)/TILE).toFixed(1),_c.speedMul]; }""")
    check('her soldier dies: she settles there', r[0] is None and not r[1] and r[2]<6 and r[3]==1, r)
    r=J(pg,"""()=>{ const out=[]; for(const t of ['medic','engineer','gunner','pyro']){ const u=makeUnit(t,'corps',_b.x-2*TILE,_b.y), c=makeUnit('grazer','wild',_b.x+TILE,_b.y); c.wait=99; petOrder([u],c); run(9,()=>!(u.petK>=1)); out.push([t,u.petK>=1,c.hp===c.maxHp]); u.dead=c.dead=true; } return out; }""")
    check('every role can pet', all(a[1] and a[2] for a in r), r)
    start('C','hold-kappa')
    r=J(pg,"""()=>{ const us=[_s]; for(let i=1;i<4;i++) us.push(makeUnit('trooper','corps',_s.x-10*i,_s.y+14*i)); selectEntities(us,false); setFormation('line'); run(6); const f=_s.formation, at=us.map(u=>[u.x,u.y]); petOrder(us,_c); const n=us.filter(u=>u.order&&u.order.type==='pet'); run(PET.time+12,()=>{ for(const e of G.ents) if(e.faction==='swarm') e.dead=true; }); const u=n[0], i=us.indexOf(u); return [n.length,!!f&&u.formation===f,+(Math.hypot(u.x-at[i][0],u.y-at[i][1])/TILE).toFixed(1)]; }""")
    check('from a formation: one man goes, and takes his place again', r[0]==1 and r[1] and r[2]<1.2, r)
    rid=J(pg,"()=>ROGUE_MISSIONS.map(m=>m.id)"); start('R',rid[0]); x,y=J(pg,POS); pg.keyboard.down('Shift'); pg.mouse.click(x,y,button='right'); pg.keyboard.up('Shift')
    r=J(pg,"()=>{ const o=_s.order&&_s.order.type; run(PET.time+6); return [!!_s.crew,o,!!_c.pet,_c.hp===_c.maxHp]; }")
    check('the Rogue crew can pet too', all(r) and r[1]=='pet', [rid[0],r])
    start('C','hold-kappa')
    r=J(pg,"""()=>{ if(!V3.on) toggleView3D(); G.devReveal=true; computeFog(); petOrder([_s],_c); run(8,()=>!(_s.petK>=1)); for(let i=0;i<20;i++){ __hc.update(1/30); render(performance.now()+i*33); } const A=V3.objs.get(_s).userData, C=V3.objs.get(_c).userData; const gun=A.gun.position.z, lids=C.lids&&C.lids[0].visible, hand=new THREE.Vector3(0,-0.2,0);
      const dm=Math.min(...A.arms.map(a=>a.userData.el.localToWorld(hand.clone()).distanceTo(C.neck.getWorldPosition(new THREE.Vector3())))); run(PET.time+1); for(let i=0;i<60;i++){ __hc.update(1/30); render(performance.now()+i*33); } return [gun<0,lids,+dm.toFixed(2),A.gun.position.z>0.1,+A.arms[0].rotation.z.toFixed(2),C.lids[0].visible]; }""")
    check('3D: weapon on his back, eyes shut, the hand at her neck; afterwards all back', r[0] and r[1] and r[2]<0.6 and r[3] and abs(r[4])<0.25 and not r[5], r)
    check('no errors', not errs, errs[:4]); b.close()
print('ALL OK' if ok else 'SOMETHING FAILED')
