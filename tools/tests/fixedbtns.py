# Buttons keep their place: releasing a formation does not shift the command card, switching 2D/3D does not shift the top bar.
from playwright.sync_api import sync_playwright
errs=[]; ok=True
J=lambda pg,s: pg.evaluate(s)
def check(n,c,v=''):
    global ok; print(n,'OK' if c else 'FAIL',v); ok&=bool(c)
POS="""()=>{ const o={}; for(const b of document.querySelectorAll('#cmdcard .cmd, #topbar .tb-btn')){ const r=b.getBoundingClientRect(); o[(b.id||b.dataset.key)]=[Math.round(r.x),Math.round(r.y),getComputedStyle(b).visibility]; } return o; }"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']); pg=b.new_page(viewport={'width':1366,'height':800})
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.evaluate("()=>{ diffCap=()=>null; }"); pg.wait_for_timeout(400); pg.keyboard.press('Enter')
    J(pg,"()=>{ localStorage.removeItem('hc-view3d'); startMission(MISSIONS.find(m=>m.id==='hold-kappa')); }")
    pg.wait_for_timeout(300); pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); const us=__hc.G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'); selectEntities(us,false); }"); pg.wait_for_timeout(300)
    none=J(pg,POS)
    for k,name in (('z','circle'),('v','square')):
        pg.keyboard.press(k); pg.wait_for_timeout(300); on=J(pg,POS)
        pg.screenshot(path='/home/claude/fixed-'+name+'.png')
        pg.keyboard.press(k); pg.wait_for_timeout(300); off=J(pg,POS)
        check(name+': E is there with and without formation', 'E' in on and 'E' in off, [on.get('E'),off.get('E')])
        check(name+': no command button moves when released', all(on[x][:2]==off.get(x,[0,0])[:2] for x in on), {x:(on[x],off.get(x)) for x in on if on[x][:2]!=off.get(x,[0,0])[:2]})
    check('same places as before any formation', all(none[x][:2]==off[x][:2] for x in none))
    E=J(pg,"()=>{ const c=CMDS.find(c=>c.key==='E'); return [!!c.off,c.cost]; }")
    check('E greyed out without a formation', E[0] and not E[1], E)
    pg.keyboard.press('F3'); pg.wait_for_timeout(1200); d3=J(pg,POS)
    pg.screenshot(path='/home/claude/fixed-3d.png')
    pg.keyboard.press('F3'); pg.wait_for_timeout(600); d2=J(pg,POS)
    pg.screenshot(path='/home/claude/fixed-2d.png')
    tb=['btn-follow','btn-view','btn-turn-l','btn-turn-r','btn-speed','btn-menu']
    check('turn buttons visible in 3D, hidden in 2D', d3['btn-turn-l'][2]=='visible' and d2['btn-turn-l'][2]=='hidden', [d3['btn-turn-l'],d2['btn-turn-l']])
    check('top bar buttons keep their place 2D/3D', all(d3[x][:2]==d2[x][:2] for x in tb), {x:(d3[x],d2[x]) for x in tb})
    # playing the Swarm: the Batch row is always there, so Select all and the other Orders keep their place while a batch grows
    J(pg,"()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-siege')); }"); pg.wait_for_timeout(500)
    J(pg,"()=>{ if(ui.mode==='pause') pause(false); __hc.G.swarm.biomass=2000; selectEntities([],false); G.selDirty=true; renderCmdCard(); }"); pg.wait_for_timeout(300)
    s0=J(pg,POS)
    J(pg,"()=>{ swarmBreed('crawler'); swarmBreed('drone',3); renderCmdCard(); if(!nestHive().batch.items.length) throw 'no eggs'; }"); pg.wait_for_timeout(300)
    s1=J(pg,POS); check('swarm: eggs show in the Batch row', J(pg,"()=>CMDS.filter(c=>c.row==='Batch').length===3")); pg.screenshot(path='/home/claude/fixed-swarm-batch.png')
    J(pg,"()=>{ batchReleaseAll(); renderCmdCard(); }"); pg.wait_for_timeout(300); s2=J(pg,POS)
    J(pg,"()=>{ const P=SWARM_PLAY.batch; for(let i=0;i<(P.grow+P.per*6+2)*10;i++) update(0.1); renderCmdCard(); }"); pg.wait_for_timeout(300); s3=J(pg,POS)
    pg.screenshot(path='/home/claude/fixed-swarm-empty.png')
    keys=['^A','A','G','H','B','T','Q','W','E','R','Space']
    check('swarm: Batch row there without eggs', J(pg,"()=>!!CMDS.find(c=>c.row==='Batch'&&c.key==='Space'&&c.off)"))
    for nm,st in (('eggs in the batch',s1),('batch growing',s2),('hatched',s3)):
        check('swarm: buttons keep their place, '+nm, all(k in s0 and k in st and s0[k][:2]==st[k][:2] for k in keys), {k:(s0.get(k),st.get(k)) for k in keys if s0.get(k,[0,0])[:2]!=st.get(k,[1,1])[:2]})
    # The Graft: Take root (F) and Find me (X) sit in the Orders row for the whole mission, so no row comes or goes
    # while your creature is an egg, a cocoon, a Husk, or dead, or while there is a Seedling or not (Nov 2026)
    J(pg,"()=>{ startMission(SWARM_MISSIONS.find(m=>m.id==='swarm-graft')); if(ui.mode==='pause') pause(false); G.vars.cardOpen=false; selectEntities([],false); renderCmdCard(); }"); pg.wait_for_timeout(300)
    g0=J(pg,POS); gk=['F','X','T','A','G','H','B','^A','Q','W','E','R','Space']
    states=[]
    for t in range(8):
        J(pg,"()=>{ for(let i=0;i<150;i++) update(0.1); G.vars.cardOpen=false; renderCmdCard(); }"); states.append(('t'+str(t),J(pg,POS)))
    J(pg,"()=>{ const a=G.avatar; const u=makeUnit('husk','swarm',a.x,a.y); u.stage=HUSK_STAGES.length-1; u.role='avatar'; a.dead=true; setAvatar(u); G.vars.seedPhase=true; G.over=null; renderCmdCard(); }"); states.append(('husk',J(pg,POS)))
    J(pg,"()=>{ for(const e of G.ents) if(e.graftSeed) e.dead=true; const n=hives()[0]; const s=makeUnit('seedling','swarm',n.x+40,n.y); s.graftSeed=true; s.role='brood'; selectEntities([s],false); renderCmdCard(); }"); states.append(('seedling selected',J(pg,POS)))
    # (Dec 2026) any Seedling the nest laid during the run is cleared first: there is only ever one
    check('graft: Take root lights up with the Seedling selected', J(pg,"()=>!CMDS.find(c=>c.key==='F').off"))
    J(pg,"()=>{ G.avatar.dead=true; selectEntities([],false); renderCmdCard(); }"); states.append(('husk dead',J(pg,POS)))
    check('graft: one row label each, no Avatar row', J(pg,"()=>[...document.querySelectorAll('#cmdcard .cmdlbl')].map(l=>l.textContent).join()")=='Brood,Batch,Orders')
    for nm,st in states:
        check('graft: buttons keep their place, '+nm, all(k in g0 and k in st and g0[k][:2]==st[k][:2] for k in gk), {k:(g0.get(k),st.get(k)) for k in gk if g0.get(k,[0,0])[:2]!=st.get(k,[1,1])[:2]})
    # (Dec 2026) the Corps card has one fixed place per button, whoever is selected: the squad, one man, a building or nobody; the panel beside it keeps its size
    CARD="""()=>{ const o={}, seen={}; for(const b of document.querySelectorAll('#cmdcard .cmd:not(.gap)')){ const r=b.getBoundingClientRect(), row=b.closest('.cmdrow').querySelector('.cmdlbl').textContent, k=row+'|'+b.querySelector('.key').textContent, n=seen[k]=(seen[k]||0)+1;
      o[k+(n>1?n:'')]=[r.x,r.y,r.width,r.height].map(v=>Math.round(v*10)/10); } for(const s of ['#selection','#cmdcard']){ const r=document.querySelector(s).getBoundingClientRect(); o[s]=[r.x,r.y,r.width,r.height].map(Math.round); } const c=document.querySelector('#cmdcard'); o.scroll=c.scrollHeight-c.clientHeight; return o; }"""
    for W in (1366,1920,1024,800):
        pg.set_viewport_size({'width':W,'height':800})
        for mid in ('hold-kappa','dust-landing','rogue-osprey-down'):
            pg.evaluate("id=>{ startMission([...MISSIONS,...(typeof ROGUE_MISSIONS!=='undefined'?ROGUE_MISSIONS:[])].find(m=>m.id===id)); if(ui.mode==='pause') pause(false); G.salvage=2000; }",mid)
            pg.wait_for_timeout(200)
            st={}
            def sel(name,f,after=''):
                n=J(pg,"()=>{ ui.placing=null; ui.picking=null; const us=G.ents.filter(e=>!e.dead&&e.faction==='corps'&&("+f+")(e)); selectEntities(us,false); "+after+" renderSelection(); renderCmdCard(); return us.length; }")
                if n or name=='nobody': st[name]=J(pg,CARD)
            sel('squad',"e=>e.kind==='unit'"); sel('nobody',"e=>false")
            for t in ('trooper','gunner','pyro','medic','engineer'): sel('one '+t,"e=>e===G.ents.find(x=>x.kind==='unit'&&x.faction==='corps'&&x.type==='"+t+"'&&!x.dead)")
            sel('two troopers',"e=>G.ents.filter(x=>x.kind==='unit'&&x.faction==='corps'&&x.type==='trooper'&&!x.dead).slice(0,2).includes(e)")
            sel('building',"e=>e===G.ents.find(x=>x.kind==='building'&&x.faction==='corps'&&!x.dead)")
            sel('placing',"e=>e.type==='engineer'","ui.placing={type:'relay'};")
            sel('carrying',"e=>e.type==='engineer'","for(const u of us) u.carry={type:'barricade',hp:100};")
            sel('setting up',"e=>e.type==='engineer'","ui.placing={type:'barricade',deploy:true};")
            ref=st['squad']; bad={}
            for n,o in st.items():
                for k,v in o.items():
                    if k in ref and v!=ref[k]: bad[n+' '+k]=(ref[k],v)
                miss=[k for k in ref if k not in o and not (n=='building' and k.startswith('Build|'))]
                if miss: bad[n+' missing']=miss
            check(f'{W} {mid}: every button in its place, {len(st)} selections', not bad, dict(list(bad.items())[:4]))
            check(f'{W} {mid}: nothing to scroll', ref['scroll']<=0, ref['scroll'])
            J(pg,"()=>{ for(const u of G.ents) if(u.carry) u.carry=null; ui.placing=null; }")
    pg.set_viewport_size({'width':1366,'height':800})
    pg.evaluate("()=>{ startMission(MISSIONS.find(m=>m.id==='hold-kappa')); if(ui.mode==='pause') pause(false); selectEntities([],false); renderCmdCard(); }")
    g=J(pg,"""()=>{ const gh=k=>document.querySelector('#cmdcard .ghost[data-ghost="'+k+'"]'); const b=gh('Build|R'); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));
      const r=[!!b,!!ui.placing,!!CMDS.find(c=>c.key==='R'),b.dataset.tip]; const en=G.ents.find(e=>e.type==='engineer'&&!e.dead); G.salvage=500; selectEntities([en],false); ui.placing={type:'relay'}; renderCmdCard();
      const lit=document.querySelector('#cmdcard .cmd.active'); r.push(lit.dataset.key,lit.closest('.cmdrow').querySelector('.cmdlbl').textContent,!!document.querySelector('#cmdcard [data-key="Esc"]')); ui.placing=null; return r; }""")
    check('a dark button does nothing and says what it needs; placing lights the Build button itself', g==[True,False,False,'Relay Tower|Select an Engineer first.','R','Build',True], g)
    # (Dec 2026) Save formation (F) and Your own (Y) are gone: the row closes up, E right after W, and the keys do nothing; an old save in that formation loads loose
    for n,f in (('squad',"e=>e.kind==='unit'"),('nobody',"e=>false")):
        r=J(pg,"()=>{ selectEntities(G.ents.filter(e=>!e.dead&&e.faction==='corps'&&("+f+")(e)),false); renderCmdCard(); const l=[...document.querySelectorAll('#cmdcard .cmdrow')].find(r=>r.querySelector('.cmdlbl').textContent==='Form.'); return [...l.querySelectorAll('.cmd')].map(b=>b.classList.contains('gap')?'gap':b.querySelector('.key').textContent).join(); }")
        check('the Formation row is Z X V I W E, '+n, r=='Z,X,V,I,W,E', r)
    J(pg,"()=>{ selectEntities(G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.kind==='unit'),false); renderCmdCard(); }"); pg.keyboard.press('z'); pg.wait_for_timeout(200)
    pg.keyboard.press('f'); pg.keyboard.press('y'); pg.wait_for_timeout(200)
    check('F and Y do nothing', J(pg,"()=>myUnits().every(u=>u.formation&&u.formation.shape==='circle')&&!localStorage.getItem('hc-myform')"))
    g=J(pg,"""()=>{ const us=myUnits(), n=us.length; G.groups['1']=[...us]; us[0].formation.shape='custom'; G.groupForm={1:us[0].formation}; saveGame(); const ok=loadGame(); if(ui.mode==='pause') pause(false);
      const me=G.ents.filter(e=>e.kind==='unit'&&e.faction==='corps'&&!e.dead); const loose=me.every(u=>!u.formation)&&!G.groupForm['1']; selectEntities(me,false); setFormation('wedge'); for(let i=0;i<50;i++) update(0.1); renderSelection(); renderCmdCard();
      return [ok,me.length===n,loose,me.every(u=>u.formation&&u.formation.shape==='wedge')]; }""")
    check('an old save in the own formation loads loose and can form up again', g==[True]*4, g)
    pg.screenshot(path='/home/claude/fixed-formation-row.png')
    # (Dec 2026) every row label fits its column (Michroma is wide: run with the font installed, else a fallback is measured)
    J(pg,"()=>{ startMission(MISSIONS.find(m=>m.id==='burn-the-brood')); if(ui.mode==='pause') pause(false); selectEntities(G.ents.filter(e=>!e.dead&&e.faction==='corps'&&e.kind==='unit'),false); }")
    LBL="()=>[...document.querySelectorAll('#cmdcard .cmdlbl')].filter(l=>l.scrollWidth>l.clientWidth).map(l=>l.textContent+' '+l.scrollWidth+'>'+l.clientWidth)"
    for W in (1920,1366,1024,800):
        pg.set_viewport_size({'width':W,'height':800}); J(pg,"()=>{ renderCmdCard(); }"); a=J(pg,LBL)
        J(pg,"()=>{ window.__keep=G.sel; selectEntities(G.ents.filter(e=>e.kind==='building'&&e.def.reinforce&&!e.dead),false); renderCmdCard(); }"); n=J(pg,"()=>[...document.querySelectorAll('#cmdcard .cmdlbl')].map(l=>l.textContent).join()"); c=J(pg,LBL)
        pg.screenshot(path=f'/home/claude/labels-{W}.png')
        J(pg,"()=>{ selectEntities(window.__keep,false); renderCmdCard(); }")
        check(f'{W}: row labels fit their column', not a and not c and 'Form.' in n and 'Drop' in n and 'Dropship' not in n, [a,c,n])
    pg.set_viewport_size({'width':1366,'height':800})
    check('no errors', not errs, errs[:3])
    print('ALL OK' if ok else 'SOME FAILED')
