'use strict';
/* ---------- the main menu's background (Dec 2026): a crescent Earth over the lunar horizon ----------
   Replaces the old sliding map. The camera stands on the moon and slides slowly sideways along the horizon, never tilting:
   three layers of crater rims pass at their own speed (the nearer, the faster), the sky barely moves.
   The Earth is the thin crescent of the dark missions' opening shot (skyEarthPic('crescent-soft') in 33e-view3d-sky.js, the same
   drawing, with earthshine on the night side and fewer city lights), with a band of the Milky Way behind it. Now and then a shooting star crosses the sky: every MENU_SKY.meteor.min to
   .max seconds, at random, never in the same place twice; most are short and faint, a few are bright fireballs that flare,
   break up and leave a fading trail. (On the real moon there is no air to burn them; this is the menu, not a mission.)
   Everything is drawn in code, a little at a time (MENU_SKY.budget ms per frame) until it is ready, then from a few canvases.
   With the system setting "reduce motion" the camera stands still and no stars fall. */
const MENU_SKY = {
  earthX:0.72, earthY:0.28, earthR:0.12,          /* where the Earth stands (share of the screen) and its radius (share of the shorter side) */
  speed:8,                                        /* pixels a second the nearest ridge slides by */
  milky:1.4,                                      /* brightness of the Milky Way band (0 = none) */
  glow:0.10,                                      /* the faint blue glow round the lit side of the Earth */
  rim:'150,190,255',                              /* the earthlight on the crater rims (r,g,b) */
  meteor:{ min:60, max:120, bright:0.15 },        /* seconds between shooting stars (random in between) and the share that are bright fireballs */
  budget:6                                        /* ms per frame for drawing the sky while it is not ready */
};
const MENU_LAYERS = [   /* y: base of the ridge (share of the height), amp: how high it rises, f: how wide its hills are, par: how fast it slides (1 = the nearest) */
  { y:0.65, amp:0.10, f:0.0038, par:0.12, col:'#262a33', rim:0.45, s:101 },
  { y:0.75, amp:0.12, f:0.0026, par:0.38, col:'#161920', rim:0.30, s:113 },
  { y:0.90, amp:0.12, f:0.0020, par:0.85, col:'#07080b', rim:0.18, s:127 }
];
const MS = { t0:null, jobs:null, stars:null, w:0, h:0, earthAt:null, met:null, nextMet:null };
const msReduce=()=>{ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };

/* ---------- the land: ridges from 1D noise, endless to both sides, with a crater rim now and then ---------- */
function msN1(x,s){ const i=Math.floor(x), f=x-i, u=f*f*(3-2*f); return hash2(i,0,s)*(1-u)+hash2(i+1,0,s)*u; }
function msRidge(x,s){ let t=0,a=1,n=0,f=1; for(let q=0;q<5;q++){ t+=a*msN1(x*f,s+q*13); n+=a; a*=0.5; f*=2.1; } return t/n; }
function msCrater(x,s){ const cell=Math.floor(x/1.7), c=hash2(cell,5,s); if(c<0.55) return 0; const cx=(cell+0.5)*1.7, w=0.35+hash2(cell,6,s)*0.4, d=(x-cx)/w;
  return Math.abs(d)<1?(1-d*d)*0.6*(Math.abs(d)>0.6?1:0.55+0.45*Math.abs(d)/0.6):0; }
function msLayerY(L,wx,H){ const k=wx*L.f; return H*L.y-H*L.amp*(Math.max(0,(msRidge(k,L.s)-0.3)*2.2)+msCrater(k,L.s)*0.6); }

/* ---------- the sky: stars and the Milky Way on a strip a bit wider than the screen (it slides very little) ---------- */
function* msStarsJob(W,H){ const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d');
  x.fillStyle='#020306'; x.fillRect(0,0,W,H);
  const mk=MENU_SKY.milky;
  if(mk>0){ const gw=Math.ceil(W/4), gh=Math.ceil(H/4), g=document.createElement('canvas'); g.width=gw; g.height=gh; const gx=g.getContext('2d'), im=gx.createImageData(gw,gh);
    for(let j=0;j<gh;j++){ for(let i=0;i<gw;i++){ const u=i/gw, v=j/gh, d=(v-(0.15+u*0.55))/0.085, b=Math.exp(-d*d); let val=0;   /* a slanted band, dark lanes down its middle */
        if(b>0.01){ const f=skyN3(u*14,v*14,3,61)*0.6+skyN3(u*40,v*40,5,62)*0.4, lane=Math.max(0,Math.min(1,(skyN3(u*20,v*20,7,71)-0.47)*3))*Math.exp(-((d*1.9)**2)); val=b*(0.3+0.9*f**1.5)*(1-0.7*lane); }
        const k=(j*gw+i)*4; im.data[k]=val*52*mk; im.data[k+1]=val*50*mk; im.data[k+2]=val*50*mk; im.data[k+3]=255; }
      if(j%16===15) yield; }
    gx.putImageData(im,0,0); x.globalCompositeOperation='lighter'; x.imageSmoothingEnabled=true; x.drawImage(g,0,0,W,H); x.globalCompositeOperation='source-over'; }
  let sd=7; const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; };
  for(let q=0;q<W*H/900;q++){ const sx=rnd()*W, sy=rnd()*H, m=Math.pow(rnd(),3), t=rnd(), br=0.35+0.65*Math.min(1,m*1.8);
    const col=t<0.6?'255,255,255':t<0.85?'205,222,255':'255,225,190'; x.fillStyle=`rgba(${col},${br.toFixed(2)})`; const s=m>0.5?2:m>0.15?1.4:1; x.fillRect(sx,sy,s,s); }
  MS.stars=c; }
function msPrepare(W,H){ const w=Math.round(W*1.6), h=Math.round(H);
  if(!MS.jobs||Math.abs(w-MS.w)>W*0.15||Math.abs(h-MS.h)>H*0.15){ MS.w=w; MS.h=h; MS.jobs=[msStarsJob(w,h)]; if(typeof skyEarthPic==='function'&&!SKY.pic['crescent-soft']) MS.jobs.push(skyEarthPic('crescent-soft')); }
  const t0=performance.now(); while(MS.jobs.length&&performance.now()-t0<MENU_SKY.budget){ if(MS.jobs[0].next().done) MS.jobs.shift(); } }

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

/* ---------- the frame ---------- */
function renderMenuBg(now){
  const W=ui.vw, H=ui.vh, t=now/1000, still=msReduce(), S=MENU_SKY;
  if(MS.t0==null) MS.t0=t; const tt=t-MS.t0, cx=still?0:tt*S.speed;
  msPrepare(W,H);
  if(MS.stars){ const sw=MS.stars.width-W, off=sw>0?((cx*0.02)%sw+sw)%sw:0; ctx.drawImage(MS.stars,off,0,W,H,0,0,W,H); }
  const R=S.earthR*Math.min(W,H), E={ ex:S.earthX*W-cx*0.015, ey:S.earthY*H, R };
  const pic=typeof SKY!=='undefined'&&SKY.pic&&SKY.pic['crescent-soft'];
  if(pic){ if(MS.earthAt==null) MS.earthAt=t; const a=Math.min(1,(t-MS.earthAt)/1.5);   /* fades in the first time */
    ctx.save(); ctx.globalAlpha=a; ctx.imageSmoothingEnabled=true; ctx.globalCompositeOperation='lighter';
    const gx=E.ex+R*0.55, g=ctx.createRadialGradient(gx,E.ey,R*0.6,gx,E.ey,R*2.1); g.addColorStop(0,`rgba(90,140,255,${(S.glow+0.02*Math.sin(t*0.6)).toFixed(3)})`); g.addColorStop(1,'rgba(90,140,255,0)');
    ctx.fillStyle=g; ctx.fillRect(gx-R*2.2,E.ey-R*2.2,R*4.4,R*4.4); ctx.globalCompositeOperation='source-over';
    const e=R/0.84; ctx.drawImage(pic,E.ex-e,E.ey-e,e*2,e*2); ctx.restore(); }   /* the picture's Earth is 0.42 of its width */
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
    const rg=ctx.createLinearGradient(0,0,W,0); for(let q=0;q<=10;q++){ const d=(q/10*W-E.ex)/(W*0.42); rg.addColorStop(q/10,`rgba(${S.rim},${(L.rim*Math.exp(-d*d)*0.6).toFixed(3)})`); }
    ctx.strokeStyle=rg; ctx.lineWidth=1.3; ctx.beginPath(); for(let i=0;i<pts.length;i+=2) i?ctx.lineTo(pts[i],pts[i+1]+0.6):ctx.moveTo(pts[i],pts[i+1]+0.6); ctx.stroke(); }
  /* a little dust low over the ground, bluish in the earthlight */
  ctx.save(); ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){ const sp=0.4+hash2(i,1,9)*0.8, span=W*1.6, wx=hash2(i,2,9)*span+tt*(still?0:4+6*hash2(i,3,9))-cx*sp, x=((wx%span)+span)%span-W*0.3, y=H*(0.70+hash2(i,4,9)*0.22), rx=80+hash2(i,5,9)*160;
    const d=(x-E.ex)/(W*0.45), a=(0.05+0.06*hash2(i,6,9))*(0.4+Math.exp(-d*d)), g=ctx.createRadialGradient(x,y,0,x,y,rx); g.addColorStop(0,`rgba(90,115,160,${a.toFixed(3)})`); g.addColorStop(1,'rgba(90,115,160,0)');
    ctx.fillStyle=g; ctx.save(); ctx.translate(x,y); ctx.scale(1,0.12); ctx.translate(-x,-y); ctx.fillRect(x-rx,y-rx,rx*2,rx*2); ctx.restore(); }
  ctx.restore();
  /* a soft vignette, as in the 3D view */
  const v=ctx.createRadialGradient(W*0.6,H*0.45,Math.min(W,H)*0.3,W*0.6,H*0.45,Math.max(W,H)*0.85); v.addColorStop(0,'rgba(0,0,0,0)'); v.addColorStop(1,'rgba(0,0,0,.55)'); ctx.fillStyle=v; ctx.fillRect(0,0,W,H);
}
