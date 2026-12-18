'use strict';
/* Training (Lunar Corps): Boot Camp in Kappa Basin. Every button and order, step by step.
   Camera → selecting → moving → control groups → formations → stances → attacking → flares → the Engineer
   (Relay Tower, Sentry Gun, Barricade, repair, pack and deploy, move and dismantle a Barricade) → the Landing Zone (it only works once a Relay Tower stands)
   (rally point first, then the order) → a Medic patching up a downed soldier → a Pyro burning a mound (a body pulled under) → every top-bar button → a training hive.
   Press N to skip a step. The card does not pause the game; ◀ ▶ on it page back through earlier tips, and Practice again redoes one. */
/* the Barricade steps need one standing: if it was lost, or the building step was skipped, one is set down near the squad */
function tutBarricade(){ if(tut.built('barricade').length) return; const u=tut.corpsUnits().find(x=>x.def.builder)||tut.corpsUnits()[0]; if(!u) return;
  const t=freeTilesNear(Math.floor(u.x/TILE)+2,Math.floor(u.y/TILE),12).find(p=>canPlace('barricade',p.x,p.y,true)&&!G.ents.some(e=>!e.dead&&e.kind==='unit'&&Math.hypot(e.x-(p.x+.5)*TILE,e.y-(p.y+.5)*TILE)<TILE)); if(t) makeBuilding('barricade','corps',t.x,t.y,true); }
TRAINING.corps = {
  id:'training-corps', training:true, title:'Boot Camp', map:'kappa',
  summary:'Every order and every button, one step at a time. Also handy to try things out.',
  briefing:[
    'Before Kappa Station, Sergeant Kessler walks you through everything a squad leader needs: selecting, moving, formations, stances, the Engineer\'s work and how reinforcements come in by dropship.',
    'Each step tells you what to do and waits until you have done it. The objective in the bottom left shows where you are. Press <b>N</b> to skip a step.',
    'Nothing here counts for the campaign: no veterans, no trophies.'
  ],
  start:{ salvage:0, camera:'P',
    units:[ ['trooper','P',4], ['gunner','P',1], ['medic','P',1], ['engineer','P',1] ],
    buildings:[], hives:[ { at:'b', hp:0.25, guardMax:0, aggro:0, brood:0, rage:0.01 } ] },
  landingZone:{ tx:5, ty:31, max:14 },   /* Nov 2026: two tiles in from the edge, so the bigger 3D dropship fits */
  swarm:{ biomass:0, rate:0, guardMax:0, aggro:0, brood:0, waves:null },
  objectives:[ { id:'tut', text:'Training' } ],
  triggers:[
    { when:g=>g.time>0.02, do:g=>formUp(tut.corpsUnits(),'circle') },   /* they start in a circle, so you can see who is who */
    { when:g=>g.time>0.05, do:g=>{ const lz=G.ents.find(e=>e.type==='lz'); if(lz) lz.noOrders=true; } },   /* the Landing Zone wakes up once a Relay Tower stands */
    ...tutorial([
      { say:'Welcome to boot camp. I will walk you through everything. The game keeps running while a card is open, so you can try things as you read. Close a card with [Enter]; the next one comes once you have done what it asks. The buttons I talk about light up. ◀ and ▶ on the card page back through earlier tips, and Practice again lets you redo one. The Tips tab at the top brings the card back. [N] skips a step.', obj:'Listen to the sergeant', hl:['#objectives'], done:g=>g.time>2 },
      { say:'Click one soldier to select him. The panel at the bottom shows who he is, his rank and what he can do.', obj:'Select one soldier', hl:['#selection'], setup:g=>{ centerOn(ptWorld('P').x,ptWorld('P').y); }, done:()=>tut.selCorps().length===1 },
      { say:'Now drag a box around the whole squad with the left mouse button. Double-click a soldier to select everyone of his type on screen.', obj:'Select the whole squad', hl:['#selection'], done:()=>tut.selCorps().length>=6 },
      { say:'Hold [Shift] and click a soldier: he leaves the selection. [Shift]-click him again and he is back in. That is how you take one man out of a group or add one.', obj:'Shift-click a soldier out of the selection and back in', hl:['#selection'],
        setup:g=>{ g.vars.u0=(G.uiUse||{}).shiftdel||0; g.vars.u1=(G.uiUse||{}).shiftadd||0; }, done:g=>((G.uiUse||{}).shiftdel||0)>g.vars.u0&&((G.uiUse||{}).shiftadd||0)>g.vars.u1 },
      { say:'[Right-click] the marker to move there. The squad keeps its shape and walks at the pace of the slowest man.', obj:'Move the squad to the marker', mark:{x:22,y:27}, markLabel:'Move here', done:g=>g.near('corps',{x:22,y:27},3)>=5 },
      { say:'Now the camera has room. Use the arrow keys, push the mouse against the edge of the screen, or click the minimap at the bottom left. [Space] jumps back to the last alert.', obj:'Move the camera', hl:['#minimap-wrap'],
        setup:g=>{ g.vars.cam0={...G.cam}; }, done:g=>Math.hypot(G.cam.x-g.vars.cam0.x,G.cam.y-g.vars.cam0.y)>200 },
      { say:'Save the whole squad as group 1: select them, hold [Ctrl] and press [1]. From now on [1] selects them again; press it twice to jump the camera to them. The panel shows a chip with the group number, and every member gets a small 1.', obj:'Save the squad as group 1 (Ctrl+1)', hl:['#selection'],
        done:()=>(G.groups['1']||[]).filter(e=>!e.dead).length>=5 },
      { say:'A second team: select only the Gunner and two Troopers ([Shift]-click to pick them) and save them as group 2 with [Ctrl]+[2]. They are now in group 1 and group 2: a soldier may be in more than one group.', obj:'Save a fire team as group 2 (Ctrl+2)', hl:['#selection'],
        done:()=>{ const g=(G.groups['2']||[]).filter(e=>!e.dead); return g.length>=2&&g.length<(G.groups['1']||[]).length; } },
      { say:'[Ctrl]+[Shift]+number adds the selection to a group without replacing it. Handy for a Medic you want with both teams: select the Medic and press [Ctrl]+[Shift]+[2]. To take someone out of a group: select the group, [Shift]-click him away, and save it again with [Ctrl]+number.', obj:'Add the Medic to group 2 (Ctrl+Shift+2)', hl:['#selection'],
        done:()=>(G.groups['2']||[]).some(e=>!e.dead&&e.type==='medic') },
      { say:'Press [1] to select the whole squad again. The chips show which groups are selected: green means exactly that group.', obj:'Select group 1 again (1)', hl:['#selection'], done:()=>{ const g=(G.groups['1']||[]).filter(e=>!e.dead); return g.length>0&&g.every(e=>G.sel.includes(e)); } },
      { say:'Formations. The squad started in a circle [Z]. Try the others: [X] wedge, [V] square, [I] line and [W] zigzag. Medics and Engineers go in the middle, or behind a line. Press the same key again to release it.', obj:'Try at least three other formations (X, V, I, W)', keys:['Z','X','V','I','W'],
        setup:g=>{ g.vars.shapes={}; }, done:g=>{ for(const u of tut.corpsUnits()) if(u.formation) g.vars.shapes[u.formation.shape]=1; return Object.keys(g.vars.shapes).length>=4; } },
      { say:'Face the enemy. Put the squad in a line [I] or a zigzag [W]: in a zigzag the back row fires through the gaps of the front row. Then hold the [Right mouse button] on the marker and drag toward the south, where the enemy comes from. Let go: they march there and line up facing the way you dragged.', obj:'Line up at the marker, facing south (I or W, then right-drag)', keys:['I','W'], mark:{x:22,y:29}, markLabel:'Line up here',
        setup:g=>{ g.vars.fc0=(G.uiUse||{}).facing||0; }, done:g=>((G.uiUse||{}).facing||0)>g.vars.fc0&&tut.corpsUnits().some(u=>u.formation&&FACING.has(u.formation.shape)&&Math.sin(u.formation.dir)>0.5) },
      { say:'Spacing. Press [E] to switch the formation between normal, wide and tight. Wide keeps spit and blasts from hitting several men at once; tight gets you through a narrow tunnel.', obj:'Change the spacing (E)', keys:['E'],
        setup:g=>{ g.vars.gp0=(G.uiUse||{}).gap||0; }, done:g=>((G.uiUse||{}).gap||0)>g.vars.gp0 },
      { say:'Your own formation. Put the men where you want them (select one, right-click a spot), select the whole squad and press [F] to save it. Then try another formation and press [Y]: everyone goes back to the place of his type. It is kept for later missions too.', obj:'Save your own formation (F) and use it (Y)', keys:['F','Y'],
        setup:g=>{ g.vars.fs0=(G.uiUse||{}).formsave||0; g.vars.fy0=(G.uiUse||{}).formcustom||0; }, done:g=>((G.uiUse||{}).formsave||0)>g.vars.fs0&&((G.uiUse||{}).formcustom||0)>g.vars.fy0 },
      { say:'Groups remember their formation. Select group 2 [2] and give it a formation, for example a zigzag [W]. Press [1]: the whole squad goes back into its own shape. Press [2] again: the fire team forms its zigzag again. The chip shows the shape a group remembers.', obj:'Give group 2 a formation, then switch between group 1 and 2', hl:['#selection'],
        setup:g=>{ g.vars.gf0=(G.uiUse||{}).groupform||0; }, done:g=>((G.uiUse||{}).groupform||0)>g.vars.gf0&&!!(G.groupForm||{})['2'] },
      { say:'Stances. [H] makes the squad defensive: they hold where they are and only shoot what comes in range, also after every move.', obj:'Make the squad defensive (H)', keys:['H'], done:()=>{ const s=tut.selCorps(); return s.length>0&&s.every(u=>u.stance==='hold'); } },
      { say:'Targets in the south-east. Press [A] and click the spot or an enemy: the squad attacks and keeps attacking on later moves until you cancel it. In a line [I] that attack is a Sweep: they advance together and fire on the move, without breaking ranks.', obj:'Attack the targets (A + click)', keys:['A'], mark:{x:22,y:33}, markLabel:'Targets',
        setup:g=>{ g.vars.dummies=g.spawn('crawler',{x:22,y:33},3,{order:'guard'}); for(const u of g.vars.dummies){ u.hp=u.maxHp=14; u.dmgMul=0.2; } g.reveal({x:22,y:33},4,8); }, done:g=>g.alive(g.vars.dummies)===0 },
      { say:'Hold fire. Press [Q]: they stop shooting on their own, even when shot at, and only fire at what you right-click. Good for slipping past a nest without waking it. A blue mark over their heads shows it.', obj:'Order the squad to hold fire (Q)', keys:['Q'],
        done:()=>{ const s=tut.selCorps().filter(u=>u.def.damage); return s.length>0&&s.every(u=>u.quiet); } },
      { say:'Good. [S] cancels every order and drops the attack or defensive stance, and hold fire too.', obj:'Cancel the orders (S)', keys:['S'], setup:g=>{ g.vars.hadStance=tut.corpsUnits().some(u=>u.stance||u.quiet); },
        done:g=>!g.vars.hadStance&&g.time>g.vars.tutStart+3||g.vars.hadStance&&!tut.corpsUnits().some(u=>u.stance||u.quiet) },
      { say:'Flares. Press [L] and click: a soldier throws a flare that lights the ground for a while. In dark missions they are worth gold.', obj:'Throw a flare (L + click)', keys:['L'], setup:g=>{ g.vars.fl0=G.flares; }, done:g=>G.flares<g.vars.fl0 },
      { say:'Now the Engineer. Select him (click him, or drag around him alone), press [R] and click the marked relay pad. A Relay Tower brings salvage and supply, and it powers the Landing Zone. Salvage is shown top left.', obj:'Build a Relay Tower on the pad', keys:['R'], hl:['#topbar .res:first-child'],
        setup:g=>{ g.give(250); const s=G.map.sites.slice().sort((a,b)=>Math.hypot(a.x-6,a.y-34)-Math.hypot(b.x-6,b.y-34))[0]; g.vars.pad={x:s.x,y:s.y}; g.marker('pad',{x:s.x,y:s.y},'Relay pad'); },
        done:()=>tut.built('relay').length>=1, after:g=>g.unmark('pad') },
      { keys:['T','B'], say:'The Engineer also builds a Sentry Gun [T] and a Barricade [B]. Build one of each, anywhere near the squad.', obj:'Build a Sentry Gun (T) and a Barricade (B)', setup:g=>g.give(150),
        done:()=>tut.built('sentry').length>=1&&tut.built('barricade').length>=1 },
      { say:'Something just chewed on your sentry. An idle Engineer repairs nearby structures on his own; you can also right-click a damaged one with him selected.', obj:'Repair the Sentry Gun',
        setup:g=>{ const s=tut.built('sentry')[0]; if(s){ s.hp=s.maxHp*0.4; s.flash=0.3; g.vars.rep=s; } }, done:g=>!g.vars.rep||g.vars.rep.dead||g.vars.rep.hp>=g.vars.rep.maxHp*0.98 },
      { keys:['U','D'], say:'A sentry can move. Select the Engineer, press [U] and click the sentry: he folds it up and carries it. Then press [D] and click where it should stand.', obj:'Pack up the sentry (U) and deploy it again (D)',
        setup:g=>{ g.vars.packed=false; }, done:g=>{ const c=tut.corpsUnits().some(u=>u.carry&&u.carry.type==='sentry'); if(c) g.vars.packed=true; return g.vars.packed&&!c&&tut.built('sentry').length>=1; } },
      { keys:['U','D'], say:'A Barricade moves the same way: [U] and click it, then [D] and click its new spot. It costs nothing and keeps its damage. He carries one thing at a time.', obj:'Pack up a Barricade (U) and set it down again (D)',
        setup:g=>{ g.vars.packed=false; tutBarricade(); }, done:g=>{ const c=tut.corpsUnits().some(u=>u.carry&&u.carry.type==='barricade'); if(c) g.vars.packed=true; return g.vars.packed&&!c&&tut.built('barricade').length>=1; } },
      { keys:['G'], say:'Done with a Barricade? Press [G] and click it: the Engineer takes it apart and you get half its cost back, less when it is damaged. Hold [Shift] while you click to give him several in a row.', obj:'Dismantle a Barricade (G + click)',
        setup:g=>{ g.vars.dis0=(G.uiUse||{}).dismantle||0; tutBarricade(); }, done:g=>((G.uiUse||{}).dismantle||0)>g.vars.dis0 },
      { say:'With the Relay Tower up, the Landing Zone works. First tell it where new troops should go: click the Landing Zone to select it, then [Right-click] the marked spot. That is its rally point; a green line shows it while the Landing Zone is selected.', obj:'Set the Landing Zone rally point (select it, right-click the marker)',
        hl:['#selection'], mark:{x:12,y:27}, markLabel:'Rally here',
        setup:g=>{ const lz=G.ents.find(e=>e.type==='lz'); if(lz){ lz.noOrders=false; lz.rally=null; g.marker('lzm',{x:lz.tx+1,y:lz.ty+1},'Landing Zone'); } G.selDirty=true; },
        done:()=>{ const lz=G.ents.find(e=>e.type==='lz'); return !!(lz&&lz.rally&&Math.hypot(lz.rally.x-12.5*TILE,lz.rally.y-27.5*TILE)<3*TILE); }, after:g=>g.unmark('lzm') },
      { keys:['F','M'], say:'Now order a Pyro [F] and a Medic [M] with the Landing Zone selected. A dropship flies them in, and once they are down they walk to the rally point by themselves.', obj:'Order a Pyro and a Medic and watch them walk to the rally point',
        hl:['#selection'], setup:g=>{ g.give(250); G.selDirty=true; },
        done:g=>{ const lz=G.ents.find(e=>e.type==='lz'), r=lz&&lz.rally; return g.has('pyro')>=1&&g.has('medic')>=2&&!!r&&tut.corpsUnits().some(u=>(u.type==='pyro'||u.type==='medic')&&Math.hypot(u.x-r.x,u.y-r.y)<3*TILE); } },
      { say:'Man down! A soldier at 0 health goes down for 15 seconds. A Medic runs to him on his own and patches him up. Keep the enemy away from him.', obj:'Let a Medic patch up the downed soldier',
        setup:g=>{ const t=tut.corpsUnits().find(u=>u.type==='trooper'&&!u.downed); if(t){ t.hp=1; damage(t,5,{faction:'swarm',kind:'unit',def:{},dead:true}); g.vars.dn=t; } }, done:g=>!g.vars.dn||g.vars.dn.dead||!g.vars.dn.downed },
      { say:'A mound: the Mycelium\'s Brood dragged one of ours home, the hive spat on him and the hypha pulled him under. It beats faster and faster; when it bursts, a Husk tears out. A Pyro burns it three times as fast. Send him at it before it is too late.', obj:'Burn the mound', mark:{x:16,y:33}, markLabel:'Mound',
        setup:g=>{ const c=bodyTurned({x:16.5*TILE,y:33.5*TILE,face:0}); if(c){ c.hatchT=c.hatchMax=240; } g.vars.coc=c; g.reveal({x:16,y:33},3,10); }, done:g=>!g.vars.coc||g.vars.coc.dead },   /* the same mound as in the campaign (bodyTurned, Dec 2026), slow to burst so there is time to practise */
      { say:'Now the top bar. Every button there, one at a time. [Space] jumps the camera to the last alert, any time.', obj:'The top bar', hl:['#topbar'], done:g=>g.time>g.vars.tutStart+1 },
      ...topbarSteps('corps'),
      { say:'Last one: a training hive in the east. Purple hypha grows around it and heals the Mycelium\'s Brood. When the Mycelium\'s Brood drags a body home, the hive spits on it and the hypha pulls it under, into a mound a Husk tears out of. Burn the body or the mound, burn the hive.', obj:'Destroy the training hive', mark:'b', markLabel:'Hive',
        setup:g=>{ g.reveal('b',5,12); g.ping('b'); }, done:g=>g.hives()===0, after:g=>g.win('Boot camp complete. You are ready for Kappa Station.') }
    ])
  ]
};
