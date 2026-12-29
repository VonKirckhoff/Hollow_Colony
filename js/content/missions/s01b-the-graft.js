'use strict';
/* Swarm mission 2: The Graft — a small brood grafts its nest onto the canyons (rebuilt Dec 2026: it used to be one creature steered from
   body to Husk; now you lead a whole brood from the first second).
   You start at the western nest with GRAFT_START's brood and can hatch at once. Bring GRAFT_SEED.bodies fallen soldiers to a nest (V.fed) and
   the old nest lays a Seedling: lead it to a quiet spot, F roots it into your nest. Nothing follows it by itself: you send its guard.
   A Seedling that dies is laid again after GRAFT_SEED.again s (graftSeedSpare times). The last one dead, or every nest ash, is the mission lost.
   To win, the Seedling must root AND every soldier on the map must be dead (objective 'purge').
   Once the Seedling is out the brood limit grows (GRAFT_BROOD) and a team from the station marches on the nest (GRAFT_RAID, V.hunters).
   The doors are open; the Lunar Corps holds the station with a garrison of eighteen (u.graftPost 'station')
   in two squads of nine that never come to each other's aid, nor to the patrol's (u.graftSq, Dec 2026): 'north' in a line at the platform's north edge, before the tunnel mouth, 'south' in a V at the platform's
   south end, close enough to see (and fight) brood that strays far south in the fight for the north side. The three in the tunnel
   (graftPost 'tunnel') walk the patrol. Once they are dead Varga flies in a search party (GRAFT_SEARCH) that takes over their round,
   again and again until the Seedling is out, so there are always bodies to be had.
   Nov 2026: a Relay Tower on the pad in the north cavern. While it stands, every soldier the garrison loses is flown in again
   (GRAFT_CORPS) to the Landing Zone at the station, always in bulk (at least GRAFT_CORPS.bulk at once, never one man alone);
   the raiders are not replaced. Whoever comes off a ship cannot be hurt for GRAFT_CORPS.safe seconds.
   Once the tower is hurt, Varga flies in a repair team (GRAFT_CORPS.repairTeam, graftPost 'repair'; shielded only inside the camp): it walks to the tower,
   its Engineer mends it and the team stays there on guard. A new team only once that one is gone. Torn down: no more ships, unless a repair
   team is still alive: it goes to the pad all the same and its Engineer builds the tower again (graftRebuild, late Dec 2026); then the ships come back.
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
/* GRAFT_CORPS: squad = who stands in each of the garrison's two squads (kept at full strength while the Relay Tower stands) · call: seconds a ship needs to bring replacements
   · relay: the tower's middle (on the R pad of the north cavern) */
const GRAFT_CORPS = { squad:{ trooper:6, gunner:2, medic:1 }, sentry:{x:44,y:30}, call:30, relay:{x:49,y:5}, bulk:4, safe:60, repairTeam:{ engineer:1, trooper:3 }, campR:10, siteClear:6, roadMax:3, teamWait:{x:60,y:38} };   /* bulk: a ship only goes once this many are missing · safe: seconds a man off the ship cannot be hurt
   · campR: the repair team loses that shield as soon as it is this many tiles from the station (point 1): out of the camp it can be hurt */
/* the garrison's two squads: x, y the tile they stand round, shape their formation · dir: which way they face (radians; −π/2 = north, where the tunnel comes in)
   · join: a replacement within this many tiles of his squad's spot takes his place in its formation */
const GRAFT_FORM = { dir:-Math.PI/2, join:7, north:{ shape:'line', x:44, y:32 }, south:{ shape:'wedge', x:43.5, y:44 } };
const GRAFT_SQ = ['north','south'], graftSpot=k=>({ x:(GRAFT_FORM[k].x+.5)*TILE, y:(GRAFT_FORM[k].y+.5)*TILE }), graftTile=k=>({ x:Math.floor(GRAFT_FORM[k].x), y:Math.floor(GRAFT_FORM[k].y) });
const graftSquad=k=>graftGarrison().filter(u=>u.graftSq===k);
/* (re)form a squad: the members still on their feet share out its places again, round its spot (now: they stand there at once) */
function graftFormUp(k,now){ const units=graftSquad(k).filter(u=>!u.downed); if(!units.length) return; const D=GRAFT_FORM[k];
  const f=units.find(u=>u.formation&&u.formation.graft===k)?.formation||{ shape:D.shape, dir:GRAFT_FORM.dir, gap:1, seq:0, graft:k };
  for(const u of units) u.formation=f; f.march=null; f.seq=(f.seq||0)+1; settleFormation(f,units,graftSpot(k),GRAFT_FORM.dir,'move',false,true);
  if(now) for(const u of units){ if(u.order&&u.order.x!=null){ u.x=u.order.x; u.y=u.order.y; } u.order=null; u.path=null; u.home={x:u.x,y:u.y}; } }
/* a soldier joins the squad that misses his kind most; a Medic looks after his own squad only */
function graftAssign(u){ const miss=k=>(GRAFT_CORPS.squad[u.type]||0)-graftSquad(k).filter(e=>e!==u&&e.type===u.type).length;
  u.graftPost='station'; u.graftSq=miss('south')>miss('north')?'south':'north'; u.formation=null; u.slot=null; if(u.def.heal) u.ownSquad=true; }
const graftRelay=()=>G.ents.find(e=>!e.dead&&e.type==='relay'&&e.faction==='corps'&&e.graft&&e.built);   /* a standing tower: the scaffolding of a new one calls no ships */
const graftSite=()=>G.ents.find(e=>!e.dead&&e.type==='relay'&&e.faction==='corps'&&e.graft&&!e.built);
const graftTeam=()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.graftPost==='repair');
/* its pad in the north cavern */
function graftPad(){ const p=GRAFT_CORPS.relay; return G.map.sites.reduce((a,s)=>Math.hypot(s.x+1-p.x,s.y+1-p.y)<Math.hypot(a.x+1-p.x,a.y+1-p.y)?s:a); }
/* is the way to the pad free: at most GRAFT_CORPS.roadMax creatures of the Brood along it (a nest's own guards alone do not hold it) */
function graftRoadClear(u,at){ const way=[{x:u.x,y:u.y},...(findPath(u.x,u.y,at.x,at.y)||[])], pts=[]; for(let i=1;i<way.length;i++){ const a=way[i-1], b=way[i], n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(3*TILE))); for(let k=0;k<=n;k++) pts.push({x:a.x+(b.x-a.x)*k/n,y:a.y+(b.y-a.y)*k/n}); }
  return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.def.seed&&pts.some(p=>Math.hypot(p.x-e.x,p.y-e.y)<7*TILE)).length<=GRAFT_CORPS.roadMax; }
/* the repair team belongs at the tower (Dec 2026), also when it fell before they got there: whoever stands idle away from it walks on to it, and their Engineer
   puts a new one up on the pad. While the Brood holds the way they wait at GRAFT_CORPS.teamWait, a place of their own out of sight of both squads: going at a swarm in
   the tunnel would draw squad north into that fight, and standing by the station would make squad north thirteen (not while the Brood is within GRAFT_CORPS.siteClear tiles). It stands again: the ships come back (graftRelayUp) */
function graftRebuild(g){ const team=graftTeam().filter(u=>!u.downed); if(!team.length) return; const pad=graftPad(), at={x:(pad.x+1)*TILE,y:(pad.y+1)*TILE};
  const cut=!graftRelay(), W=GRAFT_CORPS.teamWait, clear=!cut||graftRoadClear(team[0],at), to=clear?{x:pad.x,y:pad.y+3}:W, key=clear?'pad':'wait', tx=(to.x+.5)*TILE, ty=(to.y+.5)*TILE;
  const go=team.filter(u=>Math.hypot(u.x-tx,u.y-ty)>(clear?6:3)*TILE&&!(u.order&&u.order.type==='repair')&&(cut?u.graftTo!==key||!u.target&&!(u.order&&u.order.type==='move'):!u.target&&(!u.order||u.order.type==='hold')));
  for(const u of team) u.graftTo=key; if(go.length) g.orderCorps(go,to,cut?'move':'amove');   /* tower down: they press on, firing as they walk */
  if(graftRelay()||graftSite()) return;
  const eng=team.find(u=>u.def.builder&&Math.hypot(u.x-at.x,u.y-at.y)<7*TILE); if(!eng||(eng.order&&eng.order.type==='repair')) return;
  if(G.ents.some(e=>!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.hidden&&!e.def.seed&&Math.hypot(e.x-at.x,e.y-at.y)<GRAFT_CORPS.siteClear*TILE)||!canPlace('relay',pad.x,pad.y,true)) return;
  const b=makeBuilding('relay','corps',pad.x,pad.y,false); b.graft=true; b.clickOnly=true; for(const e of G.ents) if(e.kind==='unit'&&!e.dead&&!walkableP(e.x,e.y)){ const f=nearestWalkable(Math.floor(e.x/TILE),Math.floor(e.y/TILE)); if(f){ e.x=(f.x+.5)*TILE; e.y=(f.y+.5)*TILE; } }
  eng.order={type:'repair',target:b}; eng.target=null; eng.path=null; eng.goal=null;
  G.pings.push({x:b.x,y:b.y,t:0,col:'#ff5a4f'}); g.brood_say('They are raising their voice again in the north cavern. Tear it down before it speaks.'); }
/* the new tower stands: ships again, and the objective is open again */
function graftRelayUp(g){ g.vars.cut=false; const o=G.objectives.find(o=>o.id==='relay'); if(o){ o.state='active'; o.gone=false; delete o.endAt; G.objDirty=true; }
  g.say('Cmdr. Varga','I read you again, Kappa. The relay is back up. Replacements will fly.'); }
function graftGarrison(){ return G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.graftPost==='station'); }
/* the soldiers the garrison is short of, by kind (what died is what comes back) */
function graftShort(){ return Object.entries(GRAFT_CORPS.squad).map(([t,n])=>[t,GRAFT_SQ.reduce((s,k)=>s+Math.max(0,n-graftSquad(k).filter(u=>u.type===t).length),0)]).filter(([,n])=>n>0); }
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
      'The station is quiet, but not empty. More soft ones came down after Dust, and three of them walk the tunnel. The rest guard the platform in two squads: one in a line before the tunnel mouth, with a gun that never sleeps, and one to the south. Strike the first and the other will not come, unless you stray into its sight. None of them may leave the canyons alive.',
      'The western nest is awake, and a small brood waits round it: <b>four Scuttlers, two Spitters and a Husk</b>. All of them are yours. Hatch more (Q, W, E), send them with <b>right-click</b> or attack (A).',
      `The nest is hungry. Bring it <b>${GRAFT_SEED.bodies} fallen soldiers</b>: kill them, and your brood drags them home (H sends it). Start with the three that walk the tunnel. When they stay silent, others will come looking.`,
      'Once it has fed, the nest lays a <b>Seedling</b>. Select it, lead it to a quiet place and press <b>F</b> to take root. It cannot fight, so send brood along. The nest grows stronger then: more brood, and Brutes after a while. But the soft ones will come for the nest. If every nest burns, or the last Seedling dies, the graft has failed.'
    ],
    start:{ camera:'c', rally:{x:20,y:10},
      units:[ ...GRAFT_SQ.flatMap(k=>Object.entries(GRAFT_CORPS.squad).map(([t,n])=>[t,graftTile(k),n])), ['trooper','3',3] ],   /* the two squads of the garrison (nine each), three in the tunnel */
      swarmUnits:GRAFT_START,   /* your brood (swarmBrood in the first trigger) */
      buildings:[ ['relay',GRAFT_CORPS.relay], ['sentry',GRAFT_CORPS.sentry] ],   /* the Sentry Gun stands before squad north, at the tunnel mouth; a destroyed one is not replaced */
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
          for(const u of g.corps()){ const k=GRAFT_SQ.find(k=>{ const p=graftSpot(k); return Math.hypot(u.x-p.x,u.y-p.y)<8*TILE; }); if(k){ u.graftPost='station'; u.graftSq=k; if(u.def.heal) u.ownSquad=true; } else u.graftPost=u.graftSq='tunnel'; }
          for(const b of G.ents) if(!b.dead&&b.type==='relay'&&b.faction==='corps'){ b.graft=true; b.clickOnly=true; } else if(!b.dead&&b.type==='sentry'&&b.faction==='corps') b.graftSq='north';   /* a hit on the gun calls squad north, not the other */
          for(const k of GRAFT_SQ) graftFormUp(k,true); } },   /* the line and the V, both facing north */
      // a replacement walks to his squad's spot and takes his place in its formation there
      { repeat:true, when:g=>g.time>(g.vars.joinAt||0), do:g=>{ g.vars.joinAt=g.time+1;
          for(const u of graftGarrison()) if(!u.graftSq) graftAssign(u);   /* a save from when the garrison was one squad */
          for(const k of GRAFT_SQ){ const p=graftSpot(k); let fresh=false;
            for(const u of graftSquad(k)){ if(u.downed||(u.formation&&u.formation.graft===k)) continue;
              if(Math.hypot(u.x-p.x,u.y-p.y)<GRAFT_FORM.join*TILE) fresh=true; else if(!u.target&&(!u.order||u.order.type==='hold')) g.orderCorps([u],graftTile(k),'amove'); }
            if(fresh) graftFormUp(k); } } },
      // whoever comes off a ship: the repair team first (by kind), then the search party, the rest joins the garrison; none of them can be hurt for a while
      { repeat:true, when:g=>g.time>0.5, do:g=>{ const V=g.vars, rp=V.repairNeed||{}, team=[], look=[];
          for(const u of g.corps()){ if(u.graftPost||(V.hunters||[]).includes(u)) continue;
            if(rp[u.type]>0){ rp[u.type]--; u.graftPost='repair'; team.push(u); } else if(u.type==='trooper'&&V.searchNeed>0){ V.searchNeed--; u.graftPost=u.graftSq='tunnel'; look.push(u); } else graftAssign(u);
            u.invuln=true; u.graftSafe=g.time+GRAFT_CORPS.safe; G.fx.push({k:'text',x:u.x,y:u.y-24,t:1.2,max:1.2,txt:'SHIELDED',col:'#7fd3ff'}); }
          if(team.length&&graftRelay()){ const r=graftPad(); g.orderCorps(team,{x:r.x,y:r.y+3},'amove'); }   /* the tower fell while they were in the air: graftRebuild sends them */
          if(look.length) g.orderCorps(look,'3','amove');
          const s1=ptWorld('1'); for(const u of g.corps()) if(u.graftSafe&&(g.time>=u.graftSafe||(u.graftPost!=='station'&&Math.hypot(u.x-s1.x,u.y-s1.y)>GRAFT_CORPS.campR*TILE))){ u.graftSafe=null; u.invuln=false; } } },   /* the repair team and the search party: no shield once they leave the camp */
      // the garrison is short: while the tower stands, Varga flies in what it lost, in bulk (one ship at a time)
      { repeat:true, when:g=>g.time>1&&!g.vars.cut&&g.inbound()===0&&graftShort().reduce((s,[,n])=>s+n,0)>=GRAFT_CORPS.bulk, do:g=>{ const list=graftShort(); g.airdrop(list,GRAFT_CORPS.call,'1');
          if(!g.vars.callSaid||g.time>g.vars.callSaid+60){ g.vars.callSaid=g.time; g.say('Cmdr. Varga',`Kappa, replacements are on their way: ${list.reduce((s,[,n])=>s+n,0)} of them, ${GRAFT_CORPS.call} seconds out.`); } } },
      // the tower is hurt: a repair team with an Engineer (only when no team is left or on its way)
      { repeat:true, when:g=>{ const r=graftRelay(); return r&&!g.vars.cut&&r.hp<r.maxHp&&!G.ents.some(e=>!e.dead&&e.faction==='corps'&&e.graftPost==='repair')&&!Object.values(g.vars.repairNeed||{}).some(n=>n>0); },
        do:g=>{ const list=Object.entries(GRAFT_CORPS.repairTeam); g.vars.repairNeed=Object.fromEntries(list); g.airdrop(list,GRAFT_CORPS.call,'1');
          g.say('Cmdr. Varga','The relay in the north cavern is taking damage. I am sending an Engineer with an escort to patch it up. Keep that line open.'); } },
      // the repair team at the tower: the Engineer mends it while it is hurt
      { repeat:true, when:g=>g.time>(g.vars.mendAt||0), do:g=>{ g.vars.mendAt=g.time+1; graftRebuild(g); const r=graftRelay()||graftSite(); if(!r) return;
          for(const u of g.corps()) if(u.graftPost==='repair'&&u.def.builder&&!u.downed&&(!r.built||r.hp<r.maxHp)&&dist(u,r)<10*TILE&&!(u.order&&u.order.type==='repair')){ u.order={type:'repair',target:r}; u.target=null; } } },
      // the tower falls: no more ships
      { repeat:true, when:g=>g.time>0.5&&!!g.vars.cut===!!graftRelay(), do:g=>{ if(graftRelay()){ graftRelayUp(g); return; }   /* up again (graftRebuild) */ g.vars.cut=true; g.complete('relay'); g.say('Sgt. Kessler','The relay is down! Varga, do you copy? ... Nothing. Nobody is coming.');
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
