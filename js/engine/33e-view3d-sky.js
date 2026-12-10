'use strict';
/* ---------- 3D view: the opening and closing shot, and the sky over the moon (Dec 2026) ----------
   Part of the 3D view (33-view3d.js holds setup and the frame, 33d-view3d-scenery.js the land round the map).
   When a mission starts in 3D, the camera first stands low (SKY3D.pitch degrees) and looks up a little, so the horizon, the Earth
   and a faint band of the Milky Way show; after a few seconds it tilts down to where it normally stands and the battle begins.
   The battle waits meanwhile (G.skyHold, 23-main-loop.js). When the mission ends, it tilts back up before the end screen comes.
   A click or a key skips the shot. Not in caves (no sky underground), not in Watch mode.
   Maw Depths (Dec 2026) is no cave any more but the sunken floor of Tycho Maw, open to the sky (mood 'pit', the crescent Earth; The Matron's Call and The Seed Wakes use mood 'eclipse' there, Dec 2026); only the
   Matron's lair still lies under the rock (SKY_ROOF: a rock dome shown during the shots, gone in play). Its three finales have their own
   camera paths (SKY_PATHS): The Matron (closing, won: from her body out of the lair, the crescent Earth grows to half), The Matron's Call
   (opening: from her lair to the cave mouth and the sky the Corps comes from; closing, won: from the sky into her lair, she lays again),
   The Seed Wakes (opening: from high in the sky down the borehole; closing, Ascension: a last look at the light, then down into the dark).
   The sky depends on the light of the mission (SCENERY_MOODS in 33d):
     A  normal missions (day, lowsun, copper): half the Earth low over the horizon, a faint Milky Way;
     B  dark missions (earthlight): a thin crescent high up, city lights on the night side, a stronger Milky Way;
     C  eclipse missions: the Earth in front of the sun, a black disc in a glowing red ring (every sunset on Earth at once).
   Everything is drawn in code (no image files): the star field once, the Earths when first needed, a little at a time while you are
   in the menus (SKY3D.budget ms per slice), so a mission start does not stall.
   Menu → Settings → "3D opening and closing shot" switches it off (hc-light 'shots'). */
const SKY3D = {
  on:true,                                                     /* set by Menu → Settings */
  pitch:10, lift:17,                                           /* the camera during the shots: degrees above the ground, and how far it looks up besides */
  openHold:3, openTilt:4, closeTilt:2, closeHold:2.5,          /* seconds: opening (hold, then tilt down), closing (tilt up, then hold) */
  openTurn:90, closeTurn:45,                                   /* degrees the camera circles round the squad: over the whole opening (it ends where your camera normally stands), and over the closing */
  clear:1.4, riseRate:1.5,                                     /* during the shots the camera keeps this many tiles above rock, and rises or sinks for it at most this many tiles a second (a smooth line) */
  warm:0.4,                                                    /* seconds of battle run before the opening shot, so what a mission sets up at its start is already there */
  zoomTo:17,                                                   /* the opening ends zoomed in on your squad: camera distance (tiles; the normal one is 17) */
  stars:1, milky:1,                                            /* brightness of the stars and of the Milky Way band */
  far:900, budget:6                                            /* how far the camera sees during a shot (tiles); ms per slice for drawing the sky in the menus */
};
const SKY_VIEWS = {   /* az: degrees right of where the camera looks, el: degrees above the skyline there, size: radius in degrees, milky: band strength */
  A:{ earth:'half',     az:18,  el:3,  size:5.2, milky:0.75 },   /* el: degrees above the skyline in that direction */
  B:{ earth:'crescent', az:-12, el:9,  size:3.6, milky:1.4 },
  C:{ earth:'eclipse',  az:10,  el:7,  size:4.4, milky:1.05 }
};
function skyViewKey(){ const M=sceneryMood(); return M===SCENERY_MOODS.cave?null:M===SCENERY_MOODS.earthlight||M===SCENERY_MOODS.pit?'B':M===SCENERY_MOODS.eclipse?'C':'A'; }
const SKY = { tex:null, earth:{}, pic:{}, ecl:{}, jobs:[], shot:null };   /* pic: the Earths and the eclipse's corona, flames and bead as plain canvases, also used by the menu and briefing background (17b-menu-sky.js) */

/* ---------- drawing the sky in code ---------- */
function skyH3(i,j,k,s){ return hash2((i+k*7919)|0,(j-k*104729)|0,s); }
function skyN3(x,y,z,s){ const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z), fx=x-i, fy=y-j, fz=z-k, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy), w=fz*fz*(3-2*fz);
  const L=(a,b,t)=>a+(b-a)*t, c=(a,b,cc)=>skyH3(i+a,j+b,k+cc,s);
  return L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),v),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),v),w); }
function skyF3(x,y,z,s,o){ let t=0,a=1,n=0; for(let q=0;q<o;q++){ t+=a*skyN3(x,y,z,s+q); n+=a; a*=0.5; x*=2.03; y*=2.03; z*=2.03; } return t/n; }
/* the star field with the Milky Way: an equirectangular canvas, the band along a tilted great circle */
function* skyStarsJob(){ const W=2048, H=1024, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d',CPU2D);
  x.fillStyle='#020306'; x.fillRect(0,0,W,H);
  const GW=512, GH=256, g=document.createElement('canvas'); g.width=GW; g.height=GH; const gx=g.getContext('2d',CPU2D), im=gx.createImageData(GW,GH);
  const n=[0.35,0.5,0.79], nl=Math.hypot(...n), band=(dx,dy,dz)=>(dx*n[0]+dy*n[1]+dz*n[2])/nl;
  for(let j=0;j<GH;j++){ for(let i=0;i<GW;i++){ const lon=i/GW*Math.PI*2, lat=Math.PI/2-j/GH*Math.PI, dx=-Math.cos(lat)*Math.cos(lon),   /* as three.js lays a picture on a sphere */ dy=Math.sin(lat), dz=Math.cos(lat)*Math.sin(lon);
      const d=band(dx,dy,dz), b=Math.exp(-((d/0.16)**2)); let v=0;
      if(b>0.01){ const f=skyF3(dx*5,dy*5,dz*5,61,5), lane=Math.max(0,Math.min(1,(skyF3(dx*7,dy*7,dz*7,71,4)-0.47)*3))*Math.exp(-((d/0.07)**2)); v=b*(0.3+0.9*f**1.5)*(1-0.7*lane); }
      const k=(j*GW+i)*4; im.data[k]=Math.min(255,v*85); im.data[k+1]=Math.min(255,v*78); im.data[k+2]=Math.min(255,v*68); im.data[k+3]=255; }
    if(j%8===7) yield; }
  gx.putImageData(im,0,0); x.globalCompositeOperation='lighter'; x.imageSmoothingEnabled=true; x.drawImage(g,0,0,W,H); yield;
  /* stars: evenly over the sphere, more in the band; drawn as points (sharp at any size), in three sizes by brightness */
  let sd=1; const rnd=()=>{ sd=(sd*16807)%2147483647; return sd/2147483647; }; const sets=[[],[],[]];
  for(let q=0;q<16000;q++){ const z=rnd()*2-1, th=rnd()*Math.PI*2, cl=Math.sqrt(1-z*z), dx=cl*Math.cos(th), dz=cl*Math.sin(th);
    if(q>=7000&&rnd()>Math.exp(-((band(dx,z,dz)/0.16)**2))*0.9) continue;
    const m=Math.pow(rnd(),3), t=rnd(), set=m>0.5?2:m>0.15?1:0, br=0.4+0.6*Math.min(1,m*1.8);
    const col=t<0.6?[1,1,1]:t<0.85?[0.8,0.87,1]:[1,0.88,0.74]; sets[set].push(dx,z,dz,col[0]*br,col[1]*br,col[2]*br);
    if(q%2000===1999) yield; }
  const t=new THREE.CanvasTexture(c); t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace); SKY.tex=t; SKY.stars=sets; }
/* one Earth, as a round picture with see-through corners: 'half' lit from the side, 'crescent' a thin sickle, 'eclipse' in front of the sun.
   skyEarthPic draws the canvas (SKY.pic[kind]; 'crescent-soft' is the main menu's own, 17b-menu-sky.js); skyEarthJob makes the 3D texture from it (the menu may have drawn the canvas already) */
function* skyEarthJob(kind){ if(!SKY.pic[kind]) yield* skyEarthPic(kind); const t=new THREE.CanvasTexture(SKY.pic[kind]); t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace); SKY.earth[kind]=t; }
function* skyEarthPic(key){ if(SKY.pic[key]) return; const soft=key==='crescent-soft', kind=soft?'crescent':key, N=384, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N), R=N*0.42;
  const Ls={ half:[-0.9,0.25,0.55], crescent:[0.78,-0.05,-0.62], eclipse:[0,0,-1] }[kind], ll=Math.hypot(...Ls), L=Ls.map(v=>v/ll);
  const tilt=0.4, ct=Math.cos(tilt), st=Math.sin(tilt), rot=kind==='crescent'?2.2:0.4;
  for(let j=0;j<N;j++){ for(let i=0;i<N;i++){ const ex=(i-N/2)/R, ey=(j-N/2)/R, rr=ex*ex+ey*ey, k=(j*N+i)*4; let r=0,g=0,b=0,a=0;
      if(rr<1){ const nz=Math.sqrt(1-rr), lam=ex*L[0]-ey*L[1]+nz*L[2];
        /* a point on the turning globe: continents, ice, clouds from 3D noise (no seam) */
        let px=ex*ct-(-ey)*st, py=ex*st+(-ey)*ct, pz=nz; const cr=Math.cos(rot), sr=Math.sin(rot), qx=px*cr+pz*sr, qz=-px*sr+pz*cr;
        const land=skyF3(qx*1.6+9,py*1.6,qz*1.6,81,5), cl=skyF3(qx*2.2,py*7,qz*2.2,91,5), lat=Math.abs(py);
        let cc;
        if(lat>0.9-0.1*(land-0.5)) cc=[0.85,0.88,0.92]; else if(land>0.55){ const d=Math.min(1,(land-0.58)*6); cc=[(0.12+0.24*d)*1.3,(0.19+0.12*d)*1.3,(0.08+0.05*d)*1.3]; } else cc=[0.015,0.05+0.08*land,0.17+0.12*land];
        const cw=Math.max(0,Math.min(0.85,(cl-0.52)*2.6)); cc=cc.map((v,q)=>v*(1-cw)+cw*[0.95,0.96,1][q]);
        if(kind==='eclipse'){ cc=[0.012,0.01,0.014]; const rim=Math.pow(1-nz,6); cc=[cc[0]+rim*0.9,cc[1]+rim*0.22,cc[2]+rim*0.06]; }   /* the night side faces us; only the atmosphere's edge glows */
        else { const day=Math.pow(Math.max(0,Math.min(1,lam*1.15+0.05)),0.8)*1.25*(0.55+0.45*nz); cc=cc.map(v=>v*day);
          if(soft){ cc=cc.map((v,q)=>v+[0.012,0.016,0.03][q]*(1-cw*0.5));   /* 'crescent-soft' (the main menu): earthshine keeps the night side just readable, fewer and dimmer city lights */
            if(land>0.6&&lam<-0.05&&cw<0.2&&skyN3(qx*40,py*40,qz*40,95)>0.8) cc=[cc[0]+0.26,cc[1]+0.18,cc[2]+0.06]; }
          else if(kind==='crescent'&&land>0.56&&lam<-0.05&&cw<0.3&&skyN3(qx*40,py*40,qz*40,95)>0.74) cc=[cc[0]+0.42,cc[1]+0.3,cc[2]+0.1];   /* city lights on the night side */
          const rim=Math.pow(1-nz,3)*Math.max(0,Math.min(1,lam+0.25)); cc=[cc[0]+rim*0.22,cc[1]+rim*0.45,cc[2]+rim*0.9]; }
        r=cc[0]; g=cc[1]; b=cc[2]; a=Math.min(1,(1-Math.sqrt(rr))*R); }
      else { const r1=Math.sqrt(rr), ang=Math.atan2(ey,ex);
        if(kind==='eclipse'){ const ring=Math.exp(-(((r1-1)/0.035)**2))*(0.85+0.3*Math.sin(ang*3+1)*0.5), cor=Math.exp(-(r1-1)/0.18)*0.45;   /* the red ring and a faint white corona of the sun behind */
          r=ring*1.0+cor*0.8; g=ring*0.32+cor*0.78; b=ring*0.12+cor*0.75; a=Math.min(1,ring+cor*0.8); }
        else { const h=Math.exp(-(((r1-1)/0.035)**2))*Math.max(0,Math.min(1,(ex*L[0]-ey*L[1])/r1+0.35)); r=0.12; g=0.3; b=0.75; a=h*0.9; } }
      im.data[k]=Math.min(255,Math.pow(Math.max(0,r),1/1.15)*255); im.data[k+1]=Math.min(255,Math.pow(Math.max(0,g),1/1.15)*255); im.data[k+2]=Math.min(255,Math.pow(Math.max(0,b),1/1.15)*255); im.data[k+3]=Math.min(255,a*255); }
    if(j%6===5) yield; }
  x.putImageData(im,0,0); SKY.pic[key]=c; }
/* the eclipse (Dec 2026): what shows round the dark Earth when the sun stands right behind it.
   'corona': the sun's pale outer crown, long soft streamers; 'flames': prominences, red-pink tongues and loops of fire at the edge, with the
   bright spot where the sun's own edge almost peeks out ("diamond ring") and its rays. All drawn with the Earth's edge at a known radius. */
const SKY_ECL = { corona:0.2, flames:0.33 };   /* the Earth's edge in each picture, as a share of its width */
function* skyCoronaJob(){ if(!SKY.pic.corona) yield* skyCoronaPic(); const t=new THREE.CanvasTexture(SKY.pic.corona); t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace); SKY.ecl.corona=t; }
function* skyCoronaPic(){ if(SKY.pic.corona) return; const N=512, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N), E=SKY_ECL.corona*N;
  const ang=a=>{ let v=0; for(let k=1;k<=5;k++) v+=Math.pow(Math.max(0,Math.sin(a*k*2.3+k*1.7+Math.sin(a*k*1.1)*0.8)),6)/k; return v; };   /* streamers round the rim */
  for(let j=0;j<N;j++){ for(let i=0;i<N;i++){ const dx=i-N/2, dy=j-N/2, r=Math.hypot(dx,dy)/E, k=(j*N+i)*4; if(r<0.98){ im.data[k+3]=0; continue; }
      const a=Math.atan2(dy,dx), st=0.3+1.0*ang(a)+0.3*skyN3(Math.cos(a)*3,Math.sin(a)*3,r*0.6,301), w=0.12+0.38*st, edge=Math.max(0,Math.min(1,(2.4-r)/0.8));   /* fades out well inside the picture: no square edge */
      const v=(Math.exp(-(r-1)/w)*Math.min(1,(r-0.98)*25)*0.55+Math.exp(-(r-1)/0.05)*0.45)*edge*edge;
      im.data[k]=255; im.data[k+1]=Math.min(255,236+19*v); im.data[k+2]=210+30*Math.min(1,v); im.data[k+3]=Math.min(255,v*255); }
    if(j%16===15) yield; }
  x.putImageData(im,0,0); SKY.pic['corona']=c; }
function* skyFlamesJob(seed){ const K='flames'+seed; if(!SKY.pic[K]) yield* skyFlamesPic(seed); const t=new THREE.CanvasTexture(SKY.pic[K]); t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace); (SKY.ecl.flames=SKY.ecl.flames||[]).push(t); }
function* skyFlamesPic(seed){ if(SKY.pic['flames'+seed]) return; const N=512, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N), E=SKY_ECL.flames*N;
  const P=[]; for(let k=0;k<11;k++) P.push({ a:hash2(k,1,seed)*Math.PI*2, w:0.035+hash2(k,2,seed)*0.09, h:0.06+Math.pow(hash2(k,3,seed),1.4)*0.3, loop:hash2(k,4,seed)>0.72 });   /* small: the Earth is much bigger than the sun's fire */
  const D=-0.75;   /* where the sun's edge almost peeks out: lower right */
  for(let j=0;j<N;j++){ for(let i=0;i<N;i++){ const dx=i-N/2, dy=j-N/2, r=Math.hypot(dx,dy)/E, k=(j*N+i)*4; if(r<0.985){ im.data[k+3]=0; continue; }
      const a=Math.atan2(-dy,dx); let f=0;
      for(const p of P){ const da=Math.atan2(Math.sin(a-p.a),Math.cos(a-p.a)), u=da/p.w, body=r-1; if(Math.abs(u)>1.3||body>p.h*1.4) continue;
        const n=skyN3(Math.cos(a)*22,Math.sin(a)*22,r*14+seed,311+seed), n2=skyN3(Math.cos(a)*7+3,Math.sin(a)*7,r*5,321+seed);   /* ragged, flickering edges */
        if(p.loop){ /* an arch of fire: a thin half ring standing on the rim, its two feet in the sun */
          const ex=u*p.w*E, ey=body*E, R2=p.w*E*0.9, arc=Math.abs(Math.hypot(ex,ey*p.w/Math.max(0.02,p.h)*0.9)-R2)/R2;
          if(ey>=0) f=Math.max(f,Math.exp(-((arc/(0.09+0.06*n))**2))*(0.55+0.6*n2)); }
        else { /* a tongue of fire: wide at the foot, ragged and thin at the top, leaning a little */
          const lean=u-body/Math.max(0.02,p.h)*0.35*(p.a%1>0.5?1:-1), width=Math.max(0,1-body/(p.h*(0.75+0.5*n2)));
          if(Math.abs(lean)<width) f=Math.max(f,Math.pow(width,0.6)*(1-Math.abs(lean)/Math.max(0.01,width))**0.5*(0.5+0.7*n)); } }
      const chrom=Math.exp(-(r-1)/0.022)*0.85;   /* the thin red rim of the sun's lower air (chromosphere) */
      const dd=Math.atan2(Math.sin(a-D),Math.cos(a-D)), bead=Math.exp(-((dd/0.07)**2))*Math.exp(-(r-1)/0.05)*1.6;   /* the bright bead */
      const v=Math.min(1.6,f*1.5+chrom+bead);
      const wb=Math.min(1,bead);   /* the bead is white-gold, the fire pink-red */
      im.data[k]=255; im.data[k+1]=Math.min(255,(40+70*Math.min(1,f)**2)*(1-wb)+235*wb); im.data[k+2]=Math.min(255,(70+30*Math.min(1,f))*(1-wb)+190*wb);   /* hydrogen red, hotter cores lighter */ im.data[k+3]=Math.min(255,v*230); }
    if(j%16===15) yield; }
  x.putImageData(im,0,0); SKY.pic['flames'+seed]=c; }
/* the glare of the bead: a soft glow with a few long thin rays, drawn once */
function* skyBurstJob(){ if(!SKY.pic.burst) yield* skyBurstPic(); const t=new THREE.CanvasTexture(SKY.pic.burst); t.colorSpace&&(t.colorSpace=THREE.SRGBColorSpace); SKY.ecl.burst=t; }
function* skyBurstPic(){ if(SKY.pic.burst) return; const N=256, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N);
  for(let j=0;j<N;j++){ for(let i=0;i<N;i++){ const dx=(i-N/2)/(N/2), dy=(j-N/2)/(N/2), r=Math.hypot(dx,dy), a=Math.atan2(dy,dx), k=(j*N+i)*4;
      let v=Math.exp(-r/0.06)*1.2+Math.exp(-r/0.22)*0.25; for(let q=0;q<6;q++){ const da=Math.atan2(Math.sin(a-q*Math.PI/3-0.3),Math.cos(a-q*Math.PI/3-0.3)); v+=Math.exp(-((da*r/0.012)**2))*Math.max(0,1-r)*(q%2?0.35:0.6); }
      v=Math.min(1,v); im.data[k]=255; im.data[k+1]=242; im.data[k+2]=215; im.data[k+3]=v*255; }
    if(j%16===15) yield; }
  x.putImageData(im,0,0); SKY.pic['burst']=c; }
/* draw a little at a time while nothing else is going on (menus, briefing), so a mission start does not stall */
function skyQueue(){ if(typeof THREE==='undefined') return; SKY.jobs=[skyStarsJob(),skyEarthJob('half'),skyEarthJob('crescent'),skyEarthJob('eclipse'),skyCoronaJob(),skyFlamesJob(1),skyFlamesJob(2),skyBurstJob()]; setTimeout(skyIdle,1500); }
function skyIdle(){ const busy=G&&ui.mode==='game'&&!G.skyHold; if(!busy){ const t0=performance.now(); while(SKY.jobs.length&&performance.now()-t0<SKY3D.budget){ if(SKY.jobs[0].next().done) SKY.jobs.shift(); } }
  if(SKY.jobs.length) setTimeout(skyIdle,busy?500:16); }
function skyReady(){ while(SKY.jobs.length){ if(SKY.jobs[0].next().done) SKY.jobs.shift(); } }   /* needed right now: finish the rest */
skyQueue();

/* ---------- the sky in the 3D scene: a big sphere and the Earth, around the camera, only during a shot ---------- */
function skyMake(){ if(SKY.group&&SKY.group.parent===V3.scene) return SKY.group; skyReady();
  const g=SKY.group=new THREE.Group(); g.name='sky'; g.visible=false;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(SKY3D.far*0.8,48,24),new THREE.MeshBasicMaterial({ map:SKY.tex, side:THREE.BackSide, depthWrite:false, depthTest:false }));
  dome.renderOrder=-10; dome.frustumCulled=false; dome.raycast=()=>{}; g.add(dome); SKY.dome=dome;
  SKY.points=SKY.stars.map((a,i)=>{ const g2=new THREE.BufferGeometry(), P=new Float32Array(a.length/2), C=new Float32Array(a.length/2), Rr=SKY3D.far*0.75;
      for(let k=0;k<a.length/6;k++){ P[k*3]=a[k*6]*Rr; P[k*3+1]=a[k*6+1]*Rr; P[k*3+2]=a[k*6+2]*Rr; C[k*3]=a[k*6+3]; C[k*3+1]=a[k*6+4]; C[k*3+2]=a[k*6+5]; }
      g2.setAttribute('position',new THREE.BufferAttribute(P,3)); g2.setAttribute('color',new THREE.BufferAttribute(C,3));
      const o=new THREE.Points(g2,new THREE.PointsMaterial({ size:[1.6,2.3,3.3][i], sizeAttenuation:false, vertexColors:true, map:i?V3.glowTex:null, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
      o.renderOrder=-9; o.frustumCulled=false; o.raycast=()=>{}; g.add(o); return o; });   /* the land in front hides them (depth test), the Earth is drawn over them */
  const e=new THREE.Sprite(new THREE.SpriteMaterial({ map:SKY.earth.half, transparent:true, depthWrite:false })); e.renderOrder=-8; e.frustumCulled=false; e.raycast=()=>{}; g.add(e); SKY.sprite=e;
  const e2=new THREE.Sprite(new THREE.SpriteMaterial({ map:SKY.earth.half, transparent:true, depthWrite:false, opacity:0 })); e2.renderOrder=-7.9; e2.frustumCulled=false; e2.raycast=()=>{}; e2.visible=false; g.add(e2); SKY.sprite2=e2;   /* a second Earth that fades in over the first (SKY_PATHS morph) */
  /* the eclipse: corona behind the Earth, two layers of fire that take turns (they flicker), the bead's glare on top; all additive */
  const add=(map,order)=>{ const o=new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })); o.renderOrder=order; o.frustumCulled=false; o.raycast=()=>{}; o.visible=false; g.add(o); return o; };
  SKY.eclSprites={ corona:add(SKY.ecl.corona,-8.5), flames:SKY.ecl.flames.map(t=>add(t,-7)), burst:add(SKY.ecl.burst,-6) };
  V3.scene.add(g); return g; }
/* where the Earth stands for this shot: in the direction the camera looks, turned by the view's az, raised by its el */
function skyPlace(view,a,maxEl){ const f=Math.atan2(-Math.sin(a),-Math.cos(a))-view.az*Math.PI/180, el=Math.min(skySkyline(f)+view.el,maxEl==null?90:maxEl)*Math.PI/180;   /* maxEl: a camera path keeps the Earth inside the picture */
  SKY.dir=new THREE.Vector3(Math.cos(el)*Math.sin(f),Math.sin(el),Math.cos(el)*Math.cos(f));
  const D=SKY3D.far*0.7, s=2*D*Math.tan(view.size*Math.PI/180)/0.84; SKY.sprite.scale.set(s,s,1); SKY.D=D;
  SKY.sprite.material.map=SKY.earth[view.earth]; SKY.sprite.material.needsUpdate=true; SKY.sprite.material.opacity=1; SKY.eclS=s; SKY.ecl.on=view.earth==='eclipse';
  if(SKY.sprite2){ SKY.sprite2.visible=false; SKY.sprite2.material.opacity=0; SKY.sprite2.scale.set(s,s,1); }
  /* turn the sky so the Milky Way crosses the horizon a little left of where the camera looks */
  const n=new THREE.Vector3(0.35,0.5,0.79).normalize(), ca=Math.atan2(-n.x,n.z), cross=new THREE.Vector3(Math.cos(ca),0,Math.sin(ca)), Y=new THREE.Vector3(0,1,0), fl=f+view.az*Math.PI/180+0.45, want=new THREE.Vector3(Math.sin(fl),0,Math.cos(fl));
  let best=0, bd=-2; for(let q=0;q<360;q+=2){ const d=cross.clone().applyAxisAngle(Y,q*Math.PI/180).dot(want); if(d>bd){ bd=d; best=q; } }
  SKY.dome.rotation.y=best*Math.PI/180; for(const o of SKY.points) o.rotation.y=best*Math.PI/180;
  SKY.dome.material.color.setScalar(Math.min(2,view.milky*SKY3D.milky)); for(const o of SKY.points) o.material.opacity=Math.min(1,SKY3D.stars); }

/* how high the skyline stands (degrees) seen from the camera in direction f: rims, hills and the land outside; the Earth is placed above it */
function skySkyline(f){ const P=V3.cam.position, S=V3.scen, dx=Math.sin(f), dz=Math.cos(f); let best=0;
  for(let d=4;d<700;d*=1.08){ const x=P.x+dx*d, z=P.z+dz*d, R=S&&S.rect, inside=!R||(x>=R.x0&&x<=R.x1&&z>=R.z0&&z<=R.z1);
    const h=inside?v3H(x,z):v3ScHeight(S,x,z); best=Math.max(best,Math.atan2(h-P.y,d)*180/Math.PI); }
  return best; }
/* ---------- the shots ---------- */
const skyEase=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
function skyCan(){ return !!(SKY3D.on&&G&&!G.demo&&skyViewKey()&&v3Want()&&v3Init()); }
/* a plain shot (no path of its own) does not start where the camera looks into the Matron's roofed lair: no sky under the rock */
function skyUnderRoof(){ return !!(V3.look&&skyInRoof(V3.look.x,V3.look.z,SKY_ROOF.margin)); }
function skyOpen(){ if(!skyCan()||(SCENERY_MISSIONS[G.mission.id]||{}).noOpen) return;
  /* Dec 2026: many missions build their stage in the first fraction of a second (the Osprey wreck in Dead Man's Frequency, doors, pods, the Brood);
     let the battle run that long first, so it all stands there during the shot instead of popping up after it */
  for(let n=0;G.time<SKY3D.warm&&n<40;n++) update(STEP);
  /* look at your squad (the selected units, else all your units; the gathering point for the Swarm), not just at the map's start point */
  const at=skySquadAt(); if(at){ stopFollow(); centerOn(at.x,at.y); }
  const path=(SKY_PATHS[G.mission.id]||{}).open;
  if(!path&&skyUnderRoof()) return;
  SKY.shot={ k:'open', t0:null, view:SKY_VIEWS[skyViewKey()], path:path||null }; G.skyHold=true; }
/* where your squad stands (px): the gathering point when you play the Swarm, else the selected units, else all your units */
function skySquadAt(){ const r=G.side==='swarm'&&G.swarm&&G.swarm.rally; if(r) return { x:r.x, y:r.y };
  const own=G.sel.filter(e=>!e.dead&&e.kind==='unit'), us=own.length?own:G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction===G.side);
  return us.length?{ x:us.reduce((a,e)=>a+e.x,0)/us.length, y:us.reduce((a,e)=>a+e.y,0)/us.length }:null; }
function skyClose(){ if(!skyCan()||SKY.shot) return; const P=SKY_PATHS[G.mission.id]&&SKY_PATHS[G.mission.id].close, path=P&&(G.over&&G.over.win?P.win:P.lose);
  if(!path&&skyUnderRoof()) return;
  SKY.shot={ k:'close', t0:null, view:SKY_VIEWS[skyViewKey()], path:path||null }; }
function skyDone(){ const s=SKY.shot; if(!s) return; SKY.shot=null; if(s.k==='open') VIEW3D.dist=clamp(SKY3D.zoomTo,VIEW3D.minDist,VIEW3D.maxDist);   /* stays zoomed in on the squad (the wheel or + − change it as always) */ if(G) G.skyHold=false; if(SKY.group) SKY.group.visible=false;
  skyFade(0,true);
  if(V3.cam){ V3.cam.far=300; V3.cam.updateProjectionMatrix(); }
  if(typeof v3SceneryFinish==='function') v3SceneryFinish();
  if(s.k==='close'&&s.endDue&&G&&G.over) skyShowEnd(); }
function skyShowEnd(){ if(!G||G.endShown) return; G.endShown=true; return showEnd0(); }
/* the low camera must see the squad: if rock stands between, come closer, then a little higher (as low as it can) */
function skyLow(L,as,D){ const V=VIEW3D, ty=Math.max(0,v3H(L.x,L.z));   /* as: the camera's turns during the shot; it must see the squad from all of them */
  const clear=(p,d)=>as.every(a=>clear1(p,d,a)), clear1=(p,d,a)=>{ const r=p*Math.PI/180, hd=d*Math.cos(r), cx=L.x+hd*Math.sin(a), cz=L.z+hd*Math.cos(a), cy=Math.max(ty+d*Math.sin(r),v3H(cx,cz)+1.2);
    for(let k=0.08;k<0.95;k+=0.04){ const x=cx+(L.x-cx)*k, z=cz+(L.z-cz)*k, y=cy+(ty+0.7-cy)*k; if(v3H(x,z)>y) return false; } return true; };
  for(const p of [SKY3D.pitch,13,16,20,25,30]) for(const d of [D,D*0.7,D*0.5]) if(clear(p,d)) return { p, d };
  return { p:SKY3D.pitch, d:D*0.5 }; }
/* every frame in 3D, right after the normal camera: hold it low, then tilt (or the other way round) */
function v3SkyTick(now){ if(G&&G.over&&!G.skyClosed&&!SKY.shot){ G.skyClosed=true; skyClose(); }   /* the mission just ended: tilt up now, the end screen follows */
  const dt0=Math.min(0.1,Math.max(0,(now-(SKY.lastNow||now))/1000)); SKY.lastNow=now;
  const s=SKY.shot; if(!s){ skyRoofTick(dt0,false); return; }
  if(G!==s.G&&s.G){ SKY.shot=null; return; } s.G=G;
  if(s.t0==null){ s.t0=now; s.T=0; s.last=now; skyMake(); V3.cam.far=SKY3D.far; V3.cam.updateProjectionMatrix(); }
  const dt=Math.min(0.25,Math.max(0,(now-s.last)/1000)); s.T+=dt; s.last=now;   /* frame time, capped: a slow first frame (shaders being built) does not eat the shot */
  if(s.path) return skyPathTick(s,now,dt);
  skyRoofTick(dt,!skyInRoof(V3.cam.position.x,V3.cam.position.z,SKY_ROOF.margin));
  const T=s.T, S=SKY3D, V=VIEW3D, L=V3.look;
  if(s.k==='open'){ if(T>=S.openHold+S.openTilt) return skyDone(); } else if(T>=S.closeTilt+S.closeHold&&s.endDue) return skyDone();
  /* circling round the squad: the opening starts turned and ends where your camera stands; the closing turns on from there */
  if(s.dir==null){ const id=(G.mission&&G.mission.id)||''; let h=0; for(const ch of id) h=(h*31+ch.charCodeAt(0))|0;
    s.dir=s.k==='open'?(h&1?1:-1):(s.view.az>=0?-1:1);   /* opening: turns one way or the other, by mission; closing: towards the Earth */ }
  if(!s.low){ const t0=s.k==='open'?S.openTurn:0, t1=s.k==='open'?0:S.closeTurn, as=[0,0.25,0.5,0.75,1].map(k=>(V3.yawR||0)+(t0+(t1-t0)*k)*s.dir*Math.PI/180); s.low=skyLow(L,as,s.k==='open'?S.zoomTo:V.dist); }
  if(!s.rise) s.rise=skyRise(s,L);   /* the camera's height over rock along the whole path, worked out once, smooth */
  const q=skyPose(s,T), ty=Math.max(0,v3H(L.x,L.z)), hd=q.dist*Math.cos(q.p), cx=L.x+hd*Math.sin(q.a), cz=L.z+hd*Math.cos(q.a);
  V3.cam.position.set(cx,ty+q.dist*Math.sin(q.p)+skyRiseAt(s,T),cz); V3.cam.lookAt(L.x,ty,L.z);
  V3.cam.rotateX(S.lift*q.w*Math.PI/180);   /* look up a little: more sky in the picture */
  if(!s.placed){ s.placed=true; skyPlace(s.view,q.a); }   /* placed for where the camera looks when the shot starts, from where the low camera stands (the Earth just above the skyline) */
  SKY.group.visible=q.w>0.001; SKY.dome.position.copy(V3.cam.position); for(const o of SKY.points) o.position.copy(V3.cam.position); SKY.sprite.position.copy(V3.cam.position).addScaledVector(SKY.dir,SKY.D);
  skyEclipse(now/1000); }
/* where the shot's camera is at time T: w (1 = the shot's low camera, 0 = the normal camera), its turn a, its tilt p and distance */
function skyPose(s,T){ const S=SKY3D, V=VIEW3D; let w;
  if(s.k==='open') w=1-skyEase((T-S.openHold)/Math.max(0.01,S.openTilt)); else w=skyEase(T/Math.max(0.01,S.closeTilt));
  const turn=(s.k==='open'?S.openTurn*(1-skyEase(T/Math.max(0.01,S.openHold+S.openTilt))):S.closeTurn*skyEase(Math.min(1,T/Math.max(0.01,S.closeTilt+S.closeHold))))*s.dir*Math.PI/180;
  const end=s.k==='open'?S.zoomTo:V.dist;
  return { w, a:(V3.yawR||0)+turn, p:(s.low.p+(V.pitch-s.low.p)*(1-w))*Math.PI/180, dist:s.low.d+(end-s.low.d)*(1-w) }; }
/* Dec 2026: the camera used to jump up and down where it passed over rock (it was pushed up to the ground under it, frame by frame).
   Now the whole path is sampled once: how much it must rise above its own line to stay clear of the rock under it and round it,
   then that need is spread out (the camera never rises or sinks faster than SKY3D.riseRate tiles a second) and smoothed. */
function skyRise(s,L){ const S=SKY3D, dur=s.k==='open'?S.openHold+S.openTilt:S.closeTilt+S.closeHold, ty=Math.max(0,v3H(L.x,L.z));
  return skyRiseCurve(dur,T=>{ const q=skyPose(s,T), hd=q.dist*Math.cos(q.p); return { x:L.x+hd*Math.sin(q.a), y:ty+q.dist*Math.sin(q.p), z:L.z+hd*Math.cos(q.a) }; }); }
/* the same for any path: pos(T) gives where the camera would be without rising (tiles) */
function skyRiseCurve(dur,pos){ const S=SKY3D, N=160, need=new Float32Array(N+1);
  for(let i=0;i<=N;i++){ const c=pos(i/N*dur), cx=c.x, cz=c.z, y=c.y;
    let g=v3H(cx,cz); for(let k=0;k<6;k++){ const an=k/6*Math.PI*2; g=Math.max(g,v3H(cx+Math.cos(an)*0.9,cz+Math.sin(an)*0.9)); }   /* the rock round it too */
    need[i]=Math.max(0,g+S.clear-y); }
  const dt=dur/N, env=new Float32Array(N+1);
  for(let i=0;i<=N;i++){ let m=0; for(let j=0;j<=N;j++){ const v=need[j]-S.riseRate*Math.abs(i-j)*dt; if(v>m) m=v; } env[i]=m; }   /* rise early, sink late, never steeper than riseRate */
  let out=env; const R=14;   /* then rounded off: two passes of a moving average */
  for(let pass=0;pass<2;pass++){ const o=new Float32Array(N+1); for(let i=0;i<=N;i++){ let t=0,n=0; for(let j=i-R;j<=i+R;j++){ t+=out[Math.max(0,Math.min(N,j))]; n++; } o[i]=t/n; } out=o; }
  return { out, dur, N }; }
function skyRiseAt(s,T){ const r=s.rise; if(!r) return 0; const x=Math.max(0,Math.min(r.N,T/r.dur*r.N)), i=Math.min(r.N-1,Math.floor(x)), f=x-i, o=r.out, at=k=>o[Math.max(0,Math.min(r.N,k))];
  const p0=at(i-1), p1=at(i), p2=at(i+1), p3=at(i+2);   /* a smooth curve through the samples (Catmull-Rom), no corners */
  return Math.max(0,0.5*(2*p1+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f)); }
/* the eclipse moving: the corona turns very slowly and breathes, the fire flickers (two layers take turns, each swelling a little), the bead's glare pulses */
function skyEclipse(t){ const E=SKY.eclSprites; if(!E) return; const on=!!SKY.ecl.on, s=SKY.eclS||1, P=SKY.sprite.position, k=0.42*s;   /* k: the Earth's radius */
  for(const o of [E.corona,E.burst,...E.flames]){ o.visible=on; o.position.copy(P); } if(!on) return;
  const c=k/SKY_ECL.corona*(1+0.02*Math.sin(t*0.7)); E.corona.scale.set(c,c,1); E.corona.material.rotation=t*0.015; E.corona.material.opacity=0.75+0.1*Math.sin(t*0.9);
  E.flames.forEach((o,i)=>{ const ph=t*(1.3+i*0.4)+i*2.1, sw=1+0.015*Math.sin(ph*1.7); const f=k/SKY_ECL.flames*sw; o.scale.set(f,f,1);
    o.material.opacity=0.45+0.35*(0.5+0.5*Math.sin(ph))*(0.85+0.15*Math.sin(t*11+i*3)); o.material.rotation=Math.sin(t*0.05+i)*0.01; });
  const D=-0.75, bx=Math.cos(D)*k*1.005, by=Math.sin(D)*k*1.005, cam=V3.cam, right=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion), up=new THREE.Vector3(0,1,0).applyQuaternion(cam.quaternion);
  E.burst.position.copy(P).addScaledVector(right,bx).addScaledVector(up,by); const b=k*(1.5+0.25*Math.sin(t*2.3)+0.1*Math.sin(t*13)); E.burst.scale.set(b,b,1); E.burst.material.opacity=0.85; E.burst.material.rotation=t*0.03;
  V3.sun.intensity*=1+0.18*Math.max(0,Math.sin(t*1.3))*Math.max(0,Math.sin(t*0.37+1));   /* the fire's light on the land: now and then the red light swells a little */ }
/* ---------- Maw Depths (Dec 2026): the lair's rock roof and the finales' own camera paths ----------
   The map is the sunken floor of Tycho Maw, open to the sky; only the Matron's lair in the north-east still lies under the rock.
   SKY_ROOF: that rock, a rugged dome over the lair (tiles). It only shows during a shot, while the camera stands outside it and is not
   looking into the lair up close; in play it is never there (it would hide the fight). */
const SKY_ROOF = { margin:0.12, rate:2.5, maps:{ depths:{ x:78.5, y:11, rx:12.5, ry:10.5, h:7, col:'#433d4c' } } };   /* the rock takes the fog of war like the map: dark where nobody has been */
function skyRoofDef(){ return G&&G.map&&SKY_ROOF.maps[G.map.id]||null; }
function skyInRoof(x,z,m){ const R=skyRoofDef(); if(!R) return false; const k=1+(m||0); return ((x-R.x)/(R.rx*k))**2+((z-R.y)/(R.ry*k))**2<1; }
function skyRoofMake(){ const R=skyRoofDef(); if(!R||!V3.g) return null; if(V3.roof&&V3.roof.parent===V3.g) return V3.roof;
  const geo=new THREE.SphereGeometry(1,56,22,0,Math.PI*2,0,Math.PI/2), P=geo.attributes.position;
  for(let i=0;i<P.count;i++){ const x=P.getX(i), y=P.getY(i), z=P.getZ(i), n=v3ScFbm(x*3+5,z*3+y*2,51,4), m=v3ScFbm(x*9,z*9+y*5,53,3);
    const r=1+0.22*(n-0.5)+0.1*(m-0.5); P.setXYZ(i,x*r,Math.pow(Math.max(0,y),0.6)*(0.8+0.4*n)+0.1*(m-0.5)-0.15*(1-y),z*r); }   /* lumpy rock: steep flanks into the ground, a rounded top */
  geo.computeVertexNormals();
  const mat=v3Fogify(new THREE.MeshLambertMaterial({ color:R.col, flatShading:true, transparent:true, opacity:0, depthWrite:false }));
  const o=new THREE.Mesh(geo,mat); o.scale.set(R.rx,R.h,R.ry); o.position.set(R.x,-0.4,R.y); o.raycast=()=>{}; o.visible=false; o.renderOrder=1; o.name='lairRoof';
  V3.g.add(o); return V3.roof=o; }
function skyRoofTick(dt,want){ if(!skyRoofDef()) return; const o=skyRoofMake(); if(!o) return; const m=o.material, t=want&&SKY.shot?1:0, inside=V3.cam&&skyInRoof(V3.cam.position.x,V3.cam.position.z,SKY_ROOF.margin);
  m.opacity+=Math.max(-SKY_ROOF.rate*dt,Math.min(SKY_ROOF.rate*dt,t-m.opacity)); if(!SKY.shot||inside) m.opacity=t?m.opacity:0;   /* back in play, or the camera under it: gone at once */
  o.visible=m.opacity>0.01; m.depthWrite=m.opacity>0.97; }

/* the darkness the Seed Wakes ends in: a black sheet over the battlefield, under the end screen */
function skyFade(v,soft){ let el=document.getElementById('sky-fade');
  if(!el){ if(!v) return; el=document.createElement('div'); el.id='sky-fade'; el.style.cssText='position:fixed;inset:0;background:#000;pointer-events:none;z-index:9;opacity:0'; document.body.appendChild(el); }
  el.style.transition=soft?'opacity .9s ease':'none'; el.style.opacity=String(Math.max(0,Math.min(1,v))); }

/* camera paths. A path is a list of keys the camera glides between: t (s), L (the point it looks at, tiles), a (its turn, rad) or face
   (a point it looks towards, it stands on the other side), p (degrees above the ground), d (distance, tiles), lift (degrees it looks up
   besides), w (1 = the sky is out), fade (0..1 black), low:true (p and d as low as the plain shot stands there, with the sky), turn
   (degrees added to the turn), ease ('io' default, 'in' speeding up, 'out' slowing down, 'lin'). An opening ends on your normal camera. */
const SKY_FINALE = { mouth:{ x:58.5, z:13.5 }, lair:{ x:78, z:11.5 }, camp:{ x:12, z:44 }, campOut:{ x:3, z:50 } };   /* Maw Depths, tiles: before the lair's tunnel, the lair, the Corps camp at the cave mouth and past it */
const skyT=e=>({ x:e.x/TILE, z:e.y/TILE });
const skyHere=()=>({ x:V3.look.x, z:V3.look.z });
const kNorm=(t,L,o)=>({ t, L, a:V3.yawR||0, p:VIEW3D.pitch, d:VIEW3D.dist, lift:0, w:0, ...o });
const kLow=(t,L,face,o)=>({ t, L, face, low:true, lift:SKY3D.lift, w:1, ...o });
const kAt=(t,L,p,d,o)=>({ t, L, p, d, lift:0, w:0, ...o });
const SKY_PATHS = {
  /* The Matron, won: from her body out of the lair, then low before its tunnel with the lair's rock and the crescent Earth over it, which grows to half: the moon has a chance */
  'brood-mother':{ close:{ win:()=>{ const m=G.vars.mother; if(!m) return null; const B=skyT(m), F=SKY_FINALE;
    return { dur:10.4, morph:{ to:'half', t0:6.8, t1:9.6 }, keys:[ kNorm(0,skyHere()), kAt(1.6,B,50,12), kAt(3,B,46,11,{ turn:14 }), kLow(6.4,F.mouth,F.lair), kLow(10.4,F.mouth,F.lair,{ turn:-8 }) ] }; } } },
  /* The Matron's Call. Opening: at her in the dark of her lair, back out along the tunnels to the cave mouth, low there with the sky the Corps
     comes from, then down to your gathering point. Won: from the sky over her lair into it, where she lays her first new eggs. */
  'swarm-mother':{
    open:()=>{ const m=G.vars.mother; if(!m) return null; const M=skyT(m), F=SKY_FINALE, a0=V3.yawR||0, end=skyT(skySquadAt()||m);
      return { dur:11.6, keys:[ kAt(0,M,36,10,{ a:a0+Math.PI*0.6 }), kAt(2,M,33,9,{ a:a0+Math.PI*0.72 }), kAt(3.6,F.mouth,46,16,{ ease:'in' }),
        kLow(6.6,F.camp,F.campOut,{ ease:'out' }), kLow(8.6,F.camp,F.campOut,{ turn:-10 }), kNorm(11.6,end,{ d:SKY3D.zoomTo }) ] }; },
    close:{ win:()=>{ const m=G.vars.mother; if(!m||m.dead) return null; const M=skyT(m), F=SKY_FINALE;
      return { dur:10.6, keys:[ kNorm(0,skyHere()), kLow(2.6,F.mouth,F.lair), kLow(4.2,F.mouth,F.lair,{ turn:6 }), kAt(7.2,M,34,9,{ ease:'io' }), kAt(10.6,M,32,8.5,{ turn:14 }) ],
        events:[ { at:6.6, do:()=>{ for(let i=0;i<3;i++){ const a=i/3*Math.PI*2+0.4, r=(2+i*0.5)*TILE; layEgg(m.x+Math.cos(a)*r,m.y+Math.sin(a)*r,i?'drone':'crawler'); } bossAnim(m,'egg'); SFX.play('hatch',m.x,m.y); } } ],
        tick:dt=>{ if(m.bossAnim) m.bossAnim.at-=dt; } }; } } },   /* the battle stands still after the end: her egg-laying plays on the shot's clock */
  /* The Seed Wakes. Opening: high over Tycho Maw, looking out over its rim at the Earth, then straight down the borehole to the crew.
     Won (Ascension): a last low look at the light, then down: along a blood trail towards the lair, into the dark. */
  'rogue-mothers-blood':{
    open:()=>{ const at=skySquadAt(); if(!at) return null; const C=skyT(at), mid={ x:G.map.w/2, z:G.map.h/2 }, a1=Math.atan2(mid.x-C.x,mid.z-C.z);   /* looking out over the rim of the pit (its floor is still dark), then down its wall */
      return { dur:8, land:true, keys:[ kAt(0,C,86,40,{ a:a1+0.12, lift:80, w:1 }), kAt(2.6,C,86,40,{ a:a1-0.05, lift:80, w:1 }), kAt(5.2,C,89,24,{ a:a1-0.2, ease:'in' }), kNorm(8,C,{ d:SKY3D.zoomTo, ease:'out' }) ] }; },
    close:{ win:()=>{ const at=skySquadAt(); if(!at) return null; const C=skyT(at), F=SKY_FINALE, dx=F.lair.x-C.x, dz=F.lair.z-C.z, n=Math.hypot(dx,dz)||1, vx=dx/n, vz=dz/n;
      const away={ x:C.x-vx*10, z:C.z-vz*10 }, deep={ x:C.x+vx*4, z:C.z+vz*4 };
      return { dur:8.6, keys:[ kNorm(0,skyHere()), kLow(2.2,C,away), kLow(3.8,C,away,{ turn:5 }), kAt(5.6,C,88,10,{ fade:0.15 }), kAt(8,deep,89.5,1.6,{ fade:1, ease:'in' }), kAt(8.6,deep,89.5,1.6,{ fade:1 }) ],
        events:[ { at:0, do:()=>{ const D=G.drags||(G.drags=[]); for(const u of G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction===G.side)){ let x=u.x, y=u.y;   /* blood trails into the deep */
          for(let k=0;k<10;k++){ const nx=x+vx*TILE*0.6+rand(-3,3), ny=y+vz*TILE*0.6+rand(-3,3); D.push({ x1:x, y1:y, x2:nx, y2:ny, t:ANIM.dragLife, blood:k%2===0 }); x=nx; y=ny; } } } } ] }; } } }
};
function skyEaseBy(k,u){ return k==='lin'?u:k==='in'?u*u:k==='out'?1-(1-u)*(1-u):skyEase(u); }
/* turn the keys into numbers once the shot starts (the camera exists by then) */
function skyPathResolve(s){ const P=s.path(); if(!P) return null; let a=V3.yawR||0;
  for(const k of P.keys){ if(k.face) a=Math.atan2(k.L.x-k.face.x,k.L.z-k.face.z); else if(k.a!=null) a=k.a; k.a=a+(k.turn||0)*Math.PI/180;
    if(k.low){ const q=skyLow(k.L,[k.a],SKY3D.zoomTo); k.p=q.p; k.d=q.d; }
    k.ty=Math.max(0,v3H(k.L.x,k.L.z)); k.fade=k.fade||0; }
  for(const e of P.events||[]) e.done=false; return P; }
function skyPathPose(P,T){ const K=P.keys; let i=0; while(i<K.length-2&&T>=K[i+1].t) i++;
  const A=K[i], B=K[Math.min(i+1,K.length-1)], u=skyEaseBy(B.ease,B===A?1:Math.max(0,Math.min(1,(T-A.t)/Math.max(0.001,B.t-A.t)))), l=(x,y)=>x+(y-x)*u;
  let da=B.a-A.a; da=Math.atan2(Math.sin(da),Math.cos(da));
  return { L:{ x:l(A.L.x,B.L.x), z:l(A.L.z,B.L.z) }, ty:l(A.ty,B.ty), a:A.a+da*u, p:l(A.p,B.p)*Math.PI/180, d:l(A.d,B.d), lift:l(A.lift,B.lift), w:l(A.w,B.w), fade:l(A.fade,B.fade) }; }
function skyPathCam(q){ const hd=q.d*Math.cos(q.p); return { x:q.L.x+hd*Math.sin(q.a), y:q.ty+q.d*Math.sin(q.p), z:q.L.z+hd*Math.cos(q.a) }; }
function skyPathTick(s,now,dt){
  if(!s.P){ s.P=skyPathResolve(s); if(!s.P){ s.path=null; return; } s.rise=skyRiseCurve(s.P.dur,T=>skyPathCam(skyPathPose(s.P,T)));
    if(s.P.land&&typeof v3SceneryFinish==='function') v3SceneryFinish(); }   /* a path that opens on the far land: build it all now, not a slice per frame */
  const P=s.P, T=s.T;
  if(T>=P.dur&&(s.k==='open'||s.endDue)) return skyDone();
  for(const e of P.events||[]) if(!e.done&&T>=e.at){ e.done=true; try{ e.do(); }catch(err){ console.warn(err); } }
  if(P.tick) P.tick(dt,T);
  const q=skyPathPose(P,T), c=skyPathCam(q), cam=V3.cam;
  cam.position.set(c.x,c.y+skyRiseAt(s,T),c.z); cam.lookAt(q.L.x,q.ty,q.L.z); cam.rotateX(q.lift*Math.PI/180);
  const up=q.w>0.001;
  if(up&&!s.skyOn){ /* the sky comes out: place the Earth for where the camera will stand when it is all out */
    const K=P.keys, k=K.find(k=>k.t>=T&&k.w>=0.99)||K.find(k=>k.w>=0.99), q2=k?skyPathPose(P,k.t):q, c2=skyPathCam(q2), keep=cam.position.clone();
    const top=-Math.atan2(c2.y-q2.ty,q2.d*Math.cos(q2.p))*180/Math.PI+q2.lift+VIEW3D.fov/2;   /* the top edge of the picture there, in degrees above level */
    cam.position.set(c2.x,c2.y,c2.z); skyPlace(s.view,q2.a,top-s.view.size-3); cam.position.copy(keep); }
  s.skyOn=up; SKY.group.visible=up;
  SKY.dome.position.copy(cam.position); for(const o of SKY.points) o.position.copy(cam.position); SKY.sprite.position.copy(cam.position).addScaledVector(SKY.dir||new THREE.Vector3(0,1,0),SKY.D||1);
  if(P.morph&&SKY.sprite2){ const k=skyEase((T-P.morph.t0)/Math.max(0.01,P.morph.t1-P.morph.t0)), e2=SKY.sprite2;
    if(e2.material.map!==SKY.earth[P.morph.to]){ e2.material.map=SKY.earth[P.morph.to]; e2.material.needsUpdate=true; }
    e2.visible=k>0.001; e2.material.opacity=k; SKY.sprite.material.opacity=1-k; e2.position.copy(SKY.sprite.position); e2.scale.copy(SKY.sprite.scale); }
  skyFade(q.fade);
  skyRoofTick(dt,!skyInRoof(cam.position.x,cam.position.z,SKY_ROOF.margin)&&!(skyInRoof(q.L.x,q.L.z)&&q.w<0.5));
  skyEclipse(now/1000); }
/* a click or a key skips the shot */
function skySkip(e){ if(!SKY.shot) return; if(e.type==='keydown'&&['Shift','Control','Alt','Meta'].includes(e.key)) return;
  e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation(); SKY.shot.endDue=true; skyDone(); }
window.addEventListener('keydown',skySkip,true); window.addEventListener('pointerdown',skySkip,true);
/* hooks: a mission that starts in 3D opens with the shot; the end screen waits for the closing shot */
const startMission0=startMission;
startMission=function(m,opts){ SKY.shot=null; const r=startMission0(m,opts); if(!(opts&&opts.demo)) skyOpen(); return r; };
const showEnd0=showEnd;
showEnd=function(){ if(SKY.shot&&SKY.shot.k==='close'){ SKY.shot.endDue=true; return; }   /* still tilting up or holding: skyDone shows it */
  return skyShowEnd(); };
