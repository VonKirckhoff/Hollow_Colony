# The Hollow Colony (Dec 2026): no landing pad at the start (it looked as if you could call in troops); it is only there while a replacement
# Sentry Gun is on its way or waits on it, and goes once the Engineer has it and the ship is off. The buildings on the map have walls (V, K), not rock.
# Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
def check(n,c,v=''):
    global ok; print(('OK   ' if c else 'FAIL ')+n, v if not c else ''); ok&=bool(c)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    r=pg.evaluate("""()=>{ SKY3D.on=false; startMission(MISSIONS.find(m=>m.id==='hollow-colony')); const out={}, step=(s,f)=>{ for(let i=0;i<s*30;i++){ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps') e.hp=e.maxHp; for(const e of G.ents) if(e.kind==='unit'&&e.faction==='swarm') e.dead=true; update(1/30); if(f&&f()) return true; } return false; };
      const eng=()=>G.ents.find(e=>!e.dead&&e.type==='engineer'), crate=()=>G.ents.find(e=>!e.dead&&e.kind==='crate'&&e.supply==='sentry');
      step(5); out.start=!!homePad(); out.carry=!!eng().carry;
      eng().carry=null; step(1); out.called=!!homePad()&&!!homePad().flight; out.one=G.ents.filter(e=>!e.dead&&e.type==='lz').length;
      const e=eng(); e.x=20*TILE; e.y=31*TILE; e.home={x:e.x,y:e.y}; e.order=null;
      out.landed=step(120,()=>!!crate()); step(15); out.waits=!!homePad()&&!!crate(); const c=crate(); if(c){ e.x=c.x; e.y=c.y; e.order=null; } step(3); out.taken=!!(e.carry&&e.carry.type==='sentry'); step(12); out.gone=!homePad();
      e.carry=null; step(1); out.again=!!homePad()&&!!homePad().flight;
      const rect=[[4,4,17,14],[24,3,37,12],[46,3,60,14],[5,20,15,30],[22,19,34,28],[42,19,56,29]], m=G.map; let rock=0,wall=0; for(const [x0,y0,x1,y1] of rect) for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(x===x0||x===x1||y===y0||y===y1){ const t=m.tiles[y*m.w+x]; if(t==='#') rock++; if(t==='V'||t==='K') wall++; } out.rock=rock; out.wall=wall; return out; }""")
    check('no pad at the start, the Engineer carries the gun', not r['start'] and r['carry'], r); check('gun lost: the pad comes with the drop, one pad', r['called'] and r['one']==1, r)
    check('the gun lands and the pad stays while it lies there', r['landed'] and r['waits'], r); check('the Engineer takes it and the pad goes', r['taken'] and r['gone'], r); check('a second loss brings it back', r['again'], r)
    check('the buildings have walls, no rock', r['rock']==0 and r['wall']>140, r); check('no errors', not errs, errs[:3]); b.close()
print('ALL OK' if ok else 'FAILED')
