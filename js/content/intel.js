'use strict';
/* Hollow Colony: the Intel screen (campaign and main menu). Which units and structures are shown on each tab,
   plus a short field note per entry. The numbers themselves come straight from UNITS and BUILDINGS.
   extras: entries that are no unit or building of their own (a case, a pad, a crate, her Seed, the raiders), from INTEL_EXTRA.
   Every entry moves in Intel: a little looping scene per key, in js/engine/21b-intel-anim.js (INTEL_SCENES). */
const INTEL_TABS = [
  { id:'corps',  name:'Lunar Corps', units:['trooper','gunner','pyro','medic','engineer','scientist'] },
  { id:'struct', name:'Structures',  buildings:['hq','relay','sentry','barricade','lz','uplink','generator','chargesite','charge','medtent','terminal','door','wreck','rubble'], extras:['dropship','relaypad','salvage','stabcase'] },
  { id:'infra',  name:'Infrastructure', extras:['piperun','manifold','rupturedmain','tanks','habwall','concwall','labfurn','homefurn'] },   /* Kappa Station's pipes, tanks and walls (Dec 2026): part of the map, no buildings (maps/_structures.js) */
  { id:'terrain', name:'Terrain', extras:['slabrock','mirrorpool','sappool','rockisland'] },   /* slab rock and pools (Dec 2026): part of the ground (maps/_relief.js), pictures in 21f-intel-terrain.js */
  { id:'swarm',  name:'Mycelium',       units:['crawler','drone','spitter','brute','seedling','bloater','husk','broodmother'], buildings:['hive','cocoon','membrane','shaft'], extras:['heart'] },
  { id:'other',  name:'Other',       units:['grazer'], extras:['herdbull','herdcalf','raiders'] }   /* the herd (Dec 2026): the cow is the unit, the bull and the calf are extras */,
  { id:'rogue',  name:'Rogue Strain', rogue:true },   /* the Osprey crew, strains and taint (31-rogue.js); always shown; until the Rogue campaign is open it holds only a lock, no entries */
  { id:'relics', name:'Relics',      relics:'item' },   /* the hidden items of the old colony */
  { id:'eggs',   name:'Ancient Eggs', relics:'egg' }      /* the ancient eggs, a tab of their own (Dec 2026) */
];
const INTEL_NOTES = {
  trooper:  'The backbone of every squad. Range 5 outreaches every Mycelium unit, the Spitter (4.6) just barely.',
  gunner:   'Huge damage per second and his fire pins the Mycelium\'s Brood down (suppression slows them). Slow, so keep him behind the Troopers.',
  pyro:     'Short range, but the flame hits everything around his target. The answer to cocoons, hives and packed waves, and he burns the bodies of the fallen before the Mycelium\'s Brood can claim them. Where his flame lands, the ground keeps burning for a few seconds: lay it across a path and the Mycelium\'s Brood runs through fire.',
  medic:    'Patches up the downed first (4 seconds of work), then heals the worst wounded. Only uses his sidearm when nobody nearby needs him. Cannot heal the risen.',
  engineer: 'Builds, repairs and arms charges. Repairs nearby structures on his own, also in the defensive stance, and shoots back while he works.',
  scientist:'An escort: she follows your nearest soldier and must survive the mission.',
  hq:       'Trains every soldier type. Lose it and most missions are lost.',
  relay:    'Steady salvage income. Only on relay pads, and the Mycelium\'s Brood likes to hit them.',
  sentry:   'Outranges every Mycelium unit. An Engineer can fold it up (U) and set it up somewhere else.',
  barricade:'Cheap. Blocks a corridor so the Mycelium\'s Brood has to chew through it first. An Engineer can fold it up and set it down elsewhere, or take it apart for part of its cost.',
  lz:       'Order replacements here. The dropship cannot be shot, but the soldiers it brings can.',
  charge:   'Mission object: armed by an Engineer, then it has to survive its fuse.',
  generator:'Mission object: an Engineer repairs it to full to bring it online. It goes down when badly damaged.',
  uplink:   'Mission object. On High Ground an Engineer has to set it up, and the Mycelium\'s Brood tears it down when you leave it alone; he can set it up again. Beacons that are online are joined by beams of light, and when all of them are, they send. In Hunted nobody maintains them any more: anyone can hold one by standing next to it.',
  chargesite:'Mission object (Dead Signal, Dust Landing): the spot where a charge has to go, next to a nest or against the blast doors. The Engineer must stand still on it the whole time; in Dust Landing a hit makes him start over.',
  medtent:  'Mission object (Night Shift). Twelve wounded and a case of stabilizer in front of each tent. Nothing shoots at the tents themselves: the raiders want what is in them.',
  terminal: 'Mission object (Night Shift). The raiders\' Medic has to stand right next to it. What she has pulled off it, she keeps: break her off early and often.',
  door:     'Mission object (The Hollow Colony): Dr. Maas locked herself in behind it. It opens when your squad comes close.',
  wreck:    'The Osprey (LC-13), at Hollow Colony. The Corps lists her crew as lost with all hands. Look closer at what lies around it.',
  rubble:   'Left behind where a seismic charge brought the cave down (Dead Signal). It blocks the way for good.',
  shaft:    'Some shafts belong to a hive and take over its guards and waves once you burn it. The Osprey crew uses them too, to get away and to come back: the Brood lets them pass.',
  crawler:  'Fast and fragile, often in numbers. Cheap to lose, so the Mycelium\'s Brood throws them first.',
  seedling: 'A swollen pod on eight writhing tentacles that a hive grows to carry the Mycelium\'s Brood somewhere new. It cannot fight. Where it digs in, far from people and other nests, a young nest grows within seconds. Kill it before it roots.',
  bloater:  'Lunar fauna the Mycelium\'s Brood killed, dragged home to a hive and remade. Slow and tough, and when it dies it bursts in a cloud of acid that burns your soldiers (and the Mycelium\'s Brood). Kill it at range.',
  drone:    'Melee warrior. Dangerous in packs; a Gunner or a Pyro breaks them up. Scuttlers guard the bodies of the fallen and drag them home to the hypha around a hive.',
  spitter:  'Acid artillery at range 4.6: it outreaches Pyros and Medics. Its acid leaves a burning pool for a few seconds.',
  husk:     'A fallen soldier, remade. Dragged onto the hypha, the hive spits spores on him, pale threads crawl over him and pull him under: the mound beats like a heart until it cracks, and the Husk tears out full grown. Burn the body or the mound before that, it is your moment. It leaves the hypha and hunts your squad, and screams over every kill: the soldiers close to it flinch.',
  brute:    'Armoured siege beast that goes for walls and structures. Focus fire and keep your distance.',
  broodmother:'Boss. Rooted most of the time, but charges into your lines, lays eggs and sprays acid. Regenerates when left alone.',
  hive:     'Notices soldiers who come close: its guards attack and it births a brood. Every hit makes it scream for more. Badly hurt, it calls the other hives. Some fold thick petals over themselves as they are hurt: rounds barely scratch a shut hive, so kill what it births and wait until it opens. Even dead, such a hive can let out a last brood. Regrows when left alone. The hypha around it heals every Mycelium unit standing on it, and it withers once the hive is dead. Bring a squad, not a hero.',
  cocoon:   'A fallen body the hypha has pulled under: a mound of woven threads with a small fungus on top, beating faster and faster. A Husk tears out of it (a Sporebag out of a grazer) unless you burn it first.',
  membrane: 'Organic wall that seals tunnels. Has to be burned or shot through.',
  grazer:   'Lives in small herds, each with a bull. Pet one (Shift + click) and it stays with your squad, fetches your flares and barks at Brood you cannot see yet. The Brood drags a dead one home to a hive, where it becomes a Sporebag: let a Pyro burn the carcass first.'
};
/* what a piece of the station (a map character of maps/_structures.js) does on the field, read from the game's own rules */
const infraStats=(ch,size)=>[['Size',size],['On foot',structWalk(()=>ch,0,0)?'walk under it':'blocks the way'],['Bullets, sight',FIRE_BLOCK[ch]?'stopped':'pass over it'],['Cover','−'+Math.round((1-SQUAD.cover.factor)*100)+'% ranged damage']];
const furnStats=room=>{ const L=Object.values(FURNITURE).filter(f=>f.room===room), n=k=>L.filter(f=>f.fire===k).map(f=>f.name.toLowerCase()).join(', '); return [['Shoot over',n('low')],['Stops bullets, see through',n('glass')],['Stops bullets and sight',n('solid')],['Cover','−'+Math.round((1-SQUAD.cover.factor)*100)+'% ranged damage']]; };
/* entries that are no unit or building of their own. stats: [label, value]; a function is called when the card is shown */
const INTEL_EXTRA = {
  herdbull:{ name:'Herd Bull', role:'Lunar fauna · guards the herd', faction:'wild', tags:['Never flees','One in every herd'],
    desc:'Black, heavier than the cows, with swept horns and a gold ring in his nose. He scrapes the ground and snorts at the Mycelium\'s Brood, turns round and kicks when it comes close, and charges whatever attacks his herd.',
    note:'That goes for your soldiers too: shoot at a grazer on purpose and he comes for the one who fired. Stop shooting and he calms down.',
    stats:()=>[['HP',UNITS.grazer.hp*PETX.bullHp],['Charge',PETX.bullRam],['Kick',PETX.bullKick],['On soldiers','×'+PETX.bullMan],['Hears the Brood',PETX.hear+' tiles'],['Guards',PETX.bullHerd+' tiles round him']] },
  herdcalf:{ name:'Calf', role:'Lunar fauna · guard of the squad', faction:'wild', tags:['Cannot be hurt','One per mission'],
    desc:'Small, white and always in somebody\'s way. The calf of Blaar and Endgame wanders round your squad, trips over its own feet, and goes to see what moves in the dark. When the Mycelium\'s Brood comes too close it runs back, barking.',
    note:'When its soldier goes down, it drags him to the nearest Medic. That has saved people who lay too far away for any Medic to reach.',
    stats:()=>[['Drags to a Medic','up to '+PETX.calfMedic+' tiles'],['Hears the Brood',PETX.hear+' tiles'],['Stays round you',PETX.calfFar.join(' to ')+' tiles'],['Comes to you','every '+PETX.calfVisit+' s'],['Naps','every '+PETX.calfNapEach+'rd visit']] },
  dropship:{ name:'Dropship Icarus', role:'Transport · LC-71', faction:'corps',
    desc:'Squad Dust\'s dropship, LC-71 on her flanks. She brings replacements down to a Landing Zone and takes the squad home from a pickup: engines down over the pad, legs out, ramp down at her tail.',
    note:'She cannot be shot in the air. On a pickup she waits only so long: when the Mycelium\'s Brood breaks her hull or time runs out, she leaves, with or without you.',
    stats:()=>[['Waits on a pickup',SHIP.wait+' s'],['Boarding','one by one, up the ramp'],['Size','2.5× the pad']] },
  relaypad:{ name:'Relay Pad', role:'2×2 build site', faction:'corps',
    desc:'A yellow-striped pad in the regolith. The only place a Relay Tower can stand.',
    note:'Claim the pads early: every tower pays salvage and adds supply, and the Mycelium\'s Brood knows it.', stats:()=>[['Tower','Relay Tower'],['Salvage/s',BUILDINGS.relay.income],['Supply','+'+BUILDINGS.relay.supply]] },
  salvage:{ name:'Salvage Crate', role:'Pick-up', faction:'corps',
    desc:'Supplies the colonists and earlier missions left behind, scattered over every map.',
    note:'Walk any soldier over it. Some lie off the beaten track, in a crater or behind a nest.', stats:()=>[['Salvage','40 to 60']] },
  stabcase:{ name:'Stabilizer Case', role:'Mission object · Night Shift', faction:'corps',
    desc:'A cold case of Dr. Maas\'s stabilizer, one in front of each tent of the Kappa field hospital.',
    note:'The raiders want them: one of them only has to stand at a case for a moment and it is gone. Keep a soldier between the cases and the dark.',
    stats:()=>{ const m=MISSIONS.find(x=>x.id==='night-shift'); return [['Taken in',((m&&m.job.nsGrab)||2.5)+' s'],['Cases','3']]; } },
  /* Infrastructure: their pictures come from INFRA_PIC (21b-intel-anim.js) */
  piperun:{ name:'Pipe Run', role:'Kappa Station · pipework', faction:'none', tags:['Cannot be destroyed'],
    desc:'Three lines side by side: the rusty main, an insulated coolant line and a thin yellow gas line. Low runs lie knee-high on concrete saddles, high runs cross overhead on steel trestles. Where a stretch has torn away, the ends still leak.',
    note:'Your squad walks under a high run, and so does the Mycelium\'s Brood. A low run stops both: shoot over it while they go round.',
    stats:()=>[['Low run','blocks the way'],['High run','walk under it'],['Bullets, sight','pass over it'],['Cover','low run only, −'+Math.round((1-SQUAD.cover.factor)*100)+'%']] },
  manifold:{ name:'Pressure Manifold', role:'Kappa Station · pipework', faction:'none', tags:['Cannot be destroyed'],
    desc:'The junction that shared out pressure between the station\'s lines. A run that ends here is bolted on with its own feed coupling. One gauge still trembles, the other is cracked and stuck in the red.',
    note:'Good cover for two or three soldiers, and they can still fire over it.', stats:()=>infraStats('M','2×2') },
  rupturedmain:{ name:'Ruptured Main', role:'Kappa Station · pipework', faction:'none', tags:['Cannot be destroyed'],
    desc:'A main that snapped under pressure. The torn end is bent upward and crusted with ice, the piece that broke off lies beside it in the dust. Every few seconds it still coughs up a burst of vapour.',
    note:'The vapour is harmless. The pipe itself is cover in the open, until an Engineer mends it: then it hangs overhead again and covers nobody.', stats:()=>infraStats('Z','3×1') },
  tanks:{ name:'Twin Bullet Tanks', role:'Kappa Station · gas storage', faction:'none', tags:['Cannot be destroyed'],
    desc:'Two pressure vessels of nitrogen, N2 · A and N2 · B, on concrete saddles with a walkway on top. Some are still whole. On others one tank has split open and rolled off its saddles, and the second leaks a thick, cold mist.',
    note:'Taller than a soldier: nobody sees or shoots through them, so look round the corner before you walk round it. They do not explode, and the mist does no harm. Where a mission asks for it, an Engineer makes a torn pair whole again.', stats:()=>infraStats('G','2×2') },
  habwall:{ name:'Hab Wall Panel', role:'Kappa Station · wall', faction:'none', tags:['Cannot be destroyed'],
    desc:'The pressure hull of the living quarters: two steel skins with foam between them, bolted to heavy frames. Some panels have a broken window, a faded stencil or an emergency lamp that will not give up. Where the hull was torn the sheets curl and the cables still spark.',
    note:'Stops bullets and sight, windows included. What waits behind it shows itself late. A wall that fell over blocks nothing: walk right over it.', stats:()=>infraStats('V','1×1 a panel') },
  concwall:{ name:'Concrete Wall', role:'Kappa Station · wall', faction:'none', tags:['Cannot be destroyed'],
    desc:'Cast walls of moon concrete, broken along the top, with bent rebar sticking out and grit trickling down. They stand on their own, run on into the steel panels or were built straight onto the rock.',
    note:'Lower than a steel panel, but it still stops bullets and sight. A corner covers a squad from two sides. Where one fell over, you can walk across the slabs.', stats:()=>infraStats('K','1×1 a stretch') },
  /* furniture (maps/_furniture.js): furnStats reads from the pieces what bullets do */
  labfurn:{ name:'Lab Fittings', role:'Hollow Colony · furniture', faction:'none', tags:['Cannot be destroyed'],
    desc:'What is left of Dr. Maas\'s laboratory: culture tanks with something still turning in the green, a freezer that never warmed up, a glove box nobody should open, benches, a server rack and her notes on a glass board.',
    note:'A bench stops you, not your bullets: kneel behind it and fire over it. Behind the freezer or the server rack nobody sees you coming. The same goes for them. Near a nest the hypha grows over all of it.', stats:()=>furnStats('lab') },
  homefurn:{ name:'Living Quarters', role:'Hollow Colony · furniture', faction:'none', tags:['Cannot be destroyed'],
    desc:'Bunk beds, lockers with names on them, one kitchen, a table with the last meal still on it, a sickbay and a corner where children played. The ceiling came down on most of it years ago.',
    note:'Lockers and the kitchen block hide what stands behind them. Bunk beds and plant racks stop bullets, but you can look through them. Over the canteen table you just shoot.', stats:()=>furnStats('home') },
  /* Terrain: their pictures come from TERR_PIC (21f-intel-terrain.js), their numbers from TERRAIN_FX (07b-relief.js) */
  slabrock:{ name:'Slab Rock', role:'Terrain · high ground', faction:'none', tags:['Walkable','No building on it'],
    desc:'Low plates of cracked bedrock that break through the regolith in two steps. Your squad walks straight over them, and so does everything else.',
    note:'The top is a good place for whoever has to see or shoot far. The Mycelium\'s Brood knows that too: a Spitter on a rock reaches further than you are used to.',
    stats:()=>{ const F=TERRAIN_FX.rock; return [['Sight','+'+F.sight+' tiles'],['Range','+'+F.range+' tile'],['Close combat','sees further only'],['Size','2 or 4 tiles']]; } },
  mirrorpool:{ name:'Mirror Pool', role:'Terrain · shallow water', faction:'none', tags:['Walkable, ankle deep','No building in it','Hypha does not grow here'],
    desc:'Black, still water between crumbled banks and loose stones. On a clear mission the Earth and the stars shine in it.',
    note:'Wading makes you slow, but so is whatever comes after you. Keep the pool between you and them. A Pyro\'s flames do not keep burning on it.',
    stats:()=>{ const F=TERRAIN_FX.mirror; return [['Speed, everyone',Math.round(F.slow*100)+'%'],['Fire',F.quench?'goes out':'keeps burning'],['Acid',F.quench?'rinses off':'stays'],['Size','2 to 7 tiles']]; } },
  sappool:{ name:'Sap Pool', role:'Terrain · Mycelium sap', faction:'none', tags:['Walkable, ankle deep','No building in it'],
    desc:'What seeps out of the Mycelium gathers in hollows near its hives: a green, glowing soup with a slimy edge and roots that drink from it.',
    note:'It slows your soldiers down and not the Mycelium\'s Brood, which heals in it, even faster than on the hypha. Lure it out before you fight.',
    stats:()=>{ const F=TERRAIN_FX.sap; return [['Speed, soldiers',Math.round(F.slow*100)+'%'],['Speed, Brood',Math.round(F.brood*100)+'%'],['Heals the Brood',F.heal+' HP/s'],['Ground fire','does not catch']]; } },
  rockisland:{ name:'Rock Island', role:'Terrain · slab rock in a pool', faction:'none', tags:['Walkable','No building on it'],
    desc:'A slab of rock with water all the way round it.',
    note:'Made to be held. From the top you see and shoot further, and whoever wants you off it has to wade through the pool first. Mind your own way out: you wade just as slowly.',
    stats:()=>{ const R=TERRAIN_FX.rock, W=TERRAIN_FX.mirror; return [['Sight on top','+'+R.sight+' tiles'],['Range on top','+'+R.range+' tile'],['Speed in the water',Math.round(W.slow*100)+'%'],['Room for','a small squad']]; } },
  heart:{ name:'Her Seed', role:'Mission object · The Seed Wakes', faction:'swarm',
    desc:'A knot as big as a man, ripped out of the Matron\'s roots when the Osprey crew bled her, days before Dust killed her. Under its hard rind the core still pulses, and its sap carries the strain at its strongest. It slept in a freezer case until it went home to her lair and rooted there.',
    note:'In The Matron, Dust finds only its split husk. In Rogue job 8 the Heir grows out of it and leaves it behind when she flees: stand one of the crew on it and Devreese puts it in your blood (Ascension) before Dust comes down.',
    stats:()=>[['Into the blood','8 s'],['Dust comes down in','150 s']] },
  /* the Osprey crew as Dust meets them: nameless until Night Shift is won */
  raiders:()=>{ const known=typeof isDone==='function'&&isDone('night-shift'), O=typeof OSPREY!=='undefined'?OSPREY:{hp:{normal:2.5},breakAt:0.25,hiveHeal:6};
    return { name:known?'The Osprey crew':'Unidentified raiders', role:known?'Hostile · Containment Order 9':'Hostile · no IFF', faction:'rogue',
      desc:known?'The crew of the Osprey, listed as lost with all hands at Hollow Colony. Alive, and carrying the strain in their blood. Under Containment Order 9 the Corps engages them on sight.'
        :'Soldiers in Corps armour without a transponder. They move like a fire team, they take a burst and keep walking, and the Mycelium\'s Brood walks right past them.',
      note:'They never stay down. Hurt one to a quarter of his health and he breaks off in a cloud of smoke, out of reach. He goes down the nearest shaft, heals in the dark below, and comes back. They march in a wedge, and they never go back through your lines.',
      stats:()=>[['Health','×'+O.hp.normal+' a soldier'],['Breaks off at',Math.round(O.breakAt*100)+'%'],['Heals underground',O.hiveHeal+' HP/s'],['XP for breaking one','+'+(O.xp||3)]] }; }
};
