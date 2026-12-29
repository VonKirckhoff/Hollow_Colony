# Less text on the screen (late Dec 2026): no wave alert or horn, no "under attack" text, a new objective without a message, at most MSG_TIME.max messages,
# explanations once per campaign (hc-told), the radio log, the Osprey crew's shouts only heard. Must end with ALL OK.
from playwright.sync_api import sync_playwright
bad=[]
def ok(name,c,x=''):
    print(('OK   ' if c else 'BAD  ')+name,x); 
    if not c: bad.append(name)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1440,'height':860}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///home/claude/hollow_colony/index.html'); pg.wait_for_timeout(700); pg.evaluate("()=>{ diffCap=()=>null; }")
    pg.evaluate("""()=>{ window.start=id=>{ __hc.startMission(MISSIONS.find(m=>m.id===id)); const G=__hc.G; if(typeof showcaseEnd==='function') showcaseEnd(); G.paused=true; return G; };
      window.T=s=>{ const G=__hc.G; G.paused=false; for(let i=0;i<s*20;i++) __hc.update(0.05); hudTick(); G.paused=true; };
      window.snd=[]; const pl=SFX.play; SFX.play=(...a)=>{ snd.push(a[0]); return pl.apply(SFX,a); };
      window.txt=()=>G.msgs.map(m=>m.text).join(' | '); }""")
    J=pg.evaluate
    r=J("()=>{ start('hold-kappa'); T(1); snd.length=0; const n=G.msgLog.length, w=launchWave(300,G.ents.find(e=>e.faction==='corps'&&e.kind==='unit')); return [w.length, snd.includes('horn'), G.msgLog.slice(n).filter(m=>/wave|movement/i.test(m.text)).length]; }")
    ok('a wave: no horn, no alert',r[0]>0 and not r[1] and r[2]==0,r)
    r=J("""()=>{ const u=G.ents.find(e=>e.faction==='corps'&&e.kind==='unit'), n=G.msgLog.length; G.alertT=-99; G.pings=[]; snd.length=0; raiseAlert(u); const a=[G.msgLog.length-n,G.pings.length,snd.includes('alarm')];
      const b=G.ents.find(e=>e.faction==='corps'&&e.kind==='building'&&!e.def.ground); G.cam.x=b.x-viewW()/2; G.cam.y=b.y-viewPlayH()/2; G.alertT=-99; raiseAlert(b); a.push(G.msgLog.length-n);
      G.cam.x=b.x+3000; G.alertT=-99; raiseAlert(b); a.push(G.msgLog.length-n, G.msgs.at(-1).text); return a; }""")
    ok('under attack: ping and alarm, text only for a building off the screen',r[:3]==[0,1,True] and r[3]==0 and r[4]==1,r)
    r=J("""()=>{ start('hold-kappa'); T(8); G.msgs=[]; G.msgQ=[]; const n=G.msgLog.length; for(let i=1;i<=4;i++) say('A','line '+i+' '+'x'.repeat(60)); hudTick(); const a=[G.msgs.length,G.msgQ.length,document.querySelectorAll('#comms .msg').length];
      say('Alert','now','alert'); a.push(G.msgs.some(m=>m.text==='now'),G.msgs.length,G.msgLog.length-n); return a; }""")
    ok('two at most, the rest waits, an alert does not',r==[2,2,2,True,2,5],r)
    r=J("""()=>{ const seen=new Set(); for(let i=0;i<60;i++){ T(0.5); G.msgs.forEach(m=>seen.add(m.text.slice(0,6))); if(G.msgs.length>2) seen.add('TOO MANY'); } return [[...seen],G.msgQ.length]; }""")
    ok('the waiting ones come after it','line 3' in r[0] and 'TOO MANY' not in r[0] and r[1]==0,r)
    r=J("""()=>{ localStorage.removeItem('hc-told'); start('hold-kappa'); sayOnce('lure','K','bait one'); start('burn-the-brood'); sayOnce('lure','K','bait two'); const a=[G.msgLog.some(m=>/bait/.test(m.text))]; forgetTold(); sayOnce('lure','K','bait three'); a.push(G.msgLog.some(m=>/bait/.test(m.text))); return a; }""")
    ok('an explanation once per campaign, again after a reset',r==[False,True],r)
    r=J("""()=>{ start('dust-landing'); T(2); const G=__hc.G; G.api.addObjective('zz','Do a thing (T) · salvage 1/2'); hudTick(); const li=[...document.querySelectorAll('#obj-list li')].at(-1); const a=[li.className,G.msgs.some(m=>/Do a thing/.test(m.text)),G.msgLog.some(m=>/Do a thing/.test(m.text))];
      G.api.complete('zz'); a.push(document.querySelector('#obj-band .ob-s').textContent); return a; }""")
    ok('a new objective: lit in the list, in the log, no message','newobj' in r[0] and not r[1] and r[2] and r[3]=='Do a thing',r)
    r=J("""()=>{ start('dust-landing'); const G=__hc.G; for(const u of G.ents) if(u.faction==='corps') u.invuln=true; T(200); return [G.ents.filter(e=>!e.dead&&e.faction==='swarm'&&e.kind==='unit'&&e.role==='wave').length,G.msgLog.filter(m=>/wave/i.test(m.text)).length]; }""")
    ok('Dust Landing, doors shut, 200 s: the parties gather behind the doors, without a message',r[0]>=8 and r[1]==0,r)
    r=J("""()=>{ start('night-shift'); T(1); const G=__hc.G, u=G.ents.find(e=>e.kind==='unit'&&e.faction==='corps'), said=[], sp=speak; speak=(a,l)=>said.push(l); const m=G.msgs.length+G.msgQ.length, b=G.barks.length; snd.length=0;
      ospreyShout(u,['Grenade out!']); speak=sp; return [said,G.msgs.length+G.msgQ.length-m,G.barks.length-b,snd.includes('chirp'),G.msgLog.at(-1).text]; }""")
    ok('the Osprey crew shouts: heard, no message, no bubble',r==[['Grenade out!'],0,0,True,'Grenade out!'],r)
    r=J("""()=>{ start('dust-landing'); T(3); const s=encodeGame(); localStorage.setItem('hc-save',JSON.stringify(s)); const n=G.msgLog.length; goMenu('menu'); loadGame(); return [n,__hc.G.msgLog.length]; }""")
    ok('the log travels with a save',r[0]>0 and r[1]==r[0],r)
    r=J("()=>{ start('dust-landing'); T(1); const G=__hc.G; G.api.setSwarm({ aggro:7 }); const a=[G.swarm.cfg.aggro]; start('dust-landing'); a.push(__hc.G.swarm.cfg.aggro); return a; }")
    ok('a restart puts the hives back as they were (setSwarm)',r==[7,0],r)
    J("()=>{ start('dust-landing'); T(14); const G=__hc.G; G.api.addObjective('kit','Engineer: pick up the breaching kit'); hudTick(); G.paused=false; }"); pg.wait_for_timeout(500); pg.screenshot(path='/tmp/lesstext_game.png')
    J("()=>{ for(let i=0;i<16;i++) note('Sgt. Kessler','Extra line '+i,i%5?'':'alert'); pause(true); }"); pg.screenshot(path='/tmp/lesstext_pause.png'); pg.click('#p-log'); pg.wait_for_timeout(200); pg.screenshot(path='/tmp/lesstext_log.png')
    r=J("()=>[!document.querySelector('#s-log').hidden,document.querySelectorAll('#log-list .msg').length]"); ok('Radio log opens',r[0] and r[1]>16,r)
    pg.keyboard.press('Escape'); r=J("()=>!document.querySelector('#s-pause').hidden"); ok('Esc goes back to the pause menu',r)
    r=J("()=>{ ui.campSide='swarm'; const L=SWARM_MISSIONS, bad=L.filter((m,i)=>{ openBriefing(i); return /Difficulty makes|%/.test(document.querySelector('#b-text').textContent); }).length; goMenu('manual'); return [L.length,bad,document.querySelector('#manual-swarmdiff').innerText.replace(/\\s+/g,' ')]; }")
    ok('Mycelium briefings without the difficulty numbers; they are in the Field Manual',r[0]>5 and r[1]==0 and '135%' in r[2],r)
    ok('no page errors',not errs,errs); b.close()
print('ALL OK' if not bad else 'BAD: '+', '.join(bad))
