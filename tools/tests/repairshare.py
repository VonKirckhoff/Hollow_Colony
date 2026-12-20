# Several Engineers (Dec 2026): each takes a repair of his own, the most urgent first (Sentry Gun, Relay Tower, the rest, Barricade), and they only
# work on the same thing when nothing else needs mending. Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; res=[]
HEAD='''()=>{ const out=[], ok=(c,n)=>out.push((c?'OK ':'FAIL ')+n);
  startMission(MISSIONS.find(m=>m.id==='hold-kappa')); const G=__hc.G, m=G.map; G.swarm&&(G.swarm.off=true); for(const e of G.ents) if(e.kind==='unit'||e.type==='hive') e.dead=true;
  let O=null; for(let y=6;y<m.h-6&&!O;y++) for(let x=9;x<m.w-9&&!O;x++){ let o=true; for(let dy=-4;dy<=4&&o;dy++) for(let dx=-7;dx<=7;dx++) if(!walkableT(x+dx,y+dy)||G.block[(y+dy)*m.w+x+dx]) o=false; if(o&&!G.ents.some(b=>!b.dead&&b.kind==='building'&&b.faction==='corps'&&Math.hypot(b.tx-x,b.ty-y)<15)) O={x,y}; }
  if(!O) return 'FAIL no open ground';
  const B=(t,dx,dy,f)=>{ const b=makeBuilding(t,'corps',O.x+dx,O.y+dy,true); b.hp=b.maxHp*(f??0.5); return b; };
  const E=(dx,dy)=>{ const e=makeUnit('engineer','corps',(O.x+dx+.5)*TILE,(O.y+dy+.5)*TILE); e.quiet=true; return e; };
  const run=s=>{ for(let i=0;i<s*30;i++){ __hc.update(1/30); for(const x of G.ents) if(x.faction==='swarm'&&x.kind==='unit') x.dead=true; } };
  const tg=e=>e.order&&e.order.target, full=b=>b.hp>=b.maxHp; '''
TAIL=''' return out.join('\\n'); }'''
CASES=[
('a repair each','''const c1=B('barricade',-2,0), c2=B('barricade',2,0), a=E(-1,2), b=E(-0.5,2); let same=0; for(let i=0;i<40;i++){ run(0.25); if(tg(a)&&tg(a)===tg(b)&&!full(c1)&&!full(c2)) same++; } ok(same===0,'never on the same one ('+same+')'); run(15); ok(full(c1)&&full(c2),'both whole');'''),
('the order of work','''const c=B('barricade',0,1), r=B('relay',-4,-1), s=B('sentry',4,-1), a=E(0,2), seen=[]; for(let i=0;i<200;i++){ run(0.25); const t=tg(a); if(t&&t.type&&seen[seen.length-1]!==t.type) seen.push(t.type); } ok(seen.join()==='sentry,relay,barricade','sentry, relay, barricade ('+seen+')'); ok(full(c)&&full(r)&&full(s),'all whole');'''),
('two: sentry and relay before the barricade','''const c=B('barricade',0,1), r=B('relay',-4,-1), s=B('sentry',4,-1), a=E(0,2), b=E(1,2); run(1); const t=[tg(a),tg(b)]; ok(t.includes(s)&&t.includes(r),'one on each ('+t.map(x=>x&&x.type)+')');'''),
('something more urgent','''const c=B('barricade',0,0,0.2), s=B('sentry',4,0,1), a=E(0,1); run(2); ok(tg(a)===c,'on the barricade'); s.hp=s.maxHp*0.5; run(1); ok(tg(a)===s,'over to the sentry'); run(25); ok(full(s)&&full(c),'and back to the barricade afterwards');'''),
('the nearest one switches','''const c=B('barricade',-4,0,0.1), d=B('barricade',2,0,0.1), s=B('sentry',4,0,1), a=E(-4,1), b=E(2,1); run(1.5); s.hp=s.maxHp*0.3; run(1.5); ok(tg(b)===s&&tg(a)===c,'only the near one');'''),
('only one thing to mend','''const s=B('sentry',0,0,0.1), a=E(-2,1), b=E(2,1); run(2); ok(tg(a)===s&&tg(b)===s,'together'); const c=B('barricade',3,0); run(1); ok((tg(a)===s)!==(tg(b)===s)&&[tg(a),tg(b)].includes(c),'a second one: they split up');'''),
('your order','''const c=B('barricade',-3,0,0.2), s=B('sentry',3,0,0.5), a=E(-3,2); selectEntities([a]); smartCommand(c.x,c.y); run(3); ok(tg(a)===c,'a repair you order is finished first'); run(30); ok(full(c)&&full(s),'then the sentry');'''),
('your order to two','''const c=B('barricade',-3,0,0.2), s=B('sentry',2,0,0.2), a=E(-3,2), b=E(-2,2); selectEntities([a,b]); smartCommand(c.x,c.y); run(1.5); ok([tg(a),tg(b)].includes(c)&&[tg(a),tg(b)].includes(s),'one does it, the other takes the sentry'); s.hp=s.maxHp; run(2); c.hp=c.maxHp*0.2; run(1.5); ok(tg(a)===c&&tg(b)===c,'nothing else left: both');'''),
('defensive, save and load','''const s=B('sentry',-2,0,0.2), c=B('barricade',2,0,0.2), a=E(0,1), b=E(0,2); a.stance=b.stance='hold'; run(1); const ids=[a.id,b.id]; ok(tg(a)!==tg(b)&&tg(a)&&tg(b),'each his own'); ok(saveGame(),'saved'); goMenu('menu'); ok(loadGame(),'loaded'); const [x,y]=ids.map(i=>__hc.G.ents.find(e=>e.id===i)); for(let i=0;i<30;i++) __hc.update(1/30); ok(tg(x)&&tg(y)&&tg(x)!==tg(y)&&tg(x).hp>0,'still each his own');'''),
]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1366,'height':800}); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ ui.roster=ui.roster||{}; ui.roster.self=ui.roster.self||{name:'Test',sex:'m'}; ui.shots=false; }")
    for n,body in CASES: r=pg.evaluate(HEAD+body+TAIL); print('--',n); print(r); res.append(r)
    b.close()
print('errors',errs[:5]); print('ALL OK' if all('FAIL' not in r for r in res) and not errs else 'SOME FAILED')
