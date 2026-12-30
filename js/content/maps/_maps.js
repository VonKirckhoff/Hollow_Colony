'use strict';
/* 1f. MAPS — ASCII layouts. Legend:
     .  regolith      ,  dust         o  crater (1 tile)   O  crater (1.5 tiles, round its tile)   @  crater (2 tiles, top-left of a 2×2)
     ~  ice          =  plating      (the craters are walkable ground; O and @ are painted by _craters.js)
     #  rock          ^  high rock    *  crystal      (rock, ^ and * block movement)
     )  crater rim (raised, blocks)  _  crater floor  :  ramp (into a crater or up a plateau)
     &  plateau, high ground (walkable)  %  cliff (blocks)
     R  relay pad (top-left of a 2×2 tower)            S  salvage crate
     W  grazer herd   P Q  player start points
     0-9  named waypoints for mission scripts          a-n (no o)  hive sites
     L  low pipe run   H  high pipe run   X  broken pipe run   M  Pressure Manifold (2×2)   Z  Ruptured Main (3×1)
     V  hab wall panel   K  concrete ruin wall      (structures, Dec 2026: see _structures.js; they join their neighbours by themselves, and run into rock beside them)
     D  doorway in a wall, one to three tiles (Dec 2026: a sliding door between hab panels, a roller shutter between concrete; needs a generator, see js/engine/10d-doors.js)
     v  hab wall that fell over   x  concrete wall that fell over (Dec 2026: walkable, no cover)
     t T  slab rock, small / large (walkable, a little higher)   { [  mirror pool, small / large   } ]  sap pool, small / large
          (Dec 2026, see _relief.js: one character = one whole rock or pool; a pool right beside a rock runs all the way round it)
   One file per map in this folder: MAPS.<key> = { name, desc, layout:[…] }.
   Add a new map: save the file here (the Map Editor can export it) and add its <script> line to index.html. */
const MAPS = {};
