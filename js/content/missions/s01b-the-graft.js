'use strict';
/* Swarm mission 2: The Graft — a small brood grafts its nest onto the canyons (rebuilt Dec 2026: it used to be one creature steered from
   body to Husk; now you lead a whole brood from the first second).
   You start at the western nest with GRAFT_START's brood and can hatch at once. Bring GRAFT_SEED.bodies fallen soldiers to a nest (V.fed) and
   the old nest lays a Seedling: lead it to a quiet spot, F roots it into your nest. Nothing follows it by itself: you send its guard.
   A Seedling that dies is laid again after GRAFT_SEED.again s (graftSeedSpare times). The last one dead, or every nest ash, is the mission lost.
   To win, the Seedling must root AND every soldier on the map must be dead (objective 'purge').
   Once the Seedling is out the brood limit grows (GRAFT_BROOD) and a team from the station marches on the nest (GRAFT_RAID, V.hunters).
   The doors are open; the Lunar Corps holds the station with a garrison of fourteen (u.graftPost 'station'), the three in the tunnel
   (graftPost 'tunnel') walk the patrol. Once they are dead Varga flies in a search party (GRAFT_SEARCH) that takes over their round,
   again and again until the Seedling is out, so there are always bodies to be had.
   Nov 2026: a Relay Tower on the pad in the north cavern. While it stands, every soldier the garrison loses is flown in again
   (GRAFT_CORPS) to the Landing Zone at the station, always in bulk (at least GRAFT_CORPS.bulk at once, never one man alone);
   the raiders are not replaced. Whoever comes off a ship cannot be hurt for GRAFT_CORPS.safe seconds.
   Once the tower is hurt, Varga flies in a repair team (GRAFT_CORPS.repairTeam, graftPost 'repair'; shielded only inside the camp): it walks to the tower,
   its Engineer mends it and the team stays there on guard. A new team only once that one is gone. Torn down: no more ships.
   The Brood never attacks the tower on its own (b.clickOnly): you have to send them at it (right-click it, or A + click on it). */
/* GRAFT_BROOD: when the Seedling comes out, the brood limit grows by `cap`, you get `biomass` extra, Brutes can hatch `brute` s later */
/* GRAFT_START: your brood at the start [type, where, how many] */
const GRAFT_START = [ ['drone',{x:21,y:9},4], ['spitter',{x:20,y:11},2], ['husk',{x:23,y:10},1] ];
/* GRAFT_SEED: bodies = fallen soldiers to bring home before the nest lays the Seedling · again: seconds before it lays a new one
   · spare: how many new ones (Normal; Easy +1, Hard −1) */
const GRAFT_SEED = { bodies:3, again:30, spare:2 };
/* GRAFT_SEARCH: the party that comes looking `after` s after the tunnel patrol died · GRAFT_RAID: the team that attacks the nest once the Seedling is out (a Pyro joins on Hard) */
const GRAFT_SEARCH = { after:20, trooper:3 };
const GRAFT_RAID = { trooper:3, gunner:1, delay:60 };   /* delay: seconds after the Seedling before they move out */
const GRAFT_BROOD = { cap:10, biomass:150, brute:120, rate:1, root:150 };   /* rate: biomass per second of every nest from then on (swarm.rate before that) · root: extra biomass when the Seedling has rooted */
/* GRAFT_CORPS: the station garrison (kept at full strength while the Relay Tower stands) · call: seconds a ship needs to bring replacements
   · relay: the tower's middle (on the R pad of the north cavern) */
const GRAFT_CORPS = { garrison:{ trooper:8, gunner:4, medic:2 }, call:30, relay:{x:49,y:5}, bulk:4, safe:60, repairTeam:{ engineer:1, trooper:3 }, campR:10 };   /* bulk: a ship only goes once this many are missing · safe: seconds a man off the ship cannot be hurt
   · campR: the repair team loses that shield as soon as it is this many tiles from the station (point 1): out of the camp it can be hurt */
/* the garrison stands in a V (wedge) round the station, its point to the north, where the tunnel comes in.
   GRAFT_FORM: shape, dir (radians; −π/2 = north) · join: a replacement within this many tiles of the station takes his place in the V */
const GRAFT_FORM = { shape:'wedge', dir:-Math.PI/2, join:7 };
/* (re)form the V: the members still on their feet share out its places again, round the station */
function graftFormUp(units){ units=units.filter(u=>!u.dead&&!u.downed); if(units.length<2) return;
  const f=units.find(u=>u.formation&&u.formation.graft)?.formation||{ shape:GRAFT_FORM.shape, dir:GRAFT_FORM.dir, gap:1, seq:0, graft:true };
  for(const u of units){ u.formation=f; u.graftJoin=false; } f.march=null; f.seq=(f.seq||0)+1;
  const at=f.at||ptWorld('1'); settleFormation(f,units,at,GRAFT_FORM.dir,'move',false,true); }
const graftRelay=()=>G.ents.find(e=>!e.dead&&e.type==='relay'&&e.faction==='corps'&&e.graft);
function graftGarrison(){ return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.graftPost==='station'); }
/* the soldiers the garrison is short of, by kind (what died is what comes back) */
function graftShort(){ const have={}; for(const u of graftGarrison()) have[u.type]=(have[u.type]||0)+1;
  return Object.entries(GRAFT_CORPS.garrison).map(([t,n])=>[t,Math.max(0,n-(have[t]||0))]).filter(([,n])=>n>0); }
/* The Graft: the Seedling the old nest lays (alive), and its F button */
function graftSeedling(){ return G.ents.find(e=>!e.dead&&e.graftSeed)||null; }
function graftSeedSpare(){ return Math.max(0,GRAFT_SEED.spare+(G.diffKey==='easy'?1:G.diffKey==='hard'?-1:0)); }
/* the old nest lays a Seedling at its foot */
function graftLaySeed(g){ const h=(g.vars.hive&&!g.vars.hive.dead)?g.vars.hive:hives().find(x=>!x.offshoot); if(!h) return null;
  const f=freeTilesNear(Math.floor(h.x/TILE)+2,Math.floor(h.y/TILE)+1,1)[0]; if(!f) return null;
  const sd=makeUnit('seedling','swarm',(f.x+.5)*TILE,(f.y+.5)*TILE); sd.graftSeed=true; sd.role='brood'; sd.post={x:sd.x,y:sd.y}; g.vars.seedAt=null;
  SFX.play('hatch',sd.x,sd.y); G.pings.push({x:sd.x,y:sd.y,t:0,col:'#a6ff4a'}); G.fx.push({k:'boom',x:sd.x,y:sd.y,t:0.35,max:0.35,r:16,col:'#a6ff4a'}); G.selDirty=true; return sd; }
/* Take root (F) sits first in the Orders row the whole mission, greyed out when it does nothing, so no button ever shifts (Nov 2026) */
function graftButtons(){ const sd=graftSeedling(); if(!sd&&!(G.mission&&G.mission.graft)) return [];
  const sel=!!sd&&G.sel.includes(sd)&&sd.rootT==null, SD=SWARM_PLAY.seed;
  return [{row:'Orders',key:'F',glyph:'✣',off:!sel,tip:`Take root|${!sd?'There is no Seedling yet. ':sd.rootT!=null?'The Seedling is digging in. Guard it. ':sel?'':'Select the Seedling first. '}The Seedling digs in where it stands and grows into your nest in ${SD.root} s: open ground, at least ${SD.clear} tiles from the Lunar Corps and ${SD.gap} from any other nest. It cannot move while it roots.`,act:()=>{ if(sd&&G.sel.includes(sd)&&sd.rootT==null) seedRoot(sd); }}]; }
/* the Seedling comes out: more brood, and a team from the station goes for the nest */
function graftSeedPhase(g){ const V=g.vars, SD=SWARM_PLAY.seed; if(!graftLaySeed(g)) return; V.seedPhase=true; g.complete('feed');
  G.swarm.capExtra=(G.swarm.capExtra||0)+GRAFT_BROOD.cap; G.swarm.biomass+=GRAFT_BROOD.biomass; (G.swarm.unlockAt=G.swarm.unlockAt||{}).brute=g.time+GRAFT_BROOD.brute;
  g.addObjective('seed','Lead the Seedling to a quiet spot, select it and press F');
  g.brood_say(`The nest has fed, and it has grown a Seedling. Select it and lead it to open ground, at least ${SD.clear} tiles from them and ${SD.gap} from any nest, then press F. It cannot fight: send brood along to guard it. The nest swells: more brood can hatch now, and Brutes in ${Math.round(GRAFT_BROOD.brute/60)} minutes.`);
  V.raidAt=g.time+GRAFT_RAID.delay;
  g.say('Cmdr. Varga',`They drag our dead into that western cavern, and something new just crawled out of it. Strike team, gear up. You move out in ${GRAFT_RAID.delay} seconds.`); }
/* the strike team moves out, GRAFT_RAID.delay s after the Seedling came (nobody left at the station and no tower: nobody comes) */
function graftRaid(g){ const V=g.vars; V.raidAt=null; if(V.cut&&!g.corps().length) return;
  V.hunters=[...g.spawn('trooper','1',g.n(GRAFT_RAID.trooper),{faction:'corps'}),...g.spawn('gunner','1',GRAFT_RAID.gunner,{faction:'corps'}),...(G.diffKey==='hard'?g.spawn('pyro','1',1,{faction:'corps'}):[])];   /* a Pyro joins them on Hard */
  g.say('Cmdr. Varga','Strike team is moving. Go in and burn that nest.'); g.brood_say('They are coming for the nest. Meet them in the tunnel.'); }
SWARM_MISSIONS.push(
  {
    id:'swarm-graft', side:'swarm', title:'The Graft', map:'canyons', pipesMended:true, graft:true, saveRev:1,   /* graft: Take root always on the command card */
    summary:'Feed the nest with the fallen, then guard the Seedling that roots a nest of your own.',
    briefing:[
      'The station is quiet, but not empty. More soft ones came down after Dust, and they guard the platform and walk the tunnel. None of them may leave the canyons alive.',
      'The western nest is awake, and a small brood waits round it: <b>four Scuttlers, two Spitters and a Husk</b>. All of them are yours. Hatch more (Q, W, E), send them with <b>right-click</b> or attack (A).',
      `The nest is hungry. Bring it <b>${GRAFT_SEED.bodies} fallen soldiers</b>: kill them, and your brood drags them home (H sends it). Start with the three that walk the tunnel. When they stay silent, others will come looking.`,
      'Once it has fed, the nest lays a <b>Seedling</b>. Select it, lead it to a quiet place and press <b>F</b> to take root. It cannot fight, so send brood along. The nest grows stronger then: more brood, and Brutes after a while. But the soft ones will come for the nest. If every nest burns, or the last Seedling dies, the graft has failed.'
    ],
    start:{ camera:'c', rally:{x:20,y:10},
      units:[ ...Object.entries(GRAFT_CORPS.garrison).map(([t,n])=>[t,'1',n]), ['trooper','3',3] ],   /* the garrison at the station (fourteen), three in the tunnel */
      swarmUnits:GRAFT_START,   /* your brood (swarmBrood in the first trigger) */
      buildings:[ ['relay',GRAFT_CORPS.relay] ],
      hives:[ { at:'c', guardMax:2, guardEvery:20, aggro:5, eggs:3 } ], hiveHp:1.5 },
    landingZone:{ tx:45, ty:37, scripted:true, rally:'1' },   /* replacements walk to the station */
    swarm:{ biomass:60, rate:0.35, guardMax:2, waves:null, cap:10, unlock:{ spitter:0, brute:9999 }, husks:0, spareFauna:true },
    objectives:[
      { id:'feed', text:`Bring fallen soldiers to the nest (0/${GRAFT_SEED.bodies})` },
      { id:'purge', text:'Kill every soldier' },
      { id:'relay', text:'Tear down their Relay Tower (send the brood at it): no more ships will come', optional:true }
    ],
    triggers:[
      // who is who: the garrison at the station, the three in the tunnel; the tower is only hit when you send the brood at it
      { when:g=>g.time>0.1, do:g=>{ swarmBrood(); for(const u of G.ents) if(!u.dead&&u.type==='husk') huskStage(u,HUSK_STAGES.length-1); g.vars.hive=hives()[0];
          for(const at of [{x:24,y:11},{x:28,y:13}]) makeBull(g.spawn('grazer',at,3,{faction:'wild'})[2]);
          const s1=ptWorld('1'); for(const u of g.corps()) u.graftPost=Math.hypot(u.x-s1.x,u.y-s1.y)<8*TILE?'station':'tunnel';
          for(const b of G.ents) if(!b.dead&&b.type==='relay'&&b.faction==='corps'){ b.graft=true; b.clickOnly=true; }
          const gs=graftGarrison(); formUp(gs,GRAFT_FORM.shape,GRAFT_FORM.dir); gs[0].formation.graft=true; } },   /* the V, its point north */
      // a replacement that reached the station takes his place in the V
      { repeat:true, when:g=>g.time>(g.vars.joinAt||0), do:g=>{ g.vars.joinAt=g.time+1; const s1=ptWorld('1');
          const fresh=graftGarrison().filter(u=>!u.downed&&!(u.formation&&u.formation.graft)&&!(u.order&&u.order.type==='move')&&Math.hypot(u.x-s1.x,u.y-s1.y)<GRAFT_FORM.join*TILE);
          if(fresh.length) graftFormUp(graftGarrison()); } },
      // whoever comes off a ship: the repair team first (by kind), then the search party, the rest joins the garrison; none of them can be hurt for a while
      { repeat:true, when:g=>g.time>0.5, do:g=>{ const V=g.vars, rp=V.repairNeed||{}, team=[], look=[];
          for(const u of g.corps()){ if(u.graftPost||(V.hunters||[]).includes(u)) continue;
            if(rp[u.type]>0){ rp[u.type]--; u.graftPost='repair'; team.push(u); } else if(u.type==='trooper'&&V.searchNeed>0){ V.searchNeed--; u.graftPost='tunnel'; look.push(u); } else u.graftPost='station';
            u.invuln=true; u.graftSafe=g.time+GRAFT_CORPS.safe; G.fx.push({k:'text',x:u.x,y:u.y-24,t:1.2,max:1.2,txt:'SHIELDED',col:'#7fd3ff'}); }
          if(team.length){ const r=graftRelay(); if(r) g.orderCorps(team,{x:r.tx,y:r.ty+3},'amove'); }
          if(look.length) g.orderCorps(look,'3','amove');
          const s1=ptWorld('1'); for(const u of g.corps()) if(u.graftSafe&&(g.time>=u.graftSafe||(u.graftPost!=='station'&&Math.hypot(u.x-s1.x,u.y-s1.y)>GRAFT_CORPS.campR*TILE))){ u.graftSafe=null; u.invuln=false; } } },   /* the repair team and the search party: no shield once they leave the camp */
      // the garrison is short: while the tower stands, Varga flies in what it lost, in bulk (one ship at a time)
      { repeat:true, when:g=>g.time>1&&!g.vars.cut&&g.inbound()===0&&graftShort().reduce((s,[,n])=>s+n,0)>=Math.min(GRAFT_CORPS.bulk,Object.values(GRAFT_CORPS.garrison).reduce((a,b)=>a+b,0)), do:g=>{ const list=graftShort(); g.airdrop(list,GRAFT_CORPS.call,'1');
          if(!g.vars.callSaid||g.time>g.vars.callSaid+60){ g.vars.callSaid=g.time; g.say('Cmdr. Varga',`Kappa, replacements are on their way: ${list.reduce((s,[,n])=>s+n,0)} of them, ${GRAFT_CORPS.call} seconds out.`); } } },
      // the tower is hurt: a repair team with an Engineer (only when no team is left or on its way)
      { repeat:true, when:g=>{ const r=graftRelay(); return r&&!g.vars.cut&&r.hp<r.maxHp&&!G.ents.some(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='repair')&&!Object.values(g.vars.repairNeed||{}).some(n=>n>0); },
        do:g=>{ const list=Object.entries(GRAFT_CORPS.repairTeam); g.vars.repairNeed=Object.fromEntries(list); g.airdrop(list,GRAFT_CORPS.call,'1');
          g.say('Cmdr. Varga','The relay in the north cavern is taking damage. I am sending an Engineer with an escort to patch it up. Keep that line open.'); } },
      // the repair team at the tower: the Engineer mends it while it is hurt
      { repeat:true, when:g=>g.time>(g.vars.mendAt||0), do:g=>{ g.vars.mendAt=g.time+1; const r=graftRelay(); if(!r) return;
          for(const u of g.corps()) if(u.graftPost==='repair'&&u.def.builder&&!u.downed&&r.hp<r.maxHp&&dist(u,r)<10*TILE&&!(u.order&&u.order.type==='repair')){ u.order={type:'repair',target:r}; u.target=null; } } },
      // the tower falls: no more ships
      { when:g=>g.time>0.5&&!graftRelay(), do:g=>{ g.vars.cut=true; g.complete('relay'); g.say('Sgt. Kessler','The relay is down! Varga, do you copy? ... Nothing. Nobody is coming.');
          g.brood_say('Their voice is broken. No more of them will fall from the sky.'); } },
      { when:g=>g.time>1, do:g=>g.brood_say('We are few, and the nest is hungry. Three of them walk the tunnel, far from their guns. Bring them home.') },
      // the dead that come home, one by one; enough of them and the nest lays the Seedling (with nobody left to bring, it makes do)
      { repeat:true, when:g=>g.time>0.5&&!g.vars.seedPhase, do:g=>{ const V=g.vars, N=GRAFT_SEED.bodies;
          for(const b of G.ents) if(b.kind==='body'&&b.home&&!b.fauna&&!b.graftFed){ b.graftFed=true; V.fed=(V.fed||0)+1;
            if(V.fed<N) g.brood_say(V.fed===1?'One of them is ours now. He will walk again, for us. The nest wants more.':`The nest feeds. ${N-V.fed} more.`); }
          g.setText('feed',`Bring fallen soldiers to the nest (${Math.min(N,V.fed||0)}/${N})`);
          if((V.fed||0)>=N||(V.cut&&!g.corps().length&&!g.inbound())) graftSeedPhase(g); } },
      // the tunnel patrol is dead: a search party takes over its round, until the Seedling is out
      { repeat:true, when:g=>g.time>5&&!g.vars.seedPhase&&!g.vars.cut, do:g=>{ const V=g.vars;
          if(V.searchNeed>0||g.corps().some(u=>u.graftPost==='tunnel')){ V.searchAt=null; return; }
          if(V.searchAt==null){ V.searchAt=g.time+GRAFT_SEARCH.after; return; }
          if(g.time<V.searchAt||g.inbound()||Object.values(V.repairNeed||{}).some(n=>n>0)) return;
          V.searchNeed=GRAFT_SEARCH.trooper; V.searchAt=null; g.airdrop([['trooper',GRAFT_SEARCH.trooper]],GRAFT_CORPS.call,'1');
          g.say('Cmdr. Varga',V.searched?'Another patrol gone silent. I am sending more. Stay together this time.':'Tunnel patrol, report. ... Nothing. I am flying in a search party. Find them.'); V.searched=true; } },
      // the Seedling, the new nest, won and lost
      { repeat:true, when:()=>true, do:g=>{ const V=g.vars, sd=graftSeedling(); if(V.won) return;
          { const n=g.corps().length+g.inbound(); g.setText('purge',n?`Kill every soldier (${n} left${V.cut?'':', more will come'})`:'Kill every soldier'); }
          if(V.seedPhase) for(const h of hives()) h.feed=GRAFT_BROOD.rate/G.swarm.cfg.rate;   /* every nest feeds the brood better now, the new one too */
          if(V.raidAt!=null&&g.time>=V.raidAt) graftRaid(g);
          if(g.time>0.5&&!hives().length){ V.won=true; g.fail(V.seedPhase&&!V.rooted?'seed':V.rooted?'purge':'feed'); g.lose('Every nest is ash. The soft ones hold the canyons.'); return; }
          if(V.rooted){ if(!g.corps().length&&!g.inbound()){ V.won=true; g.complete('purge'); g.win('A new nest breathes in the canyons, and not one of them is left to see it. They fed it themselves.'); } return; }
          if(!V.seedPhase) return;
          if((G.swarm.founded||0)>0){ V.rooted=true; G.swarm.biomass+=GRAFT_BROOD.root; g.complete('seed'); const n=g.corps().length;
            if(n) g.brood_say(`The seed has rooted, and it feeds the brood. Now the soft ones: ${n} of them still breathe in the canyons. Hunt them all.`); return; }
          g.setText('seed',sd?(sd.rootT!=null?`Seedling taking root (${Math.ceil(sd.rootT)} s): guard it`:'Lead the Seedling to a quiet spot, select it and press F'):V.seedAt!=null?`The nest lays a new Seedling (${Math.max(0,Math.ceil(V.seedAt-g.time))} s)`:'Lead the Seedling to a quiet spot, select it and press F');
          if(sd&&sd.rootT!=null&&!V.rootSaid){ V.rootSaid=true; g.say('Sgt. Kessler',V.hunters?'That pod is digging in! Strike team, on it!':'That pod is digging in! Where is that strike team?'); V.huntAt=0;
            g.brood_say('They are coming. The nest sends its guards to the seed; the rest of the brood is yours to send.');
            for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.homeHive!=null&&e.faction==='swarm'&&!e.mine){ e.role='brood'; e.post={x:sd.x,y:sd.y}; e.order=null; } }   /* only the nest's own guards: the brood stays where you put it */
          if(sd&&sd.rootT==null) V.rootSaid=false;
          if(!sd&&V.seedAt==null){ const left=graftSeedSpare()-(V.spareUsed||0);
            if(left>0){ V.spareUsed=(V.spareUsed||0)+1; V.seedAt=g.time+GRAFT_SEED.again; g.brood_say(`The Seedling is dead. The nest will grow another in ${GRAFT_SEED.again} seconds (${left-1} more after that). Keep it alive this time.`); }
            else { V.won=true; g.fail('seed'); g.lose('The last seed is dead. The canyons stay theirs.'); } }
          else if(!sd&&g.time>=V.seedAt&&graftLaySeed(g)) g.brood_say('A new Seedling crawls from the nest. Go and get it.'); } },
      // the patrol walks the tunnel and looks into the cavern
      { repeat:true, when:g=>g.time>(g.vars.patrolAt||(g.vars.patrolAt=25)), do:g=>{ g.vars.patrolAt=g.time+30; g.vars.pi=(g.vars.pi||0)+1;
          const team=g.corps().filter(u=>u.graftPost==='tunnel'&&!u.downed);   /* only the three from the tunnel: the garrison stays at the station */
          const deep=!!(g.vars.searched||g.vars.fed);   /* they only look into the cavern once somebody went missing */
          g.orderCorps(team,(deep?[ '3',{x:38,y:10},'3',{x:44,y:28} ]:[ '3',{x:44,y:28} ])[g.vars.pi%(deep?4:2)],'amove'); } },
      // the strike team marches on the nest; once a Seedling digs in they go for that
      { repeat:true, when:g=>g.vars.hunters&&g.time>(g.vars.huntAt||0), do:g=>{ const V=g.vars; V.huntAt=g.time+4; const sd=graftSeedling(), hs=V.hunters.filter(h=>!h.dead&&!h.downed); if(!hs.length) return;
          const t=sd&&sd.rootT!=null?sd:nearestOf(hs[0],e=>e.type==='hive'); if(!t) return;
          const idle=hs.filter(h=>t!==V.huntT||(!h.target&&!(h.order&&h.order.type!=='hold'))); V.huntT=t;   /* who is fighting or walking there already is left alone */
          if(idle.length) g.orderCorps(idle,{x:Math.floor(t.x/TILE)+(t.type==='hive'?3:0),y:Math.floor(t.y/TILE)},'amove'); } }
    ]
  }
);
