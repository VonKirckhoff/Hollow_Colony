'use strict';
/* ---------- the background of the main menu and the briefing (Dec 2026): the Earth over the lunar horizon ----------
   Replaces the old sliding map. The camera stands on the moon and slides slowly sideways along the horizon, never tilting:
   three layers of crater rims pass at their own speed (the nearer, the faster), the sky barely moves.
   Main menu (and every screen but the briefing): the thin crescent of the dark missions' opening shot (skyEarthPic('crescent-soft')
   in 33e-view3d-sky.js: the same drawing, with earthshine on the night side and fewer city lights) and a band of the Milky Way.
   Briefing: the sky of that mission's 3D opening shot (its mood, SCENERY_MISSIONS in 33d): A half the Earth low over the horizon
   (normal missions, the rims lit in the mission's sun colour), B the crescent (dark missions, Maw Depths), C the eclipse (Blackout,
   Lights Out, Cold Harvest): the dark Earth in its red ring with corona and prominences, and every MENU_SKY.flare s the diamond
   ring flares (the bead blazes up, the fire brightens, the rims turn gold for a moment). A mission without sky (a cave) keeps
   the menu's crescent. The pictures are the same canvases as the 3D sky (SKY.pic). Changing view fades through black.
   Now and then a shooting star crosses the sky: every MENU_SKY.meteor.min to .max seconds, at random, never in the same place
   twice; most are short and faint, a few are bright fireballs that flare, break up and leave a fading trail. (On the real moon
   there is no air to burn them; this is the menu, not a mission.)
   Everything is drawn in code, a little at a time (MENU_SKY.budget ms per frame) until it is ready, then from a few canvases.
   With the system setting "reduce motion" the camera stands still, no stars fall and the diamond ring does not flare. */
const MENU_SKY = {
  speed:8,                                        /* pixels a second the nearest ridge slides by */
  glow:0.10,                                      /* the faint blue glow round the lit side of the Earth */
  flare:25,                                       /* seconds between two flares of the diamond ring (eclipse briefings) */
  fade:0.7,                                       /* seconds of the fade through black when the view changes (menu ⇄ briefing) */
  meteor:{ min:60, max:120, bright:0.15 },        /* seconds between shooting stars (random in between) and the share that are bright fireballs */
  budget:6,                                       /* ms per frame for drawing the sky while it is not ready */
  clear:{ gap:16, earth:1.15, eclipse:1.6, min:0.65, ease:3 },   /* keep the Earth out from behind the open screen's panels (msClearX): gap px from the panels' right edge, how far round the Earth to keep free (radii: earth, eclipse with its fire), the smallest it may shrink to fit (share of r), how fast it slides to a new spot */
  views:{   /* x, y: where the Earth stands (share of the screen), r: its radius (share of the shorter side), milky: the Milky Way's strength */
    menu:{ x:0.72, y:0.28, r:0.12, milky:1.4 },
    A:{ x:0.74, y:0.44, r:0.15, milky:0.75 },     /* half the Earth, low over the horizon */
    B:{ x:0.72, y:0.28, r:0.12, milky:1.4 },      /* the crescent */
    C:{ x:0.72, y:0.30, r:0.13, milky:1.05 }      /* the eclipse */
  }
};
const MENU_VIEW_LOOK = {   /* what a view draws (not tunable): the Earth's picture, which side is lit, the colour on the crater rims */
  menu:{ pic:'crescent-soft', lit:1, rim:'150,190,255' },
  A:{ pic:'half', lit:-1, rim:null },             /* rim: the mission's sun colour */
  B:{ pic:'crescent-soft', lit:1, rim:'150,190,255' },
  C:{ pic:'eclipse', lit:0, rim:'255,110,60', eclipse:true }
};
const MENU_LAYERS = [   /* y: base of the ridge (share of the height), amp: how high it rises, f: how wide its hills are, par: how fast it slides (1 = the nearest) */
  { y:0.65, amp:0.10, f:0.0038, par:0.12, col:'#262a33', rim:0.45, s:101 },
  { y:0.75, amp:0.12, f:0.0026, par:0.38, col:'#161920', rim:0.30, s:113 },
  { y:0.90, amp:0.12, f:0.0020, par:0.85, col:'#07080b', rim:0.18, s:127 }
];
const MS = { ex:null, clearAt:-1, clearR:0, t0:null, jobs:[], queued:{}, stars:{}, w:0, h:0, picAt:{}, view:null, viewAt:0, met:null, nextMet:null };
const msReduce=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };

/* ---------- the land: ridges from 1D noise, endless to both sides, with a crater rim now and then ---------- */
function msN1(x,s){ const i=Math.floor(x), f=x-i, u=f*f*(3-2*f); return hash2(i,0,s)*(1-u)+hash2(i+1,0,s)*u; }
function msRidge(x,s){ let t=0,a=1,n=0,f=1; for(let q=0;q<5;q++){ t+=a*msN1(x*f,s+q*13); n+=a; a*=0.5; f*=2.1; } return t/n; }
function msCrater(x,s){ const cell=Math.floor(x/1.7), c=hash2(cell,5,s); if(c<0.55) return 0; const cx=(cell+0.5)*1.7, w=0.35+hash2(cell,6,s)*0.4, d=(x-cx)/w;
  return Math.abs(d)<1?(1-d*d)*0.6*(Math.abs(d)>0.6?1:0.55+0.45*Math.abs(d)/0.6):0; }
function msLayerY(L,wx,H){ const k=wx*L.f; return H*L.y-H*L.amp*(Math.max(0,(msRidge(k,L.s)-0.3)*2.2)+msCrater(k,L.s)*0.6); }

/* ---------- the sky: stars and the Milky Way on a strip a bit wider than the screen (it slides very little) ---------- */
function* msStarsJob(W,H,mk){ const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  x.fillStyle='#020306'; x.fillRect(0,0,W,H);
  if(mk>0){ const gw=Math.ceil(W/4), gh=Math.ceil(H/4), g=document.createElement('canvas'); g.width=gw; g.height=gh; const gx=g.getContext('2d'), im=gx.createImageData(gw,gh);
    for(let j=0;j<gh;j++){ for(let i=0;i<gw;i++){ const u=i/gw, v=j/gh, d=(v-(0.15+u*0.55))/0.085, b=Math.exp(-d*d); let val=0;   /* a slanted band, dark lanes down its middle */
        if(b>0.01){ const f=skyN3(u*14,v*14,3,61)*0.6+skyN3(u*40,v*40,5,62)*0.4, lane=Math.max(0,Math.min(1,(skyN3(u*20,v*20,7,71)-0.47)*3))*Math.exp(-((d*1.9)**2)); val=b*(0.3+0.9*f**1.5)*(1-0.7*lane); }
        const k=(j*gw+i)*4; im.data[k]=val*52*mk; im.data[k+1]=val*50*mk; im.data[k+2]=val*50*mk; im.data[k+3]=255; }
      if(j%16===15) yield; }
    gx.putImageData(im,0,0); x.globalCompositeOperation='lighter'; x.imageSmoothingEnabled=true; x.drawImage(g,0,0,W,H); x.globalCompositeOperation='source-over'; }
  let sd=7; const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
  for(let q=0;q<W*H/900;q++){ const sx=rnd()*W, sy=rnd()*H, m=Math.pow(rnd(),3), t=rnd(), br=0.35+0.65*Math.min(1,m*1.8);
    const col=t<0.6?'255,255,255':t<0.85?'205,222,255':'255,225,190'; x.fillStyle=`rgba(${col},${br.toFixed(2)})`; const s=m>0.5?2:m>0.15?1.4:1; x.fillRect(sx,sy,s,s); }
  MS.stars[mk]=c; }
const MS_ECL=['eclipse','corona','flames1','flames2','burst'];
function msPicJob(k){ return k==='corona'?skyCoronaPic():k==='burst'?skyBurstPic():k.startsWith('flames')?skyFlamesPic(+k.slice(6)):skyEarthPic(k); }
function msNeeds(key){ const L=MENU_VIEW_LOOK[key]; return L.eclipse?MS_ECL:[L.pic]; }
/* queue what this view needs first, then (once that is drawn) the other views, so a briefing opens with its sky ready */
function msPrepare(W,H,key){ const w=Math.round(W*1.6), h=Math.round(H);
  if(Math.abs(w-MS.w)>W*0.15||Math.abs(h-MS.h)>H*0.15){ MS.w=w; MS.h=h; MS.stars={}; MS.jobs=MS.jobs.filter(j=>!j.stars); for(const k in MS.queued) if(k.startsWith('stars:')) delete MS.queued[k]; }
  const want=(k,front)=>{ const mk=MENU_SKY.views[k].milky, sk='stars:'+mk; const add=(id,mkJob,o)=>{ if(MS.queued[id]) return; MS.queued[id]=true; const j={ id, gen:mkJob(), ...o }; front?MS.jobs.unshift(j):MS.jobs.push(j); };
    if(!MS.stars[mk]) add(sk,()=>msStarsJob(w,h,mk),{ stars:true });
    if(typeof skyEarthPic==='function') for(const p of msNeeds(k)) if(!SKY.pic[p]) add('pic:'+p,()=>msPicJob(p)); };
  want(key,true); if(MS.jobs.length===0) for(const k of Object.keys(MENU_VIEW_LOOK)) want(k,false);
  const t0=performance.now(); while(MS.jobs.length&&performance.now()-t0<MENU_SKY.budget){ if(MS.jobs[0].gen.next().done) MS.jobs.shift(); } }
/* which view: the briefing shows the sky of its mission's opening shot, every other screen the menu's crescent */
function msMissionSky(m){ if(!m||typeof SCENERY_MOODS==='undefined') return null; const s=SCENERY_MISSIONS[m.id], mood=s&&SCENERY_MOODS[s.mood]?s.mood:m.dark?'earthlight':'day', M=SCENERY_MOODS[mood];
  const key=mood==='cave'?'menu':mood==='eclipse'?'C':mood==='earthlight'||mood==='pit'?'B':'A'; return { key, sun:M.sun }; }
function msView(){ const el=document.getElementById('s-brief');
  if(el&&!el.hidden&&typeof briefMission==='function'){ let m=null; try{ m=briefMission(briefIdx); }catch(e){} const v=msMissionSky(m); if(v) return v; }
  return { key:'menu', sun:null }; }
function msRgb(hex){ const n=parseInt(String(hex).replace('#',''),16); return `${n>>16&255},${n>>8&255},${n&255}`; }

/* ---------- shooting stars ---------- */
function msMeteorWait(){ const M=MENU_SKY.meteor; return M.min+Math.random()*Math.max(0,M.max-M.min); }
function msMeteor(t,W,H,E){ const bright=Math.random()<MENU_SKY.meteor.bright;
  for(let tries=0;tries<12;tries++){
    const dir=Math.random()<0.5?1:-1, ang=(12+Math.random()*48)*Math.PI/180, len=(bright?0.18+Math.random()*0.16:0.06+Math.random()*0.14)*W;
    const x0=W*(0.08+Math.random()*0.84), y0=H*(0.04+Math.random()*0.36), x1=x0+dir*Math.cos(ang)*len, y1=y0+Math.sin(ang)*len;
    const near=(x,y)=>Math.hypot(x-E.ex,y-E.ey)<E.R*1.6;   /* it burns in front of the stars, not across the Earth */
    if(near(x0,y0)||near(x1,y1)||near((x0+x1)/2,(y0+y1)/2)||y1>H*(MENU_LAYERS[0].y-0.02)||x1<0||x1>W) continue;
    return { t0:t, x0, y0, x1, y1, bright, dur:bright?1.1+Math.random()*0.9:0.25+Math.random()*0.6, peak:0.55+Math.random()*0.3,
      tail:(bright?0.28:0.18)+Math.random()*0.1, flare:Math.random()<(bright?0.8:0.25)?0.3+Math.random()*0.5:-1, hue:bright&&Math.random()<0.6?'190,255,210':Math.random()<0.4?'255,236,205':'225,235,255',
      sparks:bright?Array.from({length:5+Math.floor(Math.random()*5)},()=>({ a:(Math.random()-0.5)*0.5, v:0.02+Math.random()*0.05, l:0.25+Math.random()*0.45 })):null, train:bright?1.4+Math.random()*1.2:0 }; }
  return null; }
/* how bright at u (0..1 of its flight): it fades in, brightens to its peak, may flare once, then ends quickly */
function msMeteorLight(m,u){ let b=u<m.peak?Math.pow(u/m.peak,1.6):Math.max(0,1-(u-m.peak)/(1-m.peak))**0.7; if(m.flare>0) b+=Math.exp(-(((u-m.flare)/0.05)**2))*0.9; return b; }
function msDrawMeteor(m,t){ const el=t-m.t0, u=el/m.dur, dx=m.x1-m.x0, dy=m.y1-m.y0, L=Math.hypot(dx,dy), nx=dx/L, ny=dy/L;
  ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.lineCap='round';
  if(u<=1){ const e=u*u*(3-2*u)*0.15+u*0.85, hx=m.x0+dx*e, hy=m.y0+dy*e, b=msMeteorLight(m,u), tl=Math.min(e,m.tail)*L, tx=hx-nx*tl, ty=hy-ny*tl;   /* it slows a little as it burns */
    const g=ctx.createLinearGradient(tx,ty,hx,hy); g.addColorStop(0,`rgba(${m.hue},0)`); g.addColorStop(0.7,`rgba(${m.hue},${(0.35*b).toFixed(3)})`); g.addColorStop(1,`rgba(255,255,255,${Math.min(1,0.95*b).toFixed(3)})`);
    ctx.strokeStyle=g; ctx.lineWidth=m.bright?2.2:1.2; ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(hx,hy); ctx.stroke();   /* the streak, thin and tapered */
    ctx.lineWidth=m.bright?6:3; ctx.globalAlpha=0.25; ctx.stroke(); ctx.globalAlpha=1;   /* a soft glow round it */
    const r=(m.bright?9:4)*(0.6+b), h=ctx.createRadialGradient(hx,hy,0,hx,hy,r); h.addColorStop(0,`rgba(255,255,255,${Math.min(1,b).toFixed(3)})`); h.addColorStop(0.35,`rgba(${m.hue},${(0.45*b).toFixed(3)})`); h.addColorStop(1,`rgba(${m.hue},0)`);
    ctx.fillStyle=h; ctx.fillRect(hx-r,hy-r,r*2,r*2); }   /* the head */
  if(m.bright&&u>0.82){ const k=Math.min(1,(u-0.82)/0.18+0.001), s=el-m.dur*0.82;   /* it breaks up at the end: a few pieces fly on and burn out */
    for(const p of m.sparks){ const ca=Math.cos(p.a), sa=Math.sin(p.a), vx=(nx*ca-ny*sa)*L*p.v, vy=(nx*sa+ny*ca)*L*p.v, px=m.x1+vx*s*3, py=m.y1+vy*s*3, a=Math.max(0,1-s/p.l);
      if(a<=0) continue; ctx.fillStyle=`rgba(255,${200+Math.round(40*a)},150,${(a*0.9*Math.min(1,k*3)).toFixed(3)})`; ctx.fillRect(px-1,py-1,2,2); } }
  if(m.train&&el>m.dur*0.3){ const a=Math.max(0,1-(el-m.dur*0.3)/(m.dur*0.7+m.train))*0.16, sx=m.x0+dx*0.25, sy=m.y0+dy*0.25, ex=m.x0+dx*Math.min(1,u), ey=m.y0+dy*Math.min(1,u);   /* the fading trail it leaves */
    if(a>0){ const g=ctx.createLinearGradient(sx,sy,ex,ey); g.addColorStop(0,`rgba(170,200,255,0)`); g.addColorStop(0.6,`rgba(170,200,255,${a.toFixed(3)})`); g.addColorStop(1,`rgba(170,200,255,${(a*0.5).toFixed(3)})`);
      ctx.strokeStyle=g; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke(); } }
  ctx.restore();
  return el<m.dur+(m.train||0)+0.6; }
/* the dev panel and tests: a shooting star right now (bright: true for a fireball) */
function menuMeteorNow(bright){ const M=MENU_SKY.meteor, b=M.bright; M.bright=bright?1:bright===false?0:b; MS.nextMet=0; MS.forceMet=true; setTimeout(()=>{ M.bright=b; },100); }

/* ---------- room for the Earth (Dec 2026) ----------
   The campaign screen (mission list) and a Rogue briefing (splice lab) reach far to the right and hid the Earth or the eclipse.
   On a screen wide enough the Earth moves into the free space right of the open screen's panel (and shrinks a little if that helps);
   on a narrow screen there is no free space and it stays where its view puts it. Measured a few times a second, not every frame. */
function msPanelRight(){ let r=0; document.querySelectorAll('.screen:not([hidden]) .sheet').forEach(sh=>{ if(sh.offsetParent===null) return; const q=sh.getBoundingClientRect(); if(q.width>0&&q.height>0) r=Math.max(r,q.right); }); return r; }
function msClearX(t,W,x0,R,eclipse){ const C=MENU_SKY.clear;
  if(t-MS.clearAt>0.25||t<MS.clearAt){ MS.clearAt=t; MS.clearR=msPanelRight(); }
  const pr=MS.clearR, k=eclipse?C.eclipse:C.earth; if(!pr||x0-R*k>=pr+C.gap) return { x:x0, R };
  for(let s=1;s>=C.min-1e-6;s-=0.05){ const r=R*s, x=pr+C.gap+r*k; if(x+r+C.gap<=W) return { x:Math.max(x,Math.min(x0,W-r-C.gap)), R:r }; }   /* fully on screen, right of the panel */
  return { x:x0, R }; }   /* no room: where it was */

/* ---------- the frame ---------- */
/* the eclipse round the dark Earth, as skyEclipse in 33e does it in 3D: the corona turns slowly and breathes, two layers of fire take
   turns, the bead's glare pulses; fl (0..1) is the diamond ring's flare */
function msEclipse(E,t,fl){ const R=E.R, P=SKY.pic; ctx.save(); ctx.globalCompositeOperation='lighter';
  const c=R/(2*SKY_ECL.corona)*(1+0.02*Math.sin(t*0.7)); ctx.globalAlpha=Math.min(1,0.75+0.1*Math.sin(t*0.9)+fl*0.2);
  ctx.translate(E.ex,E.ey); ctx.rotate(t*0.015); ctx.drawImage(P.corona,-c,-c,c*2,c*2); ctx.rotate(-t*0.015);
  [P.flames1,P.flames2].forEach((img,i)=>{ const ph=t*(1.3+i*0.4)+i*2.1, f=R/(2*SKY_ECL.flames)*(1+0.015*Math.sin(ph*1.7));
    ctx.globalAlpha=Math.min(1,(0.45+0.35*(0.5+0.5*Math.sin(ph))*(0.85+0.15*Math.sin(t*11+i*3)))*(1+fl*0.7)); ctx.drawImage(img,-f,-f,f*2,f*2); });
  ctx.restore(); }
function msBead(E,t,fl){ const D=-0.75, bx=E.ex+Math.cos(D)*E.R*1.005, by=E.ey-Math.sin(D)*E.R*1.005, b=E.R*(0.75+0.12*Math.sin(t*2.3)+0.05*Math.sin(t*13))*(1+fl*3.2);
  ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.globalAlpha=Math.min(1,0.6+0.4*fl); ctx.translate(bx,by); ctx.rotate(t*0.03); ctx.drawImage(SKY.pic.burst,-b,-b,b*2,b*2); ctx.restore(); }
function msFlare(t,still){ if(still) return 0; const p=(t%MENU_SKY.flare)/MENU_SKY.flare; return Math.pow(Math.max(0,Math.sin(p*Math.PI*2-1.2)),10); }
function renderMenuBg(now){
  const W=ui.vw, H=ui.vh, t=now/1000, still=msReduce(), S=MENU_SKY, V=msView(), key=V.key, VS=S.views[key], LK=MENU_VIEW_LOOK[key];
  if(MS.t0==null) MS.t0=t; const tt=t-MS.t0, cx=still?0:tt*S.speed;
  if(MS.view!==key){ if(MS.view!=null) MS.viewAt=t; MS.view=key; }
  msPrepare(W,H,key);
  const stars=MS.stars[VS.milky]||Object.values(MS.stars)[0];
  if(stars){ const sw=stars.width-W, off=sw>0?((cx*0.02)%sw+sw)%sw:0; ctx.drawImage(stars,off,0,W,H,0,0,W,H); }
  const cl=msClearX(t,W,VS.x*W-cx*0.015,VS.r*Math.min(W,H),!!LK.eclipse), R=cl.R;
  if(MS.ex==null||MS.viewAt===t||still) MS.ex=cl.x; else MS.ex+=(cl.x-MS.ex)*Math.min(1,(t-(MS.lastT||t))*MENU_SKY.clear.ease);   /* slides to its new spot (a new view jumps: it fades in from black) */
  MS.lastT=t; MS.R=R;
  const E={ ex:MS.ex, ey:VS.y*H, R }, fl=LK.eclipse?msFlare(t,still):0; MS.E=E;
  const ready=typeof SKY!=='undefined'&&msNeeds(key).every(p=>SKY.pic[p]), pid=LK.pic;
  if(ready){ if(MS.picAt[key]==null) MS.picAt[key]=t; const a=Math.min(1,(t-MS.picAt[key])/1.5);   /* fades in the first time */
    ctx.save(); ctx.globalAlpha=a; ctx.imageSmoothingEnabled=true;
    if(LK.lit){ ctx.globalCompositeOperation='lighter'; const gx=E.ex+R*0.55*LK.lit, g=ctx.createRadialGradient(gx,E.ey,R*0.6,gx,E.ey,R*2.1);   /* a faint blue glow on the lit side */
      g.addColorStop(0,`rgba(90,140,255,${(S.glow+0.02*Math.sin(t*0.6)).toFixed(3)})`); g.addColorStop(1,'rgba(90,140,255,0)'); ctx.fillStyle=g; ctx.fillRect(gx-R*2.2,E.ey-R*2.2,R*4.4,R*4.4); ctx.globalCompositeOperation='source-over'; }
    if(LK.eclipse) msEclipse(E,t,fl);
    const e=R/0.84; ctx.drawImage(SKY.pic[pid],E.ex-e,E.ey-e,e*2,e*2);   /* the picture's Earth is 0.42 of its width */
    if(LK.eclipse) msBead(E,t,fl);
    ctx.restore(); }
  const rimCol=LK.rim||msRgb(V.sun||'#f0f4ff'), rim=fl>0.05?`255,${Math.round(110+120*fl)},${Math.round(60+90*fl)}`:rimCol;
  /* shooting stars, behind the ridges */
  if(!still||MS.forceMet){ if(MS.nextMet==null) MS.nextMet=t+msMeteorWait();
    if(!MS.met&&t>=MS.nextMet){ MS.met=msMeteor(t,W,H,E); MS.forceMet=false; MS.nextMet=t+msMeteorWait(); }
    if(MS.met&&!msDrawMeteor(MS.met,t)) MS.met=null; }
  /* the ridges, far to near, each with the earthlight on its rim (strongest under the Earth) */
  for(const L of MENU_LAYERS){ const off=cx*L.par, step=4, pts=[];
    for(let x=-step;x<=W+step;x+=step) pts.push(x,msLayerY(L,x+off,H));
    ctx.beginPath(); ctx.moveTo(-step,H+2); for(let i=0;i<pts.length;i+=2) ctx.lineTo(pts[i],pts[i+1]); ctx.lineTo(W+step,H+2); ctx.closePath();
    let top=H; for(let i=1;i<pts.length;i+=2) top=Math.min(top,pts[i]);
    const g=ctx.createLinearGradient(0,top,0,H*L.y+H*0.12); g.addColorStop(0,L.col); g.addColorStop(1,'#040406'); ctx.fillStyle=g; ctx.fill();
    const rg=ctx.createLinearGradient(0,0,W,0); for(let q=0;q<=10;q++){ const d=(q/10*W-E.ex)/(W*0.42); rg.addColorStop(q/10,`rgba(${rim},${(L.rim*Math.exp(-d*d)*(0.6+0.8*fl)).toFixed(3)})`); }
    ctx.strokeStyle=rg; ctx.lineWidth=1.3; ctx.beginPath(); for(let i=0;i<pts.length;i+=2) i?ctx.lineTo(pts[i],pts[i+1]+0.6):ctx.moveTo(pts[i],pts[i+1]+0.6); ctx.stroke(); }
  /* a little dust low over the ground, bluish in the earthlight */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){ const sp=0.4+hash2(i,1,9)*0.8, span=W*1.6, wx=hash2(i,2,9)*span+tt*(still?0:4+6*hash2(i,3,9))-cx*sp, x=((wx%span)+span)%span-W*0.3, y=H*(0.70+hash2(i,4,9)*0.22), rx=80+hash2(i,5,9)*160;
    const d=(x-E.ex)/(W*0.45), a=(0.05+0.06*hash2(i,6,9))*(0.4+Math.exp(-d*d)), g=ctx.createRadialGradient(x,y,0,x,y,rx); const dc=LK.eclipse?'190,90,60':'90,115,160'; g.addColorStop(0,`rgba(${dc},${a.toFixed(3)})`); g.addColorStop(1,`rgba(${dc},0)`);
    ctx.fillStyle=g; ctx.save(); ctx.translate(x,y); ctx.scale(1,0.12); ctx.translate(-x,-y); ctx.fillRect(x-rx,y-rx,rx*2,rx*2); ctx.restore(); }
  ctx.restore();
  /* a soft vignette, as in the 3D view */
  if(fl>0.02){ ctx.save(); ctx.globalCompositeOperation='lighter'; ctx.fillStyle=`rgba(255,200,140,${(fl*0.05).toFixed(3)})`; ctx.fillRect(0,0,W,H); ctx.restore(); }   /* the diamond ring lights everything a little */
  const v=ctx.createRadialGradient(W*0.6,H*0.45,Math.min(W,H)*0.3,W*0.6,H*0.45,Math.max(W,H)*0.85); v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,.55)'); ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
  const k=MS.viewAt?Math.max(0,1-(t-MS.viewAt)/S.fade):0; if(k>0){ ctx.fillStyle=`rgba(2,3,6,${(k<0.5?k*2:1).toFixed(3)})`; ctx.fillRect(0,0,W,H); }   /* a new view fades in from black */
}
