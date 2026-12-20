'use strict';
/* ---------- 2s. input ---------- */
function toWorld(sx,sy){ const z=zoom2(); return {x:Math.round(sx/z+G.cam.x), y:Math.round(sy/z+G.cam.y)}; }
cv.addEventListener('contextmenu',e=>e.preventDefault());
$('#hud').addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerdown',e=>{
  if(G&&afterDefeat()&&(ui.mode==='game'||ui.mode==='end')){ stopFollow(); ui.pan={x:e.clientX,y:e.clientY,cam:{...G.cam}}; cv.setPointerCapture(e.pointerId); e.preventDefault(); return; }   /* watching after a defeat: any drag pans the camera */
  if(ui.mode!=='game'||!G||G.over) return; cv.setPointerCapture(e.pointerId);
  const w=toWorld(e.clientX,e.clientY); ui.shift=e.shiftKey;   /* Shift on a right-click: add to a Pyro's Cremate list (smartCommand) */
  if(e.pointerType==='touch'){ ui.drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,touch:true,cam:{...G.cam}}; return; }
  if(e.button===1){ ui.pan={x:e.clientX,y:e.clientY,cam:{...G.cam}}; e.preventDefault(); return; }
  if(e.button===2&&(ui.burrow||ui.rallyPick)){ ui.burrow=false; ui.rallyPick=false; cv.classList.remove('amove'); G.selDirty=true; return; }
  if(e.button===2&&ui.flare){ ui.flare=false; cv.classList.remove('amove'); G.selDirty=true; return; }
  if(e.button===2){ if(ui.picking){ ui.picking=null; cv.classList.remove('amove'); G.selDirty=true; return; } if(ui.placing){ ui.placing=null; G.selDirty=true; return; } if(ui.amove){ ui.amove=false; cv.classList.remove('amove'); G.selDirty=true; return; } if(G.side==='corps'&&canFace()){ ui.rdrag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,wx:w.x,wy:w.y}; return; } smartCommand(w.x,w.y); return; }
  if(e.button===0){
    if(ui.placing){ tryPlace(e.shiftKey); return; }
    if(ui.picking==='cremate'){ const b=bodyAt(w.x,w.y); if(!e.shiftKey||!b){ ui.picking=null; cv.classList.remove('amove'); } G.selDirty=true;   /* Shift keeps picking: one body after another */
      if(b) cremateOrder(myUnits(),b,e.shiftKey); else toast('Click a body: a fallen soldier or a carcass.'); return; }
    if(ui.picking==='dismantle'){ const b=dismantlableAt(w.x,w.y); if(!e.shiftKey||!b){ ui.picking=null; cv.classList.remove('amove'); } G.selDirty=true;   /* Shift keeps picking: one Barricade after another */
      if(b) dismantleOrder(myUnits(),b,e.shiftKey); else toast('Click one of your Barricades.'); return; }
    if(ui.picking){ const s=packableAt(w.x,w.y); ui.picking=null; cv.classList.remove('amove'); G.selDirty=true;
      if(s) packSentry(s); else toast('Click one of your Sentry Guns or Barricades.'); return; }
    if(ui.flare){ throwFlare(w.x,w.y); return; }
    if(ui.burrow){ burrowAt(w.x,w.y); return; }
    if(ui.rallyPick){ ui.rallyPick=false; cv.classList.remove('amove'); setRallyOrTeam(w.x,w.y); return; }
    if(ui.amove){ attackMoveAt(w.x,w.y); return; }
    ui.drag={x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY,box:false,shift:e.shiftKey};
  }
});
function attackMoveAt(wx,wy){ if(G.side==='swarm'){ sendWave(wx,wy); return; } const t=entityAt(wx,wy,e=>e.faction!=='corps'&&e.kind!=='crate'); const units=myUnits(); leaveFormation(units); if(units.length) orderMark(wx,wy,true);
  const squad=units.filter(u=>!u.def.heal), medics=units.filter(u=>u.def.heal);
  for(const u of units){ u.stance = u.def.damage&&!u.def.heal ? 'attack' : null; u.quiet=false; }   /* an attack order also lifts hold fire */   /* the attack stance stays on for later moves; Medics drop a defensive stance and follow */
  if(!t && squad.length && sharedForm(units)) moveGroup(units,wx,wy,'amove');   /* a squad in formation attack-moves as one body: its Medics walk in their place and heal on the way */
  else if(t&&squad.length){ if(!attackInFormation(units,t,'amove')) engageTarget(units,t); }   /* a squad in formation marches up in its shape first, then attacks */
  else { if(squad.length) moveGroup(squad,wx,wy,'amove');
    for(const u of medics){ if(squad.length){ u.order={type:'support',squad}; u.path=null; } else moveGroup([u],wx,wy,'move'); } }
  SFX.play('attack'); startFollow(); G.pings.push({x:wx,y:wy,t:2.4,col:'#ff5a4f'}); ui.amove=false; cv.classList.remove('amove'); G.selDirty=true; }
window.addEventListener('pointermove',e=>{
  ui.mouse.x=e.clientX; ui.mouse.y=e.clientY; ui.mouse.inWin=true;
  ui.mouse.overBtn=!!(e.target&&e.target.closest&&e.target.closest('button,a,input,select,label,[role=button]'));   /* no edge scrolling while pointing at a button */
  if(G){ const w=toWorld(e.clientX,e.clientY); ui.mouse.wx=w.x; ui.mouse.wy=w.y; }
  if(ui.pan&&G){ stopFollow(); G.cam.x=ui.pan.cam.x-(e.clientX-ui.pan.x)/zoom2(); G.cam.y=ui.pan.cam.y-(e.clientY-ui.pan.y)/zoom2(); clampCam(); }
  if(ui.rdrag){ ui.rdrag.x1=e.clientX; ui.rdrag.y1=e.clientY; }
  if(ui.drag){ ui.drag.x1=e.clientX; ui.drag.y1=e.clientY;
    if(ui.drag.touch){ if(Math.hypot(ui.drag.x1-ui.drag.x0,ui.drag.y1-ui.drag.y0)>10) ui.drag.panning=true; if(ui.drag.panning&&G){ stopFollow(); G.cam.x=ui.drag.cam.x-(ui.drag.x1-ui.drag.x0)/zoom2(); G.cam.y=ui.drag.cam.y-(ui.drag.y1-ui.drag.y0)/zoom2(); clampCam(); } }
    else if(Math.abs(ui.drag.x1-ui.drag.x0)+Math.abs(ui.drag.y1-ui.drag.y0)>6) ui.drag.box=true; }
  if(mmDrag) minimapPointer(e);
  showTip(e);
});
document.addEventListener('pointerleave',()=>{ ui.mouse.inWin=false; });
window.addEventListener('blur',()=>{ ui.mouse.inWin=false; ui.keys={}; });
window.addEventListener('pointerup',e=>{
  mmDrag=false; if(ui.pan){ ui.pan=null; return; } ui.shift=e.shiftKey;
  if(ui.rdrag){ const r=ui.rdrag; ui.rdrag=null; if(!G||ui.mode!=='game') return;
    if(Math.hypot(r.x1-r.x0,r.y1-r.y0)>18) moveFacing(r.wx,r.wy,Math.atan2(r.y1-r.y0,r.x1-r.x0)); else smartCommand(r.wx,r.wy); return; }
  const d=ui.drag; ui.drag=null; if(!d||!G||ui.mode!=='game') return;
  if(d.touch){ if(d.panning) return; const w=toWorld(d.x1,d.y1); const hit=entityAt(w.x,w.y,e=>e.faction===G.side);
    if(hit){ selectEntities([hit],false); } else if(myUnits().length){ if(ui.placing) tryPlace(false); else smartCommand(w.x,w.y); } else { const any=entityAt(w.x,w.y); selectEntities(any?[any]:[],false); } return; }
  if(d.box){
    const a=toWorld(Math.min(d.x0,d.x1),Math.min(d.y0,d.y1)), b=toWorld(Math.max(d.x0,d.x1),Math.max(d.y0,d.y1));
    const inBox=G.ents.filter(e=>!e.dead&&e.faction===G.side&&e.x>=a.x&&e.x<=b.x&&e.y-6>=a.y&&e.y-6<=b.y);
    const units=inBox.filter(e=>e.kind==='unit'); selectEntities(units.length?units:inBox.filter(e=>e.kind==='building').slice(0,1),d.shift);
  } else {
    const w=toWorld(d.x1,d.y1); const hit=entityAt(w.x,w.y,e=>e.kind!=='crate');
    if(!hit){ if(!d.shift) selectEntities([],false); return; }
    if(d.shift&&isGrazer(hit)&&petOrder(myUnits(),hit)) return;   /* Shift + click on a grazer: pet her (09b-pets.js) */
    const now=performance.now();
    if(hit.faction===G.side && ui.lastClick.id===hit.id && now-ui.lastClick.t<350){
      const same=G.ents.filter(e=>!e.dead&&e.faction===G.side&&e.type===hit.type&&e.x>G.cam.x&&e.x<G.cam.x+viewW()&&e.y>G.cam.y&&e.y<G.cam.y+viewH()); selectEntities(same,d.shift);
    } else if(d.shift && hit.faction===G.side){ if(G.sel.includes(hit)){ G.sel=G.sel.filter(x=>x!==hit); G.selDirty=true; uiUsed('shiftdel'); } else { selectEntities([hit],true); uiUsed('shiftadd'); } }
    else selectEntities([hit],false);
    ui.lastClick={id:hit.id,t:now};
  }
});
// minimap
let mmDrag=false;
function minimapPointer(e){ const r=mm.getBoundingClientRect(), p=mmFrom(mmView(),e.clientX-r.left,e.clientY-r.top), W=G.map.w*TILE, H=G.map.h*TILE;   /* turned along with the 3D camera (mmView in 17-rendering.js) */
  const x=clamp(p.x,0,W), y=clamp(p.y,0,H); return { x, y, on:p.x>=0&&p.y>=0&&p.x<=W&&p.y<=H, move:()=>{ stopFollow(); centerOn(x,y); } }; }
mm.addEventListener('pointerdown',e=>{ if(!G) return; e.preventDefault(); const p=minimapPointer(e); if(!p.on) return; if(e.button===2){ if(!G.over) smartCommand(p.x,p.y); return; } mmDrag=true; p.move(); });   /* the black beside the map does nothing */
mm.addEventListener('pointermove',e=>{ if(mmDrag&&G) minimapPointer(e).move(); });
// HUD clicks (delegated, on pointerdown so rebuilt markup never swallows a click)
$('#cmdcard').addEventListener('pointerdown',e=>{ const b=e.target.closest('[data-cmd]'); if(!b) return; e.preventDefault(); const c=CMDS[+b.dataset.cmd]; if(c){ flashCmd(c); c.act(e); } G.selDirty=true; });
$('#selection').addEventListener('pointerdown',e=>{ const q=e.target.closest('[data-cancel]'); if(q){ const b=G.sel[0]; if(b) cancelTrain(b,+q.dataset.cancel); return; }
  const gh=e.target.closest('[data-type]'); if(gh){ selectEntities(G.sel.filter(x=>!x.dead&&x.type===gh.dataset.type),false); return; }
  const o=e.target.closest('[data-only]'); if(o){ const ent=G.sel.find(x=>x.id===+o.dataset.only); if(ent){ selectEntities([ent],false); if(e.detail>1) centerOn(ent.x,ent.y); } } });
/* hovering a soldier in the selection panel lights him up on the map (a group header lights up the whole group) */
$('#selection').addEventListener('pointerover',e=>{ if(!G) return; const o=e.target.closest('[data-only]'), gh=e.target.closest('[data-type]');
  ui.hover = o ? {id:+o.dataset.only} : gh ? {type:gh.dataset.type} : null; });
$('#selection').addEventListener('pointerleave',()=>{ ui.hover=null; });
$('#btn-menu').addEventListener('click',()=>pause(true));
const soundLabel=()=>{ $('#btn-sound').textContent=SFX.muted?'Sound off':'Sound on'; };
$('#btn-sound').addEventListener('click',()=>{ uiUsed('sound'); SFX.toggle(); soundLabel(); if(SFX.muted){ BRIEF_VOICE.stop(); if(window.speechSynthesis) speechSynthesis.cancel(); } }); soundLabel();
const followLabel=()=>{ $('#btn-follow').textContent=ui.follow?'Follow on':'Follow off'; };
function toggleFollow(){ uiUsed('follow'); ui.follow=!ui.follow; store.set('hc-follow',ui.follow); if(!ui.follow) stopFollow(); followLabel(); toast(ui.follow?'Camera follows your squad.':'Camera follow off.',true); }
$('#btn-follow').addEventListener('click',toggleFollow); followLabel();
$('#btn-cam-up').addEventListener('click',()=>stepCamHeight(-1)); $('#btn-cam-down').addEventListener('click',()=>stepCamHeight(1));   /* the same as the − and + keys */
$('#btn-voices').addEventListener('click',()=>toggleVoices());   /* label set at boot (23-main-loop.js) */
$('#btn-speed').addEventListener('click',()=>{ if(!G) return; uiUsed('speed'+(G.speed===1?'1.5':G.speed===1.5?'2':'1')); G.speed=G.speed===1?1.5:G.speed===1.5?2:1; $('#btn-speed').textContent=G.speed+'×'; });
function showTip(e){ const tip=$('#tooltip'); const el=e.target.closest&&e.target.closest('[data-tip]'); if(!el){ tip.hidden=true; return; }
  const [t,b]=el.dataset.tip.split('|'); tip.innerHTML=`<b>${t}</b>${b||''}`; tip.hidden=false; const r=tip.getBoundingClientRect();
  tip.style.left=clamp(e.clientX+14,8,innerWidth-r.width-8)+'px'; tip.style.top=clamp(e.clientY-r.height-14,8,innerHeight-r.height-8)+'px'; }
window.addEventListener('keydown',e=>{
  if(e.target&&e.target.closest&&e.target.closest('#dev')) return;   /* typing in the dev panel */
  if(G&&afterDefeat()&&ui.mode==='end'&&e.key.startsWith('Arrow')){ ui.keys[e.key]=true; e.preventDefault(); return; }   /* arrow keys pan while you watch after a defeat */
  if(ui.mode!=='game'||!G) { if(e.key==='Escape'&&ui.mode==='pause'){ if($('#s-pause').hidden) show('pause'); else pause(false); } return; }   /* Esc in the Field Manual (from pause) goes back to the pause menu */
  if(e.key==='Enter'&&G.vars&&G.vars.cardOpen){ e.preventDefault(); tutConfirm(); return; }   /* a training card is open: Enter closes it, every other key still plays */
  ui.keys[e.key]=true;
  if(G.over) return;
  const k=e.key.toLowerCase();
  if(e.key==='Escape'&&(ui.burrow||ui.rallyPick)){ ui.burrow=false; ui.rallyPick=false; cv.classList.remove('amove'); G.selDirty=true; return; }
  if(e.key==='Escape'&&ui.flare){ ui.flare=false; cv.classList.remove('amove'); G.selDirty=true; return; }
  if(e.key==='Escape'){ if(ui.picking){ ui.picking=null; cv.classList.remove('amove'); G.selDirty=true; } else if(ui.placing){ ui.placing=null; G.selDirty=true; } else if(ui.amove){ ui.amove=false; cv.classList.remove('amove'); G.selDirty=true; } else pause(true); return; }
  if(k==='p'){ pause(true); return; }
  if(k==='c' && !e.ctrlKey && !e.metaKey){ toggleFollow(); return; }
  if(k==='o' && !e.ctrlKey && !e.metaKey){ toggleVoices(); return; }
  /* control groups 1–5, by key position so AZERTY works too: Ctrl+N saves the selection as group N, Ctrl+Shift+N adds it to group N,
     N selects the group (twice: the camera jumps to it). A soldier may be in more than one group. */
  const gm=/^(?:Digit|Numpad)([1-5])$/.exec(e.code||''); if(gm){ const n=gm[1]; e.preventDefault();
    if(e.ctrlKey||e.metaKey){ const cur=(G.groups[n]||[]).filter(x=>!x.dead);
      G.groupForm=G.groupForm||{};
      if(e.shiftKey){ G.groups[n]=[...new Set([...cur,...G.sel])]; if(!G.groupForm[n]) G.groupForm[n]=sharedForm(G.groups[n].filter(x=>x.kind==='unit')); uiUsed('groupadd'); toast(`Added to group ${n}: ${G.groups[n].length} now.`,true); }
      else { G.groups[n]=[...G.sel]; G.groupForm[n]=sharedForm(G.sel.filter(x=>x.kind==='unit')); uiUsed('groupsave'); toast(`Group ${n} saved (${G.sel.length})${G.groupForm[n]?`, in ${FORMATIONS[G.groupForm[n].shape].name} formation`:''}.`,true); }
      G.selDirty=true; }
    else { const g=(G.groups[n]||[]).filter(x=>!x.dead); if(g.length){ const again=G.sel.length===g.length&&g.every(x=>G.sel.includes(x)); selectEntities(g,false); uiUsed('groupsel'); if(again) centerOn(g[0].x,g[0].y);
        /* the group remembers its formation: back into it if they are not in it now */
        const f=(G.groupForm||{})[n], us=myUnits(); if(f&&us.length>1&&!us.every(u=>u.formation===f)&&(f.shape!=='custom'||customForm())){ groupFormUp(us,f); uiUsed('groupform'); toast(`Group ${n}: back in ${FORMATIONS[f.shape].name} formation.`,true); } } }
    return; }
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&k==='a'){ e.preventDefault(); selectAllUnits(); return; }   /* Ctrl+A: every unit of yours (by the letter, so AZERTY works too) */
  if(e.key===' '){ e.preventDefault(); if(G.side==='swarm'&&batchReleaseAll()) return; if(G.alert) centerOn(G.alert.x,G.alert.y); return; }   /* Swarm: Space hatches the batches now */
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  const zk=camHeightKey(e); if(zk){ e.preventDefault(); stepCamHeight(zk); return; }
  if(k==='n'&&G.mission.training){ G.vars.skip=true; toast('Step skipped.',true); return; }   /* training: skip a step */
  const c=CMDS.find(c=>c.key.toLowerCase()===k); if(c){ e.preventDefault(); if(!e.repeat) flashCmd(c); c.act(e); G.selDirty=true; }
});
window.addEventListener('keyup',e=>{ ui.keys[e.key]=false; });
/* Camera height (+ closer, − higher up, 0 back to normal). The point in the middle of the screen stays put. */
function camHeightKey(e){ const c=e.code||'';
  if(e.key==='+'||e.key==='='||c==='NumpadAdd') return 1;   /* by the character, so QWERTY and (Belgian) AZERTY both work */
  if(e.key==='-'||e.key==='_'||c==='NumpadSubtract') return -1;
  if(c==='Digit0'||c==='Numpad0') return 'reset'; return 0; }
function stepCamHeight(d){ if(!G) return; uiUsed('zoom');
  if(typeof v3Active==='function'&&v3Active()){ const V=VIEW3D; V.dist=d==='reset'?17:clamp(V.dist*(d>0?1/1.12:1.12),V.minDist,V.maxDist); store.set('hc-dist3d',V.dist); return; }
  const c=viewCenter(); ui.zoom=d==='reset'?1:clamp(zoom2()*(d>0?ZOOM2D.step:1/ZOOM2D.step),ZOOM2D.min,ZOOM2D.max); store.set('hc-zoom',ui.zoom); centerOn(c.x,c.y); }
/* Camera follow: after a move or attack order the camera glides along with the selected squad.
   Scrolling the map yourself pauses following until your next order. Toggle with C or the Follow button. */
function startFollow(){ endShowcase(); if(ui.follow&&G) G.following=true; }
function stopFollow(){ if(G){ G.following=false; endShowcase(); } }
/* Edge scrolling (Dec 2026, calmer): the camera only starts to move once the pointer has rested EDGE.delay s at the screen edge,
   then speeds up over EDGE.ramp s to full speed. Never over a button (Menu, Follow, the command card …), so reaching for one
   near the edge no longer shoots the map away. edgeDir() is the raw direction (also used for the arrow cursor), edgeScroll(dt) the factor. */
const EDGE = { px:10, delay:0.35, ramp:0.6, speed:760 };
const EDGE_ST = { t:0, dx:0, dy:0 };
function edgeDir(){ if(!ui.mouse.inWin||ui.mouse.overBtn||ui.overDev||ui.drag||ui.pan||mmDrag||!matchMedia('(pointer:fine)').matches) return null;
  const e=EDGE.px, x=ui.mouse.x<e?-1:ui.mouse.x>ui.vw-e?1:0, y=ui.mouse.y<e?-1:ui.mouse.y>ui.vh-e?1:0; return x||y?{x,y}:null; }
function edgeScroll(dt,block){ const d=block?null:edgeDir();
  if(!d){ EDGE_ST.t=0; EDGE_ST.dx=EDGE_ST.dy=0; return {x:0,y:0}; }
  if(d.x!==EDGE_ST.dx||d.y!==EDGE_ST.dy){ EDGE_ST.t=0; EDGE_ST.dx=d.x; EDGE_ST.dy=d.y; }   /* a new direction starts slow again */
  EDGE_ST.t+=dt; const k=EDGE_ST.t<EDGE.delay?0:Math.min(1,(EDGE_ST.t-EDGE.delay)/Math.max(0.01,EDGE.ramp));
  return {x:d.x*k*k, y:d.y*k*k}; }   /* eased in: slow at first */
function updateCamera(dt){
  if(!G||!(ui.mode==='game'||ui.mode==='end'&&afterDefeat())) return; let vx=0, vy=0; const sp=760*dt/zoom2();   /* higher up, the same swipe crosses more map */
  if(ui.keys.ArrowLeft) vx-=sp; if(ui.keys.ArrowRight) vx+=sp; if(ui.keys.ArrowUp) vy-=sp; if(ui.keys.ArrowDown) vy+=sp;
  { const e=edgeScroll(dt), es=EDGE.speed*dt/zoom2(); vx+=e.x*es; vy+=e.y*es; }
  if(vx||vy){ stopFollow(); G.cam.x+=vx; G.cam.y+=vy; clampCam(); }
  else if(G.show||(G.showQ&&G.showQ.length&&G.time>=SHOWCASE.delay)){ if(!G.paused) showcaseStep(dt); }
  else if(G.following && !G.paused){
    let us=myUnits();
    if(G.side==='swarm'){ us=selSwarm(); if(!us.length&&avatarAlive()&&G.avatar.kind==='unit') us=[G.avatar]; }   /* the Brood: the camera follows what you selected; your own creature only when nothing is selected (Nov 2026: it used to follow the Husk, beside the Seedling, even while you steered other brood) */
    if(!us.length){ stopFollow(); return; }
    const cx=us.reduce((s,u)=>s+u.x,0)/us.length, cy=us.reduce((s,u)=>s+u.y,0)/us.length;
    const tx=cx-viewW()/2, ty=cy-viewPlayH()/2, k=Math.min(1,dt*3.5);
    G.cam.x+=(tx-G.cam.x)*k; G.cam.y+=(ty-G.cam.y)*k; clampCam();
  }
  const w=toWorld(ui.mouse.x,ui.mouse.y); ui.mouse.wx=w.x; ui.mouse.wy=w.y;
}

/* Showcase: at the start of a mission the camera glides to something worth knowing about (an ancient egg, the crashed Osprey),
   holds there a moment with the fog lifted around it, then glides back to the squad and follows it again.
   Any camera move of your own, a new selection or an order ends it at once. The thing keeps a marker (addShowcase) until it is
   gone or reached. A saved game does not replay it (show/showQ are not saved). */
const SHOWCASE = { delay:0.8, glide:3, hold:3, reveal:3 };
function addShowcase(x,y,id,label,col){ G.markers=G.markers.filter(m=>m.id!==id); G.markers.push({id,x,y,label,col}); (G.showQ=G.showQ||[]).push({x,y,col}); }
function endShowcase(){ if(G&&G.show){ G.show=null; G.showQ=[]; } }
/* where the camera goes back to after the tour: your selected soldiers; playing the Swarm, the gathering point (Dec 2026: it used to stay at the last point, as no soldier is selected there); else the start point */
function showcaseHome(){ const us=myUnits(); if(us.length) return { x:us.reduce((s,u)=>s+u.x,0)/us.length, y:us.reduce((s,u)=>s+u.y,0)/us.length };
  if(G.side==='swarm'&&G.swarm&&G.swarm.rally) return G.swarm.rally;
  const m=G.mission, c=m&&m.start&&ptWorld(m.start.camera||'P'); return c||null; }
function showcaseStep(dt){ const S=SHOWCASE;
  if(!G.show){ const p=G.showQ.shift(); G.show={phase:'go',t:0,p}; G.reveals.push({x:p.x,y:p.y,r:S.reveal,until:G.time+S.hold+2/S.glide+1,show:true}); computeFog(); }
  const sh=G.show; sh.t+=dt;
  if(sh.phase==='hold'){ if(sh.t>=S.hold){ if(G.showQ.length){ G.show=null; return; } sh.phase='back'; sh.t=0; } return; }
  let tx, ty; if(sh.phase==='go'){ tx=sh.p.x; ty=sh.p.y; }
  else { const h=showcaseHome(); if(!h){ G.show=null; return; } tx=h.x; ty=h.y; }
  const x0=G.cam.x, y0=G.cam.y, k=Math.min(1,dt*S.glide); G.cam.x+=(tx-viewW()/2-G.cam.x)*k; G.cam.y+=(ty-viewPlayH()/2-G.cam.y)*k; clampCam();
  if(Math.hypot(G.cam.x-x0,G.cam.y-y0)<0.6||sh.t>4){
    if(sh.phase==='go'){ sh.phase='hold'; sh.t=0; G.pings.push({x:sh.p.x,y:sh.p.y,t:0,col:sh.p.col||'#ffb347'}); }
    else { G.show=null; G.showQ=[]; if(ui.follow) G.following=true; } } }

$('#tut-ok').addEventListener('click',()=>tutConfirm()); $('#tut-prev').addEventListener('click',()=>tutPage(-1)); $('#tut-next').addEventListener('click',()=>tutPage(1));
$('#tut-practice').addEventListener('click',()=>tutPractice()); $('#tut-open').addEventListener('click',()=>tutReopen());
