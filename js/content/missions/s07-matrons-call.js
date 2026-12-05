'use strict';
/* Swarm mission 7: The Matron's Call (until Nov 2026 Mother's Call; the id stayed 'swarm-mother') — Matron, seen from the hives.
   The Matron lies wounded in her lair under Tycho Maw. The Lunar Corps has dug in at the cave mouth and sends fire teams
   with Pyros down the tunnels, one every MOTHER_RAID.every seconds, bigger each time, to burn the egg chambers.
   Her lair is sealed by living membrane fed by the three chambers: while one lives, the wall holds. When all three burn, it opens.
   She is not yours to steer (the boss AI keeps her), she defends herself, and she heals a little when she eats (MC_MATRON).
   Once the wall falls she withers (mcPace) and the Corps kills her within 2 to 3 minutes, so the mission is about holding the chambers.
   Win: keep her alive until the clock runs out. Lose: she dies. */
const MOTHER_RAID = { first:60, every:90, hp:0.45, size1:7, size2:6, size3:5, 
  hardExtra:2, easyHp:1.25, easyDmg:1, burnBio:180, burnPause:10, triesPer:2, 
  maxedExtra:2, openExtra:2, reinforce:1.35, gone:3, fwd:12, low:4 };
/* Dec 2026: once the wall is down the next fire team comes (after gone s) as soon as low or fewer of the fire teams' men still stand
   (it used to wait until none stood), so the lair never empties; openExtra went from 1 to 2 Troopers per squad (three squads now). */
/* Dec 2026: once the wall is down the fire teams no longer walk the whole way from the cave mouth (some 50 s): they rope down a borehole
   fwd tiles short of the wall, along the way from the camp (mcEntry), so a passive player loses within the 2 to 3 minutes. */
/* Dec 2026: fire teams come as fast on Easy and Normal as on Hard: every/reinforce s apart on every difficulty (not the difficulty's own
   reinforce; Easy used to wait 120 s and sent only one team after the wall fell). Once the wall is down and no man of a fire team still
   stands (the camp's garrison does not count), the next team comes down after gone s, not at the next turn of the clock. */
/* Dec 2026 (the first phase was too hard): while the wall stands a fire team's size goes by the chambers still alive, not by how many
   teams came before: size1/size2/size3 men with 1/2/3 chambers alive (Pyro and gunner included), hardExtra more on Hard. On Easy the fire teams (since Dec 2026 also after the wall falls) are as tough as on Normal: easyHp health, easyDmg damage
   (Dec 2026: with Easy's weaker soldiers a player who does nothing at all still held a chamber until the clock ran out; Easy stays easier
   through its slower teams and lower ranks). Every chamber that burns
   gives the Mycelium burnBio biomass at once, the chambers left feed it as fast as all three did (the income does not drop), and the
   next fire team comes burnPause s later at the earliest. Every triesPer teams sent at the same chamber, the next one there brings one
   man more; maxedExtra more Troopers come along in any team (also after the wall falls) while your Mycelium's Brood is at its limit
   (broodUsed() >= broodCap()); after the wall falls every fire team brings openExtra more Troopers per half (squad) (h.mcTries: 1st and 2nd as is, 3rd and 4th +1, 5th and 6th +2 ...). After the wall falls the teams grow with their number as before. */
/* Dec 2026: the Corps fights in squads. Every fire team marches in a wedge with its Medic behind the last rank (f.rear),
   and once the wall is down the Corps splits into three squads: two take the Matron from both sides (north and south of her),
   the third holds a line at the tunnel (MC_SQUAD.lineIn).
   muster: s a squad may take to form up before it marches; wallMuster: s the two squads wait at the wall for each other;
   flankR: tiles from her where a squad goes before it attacks, flankAng: degrees round from the way back to the wall (more than 90: a little past her); flankMax: s at most on the way there; resume: s idle before it goes on;
   medics: Medics the three squads must have between them (the Command Post sends what is missing when the wall falls);
   Dec 2026: a squad travels loose (no formation, each man his own way, so nobody hangs behind a rock waiting for the shape) and only
   forms its wedge once there: stage = tiles before its chamber (along the path) where it forms up, arrive = tiles from that spot that
   count as there, arriveShare = share of the men that must be there, travelMax = s at most on the way, formMax = s at most to form up,
   nudge = s between sending a man again who stopped on the way.
   edge = tiles before the hypha (on the way to its chamber) where a fire team forms up (Dec 2026: on the hypha itself they came on
   in a single file); if the way has no hypha, `stage` tiles short of the chamber.
   circleGap = spacing of the tight circle a squad for the Matron forms at the wall and goes into her lair in (Dec 2026).
   nearHive: tiles from its chamber where a fire team counts as there (it burned it itself: it holds; else it goes on to the next one).
   While the wall stands, no new fire team comes down as long as one is still on its way to a chamber or burning it (mcBusy, Dec 2026). */
/* Dec 2026: the fight with the Matron lasts 2 to 3 minutes on every difficulty, so the mission is about how long the chambers hold.
   In this mission she does not heal by herself (regen, as UNITS.broodmother.regen), heals feedHeal of her health per soldier she eats
   and never drags herself back to her lair (lairTimes). Once the wall falls she withers (mcPace): with the health she had then (h0),
   she never sinks below h0×(1−s/killMin) (hpFloor in damage: the Corps cannot kill her before killMin s) and never stays above
   h0×(1−s/killMax) (she bleeds out: dead at killMax s at the latest), s = seconds since the wall fell. withered: s between two 'WITHERS' marks. */
const MC_MATRON = { regen:0, feedHeal:0.01, lairTimes:0, killMin:120, killMax:180, withered:3, last:0.05, fireAt:150, fireMul:4 };
/* Dec 2026, the 3-minute net: fireAt s after the wall fell the Corps switches to incendiary rounds and hits her fireMul times as hard
   (m.hitMul in damage), so the last of her goes before killMax however hard your brood fights; the floor (killMin) still holds. */
/* Dec 2026: she only dies in a fight. Withering takes her down to last (share of her health when the wall fell) and no further:
   the last of her the Corps has to shoot away (they keep coming, MOTHER_RAID.gone), and from then on a soldier she eats no longer heals her. */
/* Dec 2026: the camp at the cave mouth cannot be taken (a swarm used to overrun it, tear down the Command Post, and then no fire team came at all).
   The Command Post is sealed behind blast shutters (invuln, SEALED); floodlights by the camp (a camp generator, sealed too) light it,
   and in that light the Mycelium's Brood is slow and clumsy (mission.lightBlind, SWARM_LIGHT); the garrison (the men it starts with) is
   filled up again by the Icarus: every man of it who dies is replaced, as often as needed (mcCamp).
   delay: s a garrison flight takes; safe: s a replacement off the ramp cannot be hurt (so the Brood cannot eat him on the pad);
   gather: s after the first death the drop waits for more of them, so one flight brings them together. */
const MC_CAMP = { delay:20, safe:30, gather:4 };
const MC_SQUAD = { muster:8, wallMuster:25, flankR:5, flankAng:110, flankMax:40, resume:2, medics:3, nearHive:8, stage:7, arrive:3, arriveShare:0.75, travelMax:70, formMax:8, nudge:6, edge:3, circleGap:0.7, lineIn:8, lineGap:1.5, lineWait:6 };
/* Dec 2026: three squads go into her lair: two in a tight circle (north and south of her, as before) and a third (side 2) that stands
   in a line at the mouth of the tunnel, facing her, and fires from there (hold). Dec 2026: the line stands wide apart (lineGap 1.5, was 0.6: just over two tiles between men, bossCluster counts within two), and lineIn went from 6 to 8 tiles: a wide line did not fit where the tunnel opens:
   tight, it was the biggest bunch and she broke out under it time and again (bossCluster), away from the two circles. lineIn: tiles past the wall (towards her) where
   the line stands; lineGap: its spacing (1 = normal); lineWait: s she may stay out of its reach before the line steps forward, in its
   shape, just far enough to have her in reach again (then it holds there). */
SWARM_MISSIONS.push(
  {
    id:'swarm-mother', side:'swarm', title:"The Matron's Call", map:'depths',
    landingZone:{ tx:10, ty:45, scripted:true }, lightBlind:true,
    summary:'The Matron is hurt and the soft ones are coming down the tunnels. Keep her alive.',
    briefing:[
      'The Matron is hurt. The soft ones burned her deep, and she lies in her chamber under the Maw, too weak to rise. She calls, and every one of us hears it.',
      'Their camp sits at the cave mouth in the south-west. From there they send hunters down the tunnels, with fire, again and again, each time more of them.',
      'Do not waste the Mycelium\'s Brood on that camp. Their nest of steel is sealed shut, their lamps burn our eyes, and every soft one that falls there is replaced from the sky.',
      'Three egg chambers feed the living wall in front of her lair. As long as one of them lives, the wall holds and nothing reaches her. <b>Keep her alive</b> until the soft ones give up.',
      'The chambers keep her alive. If all three burn, she withers, and it will not take them long to finish her. <b>Hold the chambers as long as you can.</b>'
    ],
    start:{ camera:{x:46,y:30}, rally:{x:46,y:30},
      units:[ ['engineer','P',1], ['trooper','P',4], ['gunner','P',1], ['pyro','P',1], ['medic','P',1] ],
      buildings:[ ['hq','P'] ],
      swarmUnits:[ ['crawler','a',4], ['drone','a',3], ['crawler','b',5], ['drone','b',3], ['spitter','b',2], ['crawler','c',4], ['drone','c',3], ['brute','c',1] ],
      hives:['a','b','c'], hiveHp:1.6 },
    swarm:{ biomass:260, rate:1.2, guardMax:2, guardEvery:20, aggro:6, waves:null, cap:40, unlock:{ spitter:0, brute:0 } },
    objectives:[
      { id:'mother', text:'Keep the Matron alive (12:00)' },
      { id:'wall',   text:'Keep the living wall standing: guard the three egg chambers (3/3)' }
    ],
    triggers:[
      { when:g=>g.time>0.1, do:g=>{ swarmBrood();
          g.wall('8',2.3,'lair');
          const m=g.vars.mother=g.spawn('broodmother','9',1,{order:'boss'})[0]; m.hp=m.maxHp*MOTHER_RAID.hp; m.def={...m.def, regen:MC_MATRON.regen, feedHeal:MC_MATRON.feedHeal, lairTimes:MC_MATRON.lairTimes}; g.boss(m,'The Matron');
          g.place('sentry','P',3,-2); g.place('sentry','P',4,1);
          for(const u of g.corps()){ u.order={type:'hold'}; u.stance='hold'; u.home={x:u.x,y:u.y}; }
          mcCampSetup(g);
          for(const k of ['a','b','c']) g.marker('ch'+k,k,'Egg chamber');
          g.setTimer(720,'Retreat'); g.vars.raidAt=MOTHER_RAID.first; g.vars.raids=0; } },
      { when:g=>g.time>1, do:g=>g.brood_say('The Matron calls. She is hurt, and the soft ones smell it. They are coming down the tunnels from the cave mouth.') },
      { when:g=>g.time>5, do:g=>g.say('Cmdr. Varga','She is wounded and she is cornered. Fire teams, one after the other. Burn the chambers, then finish her.') },
      { when:g=>g.time>20, do:g=>g.brood_say('Three egg chambers feed the wall before her lair. If all three burn, the wall falls and she lies open.') },
      /* fire teams from the cave mouth, bigger each time, towards the nearest chamber (or her, once they are gone) */
      { repeat:true, when:g=>g.time>g.vars.raidAt && g.has('hq') && !mcBusy(g), do:g=>{ g.vars.raidAt=g.time+MOTHER_RAID.every/MOTHER_RAID.reinforce; const r=++g.vars.raids;
          if(mcCount(g)>=g.n(26)) return;   /* the soldier cap, without the teams that hold at a chamber they burned (mcCount) */
          let team;
          if(!g.vars.open){ const p=ptWorld('P'), h=hives().sort((a,b)=>dist(a,p)-dist(b,p))[0], tries=h?(h.mcTries||0):0; if(h) h.mcTries=tries+1;   /* the chamber this team will go for (as mcSquad picks it) */
            const n=Math.max(1,hives().length), men=MOTHER_RAID['size'+Math.min(3,n)]+(G.diffKey==='hard'?MOTHER_RAID.hardExtra:0)+Math.floor(tries/Math.max(1,MOTHER_RAID.triesPer));   /* by the chambers left, one more per triesPer tries at it */
            team=[...g.spawn('pyro','P',1,{faction:'corps'}), ...g.spawn('gunner','P',1,{faction:'corps'}), ...g.spawn('trooper','P',Math.max(1,men-2),{faction:'corps'})];
            }
          else { const E=mcEntry(g); team=[...g.spawn('trooper',E,g.n(2+Math.min(4,r))+3*MOTHER_RAID.openExtra,{faction:'corps'}), ...g.spawn('pyro',E,r>=4?2:1,{faction:'corps'})];
            if(r>=2) team.push(...g.spawn('gunner',E,1,{faction:'corps'})); if(r>=5) team.push(...g.spawn('medic',E,1,{faction:'corps'})); mcRopes(g); }
          if(broodUsed()>=broodCap()&&MOTHER_RAID.maxedExtra>0) team.push(...g.spawn('trooper',mcEntry(g),MOTHER_RAID.maxedExtra,{faction:'corps'}));   /* your brood is full: they send more */
          if(G.diffKey==='easy') for(const u of team){ const k=MOTHER_RAID.easyHp/(u.hpMul||1); u.maxHp*=k; u.hp*=k; u.hpMul=MOTHER_RAID.easyHp; u.dmgMul=u.diffDmg=MOTHER_RAID.easyDmg; }   /* on Easy as tough as on Normal, also after the wall falls (Dec 2026: Easy's teams could not finish her) */
          if(g.vars.open) mcPincer(g,team,true); else mcSquad(g,team); g.say('Sgt. Kessler',r===1?'First team going down. Pyro up front.':g.vars.open?`Team ${r} roping down the borehole by the wall. Split in three there: one round each side, one in a line at the tunnel.`:`Team ${r} going down. Find a chamber and burn it.`); } },
      /* the wall: fed by the chambers */
      { repeat:true, when:()=>true, do:g=>{ const n=['a','b','c'].filter(k=>g.hiveAt(k)).length; for(const k of ['a','b','c']) if(!g.hiveAt(k)) g.unmark('ch'+k);
          g.setText('wall',`Keep the living wall standing: guard the three egg chambers (${n}/3)`);
          const m=g.vars.mother; if(m&&!m.dead) g.setText('mother',`Keep the Matron alive (${fmtClock(g.timerLeft())}, ${Math.round(100*m.hp/m.maxHp)}% health)`);
          if(n<(g.vars.chambers??3)){ const lost=(g.vars.chambers??3)-n; g.vars.chambers=n;
            G.swarm.biomass+=MOTHER_RAID.burnBio*lost; if(n>0) for(const h of hives()) h.feed=3/n;   /* the Matron calls harder: the chambers left feed as much as all three did (h.feed in the director's income) */
            g.vars.raidAt=Math.max(g.vars.raidAt,g.time+MOTHER_RAID.burnPause); G.fx.push({k:'text',x:ptWorld('9').x,y:ptWorld('9').y-30,t:2.5,max:2.5,txt:'+'+MOTHER_RAID.burnBio*lost+' biomass',col:'#b6ff7a'}); if(n>0) g.brood_say(n===2?'A chamber burns. The wall thins. The Matron screams, and the two left swell with her call.':'Another chamber burns. One alone feeds the wall now, and she pours all she has into it. Guard it!'); }
          if(n===0&&!g.vars.open){ g.vars.open=true; g.fail('wall'); g.openWall('lair'); g.brood_say('The wall rots away, and the chambers that fed her are ash. She withers. Nothing stands between them and the Matron now.');
            g.say('Cmdr. Varga','The membrane is down! Three squads: one round each side of her, one in a line at the tunnel. Medics stay behind your men.'); mcAssault(g); } } },
      { repeat:true, when:()=>true, do:g=>mcCampTick(g) },
      { repeat:true, when:()=>true, do:g=>mcTick(g) },
      { repeat:true, when:g=>g.vars.open, do:g=>mcPace(g) },
      /* the wall is down and only MOTHER_RAID.low or fewer of the fire teams stand: the next one comes at once (she must die by their hands, never by herself) */
      { repeat:true, when:g=>g.vars.open && g.vars.mother && !g.vars.mother.dead && g.vars.raidAt>g.time+MOTHER_RAID.gone && mcFighters(g)<=MOTHER_RAID.low, do:g=>{ g.vars.raidAt=g.time+MOTHER_RAID.gone; } },
      { when:g=>g.vars.mother && g.vars.mother.awake, do:g=>g.brood_say('She is awake and she is fighting. Throw yourselves between her and their fire.') },
      { when:g=>g.timerLeft()<=180 && g.time>5, do:g=>g.say('Cmdr. Varga','Three minutes, then we pull out. Whatever you have left, send it now.') },
      { when:g=>g.timerLeft()===0 && g.vars.mother && !g.vars.mother.dead, do:g=>{ g.complete('mother'); if(!g.vars.open) g.complete('wall');
          g.win('The soft ones pull back out of the Maw. In the dark, the Matron breathes, and lays the first new eggs.'); } },
      { when:g=>g.vars.mother && g.vars.mother.dead, do:g=>{ g.fail('mother'); g.lose('The Matron is dead. Her call falls silent, and every one of us hears that, too.'); } }
    ]
  }
);
/* the wall is down: she withers down to MC_MATRON.last, the Corps cannot kill her before killMin s, and the last of her they shoot away */
function mcPace(g){ const m=g.vars.mother, V=g.vars, P=MC_MATRON; if(!m||m.dead) return;
  if(V.paceAt==null){ V.paceAt=g.time; V.paceHp=m.hp; }
  const s=g.time-V.paceAt, h0=V.paceHp, floor=h0*(1-s/P.killMin), ceil=h0*(1-s/P.killMax);
  const low=h0*P.last, top=Math.max(ceil,low);   /* withering stops at `last`: the end is the Corps' work */
  m.hpFloor=floor>1?floor:null;   /* damage() keeps her above it */
  if(m.def.feedHeal!==(ceil>low?P.feedHeal:0)) m.def={...m.def, feedHeal:ceil>low?P.feedHeal:0};   /* withered all the way: eating no longer heals her, or she would never fall */
  if(s>=P.fireAt&&!V.fire){ V.fire=true; g.say('Sgt. Kessler','Switch to incendiary rounds! Pour it into her, all of you!'); G.fx.push({k:'text',x:m.x,y:m.y-90,t:2,max:2,txt:'INCENDIARY ROUNDS',col:'#ff8a3c'}); }
  m.hitMul=V.fire?P.fireMul:null;   /* damage(): the Corps hits her that much harder */
  if(m.hp>top){ m.hp=top; if(g.time>=(V.witherAt||0)&&!m.hidden){ V.witherAt=g.time+P.withered; G.fx.push({k:'text',x:m.x+rand(-20,20),y:m.y-70,t:1.2,max:1.2,txt:'WITHERS',col:'#b07ad8'}); } } }
/* where a fire team comes in: the cave mouth, or once the wall is down the borehole MOTHER_RAID.fwd tiles short of the wall (tile coords) */
function mcEntry(g){ const V=g.vars; if(!V.open) return 'P'; if(V.fwd) return V.fwd;
  const a=ptWorld('P'), w=ptWorld('8'), path=findPath(a.x,a.y,w.x,w.y)||[], pts=[a,...path]; let left=MOTHER_RAID.fwd*TILE, p=null;
  for(let i=pts.length-1;i>0&&!p;i--){ const q=pts[i-1], b=pts[i], d=Math.hypot(b.x-q.x,b.y-q.y); if(d>=left){ const k=left/d; p={x:b.x+(q.x-b.x)*k, y:b.y+(q.y-b.y)*k}; } else left-=d; }
  if(!p) return 'P'; let t={x:Math.floor(p.x/TILE),y:Math.floor(p.y/TILE)}; if(!walkableT(t.x,t.y)){ const n=nearestWalkable(t.x,t.y); if(n) t={x:n.x,y:n.y}; else return 'P'; }
  return V.fwd=t; }
/* ropes down the borehole: a ping and a mark where they land */
function mcRopes(g){ const t=g.vars.fwd; if(!t) return; const x=(t.x+.5)*TILE, y=(t.y+.5)*TILE;
  G.pings.push({x,y,t:2.5,col:'#ff6a3a'}); G.fx.push({k:'text',x,y:y-30,t:2,max:2,txt:'ROPES DOWN',col:'#ffb070'}); }
/* men of a fire team still on their feet (not the camp's garrison) */
function mcFighters(){ return G.ents.filter(u=>!u.dead&&u.kind==='unit'&&u.faction==='corps'&&!u.mcCamp&&!u.downed&&!u.def.builder).length; }
function fmtClock(s){ if(!isFinite(s)) return '--:--'; s=Math.ceil(s); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; }
/* soldiers that count for the cap on new fire teams (Dec 2026): not the fire teams that hold by a chamber they burned (state 'held').
   They stood there for the rest of phase 1 and filled the cap, so after the second chamber no team came for the third. */
function mcCount(g){ const held=new Set((g.vars.mcSqs||[]).filter(S=>S.side===0&&S.state==='held').map(S=>S.id));
  return g.corps().filter(u=>!(u.mcSq&&held.has(u.mcSq))).length; }
/* a fire team (before the wall falls) still on its way or at work on a chamber, with a man on his feet: no new team yet */
function mcBusy(g){ const V=g.vars; if(V.open||!V.mcSqs) return false;
  return V.mcSqs.some(S=>S.side===0&&S.state!=='held'&&G.ents.some(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.mcSq===S.id)); }
/* A squad (u.mcSq = its id, g.vars.mcSqs): a wedge with its Medics behind (f.rear, u.ownSquad), Pyro at the tip.
   side undefined: a fire team for the chamber nearest the cave mouth; side ±1 (null = whichever side has fewer men): a squad for the Matron,
   north (-1) or south (+1) of her, or 2: the line at the tunnel (Dec 2026). States: muster (form up) → wall (the Matron's squads wait at the wall for each other) → flank → attack (the line: → line, mcLine). */
function mcSquad(g,team,side,at,state){ team=team.filter(u=>!u.dead&&!u.downed); if(!team.length) return null;
  const V=g.vars, list=V.mcSqs||(V.mcSqs=[]), p=ptWorld('P');
  if(side===null){ const n=k=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.mcSq&&(list.find(S=>S.id===e.mcSq)||{}).side===k).length; side=n(-1)<=n(1)?-1:1; }
  const h=side===undefined?hives().sort((a,b)=>dist(a,p)-dist(b,p))[0]:null;
  const S={ id:(V.mcSqN=(V.mcSqN||0)+1), side:side===undefined?0:side, hive:h||null, state:state||'muster', at:g.time };
  list.push(S); const goal=h||g.vars.mother||ptWorld('9'), C={x:team.reduce((a,u)=>a+u.x,0)/team.length, y:team.reduce((a,u)=>a+u.y,0)/team.length};
  const f={shape:'wedge',dir:Math.atan2(goal.y-C.y,goal.x-C.x),gap:1,seq:0,rear:true};
  for(const u of team){ u.mcSq=S.id; u.retaking=null; u.leash=null; u.stance=null; u.home=null; u.order=null; u.target=null; u.path=null; u.slot=null; u.formation=f; if(u.def.heal) u.ownSquad=true; }
  if(h) mcTravel(g,S,team,mcStage(C,h,MC_SQUAD.stage),'go',h);   /* a fire team: loose to a spot short of its chamber, wedge there, then on */
  else if(at) mcTravel(g,S,team,at,'wall',V.mother||ptWorld('9'));   /* a squad for her: loose to its spot by the wall, wedge there */
  else mcTravel(g,S,team,C,'flank',V.mother||ptWorld('9'));
  G.pings.push({x:goal.x,y:goal.y,t:0,col:'#ff5a4f'});
  if(side===undefined) g.brood_say(h?'Fire is coming down the tunnels, for a chamber. Meet it.':'Fire is coming for the Matron herself!');
  else if(!at) g.brood_say('More of them come for the Matron, in a wedge, round her flank.');
  return S; }
/* the wall is down: every fighter (and the Medics) in three squads, a Medic each; they meet at the wall, then one goes north of her, one south
   and one holds a line at the tunnel */
function mcAssault(g){ const V=g.vars; V.mcSqs=[];
  for(const u of G.ents) if(u.mcSq){ u.mcSq=null; }
  mcPincer(g,g.corps().filter(u=>!u.def.builder&&!u.downed&&!u.mcCamp),false); }   /* the camp's garrison stays home (MC_CAMP) */
/* Two squads out of these men (Dec 2026: also every fire team that comes down after the wall fell, so the Corps never trickles in
   one squad at a time): shared out by kind so each half has its Medic, Pyro and gunner (the Command Post sends the Medics that are
   missing, MC_SQUAD.medics), they form up at the wall, wait there for each other, then one goes north of her and one south.
   fresh: a new fire team (it says so), not the first split when the wall falls. */
function mcPincer(g,men,fresh){ const V=g.vars; V.mcSqs=V.mcSqs||[]; men=men.filter(u=>!u.dead&&!u.downed); if(!men.length) return;
  const meds=men.filter(u=>u.def.heal).length; if(meds<MC_SQUAD.medics&&g.has('hq')) men.push(...g.spawn('medic',mcEntry(g),MC_SQUAD.medics-meds,{faction:'corps'}));
  const w=ptWorld('8'), m=V.mother||ptWorld('9'), a=Math.atan2(m.y-w.y,m.x-w.x), back={x:w.x-Math.cos(a)*3*TILE, y:w.y-Math.sin(a)*3*TILE};
  const teams={'-1':[],'1':[],'2':[]}, rank=u=>u.def.heal?0:u.type==='pyro'?1:u.type==='gunner'?2:3;   /* share out by kind, so each squad gets its Medic and gunner; Pyros go round her (the line stands too far off for flame) */
  const least=ks=>ks.reduce((b,k)=>teams[k].length<teams[b].length?k:b);
  men.sort((x,y)=>rank(x)-rank(y)); let mi=0; men.forEach(u=>{ const r=rank(u), k=r===0?['-1','1','2'][mi++%3]:r===1?least(['-1','1']):least(['2','-1','1']); teams[k].push(u); });
  for(const k of ['-1','1','2']){ if(!teams[k].length) continue; const sd=+k, o=sd===2?0:sd, px=-Math.sin(a)*o*1.5*TILE, py=Math.cos(a)*o*1.5*TILE; let at={x:back.x+px,y:back.y+py};
    if(!walkableP(at.x,at.y)){ const t=nearestWalkable(Math.floor(at.x/TILE),Math.floor(at.y/TILE)); if(t) at={x:(t.x+.5)*TILE,y:(t.y+.5)*TILE}; }
    const S=mcSquad(g,teams[k],sd,at,'wall'); if(S) S.wallAt=g.time; }
  if(fresh) g.brood_say('More of them come down, and at the wall they split in three: one for each side of the Matron, one in a line at the tunnel.'); }
/* the spot beside her for a side: flankR tiles from her, flankAng degrees round from the way back to the wall (north -1, south +1) */
function mcFlank(g,S){ if(S.side===2) return mcLineSpot(g); const w=ptWorld('8'), m=g.vars.mother, b=Math.atan2(w.y-m.y,w.x-m.x)-S.side*MC_SQUAD.flankAng*Math.PI/180, r=MC_SQUAD.flankR*TILE;
  let p={x:m.x+Math.cos(b)*r, y:m.y+Math.sin(b)*r}; if(!walkableP(p.x,p.y)){ const t=nearestWalkable(Math.floor(p.x/TILE),Math.floor(p.y/TILE)); if(t) p={x:(t.x+.5)*TILE,y:(t.y+.5)*TILE}; }
  return p; }
/* the line's spot: MC_SQUAD.lineIn tiles past the wall, on the way from the wall to her: where the tunnel opens into her lair (the throat right behind the wall is only two tiles wide) */
function mcLineSpot(g){ const w=ptWorld('8'), m=g.vars.mother||ptWorld('9'), a=Math.atan2(m.y-w.y,m.x-w.x), r=MC_SQUAD.lineIn*TILE;
  let p={x:w.x+Math.cos(a)*r, y:w.y+Math.sin(a)*r}; if(!walkableP(p.x,p.y)){ const t=nearestWalkable(Math.floor(p.x/TILE),Math.floor(p.y/TILE)); if(t) p={x:(t.x+.5)*TILE,y:(t.y+.5)*TILE}; }
  return p; }
/* the line holds where it stands and fires at her (and whatever comes) in reach; out of reach for lineWait s: one step forward, in line */
function mcLine(g,S,us,f,M){ if(f&&marching(f)) return;
  for(const u of us){ if(!u.order||u.order.type==='move'&&!u.path||u.order.type==='attack'){ u.order={type:'hold'}; } u.stance='hold'; u.home={x:u.x,y:u.y}; }
  const fi=us.filter(u=>u.def.damage&&!u.def.heal); if(!fi.length) return;
  const rs=fi.map(u=>u.def.range+(u.rangeBonus||0)).sort((a,b)=>a-b), reach=rs[Math.floor(rs.length/2)]*TILE;
  const C={x:fi.reduce((a,u)=>a+u.x,0)/fi.length, y:fi.reduce((a,u)=>a+u.y,0)/fi.length}, dd=Math.hypot(M.x-C.x,M.y-C.y)-(M.r||0);
  if(dd<=reach){ S.outAt=null; return; }
  if(g.time-(S.outAt=S.outAt??g.time)<MC_SQUAD.lineWait) return; S.outAt=null;
  const l=Math.hypot(M.x-C.x,M.y-C.y)||1, k=(M.r||0)+reach*0.85; let p={x:M.x+(C.x-M.x)/l*k, y:M.y+(C.y-M.y)/l*k};
  if(!walkableP(p.x,p.y)){ const t=nearestWalkable(Math.floor(p.x/TILE),Math.floor(p.y/TILE)); if(!t) return; p={x:(t.x+.5)*TILE,y:(t.y+.5)*TILE}; }
  for(const u of us){ u.stance=null; u.home=null; } if(us.length>1&&sharedForm(us)) marchTo(us,p.x,p.y,'move',Math.atan2(M.y-p.y,M.x-p.x)); else corpsMove(us,p.x,p.y,'move'); }
/* the spot `R` tiles short of `t` along the way from `from` (a straight line back if there is no path) */
function mcStage(from,t,R){ const path=findPath(from.x,from.y,t.x,t.y)||[], pts=[{x:from.x,y:from.y},...path]; let left=R*TILE, p=null;
  if(pts.length<2||Math.hypot(pts[pts.length-1].x-t.x,pts[pts.length-1].y-t.y)>3*TILE) pts.push({x:t.x,y:t.y});
  const walk=[]; for(let i=1;i<pts.length;i++){ const a=pts[i-1], b=pts[i], n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/(TILE/2))); for(let k=0;k<n;k++) walk.push({x:a.x+(b.x-a.x)*k/n, y:a.y+(b.y-a.y)*k/n}); }
  const first=walk.findIndex(q=>creepAt(q.x,q.y)>0);   /* where the hypha starts on the way: form up MC_SQUAD.edge tiles before it */
  if(first>0){ p=walk[Math.max(0,first-MC_SQUAD.edge*2)]; if(!walkableP(p.x,p.y)){ const q=nearestWalkable(Math.floor(p.x/TILE),Math.floor(p.y/TILE)); if(q) p={x:(q.x+.5)*TILE,y:(q.y+.5)*TILE}; } return p; }
  for(let i=pts.length-1;i>0&&!p;i--){ const a=pts[i-1], b=pts[i], d=Math.hypot(b.x-a.x,b.y-a.y); if(d>=left){ const k=left/d; p={x:b.x+(a.x-b.x)*k, y:b.y+(a.y-b.y)*k}; } else left-=d; }
  p=p||{x:from.x,y:from.y}; if(!walkableP(p.x,p.y)){ const q=nearestWalkable(Math.floor(p.x/TILE),Math.floor(p.y/TILE)); if(q) p={x:(q.x+.5)*TILE,y:(q.y+.5)*TILE}; }
  return p; }
/* off they go, loose: no formation on the way (u.formation null), each man walks (and shoots on the move) to the spot; mcTick forms them up there */
function mcTravel(g,S,us,spot,next,face){ S.state='travel'; S.stage={x:spot.x,y:spot.y}; S.next=next; S.dir=Math.atan2(face.y-spot.y,face.x-spot.x); S.travelAt=g.time; S.nudgeAt=g.time;
  for(const u of us){ u.formation=null; u.slot=null; } corpsMove(us,spot.x,spot.y,'move'); }
/* there: the wedge, facing on (Pyro at the tip, Medics behind) */
function mcFormUp(g,S,up){ if(up.length<2){ S.state=S.next==='wall'?'wall':S.next; S.wallSince=g.time; return; }
  const f=S.side===2?{shape:'line',dir:S.dir,gap:MC_SQUAD.lineGap,seq:0,rear:true}:S.side?{shape:'circle',dir:S.dir,gap:MC_SQUAD.circleGap,seq:0,rear:true}:{shape:'wedge',dir:S.dir,gap:1,seq:0,rear:true};   /* for her: a tight circle, or a tight line for the tunnel */ for(const u of up){ u.formation=f; u.slot=null; u.order=null; u.path=null; }
  marchTo(up,S.stage.x,S.stage.y,'move',S.dir); S.formAt=g.time; if(S.next==='wall'){ S.state='wall'; S.wallSince=g.time; } else S.state='forming'; }
function mcGo(us,t){ if(!us.length||!alive(t)) return; if(us.length>1&&sharedForm(us)){ if(!attackInFormation(us,t,'amove')) engageTarget(us,t); } else corpsMove(us,t.x,t.y,'amove'); }
const mcFormed=up=>up.every(u=>{ const p=formationSpot(u); return !p||Math.hypot(u.x-p.x,u.y-p.y)<TILE*0.9; })&&!(up[0].formation&&marching(up[0].formation));
function mcTick(g){ const V=g.vars; if(!V.mcSqs||g.time<(V.mcT||0)) return; V.mcT=g.time+0.5; const M=V.mother;
  if(V.open) for(const u of g.corps()){ if(u.mcSq||u.mcCamp||u.downed||u.def.builder) continue;   /* back on his feet (or left over): into the smaller squad, in its wedge */
    const sz=S=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.mcSq===S.id).length, S=V.mcSqs.filter(o=>o.side!==0&&sz(o)>0).sort((a,b)=>sz(a)-sz(b))[0];
    if(!S){ mcSquad(g,[u],null); continue; }
    const us=G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.mcSq===S.id), f=us[0].formation;
    u.mcSq=S.id; u.retaking=null; u.leash=null; u.stance=null; u.home=null; u.order=null; u.target=null; u.path=null; u.slot=null; u.formation=f; if(u.def.heal) u.ownSquad=true;
    if(f) reformSquad([...us,u],f,f.march,false); }
  for(const S of [...V.mcSqs]){ const ms=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.mcSq===S.id), up=ms.filter(u=>!u.downed);
    if(!ms.length){ V.mcSqs.splice(V.mcSqs.indexOf(S),1); continue; } if(!up.length) continue;
    const f=up[0].formation, sq=up.filter(u=>u.formation===f), us=sq.length>1?sq:up;
    if(S.side===0&&!alive(S.hive)){ const h=!S.near&&hives().sort((a,b)=>dist(a,up[0])-dist(b,up[0]))[0];   /* burned by another team before they got there: on to the next chamber */
      if(h){ S.hive=h; S.near=false; mcTravel(g,S,up,mcStage(up[0],h,MC_SQUAD.stage),'go',h); continue; } else { S.state='held'; continue; } }
    if(S.side===0&&up.some(u=>dist(u,S.hive)<MC_SQUAD.nearHive*TILE)) S.near=true;   /* their chamber burns: the fire team forms up where it stands and holds there (it does not march on to
       the next chamber: one chamber per team, as before Dec 2026; the next team comes for the next one). When the wall falls, mcAssault takes them along. */
    const tgt=S.side===0?S.hive:M; if(!alive(tgt)) continue;
    if(S.state==='travel'){ const there=up.filter(u=>Math.hypot(u.x-S.stage.x,u.y-S.stage.y)<MC_SQUAD.arrive*TILE).length;
      if(there>=Math.ceil(up.length*MC_SQUAD.arriveShare)||g.time-S.travelAt>MC_SQUAD.travelMax){ mcFormUp(g,S,up); continue; }
      if(g.time-S.nudgeAt>MC_SQUAD.nudge){ S.nudgeAt=g.time; const lost=up.filter(u=>!u.target&&(!u.order||u.order.type!=='move')&&Math.hypot(u.x-S.stage.x,u.y-S.stage.y)>MC_SQUAD.arrive*TILE); if(lost.length) corpsMove(lost,S.stage.x,S.stage.y,'move'); }
      continue; }
    if(S.state==='forming'){ if(mcFormed(up)||g.time-S.formAt>MC_SQUAD.formMax) S.state=S.next; else continue; }
    if(S.state==='muster'){ if(mcFormed(up)||g.time-S.at>MC_SQUAD.muster) S.state=S.side===0?'go':'flank'; else continue; }
    if(S.state==='wall'){ const pair=V.mcSqs.filter(o=>o.wallAt===S.wallAt&&(o.state==='wall'||o.state==='travel'));   /* the two halves of one split wait for each other at the wall */
      const live=o=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.mcSq===o.id);
      const ready=pair.every(o=>!live(o).length||(o.state==='wall'&&mcFormed(live(o))));
      const since=Math.max(...pair.filter(o=>o.state==='wall').map(o=>o.wallSince??o.wallAt??o.at));
      if(ready||(pair.every(o=>o.state==='wall'||!live(o).length)&&g.time-since>MC_SQUAD.wallMuster)){ for(const o of pair) if(o.state==='wall') o.state='flank'; } else continue; }
    if(S.state==='flank'){   /* a move, not an attack-move: they shoot on the way (snapFire) but do not stop for her until they stand on their side */
      if(!S.flankAt){ S.flankAt=g.time; const p=mcFlank(g,S); if(us.length>1&&sharedForm(us)) marchTo(us,p.x,p.y,'move',Math.atan2(M.y-p.y,M.x-p.x)); else corpsMove(us,p.x,p.y,'move'); continue; }
      const busy=f&&marching(f)||up.some(u=>u.order&&u.order.type==='move');
      if(!busy&&g.time-S.flankAt>1||g.time-S.flankAt>MC_SQUAD.flankMax){ S.state='go'; } else continue; }
    if(S.side===2&&(S.state==='go'||S.state==='attack'||S.state==='line')){ S.state='line'; if(!tgt.hidden) mcLine(g,S,up,f,tgt); continue; }
    if(S.state==='go'){ if(tgt.hidden) continue; S.state='attack'; S.idleAt=null; mcGo(us,tgt); continue; }
    if(S.state==='attack'){ if(tgt.hidden){ S.idleAt=null; continue; }
      const idle=up.every(u=>!u.target&&(!u.order||u.order.type==='hold'||u.order.type==='support'));
      if(idle&&!(f&&marching(f))){ if(g.time-(S.idleAt=S.idleAt??g.time)>=MC_SQUAD.resume){ S.idleAt=null; mcGo(us,tgt); } }
      else S.idleAt=null; } } }
/* The camp cannot be taken (Dec 2026, MC_CAMP): a sealed Command Post, sealed floodlights, and a garrison the Icarus fills up again.
   g.vars.camp = [{type, home, id, due}]: one slot per man the camp started with; id = the man in it (u.mcCamp), due = on a flight. */
function mcCampSetup(g){ const V=g.vars, hq=G.ents.find(e=>!e.dead&&e.kind==='building'&&e.type==='hq');
  if(hq){ hq.invuln=true; hq.status={txt:'SEALED',col:'#ff9a3c'}; V.hq=hq; }
  const gen=g.place('generator','P',1,3); if(gen){ gen.label='Camp floodlights'; gen.camp=true; gen.powered=true; gen.hp=gen.maxHp; gen.invuln=true; G.stats.built--; }
  V.camp=g.corps().map(u=>{ u.mcCamp=true; return { type:u.type, home:{x:u.x,y:u.y}, id:u.id, due:false }; }); }
function mcCampTick(g){ const V=g.vars; if(!V.camp) return; const byId=id=>G.ents.find(e=>e.id===id&&!e.dead);
  const lz=G.ents.find(e=>!e.dead&&e.def&&e.def.reinforce&&!e.noOrders);
  /* landed: the men off this flight take the empty slots (by type); they cannot be hurt for MC_CAMP.safe s, then walk to their place and hold */
  if(V.campFlight&&lz&&!lz.flight){ V.campFlight=false;
    const fresh=G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='corps'&&!e.mcCamp&&!e.mcSq&&dist(e,lz)<6*TILE);
    for(const sl of V.camp){ if(!sl.due) continue; const u=fresh.find(e=>e.type===sl.type&&!e.mcCamp); sl.due=false; if(!u) continue;
      sl.id=u.id; u.mcCamp=true; u.invuln=true; u.campSafe=g.time+MC_CAMP.safe; u.home={x:sl.home.x,y:sl.home.y}; u.stance='hold';
      u.order={type:'move',x:sl.home.x,y:sl.home.y}; setPath(u,sl.home.x,sl.home.y); } }
  for(const sl of V.camp){ const u=sl.id!=null&&byId(sl.id); if(!u) continue;
    if(u.campSafe&&g.time>=u.campSafe){ u.campSafe=null; u.invuln=false; }
    if(u.order&&u.order.type==='move'&&!u.path&&Math.hypot(u.x-sl.home.x,u.y-sl.home.y)<TILE){ u.order={type:'hold'}; } }
  /* dead men leave their slot empty; while the Command Post stands the Icarus brings their replacements */
  const empty=V.camp.filter(sl=>!sl.due&&!(sl.id!=null&&byId(sl.id)));
  if(!empty.length){ V.campLostAt=null; return; }
  for(const sl of empty) sl.id=null;
  if(V.campLostAt==null) V.campLostAt=g.time;
  if(V.campFlight||!lz||!g.has('hq')||g.time-V.campLostAt<MC_CAMP.gather) return;
  const n={}; for(const sl of empty){ sl.due=true; n[sl.type]=(n[sl.type]||0)+1; }
  g.airdrop(Object.entries(n),MC_CAMP.delay); V.campFlight=true; V.campLostAt=null;
  g.say('Dropship Icarus',`Icarus inbound to the cave mouth, ${empty.length} for the camp.`);
  if(!V.saidCamp){ V.saidCamp=true; g.brood_say('More soft ones fall from the sky to fill the camp. It will not empty. The chambers matter, not their nest.'); } }
