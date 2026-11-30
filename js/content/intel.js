'use strict';
/* Hollow Colony: the Intel screen (campaign and main menu). Which units and structures are shown on each tab,
   plus a short field note per entry. The numbers themselves come straight from UNITS and BUILDINGS.
   extras: entries that are no unit or building of their own (a case, a pad, a crate, her Seed, the raiders), from INTEL_EXTRA.
   Every entry moves in Intel: a little looping scene per key, in js/engine/21b-intel-anim.js (INTEL_SCENES). */
const INTEL_TABS = [
  { id:'corps',  name:'Lunar Corps', units:['trooper','gunner','pyro','medic','engineer','scientist'] },
  { id:'struct', name:'Structures',  buildings:['hq','relay','sentry','barricade','lz','uplink','generator','chargesite','charge','medtent','terminal','door','wreck','rubble'], extras:['dropship','relaypad','salvage','stabcase'] },
  { id:'swarm',  name:'Mycelium',       units:['crawler','drone','spitter','brute','seedling','bloater','grafter','husk','broodmother'], buildings:['hive','egg','cocoon','membrane','shaft'], extras:['heart'] },
  { id:'other',  name:'Other',       units:['grazer'], extras:['raiders'] },
  { id:'rogue',  name:'Rogue Strain', rogue:true },   /* the Osprey crew, strains and taint (31-rogue.js); always shown; until the Rogue campaign is open it holds only a lock, no entries */
  { id:'relics', name:'Relics',      relics:true }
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
  barricade:'Cheap. Blocks a corridor so the Mycelium\'s Brood has to chew through it first.',
  lz:       'Order replacements here. The dropship cannot be shot, but the soldiers it brings can.',
  charge:   'Mission object: armed by an Engineer, then it has to survive its fuse.',
  generator:'Mission object: an Engineer repairs it to full to bring it online. It goes down when badly damaged.',
  uplink:   'Mission object (High Ground, Hunted). A beacon nobody stands at stays as it is: leave a squad or a Sentry Gun there, or it changes hands behind your back.',
  chargesite:'Mission object (Dead Signal, Dust Landing): the spot where a charge has to go, next to a nest or against the blast doors. The Engineer must stand still on it the whole time; in Dust Landing a hit makes him start over.',
  medtent:  'Mission object (Night Shift). Twelve wounded and a case of stabilizer in front of each tent. Nothing shoots at the tents themselves: the raiders want what is in them.',
  terminal: 'Mission object (Night Shift). The raiders\' Medic has to stand right next to it. What she has pulled off it, she keeps: break her off early and often.',
  door:     'Mission object (The Hollow Colony): Dr. Maas locked herself in behind it. It opens when your squad comes close.',
  wreck:    'The Osprey (LC-13), at Hollow Colony. The Corps lists her crew as lost with all hands. Look closer at what lies around it.',
  rubble:   'Left behind where a seismic charge brought the cave down (Dead Signal). It blocks the way for good.',
  shaft:    'Some shafts belong to a hive and take over its guards and waves once you burn it. Others are old mine shafts the Osprey crew uses to get away, and to come back.',
  crawler:  'Fast and fragile, often in numbers. Cheap to lose, so the Mycelium\'s Brood throws them first.',
  seedling: 'A swollen pod on eight writhing tentacles that a hive grows to carry the Mycelium\'s Brood somewhere new. It cannot fight. Where it digs in, far from people and other nests, a young nest grows within seconds. Kill it before it roots.',
  bloater:  'Lunar fauna the Mycelium\'s Brood killed, dragged home to a hive and remade. Slow and tough, and when it dies it bursts in a cloud of acid that burns your soldiers (and the Mycelium\'s Brood). Kill it at range.',
  grafter:  'The parasite of the Mycelium\'s Brood. It only hatches from a hive egg when a body (a soldier, or a grazer) lies in the hypha of its hive. It runs to the body, latches on and infects it in a few seconds: then the body becomes a cocoon. It cannot fight. One shot kills it.',
  egg:      'A hive keeps no eggs waiting: it lays one right at its own foot the moment a body lies in its hypha, and the Grafter inside goes for the body. Shoot the egg before it opens.',
  drone:    'Melee warrior. Dangerous in packs; a Gunner or a Pyro breaks them up. Scuttlers guard the bodies of the fallen and drag them home to the hypha around a hive.',
  spitter:  'Acid artillery at range 4.6: it outreaches Pyros and Medics. Its acid leaves a burning pool for a few seconds.',
  husk:     'A fallen soldier, remade. Dragged onto the hypha, infected by a Grafter from a hive egg, the cocoon beats like a heart until it cracks, and the Husk crawls out full grown: burn the cocoon before it cracks, that is your moment. It leaves the hypha and hunts your squad, and screams over every kill: the soldiers close to it flinch.',
  brute:    'Armoured siege beast that goes for walls and structures. Focus fire and keep your distance.',
  broodmother:'Boss. Rooted most of the time, but charges into your lines, lays eggs and sprays acid. Regenerates when left alone.',
  hive:     'Notices soldiers who come close: its guards attack and it births a brood. Every hit makes it scream for more. Badly hurt, it calls the other hives. Regrows when left alone. The hypha around it heals every Mycelium unit standing on it, and it withers once the hive is dead. Bring a squad, not a hero.',
  cocoon:   'A fallen soldier being turned. A Husk hatches from it in a few seconds unless you burn it.',
  membrane: 'Organic wall that seals tunnels. Has to be burned or shot through.',
  grazer:   'Harmless lunar fauna. The Mycelium\'s Brood kills it and drags the carcass home to a hive, where it becomes a Sporebag.'
};
/* entries that are no unit or building of their own. stats: [label, value]; a function is called when the card is shown */
const INTEL_EXTRA = {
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
  heart:{ name:'Her Seed', role:'Mission object · The Seed Wakes', faction:'swarm',
    desc:'A knot as big as a man, ripped out of the Matron\'s roots when the Osprey crew bled her, days before Dust killed her. Under its hard rind the core still pulses, and its sap carries the strain at its strongest. It slept in a freezer case until it went home to her lair and rooted there.',
    note:'In The Matron, Dust finds only its split husk. In Rogue job 8 the Heir grows out of it and leaves it behind when she flees: stand one of the crew on it and Devreese puts it in your blood (Ascension) before Dust comes down.',
    stats:()=>[['Into the blood','8 s'],['Dust comes down in','150 s']] },
  /* the Osprey crew as Dust meets them: nameless until Night Shift is won */
  raiders:()=>{ const known=typeof isDone==='function'&&isDone('night-shift'), O=typeof OSPREY!=='undefined'?OSPREY:{hp:{normal:2.5},breakAt:0.25,hiveHeal:6};
    return { name:known?'The Osprey crew':'Unidentified raiders', role:known?'Hostile · Containment Order 9':'Hostile · no IFF', faction:'rogue',
      desc:known?'The crew of the Osprey, listed as lost with all hands at Hollow Colony. Alive, and carrying the strain in their blood. Under Containment Order 9 the Corps engages them on sight.'
        :'Soldiers in Corps armour without a transponder. They move like a fire team, they take a burst and keep walking, and the Mycelium\'s Brood walks right past them.',
      note:'They never stay down. Hurt one to a quarter of his health and he breaks off in a cloud of smoke, out of reach. He heals at a hive, or goes down an old shaft, and comes back. They march in a wedge, and they never go back through your lines.',
      stats:()=>[['Health','×'+O.hp.normal+' a soldier'],['Breaks off at',Math.round(O.breakAt*100)+'%'],['Heals at a hive',O.hiveHeal+' HP/s'],['XP for breaking one','+'+(O.xp||3)]] }; }
};
