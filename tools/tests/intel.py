# Intel: the new entries (Structures, Swarm, Other, Rogue Strain), the moving pictures (21b-intel-anim.js) and that every tab
# fits on one screen without scrolling (also on 1024x768), and the tabs and the Back row never move when you pick another entry (Dec 2026). Must end with ALL OK.
from playwright.sync_api import sync_playwright
errs=[]; res=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    for vw,vh in [(1366,800),(1024,768)]:
        pg=b.new_page(viewport={'width':vw,'height':vh}); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and 'TUNNEL' not in m.text else None)
        pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(500); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        r=pg.evaluate("""()=>{ const out=[], ok=(c,m)=>out.push((c?'OK   ':'FAIL ')+m); try{
          ui.intelFrom='menu'; goMenu('intel');
          const S=INTEL_TABS.find(t=>t.id==='struct'), W=INTEL_TABS.find(t=>t.id==='swarm'), O=INTEL_TABS.find(t=>t.id==='other');
          for(const k of ['medtent','terminal','uplink','chargesite','door','wreck','rubble']) ok(S.buildings.includes(k),'Structures: '+k);
          for(const k of ['relaypad','salvage','stabcase']) ok(S.extras.includes(k)&&INTEL_EXTRA[k],'Structures: '+k);
          { const T=INTEL_TABS.find(t=>t.id==='terrain'), txt=k=>{ intelTab='terrain'; intelSel.terrain=T.extras.indexOf(k); buildIntel(); return document.querySelector('#intel-grid').textContent; };
            ok(T&&['slabrock','mirrorpool','sappool','rockisland'].every(k=>T.extras.includes(k)&&INTEL_EXTRA[k]&&TERR_PIC[k]),'Terrain: four entries, each with its piece of map');
            const F=TERRAIN_FX, s0=F.sap.heal; ok(txt('slabrock').includes('+'+F.rock.sight+' tiles')&&txt('mirrorpool').includes(Math.round(F.mirror.slow*100)+'%')&&txt('sappool').includes(s0+' HP/s'),'Terrain: the numbers on the cards'); F.sap.heal=9; ok(txt('sappool').includes('9 HP/s'),'Terrain: the numbers come from TERRAIN_FX'); F.sap.heal=s0;
            let up=-9, lo=9; for(let t=0;t<14;t+=0.1){ const a=terrWalk('slabrock',t), b=terrWalk('mirrorpool',t); up=Math.max(up,a.h); lo=Math.min(lo,b.h); } ok(up>0.15&&lo<-0.2,'Terrain: the Trooper goes up on the rock and down in the pool');
            terrFoe(0); const f=terrFoe(terrPiece('rockisland').hit); ok(f.k==='mirror'&&f.fire,'Terrain: the Scuttler is shot in the water round the rock');
            const N=[...document.querySelectorAll('.note b')].map(b=>b.textContent); ok(['Slab rock','Mirror pools','Sap pools','Station ruins'].every(n=>N.includes(n)),'Field Manual: slab rock, pools and station ruins'); }
          { const I=INTEL_TABS.find(t=>t.id==='infra'), txt=k=>{ intelTab='infra'; intelSel.infra=I.extras.indexOf(k); buildIntel(); return document.querySelector('#intel-grid').textContent; };
            ok(I&&['piperun','manifold','rupturedmain','tanks','habwall','concwall'].every(k=>I.extras.includes(k)&&INTEL_EXTRA[k]&&INFRA_PIC[k]),'Infrastructure: six entries, each with its piece of map');
            ok(/pass over it/.test(txt('manifold'))&&['tanks','habwall','concwall'].every(k=>/stopped/.test(txt(k))),'Infrastructure: bullets and sight as in FIRE_BLOCK');
            ok(/walk under it/.test(txt('piperun'))&&['manifold','rupturedmain','tanks','habwall','concwall'].every(k=>/blocks the way/.test(txt(k))),'Infrastructure: only the high run can be walked under');
            ok(infraPiece('piperun').leaks.length===1&&infraPiece('tanks').L.silos.length===2&&infraPiece('tanks').L.silos.filter(s=>s.dmg).length===1&&infraPiece('tanks').L.silos.every(s=>s.ports.length===1),'Infrastructure: a torn pipe that leaks, a whole and a torn pair of tanks, the run between them bolted on at both ends');
            const t0=document.querySelector('#intel-tabs').offsetHeight; ok(t0<45,'the eight tabs stand on one row ('+t0+' px)'); }
          ok(W.buildings.includes('shaft')&&W.extras.includes('heart'),'Swarm: Brood Shaft and Her Seed'); ok(O.extras.includes('raiders'),'Other: the raiders');
          for(const [k,w] of [['herdbull','Charge'],['herdcalf','Drags to a Medic']]){ intelTab='other'; intelSel.other=1+O.extras.indexOf(k); buildIntel(); ok(document.querySelector('#intel-grid').textContent.includes(w)&&iaPlan(k),'Other: the herd, '+k); }
          ok(ROGUE_INTEL.some(x=>x.id==='choirpod'),'Rogue Strain: the Choir Pod');
          { const keep=devUnlock; devUnlock=false; intelTab='rogue'; buildIntel(); const g=document.querySelector('#intel-grid').textContent;
            ok(document.querySelectorAll('#intel-list [data-isel]').length===0&&/Classified/.test(g)&&!/Order 10|Heir|Kerckhoffs/.test(g),'Rogue Strain locked: only a lock, nothing of the story'); devUnlock=true; }
          for(const T of INTEL_TABS){ intelTab=T.id; const n=()=>document.querySelectorAll('#intel-list [data-isel]').length; intelSel[T.id]=0; buildIntel(); const N=n();
            const pos=()=>Math.round(document.querySelector('#intel-back').getBoundingClientRect().top)+'/'+Math.round(document.querySelector('#intel-tabs').getBoundingClientRect().top)+'/'+document.querySelector('#s-intel').scrollTop, P=new Set(), moved=[];
            for(let i=0;i<N;i++){ intelSel[T.id]=i; buildIntel(); const q=pos(); if(P.size&&!P.has(q)) moved.push(i); P.add(q); }
            ok(P.size<=1,T.name+': the tabs and the Back row stay put for every entry'+(moved.length?' (moved at '+moved.join(',')+')':''));
            ok(document.querySelector('#intel-back').getBoundingClientRect().bottom<=innerHeight+1,T.name+': the Back row on screen');
            const L=document.querySelector('#intel-list').getBoundingClientRect(), C=document.querySelector('#intel-grid').getBoundingClientRect();
            ok(L.bottom<=innerHeight&&C.bottom<=innerHeight+1,T.name+': '+N+' entries fit on one screen ('+Math.round(Math.max(L.bottom,C.bottom))+' of '+innerHeight+')');
            const pics=[...document.querySelectorAll('#intel-list .pic')], moving=pics.filter(p=>p.querySelector('canvas.ianim'));
            if(!T.relics) ok(moving.length===pics.length,T.name+': every entry in the list moves ('+moving.length+'/'+pics.length+')');
            if(!T.relics) ok(!!document.querySelector('#intel-grid .pic canvas.ianim'),T.name+': and the big picture'); }
          /* every scene key in use draws without error, and it changes over time */
          const keys=[...new Set([...document.querySelectorAll('[data-anim]')].map(e=>e.dataset.anim).concat(Object.keys(INTEL_SCENES),['crew_trooper','crew_gunner','crew_pyro','crew_medic','crew_engineer','vial:#8dff4a','vial:#c38bff','art:relic']))];
          let bad=[], still=[]; for(const k of keys){ const f=document.createElement('canvas'); f.width=f.height=48; const c=f.getContext('2d'), sc=intelScene(k);
            const shot=t=>{ c.clearRect(0,0,48,48); try{ sc(c,t); }catch(e){ bad.push(k+': '+e.message); } return f.toDataURL(); };
            const a=shot(0.1), b2=shot(0.9), c3=shot(2.3); if(a===b2&&b2===c3) still.push(k); }
          ok(!bad.length,'every scene draws ('+keys.length+')'+(bad.length?': '+bad.join('; '):''));
          ok(!still.length,'every scene moves'+(still.length?': not '+still.join(', '):''));
          /* the raiders get their name after Night Shift */
          delete ui.progress.results['night-shift']; ok(intelExtraDef('raiders').name==='Unidentified raiders','before Night Shift: unidentified raiders');
          recordWin('night-shift','normal',500,false); ok(intelExtraDef('raiders').name==='The Osprey crew'&&/Order 9/.test(intelExtraDef('raiders').role),'after it: the Osprey crew, Order 9');
          intelTab='other'; intelSel.other=3; buildIntel(); ok(/The Osprey crew/.test(document.querySelector('#intel-grid').textContent),'the card says so');
          goMenu('menu'); ok(!iaLoopOn||document.getElementById('s-intel').hidden,'the loop stops when Intel closes');
        }catch(e){ out.push('FAIL error '+e.message+' '+(e.stack||'').split('\\n')[1]); } return out.join('\\n'); }""")
        print('--',vw,vh); print(r); res.append(r); pg.close()
    b.close()
allok=all('FAIL' not in r for r in res) and not errs
print('errors',errs[:5]); print('ALL OK' if allok else 'SOME FAILED')
