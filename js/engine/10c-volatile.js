'use strict';
/* ---------- What blows up: fuel drums and gas bottles (Dec 2026) ----------
   Pieces of furniture (js/content/maps/_furniture.js) with boom:{hp, r, dmg, fires}: cover and danger at once. In a game each of them is also an entity
   (BUILDINGS.volatile, faction 'none'), so it has health and you can shoot at it: right-click, or A and a click. Nobody ever picks one as a target by
   himself; what sets it off is an order, a round that goes past its target (VOLATILE.stray), acid, grenades, flame, burning ground and another blast.
   Below burnAt of its health it catches fire and burns out by itself; at 0 it goes up after a short fuse. The blast hits everyone near it, your own
   men too, not through rock or walls, and sets off its neighbours a moment later. Then its tiles are free and a black patch stays.
   The piece itself (its picture and 3D model) belongs to the map; f.gone says it blew up in this game. G.blown keeps that for a saved game. */
const VOLATILE = {
  stray:0.1, strayR:1,           /* the chance that a round hits a drum beside its target, and how near the drum must stand (tiles from its edge) */
  burnAt:0.55, burn:0.11,        /* below this share of its health it burns, and loses this share of it per second */
  fuse:0.45, chain:0.35,         /* seconds from the last hit to the blast · extra delay (at most) when another blast set it off */
  own:0.8, wall:0.5,             /* share of the damage on soldiers, and on structures (a hive too) */
  edge:0.4 };                    /* share of the damage at the rim of the blast */
const isVolatile=e=>!!e&&e.type==='volatile';
const volKey=f=>f.k+','+f.x+','+f.y;
function volPiece(b){ return (G.map.furn||[]).find(f=>volKey(f)===b.vk)||null; }
function volBlock(f,on){ const m=G.map; for(const [x,y] of f.tiles){ if(x<0||y<0||x>=m.w||y>=m.h) continue; const i=y*m.w+x; G.block[i]=on?2:(m.walk[i]?0:1); m.fmask[i]=on?FURN_FIRE[FURNITURE[f.k].fire]:0; } }
function volMake(f){ const D=FURNITURE[f.k].boom, b=makeBuilding('volatile','none',f.x,f.y,true); b.x=f.cx*TILE; b.y=f.cz*TILE; b.r=Math.max(f.w,f.h)*TILE*0.42; b.hp=b.maxHp=D.hp; b.vk=volKey(f); b.size=Math.min(f.w,f.h); b.box=[f.x,f.y,f.w,f.h]; b.name=FURNITURE[f.k].name; volBlock(f,true); return b; }
/* a new game: every one whole again (the map object is shared between games) */
function volSpawn(){ G.blown=[]; for(const f of G.map.furn||[]) if(FURNITURE[f.k].boom){ f.gone=false; volMake(f); } }
/* after loading a save: what blew up stays gone; a map that got new pieces since then gets them, where nothing of yours stands */
function volSync(){ const m=G.map; G.blown=G.blown||[]; if(!(m.furn||[]).length) return;
  for(let i=0;i<G.block.length;i++) if(G.block[i]!==2) G.block[i]=m.walk[i]?0:1;
  const have=new Set(), gone=new Set(G.blown.map(q=>q.vk)); for(const e of G.ents) if(isVolatile(e)&&!e.dead){ if(volPiece(e)&&!gone.has(e.vk)) have.add(e.vk); else { e.dead=true; for(let y=e.box[1];y<e.box[1]+e.box[3];y++) for(let x=e.box[0];x<e.box[0]+e.box[2];x++) G.block[y*m.w+x]=m.walk[y*m.w+x]?0:1; } }
  for(const f of m.furn) if(FURNITURE[f.k].boom){ const k=volKey(f); f.gone=gone.has(k); if(f.gone){ volBlock(f,false); continue; } if(have.has(k)){ volBlock(f,true); continue; }
    if(f.tiles.some(([x,y])=>G.block[y*m.w+x])){ f.gone=true; G.blown.push({vk:k,clean:true}); for(const [x,y] of f.tiles) m.fmask[y*m.w+x]=0; } else volMake(f); } }
/* damage() sends every hit on one here */
function volHit(b,amt,src){ if(b.dead||b.fuse!=null) return; b.hp-=amt; b.flash=0.07; b.hitAt=G.time; if(src&&src.faction&&src.faction!=='none') b.lit=src.faction;
  if(b.hp<=0){ b.hp=0; b.fuse=VOLATILE.fuse+(src&&src.blast?Math.random()*VOLATILE.chain:0); SFX.play('hiss',b.x,b.y); } }
/* from updateBuilding: burning, the fuse, the blast */
function volTick(b,dt){ const D=FURNITURE[(b.vk||'').split(',')[0]]; if(!D||!D.boom){ b.dead=true; return; } const hot=b.fuse!=null||b.hp<b.maxHp*VOLATILE.burnAt; if(!hot) return;
  if(animOnScreen(b.x,b.y)&&animSeen(b.x,b.y)&&Math.random()<dt*(b.fuse!=null?60:26)){ const w=b.box[2]*TILE*0.32, h=b.box[3]*TILE*0.25; G.fx.push({k:'ember',x:b.x+rand(-w,w),y:b.y-10+rand(-h,h),vx:rand(-20,20),vy:rand(-95,-40),t:0.5,max:0.5,col:D.boom.gas?pick(['#cfe8ff','#8fc4ff','#ffd27a']):pick(['#ffe08a','#ff8a2a','#ffd23f'])}); if(Math.random()<0.35) G.fx.push({k:'dust',x:b.x+rand(-w,w),y:b.y-16,vx:rand(-6,6),vy:-22,t:1.1,max:1.1,r0:2,r1:9,col:'#1f1d1f'}); }
  if(b.fuse==null){ b.hp-=b.maxHp*VOLATILE.burn*dt; if(b.hp<=0) volHit(b,1,null); return; }
  b.fuse-=dt; if(b.fuse<=0) volBlow(b); }
function volBlow(b){ if(b.dead) return; if(typeof V3!=='undefined') V3.blastAt=performance.now(); const f=volPiece(b), D=FURNITURE[b.vk.split(',')[0]].boom, R=D.r*TILE, V=VOLATILE; b.dead=true; b.hp=0;
  if(f){ f.gone=true; volBlock(f,false); } (G.blown=G.blown||[]).push({vk:b.vk,x:b.x,y:b.y,r:R}); if(G.sel.includes(b)){ G.sel=G.sel.filter(e=>e!==b); G.selDirty=true; }
  const at={x:b.x,y:b.y,kind:'building',type:'volatile',tx:b.tx,ty:b.ty,size:1};
  for(const e of G.ents){ if(e.dead||e.kind==='crate'||e.kind==='body'||!e.def||e.hidden||(e.def.scenery&&!isVolatile(e))) continue; const d=Math.max(0,Math.hypot(e.x-b.x,e.y-b.y)-(e.kind==='building'?e.r:0)); if(d>=R||fireBlocked(at,e)) continue;
    const by=b.lit&&b.lit!==e.faction?b.lit:'none', k=1-(1-V.edge)*d/R; damage(e,D.dmg*k*(isVolatile(e)?1:e.kind==='building'?V.wall:isSoldier(e)?V.own:1),{faction:by,dead:true,blast:true}); }
  for(const q of G.ents) if(!q.dead&&q.kind==='body'&&Math.hypot(q.x-b.x,q.y-b.y)<R*0.6) burnBody(q);
  G.fx.push({k:'fuel',x:b.x,y:b.y,t:1.5,max:1.5,r:R,gas:!!D.gas,s:b.id}); nadeBlast(b.x,b.y,R*0.42); SFX.play('boom',b.x,b.y); if(animOnScreen(b.x,b.y)){ G.shake=Math.max(G.shake||0,0.35+D.r*0.12); hitstop(b.x,b.y,0.8); }
  for(let i=0;i<18+D.r*8;i++) G.fx.push({k:'ember',x:b.x+rand(-8,8),y:b.y-6,vx:rand(-190,190),vy:rand(-230,20),t:rand(.4,1.1),max:1.1,col:D.gas?pick(['#cfe8ff','#ffffff','#ffd23f','#8fc4ff']):pick(['#ff8a2a','#ffd23f','#ffffff','#ff5a2a'])});
  debrisBurst(b.x,b.y,8+Math.round(D.r*5),['#93402f','#41627c','#6f7376','#3b4047'],150);
  addDecal(b.x,b.y,R*0.55,'rgba(10,10,12,.7)');
  for(let i=0;i<D.fires;i++){ const a=i*2.4+b.id, d=D.fires>1?rand(0.35,0.6)*R*0.75:0; const x=b.x+Math.cos(a)*d, y=b.y+Math.sin(a)*d; if(walkableP(x,y)) groundFire(x,y,{faction:b.lit||'none',dead:true}); } }
/* the fireball: a dozen balls of fire that swell, rise and go out as soot. Tiles from the middle, height, size, colour, how solid; drawn by 17 (2D) and 33c (3D) */
function volFire(f){ const k=1-f.t/f.max, R=f.r/TILE, out=[]; for(let i=0;i<13;i++){ const h=n=>hash2(i,f.s,n), q=k*1.25-0.18*h(1); if(q<=0||q>=1) continue; const e=1-Math.pow(1-q,3), a=i*2.4+f.s, d=R*(0.08+0.42*h(2))*e, sz=R*(0.3+0.32*h(3))*Math.min(1,q*7)*(1-q*0.35), g=f.gas?q*1.5:q;
    out.push({ x:Math.cos(a)*d, z:Math.sin(a)*d, y:sz*0.5+R*(0.1+0.4*h(4))*e, sz, soot:g>0.55, col:g<0.12?(f.gas?'#e8f4ff':'#fff0c0'):g<0.3?'#ffb04a':g<0.55?'#e0601e':g<0.75?'#4a2a20':'#262224', a:g<0.55?0.85*(1-g*0.6):0.6*(1-q) }); } return out; }
/* a splash (grenade, acid, flame) reaches it as well: radius in pixels */
function volSplash(x,y,r,dmg,src,skip){ for(const e of G.ents) if(isVolatile(e)&&!e.dead&&e!==skip&&Math.hypot(e.x-x,e.y-y)<=r+e.r*0.7) damage(e,dmg,src); }
/* a round at t can hit the drum he stands beside */
function volStray(u,t,dmg){ if(isVolatile(t)||!(G.map.furn||[]).length||Math.random()>VOLATILE.stray) return; for(const e of G.ents) if(isVolatile(e)&&!e.dead&&Math.hypot(e.x-t.x,e.y-t.y)<e.r+VOLATILE.strayR*TILE){ damage(e,dmg,u); if(animOnScreen(e.x,e.y)) for(let i=0;i<4;i++) G.fx.push({k:'spark',x:e.x+rand(-8,8),y:e.y-rand(4,14),vx:rand(-60,60),vy:rand(-70,-10),t:0.3,max:0.3,col:pick(['#ffe2a8','#ffffff'])}); return; } }
/* 2D: the whole ones, under everything that lives (the other furniture is painted into the ground itself) */
function drawVolatiles(vx0,vy0,vx1,vy1){ for(const f of G.map.furn||[]){ if(!FURNITURE[f.k].boom||f.gone) continue; const x=f.cx*TILE, y=f.cz*TILE; if(x>vx0&&x<vx1&&y>vy0&&y<vy1) furnDraw(ctx,f,TILE); } }
/* what a blast leaves: a burnt patch with splinters, for the rest of the game; on the ground in 2D and 3D */
function drawBlown(){ for(const q of G.blown||[]){ if(q.clean||!animOnScreen(q.x,q.y)||!animSeen(q.x,q.y)) continue; const s=Math.round(q.x+q.y); ctx.fillStyle='rgba(9,9,11,.2)'; for(let i=0;i<9;i++){ const a=i*2.4, d=q.r*0.28*hash2(i,s,3), r=q.r*(0.16+0.2*hash2(i,s,4)); ctx.beginPath(); ctx.ellipse(q.x+Math.cos(a)*d,q.y+Math.sin(a)*d*0.8,r,r*0.75,a,0,7); ctx.fill(); }
    for(let i=0;i<14;i++){ const a=hash2(i,s,5)*6.28, d=q.r*(0.1+0.55*hash2(i,s,6)), w=1.5+3.5*hash2(i,s,7); ctx.fillStyle=['#5f2c20','#2c3238','#4a4e52','#1a1c20'][i%4]; ctx.save(); ctx.translate(q.x+Math.cos(a)*d,q.y+Math.sin(a)*d*0.8); ctx.rotate(a*3); ctx.fillRect(-w,-1,w*2,2.2); ctx.restore(); } } }
