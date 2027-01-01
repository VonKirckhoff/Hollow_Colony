# The miners' shrine (Jan 2027): the ancient egg of Mare Colony stands in a cupboard in the mine office (furniture `shrine`, relics.js shrine:true). It follows the
# piece when the map moves it, a soldier walks in and takes it, standing outside the wall does nothing; without current the Scuttlers wake it, behind shut doors
# none are sent; the Map Editor keeps the name over the door. Ends with ALL OK.
import re, os
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__)); R='file://'+os.path.abspath(H+'/../..'); ok=True; errs=[]
def check(n,c,x=''):
    global ok; ok&=bool(c); print('PASS' if c else 'FAIL',n,'' if c else x)
setup=re.search(r'pg\.evaluate\("""(\(\)=>\{ window\.start.*?)"""\)',open(H+'/doors.py').read(),re.S).group(1)
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':860}); pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(R+'/index.html'); pg.evaluate("()=>{ diffCap=()=>null; SKY3D.on=false; V3.on=false; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter'); pg.evaluate(setup)
    r=pg.evaluate("""()=>{ start(MISSIONS,'blackout'); clean(); ui.mode='game'; stopFollow(); const c=G.ents.find(e=>e.egg), f=G.map.furn.filter(f=>f.k==='shrine'), a=furnAt(f[0],0,0.14), o={ n:f.length, at:Math.hypot(c.x/TILE-a[0],c.y/TILE-a[1]), room:doorRoom(c.x,c.y), sh:c.shrine, name:G.map.struct.doors.filter(q=>q.name==='MINE OFFICE').length };
      const t=G.ents.find(e=>e.type==='trooper'), w=G.ents.filter(e=>e.type==='trooper')[1]; w.x=c.x; w.y=c.y-1.64*TILE-2; w.order={type:'hold'}; o.out=doorRoom(w.x,w.y); for(const D of G.doors){ D.shut=true; D.open=0; } for(const e of G.ents) if(e.def&&e.def.generator){ e.hp=e.maxHp; e.powered=true; } for(let i=0;i<30*12;i++) __hc.update(1/30); o.locked=roomLocked(c); o.through=c.secure;
      w.x=47*TILE; w.y=41*TILE; t.order={type:'move',x:c.x,y:c.y+TILE}; setPath(t,c.x,c.y+TILE); for(let i=0;i<30*60&&!c.dead;i++) __hc.update(1/30); o.got=!!c.dead; return o; }""")
    check('one shrine, the egg in it, in a room behind a door that says MINE OFFICE', r['n']==1 and r['at']<0.02 and r['room']>0 and r['sh'] and r['name']==1, r)
    check('behind shut doors a soldier outside the wall does not count', r['locked'] and r['out']!=r['room'] and r['through']==0, r)
    check('a soldier walks in through the door and takes the egg', r['got'], r)
    for lit in (0,1):
        r=pg.evaluate("""(lit)=>{ start(MISSIONS,'blackout'); G.triggers=[]; G.swarm.nextWave=1e9; ui.mode='game'; stopFollow(); const c=G.ents.find(e=>e.egg); G.ents=G.ents.filter(e=>!(e.kind==='unit'&&e.faction==='corps')); const on=()=>{ if(lit) for(const e of G.ents) if(e.def&&e.def.generator){ e.hp=e.maxHp; e.powered=true; } }; on(); for(let i=0;i<30*14;i++){ on(); __hc.update(1/30); } G.ents=G.ents.filter(e=>!(e.kind==='unit'&&e.faction==='swarm'&&doorRoom(e.x,e.y)===doorRoom(c.x,c.y))); const h=hives().length, lk=roomLocked(c); c.wakeAt=G.time; let sent=false; for(let i=0;i<30*110&&!c.dead&&!G.over;i++){ on(); __hc.update(1/30); sent=sent||G.ents.some(u=>u.eggRun===c.id); } const n=G.ents.find(e=>e.type==='hive'&&e.offshoot&&!e.dead); return { lk, sent, dead:!!c.dead, h, now:hives().length, at:n&&[n.tx,n.ty], over:G.over, hatch:c.hatch }; }""",lit)
        if lit: check('with current: the office is shut, no Scuttlers are sent, the egg stays', r['lk'] and not r['sent'] and not r['dead'], r)
        else: check('without current: Scuttlers walk in and wake it, a hive grows in the office', not r['lk'] and r['sent'] and r['dead'] and r['at'] and r['at'][0]>=68 and 11<=r['at'][1]<=13, r)
    r=pg.evaluate("""()=>{ const F=MAPS.mare.furniture, q=F.find(f=>f[0]==='shrine'), o=q.slice(); q[1]=48; q[2]=45; delete MAP_CACHE.mare; start(MISSIONS,'blackout'); const c=G.ents.find(e=>e.egg), a=[c.x/TILE,c.y/TILE]; q.splice(0,4,...o); delete MAP_CACHE.mare; return a; }""")
    check('the egg follows the shrine when the map moves it', abs(r[0]-49.5)<0.02 and abs(r[1]-45.64)<0.02, r)
    r=pg.evaluate("""()=>RELICS.filter(r=>MISSIONS.some(m=>m.id===r.mission)).map(r=>{ store.set('hc-relics',{}); startMission(MISSIONS.find(m=>m.id===r.mission)); const c=G.ents.find(e=>e.relic===r.id); if(!c) return r.id+': not there'; if(r.site||r.stay||r.shrine) return ''; const W=G.map.w, seen=new Uint8Array(W*G.map.h), s=Math.floor(c.y/TILE)*W+Math.floor(c.x/TILE), q=[s]; seen[s]=1; let n=0; while(q.length){ const k=q.pop(); n++; for(const d of [1,-1,W,-W]) if(!seen[k+d]&&G.map.walk[k+d]){ seen[k+d]=1; q.push(k+d); } } return n>150?'':r.id+': shut in, '+n; }).filter(Boolean)""")
    check('every relic lies on free ground in its mission', not r, r)
    pg.goto(R+'/map-editor/index.html'); pg.wait_for_timeout(600)
    r=pg.evaluate("()=>{ const m=GAME_MAPS.mare; load(m.layout,{...m,key:'mare'}); const J=JSON.parse(exportJSON()); return [J.doorNames, J.furniture.some(f=>f[0]==='shrine'), new Function('MAPS',exportCode()+';return MAPS.mare.doorNames')({})]; }") if pg.evaluate("()=>typeof exportCode==='function'") else None
    check('the Map Editor keeps the shrine and the name over the door', r and r[0]==r[2] and r[0].get('68,12')=='MINE OFFICE' and r[1], r)
    b.close()
print(errs); print('ALL OK' if ok and not errs else 'FAILED')
