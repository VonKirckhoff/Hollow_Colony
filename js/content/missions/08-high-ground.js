'use strict';
/* Mission 8: High Ground
   Dec 2026: the beacons can be torn down (start.beacons, 10b-beacons.js): an Engineer sets each one up, the Brood goes for every beacon that is online,
   a torn-down one stalls the upload until an Engineer has set it up again. Before the upload small groups test the beacons you hold (raid…).
   Drops only with a Relay Tower on one of the two pads next to the Command Post (landingZone.relay, HG_PADS), and once an Engineer has mended the
   torn gas tanks (U on the map, landingZone.mended, hgTanks: found on the map itself, so they may be moved in the Map Editor; no tanks = nothing to mend). */
const HIGH_GROUND = { cap:14, every:35, budget:55, grow:5, maxWave:110, second:0.7, counter:60, raidFirst:60, raidEvery:80, raidBudget:32 };
const HG_PADS = [ {x:36,y:52}, {x:49,y:48} ];
const hgTanks=()=>{ const R=MAPS.high.layout; for(let y=0;y<R.length;y++){ const x=R[y].indexOf('U'); if(x>=0) return {x,y}; } return null; };
const hgUp=()=>beacons().filter(b=>b.owned);
const hgEngineer=()=>G.ents.some(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.def.builder)||G.ents.some(e=>!e.dead&&e.kind==='building'&&(e.queue||[]).includes('engineer'))||G.ents.some(e=>!e.dead&&e.flight&&e.flight.cargo.includes('engineer'));
MISSIONS.push(
  {
    id:'high-ground', title:'High Ground', map:'high',
    summary:'Set up three uplink beacons on the Selene Highlands and keep them standing while the data goes out.',
    briefing:[
      'The Matron is dead, but her brood still covers the Selene Highlands. Dr. Maas needs to send her research to Earth, and only the old uplink beacons on the three plateaus can reach that far. Today the Earth slides in front of the sun, and for a few hours the highlands lie in its red shadow.',
      'The beacons stand on open ground, so the brood can reach them from every side. The brood has dug shafts by its four hives: burn a hive and the brood keeps coming up out of its shaft.',
      'Only an Engineer can bring a beacon online. Set up all three, then keep them standing until the upload is complete. The Mycelium\'s Brood will tear down what you leave alone; an Engineer can set a fallen beacon up again, but the upload waits for him.',
      'Train troops at the Command Post. The Landing Zone has no signal and no gas: before the Icarus can bring anyone, build a Relay Tower on one of the two pads next to the Command Post and have an Engineer repair the torn gas tanks. You can field at most twenty-four.'
    ],
    limits:{ sentry:8 },
    repairStay:true,   /* Dec 2026: a repair (tanks, pipes, a beacon) ordered with the whole squad sends only the Engineers, the rest keep their places, as in Dust Landing */
    landingZone:{ tx:50, ty:53, max:24, delay:25, relay:HG_PADS, mended:'tanks' },
    start:{ salvage:400, camera:'P', beacons:true,
      units:[ ['engineer','P',2], ['trooper','P',6], ['gunner','P',2], ['pyro','P',1], ['medic','P',2] ],
      buildings:[ ['hq','P'], ['sentry',{x:40,y:53}], ['sentry',{x:49,y:58}] ], hives:['a','b','c','d'], hiveHp:2,
      /* a shaft by every hive (two dug in the open, two old ones in the walls): when a hive is burnt, its shaft takes over (swarm.shaftHeirs), so the waves never stop.
         Every shaft has creep and an egg of its own: with all hives gone, the Mycelium still drags the dead there and turns them into Husks */
      shafts:[ {x:2,y:39,wall:'w',creep:3,eggs:1}, {x:86,y:38,wall:'e',creep:3,eggs:1}, {x:27,y:20,creep:3,eggs:1}, {x:63,y:21,creep:3,eggs:1} ],
      uplinks:[ ['1','West ridge'], ['2','East ridge'], ['3','Centre mesa'] ],
      swarmUnits:[ ['drone','1',5], ['crawler','1',3], ['spitter','1',1], ['drone','2',5], ['spitter','2',2], ['crawler','2',2], ['drone','3',6], ['spitter','3',2], ['brute','3',1] ] },
    swarm:{ shell:true, helpAt:1, lastBrood:60, hiveRage:0.6, biomass:70, rate:0.45, guardMax:5, guardEvery:13, shaftHeirs:true, waves:{ first:300, every:120, budget:55, growth:10 } },
    objectives:[
      { id:'take',   text:'Set up the three uplink beacons with an Engineer (0/3)' },
      { id:'relay',  text:'Build a Relay Tower next to the Command Post, so the dropship can find you' },
      { id:'tanks',  text:'Engineer: repair the torn gas tanks north-east of the Landing Zone, so the dropship can refuel' },
      { id:'hq',     text:'The Command Post must survive' }
    ],
    triggers:[
      { when:g=>g.vars.phase2 && g.vars.next && g.time>g.vars.next-29.5 && !g.vars.firstWave, do:g=>{ g.vars.firstWave=true; } },
      { when:g=>g.time>0.3, do:g=>{ g.marker('u1','1','Uplink'); g.marker('u2','2','Uplink'); g.marker('u3','3','Uplink'); } },
      { when:g=>g.time>1,  do:g=>g.say('Cmdr. Varga','Three beacons, wide open ground. Take them one at a time.') },
      { when:g=>g.time>12, do:g=>g.say('Sgt. Kessler','Clear the ground round a beacon and send an Engineer to it: right-click the beacon. He needs twenty seconds with nothing breathing down his neck.') },
      { when:g=>g.time>20, do:g=>{ g.say('Dropship Icarus','Icarus on station, but the dust swallows your signal. Put a Relay Tower on one of the two pads next to the Command Post and patch up those gas tanks, or I have nothing to fly home on. Then you can call me down. Twenty-four boots max.'); if(!dropSignal()) HG_PADS.forEach((p,i)=>g.marker('pad'+i,{x:p.x+1,y:p.y+1},'Relay pad')); } },
      { when:g=>g.time>30, do:g=>g.say('Dr. Maas','The beacons have no cover around them. They will tear down any mast they can reach. A Sentry Gun next to each one will hold a lot.') },
      { repeat:true, when:g=>!g.vars.phase2, do:g=>{ const n=g.uplinks(); g.setText('take',`Set up the three uplink beacons with an Engineer (${n}/3)`);
          for(const k of ['1','2','3']) if(g.uplinkOwned(k)) g.unmark('u'+k); else g.marker('u'+k,k,g.vars['got'+k]?'Set up again':'Uplink'); } },
      { repeat:true, when:g=>!g.vars.phase2, do:g=>{ for(const k of ['1','2','3']){ if(g.uplinkOwned(k) && !g.vars['got'+k]){ g.vars['got'+k]=true;
          g.say('Cmdr. Varga','Beacon online. Expect a counter-attack on it.'); g.wave(HIGH_GROUND.counter,k); g.vars.raidAt=Math.max(g.vars.raidAt||0,g.time+HIGH_GROUND.raidFirst); } } } },
      { when:g=>g.uplinks()===3, do:g=>{ g.complete('take'); g.vars.phase2=true; g.vars.upload=0; g.vars.next=g.time+25;
          g.say('Dr. Maas','All three beacons are live. Uploading now. Every one of them must keep standing, or the upload stalls.');
          g.addObjective('upload','Keep all three beacons online until the upload is complete (0%)'); } },
      { repeat:true, when:g=>g.vars.phase2 && !g.vars.done, do:g=>{
          const all=g.uplinks()===3; if(all) g.vars.upload+=0.25;
          const pct=Math.min(100,Math.floor(g.vars.upload/360*100));
          g.setText('upload',`Keep all three beacons online until the upload is complete (${pct}%${all?'':', STALLED'})`);
          if(!all && !g.vars.stallMsg){ g.vars.stallMsg=true; g.say('Dr. Maas','The upload has stalled! Get an Engineer to that beacon and set it up again. What we sent is not lost.'); }
          if(all) g.vars.stallMsg=false;
          for(const k of ['1','2','3']){ if(!g.uplinkOwned(k)) g.marker('u'+k,k,'Set up again'); else g.unmark('u'+k); }
          if(pct>=100) g.vars.done=true; } },
      // Upload phase: a wave every HIGH_GROUND.every s at a beacon that is online (they take turns); every third one brings a second wave at another beacon.
      // A burnt hive's shaft takes over its waves (shaftHeirs). No new wave while too many of the Brood roam the field (HIGH_GROUND.cap, × difficulty).
      // The guards at the hives do not count (Dec 2026): they did, and four hives' guards alone filled the cap, so hardly any wave came.
      { repeat:true, when:g=>g.vars.phase2 && !g.vars.done && g.time>g.vars.next, do:g=>{ const H=HIGH_GROUND;
          if(g.roamCount()>Math.round(H.cap*g.diffBudget())){ g.vars.next=g.time+8; return; }
          g.vars.next=g.time+H.every*g.diffInterval(); const up=hgUp().map(b=>b.point); g.vars.w=(g.vars.w||0)+1; const n=Math.min(H.maxWave,H.budget+g.vars.w*H.grow);
          if(!up.length){ g.wave(n); return; }   /* nothing left standing: they come for you */
          g.wave(n,up[g.vars.w%up.length]); if(g.vars.w%3===0&&up.length>1) g.wave(n*H.second,up[(g.vars.w+1)%up.length]); } },
      { when:g=>g.vars.upload>=180, do:g=>g.say('Dr. Maas','Fifty percent. They know what we are doing. Brace!') },
      { when:g=>g.vars.upload>=315, do:g=>{ g.say('Cmdr. Varga','Almost there. One last push is coming at the centre mesa!'); g.wave(110,g.uplinkOwned('3')?'3':(hgUp()[0]||{point:'3'}).point); } },
      { when:g=>g.has('hq')===0, do:g=>{ g.fail('hq'); g.lose('The Command Post has fallen.'); } },
      { when:g=>g.vars.done, do:g=>{ G.objectives=G.objectives.filter(o=>(o.id!=='relay'&&o.id!=='tanks')||o.state==='done'); g.complete('upload'); g.complete('hq');
          g.say('Cmdr. Varga','All Dust elements exposed in the Maw, report to medical for screening. That is an order.');   /* the hint for Rogue Strain's Containment Order 10 */
          g.win('The upload is complete. Earth now knows what lives beneath the moon. For the first time, the Lunar Corps holds the high ground. Then the radio again: all Dust elements exposed in the Maw, report to medical for screening.'); } },
      /* new triggers go last: a save keeps them by index */
      /* before the upload: small groups go for the beacons you already have */
      { repeat:true, when:g=>!g.vars.phase2 && g.vars.raidAt && g.time>g.vars.raidAt, do:g=>{ const H=HIGH_GROUND, up=hgUp(); g.vars.raidAt=g.time+H.raidEvery*g.diffInterval(); if(!up.length||g.roamCount()>H.cap*g.diffBudget()) return;
          g.vars.raidN=(g.vars.raidN||0)+1; g.wave(H.raidBudget,up[g.vars.raidN%up.length].point);
          if(!g.vars.raidSaid){ g.vars.raidSaid=true; g.say('Sgt. Kessler','They are sending small packs at the beacons we already have. Do not leave one without a guard.'); } } },
      /* the Relay Tower by the Command Post */
      { repeat:true, when:g=>!g.isDone('relay') && dropSignal(), do:g=>{ g.complete('relay'); HG_PADS.forEach((p,i)=>g.unmark('pad'+i)); g.vars.relayOn=true; g.say('Dropship Icarus',dropGas()?'There you are. Signal is clear and there is gas on the pad. Select the Landing Zone and tell me who to bring.':'There you are. Signal is clear. Now get those gas tanks patched up and I can fly.'); } },
      { repeat:true, when:g=>g.isDone('relay') && g.vars.relayOn!==dropSignal(), do:g=>{ g.vars.relayOn=dropSignal(); if(g.vars.relayOn){ HG_PADS.forEach((p,i)=>g.unmark('pad'+i)); return; }
          HG_PADS.forEach((p,i)=>g.marker('pad'+i,{x:p.x+1,y:p.y+1},'Relay pad')); g.say('Dropship Icarus','I have lost your signal. No drops until a Relay Tower stands next to the Command Post again.','alert'); } },
      /* no Engineer left: say so, and the Command Post finds the spare parts for one when you cannot pay */
      { repeat:true, when:g=>!g.vars.done && g.time>(g.vars.engAt||30) && hgUp().length<3 && !hgEngineer(), do:g=>{ g.vars.engAt=g.time+60; const c=UNITS.engineer.cost, poor=G.salvage<c; if(poor) G.salvage=c;
          g.say('Dr. Maas',poor?'We have no Engineer left, and nobody else can set up a beacon. The Command Post has scraped together enough to train one. Do it now.':'We have no Engineer left, and nobody else can set up a beacon. Train one at the Command Post.','alert'); } },
      /* the torn gas tanks: marked at the start, mended on your order (right-click) */
      { when:g=>g.time>0.3, do:g=>{ const t=hgTanks(); if(!t){ G.objectives=G.objectives.filter(o=>o.id!=='tanks'); return; } if(!G.objectives.some(o=>o.id==='tanks')) return;   /* a save from before the tanks: no demand */
          g.mendSite('tanks',[t.x,t.y,2,2],'G'); g.marker('tanks',{x:t.x+1,y:t.y+1},'Gas tanks'); } },
      { when:g=>g.time>38 && g.mended('tanks')==='site', do:g=>g.say('Sgt. Kessler','Those gas tanks by the Landing Zone are venting. Select an Engineer and right-click them. It costs nothing but time.') },
      { when:g=>g.mended('tanks')==='done', do:g=>{ g.complete('tanks'); g.unmark('tanks');
          g.say('Dropship Icarus',dropSignal()?'Pressure is good. Select the Landing Zone and tell me who to bring.':'Pressure is good. All I need now is your signal: that Relay Tower next to the Command Post.'); } }
    ]
  }
);
