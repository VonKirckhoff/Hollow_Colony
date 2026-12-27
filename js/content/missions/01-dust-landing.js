'use strict';
/* Mission 1: Dust Landing
   Route: drop zone → canyons → Kappa Station (ambush) → the Engineer builds a Relay Tower on the station's relay pad (Nov 2026: no tower, no dropship)
          → the first drop lands on the station pad with the breaching kit → the door controls are slagged: the Engineer picks up the kit and blows the blast doors
          → before that the Engineer mends the torn gas tanks (Dec 2026)
          → north caverns (two hives) → the gas main mended in four places → back to the station for pickup.
   The Engineer is in the squad from the start (one Trooper less; that Trooper comes with the first drop). Lose him before the tower stands, or with the tower down
   and the doors still shut, and the operation is over: nobody else can raise a tower. Every drop needs the tower standing; the pickup at the end always comes.
   Two old mine shafts: one in the east wall (where the ambush comes from), one in the west wall behind the north-west hive.
   Extra Swarm keeps climbing out of them, also once both hives are burnt, so the squad has to stay alert on the way out. */
const DUST_SHAFT_E={x:79,y:35}, DUST_SHAFT_W={x:8,y:8};
/* the breaching charge on the blast doors (Nov 2026): arm 10 s standing still (a hit or a step off starts it over), then a 10 s fuse;
   the blast blows the doors away and hurts your own soldiers inside the red ring (own = damage at the charge, half at the rim) */
/* the north tunnel's blast doors: the station end (24) and the cavern end (15), both x 40–48 */
const DUST_DOOR_ROWS=[24,15];
const DUST_BREACH={ at:{x:44,y:26}, arm:10, fuse:10, blast:4.5, own:40, wave:40 };
/* the Relay Tower (Nov 2026): only the relay pad at the west end of the station platform counts (mission.relayPads); 120 salvage from the crates */
const DUST_RELAY={ pad:{x:36,y:34}, mid:{x:37,y:35} };
const DUST_BLIND=120;   /* the pickup without a tower, without an Engineer and without anyone who can throw a flare: the Icarus comes in blind, this many seconds (Nov 2026) */
const DUST_KIT={ tag:'breach', name:'Breaching kit' };
/* Dec 2026: the pickup with the Relay Tower down: a flare lit on the landing pad is enough for the Icarus to find it (no Engineer needed).
   The same goes for the second drop (the Medic and two rifles) when the tower is down then.
   r = how close to the middle of the pad (tiles) the flare must burn. (The two extra salvage crates by the eastern hive went out again for this.) */
const DUST_FLARE={ r:3 };
const dustPad=()=>G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders);
/* Dec 2026: the second drop (Medic + 2 rifles) holds the station platform instead of walking up the tunnel: here, west of the pad, by the tower */
const DUST_HOLD={x:39,y:37};
const dustPadFlare=()=>{ const p=dustPad(), c=p?{x:p.x,y:p.y}:ptWorld({x:46,y:38}); return G.flareList.some(f=>flareLit(f)&&Math.hypot(f.x-c.x,f.y-c.y)<=DUST_FLARE.r*TILE); };
/* Dec 2026: before the doors, the Engineer sets a Sentry Gun beside the Relay Tower to guard it (one of his two, buildMax).
   r = how close to the tower (tiles) it must stand; once one stood there the job is done for good: he may pack it up and take it to the hives */
const DUST_GUARD={ r:6 };
const dustGuard=()=>{ const t=dustRelay(); return t&&G.ents.find(e=>!e.dead&&e.kind==='building'&&e.type==='sentry'&&e.faction==='corps'&&e.built&&dist(e,t)<=DUST_GUARD.r*TILE); };
const dustGuardOpen=()=>G.vars&&G.vars.guardAsk&&!G.vars.guarded?dustRelay():null;   /* the tower, while it still waits for its Sentry Gun */
const dustGuardSite=()=>{ const t=dustRelay(); return t&&G.ents.find(e=>!e.dead&&e.kind==='building'&&e.type==='sentry'&&e.faction==='corps'&&dist(e,t)<=DUST_GUARD.r*TILE); };
/* Dec 2026: the station's gas supply. The tanks are mended before the doors are blown; the main's four breaks after the nests: the one by the west hive
   as soon as that hive is ash, the others once both are (the break at the tunnel mouth is the squad's cover until then). The Icarus only comes for the
   pickup once all four are whole. Only on the player's order (right-click). wave = the budget of the group the noise brings, from = the shaft it climbs out of */
/* Where they are is read from the map itself, so pipes may be moved in the Map Editor: each break is the Ruptured Main (Z) nearest to its place
   (near: a map point or a tile), the tanks are the torn pair (U) nearest to the relay pad. A break between two low runs becomes low again, else high. */
const DUST_TANKS={ near:DUST_RELAY.pad, label:'Gas tanks', wave:35, from:DUST_SHAFT_E };
const DUST_PIPES=[
  { id:'west',   near:'c',          name:'west cavern',  wave:30, from:DUST_SHAFT_W },
  { id:'east',   near:'a',          name:'east cavern',  wave:30, from:DUST_SHAFT_W },
  { id:'mouth',  near:{x:44,y:31},  name:'tunnel mouth', wave:40, from:DUST_SHAFT_E },
  { id:'tunnel', near:{x:44,y:22},  name:'tunnel',       wave:35, from:DUST_SHAFT_E } ];
function dustFindBreaks(){ const R=MAPS.canyons.layout, at=(x,y)=>(R[y]||'')[x]||'#', Z=[], U=[], used=new Set();
  for(let y=0;y<R.length;y++) for(let x=0;x<R[y].length;x++){ const c=at(x,y); if((c!=='Z'&&c!=='U')||used.has(x+','+y)) continue;
    const v=c==='Z'&&at(x,y+1)==='Z'&&at(x+1,y)!=='Z', w=c==='U'?2:v?1:3, h=c==='U'?2:v?3:1; for(let j=0;j<h;j++) for(let i=0;i<w;i++) used.add((x+i)+','+(y+j));   /* the same blocks as structLayout */
    const low=v?at(x,y-1)==='L'&&at(x,y+3)==='L':at(x-1,y)==='L'&&at(x+3,y)==='L'; (c==='U'?U:Z).push({ box:[x,y,w,h], ch:c==='U'?'G':low?'L':'H', at:c==='U'?{x,y}:{x:x+(w>>1),y:y+(h>>1)} }); }
  const pos=n=>{ if(typeof n!=='string') return n; for(let y=0;y<R.length;y++){ const x=R[y].indexOf(n); if(x>=0) return {x,y}; } return {x:0,y:0}; };
  const take=(L,n)=>{ const p=pos(n), q=L.slice().sort((a,b)=>Math.hypot(a.at.x-p.x,a.at.y-p.y)-Math.hypot(b.at.x-p.x,b.at.y-p.y))[0]; if(q) L.splice(L.indexOf(q),1); return q; };
  Object.assign(DUST_TANKS,take(U,DUST_TANKS.near)); for(const p of DUST_PIPES) Object.assign(p,take(Z,p.near)); }
dustFindBreaks();
/* Dec 2026: seconds (game time) between a nest burning and its breaks being marked, so the marks do not pop up in the middle of the hive's death (HIVE_DEATH.time) */
const DUST_MEND_WAIT=6;
/* the second drop: a Medic, two rifles and the second Engineer (he came with the first drop before) */
const DUST_DROP2=[['trooper',2],['medic',1],['engineer',1]];
const dustEngComing=()=>{ const p=dustPad(); return !!(p&&p.flight&&p.flight.cargo.includes('engineer')); };
const dustPipe=(g,p)=>g.mended('pipe-'+p.id), dustPipesLeft=g=>DUST_PIPES.filter(p=>p.box&&dustPipe(g,p)!=='done');
function dustPipeSite(g,p){ if(!p.box||dustPipe(g,p)) return; g.mendSite('pipe-'+p.id,p.box,p.ch); g.marker('pipe-'+p.id,p.at,'Repair'); g.reveal(p.at,3,8); g.ping(p.at); }
/* the noise of the repair: once per break, a group climbs out of a shaft */
function dustNoise(g,key,wave,from){ const k='noise-'+key; if(g.vars[k]) return; g.vars[k]=true; if(g.swarmCount()<30) dustShaftWave(g,from,wave);
  if(!g.vars.noiseSaid){ g.vars.noiseSaid=true; g.say('Sgt. Kessler','They hear the hammering! Movement in the shafts. Cover the Engineer until it is done.'); } }
/* the ambush is over once all seven are dead, or (Dec 2026) once those left have given up: a Scuttler that drags a body or a dead grazer to the northern hive ends up behind the
   shut blast doors and never comes back, and the objective waited for it for ever. Given up = for away s, at least min s after the start, none within near tiles of a soldier (further than any of them can see) */
const DUST_AMBUSH={ min:30, away:15, near:10 };
function dustAmbushOver(g){ const left=g.vars.ambush.filter(e=>!e.dead), V=g.vars; if(!left.length) return true;
  const men=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&!e.downed);
  if(!men.length||g.time<V.ambushAt+DUST_AMBUSH.min||left.some(e=>men.some(m=>dist(m,e)<DUST_AMBUSH.near*TILE))){ V.ambushFar=0; return false; }
  if(!V.ambushFar) V.ambushFar=g.time; return g.time-V.ambushFar>=DUST_AMBUSH.away; }
const dustReady=g=>g.vars.guarded&&g.vars.tanksOk;   /* the doors wait for the tower's Sentry Gun and the tanks */
const DUST_FLARES=6;   /* the pack of flares the first drop brings */
const dustRelay=()=>G.ents.find(e=>!e.dead&&e.kind==='building'&&e.type==='relay'&&e.faction==='corps'&&e.built);
const dustRelaySite=()=>G.ents.find(e=>!e.dead&&e.kind==='building'&&e.type==='relay'&&e.faction==='corps');
/* the radio: a drop only goes out while the tower stands */
/* anybody in the squad who can throw a flare (flareThrowers() only looks at the selection) */
const dustCanFlare=()=>G.ents.some(u=>!u.dead&&u.kind==='unit'&&u.faction==='corps'&&!u.aboard&&!u.def.builder&&!u.def.heal&&!u.def.escort);
/* out of flares while a ship waits for one on the pad: the station locker has one more, as long as somebody can throw it and none burns */
function dustFlareTopUp(g){ if(G.flares||!dustCanFlare()||G.flareList.some(f=>f.t>0)) return; G.flares=1; G.selDirty=true;
  if(!g.vars.flareMore){ g.vars.flareMore=true; g.say('Sgt. Kessler','Last flare from the station locker. Put it right on the pad.'); } }
function dustDrop(g,list,delay,rally){ if(!dustRelay()) return false; g.airdrop(list,delay,rally); return true; }
/* the breaching kit: who carries it, and dropping it again where he fell */
const dustKitCarrier=()=>G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&e.kit&&e.kit.tag===DUST_KIT.tag);
function dustKitLost(g){ const at=g.vars.kitAt||ptWorld({x:45,y:37}); dropKit(at.x,at.y,{...DUST_KIT});
  for(const e of G.ents) if(!e.dead&&e.type==='chargesite'&&e.tag==='breach') e.dead=true; if(G.charges) delete G.charges.breach;
  g.unmark('breach'); g.marker('kit',{x:at.x/TILE-0.5,y:at.y/TILE-0.5},'Breaching kit'); g.vars.kitHeld=false;
  const o=G.objectives.find(o=>o.id==='kit'); if(o){ o.state='active'; o.gone=false; o.endAt=null; G.objDirty=true; }
  g.say('Sgt. Kessler','The breaching kit is on the ground where he fell. The next Engineer picks it up.'); }
/* a group out of a mine shaft: picks types for the budget (× difficulty), they come up at the shaft and hunt the squad */
function dustShaftWave(g,shaft,budget){
  let left=budget*g.diffBudget(), out=[], guard=0;
  while(left>=15 && guard++<40){ 
    const t=pickSwarmType(left); 
    if(!t) break; 
    left-=UNITS[t].biomass; 
    out.push(...g.spawn(t,shaft,1,{order:'hunt'})); }
  const w=g.where(shaft); 
  for(let j=0;j<8;j++) 
    G.fx.push({k:'ember',x:w.x+rand(-14,14),y:w.y+rand(-6,8),vx:rand(-40,40),vy:rand(-90,-30),t:0.8,max:0.8,col:pick(['#8a7a6a','#a6ff4a'])});
  if(out.length){ 
    g.ping(shaft); 
    SFX.play('hatch',w.x,w.y); }
  return out; }
MISSIONS.push(
  {
    id:'dust-landing', title:'Dust Landing', map:'canyons',
    cremateLater:true,   /* Dec 2026: no Cremate (K) until Containment Order 1 below: nobody knows yet that the dead turn (22-squad-life.js) */
    summary:'A recon squad investigates the silent Kappa Station.',
    briefing:[
      'Kappa Station stopped transmitting thirty hours ago. Its last data burst held a single word: <i>inside</i>.',
      'Your squad, call sign DUST, lands in the canyons south-west of the station. Two routes lead there. Find out what happened and recover any salvage the drop pods scattered.',
      'There is no Command Post on this operation. The station has a landing pad, but the Icarus can only find it through a Relay Tower beside it: your Engineer builds one on the station\'s relay pad, with salvage from the crates the drop pods scattered. No tower, no reinforcements. Then a Sentry Gun beside the tower to guard it, before you touch the doors.',
      'The station feeds gas to its landing pad, and the Icarus needs that gas to lift off again. Where its tanks and pipes are torn, an Engineer has to mend them before you can go home.',
      'Keep your Medic behind the rifles, and keep your Engineer alive: he is the only one who can raise that tower.'
    ],
    start:{ salvage:0, camera:'P', grazers:3,
      units:[ ['trooper','P',3], ['gunner','P',1], ['medic','P',1], ['engineer','P',1] ],
      buildings:[], hives:['c','a'], hiveHp:2.5,
      shafts:[ {...DUST_SHAFT_E, wall:'e', creepLate:true}, {...DUST_SHAFT_W, wall:'w', creepLate:true} ] },   /* creepLate: their hypha only once both nests are ash (Dec 2026); the squad starts without a Pyro, so nobody could burn a body dragged to the east shaft */   // old mine shafts in the canyon walls: the Mycelium keeps coming up out of these
    landingZone:{ tx:45, ty:37, scripted:true },   // the station pad: only this script sends the dropship
    relayPads:[ DUST_RELAY.pad ],   /* Nov 2026: the Relay Tower only goes up on the station's pad (the one by the drop zone does not count here) */
    buildMax:{ sentry:2 },   /* the Engineer brings two Sentry Guns' worth of parts: two in all, a destroyed one is not replaced (Nov 2026) */
    /* Dec 2026: while the tower still waits for its Sentry Gun, a Sentry Gun only goes up within DUST_GUARD.r tiles of it (built or set down) */
    placeRule:(type,tx,ty)=>{ const t=dustGuardOpen(); if(type!=='sentry'||!t) return null; return Math.hypot((tx+.5)*TILE-t.x,(ty+.5)*TILE-t.y)>DUST_GUARD.r*TILE?`First the tower's guard: set this Sentry Gun within ${DUST_GUARD.r} tiles of the Relay Tower.`:null; },
    placeZone:type=>{ const t=dustGuardOpen(); return type==='sentry'&&t?{x:t.x,y:t.y,r:DUST_GUARD.r*TILE}:null; },
    repairStay:true,   /* Dec 2026: a repair ordered with the whole squad selected sends only the Engineers, the rest keep their places (smartCommand in 19) */
    buildFirst:'relay',   /* Dec 2026: nothing else is built until the Relay Tower has stood, so the crate salvage cannot go to a Sentry Gun first */
    swarm:{ shell:true, helpAt:1, lastBrood:60, biomass:95, rate:2.3, guardMax:7, guardEvery:16, hiveRage:1.6, aggro:0, waves:null,
      unlock:{ spitter:300, brute:9999 } },   /* aggro:0 until the blast doors open */
    objectives:[
      { id:'reach',  text:'Reach Kappa Station' },
      { id:'crates', text:'Recover 3 salvage crates (0/3)' }   /* not optional since Nov 2026: the Relay Tower needs their salvage */
    ],
    triggers:[
      // the station crew sealed the tunnel to the northern caverns behind them
      /* two sets of blast doors (Nov 2026): one at the station end (row 24) and one at the cavern end (row 15), so the Brood can no longer stand
         right behind the station doors and be shot from the station side; both carry the tag 'north', so the breaching charge blows both at once */
      { when:g=>g.time>0.1, do:g=>{ for(const y of DUST_DOOR_ROWS) for(let x=40;x<=48;x++) g.wall({x,y},0,'north','door'); G.shaftWarned=true; } },   /* (our own lines about the shafts, below) */
      { when:g=>g.time>0.2, do:g=>{ g.marker('station','1','Kappa Station'); g.reveal('1',4,6); } },
      { when:g=>g.time>1,  do:g=>g.say('Cmdr. Varga','Dust, this is Varga. You are down. Follow the canyons north-east to Kappa Station, the metal platform under the marker, and report.') },
      { when:g=>g.time>9,  do:g=>g.say('Sgt. Kessler','Drop pods scattered salvage through the canyons. Walk over a crate to recover it. Keep it: the Engineer needs 120 for a Relay Tower at the station, and the tower comes first. No Sentry Guns until it stands.') },
      { repeat:true, when:()=>true, do:g=>{
          const n=Math.min(3,g.stat('crates')); g.setText('crates',`Recover 3 salvage crates (${n}/3)`); if(n>=3) g.complete('crates'); } },

      // 1. the station and the ambush
      { when:g=>g.near('corps','1',4)>0, do:g=>{
          g.complete('reach'); g.unmark('station');
          g.say('Sgt. Kessler','We are at the station. The doors were forced open from the inside. No crew.'); g.vars.ambushAt=g.time+4; } },
      { when:g=>g.vars.ambushAt && g.time>g.vars.ambushAt, do:g=>{
          g.say('Cmdr. Varga','Motion contacts in the east tunnel, closing on your position. Form up and hold!');
          g.vars.ambush=[...g.spawn('drone',DUST_SHAFT_E,4,{order:'hunt'}), ...g.spawn('crawler',DUST_SHAFT_E,3,{order:'hunt'})]; g.ping(DUST_SHAFT_E);   // up out of the east mine shaft
          g.addObjective('ambush','Survive the ambush'); } },
      { when:g=>g.vars.ambush && g.time>g.vars.ambushAt+12, do:g=>g.say('Sgt. Kessler','They came out of an old mine shaft in the east wall. That hole goes deep. Keep an eye on it.') },
      { when:g=>g.stat('cocoons')>0, do:g=>g.say('Sgt. Kessler','They are cocooning our dead! Burn the cocoons before they hatch!') },
      /* Containment Order 1 (Dec 2026): the first time the Brood takes one of ours home, Tycho orders the fallen burnt. From here on a Pyro cremates a body, but only on your order */
      { when:g=>!G.cremateOrder&&(g.stat('fed')>0||g.stat('cocoons')>0), do:g=>{ g.cremateOrder();
          g.say('Cmdr. Varga','Tycho Command. Containment Order 1 is in force: none of our fallen is left to them. Pyro, burn our dead. That is an order.','alert');
          toast('Containment Order 1: select a Pyro and press K (Cremate), then click a body. Or right-click a body with a Pyro selected.',true); } },

      // 2. the Relay Tower (Nov 2026): no tower, no dropship. The Engineer builds it on the station's relay pad with salvage from the crates
      { when:g=>g.vars.ambush && dustAmbushOver(g), do:g=>{
          g.complete('ambush'); g.vars.relayAsk=true;
          if(dustRelay()){ g.say('Cmdr. Varga','Good work, Dust. And you already have a relay up: Icarus has your signal.'); return; }
          g.say('Cmdr. Varga','Good work, Dust. Icarus is standing by with reinforcements, but she cannot find the pad: the station\'s relay mast is slag. No relay, no landing. Engineer, put up a Relay Tower on the relay pad at the west end of the platform.');
          g.addObjective('relay','Build a Relay Tower on the station\'s relay pad'); g.marker('relay',DUST_RELAY.mid,'Relay pad'); g.ping(DUST_RELAY.mid); g.reveal(DUST_RELAY.mid,3,6); g.vars.relayHintAt=g.time+7; } },
      { when:g=>g.vars.relayHintAt && g.time>g.vars.relayHintAt && !dustRelay(), do:g=>{
          g.say('Sgt. Kessler',`Select the Engineer, press R for Relay Tower and click the relay pad marked on the platform. It costs 120 salvage${G.salvage<120?': we are short, so go back for the crates the drop pods scattered in the canyons':''}. Cover him while he builds.`); } },
      { repeat:true, when:g=>g.vars.relayAsk && !g.vars.relayUp, do:g=>{ const site=dustRelaySite();
          g.setText('relay',site?'Cover the Engineer while the Relay Tower goes up':`Build a Relay Tower on the station's relay pad (salvage ${Math.min(Math.floor(G.salvage),120)}/120)`); } },
      /* nothing left to pay for it (crates gone, or a tower lost later and the salvage spent): the station's spare parts make up the rest, so the mission never gets stuck */
      { repeat:true, when:g=>g.vars.relayAsk && !dustRelaySite() && G.salvage+G.ents.filter(e=>!e.dead&&e.kind==='crate'&&e.value&&!e.relic&&!e.rogue&&!e.supply&&!e.kit).reduce((n,c)=>n+c.value,0)<120, do:g=>{
          const need=Math.max(0,120-Math.floor(G.salvage)); g.give(need); if(g.vars.spares) return; g.vars.spares=true;
          g.say('Sgt. Kessler','There is a spare parts locker in the station. Not much, but with what we have it is enough for one tower. Do not lose it.'); } },
      { when:g=>g.vars.relayAsk && dustRelay(), do:g=>{
          g.complete('relay'); g.unmark('relay'); g.vars.relayUp=true; g.vars.relayWas=true; g.vars.drop1=true; g.vars.drop1At=g.time;
          g.say('Cmdr. Varga','Relay is up, Icarus has your signal. She is inbound with three rifles and a Pyro, the breaching kit for those doors and a pack of flares. Hold the platform.');
          g.airdrop([['trooper',3],['pyro',1]],18); g.addObjective('drop','Wait for reinforcements on the landing pad'); g.marker('lz',{x:46,y:38},'Landing pad');
          g.vars.relayNoteAt=g.time+8; g.vars.guardAsk=true; g.vars.guardHintAt=g.time+16;
          g.addObjective('guard',`Engineer: set up a Sentry Gun beside the Relay Tower (within ${DUST_GUARD.r} tiles)`); } },
      /* Dec 2026: the tower gets a Sentry Gun before the doors are blown */
      { when:g=>g.vars.guardHintAt && g.time>g.vars.guardHintAt && !g.vars.guarded, do:g=>{
          g.say('Sgt. Kessler',`That tower is our only line home. Engineer, select him, press T for Sentry Gun and set it down beside the tower, within ${DUST_GUARD.r} tiles. It costs 100 and it is one of your two, so place it well. Later you can pack it up (U) and take it to the nests, if you want.`); } },
      { repeat:true, when:g=>g.vars.guardAsk && !g.vars.guarded, do:g=>{ const site=dustGuardSite();
          g.setText('guard',site?'Cover the Engineer while the Sentry Gun goes up':`Engineer: set up a Sentry Gun beside the Relay Tower (within ${DUST_GUARD.r} tiles, salvage ${Math.min(Math.floor(G.salvage),100)}/100)`); } },
      /* Dec 2026: then the torn gas tanks, before anybody blows a door next to them */
      { when:g=>g.vars.guardAsk && g.vars.guarded && !g.vars.tanksOk, do:g=>{
          g.mendSite('tanks',DUST_TANKS.box,DUST_TANKS.ch); g.marker('tanks',DUST_TANKS.at,DUST_TANKS.label); g.ping(DUST_TANKS.at);
          g.addObjective('tanks','Engineer: repair the torn gas tanks beside the Relay Tower');
          g.say('Cmdr. Varga','One more thing before the doors, Dust. Icarus needs the station\'s gas to get you home, and those tanks are venting into the dark. Patch them up first.'); g.vars.tanksHintAt=g.time+7; } },
      { when:g=>g.vars.tanksHintAt && g.time>g.vars.tanksHintAt && !g.vars.tanksOk, do:g=>g.say('Sgt. Kessler','Select an Engineer and right-click the torn tanks, west of the tower. It costs nothing but time. It is loud work, so keep a few rifles with him.') },
      { when:g=>g.mended('tanks')==='busy', do:g=>dustNoise(g,'tanks',DUST_TANKS.wave,DUST_TANKS.from) },
      { when:g=>g.mended('tanks')==='done', do:g=>{ g.vars.tanksOk=true; g.complete('tanks'); g.unmark('tanks'); g.say('Sgt. Kessler','Tanks are tight. They will hold whatever we can get into them.'); } },
      /* nothing left to pay for it: the spare parts locker again, so the mission never gets stuck (not when both Sentry Guns are already spent) */
      { repeat:true, when:g=>g.vars.guardAsk && !g.vars.guarded && dustRelay() && !dustGuardSite() && !atBuildMax('sentry') && G.salvage+G.ents.filter(e=>!e.dead&&e.kind==='crate'&&e.value&&!e.relic&&!e.rogue&&!e.supply&&!e.kit).reduce((n,c)=>n+c.value,0)<BUILDINGS.sentry.cost, do:g=>{
          g.give(Math.max(0,BUILDINGS.sentry.cost-Math.floor(G.salvage))); if(g.vars.guardSpares) return; g.vars.guardSpares=true;
          g.say('Sgt. Kessler','Last of the spare parts from the station locker. Enough for one Sentry Gun by the tower.'); } },
      /* both Sentry Guns spent (lost while going up) and none left to carry: nothing to put there, so the doors do not wait for it */
      { repeat:true, when:g=>g.vars.guardAsk && !g.vars.guarded && atBuildMax('sentry') && !G.ents.some(e=>!e.dead&&((e.kind==='building'&&e.type==='sentry'&&e.faction==='corps')||(e.kind==='unit'&&e.carry&&e.carry.type==='sentry'))), do:g=>{
          g.vars.guarded=true; g.fail('guard'); g.say('Sgt. Kessler','No Sentry Guns left for the tower. It will have to do without. Keep the Brood off it yourselves.'); } },
      { repeat:true, when:g=>g.vars.guardAsk && !g.vars.guarded && dustGuard(), do:g=>{ g.vars.guarded=true; g.complete('guard');
          g.say('Sgt. Kessler','Sentry is up, the tower has a guard. If you would rather have it at the nests later, the Engineer can pack it up and carry it.'); } },
      { when:g=>g.vars.relayNoteAt && g.time>g.vars.relayNoteAt, do:g=>g.say('Sgt. Kessler','Remember that: no relay, no reinforcements. If the Mycelium\'s Brood tears that tower down, nothing lands until the Engineer has a new one up.') },
      /* the tower is down: say so, once per loss */
      { repeat:true, when:g=>g.vars.relayWas && !dustRelay() && !dustRelaySite(), do:g=>{ g.vars.relayWas=false; if(g.vars.extract) return;
          g.say('Sgt. Kessler','The Relay Tower is down! No ship can find the pad until the Engineer builds a new one on the relay pad.'); g.marker('relay',DUST_RELAY.mid,'Relay pad'); } },
      { repeat:true, when:g=>!g.vars.relayWas && g.vars.relayUp && dustRelay(), do:g=>{ g.vars.relayWas=true; g.unmark('relay'); } },
      /* the Engineer: lost before the tower stands, or with it down and the doors still shut, there is nobody to raise it, and the operation is over.
         While the tower stands, Varga sends a new one (until the doors are blown). A downed Engineer still counts: the Medic can get him up. */
      { repeat:true, when:g=>g.has('engineer')===0 && g.charge('breach')!=='blown' && !dustRelay() && !(g.vars.engCalled&&g.inbound()>0), do:g=>{
          g.lose(g.vars.relayUp?'Squad Dust lost its Engineer with the Relay Tower down. Nobody can raise a new one, no ship can find Kappa pad, and the blast doors stay shut. The operation is scrubbed.'
            :'Squad Dust lost its Engineer. Without him there is no Relay Tower, and without a tower the Icarus cannot find Kappa Station. The operation is scrubbed.'); } },
      { repeat:true, when:g=>!g.vars.engCalled && g.charge('breach')!=='blown' && g.has('engineer')===0 && dustRelay(), do:g=>{
          g.vars.engCalled=true; g.say('Cmdr. Varga','You lost your Engineer. Icarus is bringing another one to the pad. Keep him alive this time.'); g.airdrop([['engineer',1]],20); } },
      { repeat:true, when:g=>g.vars.engCalled && g.has('engineer')>0, do:g=>{ g.vars.engCalled=false; } },

      // 3. the first drop is down: the breaching kit lies on the pad; the door controls are slagged, so the Engineer blows the doors
      /* once the ship is off the pad again (so the kit does not lie under her hull) */
      { when:g=>{ const lz=G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders); return g.vars.drop1 && ((g.has('pyro')>0 && !(lz&&(lz.ship||lz.flight))) || g.time>g.vars.drop1At+90); }, do:g=>{
          g.complete('drop'); g.unmark('lz'); const lz=G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders), c=lz?{x:lz.x/TILE-0.5,y:lz.y/TILE-0.5}:{x:46,y:38};
          /* the kit and the flares go where nobody stands, else they are gone before you see them */
          const free=q=>Math.min(99,...G.ents.filter(u=>!u.dead&&u.kind==='unit').map(u=>Math.hypot(u.x/TILE-0.5-q.x,u.y/TILE-0.5-q.y)));
          const spots=[[0,0.3],[2.5,0],[-2.5,0],[2.5,1.5],[-2.5,1.5],[0,2.5]].map(([dx,dy])=>({x:c.x+dx,y:c.y+dy})).sort((a,b)=>free(b)-free(a)), p={x:(spots[0].x+0.5)*TILE,y:(spots[0].y+0.5)*TILE};
          dropKit(p.x,p.y,{...DUST_KIT}); g.vars.kitAt={x:p.x,y:p.y}; g.marker('kit',{x:p.x/TILE-0.5,y:p.y/TILE-0.5},'Breaching kit');
          g.say('Sgt. Kessler','Station log: the crew sealed the north tunnel and ran. Whatever they locked in is still behind those doors. And they fried the door controls on the way out.');
          g.say('Dropship Icarus','Left you the breaching kit on the pad. Engineer, that one is yours. Icarus out.');
          g.flarePack(spots[1],DUST_FLARES); g.say('Sgt. Kessler',`There is a pack of flares next to the kit, ${DUST_FLARES} of them. Any of us can pick it up.`);
          g.addObjective('kit','Engineer: pick up the breaching kit on the landing pad'); g.vars.kitOut=true; } },
      /* he has it: the Breach point appears */
      { repeat:true, when:g=>g.vars.kitOut && !g.vars.kitHeld && g.charge('breach')!=='armed' && g.charge('breach')!=='blown' && dustKitCarrier(), do:g=>{
          g.vars.kitHeld=true; g.complete('kit'); g.unmark('kit'); const u=dustKitCarrier(); g.vars.kitAt={x:u.x,y:u.y};
          if(!g.vars.breach) g.vars.breachAt=g.vars.breachAt||g.time+1.5; else g.vars.rearm=true; } },
      /* where he is, so the kit can fall there; he falls for good before it is armed: the kit drops, the Breach point goes */
      { repeat:true, when:g=>g.vars.kitHeld, do:g=>{ const st=g.charge('breach');
          if(st==='armed'||st==='blown'){ g.vars.kitHeld=false; for(const e of G.ents) if(e.kit&&e.kit.tag===DUST_KIT.tag&&e.kind==='unit') delete e.kit; return; }
          const u=dustKitCarrier(); if(u){ g.vars.kitAt={x:u.x,y:u.y}; return; } dustKitLost(g); } },
      { repeat:true, when:g=>g.vars.rearm && dustReady(g) && g.charge('breach')===null, do:g=>{ const B=DUST_BREACH; g.vars.rearm=false;
          g.chargeSite(B.at,'breach',{ arm:B.arm, fuse:B.fuse, blast:B.blast, own:B.own, reset:true, opens:'north', name:'breaching charge' });
          g.marker('breach',B.at,'Breach point'); g.ping(B.at); } },
      /* he has the kit but the tower has no Sentry Gun yet: first that (Dec 2026) */
      { when:g=>g.vars.kitHeld && !g.vars.guarded, do:g=>g.say('Cmdr. Varga','Not yet, Dust. Nobody blows those doors while the relay stands unguarded. Put a Sentry Gun beside the tower first.') },
      { when:g=>g.vars.kitHeld && g.vars.guarded && !g.vars.tanksOk, do:g=>g.say('Cmdr. Varga','Hold off on those doors, Dust. First the gas tanks.') },
      { when:g=>g.vars.breachAt && g.time>g.vars.breachAt && g.vars.kitHeld && dustReady(g) && g.charge('breach')===null, do:g=>{ const B=DUST_BREACH;
          g.chargeSite(B.at,'breach',{ arm:B.arm, fuse:B.fuse, blast:B.blast, own:B.own, reset:true, opens:'north', name:'breaching charge' });
          g.marker('breach',B.at,'Breach point'); g.ping(B.at); g.reveal(B.at,3,4);
          g.addObjective('breach','Blow the blast doors: the Engineer arms the breaching charge');
          g.say('Cmdr. Varga','Then we go through them. Engineer, put that breaching charge on the door. Everyone else, cover him, and stay out of the blast when it is live.'); g.vars.breach=true; } },
      // the Brood hears the drilling: a small group climbs out of the east shaft while he works
      { when:g=>g.vars.breach && g.charge('breach')==='arming', do:g=>{
          g.say('Sgt. Kessler','Movement in the east shaft. They can hear the drill. Keep them off the Engineer, if he gets hit he has to start over!'); dustShaftWave(g,DUST_SHAFT_E,DUST_BREACH.wave); } },
      { when:g=>g.charge('breach')==='armed', do:g=>{ g.unmark('breach'); g.say('Sgt. Kessler',`Charge is live! ${DUST_BREACH.fuse} seconds, everybody out of the red ring!`); } },
      { when:g=>g.charge('breach')==='blown', do:g=>{
          g.complete('breach'); g.unmark('breach'); for(const y of DUST_DOOR_ROWS) g.ping({x:44,y}); g.setSwarm({ aggro:7 });
          g.say('Cmdr. Varga','That woke them up. Biomass signature in the caverns beyond. Find the nest and destroy it.');
          g.addObjective('nest','Destroy the hive in the western cavern'); g.marker('tunnel','3','Tunnel'); g.vars.open=true; } },
      { when:g=>g.vars.open && g.near('corps','3',3)>0, do:g=>{ g.unmark('tunnel'); g.reveal('c',4,10); g.ping('c'); g.marker('nest','c','Hive'); } },

      // 4. the two hives
      { when:g=>g.vars.open && !g.hiveAt('c'), do:g=>{
          g.complete('nest'); g.unmark('nest'); g.unmark('tunnel');
          if(dustDrop(g,DUST_DROP2,20,DUST_HOLD)) g.say('Cmdr. Varga','The nest burns. But we have a second signature, bigger, in the eastern cavern. Icarus is bringing a Medic, two rifles and a second Engineer. They will hold the station platform and guard the tower.');
          else { g.vars.drop2Due=true; dustFlareTopUp(g); g.say('Cmdr. Varga','The nest burns. But we have a second signature, bigger, in the eastern cavern. I have a Medic, two rifles and a second Engineer for you, but without a relay Icarus cannot find the pad. Get that tower back up, or light the pad for her: one flare on the landing pad is enough.');
            g.marker('flare',{x:46,y:38},'Flare here'); }
          g.addObjective('nest2','Destroy the hive in the eastern cavern'); g.marker('nest2','a','Hive'); g.vars.second=true; g.vars.westAt=g.time+25;
          /* Dec 2026: the break by this nest can be mended now, or on the way back; marked DUST_MEND_WAIT s later (last triggers below) */
          g.vars.pipesAt=g.time+DUST_MEND_WAIT; g.vars.pipeSayAt=g.time+DUST_MEND_WAIT+3; } },
      { when:g=>g.vars.pipeSayAt && g.time>g.vars.pipeSayAt, do:g=>g.say('Sgt. Kessler','That pipe is the gas main from the wells up here to the station. It is broken just east of the burnt nest. If an Engineer is with us, right-click the break and he mends it. Or do it on the way back.') },
      { repeat:true, when:g=>g.vars.pipes && !g.vars.pipesDone, do:g=>{ const left=dustPipesLeft(g), n=DUST_PIPES.length-left.length;
          for(const p of DUST_PIPES){ const s=dustPipe(g,p); if(s==='busy') dustNoise(g,p.id,p.wave,p.from); if(s==='done') g.unmark('pipe-'+p.id); }
          g.setText('pipes',!g.vars.nestsOut?`Engineer: repair the gas main (${n}/${DUST_PIPES.length}). ${dustPipe(g,DUST_PIPES[0])==='done'?'The rest once the eastern hive is ash':'Now: west cavern (it can wait)'}`:`Engineer: repair the gas main (${n}/${DUST_PIPES.length}). Left: ${left.map(p=>p.name).join(', ')||'none'}`);
          if(!left.length){ g.vars.pipesDone=true; g.complete('pipes'); g.pipesOk(); g.say('Sgt. Kessler','Pressure is climbing, the lamp on the manifold is green. There is gas on the pad again.'); } } },
      /* nobody left to mend it: a new Engineer flies in while a tower or a flare shows the pad; with nobody to throw one either, the Icarus risks it */
      { repeat:true, when:g=>g.vars.nestsOut && !g.vars.pipesDone && g.has('engineer')===0 && !(g.vars.engCalled&&g.inbound()>0) && !dustEngComing()
          && !(g.vars.drop2Due&&(dustRelay()||dustPadFlare()||dustCanFlare())), do:g=>{   /* the second drop, on its way or still waiting for a signal, brings one */
          if(dustRelay()||dustPadFlare()){ g.vars.engCalled=true; g.unmark('flare'); g.say('Cmdr. Varga','You have no Engineer left to mend that main. Icarus is dropping one on the pad. Look after this one.'); g.airdrop([['engineer',1]],20); return; }
          if(dustCanFlare()){ dustFlareTopUp(g); if(!g.vars.engFlare){ g.vars.engFlare=true; g.marker('flare',{x:46,y:38},'Flare here'); g.say('Cmdr. Varga','You have no Engineer left, and no relay. Throw a flare on the landing pad, then Icarus can drop one.'); } return; }
          g.vars.pipesDone=true; g.fail('pipes'); for(const p of DUST_PIPES){ g.mendOff('pipe-'+p.id); g.unmark('pipe-'+p.id); }
          g.say('Dropship Icarus','Nobody left down there to mend the main? Then I come in on what I have in my own tanks. It has to be enough.'); } },
      { repeat:true, when:g=>g.vars.drop2Due && !g.vars.extract, do:g=>{ const flare=!dustRelay()&&dustPadFlare();
          if(!dustRelay()&&!flare){ dustFlareTopUp(g); return; }
          g.vars.drop2Due=false; g.unmark('flare'); g.airdrop(DUST_DROP2,20,DUST_HOLD);
          g.say('Cmdr. Varga',flare?'Icarus sees your flare. She is on her way with the Medic, two rifles and the Engineer. They will hold the station platform.':'Relay is back. Icarus is on her way with the Medic, two rifles and the Engineer. They will hold the station platform.'); } },
      { when:g=>g.vars.westAt && g.time>g.vars.westAt, do:g=>{ g.reveal(DUST_SHAFT_W,3,6);
          g.say('Sgt. Kessler','Contact behind the burnt nest! There is a mine shaft in the west wall, they are climbing out of it.'); dustShaftWave(g,DUST_SHAFT_W,40); g.vars.westNext=g.time+75; } },
      // while the second hive lives, the west shaft keeps sending a few after the squad
      { repeat:true, when:g=>g.vars.westNext && !g.vars.extract && g.time>g.vars.westNext && g.swarmCount()<25, do:g=>{ dustShaftWave(g,DUST_SHAFT_W,35); g.vars.westNext=g.time+75; } },
      { when:g=>g.vars.second && g.time>(g.vars.secondT||(g.vars.secondT=g.time+40)), do:g=>{ g.say('Sgt. Kessler','Movement behind us, from the east shaft. They are trying to cut us off!'); dustShaftWave(g,DUST_SHAFT_E,70); } },

      // 5. back to the station for pickup
      /* Nov 2026: the pickup needs the Relay Tower too. Dec 2026: or a flare burning on the landing pad (DUST_FLARE): with the tower down, a soldier throws
         one there and the Icarus comes in on it, so a lost Engineer no longer leaves the squad stuck. Nobody left who can throw one and no Engineer:
         the Icarus comes in blind, slower (DUST_BLIND s) */
      { when:g=>g.vars.second && !g.hiveAt('a'), do:g=>{
          g.complete('nest2'); g.unmark('nest2'); g.vars.nestsAt=g.time+DUST_MEND_WAIT; } },
      { when:g=>g.vars.nestsOut && g.vars.pipesDone, do:g=>{
          g.vars.homeward=true; g.vars.drop2Due=false;   /* going home: the second drop is called off */
          if(dustRelay()) return;
          if(!G.flares && dustCanFlare()){ G.flares=1; G.selDirty=true; g.vars.flareGiven=true; }
          g.say('Cmdr. Varga','The gas is back. But your relay is down: Icarus cannot find Kappa pad on her own. Get back to the station and light the pad for her: one flare on the landing pad is enough.');
          g.say('Sgt. Kessler',`Select a rifle, press L and throw a flare onto the landing pad${g.vars.flareGiven?'. I kept one back for this':''}. Or the Engineer puts up a new Relay Tower, if we still have one.`);
          g.addObjective('rerelay','Throw a flare on the landing pad for the pickup'); g.marker('flare',{x:46,y:38},'Flare here'); g.ping({x:46,y:38}); } },
      /* the flare is lit on the pad: that is the signal, it stays done even after it burns out */
      { repeat:true, when:g=>g.vars.homeward && !g.vars.extract && !g.vars.padLit && dustPadFlare(), do:g=>{ g.vars.padLit=true; } },
      { repeat:true, when:g=>g.vars.homeward && !g.vars.extract && !dustRelay() && !g.vars.padLit, do:g=>{
          const site=dustRelaySite(); g.setText('rerelay',site?'Cover the Engineer while the Relay Tower goes up':`Throw a flare on the landing pad for the pickup (${G.flares} flare${G.flares===1?'':'s'} left)`);
          /* out of flares while the tower is still down: the station locker has one more, as long as somebody can throw it */
          dustFlareTopUp(g);
          if(g.has('engineer')===0 && !dustCanFlare() && !g.vars.blind){ g.vars.blind=true; g.fail('rerelay');
            g.say('Cmdr. Varga','Nobody left who can light the pad. Icarus will come in blind on your beacon. It will take her longer, so hold out and get to the pad.'); } } },
      { when:g=>g.vars.homeward && (dustRelay() || g.vars.padLit || g.vars.blind), do:g=>{ const t=g.vars.blind&&!dustRelay()&&!g.vars.padLit?DUST_BLIND:60;
          const asked=G.objectives.some(o=>o.id==='rerelay'); if(asked){ g.complete('rerelay'); g.unmark('flare'); g.unmark('relay'); }
          g.say('Cmdr. Varga',t===DUST_BLIND?`Icarus is on a blind approach. ${t} seconds. Get back to the pad, and watch your flanks.`
            :!asked?'That did it, the pad has gas. Dropship is inbound to Kappa Station. Get back to the pad, and watch your flanks.'
            :g.vars.padLit&&!dustRelay()?'Icarus sees your flare. Dropship is inbound to Kappa Station. Get back to the pad, and watch your flanks.'
            :'Relay is up, Icarus has your signal. Dropship is inbound to Kappa Station. Get back to the pad, and watch your flanks.');
          g.addObjective('extract','Everyone back to the landing pad for pickup'); g.marker('ex',{x:46,y:38},'Pickup'); g.vars.extract=true; g.landShip(null,t); g.setTimer(t,'Dropship'); g.vars.shaftNext=g.time+12; } },
      // the hives are gone, the mine shafts are not: waves keep climbing out of them until the dropship leaves
      { repeat:true, when:g=>g.vars.extract && !g.vars.won && g.time>g.vars.shaftNext, do:g=>{
          if(!g.vars.shaftSaid){ g.vars.shaftSaid=true; g.say('Sgt. Kessler','The nests are gone, but they are still coming up the mine shafts. Stay sharp all the way to the pad!'); }
          if(g.swarmCount()<30) g.wave(g.vars.shaftWaves?60:90,(g.vars.shaftWaves||0)%2?undefined:{x:46,y:38});   // the first out of the shaft nearest the pad, then turn and turn about with a random one (never one our troops stand on)
          g.vars.shaftWaves=(g.vars.shaftWaves||0)+1; g.vars.shaftNext=g.time+35; } },
      // the whole squad has to be aboard before the dropship leaves
      { repeat:true, when:g=>g.vars.extract && !g.vars.won, do:g=>g.setText('extract',g.vars.landed?`Everyone aboard the dropship before it lifts off (${g.aboard(null)}/${g.troops()})`:`Everyone back to the landing pad for pickup (${Math.min(g.near('corps',{x:46,y:38},5),g.troops())}/${g.troops()})`) },
      /* the pickup (Nov 2026): the Icarus lands a minute later and waits 90 seconds; the Brood goes for its hull; late is lost */
      { when:g=>g.vars.extract && g.shipDown(null) && !g.vars.landed, do:g=>{ g.vars.landed=true; g.setTimer(g.shipLeft(null),'Lift-off'); g.say('Dropship Icarus','Wheels down on Kappa pad. Ninety seconds, Dust, then I am gone.'); } },
      { when:g=>g.vars.landed && !g.vars.won && g.shipGone(null), do:g=>{ g.clearTimer(); g.lose(g.shipGone(null)==='hull'?'The Mycelium\'s Brood swarmed the Icarus and she had to pull out. Squad Dust is left behind at Kappa Station.':'The Icarus could not wait. Squad Dust is left behind at Kappa Station.'); } },
      { when:g=>g.vars.landed && g.troops()>0 && g.aboard(null)>=g.troops(), do:g=>{ g.vars.won=true; g.clearTimer(); g.liftOff(null); g.complete('extract'); g.unmark('ex'); g.win('Squad Dust is aboard. Kappa Station is ours again, for now.'); } },
      /* marking the breaks, DUST_MEND_WAIT s after a nest burns (Dec 2026). Last in the list on purpose: a save keeps the triggers by their place */
      { when:g=>g.vars.pipesAt && g.time>g.vars.pipesAt, do:g=>{ dustPipeSite(g,DUST_PIPES[0]); g.addObjective('pipes','Repair the gas main'); g.vars.pipes=true; } },
      { when:g=>g.vars.nestsAt && g.time>g.vars.nestsAt, do:g=>{
          g.vars.nestsOut=true; for(const p of DUST_PIPES) dustPipeSite(g,p); const n=dustPipesLeft(g).length;
          g.addObjective('pipes','Repair the gas main'); g.vars.pipes=true; if(g.vars.pipesDone) return;
          g.say('Cmdr. Varga',`Both nests are ash. But Icarus cannot take you home yet: there is no gas on the pad, and without it she does not lift off again. The main is still broken in ${n} place${n===1?'':'s'}. Mend it, then I send her.`);
          g.say('Sgt. Kessler','Right-click a break with an Engineer. The one at the tunnel mouth is our cover on the platform: once it hangs up there again, we have nothing left to duck behind. You choose when.'); } }
    ]
  }
);
