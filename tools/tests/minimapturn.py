# The minimap, the motion tracker and Hive Sense turn along with the 3D camera (Dec 2026): up on the screen is up on all of them.
# Clicks land where you point, the whole map stays in view at any angle, 2D lies as before. Screenshots in /tmp/mt.
import os
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s,*a: pg.evaluate(s,*a)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
os.makedirs('/tmp/mt',exist_ok=True)
def start(pg,mid):
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; SKY3D.on=false; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"id=>{ startMission([...MISSIONS,...SWARM_MISSIONS].find(m=>m.id===id)); }",mid); pg.wait_for_timeout(400); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); ui.follow=false; G.following=false; G.paused=true; }"); pg.wait_for_timeout(200)
TURN="a=>{ V3.yaw=a; V3.yawR=a*Math.PI/180; render(performance.now()); renderMinimap(); }"
# largest difference between a direction on the 3D screen and the same one on the minimap, seen from the middle of the view
DIRS="""()=>{ const c=viewCenter(), v=mmView(), o=mmTo(v,c.x,c.y), V=V3.cam; let worst=0; VIEW3D.pitch=75;
  render(performance.now()); const f=new THREE.Vector3(), q=V3.yawR; const up={x:-Math.sin(q),y:-Math.cos(q)}; V.getWorldDirection(f); const k=Math.hypot(f.x,f.z);
  const p=mmTo(v,c.x+f.x/k*TILE*5,c.y+f.z/k*TILE*5); return [Math.abs(p.x-o.x), o.y-p.y]; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e)))
    start(pg,'hold-kappa'); J(pg,"()=>{ if(V3.on) toggleView3D(); V3.yaw=90; V3.yawR=Math.PI/2; }")
    check('2D never turns', J(pg,"()=>viewTurn()")==0)
    check('2D: the map fills its place as before', J(pg,"()=>{ const v=mmView(); return Math.abs(v.s-Math.min(mm.width/G.map.w,mm.height/G.map.h))<1e-9; }"))
    J(pg,"()=>renderMinimap()"); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/mt/2d.png')
    J(pg,"()=>{ toggleView3D(); }"); pg.wait_for_timeout(1200)
    for a in [0,37,90,135,180,270,-60]:
        J(pg,TURN,a); r=J(pg,DIRS)
        check(f'{a}: away from the camera is up on the minimap', r[0]<0.05 and r[1]>1, r)
        r=J(pg,"""()=>{ const v=mmView(), W=G.map.w*TILE, H=G.map.h*TILE; return [[0,0],[W,0],[0,H],[W,H]].every(([x,y])=>{ const q=mmTo(v,x,y), z=mmFrom(v,q.x,q.y); return q.x>-0.01&&q.y>-0.01&&q.x<mm.width+0.01&&q.y<mm.height+0.01&&Math.hypot(z.x-x,z.y-y)<0.01; }); }""")
        check(f'{a}: every corner in view, there and back', r)
        # a real click on a spot of the minimap brings the camera there
        t=J(pg,"""()=>{ const x=G.map.w*TILE*0.65, y=G.map.h*TILE*0.4, q=mmTo(mmView(),x,y), r=mm.getBoundingClientRect(); return [r.left+q.x,r.top+q.y,x,y]; }""")
        pg.mouse.click(t[0],t[1]); d=J(pg,"([x,y])=>{ const c=viewCenter(); return Math.hypot(c.x-x,c.y-y)/TILE; }",t[2:]); check(f'{a}: a click jumps there', d<0.6, d)
    J(pg,TURN,45); c=J(pg,"()=>[G.cam.x,G.cam.y]"); r=J(pg,"()=>{ const r=mm.getBoundingClientRect(); return [r.left+3,r.top+3]; }"); pg.mouse.click(*r)
    check('the black corner beside a turned map does nothing', J(pg,"()=>[G.cam.x,G.cam.y]")==c)
    # a right-click sends the squad to that spot
    J(pg,TURN,90); r=J(pg,"""()=>{ const us=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); selectEntities([us[0]],false); window._got=null; const o=smartCommand; smartCommand=(x,y)=>{ _got=[x,y]; smartCommand=o; };
      const x=us[0].x+150, y=us[0].y, q=mmTo(mmView(),x,y), b=mm.getBoundingClientRect(); return [b.left+q.x,b.top+q.y,x,y]; }"""); pg.mouse.click(r[0],r[1],button='right'); g=J(pg,"()=>_got")
    check('a right-click orders to that spot', g and abs(g[0]-r[2])<20 and abs(g[1]-r[3])<20, [g,r])
    # the tracker's blip: where is it drawn?
    BLIP="""()=>{ const fr=ctx.fillRect, out=[]; ctx.fillRect=function(x,y,w,h){ if(w===4&&h===4) out.push([x+2,y+2]); return fr.call(this,x,y,w,h); }; try{ drawTracker(performance.now()); }finally{ delete ctx.fillRect; } const S=SQUAD.tracker.size; return out.map(p=>[p[0]-(ui.vw-S-22),p[1]-(ui.vh-ui.hudH-S-22)]); }"""
    J(pg,"""()=>{ for(const e of G.ents) if(e.kind==='unit'&&(e.faction==='swarm'||e.faction==='wild')) e.dead=true; const u=G.sel[0]; makeUnit('drone','swarm',u.x,u.y-10*TILE); }""")
    for a,want in [(0,(0,-1)),(90,(1,0)),(180,(0,1)),(45,(0.707,-0.707))]:
        J(pg,TURN,a); r=J(pg,BLIP); check(f'tracker at {a}: the blip turns along', len(r)==1 and abs(r[0][0]-want[0]*40)<2 and abs(r[0][1]-want[1]*40)<2, r)
        pg.evaluate("()=>{ const u=G.sel[0]; centerOn(u.x,u.y); }"); pg.wait_for_timeout(500); pg.screenshot(path=f'/tmp/mt/corps-{a}.png')
    # the N: on the side where north lies, inside the frame, on the minimap and the tracker
    NORTH="which=>{ const x=which==='mm'?mctx:ctx, f=x.fillText, out=[]; x.fillText=function(t,a,b){ if(t==='N') out.push([a,b]); return f.call(this,t,a,b); }; try{ which==='mm'?renderMinimap():drawTracker(performance.now()); }finally{ delete x.fillText; } const S=SQUAD.tracker.size, o=which==='mm'?[mm.width/2,mm.height/2,mm.width/2]:[ui.vw-S-22,ui.vh-ui.hudH-S-22,S]; return out.map(p=>[(p[0]-o[0])/o[2],(p[1]-o[1])/o[2]]); }"
    for a,(wx,wy) in [(0,(0,-1)),(45,(.7,-.7)),(90,(1,0)),(180,(0,1)),(270,(-1,0))]:
        J(pg,TURN,a)
        for w in ['mm','tracker']:
            r=J(pg,NORTH,w); m=max(abs(r[0][0]),abs(r[0][1])) if r else 0
            check(f'N on {w} at {a}', len(r)==1 and r[0][0]*wx+r[0][1]*wy>0.8 and m<1, r)
    J(pg,TURN,0); J(pg,"()=>turnView3D(90)"); pg.wait_for_function("()=>Math.abs(viewTurn()-V3.yaw*Math.PI/180)<1e-9",timeout=30000); check('the turn button ends on a sharp quarter', J(pg,"()=>{ const v=mmView(); return Math.abs(v.c*v.n)<1e-6; }"))
    start(pg,'swarm-siege')
    J(pg,"()=>{ if(!V3.on) toggleView3D(); }"); J(pg,"""()=>{ for(const e of G.ents) if(e.kind==='unit'&&e.faction==='corps') e.dead=true; const h=hives()[0], u=makeUnit('drone','swarm',h.x+3*TILE,h.y); selectEntities([u],false); centerOn(u.x,u.y); makeUnit('trooper','corps',u.x,u.y-15*TILE); }""")
    for a,want in [(0,(0,-1)),(90,(1,0))]:
        J(pg,TURN,a); r=J(pg,"""()=>{ const A=ctx.arc, out=[]; ctx.arc=function(x,y,r,...k){ if(r===3) out.push([x,y]); return A.call(this,x,y,r,...k); }; try{ drawHiveSense(performance.now()); }finally{ delete ctx.arc; } const S=HIVE_SENSE.size; return out.map(p=>[p[0]-(ui.vw-S-22),p[1]-(ui.vh-ui.hudH-S-22)]); }""")
        check(f'Hive Sense at {a}: turns along', len(r)>=1 and abs(r[0][0]-want[0]*40)<2 and abs(r[0][1]-want[1]*40)<2, r)
    pg.wait_for_timeout(400); pg.screenshot(path='/tmp/mt/brood-90.png'); b.close()
print('errors',errs[:5]); print('ALL OK' if ok and not errs else 'FAILED')
