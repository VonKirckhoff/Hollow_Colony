'use strict';
/* Hollow Colony — units and buildings. */
/* 1c. UNITS. Distances (range, sight, splash, healRange) are in tiles; speed in pixels/second.
   attack: 'bullet' (instant), 'flame' (short cone + splash), 'acid' (lobbed + splash), 'melee'.
   armor: share of incoming damage that is blocked (0.5 = half damage).
   Swarm units: biomass = spawn cost, weight = how often the AI picks it, unlock = seconds before it appears. */
const UNITS = {
  trooper: { name:'Trooper', faction:'corps', sprite:'trooper', role:'Rifle infantry',
    hp:60, speed:64, radius:9, sight:7, range:5, damage:7, cooldown:0.75, attack:'bullet',
    cost:50, supply:1, buildTime:7, key:'T', bio:true,
    desc:'Standard rifle infantry. Cheap, steady damage at medium range.' },
  gunner: { name:'Gunner', faction:'corps', sprite:'gunner', role:'Heavy weapons',
    hp:120, speed:52, radius:10, sight:7, range:5.5, damage:4, cooldown:0.16, attack:'bullet',
    cost:110, supply:2, buildTime:11, key:'G', bio:true,
    desc:'Rotary gun. Shreds the brood, but moves slowly.' },
  pyro: { name:'Pyro', faction:'corps', sprite:'pyro', role:'Flamethrower',
    hp:95, speed:60, radius:9, sight:6, range:2.3, damage:5, cooldown:0.14, attack:'flame', splash:1.1,
    bonus:{ cocoon:3, hive:1.6 },
    cost:90, supply:2, buildTime:10, key:'F', bio:true,
    desc:'Burns groups at close range. Triple damage to cocoons, bonus against hives.' },
  medic: { name:'Medic', faction:'corps', sprite:'medic', role:'Field medic',
    hp:55, speed:68, radius:9, sight:7, range:3, damage:2, cooldown:1.1, attack:'bullet', heal:9, healRange:3.5,
    cost:60, supply:1, buildTime:8, key:'M', bio:true,
    desc:'Heals nearby infantry automatically. Carries a light sidearm, but only fires when nobody nearby needs healing.' },
  engineer: { name:'Engineer', faction:'corps', sprite:'engineer', role:'Combat engineer',
    hp:50, speed:68, radius:9, sight:7, range:5, damage:4, cooldown:1.0, attack:'bullet',
    cost:60, supply:1, buildTime:8, key:'E', bio:true, builder:true, repair:22, autoRepair:7, carrySpeed:0.6, packTime:2, dismantleTime:2,
    builds:['relay','sentry','barricade'],
    desc:'Builds relay towers, sentry guns and barricades, and can move or dismantle a barricade. Repairs damaged structures nearby on its own. His carbine reaches as far as a rifle, and he shoots back while he works.' },

  crawler: { name:'Crawler', faction:'swarm', sprite:'crawler', role:'Mycelium runner',
    hp:30, speed:100, radius:7, sight:6, range:0.6, damage:5, cooldown:0.55, attack:'melee',
    biomass:15, weight:3, desc:'Fast and fragile. The Mycelium\'s runner.' },
  drone: { name:'Scuttler', faction:'swarm', sprite:'drone', role:'Mycelium warrior',
    hp:70, speed:82, radius:9, sight:6, range:0.7, damage:9, cooldown:0.8, attack:'melee',
    biomass:25, weight:4, desc:'The backbone of the Mycelium\'s Brood.' },
  spitter: { name:'Spitter', faction:'swarm', sprite:'spitter', role:'Acid artillery',
    hp:48, speed:66, radius:9, sight:7, range:4.6, damage:12, cooldown:1.7, attack:'acid', splash:0.8,
    biomass:35, weight:2, unlock:120, desc:'Lobs acid over the front line.' },
  seedling: { name:'Seedling', faction:'swarm', sprite:'seedling', role:'Seed of a nest',
    hp:110, speed:42, radius:9, sight:5, range:0, biomass:250, seed:true,
    desc:'A swollen pod on eight writhing tentacles that a hive grows for one purpose: to carry the Mycelium\'s Brood somewhere new. It cannot fight. Bring it to a quiet place, away from other hives and out of their sight, and press F: it takes root and becomes a young nest.' },
  bloater: { name:'Sporebag', faction:'swarm', sprite:'bloater', role:'Infected fauna',
    hp:120, speed:40, radius:10, sight:5, range:0.8, damage:6, cooldown:1.3, attack:'melee', burst:{ radius:1.8, damage:28 },
    desc:'A grazer the Mycelium\'s Brood killed and dragged home to a hive, remade. Slow and swollen with acid: when it dies it bursts, burning everything around it.' },
  husk: { name:'Husk', faction:'swarm', sprite:'husk', role:'Infected soldier',
    hp:150, speed:58, radius:9, sight:6, range:0.8, damage:13, cooldown:0.9, attack:'melee', armor:0.1,
    biomass:60, founder:true,
    desc:'What the Mycelium\'s Brood makes of a fallen soldier. It hatches small and molts once on the hypha of its hive. Full grown, it leaves the hypha and hunts: a heavy warrior that screams over every kill, making the soldiers around it flinch.' },
  brute: { name:'Brute', faction:'swarm', sprite:'brute', role:'Siege beast', scale:2, heavyTurn:true,
    hp:280, speed:50, radius:15, sight:6, range:0.9, damage:26, cooldown:1.4, attack:'melee',
    biomass:90, weight:1, unlock:300, desc:'Armoured siege beast that tears through walls.' },

  scientist: { name:'Dr. Elin Maas', faction:'corps', sprite:'scientist', role:'Xenobiologist',
    hp:140, speed:60, radius:9, sight:6, range:0, bio:true, escort:true, supply:0,
    desc:'Carries the data core. Follows your nearest soldier unless you give her an order. She must survive.' },



  broodmother: { name:'The Matron', faction:'swarm', sprite:'broodmother', role:'Matron of the Mycelium\'s Brood', scale:4,
    hp:14000, speed:18, radius:44, sight:9, range:1.4, damage:36, cooldown:1.7, attack:'melee', armor:0.25,
    boss:true, regen:20, eggEvery:15, chargeEvery:10, chargeTime:3, chargeSpeed:2.8, rootSpeed:0.25, spitEvery:7, eggs:2, spit:4, spitDamage:8,
    lairEvery:0.3, lairTimes:2, lairHeal:0.12, lairRegen:110, lairTime:25, lairGuard:4, fleeSpeed:4, fleeArmor:0.5, coverBrood:4, stalkSpeed:0.8, kiteTime:5, lobEggs:3,
    burrowTime:4, burrowDamage:70, burrowRadius:2.5, burrowDaze:1.5, burrowFly:0.6, burrowLift:28, burrowCalm:10, shieldBrood:4, shieldShare:0.5, rainEvery:9, rainGlobs:6, rainPool:12, rainStill:6,
    screechR:7, screechTime:2, screechSlow:1.6, feedHeal:0.04,
    desc:'Rooted when you are close, but every few seconds she charges into your lines. Deadly up close. Keep your distance and she creeps after you and flings eggs into your ranks. Lays eggs, sprays acid, calls her brood when wounded, and twice she drags herself back into her lair to heal. Once in every stage of the fight she burrows and breaks out under your biggest group. Later she spits acid rain that leaves burning pools, and at the end her brood shields her with their bodies. What she kills, she eats.' },

  grazer: { name:'Grazer', faction:'wild', sprite:'grazer', role:'Lunar fauna',
    hp:40, speed:28, radius:9, sight:4, range:0, bio:true, passive:true,
    desc:'Docile lunar fauna. The Mycelium\'s Brood will infect it if it can.' }
};
/* The Heir (Nov 2026, Rogue job 8 The Seed Wakes): the young Matron grown from her Seed in the lair where she died.
   The Matron's body and behaviour at 60% of her size, 30% faster, with half her health (the job's tough.heir scales it further). */
UNITS.heir = { ...UNITS.broodmother, name:'The Heir', role:'Grown from the Matron\'s Seed', scale:UNITS.broodmother.scale*0.6, radius:Math.round(UNITS.broodmother.radius*0.6),
  hp:Math.round(UNITS.broodmother.hp*0.5), speed:UNITS.broodmother.speed*1.3, chargeSpeed:UNITS.broodmother.chargeSpeed*1.3,
  desc:'What grew out of the Matron\'s Seed, rooted in the lair where she died. Smaller than her mother and faster, and already laying.' };

/* 1d. BUILDINGS. size is in tiles (square). */
const BUILDINGS = {
  hq:        { name:'Command Post', faction:'corps', size:3, hp:1600, sight:9, supply:12,
               trains:['trooper','gunner','medic','pyro','engineer'], art:'hq',
               desc:'Trains all Lunar Corps units. Right-click the ground to set a rally point.' },
  relay:     { name:'Relay Tower', faction:'corps', size:2, hp:420, sight:6, supply:4, income:1.2,
               cost:120, buildTime:18, key:'R', needsSite:true, art:'relay',
               desc:'Build on a relay pad. Produces salvage and adds 4 supply.' },
  sentry:    { name:'Sentry Gun', faction:'corps', size:1, hp:240, sight:7, range:6, damage:1.35, cooldown:0.09,
               attack:'bullet', cost:100, buildTime:14, key:'T', art:'sentry', deployTime:3, portable:true,
               desc:'Automated gun turret. Range 6. An Engineer can fold it up and carry it elsewhere.' },
  barricade: { name:'Barricade', faction:'corps', size:1, hp:380, sight:2, cost:30, buildTime:5, key:'B', art:'barricade', deployTime:2, portable:true, salvageBack:0.5,
               desc:'Cheap wall segment that blocks movement. An Engineer can carry it elsewhere (U) or dismantle it for part of its cost (G).' },
  hive:      { name:'Hive', faction:'swarm', size:3, hp:1000, sight:8, art:'hive', regen:6, regenDelay:12,
               desc:'Spawns the Mycelium\'s Brood. Regrows slowly when left alone for a while. Destroy it.' },
  lz:        { name:'Landing Zone', faction:'corps', size:3, hp:1, sight:4, art:'lz', reinforce:true, noBlock:true, ground:true,
               orders:['trooper','gunner','medic','pyro','engineer'], cargo:6,
               desc:'A marking on the ground. Order reinforcements here and a dropship brings them in. Units can walk over it and the enemy ignores it. Right-click the ground to set where new troops gather.' },
  hull:      { name:'Dropship', faction:'corps', size:3, hp:2000, sight:0, art:'lz', noBlock:true, noDestroy:true, armor:0.2, hull:true,
               desc:'The dropship waiting on a pad for a pickup. Never drawn itself (the ship is): an invisible target over the pad that the enemy attacks. When it is spent the ship lifts off.' },
  uplink:    { name:'Uplink Beacon', faction:'corps', size:2, hp:1, sight:3, art:'uplink', noBlock:true, ground:true, capture:true, captureTime:20, loseTime:15,
               desc:'Stand next to it with none of the Mycelium\'s Brood close by to capture it. The Mycelium\'s Brood takes it back if it holds the beacon unopposed.' },
  beacon:    { name:'Uplink Beacon', faction:'corps', size:2, hp:600, sight:4, art:'uplink', noDestroy:true, capture:true, captureTime:20, loseTime:15,   /* Dec 2026, 10b-beacons.js */
               desc:'An Engineer sets it up in 20 seconds with none of the Mycelium\'s Brood close by. Once online the Mycelium\'s Brood tears it down if you let it; an Engineer can mend it or set it up again.' },
  /* Mission objects (placed by mission scripts, never built by the player) */
  shaft:     { name:'Brood Shaft', faction:'swarm', size:2, hp:1, sight:0, art:'shaft', noBlock:true, ground:true,
               desc:'A way down into the deep tunnels: the Mycelium digs its own, and takes over the old mine shafts in the rock. Once the hives are gone, the Mycelium\'s Brood keeps coming up out of it. It cannot be destroyed.' },
  generator: { name:'Generator', faction:'corps', size:2, hp:2000, sight:2, art:'generator', generator:true, noDestroy:true,
               startHp:0.05, failAt:0.6, light:9,
               desc:'Colony power. Starts broken: Engineers repair it. Running, it lights the area around it, and the Mycelium\'s Brood comes for the light. It shuts down when badly damaged.' },
  chargesite:{ name:'Charge Site', faction:'corps', size:1, hp:1, sight:2, art:'chargesite', ground:true, noBlock:true, armTime:20,
               desc:'Seismic charge site. An Engineer standing still on it arms a charge.' },
  mendsite:  { name:'Damaged Pipework', faction:'corps', size:1, hp:100, sight:1, art:'mendsite', ground:true, noBlock:true, noDestroy:true, mend:true,
               desc:'A break in the station\'s gas supply. Select an Engineer and right-click it: he mends it. He never starts on it by himself.' },
  charge:    { name:'Seismic Charge', faction:'corps', size:1, hp:320, sight:4, art:'charge', fuse:75, blast:4.5, blastDamage:450,
               desc:'Armed seismic charge. It must survive until the fuse runs out. Engineers can repair it.' },
  mortar:    { name:'Mortar', faction:'corps', size:1, hp:300, sight:3, art:'mortar', buildTime:12,   /* buildTime: Needle and Thread's Engineers build a destroyed one again */
               desc:'A Corps field mortar behind sandbags. While an Engineer stands at it, it lobs a shell every few seconds at the thickest group of enemies it knows about, out to long range. A red ring shows where the shell will land.' },
  terminal:  { name:'Records Terminal', faction:'none', size:1, hp:1, sight:0, art:'terminal', scenery:true,
               desc:'The field hospital\'s records console. A Medic who knows what she is looking for can pull Dr. Maas\'s files off it.' },
  medtent:   { name:'Hospital Tent', faction:'none', size:2, hp:1, sight:0, art:'medtent', scenery:true,
               desc:'A Corps field hospital tent. Cots, drips, and a cold case of stabilizer.' },
  choirpod:  { name:'Choir Pod', faction:'none', size:1, hp:1, sight:2, art:'choirpod', noBlock:true,
               desc:'A swollen Mycelium throat that sings to the brood and keeps it awake. Only one of its own can stand at it long enough to quiet it.' },
  wreck:     { name:'Crashed Dropship', faction:'none', size:3, hp:1, sight:0, art:'wreck', scenery:true, smoke:true, serial:'LC-13',
               desc:'The first rescue dropship that came for Hollow Colony. It never lifted off again. Still smouldering.' },
  volatile:  { name:'Fuel Drum', faction:'none', size:1, hp:45, sight:0, art:'rubble', noBlock:true,   /* its picture, health and blast come from its piece of furniture (maps/_furniture.js boom, 10c-volatile.js) */
               desc:'Fuel or gas under pressure. Good cover, until something hits it.' },
  rubble:    { name:'Rubble', faction:'none', size:1, hp:1, sight:0, art:'rubble', scenery:true,
               desc:'Collapsed rock.' },
  door:      { name:'Blast Door', faction:'corps', size:1, hp:1, sight:1, art:'door', scenery:true,
               desc:'A sealed station blast door. Only the mission can open it.' },
  membrane:  { name:'Membrane', faction:'swarm', size:1, hp:600, sight:1, art:'membrane',
               desc:'Living tissue that seals a tunnel. It cannot be harmed while its egg chambers live.' },
  egg:       { name:'Egg', faction:'swarm', size:1, hp:40, sight:2, art:'egg', noBlock:true,
               desc:'A brood egg. The Matron flings them into your ranks, where they crack open at once.' },
  cocoon:    { name:'Cocoon', faction:'swarm', size:1, hp:35, sight:2, hatch:5, art:'cocoon', noBlock:true,
               desc:'A fallen body the hypha has pulled under: a mound of woven threads that beats like a heart. Burn it before something tears out of it.' }
};
const MAX_SUPPLY = 50;
