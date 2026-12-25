'use strict';
/* ---------- Cursors (Dec 2026) ----------
   Every faction has its own mouse pointer: the Lunar Corps (amber, military stencil), the Mycelium (a green claw with purple hypha threads)
   and Rogue Strain (the Corps arrow in dark brown with a red armband, cracked). Menus get a small eclipse pointer in the logo's colours.
   The pointer follows what lies under it (cursorKind):
     point   plain pointer (selecting, nothing to order)
     attack  an enemy under it with fighters selected, or attack mode (A): in the faction colour when one of them can already reach it,
             grey when they are all still out of range
     move    gathering point (G), a building's rally point, a Rogue way out
     repair  a damaged or unbuilt building of yours with an Engineer selected, or Dismantle (G) over a Barricade
     heal    a wounded or downed soldier of yours with a Medic selected
     pack    pack-up mode (U) over a Sentry Gun or Barricade, or right-clicking an undamaged Sentry Gun with an Engineer
     flare   throwing a flare
     drag    playing the Mycelium: a body in the field with brood selected (right-click: the nearest one drags it home)
     burrow  the Mycelium's Burrow (B)
     no      not allowed here (a building that does not fit, pack-up mode over anything but a Sentry Gun or Barricade)
   At the screen edge (edge scrolling) the pointer becomes an arrow the way the camera goes, over the top bar too.
   The pointer itself is a normal CSS cursor (no lag); what moves is drawn on its own canvas (#cursor-fx) on top of the battlefield:
   a ping where you click (amber brackets that snap shut, a puff of spores, a red glitch ring), the Mycelium's claw pulsing,
   the Rogue pointer flickering as the crew's taint climbs, a small badge for hold fire (Q), and in dark missions a faint light round the pointer
   (the pointers themselves get a soft halo there). Every cursor is an SVG with a PNG copy (made at load) as fallback.
   Menu → Settings 'Faction cursors' switches all of it off (back to the browser's own pointers).
   Outside the battlefield (Dec 2026) the pointer keeps the faction too: over the top bar and command bar during a mission, in the pause menu,
   Settings, Field Manual and end screen of a mission, and on the campaign screen and briefing from the moment a side is picked (ui.campSide).
   Only screens without a faction (main menu, skirmish setup, Intel and trophies outside a mission) keep the eclipse pointer (curMenuFaction). */
const CURSOR = { on:true, ping:0.45, pingSize:16, pulse:1.6, glitchFrom:50, glitchMax:6, glitchTime:0.09, darkLight:0.09, darkHalo:0.32, badge:true, rangeSlack:0.5 };

const CUR_FAC = {
  corps:{ c:'#ffb347', d:'#1a1206', a:'#ffb347', body:'#ffb347' },
  swarm:{ c:'#a6ff4a', d:'#1d0a2a', a:'#c38bff', body:'#a6ff4a' },
  rogue:{ c:'#e2556b', d:'#1a0c08', a:'#e2556b', body:'#3a2418' },
  far:  { c:'#8b92a5', d:'#0b0c11', a:'#8b92a5', body:'#8b92a5' }   /* an attack out of range */
};
const CUR_NO='#ff5a4f', CUR_HEAL='#5fe3b0';
/* a line drawn twice: a dark outline under the colour, so it reads on light and dark ground */
const curLine=(d,c,w,o)=>`<path d="${d}" fill="none" stroke="${o||'#000'}" stroke-width="${w+2}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const CUR_ARROW='M3 2 L3 24 L9 18 L13 28 L17 26 L13 16 L21 16 Z';
const CUR_CLAW='M10 2 C18 2 21 8 19 14 C17 10 14 9 11 11 Z';
/* the shape of each kind per faction: [svg body, hotspot x, hotspot y] */
function curShape(f,kind){ const F=CUR_FAC[f]||CUR_FAC.corps, c=F.c, d=F.d, a=F.a;
  switch(kind){
    case 'point':
      if(f==='swarm') return [`<path d="M3 2 C8 8 14 12 22 14 C17 16 14 18 12 21 C10 25 8 27 6 29 C5 22 4 12 3 2 Z" fill="${c}" stroke="${d}" stroke-width="1.5"/><path d="M12 21 C14 24 17 25 20 30 M9 19 C7 23 4 24 1 27" fill="none" stroke="${a}" stroke-width="1.3"/><circle cx="8" cy="13" r="1.6" fill="${a}"/>`,3,2];
      if(f==='rogue') return [`<path d="${CUR_ARROW}" fill="${F.body}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/><path d="M3.8 10 L14 10 L16.5 13 L3.8 13 Z" fill="${c}"/><path d="M6 17 L8 20 L7 23" fill="none" stroke="${c}" stroke-width="1"/>`,3,2];
      return [`<path d="${CUR_ARROW}" fill="${c}" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/><path d="M4 12 L12 13" stroke="${d}" stroke-width="1.6"/>`,3,2];
    case 'attack': case 'far': { const g=kind==='far'?CUR_FAC.far:F, gc=g.c, ga=g.a, gd=g.d;
      if(f==='swarm') return [[0,90,180,270].map(r=>`<path d="${CUR_CLAW}" transform="rotate(${r} 16 16)" fill="${gc}" stroke="${gd}" stroke-width="1.2"/>`).join('')+`<circle cx="16" cy="16" r="2.5" fill="${ga}" stroke="${gd}"/>`,16,16];
      if(f==='rogue') return [`<circle cx="16" cy="16" r="10" fill="none" stroke="#000" stroke-width="4.5" stroke-dasharray="13 2.7"/><circle cx="16" cy="16" r="10" fill="none" stroke="${gc}" stroke-width="2.5" stroke-dasharray="13 2.7"/>`+curLine('M16 2 V11 M16 21 V30 M2 16 H11 M21 16 H30',gc,1.8),16,16];
      return [curLine('M4 10 V4 H10 M22 4 H28 V10 M28 22 V28 H22 M10 28 H4 V22',gc,2.5)+curLine('M16 9 V13 M16 19 V23 M9 16 H13 M19 16 H23',gc,2)+`<circle cx="16" cy="16" r="1.5" fill="${gc}"/>`,16,16]; }
    case 'move':
      if(f==='swarm') return [`<circle cx="16" cy="16" r="10" fill="none" stroke="#000" stroke-width="4" stroke-dasharray="2.5 3.5"/><circle cx="16" cy="16" r="10" fill="none" stroke="${a}" stroke-width="2" stroke-dasharray="2.5 3.5"/><circle cx="16" cy="16" r="3.5" fill="${c}" stroke="${d}"/>`,16,16];
      if(f==='rogue') return [curLine('M10 10 L22 22 M22 10 L10 22',c,3)+`<circle cx="16" cy="16" r="2" fill="${F.body}" stroke="${c}"/>`,16,16];
      return [curLine('M8 4 L16 12 L24 4 M8 12 L16 20 L24 12',c,2.5)+`<ellipse cx="16" cy="27" rx="7" ry="2.5" fill="none" stroke="${c}" stroke-width="1.5"/>`,16,27];
    case 'repair': return [curLine('M7 25 L17 15',c,4)+`<circle cx="21" cy="11" r="6" fill="none" stroke="#000" stroke-width="5"/><circle cx="21" cy="11" r="6" fill="none" stroke="${c}" stroke-width="3"/><path d="M22 3 L29 10 L26 13 L19 6 Z" fill="${d}"/>`,7,25];
    case 'heal': return [`<path d="M12 4 H20 V12 H28 V20 H20 V28 H12 V20 H4 V12 H12 Z" fill="${CUR_HEAL}" stroke="#062018" stroke-width="1.6" stroke-linejoin="round"/><circle cx="16" cy="16" r="2.2" fill="#062018"/>`,16,16];
    case 'pack': return [curLine('M16 21 V6 M10 12 L16 6 L22 12',c,2.6)+curLine('M7 19 V26 H25 V19',c,2.2),16,26];
    case 'flare': return [curLine('M16 3 V9 M16 23 V29 M3 16 H9 M23 16 H29 M7 7 L11 11 M25 7 L21 11 M7 25 L11 21 M25 25 L21 21',c,2)+`<circle cx="16" cy="16" r="3.5" fill="${c}" stroke="#000"/>`,16,16];
    case 'drag': return [curLine('M18 3 V17 C18 26 7 26 7 18',c,2.8)+curLine('M4 20 L7 17 L10 20',a,2.2)+`<circle cx="18" cy="4" r="2.4" fill="${a}" stroke="${d}"/>`,7,18];
    case 'burrow': return [curLine('M16 2 V12 M11 7 L16 12 L21 7',c,2.6)+curLine('M5 18 H27 M9 23 H23 M13 28 H19',a,2),16,18];
    case 'pet': return [`<path d="M9 29 C5 24 3 20 3 17 C3 15 6 15 7 17 L9 20 V7 C9 4.6 12.4 4.6 12.4 7 V14 V4.6 C12.4 2.2 16 2.2 16 4.6 V14 V5.6 C16 3.2 19.6 3.2 19.6 5.6 V15 V8.6 C19.6 6.4 23 6.4 23 8.6 V20 C23 25 21 27 20 29 Z" fill="${c}" stroke="${d}" stroke-width="1.5" stroke-linejoin="round"/>`,14,14];   /* an open hand: Shift over a grazer */
    case 'no': return [`<circle cx="16" cy="16" r="11" fill="none" stroke="#000" stroke-width="5"/><circle cx="16" cy="16" r="11" fill="none" stroke="${CUR_NO}" stroke-width="3"/>`+curLine('M8 8 L24 24',CUR_NO,3),16,16];
  }
  if(kind&&kind.startsWith('edge')){ const r=+kind.slice(4);   /* edge0 = right, then every 45° clockwise */
    return [`<g transform="rotate(${r} 16 16)"><path d="M6 10 L18 10 L18 5 L29 16 L18 27 L18 22 L6 22 Z" fill="${c}" stroke="${d}" stroke-width="1.6" stroke-linejoin="round"/></g>`,16,16]; }
  return curShape(f,'point'); }
/* the menu pointer: the arrow as the logo's eclipse (dark moon, amber rim); over a button it lights up amber */
function curMenuShape(hand){ return [hand?`<path d="${CUR_ARROW}" fill="#e8a33d" stroke="#07090c" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="15" r="2.6" fill="#161a21"/>`
  :`<path d="${CUR_ARROW}" fill="#161a21" stroke="#e8a33d" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 9 C9 11 11 13 12 15.5" fill="none" stroke="#e6e8eb" stroke-width="1" opacity=".55"/>`,3,2]; }
/* a faction pointer over a button: the same pointer with a soft light edge round it */
function curHandShape(f){ const [b,hx,hy]=curShape(f,'point'), c=(CUR_FAC[f]||CUR_FAC.corps).c;
  return [`<defs><filter id="lit" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="1.1" flood-color="#fff" flood-opacity=".95"/><feDropShadow dx="0" dy="0" stdDeviation="2" flood-color="${c}" flood-opacity=".8"/></filter></defs><g filter="url(#lit)">${b}</g>`,hx,hy]; }
function curSvg(body,o){ o=o||{}; let pre='', post='';
  if(o.dark){ pre=`<defs><radialGradient id="h"><stop offset="0" stop-color="#fff" stop-opacity="${CURSOR.darkHalo}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="${o.hx}" cy="${o.hy}" r="15" fill="url(#h)"/>`; }
  if(o.glitch){ pre+=`<g transform="translate(2.5,-1)" opacity=".5">${body}</g>`; post=`<rect x="0" y="${12+Math.round(Math.random()*8)}" width="32" height="2" fill="#e2556b" opacity=".75"/>`; }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32">${pre}${body}${post}</svg>`; }
const CUR_CACHE=new Map(), CUR_PNG=new Map();
/* the CSS value: SVG first, the PNG copy as fallback, then the browser's own pointer */
function curCss(key,svg,hx,hy,fallback){ let v=CUR_CACHE.get(key); if(v) return v;
  const s=`url("data:image/svg+xml,${encodeURIComponent(svg)}") ${hx} ${hy}`, p=CUR_PNG.get(key);
  v=`${s}, ${p?`url("${p}") ${hx} ${hy}, `:''}${fallback||'auto'}`; CUR_CACHE.set(key,v);
  if(!CUR_PNG.has(key)){ CUR_PNG.set(key,null); const im=new Image(); im.onload=()=>{ try{ const c=document.createElement('canvas'); c.width=c.height=32; c.getContext('2d').drawImage(im,0,0,32,32); CUR_PNG.set(key,c.toDataURL('image/png')); CUR_CACHE.delete(key); CUR.dirty=true; }catch(e){} }; im.src='data:image/svg+xml,'+encodeURIComponent(svg); }
  return v; }
function cursorCss(f,kind,dark,glitch){ const key=`${f}|${kind}|${dark?1:0}|${glitch?1:0}`;
  if(glitch) CUR_CACHE.delete(key);   /* a new tear line every flicker */
  const [b,hx,hy]=curShape(f,kind); const fb=kind==='attack'||kind==='far'?'crosshair':kind==='no'?'not-allowed':kind==='move'?'crosshair':'auto';
  return curCss(key,curSvg(b,{dark,glitch,hx,hy}),hx,hy,fb); }
function menuCursorCss(hand,f){ if(f){ const [b,hx,hy]=hand?curHandShape(f):curShape(f,'point'); return curCss(`ui|${f}|${hand?1:0}`,curSvg(b),hx,hy,hand?'pointer':'default'); }
  const [b,hx,hy]=curMenuShape(hand); return curCss('menu|'+(hand?1:0),curSvg(b),hx,hy,hand?'pointer':'default'); }

/* ---------- what lies under the pointer ---------- */
const CUR = { kind:'point', fac:'corps', css:'', edge:null, overGame:false, glitchT:0, pings:[], dirty:true, t:0, nextLook:0, cv:null, x:null, menu:'' };
function curFaction(){ return G?markOf(G.mission):'corps'; }
/* the faction of the pointer outside the battlefield: null = the eclipse menu pointer */
const curScreen=n=>{ const el=document.getElementById('s-'+n); return !!el&&!el.hidden; };
function curMenuFaction(){
  if(curScreen('campaign')||curScreen('brief')) return ui.campSide||'corps';   /* a side is picked on the campaign screen */
  if(G&&G.mission&&(ui.mode==='game'||ui.mode==='pause'||ui.mode==='end')) return markOf(G.mission);   /* in a mission: top bar, command bar, pause, Settings, Field Manual, end screen */
  return null; }
function curBody(wx,wy){ let best=null, bd=16; for(const e of G.ents){ if(e.dead||e.kind!=='body'||e.carrier||e.home||e.hidden) continue; if(!G.seen[Math.floor(e.y/TILE)*G.map.w+Math.floor(e.x/TILE)]) continue; const d=Math.hypot(e.x-wx,e.y-wy); if(d<bd){ bd=d; best=e; } } return best; }
function curReach(us,t){ const tr=t.kind==='building'?(t.size||1)*TILE/2:(t.r||9);
  return us.some(u=>u.def&&u.def.damage&&!u.def.heal&&Math.hypot(u.x-t.x,u.y-t.y)<=((u.def.range||1)+(u.rangeBonus||0)+CURSOR.rangeSlack)*TILE+tr+(u.r||9)); }
function cursorKind(){
  if(!G||G.over||ui.mode!=='game'||G.skyHold) return 'point';
  const wx=ui.mouse.wx, wy=ui.mouse.wy;
  if(G.side==='swarm'){
    if(ui.burrow) return 'burrow';
    if(ui.rallyPick) return 'move';
    let us=selSwarm(); if(!us.length&&avatarAlive()&&G.avatar.kind==='unit') us=[G.avatar];
    const t=entityAt(wx,wy,e=>(e.faction==='corps'||e.faction==='loyal'||e.faction==='osprey')&&e.kind!=='crate'||e.faction==='wild'||isVolatile(e));
    if(ui.amove) return t?(curReach(us,t)?'attack':'far'):'attack';
    if(!us.length) return 'point';
    if(t) return curReach(us,t)?'attack':'far';
    if(us.some(u=>!u.avatar&&!u.def.seed&&!u.haul)&&curBody(wx,wy)) return 'drag';
    return 'point'; }
  if(ui.placing){ const s=placementSpot(); return s.ok?'point':'no'; }
  if(ui.picking==='cremate') return bodyAt(wx,wy)?'attack':'no';
  if(ui.picking==='dismantle') return dismantlableAt(wx,wy)?'repair':'no';   /* the wrench: he takes it apart */
  if(ui.picking) return packableAt(wx,wy)?'pack':'no';
  if(ui.flare) return 'flare';
  const units=myUnits();
  const t=entityAt(wx,wy,e=>e.kind!=='crate');
  if(ui.amove) return t&&t.faction!=='corps'&&(t.faction!=='none'||isVolatile(t))?(curReach(units,t)?'attack':'far'):'attack';
  if(!units.length){ if(G.sel.some(e=>e.kind==='building'&&e.faction==='corps'&&(e.def.trains||e.def.reinforce))) return 'move'; return 'point'; }
  if(typeof exitAt==='function'&&exitAt(wx,wy)) return 'move';
  if(isGrazer(t)&&(CUR.shift||t.calf)&&units.some(canPet)) return 'pet';   /* Shift held over a grazer (09b-pets.js) */
  if(t&&t.faction!=='corps'&&(t.faction!=='none'||isVolatile(t)&&units.some(u=>u.def.damage&&!u.def.heal))) return curReach(units,t)?'attack':'far';
  if(cremateOn()&&units.some(isCremator)&&bodyAt(wx,wy)) return 'attack';   /* Cremate: a body under the mouse */
  if(!t) return 'point';
  if(t.kind==='building'&&t.faction==='corps'){ const eng=units.some(u=>u.def.builder&&!u.carry);
    if(t.type==='sentry'&&t.built&&t.hp>=t.maxHp&&eng) return 'pack';
    if((t.hp<t.maxHp||!t.built)&&units.some(u=>u.def.builder)) return 'repair'; }
  if(t.kind==='unit'&&t.faction==='corps'&&(t.downed||t.hp<t.maxHp)&&units.some(u=>u.def.heal&&u!==t)) return 'heal';
  return 'point'; }
/* the direction of edge scrolling, as in updateCamera (20-input.js): null when the camera does not scroll */
function cursorEdge(){ if(!G||!(ui.mode==='game'||ui.mode==='end'&&afterDefeat())) return null;
  const d=edgeDir(); if(!d) return null; const x=d.x, y=d.y;   /* same zone as the camera (EDGE.px); never over a button */
  return Math.round(Math.atan2(y,x)*180/Math.PI/45)*45; }
/* Rogue Strain: the highest taint among your selected crew (else the whole crew) */
function curTaint(){ if(!G||!G.mission.rogue) return 0; let us=G.sel.filter(u=>!u.dead&&u.kind==='unit'&&u.vet&&u.crew); if(!us.length) us=G.ents.filter(u=>!u.dead&&u.kind==='unit'&&u.vet&&u.crew);
  return us.reduce((m,u)=>Math.max(m,u.vet.taint||0),0); }

/* ---------- the effects canvas ---------- */
const cfx=document.createElement('canvas'); cfx.id='cursor-fx'; cfx.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1;';
cv.parentNode.insertBefore(cfx,cv.nextSibling); const cfxCtx=cfx.getContext('2d');
window.addEventListener('pointermove',e=>{ CUR.overGame=e.target===cv; CUR.shift=e.shiftKey; },{passive:true});
for(const k of ['keydown','keyup']) window.addEventListener(k,e=>{ CUR.shift=e.shiftKey; }); window.addEventListener('blur',()=>{ CUR.shift=false; });
document.addEventListener('pointerleave',()=>{ CUR.overGame=false; });
cv.addEventListener('pointerdown',e=>{ if(!CURSOR.on||!G||ui.mode!=='game'||G.over||e.pointerType==='touch') return;
  CUR.pings.push({x:e.clientX,y:e.clientY,t:0,f:CUR.fac,kind:e.button===2||CUR.kind==='attack'||CUR.kind==='far'?'order':'select',hot:CUR.kind==='attack'}); });
function cursorApply(css){ if(CUR.cv===css) return; CUR.cv=css; cv.style.cursor=css; }
function setMenuCursors(on){ const r=document.documentElement.style; const f=on?curMenuFaction():null, k=on?'on|'+(f||''):'off'; if(CUR.menu===k) return; CUR.menu=k;
  if(on){ r.setProperty('--hc-cur',menuCursorCss(false,f)); r.setProperty('--hc-hand',menuCursorCss(true,f)); } else { r.removeProperty('--hc-cur'); r.removeProperty('--hc-hand'); } }
function cursorTick(now){ const dt=Math.min(0.1,(now-(CUR.t||now))/1000); CUR.t=now;
  if(!CURSOR.on){ cursorApply(''); setMenuCursors(false); document.body.classList.remove('hc-edge'); cfxCtx.clearRect(0,0,cfx.width,cfx.height); CUR.pings.length=0; return; }
  if(CUR.dirty){ CUR.menu=''; CUR.cv=null; CUR.dirty=false; }
  setMenuCursors(true);
  const inGame=!!G&&(ui.mode==='game'||ui.mode==='end'&&afterDefeat());
  const f=CUR.fac=curFaction(), dark=!!(G&&G.mission&&G.mission.dark);
  if(inGame&&now>=CUR.nextLook){ CUR.nextLook=now+70; try{ CUR.kind=cursorKind(); }catch(err){ CUR.kind='point'; } }
  const edge=inGame?cursorEdge():null;
  /* Rogue: the pointer flickers more often the higher the crew's taint */
  const taint=inGame?curTaint():0; if(CUR.glitchT>0) CUR.glitchT-=dt;
  else if(taint>=CURSOR.glitchFrom&&Math.random()<dt*CURSOR.glitchMax*Math.min(1,(taint-CURSOR.glitchFrom)/Math.max(1,(ROGUE.taint.seizure||85)-CURSOR.glitchFrom))) CUR.glitchT=CURSOR.glitchTime;
  const glitch=CUR.glitchT>0&&f==='rogue';
  if(!inGame){ cursorApply(''); document.body.classList.remove('hc-edge'); }
  else if(edge!=null){ const css=cursorCss(f,'edge'+((edge+360)%360),dark,false); cursorApply(css); document.documentElement.style.setProperty('--hc-edge',css); document.body.classList.add('hc-edge'); }
  else { document.body.classList.remove('hc-edge'); cursorApply(cursorCss(f,CUR.kind,dark,glitch&&(CUR.kind==='point'||CUR.kind==='attack'||CUR.kind==='move'))); }
  cursorFx(now,dt,inGame,f,dark); }
function cursorFx(now,dt,inGame,f,dark){ const dpr=ui.dpr||1, W=Math.round(innerWidth*dpr), H=Math.round(innerHeight*dpr);
  if(cfx.width!==W||cfx.height!==H){ cfx.width=W; cfx.height=H; }
  const x=cfxCtx; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,W,H); if(!inGame){ CUR.pings.length=0; return; }
  x.setTransform(dpr,0,0,dpr,0,0); const mx=ui.mouse.x, my=ui.mouse.y, F=CUR_FAC[f]||CUR_FAC.corps, k=CUR.kind, here=CUR.overGame&&ui.mouse.inWin;
  /* dark missions: a faint light round the pointer, so you never lose it */
  if(here&&dark&&CURSOR.darkLight>0){ const g=x.createRadialGradient(mx,my,0,mx,my,40); g.addColorStop(0,`rgba(255,255,255,${CURSOR.darkLight})`); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(mx-40,my-40,80,80); }
  /* the Mycelium's pointer breathes: the purple knot on the claw, a slow ring round the claws */
  if(here&&f==='swarm'){ const p=0.5+0.5*Math.sin(now/1000*Math.PI*2/CURSOR.pulse);
    if(k==='point'){ x.fillStyle=`rgba(195,139,255,${0.25+0.45*p})`; x.beginPath(); x.arc(mx+5,my+11,2+2.5*p,0,Math.PI*2); x.fill(); }
    else if(k==='attack'||k==='far'||k==='move'){ x.strokeStyle=`rgba(195,139,255,${0.15+0.3*p})`; x.lineWidth=1.5; x.beginPath(); x.arc(mx,my,14+3*p,0,Math.PI*2); x.stroke(); } }
  /* hold fire (Q): a small badge beside the pointer */
  if(here&&CURSOR.badge&&G.side==='corps'&&!ui.placing){ const us=myUnits(); if(us.length&&us.every(u=>u.quiet)){ const bx=mx+20, by=my+22;
    x.fillStyle='rgba(7,8,12,.8)'; x.beginPath(); x.arc(bx,by,7,0,Math.PI*2); x.fill(); x.strokeStyle='#8b92a5'; x.lineWidth=1.6; x.beginPath(); x.arc(bx,by,5,0,Math.PI*2); x.moveTo(bx-3.5,by+3.5); x.lineTo(bx+3.5,by-3.5); x.stroke(); } }
  /* pings where you clicked */
  const P=CURSOR.ping, R=CURSOR.pingSize;
  for(const p of CUR.pings){ p.t+=dt; const a=Math.max(0,1-p.t/P), q=Math.min(1,p.t/P), C=CUR_FAC[p.f]||F, col=C.c;
    x.globalAlpha=a; x.lineCap='round';
    if(p.f==='swarm'){ for(let i=0;i<7;i++){ const ang=i/7*Math.PI*2+p.x*0.01, r=4+R*q; x.fillStyle=i%2?C.a:C.c; x.beginPath(); x.arc(p.x+Math.cos(ang)*r,p.y+Math.sin(ang)*r,2.2*(1-q*0.6),0,Math.PI*2); x.fill(); } }
    else if(p.f==='rogue'){ x.strokeStyle=C.c; x.lineWidth=2; const r=5+R*q, j=(1-q)*3; for(const [dx,dy,al] of [[0,0,1],[j,-j*0.5,0.45],[-j,j*0.5,0.45]]){ x.globalAlpha=a*al; x.setLineDash([R*0.55,3]); x.beginPath(); x.arc(p.x+dx,p.y+dy,r,0,Math.PI*2); x.stroke(); } x.setLineDash([]); }
    else { const s=p.kind==='order'?R*(1-q*0.55):R*0.6*(1-q*0.4), L=s*0.45; x.strokeStyle=col; x.lineWidth=2;   /* the Corps: four brackets that snap shut */
      x.beginPath(); for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ const cx=p.x+sx*s, cy=p.y+sy*s; x.moveTo(cx,cy-sy*L); x.lineTo(cx,cy); x.lineTo(cx-sx*L,cy); } x.stroke(); }
    x.globalAlpha=1; }
  CUR.pings=CUR.pings.filter(p=>p.t<P); }
