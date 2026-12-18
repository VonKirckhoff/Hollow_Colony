'use strict';
/* Hollow Colony — Skirmish setup. */
/* 1h. SKIRMISH — every lowercase marker on the map becomes a hive. */
const SKIRMISH = {
  salvage:300,
  units:[ ['engineer','P',2], ['trooper','P',4], ['medic','P',1] ],
  swarm:{ biomass:60, rate:0.5, guardMax:4, guardEvery:14, waves:{ first:150, every:80, budget:70, growth:30 } }
};
/* Skirmish on the Trophy wall (Dec 2026, engine: 21e-skirmish-trophies.js). Only the game's own maps count, never maps from the editor.
   fast: the time limit of Lightning, in seconds of the mission clock. */
const SKIRMISH_TROPHY = { fast:900 };
/* the maps of Last Light: the two with five hives */
const SKIRMISH_LAST = ['convoy','maw'];
/* diff: every map won on it. what may be a function (it names a setting or a map). */
const SKIRMISH_TROPHIES = [
  { id:'skirmish:easy', name:'Foothold', diff:'easy', what:'Win every battlefield on Easy' },
  { id:'skirmish:normal', name:'Front Line', diff:'normal', what:'Win every battlefield on Normal' },
  { id:'skirmish:hard', name:'Scorched Moon', diff:'hard', what:'Win every battlefield on Hard' },
  { id:'skirmish:whole', name:'All Accounted For', what:'Win on Normal or Hard without losing a soldier', tip:'Win a skirmish on Normal or Hard without losing a soldier. A soldier who goes down and is patched up in time is not lost.' },
  { id:'skirmish:fast', name:'Lightning', what:()=>`Win on Normal or Hard within ${Math.round(SKIRMISH_TROPHY.fast/60)} minutes`, tip:()=>`Win a skirmish on Normal or Hard before the mission clock reaches ${Math.round(SKIRMISH_TROPHY.fast/60)} minutes.` },
  { id:'skirmish:boots', name:'Boots Only', what:'Win on Normal or Hard without building a Sentry Gun', tip:'Win a skirmish on Normal or Hard without ever starting on a Sentry Gun. One that was destroyed or never finished counts too.' },
  { id:'skirmish:last', name:'Last Light', what:()=>`Win on Hard on ${SKIRMISH_LAST.map(id=>MAPS[id].name).join(' and ')}` }
];
