# The Hollow Colony (Dec 2026): no landing pad, and a lost Sentry Gun is not replaced. An old save's pad is cleared. g.supplyDrop still works elsewhere, and
# its pad can be selected while the gun is on its way (that froze the game once). The buildings on the map have walls (V, K), not rock.
# Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=pg.evaluate("""()=>{ SKY3D.on=false; startMission(MISSIONS.find(m=>m.id==='hollow-colony')); const out={}, step=(s,f)=>{ for(let i=0;i<s*30;i++){ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps') e.hp=e.maxHp; for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; update(1/30); if(f&&f()) return true; } return false; };
      const eng=()=>G.ents.find(e=>!e.dead&&e.type==='engineer'), pads=()=>G.ents.filter(e=>!e.dead&&e.type==='lz').length; let said=0; const say0=say; say=(w,t,k)=>{ if(/only Sentry Gun/.test(t)) said++; return say0(w,t,k); };
      step(5); out.start=pads(); out.carry=!!eng().carry; out.quiet=said; eng().carry=null; step(150); out.after=pads(); out.guns=suppliesOf('sentry'); out.said=said;
      /* an old save: a pad with a gun on its way */
      startMission(MISSIONS.find(m=>m.id==='hollow-colony')); { const b=makeBuilding('lz','corps',8,36,true); b.tag='home'; b.noOrders=true; b.flight={t:50,total:60,cargo:['sentry']}; } step(3); out.old=pads();
      const rect=[[4,4,17,14],[24,3,37,12],[46,3,60,14],[5,20,15,30],[22,19,34,28],[42,19,56,29]], m=G.map; let rock=0,wall=0; for(const [x0,y0,x1,y1] of rect) for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(x===x0||x===x1||y===y0||y===y1){ const t=m.tiles[y*m.w+x]; if(t==='#') rock++; if(t==='V'||t==='K') wall++; } out.rock=rock; out.wall=wall;
      /* the pad selected with a gun on the ship, as on Von's screen: the game must go on */
      const b=makeBuilding('lz','corps',8,36,true); b.tag='t'; b.noOrders=true; b.flight={t:50,total:60,cargo:['sentry','trooper']}; G.sel=[b]; G.selDirty=true; return Object.assign(out,{id:b.id,isSel:Array.isArray(G.sel)}); }""")
    check('no pad at the start, the Engineer carries the gun', r['start']==0 and r['carry'] and r['quiet']==0, r); check('gun lost: no pad, no new gun, Varga says so once', r['after']==0 and r['guns']==0 and r['said']==1, r); check("an old save's pad is cleared", r['old']==0, r)
    t0=pg.evaluate("()=>G.time")
    q=pg.evaluate("()=>{ renderSelection(); return document.querySelector('#selection').textContent.includes('2 aboard'); }"); pg.wait_for_timeout(700)
    check('the pad selected while a gun is on the ship: panel shown, the game runs on', q and pg.evaluate("()=>G.time")>t0 and not errs, [q,errs[:2]])
    check('the buildings have walls, no rock', r['rock']==0 and r['wall']>140, r); check('no errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'FAILED')
