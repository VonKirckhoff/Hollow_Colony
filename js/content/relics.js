'use strict';
/* Hollow Colony — relics: things hidden on the campaign maps, to find and keep (they are remembered in this browser, hc-relics).
   kind 'item': walk a soldier over it to pick it up.
   kind 'egg':  an ancient egg. Stand a soldier next to it with no Swarm close by for EGG_RELIC.secure seconds to take it.
                The Mycelium wants it too: some time into the mission a hive sends a few Drones for it, and if they hold it
                for EGG_RELIC.hatch seconds with no soldier close by, it wakes and grows into a new hive.
   at: a tile on the map of that mission. Found relics show in Intel (tab Relics) and on the trophy wall.
   An item, once found, is gone from the map for good. An ancient egg lies there again every time you play the mission.
   site: a rover (Dec 2026). It is too big to carry: a soldier who comes close finds it, and the rover itself stays on the map for good
   (it blocks the tiles under it). track: the way it came, as points in tiles (the last point is where it stands, its nose points along
   the last stretch); prints: bootprints walking off; tracks2 / brood: an older wheel track and a line of Mycelium claw prints across it.
   stay: an item planted in the ground (the Expedition Flag, Dec 2026): found by walking up to it, it stays where it is (its tile is blocked). */
const RELICS = [
  { id:'blackbox', mission:'dust-landing', kind:'item', at:{x:78,y:8}, name:'Flight Recorder',
    text:'The black box of the supply lander Ibis-2. The last thing on the tape is the pilot: "There is movement in the dust. Lots of it. Coming to the ship." Then nothing.' },
  { id:'mug', mission:'hold-kappa', kind:'item', at:{x:10,y:15}, name:'Station Chief\'s Mug',
    text:'"World\'s Okayest Station Chief." Still half full of coffee, frozen solid. Whoever left it here meant to come back for it.' },
  { id:'drone', mission:'burn-the-brood', kind:'item', at:{x:69,y:2}, name:'Survey Scuttler Core',
    text:'An orbital survey scuttler, crashed. Its last image shows five hives where the maps show none, and a sixth shape far below them, much larger.' },
  { id:'charter', mission:'hollow-colony', kind:'item', at:{x:59,y:2}, name:'Colony Charter',
    text:'The founding charter of Hollow Colony, signed by 212 settlers. On the back someone kept a tally: 212 lines, every one crossed out but one.' },
  { id:'wheel', mission:'hollow-colony', kind:'item', at:{x:36,y:24}, name:'Mesh Wheel',
    text:'A wire-mesh wheel, torn off a colony rover at the hub. Hypha has grown right through it, and every thread follows the weave: over one wire, under the next, all the way round. Dr. Maas: "It did not grow against it. It grew with it. As if it was learning."' },
  { id:'evac', mission:'night-shift', kind:'item', site:'evac', at:{x:39,y:27}, name:'Evacuation Rover, Block C',
    track:[[53.4,28.3],[49.5,27.3],[45,27.7],[42,27.6],[39.5,27.5]], prints:[[39.1,28.7],[36.6,28.3],[33.6,27.1],[30.6,25.7],[27.6,24.3],[25,22.9]],
    text:'One of the rovers that took Block C out of the colony, stopped a few kilometres short of Kappa on the last of its battery. The hatch stands open and nobody is inside. A child\'s drawing is taped to the dashboard: a rover, a big moon and five stick figures, waving. Signed MIRA. Their bootprints lead on toward the station.' },
  { id:'rabbit', mission:'blackout', kind:'item', at:{x:2,y:2}, name:'Plush Rabbit',
    text:'A child\'s toy rabbit with a name tag: "Mira, Block C". Block C was the first to be evacuated. That is something.' },
  { id:'cassette', mission:'dead-signal', kind:'item', at:{x:81,y:10}, name:'Convoy Cassette',
    text:'A tape from a convoy cab, labelled HOLLOW LIGHT. Black metal recorded off an Earth station, and on the last track a driver humming along, out of tune.' },
  { id:'fossil', mission:'brood-mother', kind:'item', at:{x:84,y:6}, name:'Fossil Shard',
    text:'Rock with something pressed into it: a claw, very much like a Scuttler\'s. Dr. Maas dates the rock at four billion years. The Mycelium did not come here. It was always here.' },
  { id:'flag', mission:'high-ground', kind:'item', stay:true, at:{x:10,y:15}, name:'Expedition Flag',
    text:'The flag of the first crewed landing in this region, torn and bleached by sunlight. Planted on the high ground: the place everyone has always wanted to hold.' },
  { id:'lrv', mission:'high-ground', kind:'item', site:'lrv', at:{x:10,y:21}, name:'Lunar Roving Vehicle',
    track:[[39,23.2],[33,25.4],[26,25.6],[20,24.4],[15.5,22.6],[12.9,20.9],[10.5,21.5]], tracks2:[[7.6,22.6],[9,19.5],[11.6,17.2],[12.4,15],[11.2,12.6],[12,9.5],[14.5,6],[17,3.2]],
    prints:[[10.7,20.6],[10.1,19.4],[9.6,18.1],[9.9,16.8],[10.4,15.6]], brood:[[28,36],[27.5,33.2],[26.4,30.5],[25.4,28],[24.6,25.5],[23.8,22],[24.6,18.5],[24.2,15.5]],
    text:'The rover of the second-to-last Apollo landing, April 1972, still where its crew parked it to film their own lift-off. A rear fender is missing, lost on the way. Odometer: 26.7 km. Nothing up here wipes out a track, so its wheel marks are still in the dust after all these years. Now other tracks run across them.' },
  { id:'egg-maw', mission:'burn-the-brood', kind:'egg', at:{x:5,y:14}, name:'Ancient Egg of Tycho Maw',
    text:'Petrified, but not dead: under the stone shell something beats, once a minute. Older than any hive on the map.' },
  { id:'egg-mare', mission:'blackout', kind:'egg', at:{x:73,y:8}, name:'Ancient Egg of Mare Colony',
    text:'Found under the floor of a mine office. The miners had built a cupboard around it. Nobody knows who put it there first.' },
  { id:'egg-convoy', mission:'dead-signal', kind:'egg', at:{x:81,y:28}, name:'Ancient Egg of the Convoy Road',
    text:'Warm to the touch on a moon where nothing is warm. The convoy drivers called it "the stove" and parked next to it.' },
  { id:'egg-depths', mission:'brood-mother', kind:'egg', at:{x:89,y:35}, name:'Ancient Egg of the Depths',
    text:'The oldest of them all. The Matron\'s chamber lies between it and the surface, as if she was guarding it.' }
];
