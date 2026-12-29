'use strict';
/* ---------- the Brood attacks as one (late Dec 2026) ----------
   A group of the Mycelium's Brood sent out together (your A, or a wave of the computer) used to reach the enemy as a string: the first
   creatures were shot down one by one before the last ones were in range. Now it goes in three steps (u.assault = the group's record):
   1. march   as before: one pack, or the weaker ones behind their shields (12-brood-director.js, 12b-brood-screen.js).
   2. gather  once an enemy that shoots is ASSAULT.gather tiles away (as they have to walk, out of his reach) the group stops there and lines
              up: the shields (Brute, Husk, Sporebag) shoulder to shoulder in front, as many as the ground is wide (at most ASSAULT.front),
              then the Scuttlers and Crawlers, the Spitters at the back. They wait until ASSAULT.ready of them stand in their place, at most
              ASSAULT.wait seconds. Somebody hits them, or comes closer than ASSAULT.near tiles: they storm at once.
   3. storm   everybody goes. The shields keep level with each other until each has struck, so the fire is spread over all of them; within
              ASSAULT.from tiles of an enemy every creature runs ASSAULT.sprint times as fast, until its first blow (at most ASSAULT.breath s).
              A group without a shield sets off slowest first, so they all bite at the same moment.
              No enemy left near them: the group marches on, and gathers again before the next one.
   A right-click on an enemy skips step 2: they go straight at it. So does the bait of a lure, and the brood a hive calls to its help.
   Creatures that stand far apart (teams with their own gathering point, a wave out of two hives) each form a group of their own.
   Groups that belong together (link: your Shift+A, the halves of a wave) wait for each other in step 2 and storm at the same moment.
   ASSAULT: on = 1 all of this · everywhere = 1: also the Brood the computer leads (0: only yours) · min = smallest group that gathers
   · sprintAI = the sprint of the computer's Brood · syncWait = seconds a group waits for the groups it belongs to (Shift+A) · apart = tiles
   between creatures from which they count as separate groups · side / row = tiles between two in a row, and between two rows
   · level = tiles a shield may be ahead of the others before it slows down · calm = seconds without an enemy near before they march on. */
const ASSAULT = { on:1, everywhere:1, min:3, gather:9, near:6.8, wait:14, ready:0.9, front:4, side:1.25, row:0.95, sprint:1.4, sprintAI:1.4, from:7, breath:6,
  level:0.8, apart:6, syncWait:45, calm:3 };
const assaultOn=u=>ASSAULT.on&&(ASSAULT.everywhere||(G.side==='swarm'&&u.mine));
const assaultFit=u=>!u.dead&&!u.hidden&&u.kind==='unit'&&u.faction==='swarm'&&!u.def.boss&&!u.def.seed&&!u.def.passive&&!!u.def.damage;
/* an enemy that shoots: a soldier on his feet, or an armed structure (a Sentry Gun) */
function assaultFoe(u,e){ return broodFoe(u,e)||(e.kind==='building'&&!e.dead&&e.built&&!!e.def.damage&&!e.invuln&&!e.clickOnly&&hostile(u.faction,e.faction)&&!(u.truce&&e.faction===u.truce)&&!(e.truce&&e.truce===u.faction)); }
/* creatures that stand far apart do not belong to one group */
function assaultClusters(us){ const left=us.slice(), out=[], R=ASSAULT.apart*TILE;
  while(left.length){ const c=[left.pop()]; for(let i=0;i<c.length;i++) for(let k=left.length-1;k>=0;k--) if(Math.hypot(left[k].x-c[i].x,left[k].y-c[i].y)<R) c.push(left.splice(k,1)[0]); out.push(c); }
  return out; }
/* send a group out as one or more assaults. o: gather = false: straight in · link = true: the groups storm together · wait = most seconds they wait for each other */
function assaultSend(us,goal,o){ o=o||{}; us=us.filter(u=>!u.dead); if(!us.length) return [];
  if(!assaultOn(us[0])){ broodGroup(us,goal); return []; }
  const L=o.link?(typeof o.link==='object'?o.link:{ list:[] }):null, out=[];
  for(const c of assaultClusters(us)){ broodGroup(c,goal); const ms=c.filter(assaultFit); if(!ms.length) continue;
    const A={ members:ms, phase:'march', gather:o.gather!==false, goal:goal?{x:goal.x,y:goal.y}:null, link:L, sync:!!o.sync, wait:o.wait||ASSAULT.wait, t:-1, t0:G.time };
    for(const u of ms){ u.assault=A; u.aSlot=null; u.aRow=null; u.storm=null; u.goAt=null; } if(L) L.list.push(A); out.push(A); }
  return out; }
function assaultLeave(u){ u.assault=null; u.aSlot=null; u.aRow=null; u.storm=null; u.goAt=null; }
function assaultLive(A){ return A.members.filter(u=>!u.dead&&u.assault===A&&u.role==='wave'&&!u.claim&&!u.haul); }
/* the closest enemy that shoots, seen from the whole group: { u, e, d (tiles) } */
function assaultNearest(us){ let r=null; const es=G.ents.filter(e=>!e.dead&&(e.kind==='unit'||e.kind==='building')&&assaultFoe(us[0],e));
  for(const u of us) for(const e of es){ const d=Math.hypot(e.x-u.x,e.y-u.y)/TILE; if(!r||d<r.d) r={u,e,d}; } return r; }
/* the point `far` px along a path that starts in (x,y), with the direction there */
function assaultAlong(x,y,path,far){ let px=x, py=y, a=null; for(const p of path||[]){ const L=Math.hypot(p.x-px,p.y-py); if(L<1) continue; a=Math.atan2(p.y-py,p.x-px); if(L>=far) return {x:px+Math.cos(a)*far,y:py+Math.sin(a)*far,a}; far-=L; px=p.x; py=p.y; } return {x:px,y:py,a,over:far}; }
/* everybody a place: rows across the way they came, the shields in the first one(s) */
function assaultLineUp(A,us,lead,foe){ const way=findPath(lead.x,lead.y,foe.x,foe.y), to=assaultAlong(lead.x,lead.y,way,2*TILE), dir=to.a==null?Math.atan2(foe.y-lead.y,foe.x-lead.x):Math.atan2(to.y-lead.y,to.x-lead.x);
  const last=us.reduce((a,u)=>dist(u,lead)>dist(a,lead)?u:a), back=last!==lead?findPath(lead.x,lead.y,last.x,last.y):null;
  const kind=u=>isShield(u)?0:u.def.attack==='acid'?2:1; let far=0, guard=0, rowN=0;
  for(const k of [0,1,2]){ const left=us.filter(u=>kind(u)===k).sort((p,q)=>q.maxHp-p.maxHp);   /* the toughest in the first row */
    while(left.length&&guard++<40){ const c=assaultAlong(lead.x,lead.y,back,far); let a=dir;
      if(!back||c.over>0||c.a==null){ const b=c.over??far; c.x-=Math.cos(dir)*b; c.y-=Math.sin(dir)*b; } else if(far>TILE*1.5) a=c.a+Math.PI;   /* round a bend the rows turn with the way */
      const big=Math.max(...left.map(u=>u.r)), step=Math.max(ASSAULT.side*TILE*(k?0.8:1),big*2+6), nx=-Math.sin(a), ny=Math.cos(a), row=[], most=k===0?ASSAULT.front:ASSAULT.front+2;
      if(walkableP(c.x,c.y)) for(const s of [0,1,-1,2,-2,3,-3]){ if(row.length>=Math.min(most,left.length)) break; const x=c.x+nx*s*step, y=c.y+ny*s*step; if(walkableP(x,y)&&lineClear(c.x,c.y,x,y)) row.push({x,y}); }
      const team=left.slice(0,row.length); for(const p of row){ const u=team.reduce((b,v)=>Math.hypot(v.x-p.x,v.y-p.y)<Math.hypot(b.x-p.x,b.y-p.y)?v:b); team.splice(team.indexOf(u),1); left.splice(left.indexOf(u),1); u.aSlot=p; u.aRow=rowN; } rowN++;
      far+=ASSAULT.row*TILE*(k===0?1.15:0.85); }
    for(const u of left) u.aSlot={x:u.x,y:u.y}; } }
function assaultStorm(A,us){ A.phase='storm'; A.at=G.time; A.calmT=0; for(const u of us){ u.aSlot=null; u.pack=null; u.goAt=null; u.path=null; u.goal=null; u.runT=0; }
  screenForm(us,A.goal); const sh=us.filter(isShield);
  if(!sh.length&&us.length>1){ const T=us.map(u=>{ const n=assaultNearest([u]); return n?Math.max(0,n.d-u.def.range)*TILE/u.def.speed:0; }), m=Math.max(...T); us.forEach((u,i)=>{ u.goAt=G.time+(m-T[i])/assaultSprint(u); }); }
  if(us[0].mine&&G.side==='swarm') SFX.play('attack'); }
/* lined up or storming, not yet struck: it keeps its place in the row instead of drifting apart from its friends for fear of a grenade (NADE_AI.spread); it still springs out of one that lands */
const assaultHolds=u=>!!u.assault&&(u.assault.phase==='gather'||u.assault.phase==='storm')&&(u.firedAt??-1)<u.assault.at;
const assaultSprint=u=>Math.max(1,(G.side==='swarm'&&u.mine)?ASSAULT.sprint:ASSAULT.sprintAI);
function assaultUpdate(A){ if(G.time<A.t) return; A.t=G.time+(A.phase==='storm'?0.1:0.25);
  const us=assaultLive(A); for(const u of A.members) if(u.assault===A&&!us.includes(u)) assaultLeave(u); A.members=us;
  if(!us.length){ A.phase='over'; return; }
  if(A.phase==='march'){ if(us.some(u=>u.waveDelay>0||u.viaGoal||u.emergeT>0)) return;   /* still waiting, on its way round or under the ground */
    const n=assaultNearest(us), g=A.sync&&A.goal?us.reduce((a,u)=>dist(u,A.goal)<dist(a,A.goal)?u:a):null;
    let lead=n&&n.d<=ASSAULT.gather?n.u:null, foe=n&&n.e; if(!lead&&g&&dist(g,A.goal)<ASSAULT.gather*TILE){ lead=g; foe=A.goal; }
    if(!lead) return;
    if(n&&n.d<ASSAULT.near&&lineClear(n.u.x,n.u.y,n.e.x,n.e.y)){ assaultStorm(A,us); return; }
    if(!A.gather||(us.length<ASSAULT.min&&!A.sync)) return;
    if(G.time<(A.lookT||0)) return; A.lookT=G.time+0.6;
    const way=findPath(lead.x,lead.y,foe.x,foe.y); let L=0, x=lead.x, y=lead.y; for(const p of way||[]){ L+=Math.hypot(p.x-x,p.y-y); x=p.x; y=p.y; }
    if(!way||!way.length||L>(ASSAULT.gather+3)*TILE) return;   /* behind a wall: a long way round still, they walk on */
    A.phase='gather'; A.at=G.time; assaultLineUp(A,us,lead,foe); for(const u of us){ u.target=null; u.path=null; u.goal=null; }
    if(us[0].mine&&G.side==='swarm'){ G.pings.push({x:lead.x,y:lead.y,t:0,col:'#c38bff'}); SFX.play('squelch',lead.x,lead.y); } return; }
  if(A.phase==='gather'){ const n=assaultNearest(us);
    if(us.some(u=>(u.hitAt??-1)>A.at&&u.hitF!=='wild')||(n&&n.d<ASSAULT.near)){ A.phase='go'; assaultStorm(A,us); return; }
    if(!n&&!A.sync){ assaultMarch(A,us); return; }   /* whoever they gathered for is gone */
    const there=us.filter(u=>u.aSlot&&Math.hypot(u.x-u.aSlot.x,u.y-u.aSlot.y)<0.6*TILE).length, el=G.time-A.at;
    if(!A.set&&(there>=us.length*ASSAULT.ready||el>ASSAULT.wait)){ A.set=true; A.setAt=G.time; }
    if(!A.set) return;
    if(A.link){ const o=A.link.list.filter(B=>B!==A&&(B.phase==='march'||B.phase==='gather')&&!B.set&&B.members.some(u=>!u.dead&&u.assault===B)); if(o.length&&!A.link.go&&G.time-A.setAt<A.wait) return; A.link.go=true; }
    assaultStorm(A,us); return; }
  if(A.phase==='storm'){ const n=assaultNearest(us); if(!n||n.d>ASSAULT.gather+1){ A.calmT+=0.1; if(A.calmT>=ASSAULT.calm) assaultMarch(A,us); }
    else A.calmT=0;
    assaultRun(A,us); } }
/* the fight is over (or never came): on to the goal as a group again */
function assaultMarch(A,us){ const on=us.filter(u=>u.order&&u.order.type==='amove'); for(const u of us) if(!on.includes(u)) assaultLeave(u); else { u.aSlot=null; u.storm=null; u.goAt=null; }
  A.members=on; A.phase=on.length?'march':'over'; A.set=false; A.link=null; A.sync=false; for(const u of on){ u.path=null; u.goal=null; } if(on.length) broodGroup(on,A.goal); }
/* how fast everyone runs in the storm */
function assaultRun(A,us){ const es=G.ents.filter(e=>!e.dead&&(e.kind==='unit'||e.kind==='building')&&assaultFoe(us[0],e)), gap=u=>es.reduce((m,e)=>Math.min(m,Math.hypot(e.x-u.x,e.y-u.y)),Infinity)/TILE;
  const going=us.filter(u=>isShield(u)&&(u.firedAt??-1)<A.at), quick=going.filter(u=>u.type!=='bloater'), lv=quick.length?quick:going, D=new Map(us.map(u=>[u,gap(u)]));
  const slow=lv.length?Math.min(...lv.map(u=>u.def.speed)):0, mean=new Map();   /* a row of shields keeps level, the next row comes right behind it */
  for(const u of lv){ const m=mean.get(u.aRow)||{ s:0, n:0 }; m.s+=D.get(u); m.n++; mean.set(u.aRow,m); }
  for(const u of us){ const d=D.get(u), run=d<=ASSAULT.from&&(u.firedAt??-1)<A.at&&u.runT<ASSAULT.breath; if(run) u.runT+=0.1; let k=run?assaultSprint(u):1;
    if(lv.includes(u)&&lv.length>1){ k*=slow/u.def.speed; const m=mean.get(u.aRow); if(u.aRow!=null&&d>2&&d<m.s/m.n-ASSAULT.level) k*=0.6; }
    u.storm=k; } }
/* a member's turn. true = it was moved (or told to wait), nothing else this frame */
function assaultThink(u,dt){ const A=u.assault; if(!A) return false;
  if(A.phase==='over'||u.role!=='wave'||u.claim||u.haul){ assaultLeave(u); return false; }
  assaultUpdate(A); if(u.assault!==A) return false;
  if(A.phase==='gather'){ const p=u.aSlot; u.target=null; if(!p) return true; const d=Math.hypot(p.x-u.x,p.y-u.y);
    if(d<5){ u.path=null; u.goal=null; if(A.goal) u.face=A.goal.x>u.x?1:-1; return true; }
    goTo(u,p.x,p.y,dt,1.5); return true; }
  if(A.phase==='storm'&&u.goAt!=null){ if(G.time<u.goAt&&!((u.hitAt??-1)>A.at)){ u.target=null; return true; } u.goAt=null; }
  return false; }
