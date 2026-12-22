'use strict';
/* ---------- 2h-c. what petted grazers get up to (Dec 2026, hidden extras on top of 09b-pets.js; the game never mentions any of it) ----------
   · a name: petted three times shortly after each other (PETX.nameIn s) she wears a wreath of flowers and has a name (PET_NAMES; c.named)
   · a drawing: pet one near the Evacuation Rover and a second child's drawing hangs on its dashboard, of a cow, signed with the name of the player's own soldier
     (e.cowNote on the rover; petNote shows it large for a moment)
   · the choir: three different grazers petted shortly after each other line up and sing Hot Cross Buns (traditional), each her own note (mode 'sing')
   · the calf: Blaar and Endgame, the bull (the first two names: PET_PAIR), petted shortly after each other slip away into the dark (a place you cannot see) and come back with a calf (mode 'love', then 'home'); the calf (c.calf) trips over
     now and then and can never be hurt; any click on it pets it; it keeps guard round the squad, scouts, fetches and drags its fallen soldier to a Medic (calfLife)
   · the conga: a soldier on the march with two or more pets is followed in a line (c.conga)
   · asleep: he has stood still for a long time: she lies down, her head on his boot, and snores (mode 'sleep')
   · a present: now and then she brings a moonflower back from the pasture and lays it before him (mode 'gift', petState().gifts)
   · on guard: she hears the Brood coming before you see it: she barks at it like a dog, turning along with it (c.watch, c.barkAt)
   · room: grazers never stand in each other (cowSpace: every body is three circles along its length)
   · Endgame the bull scrapes and snorts at the Brood, kicks at what comes near and charges whatever attacks a grazer (bullLife); the calf is white and called Pepper
   No speech bubbles over any of them (Von, Dec 2026): you hear and see them; only the soldier speaks.
   All state sits in G.petS and on the grazers, so it is saved with the game. Drawing: the 2D part below, 3D in v3PetTricks (33a-view3d-units.js). */
const PETX = { nameIn:60, choirIn:75, choirNear:10, beat:0.5, loveIn:90, loveNear:16, lovePend:9, loveTime:12, homeMax:120, calfSize:0.56, calfTrip:[9,22],
  gap:1.9, marchT:1, sleepAfter:45, sleep:90, gift:0.4, giftLast:90, giftMax:8, hear:12, hearAgain:45, alarmEvery:14, alarm:4.2, barkGap:[0.34,0.7], yapNear:7, calfBed:0.85, calfFar:[4.5,7], calfClear:3, calfVisit:60, calfNapEach:3, calfNap:30,
  stall:0.8, stallRest:[2.5,4.5], calfRun:3.2, calfLook:7, calfBack:5, scoutFar:13, scoutEvery:10, scoutMax:60, calfMedic:18, calfDrag:2.2, calfRope:0.85,
  bullHp:4, bullSoft:0.4, bullMan:0.5, bullHome:8, bullAnger:4, bullLook:6, bullTurn:4, bullHerd:12, bullRun:5.2, bullRam:45, bullKick:25, bullDaze:1.1, bullLet:6, ramEvery:3, pawEvery:0.85, kickEvery:0.8, noteNear:5,
  calfBark:10, calfHuff:[2.4,3.4], calfFlee:4, calfShy:1, nadeRoom:0.8 };
const PET_NAMES = ['Blaar','Bella','Clover','Daisy','Stella','Rosie','Buttercup','Mabel'];   /* handed out in this order, one per cow */
const BULL_NAMES = ['Endgame','Bruno','Hector','Hannibal','Samson'];   /* and these to the bulls */
const PET_PAIR = ['Blaar','Endgame'];   /* mother and father of the calf; the second is a bull: bigger, heavier horns, a ring in his nose, a deeper voice */
const CALF_NAME = 'Pepper';   /* the calf: white */
const isBull=c=>!!c.bull||!!c.named&&c.named===PET_PAIR[1];   /* (the name: a save from before every herd had a bull) */
/* every herd has a bull from the start: black, 4 × the health (startMission, 04-game-state.js, and The Graft) */
function makeBull(c){ if(!c||c.bullHp) return c; c.bull=true; c.bullHp=true; c.sprite='grazerbull'; c.maxHp*=PETX.bullHp; c.hp*=PETX.bullHp; return c; }
const isCow=c=>isGrazer(c)&&!c.calf;
const petState=()=>G.petS||(G.petS={ recent:[], gifts:[], love:null, choir:null, names:0, alarmAt:0 });
const petSide=c=>c.face<0?-Math.PI/2:Math.PI/2;
const petsOf=u=>G.ents.filter(c=>isCow(c)&&c.pet&&c.pet.by===u);
const petBusy=c=>!!c.pet&&['love','home','sing','fetch','gift'].includes(c.pet.mode);

/* the pair on its way to the dark, there, and back again until they stand by their soldier: nothing harms, targets or startles them (Dec 2026), or the Brood
   you cannot see would spoil it. Read from the mode, so it can never stick to them; used in damage, findTarget, validTarget (08-combat.js) and wildThink (09) */
const petSafe=c=>isCow(c)&&!!c.pet&&(c.pet.mode==='love'||c.pet.mode==='home');

/* ---------- counting: called when a stroke begins (petThink) and when you click her again while it goes on (petOrder); short = he did it by himself ---------- */
/* the soldier says the name out loud when he gives it (Von picked the lines, Dec 2026): Blaar has her own line, the other cows, the other bulls and Pepper
   go round their lines (kept in the browser, so the next mission goes on where this one stopped); Pepper's very first time is always the first line.
   {n} = the name. An English voice reads "Blaar" wrong, so it gets the spelling in SAY_AS. Spoken by nameSay (22-squad-life.js) */
const NAME_LINES={ Blaar:["Good girl. I'll call you {n}."],
  cow:["I'm gonna call you {n}.","You need a name. How about... {n}?","{n}. Yeah... that suits you."],
  bull:["I'm gonna call you {n}.","Easy, big guy. I'll call you {n}.","Look at those horns. {n} it is."],
  calf:["White as salt... so I'll call you {n}.","Hey, little one. I'm gonna call you {n}.","Aww, look at you! Hello, {n}."] };
const SAY_AS={ Blaar:'Blahr' };
function nameSpeech(u,name,bull){ if(!u||u.dead) return; if(name==='Endgame'){ nameSay(u,'Look at the size of you... ENDGAME.',[['Look at the size of you.'],['Endgame.',true]]); return; }
  const k=NAME_LINES[name]?name:name===CALF_NAME?'calf':bull?'bull':'cow', L=NAME_LINES[k], said=store.get('hc-name-lines',{}), i=said[k]||0; said[k]=i+1; store.set('hc-name-lines',said);
  nameSay(u,L[i%L.length].replace('{n}',name),[[L[i%L.length].replace('{n}',SAY_AS[name]||name)]]); }
/* a grazer, and the calf, is his from the very first stroke (Dec 2026): also when the stroking is cut short (the Brood in sight, a hit, a new order), and no longer on loan
   for a flare (petFetch), or it would go on listening to whoever petted its parents, and to nobody once they are dead */
function petBind(u,c){ const fresh=!c.pet; if(fresh) c.pet={}; c.pet.by=u; delete c.pet.loan; if(fresh||c.calf&&c.pet.mode!=='fetch') petTo(c,'romp'); }
/* the name she gets. When Blaar or Endgame has died before there was a calf, the next one of that kind you name takes over the name (Dec 2026), so you can still get one */
function petNewName(S,bull){ const name=PET_PAIR[bull?1:0]; if((bull?S.bulls:S.names)>0&&!G.ents.some(e=>isGrazer(e)&&(e.calf||e.named===name))) return name;
  return bull?BULL_NAMES[(S.bulls=(S.bulls||0)+1)-1]||'Endgame':PET_NAMES[S.names++%PET_NAMES.length]; }
function petCounted(u,c,short){ const S=petState(), T=G.time;
  const site=G.ents.find(e=>!e.dead&&e.site==='evac'&&!e.cowNote&&dist(e,c)<PETX.noteNear*TILE); if(site){ site.cowNote=true; petNote(); }
  if(c.calf){ if(c.act&&c.act.k==='steal'&&c.loot) c.act.back=true;   /* caught: the wrench goes back (09d-pepper.js) */ if(!short){ petBind(u,c); c.visit=null; c.nap=0; c.visitAt=T+PETX.calfVisit; if(!c.met){ c.met=true; nameSpeech(u,CALF_NAME); } } SFX.play('calfMoo',c.x,c.y); return; } if(short) return; petBind(u,c);
  c.petTimes=(c.petTimes||[]).filter(t=>T-t<PETX.nameIn); c.petTimes.push(T);
  if(!c.named&&c.petTimes.length>=3){ c.named=petNewName(S,isBull(c)); nameSpeech(u,c.named,isBull(c));
    for(let i=0;i<14;i++) G.fx.push({k:'spark',x:c.x+rand(-10,10),y:c.y-rand(8,26),vx:rand(-40,40),vy:rand(-70,-10),t:0.9,max:0.9,col:pick(['#ffe27a','#ff9ac0','#ffffff','#b9a6ff'])}); }
  S.recent=S.recent.filter(r=>r.c!==c&&!r.c.dead&&T-r.t<Math.max(PETX.choirIn,PETX.loveIn)); S.recent.push({ c, t:T });
  const near=S.recent.filter(r=>!r.sung&&T-r.t<PETX.choirIn&&dist(r.c,c)<PETX.choirNear*TILE);
  if(near.length>=3&&!S.choir&&!(S.love&&S.love.step!=='pend')){ S.choir={ cows:near.slice(-3).map(r=>r.c), step:'pend', t:0 }; for(const r of S.recent) r.sung=true; }
  const pi=PET_PAIR.indexOf(c.named), mate=pi>=0&&S.recent.find(r=>r.c.named===PET_PAIR[1-pi]&&T-r.t<PETX.loveIn&&dist(r.c,c)<PETX.loveNear*TILE&&!r.c.mum&&!c.mum);
  if(mate&&!S.love&&!G.ents.some(e=>e.calf)) S.love={ a:pi?mate.c:c, b:pi?c:mate.c, step:'pend', t:0, tries:0 }; }

/* ---------- every tick (update, after separate) ---------- */
function petTricksTick(dt){ if(!G) return; const cows=G.ents.filter(isGrazer); if(!cows.length) return; cowSpace(cows,dt); if(!G.petS&&!cows.some(c=>c.pet)) return; const S=petState();
  const bys=new Set(); for(const c of cows) if(c.pet&&c.pet.by) bys.add(c.pet.by);
  for(const u of bys){ u.marchT=u.moving&&!u.target?(u.marchT||0)+dt:Math.max(0,Math.min(u.marchT||0,PETX.marchT+0.6)-dt);   /* his trail, for the conga */
    const t=u.petTrail||(u.petTrail=[]), l=t[t.length-1]; if(!l||Math.hypot(l[0]-u.x,l[1]-u.y)>10){ t.push([Math.round(u.x),Math.round(u.y)]); if(t.length>120) t.shift(); }
    const ps=cows.filter(c=>isCow(c)&&c.pet&&c.pet.by===u&&!petBusy(c)&&!(c.fleeT>0)&&!(c.petT>0)), go=u.marchT>PETX.marchT&&ps.length>=2; if(go){ ps.sort((a,b)=>(a.conga||99)-(b.conga||99)||dist(a,u)-dist(b,u)); for(let i=0;i+1<ps.length;i++) if(dist(ps[i+1],u)<dist(ps[i],u)-0.3*TILE){ const q=ps[i]; ps[i]=ps[i+1]; ps[i+1]=q; i++; } }   /* whoever is nearer goes first: nobody has to squeeze past */
    ps.forEach((c,i)=>{ c.conga=go?i+1:0; }); }
  for(const g of S.gifts) g.t-=dt; S.gifts=S.gifts.filter(g=>g.t>0);
  choirTick(S,dt); loveTick(S,dt); watchTick(S,cows,dt); }

/* ---------- room: three circles along each body (tiles from her middle, radius), as she stands: in 2D her picture always lies sideways ---------- */
const COW_BODY={ v3:[[-0.34,0.42],[0.22,0.42],[0.8,0.27]], d2:[[-0.46,0.36],[0,0.36],[0.46,0.36]] };
function cowHd(c){ return V3.on?(c.hdg??petSide(c)):petSide(c); }
const bullRam=c=>!!c.guard&&c.guard.step==='charge';   /* nothing stops him: who stands in his way steps aside */
const cowFixed=c=>c.petT>0||c.callT>0||c.begging||c.sleep||!!(c.pet&&c.pet.mode==='sing'&&c.pet.at);
/* blocked (Dec 2026): no free way to her soldier (barricades all round him) or somebody in her way. A pet or a calf never trots on the spot: at the end of
   what she can reach she stands still and looks at him; hurrying for PETX.stall s without getting anywhere she gives up and waits PETX.stallRest s (c.restT) */
const petBossOf=c=>c.calf?calfBoss(c):c.pet&&c.pet.by&&!c.pet.by.dead?c.pet.by:null;
function petHalt(c){ const u=petBossOf(c); petStand(c); c.moving0=false; if(u&&!u.aboard&&!u.hidden) c.lookHd=petHead(c,u); }
function petBlocked(c,dt){ const p=c.pet, f=p&&p.mode==='fetch'?p.flare:null;
  if(c.guard||c.drag||c.conga>0||c.sleep||c.petT>0||c.callT>0||c.fleeT>0||p&&p.mode==='sing'||f&&p.step==='go'&&f.fly<=0||!c.hop&&!(c.moving&&c.speedMul>1.3)){ c.stall=null; return; }   /* (she hops on purpose while he swings his arm) */
  const S=c.stall; if(!S||Math.hypot(c.x-S.x,c.y-S.y)>0.35*TILE){ c.stall={ x:c.x, y:c.y, t:0, end:0 }; return; }
  S.t+=dt; S.end=c.moving?0:S.end+dt; if(S.end>0.12){ petHalt(c); }   /* the way ends here */
  if(S.t<=PETX.stall) return; c.stall=null; petHalt(c); if(f){ p.t2=1e9; return; }   /* the flare stays where it is */
  c.restT=rand(...PETX.stallRest); c.go=false; if(c.visit){ c.visit=null; c.visitAt=Math.max(c.visitAt||0,G.time+20); } if(p) p.go=null; }
function petRest(c,dt){ if(!(c.restT>0)) return false; const u=petBossOf(c); if(!u||c.fleeT>0||c.petT>0||c.callT>0||u.downed||c.pet&&c.pet.mode==='fetch'||c.calf&&calfHot(c.x,c.y)){ c.restT=0; return false; } c.restT-=dt; petHalt(c); return true; }
function cowSpace(cows,dt){
  for(const c of cows){ if(c.lookHd!=null) c.hdg=c.lookHd; else if(c.moving&&c.path&&c.path[c.pi]){ const w=c.path[c.pi]; if(Math.hypot(w.x-c.x,w.y-c.y)>3) c.hdg=Math.atan2(w.x-c.x,w.y-c.y); } else if(c.hdg==null) c.hdg=petSide(c); }
  const B=V3.on?COW_BODY.v3:COW_BODY.d2;
  for(let i=0;i<cows.length;i++) for(let j=i+1;j<cows.length;j++){ const a=cows[i], b=cows[j]; if(Math.abs(a.x-b.x)>2.8*TILE||Math.abs(a.y-b.y)>2.8*TILE) continue;
    const ha=cowHd(a), hb=cowHd(b), ka=(a.calf?PETX.calfSize:1)*TILE, kb=(b.calf?PETX.calfSize:1)*TILE; let deep=0, nx=0, ny=0;
    for(const [oa,ra] of B) for(const [ob,rb] of B){ const dx=b.x+Math.sin(hb)*ob*kb-a.x-Math.sin(ha)*oa*ka, dy=b.y+Math.cos(hb)*ob*kb-a.y-Math.cos(ha)*oa*ka, d=Math.hypot(dx,dy), o=ra*ka+rb*kb-d; if(o>0){ deep=Math.max(deep,o); if(d>0.5){ nx+=dx/d*o; ny+=dy/d*o; } } }
    if(deep<=0.5) continue; { const cx=b.x-a.x, cy=b.y-a.y, cd=Math.hypot(cx,cy); if(cd>1){ nx+=cx/cd*deep*0.5; ny+=cy/cd*deep*0.5; } let n=Math.hypot(nx,ny); if(n<0.3*deep){ const q=((a.id*7919+b.id*104729)%628)/100; nx=Math.cos(q); ny=Math.sin(q); n=1; } nx/=n; ny/=n; { const R=bullRam(a)?a:bullRam(b)?b:null; if(R){ const o=R===a?b:a, h=R.hdg, q=(Math.cos(h)*(o.x-R.x)-Math.sin(h)*(o.y-R.y)>=0?1:-1)*(R===a?1:-1); nx=Math.cos(h)*q; ny=-Math.sin(h)*q; } }   /* all touching parts together decide which way they part */
      for(const [c,o] of [[a,b],[b,a]]) if(deep>3&&c.moving&&!bullRam(c)&&!(c.fleeT>0)&&(c.pet?c.pet.go:c.order)&&Math.sin(c.hdg)*(o.x-c.x)+Math.cos(c.hdg)*(o.y-c.y)>0){ c.blockT=(c.blockT||0)+dt; if(c.blockT>0.4){ c.blockT=0; c.path=null; } } }   /* another one stands in her way: she stops instead of squeezing through */
    const fa=cowFixed(a)||bullRam(a), fb=cowFixed(b)||bullRam(b), s=Math.min(deep,Math.max(1,deep*0.45)*Math.min(2,dt*30)), wa=fa===fb?0.5:fa?0:1, wb=1-wa;
    for(const [c,w,k] of [[a,wa,-1],[b,wb,1]]){ if(!w) continue; const p=c.calf?1:w; moveBy(c,nx*s*p*k,ny*s*p*k); if(!c.moving&&!cowFixed(c)){ c.lookHd=c.hdg; c.moving=s*p>0.25; } } }   /* a step aside, still looking where she looked */
  for(const c of cows) if(!c.moving&&c.lookHd==null) c.lookHd=c.hdg; }
/* is (x,y) free for her: no other grazer there or on the way there */
function cowFree(c,x,y,r=1.9){ return !G.ents.some(o=>o!==c&&isGrazer(o)&&(Math.hypot(o.x-x,o.y-y)<r*TILE||(o.moving&&o.goal&&Math.hypot(o.goal.x-x,o.goal.y-y)<r*TILE))); }

/* ---------- the pasture: away from him and from the whole squad, where you can still see her if possible ---------- */
function petPasture(c,by){ const men=G.ents.filter(e=>e.kind==='unit'&&!e.dead&&e.faction==='corps'), W=G.map.w;
  for(const [r0,r1,sq] of [[PET.pastNear,PET.pastFar,PET.pastSquad],[PET.pastNear*0.7,PET.pastFar,PET.pastSquad*0.75],[2,PET.pastNear,1.6]]) for(const seen of [true,false]) for(let i=0;i<14;i++){
    const a=rand(0,Math.PI*2), r=rand(r0,r1)*TILE, x=by.x+Math.cos(a)*r, y=by.y+Math.sin(a)*r;
    if(!walkableP(x,y)||(seen&&!G.vis[Math.floor(y/TILE)*W+Math.floor(x/TILE)])||men.some(m=>Math.hypot(m.x-x,m.y-y)<sq*TILE)||!cowFree(c,x,y,2.2)) continue;
    const p=findPath(c.x,c.y,x,y); if(!p||!p.length) continue; let L=0, q=c; for(const w of p){ L+=Math.hypot(w.x-q.x,w.y-q.y); q=w; } if(L>(r1+7)*TILE) continue; return { x, y }; }
  return null; }
const petCrowded=c=>G.ents.some(m=>m.kind==='unit'&&!m.dead&&m.faction==='corps'&&dist(m,c)<PET.pastSquad*0.7*TILE);

/* ---------- the conga: behind him on his own trail, each PETX.gap tiles further back ---------- */
function petConga(c,by,p,dt){ const t=by.petTrail||[], want=c.conga*PETX.gap*TILE; let L=0, q=[by.x,by.y], to=null;
  for(let i=t.length-1;i>=0;i--){ const d=Math.hypot(t[i][0]-q[0],t[i][1]-q[1]); if(L+d>=want){ const k=(want-L)/d; to={ x:q[0]+(t[i][0]-q[0])*k, y:q[1]+(t[i][1]-q[1])*k }; break; } L+=d; q=t[i]; }
  c.hop=true; if(!to||!walkableP(to.x,to.y)) to=to?{ x:q[0], y:q[1] }:t.length?{ x:t[0][0], y:t[0][1] }:{ x:by.x, y:by.y }; const d=Math.hypot(to.x-c.x,to.y-c.y);
  c.speedMul=Math.max(1,speedOf(by)*(d>1.5*TILE?1.5:d>0.4*TILE?1.15:0.95)/c.def.speed); if(d>5){ c.stuckT=0; if(lineClear(c.x,c.y,to.x,to.y)){ const k=Math.min(1,speedOf(c)*dt/d); moveBy(c,(to.x-c.x)*k,(to.y-c.y)*k); c.path=[to]; c.pi=0; c.goal=null; c.moving=true; if(Math.abs(to.x-c.x)>2) c.face=to.x>c.x?1:-1; } else goTo(c,to.x,to.y,dt,0.25); } p.go=null; p.behind=true; return true; }

/* ---------- asleep beside him ---------- */
function petSleepTick(c,by,p,dt){ if(by.moving||(by.target&&!by.target.dead)||by.downed){ petTo(c,'romp'); return true; }
  if(!p.at){ p.t2+=dt; if(p.t2>10){ petTo(c,'romp'); return true; }
    if(!p.spot){ const f0=c.x>by.x?-1:1; const qs=[[f0,0.1],[-f0,0.1],[f0*0.8,0.8],[-f0*0.8,0.8],[f0*0.8,-0.8],[-f0*0.8,-0.8]].map(([a,b])=>({ x:by.x-a*1.2*TILE, y:by.y+b*1.2*TILE, f:a<0?-1:1 })).filter(q=>walkableP(q.x,q.y)&&!G.flareList.some(f=>flareLit(f)&&Math.hypot(f.x-q.x,f.y-q.y)<TILE));
      p.spot=qs.find(q=>cowFree(c,q.x,q.y,1.5))||qs.find(q=>!G.ents.some(o=>o!==c&&isGrazer(o)&&cowFixed(o)&&Math.hypot(o.x-q.x,o.y-q.y)<1.3*TILE)); if(!p.spot){ petTo(c,'graze'); p.left=15; return true; } }   /* a free side of him; else one where somebody only stands about (she makes way: cowSpace) */
    const r=Math.hypot(c.x-p.spot.x,c.y-p.spot.y); c.hop=false; c.speedMul=1.3; if(r>5&&!(r<0.5*TILE&&(p.stuck=(p.stuck||0)+dt)>1)){ goTo(c,p.spot.x,p.spot.y,dt,0.4); return true; }
    petStand(c); p.at=true; p.t=0; p.snore=3; c.face=p.spot.f; }
  c.sleep=true; c.lookHd=petHead(c,by); p.t+=dt; p.snore-=dt; if(p.snore<=0){ p.snore=rand(3.4,4.4); if(isVisible(c)) SFX.play('cowSnore',c.x,c.y); } if(p.t>PETX.sleep){ p.still=0; petTo(c,'romp'); }
  return true; }

/* ---------- a moonflower from the pasture ---------- */
function petGiftTick(c,by,p,dt){ p.t2+=dt; const d=dist(c,by); p.flower=true; if(p.t2>16){ p.flower=false; petTo(c,'romp'); return true; }
  if(p.t<=0&&(d>PET.lay*TILE||by.moving)){ petRun(c,by,d); c.hop=d>2*TILE; if(d>PET.lay*TILE) goTo(c,by.x,by.y,dt,0.4); else petStand(c); return true; }
  if(p.t<=0) petStand(c); p.t+=dt; c.hop=false; c.bow=true; c.lookHd=petHead(c,by); if(petIdle(by)) by.glance={ hd:petHead(by,c), t:G.time+1.2 };
  if(p.t>=0.6){ const a=petHead(by,c), k=d*0.5, S=petState(); p.flower=false; S.gifts.push({ x:by.x+Math.sin(a)*k, y:by.y+Math.cos(a)*k, t:PETX.giftLast, k:c.id%3 }); if(S.gifts.length>PETX.giftMax) S.gifts.shift(); petTo(c,'beg'); }
  return true; }

/* ---------- the choir: Hot Cross Buns (traditional): mi re do, mi re do, do do do do re re re re, mi re do; [who (0 = do, 1 = re, 2 = mi), beats] ---------- */
const CHOIR=[[2,1],[1,1],[0,2],[2,1],[1,1],[0,2],[0,.5],[0,.5],[0,.5],[0,.5],[1,.5],[1,.5],[1,.5],[1,.5],[2,1],[1,1],[0,2]];
function choirTick(S,dt){ const K=S.choir; if(!K) return; const cs=K.cows; K.t+=dt;
  if(cs.some(c=>!isCow(c)||!c.pet||c.fleeT>0)&&K.step!=='pend'||cs.some(c=>c.dead)||K.t>40){ for(const c of cs){ c.choirOn=false; if(isCow(c)&&c.pet&&c.pet.mode==='sing') petTo(c,'romp'); } S.choir=null; return; }
  if(K.step==='pend'){ if(cs.some(c=>!c.pet||c.petT>0||c.callT>0||c.watch)) return; const b=cs[2]; let best=null;   /* a row three abreast, facing you */
    for(let r=0;r<6&&!best;r++) for(let i=0;i<12;i++){ const a=i/12*6.283, x=b.x+Math.cos(a)*r*TILE, y=b.y+Math.sin(a)*r*TILE, gap=petRow()*TILE; if([-1.6,-1,0,1,1.6].every(q=>walkableP(x+q*gap,y)&&walkableP(x+q*gap,y+TILE))&&!G.ents.some(m=>m.kind==='unit'&&!m.dead&&m.faction==='corps'&&Math.abs(m.x-x)<2.6*TILE&&Math.abs(m.y-y)<1.3*TILE)){ best={ x, y }; break; } }
    if(!best){ S.choir=null; return; } cs.sort((p,q)=>p.x-q.x); cs.forEach((c,i)=>{ petTo(c,'sing'); c.pet.spot={ x:best.x+(i-1)*petRow()*TILE, y:best.y }; }); K.step='go'; K.t=0; return; }
  if(K.step==='go'){ if(cs.every(c=>c.pet.at)||K.t>7){ K.step='sing'; K.t=-0.7; K.i=0; K.next=0; for(const c of cs){ petStand(c); c.pet.at=true; c.choirOn=true; } } return; }
  if(K.t>=K.next){ if(K.i<CHOIR.length){ const [w,b]=CHOIR[K.i++], c=cs[w]; c.singUntil=G.time+b*PETX.beat*0.85; SFX.play(['cowDo','cowRe','cowMi'][w]+(b<1?'S':b>1?'L':''),c.x,c.y); K.next+=b*PETX.beat; }
    else if(!K.end){ K.end=true; K.next+=0.35; for(const c of cs){ c.singUntil=G.time+1.6; } ['cowDoL','cowMiL'].forEach(n=>SFX.play(n,cs[0].x,cs[0].y)); K.next+=1.6; }
    else { for(const c of cs){ c.choirOn=false; petTo(c,'romp'); c.pet.jig=1.6; } S.choir=null; } } }
const petRow=()=>V3.on?1.15:1.65;   /* tiles between singers: side by side in 3D; in 2D their pictures lie sideways */
function petSingTick(c,p,dt){ if(!petState().choir){ c.choirOn=false; petTo(c,'romp'); return true; }
  if(!p.at){ const r=Math.hypot(c.x-p.spot.x,c.y-p.spot.y); if(r<1.6*TILE&&r>3){ const k=Math.min(1,c.def.speed*1.6*dt/r); c.hop=false; c.path=null; c.lookHd=0; moveBy(c,(p.spot.x-c.x)*k,(p.spot.y-c.y)*k); c.moving=true; if((p.stuck=(p.stuck||0)+dt)<3) return true; }   /* the last bit: already facing you, stepping sideways into the row */
    else if(r>3){ c.speedMul=PET.hop; c.hop=true; goTo(c,p.spot.x,p.spot.y,dt,0.4); return true; } petStand(c); p.at=true; }
  c.lookHd=0; return true; }

/* ---------- the calf ---------- */
/* the nearest place you cannot see, some way off, with no Brood about: flood over the open tiles from where she stands */
function petDark(c){ const m=G.map, W=m.w, s=Math.floor(c.y/TILE)*W+Math.floor(c.x/TILE), D=new Int16Array(W*m.h).fill(-1), Q=[s]; D[s]=0; const foes=G.ents.filter(e=>!e.dead&&e.faction==='swarm');
  for(let h=0;h<Q.length;h++){ const k=Q[h], x=k%W, y=k/W|0; if(D[k]>45) break;
    if(D[k]>=5){ let dark=true; for(let j=-1;j<=1&&dark;j++) for(let i=-1;i<=1;i++){ const X=x+i,Y=y+j; if(X<0||Y<0||X>=W||Y>=m.h||G.vis[Y*W+X]){ dark=false; break; } } if(dark&&!foes.some(f=>Math.hypot(f.x/TILE-x,f.y/TILE-y)<9)) return { x:(x+.5)*TILE, y:(y+.5)*TILE }; }
    for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+i, Y=y+j, n=Y*W+X; if(X<0||Y<0||X>=W||Y>=m.h||D[n]>=0||!walkableT(X,Y)) continue; D[n]=D[k]+1; Q.push(n); } }
  return null; }
function loveTick(S,dt){ const L=S.love; if(!L) return; const {a,b}=L, two=[a,b]; L.t+=dt;
  const end=()=>{ for(const c of two) if(isCow(c)&&c.pet&&c.pet.mode==='love') petTo(c,'home'); S.love=null; };   /* whoever is still out there walks home first, safe all the way (petSafe) */
  if(two.some(c=>!isCow(c)||(!c.pet&&L.step!=='pend'))){ end(); return; }
  if(L.step==='pend'){ if(L.t<PETX.lovePend||S.choir||two.some(c=>!c.pet||c.petT>0||c.callT>0||petBusy(c)||c.fleeT>0||c.watch)){ if(L.t>120) S.love=null; return; }
    const q=petDark(a); if(!q){ L.t=0; if(++L.tries>6) S.love=null; return; } L.x=q.x; L.y=q.y; L.step='go'; L.t=0; for(const c of two) petTo(c,'love'); petMoo(a,0.5); return; }
  if(two.some(c=>c.fleeT>0||c.pet.mode!=='love')&&L.step!=='back'){ for(const c of two) if(c.pet.mode==='love') petTo(c,'home'); L.step='pend'; L.t=0; if(++L.tries>6) S.love=null; return; }   /* startled, or petted on the way: they try again a little later */
  if(L.step==='go'){ if(two.every(c=>Math.hypot(c.x-L.x,c.y-L.y)<1.9*TILE)){ L.step='wait'; L.t=0; } else if(L.t>70) end(); return; }
  if(L.step==='wait'){ if(two.some(c=>G.vis[Math.floor(c.y/TILE)*G.map.w+Math.floor(c.x/TILE)])){ const q=++L.tries>6?null:petDark(a); if(!q){ end(); return; } L.x=q.x; L.y=q.y; L.step='go'; L.t=0; return; }   /* no peeking: off to another place */
    if(L.t<PETX.loveTime) return; const k=makeUnit('grazer','wild',(a.x+b.x)/2,(a.y+b.y)/2); if(!walkableP(k.x,k.y)){ k.x=a.x; k.y=a.y; }
    Object.assign(k,{ calf:true, named:CALF_NAME, sprite:'grazerwhite', mum:a, dad:b, r:5, tripAt:G.time+6 }); a.mum=b.mum=true; L.calf=k; L.step='back'; L.t=0; for(const c of two) petTo(c,'home'); return; }
  if(L.step==='back'){ if(two.every(c=>c.pet&&c.pet.mode!=='home')||L.t>60){ if(L.calf&&isVisible(L.calf)) SFX.play('calfMoo',L.calf.x,L.calf.y); end(); } } }
function petLoveTick(c,by,p,dt){ const L=petState().love; if(!L&&p.mode!=='home'){ petTo(c,'home'); return true; }
  if(p.mode==='home'){ const d=dist(c,by); p.t2+=dt; if(d<2.6*TILE||p.t2>PETX.homeMax){ petTo(c,'romp'); return true; } c.hop=true; c.speedMul=PET.hop*(L&&c===L.a?0.85:1); goTo(c,by.x,by.y,dt,0.5); return true; }   /* the mother a little slower: the calf has short legs */
  const o=c===L.a?-0.7:0.7, x=L.x+o*TILE, tx=walkableP(x,L.y)?x:L.x; if(Math.hypot(c.x-tx,c.y-L.y)>8&&!(Math.hypot(c.x-L.x,c.y-L.y)<1.6*TILE&&(p.stuck=(p.stuck||0)+dt)>1.5)){ c.hop=true; c.speedMul=PET.hop*1.1; goTo(c,tx,L.y,dt,0.5); } else petStand(c);
  return true; }
/* ---------- the calf's whole life (calfLife, called from petLife): a little guard dog round the squad ----------
   Its soldier (calfBoss) is whoever petted it itself, else the one who petted its mother or father. First thing that applies:
   1 rescue   he is down and nobody is patching him up: it drags him to the nearest Medic (calfRescue)
   2 fetch    the flare he threw (petFetch, 09b-pets.js); it takes turns with the grown ones
   0 fright   in reach of a hive's acid blood, or where a grenade is about to land: it runs to its soldier (calfFlee); only a rescue comes before it
   3 scout    the Brood is near: it goes and has a look, barks at it, and runs back barking when it comes too close (calfScout)
   4 visit    once a minute, when he has nothing to do, it comes to him for a stroke; after every third visit it naps at his foot
   5 roam     otherwise it wanders round the squad, at some distance, and now and then past its mother; with no soldier it stays with her */
function calfBoss(c){ const live=u=>u&&!u.dead?u:null, own=c.pet&&!c.pet.loan&&live(c.pet.by); if(own) return own;
  for(const m of [c.mum,c.dad]) if(isCow(m)&&m.pet&&live(m.pet.by)) return m.pet.by; return null; }
function calfRun(c,x,y,k,dt,rep){ c.hop=k>1.5; c.speedMul=k; c.sleep=false; return goTo(c,x,y,dt,rep||0.4); }
function calfYapNow(c){ c.barkAt=G.time; SFX.play('calfYap',c.x,c.y); }
/* its voice at the Brood: PETX.calfBark s of barking, then a few seconds of snorting and scraping like its father, only small and silly, then barking again.
   Returns true while it snorts. c.vox = { t: barked so far, huff: snorting left, at: last used }. It never snorts while it runs. */
const calfHuffs=c=>!!c.vox&&c.vox.huff>0&&G.time-c.vox.at<0.2;
function calfVoice(c,dt){ let V=c.vox; if(!V||G.time-V.at>3) V=c.vox={ t:0, huff:0, next:0, n:0, at:0 }; V.at=G.time;
  if(c.moving){ V.huff=0; V.t+=dt; return false; }
  if(V.huff>0){ if((V.huff-=dt)<=0){ V.huff=0; V.t=0; return false; }
    if((V.next-=dt)<=0){ V.n++; V.next=0.5; const f=c.face<0?-1:1;
      if(V.n%2){ c.snortAt=G.time; SFX.play('calfSnort',c.x,c.y); bullDust(c.x+f*13,c.y-4,f*16,3,2,'#e2ded6'); }
      else { c.pawAt=G.time; bullDust(c.x+f*5,c.y+3,-f*14,-6,2); } }
    return true; }
  if((V.t+=dt)>=PETX.calfBark){ V.huff=rand(...PETX.calfHuff); V.next=0.25; V.n=0; return true; } return false; }
/* where it does not want to be: within the acid zone of a hive (HIVE_ACID, as for a soldier) or in the circle of a grenade still in the air; m = tiles more */
function calfHot(x,y,m=0){ const q={ x, y, r:0 }; return G.ents.some(h=>h.type==='hive'&&hiveAcidOn(h)&&gapTo(q,h)<(HIVE_ACID.zone+m)*TILE)
  ||G.shots.some(s=>s.k==='grenade'&&!s.done&&s.t<s.dur&&Math.hypot(s.tx-x,s.ty-y)<s.splash+(PETX.nadeRoom+m)*TILE); }
/* 0: off to its soldier u. Does he stand in it himself (or right next to it), or is there no way to him, then to the nearest safe place by him, and it waits there. On the run it slips past everybody (ghostT). c.dread = { spot, shut } */
function calfSafe(c,u){ const L=[]; for(const r of [1.5,2.5,3.5,5,6.5]) for(let i=0;i<12;i++){ const a=i*Math.PI/6, x=u.x+Math.cos(a)*r*TILE, y=u.y+Math.sin(a)*r*TILE; if(walkableP(x,y)&&!calfHot(x,y,0.5)) L.push({ x, y, k:Math.hypot(x-c.x,y-c.y)+r*TILE*0.7 }); }
  L.sort((a,b)=>a.k-b.k); for(const q of L.slice(0,8)){ const p=findPath(c.x,c.y,q.x,q.y), e=p&&p[p.length-1]; if(e&&Math.hypot(e.x-q.x,e.y-q.y)<TILE) return { x:q.x, y:q.y }; } return null; }
function calfFlee(c,u,dt){ let F=c.dread; if(!u||u.downed){ c.dread=null; return false; }
  if(!F){ if(!calfHot(c.x,c.y)) return false; F=c.dread={ spot:null, shut:0 }; petDropFlare(c); if(c.pet&&c.pet.loan) c.pet=null; if(u.order&&u.order.type==='pet'&&u.order.target===c) petDone(u);
    c.petT=c.callT=0; c.restT=0; c.tumble=0; c.scout=c.watch=c.visit=c.bed=null; c.nap=0; c.go=false; petStand(c); calfYapNow(c); }
  c.bow=false; const d=dist(c,u), shy=calfHot(u.x,u.y,PETX.calfShy), run=(x,y)=>{ c.watch=null; c.lookHd=null; c.ghostT=0.1; return calfRun(c,x,y,PETX.calfFlee,dt,0.25); };
  if(!shy&&!(F.shut>G.time)){ F.spot=null; if(d>1.7*TILE||calfHot(c.x,c.y)){ if(run(u.x,u.y)&&d>1.7*TILE) F.shut=G.time+4; return true; } }
  else { if(!F.spot||Math.hypot(F.spot.x-u.x,F.spot.y-u.y)>8*TILE||calfHot(F.spot.x,F.spot.y,0.2)) F.spot=calfSafe(c,u);
    if(!F.spot){ run(u.x,u.y); return true; } if(Math.hypot(c.x-F.spot.x,c.y-F.spot.y)>8){ if(run(F.spot.x,F.spot.y)&&Math.hypot(c.x-F.spot.x,c.y-F.spot.y)>0.5*TILE) F.spot=null; return true; } }
  const f=calfFoe(c,u); petStand(c); c.moving0=false;
  if(shy){ calfFace(c,f||u); c.watch=f?{ t:1, hd:c.lookHd, foe:f, mine:true }:null; if(f&&!calfVoice(c,dt)&&(F.next=(F.next||0)-dt)<=0){ F.next=rand(1.2,2.2); calfYapNow(c); } return true; }   /* it waits for him at a safe distance */
  c.dread=null; if(f) c.scout={ foe:f, step:'guard', t:0, next:0.6, look:0.5, b:0 }; return false; }   /* beside him: on guard there */
function calfFace(c,o){ c.lookHd=petHead(c,o); if(Math.abs(o.x-c.x)>3) c.face=o.x>c.x?1:-1; }
/* 1: take hold of him, walk backwards to the Medic, and let go within the Medic's reach or as soon as somebody is at work on him */
function calfRescue(c,u,dt){ if(!u||!u.downed||u.aboard){ if(c.drag){ if(c.drag.did&&u&&!u.dead) pepState().saved++; c.drag=null; petStand(c); if(u) u.dragHd=null; if(u&&!u.dead&&!u.aboard) c.visit={ extra:true, t:0 }; } return false; }
  const R=c.drag||(c.drag={ hold:false, yap:0 }); c.watch=null; c.scout=null; c.visit=null; c.nap=0; c.go=false; c.tumble=0; petDropFlare(c);
  let med=null, best=PETX.calfMedic*TILE; for(const e of G.ents){ if(e===u||e.dead||e.downed||e.aboard||e.hidden||e.kind!=='unit'||e.faction!==u.faction||!e.def.heal) continue; const d=dist(e,u); if(d<best){ best=d; med=e; } }
  const stay=()=>{ if(R.hold){ R.hold=false; } petStand(c); calfFace(c,u); if(!(u.downed.tended>0)&&(R.yap-=dt)<=0){ R.yap=rand(1.1,1.8); calfYapNow(c); } return true; };
  const d=dist(c,u); if(!R.hold&&d>0.95*TILE){ calfRun(c,u.x,u.y,3.6,dt,0.3); return true; }   /* to him first, as fast as it can */
  if(u.downed.tended>0||!med||best<med.def.healRange*TILE*0.8) return stay();   /* in good hands, nobody to bring him to, or near enough: it stays with him */
  if(!R.hold){ R.hold=R.did=true; u.dragHd=u.dragHd||0; R.yap=0; calfYapNow(c); }
  c.hop=false; c.sleep=false; c.speedMul=PETX.calfDrag; goTo(c,med.x,med.y,dt,0.5);
  const l=dist(c,u), rope=PETX.calfRope*TILE; if(l>rope){ const k=Math.min(l-rope,c.def.speed*PETX.calfDrag*1.6*dt), nx=u.x+(c.x-u.x)/l*k, ny=u.y+(c.y-u.y)/l*k; if(walkableP(nx,ny)){ u.x=nx; u.y=ny; } else if(walkableP(nx,u.y)) u.x=nx; else if(walkableP(u.x,ny)) u.y=ny; }
  calfFace(c,u); c.bow=true; { const h=petHead(c,u)-u.dragHd; u.dragHd+=Math.atan2(Math.sin(h),Math.cos(h))*Math.min(1,dt*6); }   /* on his back, head towards the calf */ return true; }
/* 3: steps go (towards them, up to calfLook) > bark > back (they are too close: to its soldier, barking all the way) > guard (beside him, facing them) */
function calfFoe(c,u,cur){ cur=cur||c.scout&&c.scout.foe; let f=null, best=PETX.hear*TILE; for(const e of G.ents){ if(e.kind!=='unit'||e.dead||e.faction!=='swarm'||e.hidden||e.burrowed||e.under||e.def.passive||!e.moving&&cur!==e||!hostile(u?u.faction:'corps',e.faction)) continue; const d=dist(c,e); if(d<best){ best=d; f=e; } } return f; }
function calfScout(c,u,dt){ let w=c.scout; if(!w){ if(G.time<(c.scoutAt||0)||(c.lookT=(c.lookT||0)-dt)>0) return false; c.lookT=0.4; const f=calfFoe(c,u); if(!f) return false;
    w=c.scout={ foe:f, step:'go', t:0, next:0, look:0.5 }; c.visit=null; c.nap=0; c.bed=null; c.go=false; petStand(c); calfYapNow(c); }
  w.t+=dt; if((w.look-=dt)<=0||w.foe.dead){ w.look=0.5; const f=calfFoe(c,u); if(f) w.foe=f; else w.gone=(w.gone||0)+1; if(f) w.gone=0; if(w.gone>=3||w.t>PETX.scoutMax){ c.scout=null; c.watch=null; c.scoutAt=G.time+PETX.scoutEvery; petStand(c); return false; } }
  const f=w.foe, d=dist(c,f)/TILE, home=dist(c,u)/TILE, yap=gap=>{ if(calfVoice(c,dt)){ w.next=0; return; } if((w.next-=dt)<=0){ w.n=(w.n||0)+1; w.next=gap||PETX.barkGap[w.n%2?0:1]*0.72*rand(0.92,1.1); calfYapNow(c); } };
  if(w.step!=='back'&&w.step!=='guard'&&d<PETX.calfBack){ w.step='back'; c.watch=null; w.next=0; }
  if(w.step==='go'){ if(d>PETX.calfLook&&home<PETX.scoutFar&&w.t<6&&!calfHot(c.x,c.y,1)){ calfRun(c,f.x,f.y,PETX.calfRun*0.85,dt); return true; }
    w.step='bark'; w.next=0; w.b=0; G.pings.push({ x:c.x, y:c.y, t:0, col:'#ff9a3c' }); if(!isVisible(f)) for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit'&&dist(e,f)<7*TILE) e.cowHeard=G.time; }   /* the whole group: the cows need not say it again */
  if(w.step==='back'){ if(home>1.7&&!(calfRun(c,u.x,u.y,PETX.calfRun*1.15,dt,0.3)&&(w.shut=G.time+3))){ yap(0.42); return true; } w.step='guard'; w.b=0; w.next=0; }
  petStand(c); calfFace(c,f); c.watch={ t:1, hd:c.lookHd, foe:f, mine:true }; w.b+=dt;
  if(w.step==='guard'&&home>3.2&&!(w.shut>G.time)){ w.step='back'; c.watch=null; return true; }   /* he moved on: after him */
  yap(w.step==='guard'&&w.b>PETX.alarm?rand(1.6,2.8):0); return true; }   /* beside him it calms down a little: a yap now and then */
/* 4: the visit and the nap. A soldier who has something to do is left alone */
function calfVisit(c,u,dt){ const idle=petIdle(u)||!!(u.order&&u.order.type==='pet'&&(u.order.target===c||c.visit&&c.visit.at));
  if(c.nap>0&&!idle&&!(c.bed&&c.bed.in)){ c.bed=null; return false; }   /* he is busy just now: the nap waits */
  if(c.nap>0){ if(!idle||(c.nap-=dt)<=0){ c.nap=0; c.bed=null; petStand(c); if(isVisible(c)) SFX.play('calfMoo',c.x,c.y); return false; }
    if(!c.bed||Math.hypot(c.bed.ux-u.x,c.bed.uy-u.y)>6){ const a0=Math.atan2(c.y-u.y,c.x-u.x); c.bed=null; for(const da of [0,0.6,-0.6,1.2,-1.2,1.8,-1.8,2.4,-2.4,3.1]){ const x=u.x+Math.cos(a0+da)*PETX.calfBed*TILE, y=u.y+Math.sin(a0+da)*PETX.calfBed*TILE; if(walkableP(x,y)&&!G.ents.some(o=>o!==c&&isGrazer(o)&&cowFixed(o)&&Math.hypot(o.x-x,o.y-y)<1.25*TILE)){ c.bed={ x, y, ux:u.x, uy:u.y, t:0 }; break; } } if(!c.bed) c.bed={ x:c.x, y:c.y, ux:u.x, uy:u.y, t:0 }; }
    const b=c.bed; if(!b.in&&Math.hypot(c.x-b.x,c.y-b.y)>4&&(b.t+=dt)<8){ calfRun(c,b.x,b.y,1.9,dt); return true; }
    if(!b.in){ b.in=true; b.snore=2; } petStand(c); c.sleep=true; calfFace(c,u); if((b.snore-=dt)<=0){ b.snore=rand(2.6,3.6); if(isVisible(c)) SFX.play('calfSnore',c.x,c.y); } return true; }
  if(c.visitAt==null) c.visitAt=G.time+PETX.calfVisit; let v=c.visit;
  if(!v){ if(G.time<c.visitAt||!idle) return false; v=c.visit={ t:0 }; c.go=false; }
  if(v.at&&v.w>0.8&&!idle) v.w=9;   /* he has something to do again: it was a visit all the same */
  else if(!idle||(v.t+=dt)>16){ c.visit=null; c.visitAt=Math.max(c.visitAt,G.time+(idle?20:4)); petStand(c); return false; }   /* busy: a little later then */
  if(!v.at){ if(!v.spot||Math.hypot(v.spot.ux-u.x,v.spot.uy-u.y)>6){ const f0=c.x>u.x?-1:1, s0=c.y<u.y?1:-1; v.spot=null; for(const [f,s] of [[f0,s0],[f0,-s0],[-f0,s0],[-f0,-s0]]){ const x=u.x-f*PET.ahead*TILE, y=u.y-s*PET.side*TILE; if(walkableP(x,y)&&!G.ents.some(o=>o!==c&&isCow(o)&&cowFixed(o)&&Math.hypot(o.x-x,o.y-y)<1.1*TILE)){ v.spot={ x, y, f, ux:u.x, uy:u.y }; break; } } for(let i=0;i<10&&!v.spot;i++){ const a=i*0.628, x=u.x+Math.cos(a)*0.95*TILE, y=u.y+Math.sin(a)*0.95*TILE; if(walkableP(x,y)&&!G.ents.some(o=>o!==c&&isCow(o)&&cowFixed(o)&&Math.hypot(o.x-x,o.y-y)<TILE)) v.spot={ x, y, f:x>u.x?-1:1, ux:u.x, uy:u.y }; }   /* its mother lies there: any free place round him */ if(!v.spot){ c.visit=null; c.visitAt=G.time+10; return false; } }
    const q=v.spot, r=Math.hypot(c.x-q.x,c.y-q.y); if(dist(c,u)<PET.near*TILE) v.near=(v.near||0)+dt; if(r>5&&(v.near||0)<1.6){ if(calfRun(c,q.x,q.y,r<1.5*TILE?1.5:2.4,dt)&&Math.hypot(c.x-q.x,c.y-q.y)>0.5*TILE){ c.visit=null; c.visitAt=G.time+20; petStand(c); return false; } return true; }   /* no way to him (barricades all round): a little later then */
    petStand(c); v.at=true; v.w=0; c.face=q.f; if(isVisible(c)) SFX.play('calfMoo',c.x,c.y); }
  petStand(c); c.begging=true; c.lookHd=c.face<0?-Math.PI/2:Math.PI/2; v.w+=dt;
  if(v.w>0.8&&!v.pat&&c.pet&&petIdle(u)){ const o={ type:'pet', target:c, t:0, short:true, prev:u.order }, s=petSpot(u,c,o); v.pat=true; if(s&&Math.hypot(u.x-s.x,u.y-s.y)<PET.reach*TILE&&!(u.def.damage&&findTarget(u,u.def.sight*PET.sight,true))){ u.order=o; u.path=null; u.goal=null; } return true; }   /* only whoever petted the calf itself strokes it */
  if(v.w<3) return true; c.visit=null; c.begging=false; if(!v.extra){ c.visits=(c.visits||0)+1; c.visitAt=G.time+PETX.calfVisit; if(c.visits%PETX.calfNapEach===0){ c.nap=PETX.calfNap; c.bed=null; c.visitAt+=PETX.calfNap; return true; } } return false; }
/* 5: a place on the ring round him, on from where it is now, clear of the men; now and then one by its mother when she grazes */
function calfSpot(c,u){ const men=G.ents.filter(e=>e.kind==='unit'&&!e.dead&&e.faction==='corps'), a0=Math.atan2(c.y-u.y,c.x-u.x); if(!c.way||Math.random()<0.12) c.way=Math.random()<0.5?-1:1;
  const m=isCow(c.mum)?c.mum:isCow(c.dad)?c.dad:null, near=m&&Math.random()<0.3&&dist(m,u)<PETX.calfFar[1]*1.5*TILE;
  for(const [k,sq] of [[1,PETX.calfClear],[0.8,PETX.calfClear*0.7],[0.6,1.2]]) for(let i=0;i<10;i++){ const a=near&&i<4?rand(0,6.283):a0+c.way*rand(0.4,1.3+i*0.2), r=(near&&i<4?rand(1.4,2.2):rand(...PETX.calfFar)*k)*TILE, o=near&&i<4?m:u, x=o.x+Math.cos(a)*r, y=o.y+Math.sin(a)*r;
    if(!walkableP(x,y)||calfHot(x,y,0.5)||men.some(e=>Math.hypot(e.x-x,e.y-y)<sq*TILE)||G.ents.some(e=>e!==c&&isGrazer(e)&&Math.hypot(e.x-x,e.y-y)<1.2*TILE)) continue; const p=findPath(c.x,c.y,x,y); if(!p||!p.length) continue; let L=0, q=c; let hot=false; for(const w of p){ const l=Math.hypot(w.x-q.x,w.y-q.y), n=Math.ceil(l/(0.7*TILE)); for(let j=1;j<=n&&!hot;j++) hot=calfHot(q.x+(w.x-q.x)*j/n,q.y+(w.y-q.y)*j/n,0.2); L+=l; q=w; } if(!hot&&L<14*TILE) return { x, y }; }   /* nor right through a hive's acid */
  c.way=-c.way; return null; }
function calfRoam(c,u,m,dt){   /* u = its soldier, or null: then it stays with its mother */
  if(c.tumble>0){ c.tumble-=dt; petStand(c); if(c.tumble<=0&&isVisible(c)) SFX.play('calfMoo',c.x,c.y); return true; }
  if(c.moving0&&G.time>(c.tripAt||0)){ c.tripAt=G.time+rand(...PETX.calfTrip); c.tumble=1.5; c.go=false; return true; }   /* over its own feet */
  const o=u||m, d=dist(c,o), far=d>(u?(c.behind?PETX.calfFar[1]*0.8:PETX.calfFar[1]+2.5):2.6)*TILE; c.behind=far;
  if(far||c.go){ c.hop=true; c.speedMul=far?Math.max(2.4,speedOf(o)*1.3/c.def.speed):2; c.moving0=true; if(far){ c.go=false; goTo(c,o.x,o.y,dt,0.4); } else if(stepMove(c,dt)||(c.goT-=dt)<=0){ c.go=false; c.wait=u?rand(1.5,6):rand(0.8,3.2); } return true; }
  if(c.hop||c.moving0){ petStand(c); c.moving0=false; } c.wait=(c.wait||0)-dt;
  if(c.wait<=0){ let q=null; if(u) q=calfSpot(c,u); else for(let i=0;i<6&&!q;i++){ const a=rand(0,6.283), r=rand(1.4,2.2)*TILE, x=m.x+Math.cos(a)*r, y=m.y+Math.sin(a)*r; if(walkableP(x,y)&&lineClear(m.x,m.y,x,y)) q={ x, y }; }
    c.go=false; if(q){ setPath(c,q.x,q.y); c.go=!!(c.path&&c.path.length); c.goT=u?7:3; } if(!c.go) c.wait=1; else if(Math.random()<0.12&&isVisible(c)) SFX.play('calfMoo',c.x,c.y); }
  return true; }
function calfLife(c,dt){ if(!c.named){ c.named=CALF_NAME; c.sprite='grazerwhite'; } c.begging=false; c.bow=false; const L=petState().love, born=L&&L.calf===c, u0=calfBoss(c), u=u0&&!u0.aboard&&!u0.hidden&&!born?u0:null, m=isCow(c.mum)?c.mum:isCow(c.dad)?c.dad:null;
  if(u||m) c.order=null; if(calfRescue(c,u,dt)) return true; if(!born&&calfBoard(c,dt)) return true; if(!born&&calfFlee(c,u||m,dt)) return true;
  const p=c.pet; if(p&&p.mode==='fetch'){ c.watch=null; c.scout=null; if(p.by&&!p.by.dead&&u){ petFetchTick(c,p.by,p,dt); } else petDropFlare(c); if(p.mode==='fetch') return true; petStand(c); c.hop=false; if(p.loan) c.pet=null; if(p.mode==='beg') c.visit={ extra:true, t:0 }; p.mode='romp'; return true; }
  if(u&&calfScout(c,u,dt)) return true; if(!u) c.scout=null;
  if(c.watch&&!c.watch.mine){ petStand(c); c.moving0=false; c.lookHd=c.watch.hd; return true; } if(c.watch) c.watch=null;   /* (no soldier) yapping at the Brood where it stands */
  if(calfSing(c,dt)) return true; if(u&&calfAct(c,u,dt)) return true;   /* its own plans (09d-pepper.js) */
  if(u&&!(c.tumble>0)&&calfVisit(c,u,dt)) return true; if(!u){ c.visit=null; c.nap=0; }
  if(!u&&!m) return false; return calfRoam(c,u,m,dt); }

/* ---------- Endgame keeps his herd (bullLife, called from petLife; every herd's bull, petted or not) ----------
   He hears the Brood as the cows do, but he does not bark: he goes and looks (go), then stands facing them, scrapes the ground with a front foot and snorts as if he
   is about to charge (paw). Come they closer than bullTurn, he turns his back and lashes out with his hind legs (kick). When a grazer of his herd is attacked, or he himself
   from a distance, he charges whoever does it (charge), a soldier who aims at the herd included: horns down, it flies and lies dazed. c.guard = { foe, step, t }; pawAt, snortAt, kickAt: the moves, for the drawing */
function bullPrey(c){ let f=null, best=PETX.bullHerd*TILE; const near=(e,g)=>e&&!e.dead&&!bullLets(e)&&e.kind==='unit'&&e.faction==='swarm'&&!e.hidden&&!e.burrowed&&!e.under&&!(e.emergeT>0)&&dist(c,e)<best&&dist(e,g)<6*TILE;
  const man=e=>e&&!e.dead&&!e.downed&&!e.aboard&&!e.hidden&&!e.knock&&dist(c,e)<best;   /* a soldier who shoots at the herd on purpose (g.aimedBy, damage in 08-combat.js); a stray bullet does not count */
  for(const g of G.ents){ if(!isGrazer(g)||dist(g,c)>PETX.bullHerd*TILE) continue; const by=g.shotBy&&G.time-(g.shotAt||0)<2.5?g.shotBy:null;
    const m=g.aimedBy&&G.time-g.aimedAt<1.5?g.aimedBy:null; if(man(m)){ best=dist(c,m); f=m; }
    if(near(by,g)&&(g!==c||dist(by,c)>2*TILE)){ best=dist(c,by); f=by; }
    if(g!==c) for(const e of G.ents) if(e.target===g&&near(e,g)&&dist(e,g)<2.5*TILE){ best=dist(c,e); f=e; } } return f; }
function bullDust(x,y,vx,vy,n,col){ if(!animOnScreen(x,y)) return; for(let i=0;i<n;i++) G.fx.push({k:'dust',x:x+rand(-3,3),y:y+rand(-2,2),vx:vx*rand(0.6,1.3)+rand(-5,5),vy:vy*rand(0.6,1.3)+rand(-8,-1),t:1.5,max:1.5,r0:rand(3,5),r1:rand(10,17),col:col||pick(['#b3a58f','#9a968e','#8a7a6a'])}); }
/* your own creature (The Graft: the Shambler, the Husk) and the Seedling, hit once and walking off: he lets them go for PETX.bullLet s. He is far faster and
   dazes whatever he hits, so else they never got out of his reach (Dec 2026). Whoever attacks the herd gets no such mercy. */
const bullLets=e=>(e.avatar||e.graftSeed)&&G.time<(e.bullLet||0)&&!!e.order&&e.order.type==='move';
function bullHit(c,e,amt,push){ if(bullLets(e)) return; const a=Math.atan2(e.y-c.y,e.x-c.x); damage(e,amt*(G.side==='swarm'?PETX.bullSoft:e.faction==='swarm'?1:PETX.bullMan),c); if(e.dead||e.downed||e.def.boss||e.type==='brute'||e.knock) return; let x1=e.x, y1=e.y;
  for(let q=1;q<=8;q++){ const x=e.x+Math.cos(a)*push*TILE*q/8, y=e.y+Math.sin(a)*push*TILE*q/8; if(!walkableP(x,y)) break; x1=x; y1=y; }
  e.knock={ x0:e.x, y0:e.y, x1, y1, k:0, fly:0.4 }; e.stunT=0.4+PETX.bullDaze; e.path=null; e.goal=null; e.target=e.faction==='swarm'?c:null; e.face=Math.cos(a)>=0?-1:1; if(e.avatar||e.graftSeed) e.bullLet=G.time+e.stunT+PETX.bullLet; if(e.faction!=='swarm') soldierFalls(e); }   /* from now on it has eyes for him, not for the cow */
const bullSfx=(c,n)=>{ if(c.pet||isVisible(c)) SFX.play(n,c.x,c.y); };   /* a wild bull you cannot see is not heard: it would give the Brood away */
const bullFar=(c,k)=>!!c.home&&Math.hypot(c.x-c.home.x,c.y-c.home.y)>(PETX.bullHome+k)*TILE;   /* without a soldier he stays near the herd's own place */
function bullLife(c,dt){ if(!isBull(c)) return false; if(!c.bull){ if(c.bullHp){ c.bull=true; c.sprite='grazerbull'; } else makeBull(c); }
  const p=c.pet, u=p&&p.by&&!p.by.dead&&!p.by.aboard&&!p.by.hidden?p.by:null; if(p&&(p.mode==='love'||p.mode==='home'||p.mode==='sing')) return false;
  let w=c.guard; c.huntT=(c.huntT||0)-dt;
  if(c.huntT<=0&&G.time>(c.ramCd||0)&&!(w&&w.step==='charge')){ c.huntT=0.2; const f=bullPrey(c); if(f){ if(f.faction!=='swarm') c.angryAt=G.time; petDropFlare(c); petStand(c); w=c.guard={ foe:f, step:'charge', t:0, gone:0 }; bullSfx(c,'bullCharge'); } }
  if(!w){ if(p&&p.mode==='fetch'||G.time<(c.guardAt||0)||(c.lookT=(c.lookT||0)-dt)>0) return false; c.lookT=0.4; const f=calfFoe(c,u); if(!f||u&&dist(c,u)>PETX.scoutFar*TILE||!u&&bullFar(c,0)) return false;
    petStand(c); w=c.guard={ foe:f, step:'go', t:0, gone:0, look:0.5 }; if(p){ p.flower=false; petTo(c,'romp'); } }
  c.order=null; c.watch=null; c.bow=false; c.begging=false; c.conga=0; c.sleep=false; w.t+=dt; const end=()=>{ c.guard=null; c.guardAt=G.time+(w.step==='charge'?1:PETX.scoutEvery*0.6); petStand(c); c.speedMul=1; if(p){ c.home={ x:c.x, y:c.y }; petTo(c,'romp'); } return true; };
  const f=w.foe;
  if(w.step==='charge'){ if(f.dead||f.downed||f.aboard||f.hidden||f.burrowed||bullLets(f)||w.t>6||dist(c,f)>PETX.bullHerd*1.5*TILE){ c.ramCd=G.time+0.6; w.foe=calfFoe(c,u)||f; if(w.foe.dead||w.foe.downed||w.foe===f) return end(); w.step='paw'; w.t=0; w.gone=0; petStand(c); return true; }
    c.hop=true; c.speedMul=PETX.bullRun; goTo(c,f.x,f.y,dt,0.25); if((w.puff=(w.puff||0)-dt)<=0){ w.puff=0.12; bullDust(c.x,c.y+4,0,-4,1); }
    if(dist(c,f)<c.r+f.r+8){ calfFace(c,f); for(const e of G.ents) if(e!==f&&!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.hidden&&!e.burrowed&&dist(e,f)<1.1*TILE) bullHit(c,e,PETX.bullRam*0.5,1.2);
      bullHit(c,f,PETX.bullRam,2.2); bullSfx(c,'bullStamp'); if(animOnScreen(f.x,f.y)&&isVisible(c)){ G.fx.push({k:'shockring',x:f.x,y:f.y+2,t:0.5,max:0.5,r:1.6*TILE}); G.shake=Math.max(G.shake||0,0.3); } bullDust(f.x,f.y,0,-8,5);
      petStand(c); c.speedMul=1; c.ramCd=G.time+PETX.ramEvery; w.step='paw'; w.t=0; w.gone=0; w.look=0.2; w.next=0.5; } return true; }
  if((w.look=(w.look||0)-dt)<=0||f.dead){ w.look=0.4; const q=calfFoe(c,u,f)||(f.faction!=='swarm'&&!f.dead&&!f.downed&&!f.aboard&&G.time-(c.angryAt||0)<PETX.bullAnger?f:null); if(q){ w.foe=q; w.gone=0; } else if(++w.gone>=3) return end(); }
  if(w.t>PETX.scoutMax||(u?dist(c,u)>(PETX.scoutFar+3)*TILE:bullFar(c,6))) return end();
  const e=w.foe, d=dist(c,e)/TILE;
  if(w.step!=='kick'&&d<PETX.bullTurn){ w.step='kick'; w.next=0.45; petStand(c); } else if(w.step==='kick'&&d>PETX.bullTurn+1.5){ w.step='paw'; w.next=0.4; }
  if(w.step==='go'){ if(d>PETX.bullLook&&w.t<7&&(u?dist(c,u)<PETX.scoutFar*TILE:!bullFar(c,0))){ c.hop=false; c.speedMul=PETX.calfRun; goTo(c,e.x,e.y,dt,0.4); return true; }
    w.step='paw'; w.t=0; w.next=0; w.n=0; if(p) G.pings.push({ x:c.x, y:c.y, t:0, col:'#ff9a3c' }); }
  petStand(c); c.speedMul=1; const a=Math.atan2(e.y-c.y,e.x-c.x);
  if(w.step==='paw'){ calfFace(c,e); if((w.next-=dt)<=0){ w.n=(w.n||0)+1; w.next=PETX.pawEvery*rand(0.9,1.15); c.pawAt=G.time; bullDust(c.x+Math.cos(a)*9,c.y+Math.sin(a)*6+3,-Math.cos(a)*30,-Math.sin(a)*20,7); bullSfx(c,'bullPaw');   /* scraping: the dust flies back under him */
      if(w.n%3===1){ c.snortAt=G.time; bullSfx(c,'bullSnort'); bullDust(c.x+Math.cos(a)*24,c.y+Math.sin(a)*14-9,Math.cos(a)*34,Math.sin(a)*20,7,'#e2ded6'); } } return true; }
  c.lookHd=petHead(e,c); if(Math.abs(e.x-c.x)>3) c.face=e.x>c.x?-1:1;   /* his back towards them */
  if((w.next-=dt)<=0){ w.next=PETX.kickEvery*rand(0.9,1.15); c.kickAt=G.time; w.hit=true; } if(w.hit&&G.time-c.kickAt>0.16){ w.hit=false; bullSfx(c,'bullStamp'); bullDust(c.x+Math.cos(a)*14,c.y+Math.sin(a)*9+3,Math.cos(a)*45,Math.sin(a)*28,8);
    for(const o of G.ents){ if(o.dead||o.kind!=='unit'||o.faction!=='swarm'&&o!==e||o.downed||o.hidden||o.burrowed||dist(o,c)>c.r+o.r+0.75*TILE) continue; const q=Math.atan2(o.y-c.y,o.x-c.x)-a; if(Math.cos(q)<0.3) continue; bullHit(c,o,PETX.bullKick,1.6); } }
  return true; }

/* ---------- on guard ---------- */
function petWarn(c,f,wait){ petStand(c); c.go=false; c.watch={ t:PETX.alarm+wait, hd:petHead(c,f), foe:f, next:wait }; if(Math.abs(f.x-c.x)>4) c.face=f.x>c.x?1:-1; }
function watchTick(S,cows,dt){ for(const c of cows){ const w=c.watch; if(!w||w.mine) continue; if((w.t-=dt)<=0||c.fleeT>0){ c.watch=null; continue; }
    if(w.foe&&!w.foe.dead){ w.hd=petHead(c,w.foe); if(Math.abs(w.foe.x-c.x)>4) c.face=w.foe.x>c.x?1:-1; }   /* she keeps facing it as it comes */
    if((w.next-=dt)<=0&&w.t>0.4){ w.n=(w.n||0)+1; w.next=PETX.barkGap[w.n%2?0:1]*rand(0.92,1.1)*(c.calf?0.72:1); c.barkAt=G.time; SFX.play(c.calf?'calfYap':'cowBark',c.x,c.y); } }   /* woof-woof, woof-woof */
  S.hearT=(S.hearT||0)-dt; if(S.hearT>0||G.time<S.alarmAt) return; S.hearT=0.5;
  for(const c of [...cows.filter(q=>!q.calf),...cows.filter(q=>q.calf)]){ if(c.fleeT>0||c.petT>0||(c.calf?c.tumble>0||!!calfBoss(c):isBull(c)||!c.pet||!c.pet.by||['love','home','sing','fetch'].includes(c.pet.mode))) continue; let f=null,   /* the calf listens too, after the grown ones */ best=PETX.hear*TILE;
    for(const e of G.ents){ if(e.kind!=='unit'||e.dead||e.faction!=='swarm'||!e.moving||isVisible(e)||G.time-(e.cowHeard??-99)<PETX.hearAgain) continue; const d=dist(c,e); if(d<best){ best=d; f=e; } }
    if(!f) continue; for(const e of G.ents) if(e.faction==='swarm'&&e.kind==='unit'&&dist(e,f)<7*TILE) e.cowHeard=G.time;   /* the whole group at once */
    S.alarmAt=G.time+PETX.alarmEvery; if(!c.calf&&(c.pet.mode==='sleep'||c.pet.mode==='beg')) petTo(c,'romp'); petWarn(c,f,0); if(!c.calf) for(const k of cows) if(k.calf&&!calfBoss(k)&&!(k.tumble>0)&&!(k.petT>0)&&dist(k,c)<PETX.yapNear*TILE) petWarn(k,f,rand(0.35,0.6));   /* and a calf near her yaps along */ G.pings.push({ x:c.x, y:c.y, t:0, col:'#ff9a3c' }); return; } }

/* ---------- the drawing on the dashboard ---------- */
const petNoteName=()=>{ const me=selfOf(); return ((me&&me.name)||'MIRA').toUpperCase(); };
function petNoteDraw(x,w,h,name){ const s=w/256; x.save(); x.scale(s,s); x.lineJoin=x.lineCap='round'; const L=(c,l,...p)=>{ x.strokeStyle=c; x.lineWidth=l; x.beginPath(); p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.stroke(); }, O=(c,a,b,r,q)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(a,b,r,q||r,0,0,Math.PI*2); x.fill(); };
  x.fillStyle='#f4eedc'; x.fillRect(0,0,256,192); for(let i=0;i<26;i++) L('#9aa0a8',3,[4+i*10,150+(i%3)*3],[11+i*10,146+(i%2)*6]);   /* grey crayon for the moon */
  O('#5a8fd8',214,34,20); O('#6db36a',208,30,8,6); O('#6db36a',222,42,7,4); for(const [a,b] of [[24,22],[70,38],[120,18],[160,44],[40,66]]){ L('#e0b020',2.5,[a-5,b],[a+5,b]); L('#e0b020',2.5,[a,b-5],[a,b+5]); }   /* the Earth and stars */
  O('#b5803f',96,108,40,23); for(const a of [68,82,110,124]) L('#8a5c2a',7,[a,124],[a-1+(a%4),148]); L('#b5803f',11,[128,100],[146,82]); O('#b5803f',154,78,15,12); O('#ecd3a0',166,82,8,7); O('#1a1512',154,74,3.4); L('#1a1512',2.5,[160,87],[166,90],[171,86]);   /* a cow that smiles */
  L('#d8c090',4,[148,68],[144,58]); L('#d8c090',4,[158,67],[161,57]); for(const a of [70,82,94,106]) L('#6a4320',4,[a-4,88],[a,76],[a+4,87]); L('#8a5c2a',4,[57,104],[46,92],[42,98]);
  for(const [a,b,c] of [[132,104,'#ff7aa8'],[138,98,'#ffd23f'],[143,92,'#b48cff']]) O(c,a,b,4);   /* flowers round her neck */
  O('#5d7fb4',200,86,11); O('#bfe8ff',197,86,6,5); L('#5d7fb4',9,[200,99],[200,124]); L('#5d7fb4',6,[198,124],[193,147]); L('#5d7fb4',6,[202,124],[207,147]); L('#5d7fb4',5,[199,104],[176,88]); L('#5d7fb4',5,[201,104],[214,118]);   /* the soldier, his hand on her nose */
  x.fillStyle='#7a3a9a'; let z=26; x.font=`bold ${z}px "Comic Sans MS","Chakra Petch",sans-serif`; while(x.measureText(name).width>236&&z>10) x.font=`bold ${--z}px "Comic Sans MS","Chakra Petch",sans-serif`; x.save(); x.translate(12,182); x.rotate(-0.02); x.fillText(name,0,0); x.restore(); x.restore(); }
/* it is shown large for a few seconds: on the dashboard it is only a speck */
function petNote(){ SFX.play('pickup'); const old=document.getElementById('pet-note'); if(old) old.remove(); const c=document.createElement('canvas'); c.id='pet-note'; c.width=512; c.height=384; petNoteDraw(c.getContext('2d'),512,384,petNoteName());
  c.style.cssText='position:fixed;left:50%;top:44%;width:min(380px,70vw);transform:translate(-50%,-50%) rotate(-3deg) scale(.7);opacity:0;transition:opacity .6s,transform .6s;pointer-events:none;z-index:60;box-shadow:0 12px 40px rgba(0,0,0,.6);border:6px solid #fffaf0;box-sizing:border-box';
  document.body.appendChild(c); setTimeout(()=>{ c.style.opacity='1'; c.style.transform='translate(-50%,-50%) rotate(-3deg) scale(1)'; },30); setTimeout(()=>{ c.style.opacity='0'; },6500); setTimeout(()=>c.remove(),7300); }

/* how far into a bark she is: 1 at the woof itself, gone after 0.22 s */
/* a move that began at t0 and takes d seconds: 0, up to 1 halfway, back to 0 */
const bullMove=(t0,d)=>{ const q=t0==null?1:(G.time-t0)/d; return q>=0&&q<1?Math.sin(q*Math.PI):0; };
const petBark=c=>c.barkAt!=null?Math.max(0,1-(G.time-c.barkAt)/0.22):0;
/* ---------- 2D ---------- */
function drawGrazer(u){ const sleep=u.sleep, tum=u.tumble>0?Math.sin(Math.min(1,(1.5-u.tumble)/0.35)*Math.PI/2)*(u.tumble<0.4?u.tumble/0.4:1):0, sing=u.choirOn, k=u.calf?PETX.calfSize:isBull(u)?1.12:1;
  if(k===1&&!sleep&&!tum&&!sing&&!u.watch&&!u.guard){ drawUnit(u); return; }
  ctx.save(); ctx.translate(u.x,u.y+3); if(tum) ctx.rotate(tum*0.8*(u.face<0?-1:1)); if(sing) ctx.rotate(Math.sin(G.time*3.1+u.id)*0.06); if(u.watch) ctx.translate((u.face<0?-1:1)*petBark(u)*4,0);
  if(u.guard){ const f=u.face<0?-1:1, pw=bullMove(u.pawAt,0.6), ki=bullMove(u.kickAt,0.45); if(u.guard.step==='paw'){ ctx.rotate(f*(0.1+0.05*pw)); ctx.translate(-f*pw*3,0); } else if(u.guard.step==='kick') ctx.rotate(f*0.42*ki); else if(u.guard.step==='charge') ctx.rotate(f*0.14); }   /* the bull: scraping, kicking, charging */
  if(u.calf&&calfHuffs(u)){ const f=u.face<0?-1:1, sn=bullMove(u.snortAt,0.4), pw=bullMove(u.pawAt,0.35); ctx.rotate(f*(0.1+0.2*sn)+Math.sin(G.time*45)*0.05*sn); ctx.translate(-f*3*pw,-3*sn); }   /* Pepper: a nod, a shake and a little hop */
  if(u.calf&&u.shakeAt!=null){ const sh=bullMove(u.shakeAt,0.9); if(sh>0) ctx.rotate(Math.sin(G.time*40)*0.16*sh); } if(u.sit) ctx.rotate((u.face<0?1:-1)*0.45); if(u.strut) ctx.translate(0,-Math.abs(Math.sin(G.time*8))*3);
  ctx.scale(k,k*(sleep?0.74+0.02*Math.sin(G.time*1.8):G.time<(u.singUntil||0)?1.1:u.watch?1+0.14*petBark(u):1)); ctx.translate(-u.x,-u.y-3); drawUnit(u); ctx.restore();
  if(sleep&&isVisible(u)){ ctx.font='9px "Chakra Petch", sans-serif'; ctx.textAlign='left'; ctx.fillStyle='#dfe6f2'; for(let i=0;i<3;i++){ const q=(G.time*0.4+i/3)%1; ctx.globalAlpha=Math.sin(q*Math.PI)*0.8; ctx.fillText('z',u.x+(u.face<0?-20:14)+q*8,u.y-12-q*16); } ctx.globalAlpha=1; ctx.textAlign='center'; } }
/* wreath, the flower in her mouth, closed eyes asleep (from drawUnit, x,y,w,h = the sprite's box) */
function drawPetExtras(u,x,y,w){ const s=u.def.scale||2, at=(a,b)=>[u.face>0?x+a*s:x+w-(a+1)*s,y+b*s], dot=(a,b,c,z=s)=>{ const [X,Y]=at(a,b); ctx.fillStyle=c; ctx.fillRect(Math.round(X),Math.round(Y),z,z); };
  if(u.named){ for(const [a,b,c] of [[14,2,'#5f9a4a'],[15,3,'#ff9ac0'],[15,4,'#5f9a4a'],[16,5,'#ffe27a'],[16,6,'#5f9a4a'],[17,7,'#ffffff'],[17,8,'#b9a6ff']]) dot(a,b,c); }
  if(isBull(u)){ dot(18,0,'#0a0b10'); dot(19,-1,'#e8dcc0'); dot(20,0,'#0a0b10'); dot(21,-1,'#e8dcc0'); dot(22,6,'#ffd23f',2); }
  if(u.sleep){ dot(19,3,u.calf?'#e9e4da':isBull(u)?'#2d2925':'#a87a42'); dot(19,4,'#2e2218',2); }
  if(u.calf) drawPepperExtras(u,dot);
  if(u.pet&&u.pet.flower){ const b=u.bow?8:5; dot(23,b,'#7fb27a'); dot(24,b-1,'#e6f4ff'); dot(25,b,'#bcd8ff'); dot(24,b,'#ffe27a',2); } }
function drawPetGifts(now){ const S=G.petS; if(!S) return; for(const g of S.gifts){ if(!G.vis[Math.floor(g.y/TILE)*G.map.w+Math.floor(g.x/TILE)]) continue; const a=Math.min(1,g.t/6), c=PET_FLOWER[g.k], X=Math.round(g.x), Y=Math.round(g.y); ctx.globalAlpha=a; ctx.fillStyle='#5f9a6a'; ctx.fillRect(X-5,Y,7,1); ctx.fillStyle=c; for(const [i,j] of [[0,-2],[2,0],[0,2],[-2,0]]) ctx.fillRect(X+3+i,Y-1+j,2,2); ctx.fillStyle='#ffe27a'; ctx.fillRect(X+3,Y-1,2,2);
    ctx.globalCompositeOperation='lighter'; const q=ctx.createRadialGradient(X+4,Y,0,X+4,Y,12); q.addColorStop(0,`rgba(190,220,255,${0.3+0.1*Math.sin(now/500)})`); q.addColorStop(1,'rgba(150,190,255,0)'); ctx.fillStyle=q; ctx.fillRect(X-8,Y-12,24,24); ctx.globalCompositeOperation='source-over'; ctx.globalAlpha=1; } }
const PET_FLOWER=['#e6f4ff','#d9c8ff','#ffd3e4'];
