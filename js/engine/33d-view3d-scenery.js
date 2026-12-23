'use strict';
/* ---------- 3D view: the moon round the map (Dec 2026) ----------
   Part of the 3D view (33-view3d.js holds setup, terrain and the frame). Only looks: nothing here is walked on, clicked or seen by units.
   - The land beyond the map: regolith that starts at the rock border round the map, rolls gently with craters and rises to hills far out
     (a cave map gets cavern rock walls instead; a pit map, Maw Depths since Dec 2026, a crater wall that rises round it and falls
     away again to the open land, so the sky shows over its rim). It is always shown dimmed, as dark as a place you saw before but nobody sees now
     (the "Explored areas" light setting counts), and it fades into a low dust haze towards the distance.
   - Landmarks out there that tell the story of the map: colony domes, ruins, relay masts and uplink dishes, beacon roads, mine
     headframes, a launch gantry, smoke plumes, crystal clusters, hypha veins crawling in from outside. Per map in SCENERY_MAPS,
     extra per mission in SCENERY_MISSIONS.
   - A mood per mission: the colour and angle of the sunlight, the soft light, the haze and the dust. It changes colours, not how dark
     a mission is (SCENERY_MOODS).
   - Thin wisps of dust that drift low over the map itself, only over ground you have seen.
   Menu → Settings → "3D landscape round the map" switches the land, landmarks and dust off (the mood's light stays). */
const SCENERY3D = {
  on:true,                                                                      /* set by Menu → Settings (hc-light 'scenery') */
  reach:330, step:1.2, grow:14,                                                 /* how far the land goes (tiles past the rock border); grid spacing at the border and how fast it widens */
  roll:1.3, rollSize:16, hills:24, hillsFrom:55, hillsTo:240, hillSize:55,      /* gentle rolling ground near the map; hills that rise far out (tiles) */
  craters:320, craterMax:16,                                                    /* small craters in the land outside, the biggest radius (tiles) */
  bigCraters:12, bigMin:10, bigMax:38,                                           /* big craters (Dec 2026): how many, smallest and biggest radius (tiles); raised rims, a flat floor, a peak in the biggest, bright rays */
  ridges:14, ridgeFrom:6, ridgeRise:26, ridgeSize:24,                          /* mountain ridges: how high (tiles), from how far past the border, over how many tiles they rise, how wide; only in some regions, plains in between */
  relief:1.6,                                                                   /* contrast between sunny and shady slopes outside (1 = plain light), so hills and craters stand out */
  edgeBlend:6,                                                                  /* the rock border round the map turns into the land outside over this many tiles (colour and darkness) */
  cave:18, caveRise:14,                                                         /* cave maps: how high the cavern rock rises (tiles) and within how many tiles of the border */
  pitRim:7, pitRise:9, pitCrest:5, pitFall:16,                                  /* pit maps (Maw Depths, Dec 2026): how high the crater wall stands (tiles), over how many tiles past the border it rises, how wide its crest is, over how many tiles it falls to the land outside */
  dim:1, darkFloor:0.22, darkHaze:0.5,                                          /* brightness × (on top of the "seen before" darkness); in dark missions the land never darker than darkFloor and the far haze as bright as darkHaze, so the silhouettes still read */
  haze:0.8, hazeDist:95, hazeLow:4,                                             /* dust haze outside: at most, tiles until it is mostly there, below what height (tiles) it lies thicker */
  wisps:0.8, wispSpeed:0.5, wispSize:1, wispLift:0.3,                           /* dust wisps over the map: how thick (0 = none), drift speed, size, height above the ground (tiles) */
  lamps:1, smoke:1,                                                             /* landmark lamps and smoke plumes: how bright (0 = off) */
  budget:5                                                                      /* building the land: at most this many ms per frame */
};
/* moods: sun = colour of the sunlight, dir = where it comes from (x, up, z; the old fixed light was -16,24,-9), sky/ground = the soft light from above/below,
   haze = colour of the dust haze outside the map, wisp = colour of the dust over the map, tint = colour of the land outside */
const SCENERY_MOODS = {
  day:        { sun:'#f0f4ff', dir:[-16,24,-9], sky:'#b8c6e4', ground:'#2a2a33', haze:'#6a7080', wisp:'#cfcac2', tint:'#ffffff' },
  lowsun:     { sun:'#ffe2c2', dir:[-24,14,-7], sky:'#c6bed6', ground:'#30292a', haze:'#7a6a5e', wisp:'#dccab0', tint:'#f6ece0' },
  copper:     { sun:'#ffc8a0', dir:[-20,16,9],  sky:'#b9a7b9', ground:'#30262a', haze:'#735248', wisp:'#d6aa8a', tint:'#f2e0d4' },
  earthlight: { sun:'#a8c0ff', dir:[14,22,12],  sky:'#8ea4d8', ground:'#1e2230', haze:'#33405e', wisp:'#a2b0d0', tint:'#e2e8f6' },
  eclipse:    { sun:'#ff9c70', dir:[-12,18,11], sky:'#a8788a', ground:'#24181c', haze:'#4a2c30', wisp:'#b88676', tint:'#f2dcd4' },
  cave:       { sun:'#c8c0d8', dir:[-5,30,-4],  sky:'#9a90b0', ground:'#1c1822', haze:'#231b2c', wisp:'#aa9cbc', tint:'#d6cfe0', wisps:0.4 },
  pit:        { sun:'#b8c4f0', dir:[8,30,10],   sky:'#9a98c0', ground:'#1c1a24', haze:'#2c2a40', wisp:'#aaa2c4', tint:'#d8d4e6', wisps:0.4 }   /* the sunken floor of Tycho Maw (Dec 2026): earthlight from high up, a crescent Earth in the shots */
};
/* per map: style 'open', 'cave' or 'pit', tint of the regolith, and landmarks.
   A landmark: { k:kind, side:'n'|'s'|'e'|'w', at:0..1 along that side (west→east, north→south), out:tiles past the rock border, rot:degrees, s:size, …kind options }.
   Kinds: dome, ruin, mast, dish, beacons (a road of blinking lights towards the map), headframe, gantry, plume, crystals, veins. */
const SCENERY_MAPS = {
  canyons: { tint:'#ffffff', pieces:[
    { k:'beacons', side:'s', at:0.42, out:4, n:7 },                            /* the approach to the drop zone */
    { k:'mast', side:'e', at:0.35, out:7, s:1.1 },                            /* Kappa's relay, far off */
    { k:'dome', side:'w', at:0.6, out:9, s:0.9 } ] },
  kappa: { tint:'#ffffff', pieces:[
    { k:'mast', side:'n', at:0.3, out:5 }, { k:'mast', side:'w', at:0.7, out:8, s:0.8 },
    { k:'beacons', side:'s', at:0.62, out:3, n:8 },                            /* the convoy road */
    { k:'dome', side:'e', at:0.45, out:8 } ] },
  maw: { tint:'#cfcac6', pieces:[                                              /* dark old lava */
    { k:'headframe', side:'n', at:0.25, out:6 }, { k:'headframe', side:'e', at:0.7, out:8, s:0.9 },
    { k:'plume', side:'w', at:0.4, out:9, fire:true }, { k:'plume', side:'s', at:0.8, out:12 },
    { k:'crystals', side:'n', at:0.75, out:6 } ] },
  hollow: { tint:'#f4f0ea', pieces:[                                           /* the ruins of the first colony go on outside */
    { k:'ruin', side:'n', at:0.4, out:5 }, { k:'ruin', side:'e', at:0.55, out:6, s:1.2 }, { k:'ruin', side:'s', at:0.25, out:7, s:0.8 },
    { k:'mast', side:'w', at:0.45, out:5, tilt:38, dead:true } ] },        /* a toppled mast */
  mare: { tint:'#ebe7e2', pieces:[                                             /* a dead mining town */
    { k:'headframe', side:'n', at:0.6, out:5, dead:true }, { k:'headframe', side:'w', at:0.3, out:7, s:1.1, dead:true },
    { k:'dome', side:'e', at:0.3, out:5, dead:true }, { k:'dome', side:'s', at:0.7, out:7, s:0.8, dead:true },
    { k:'mast', side:'e', at:0.8, out:12, s:1.2 } ] },                       /* one light still blinks, far away */
  convoy: { tint:'#f2ece4', pieces:[
    { k:'headframe', side:'w', at:0.3, out:5, s:1.2 },                       /* Ridgeback Mine */
    { k:'beacons', side:'w', at:0.5, out:3, n:5 },
    { k:'gantry', side:'e', at:0.28, out:7 },                                 /* the launch pad */
    { k:'beacons', side:'e', at:0.5, out:3, n:5 } ] },
  depths: { style:'pit', tint:'#d4cede', pieces:[
    { k:'crystals', side:'n', at:0.3, out:4 }, { k:'crystals', side:'e', at:0.6, out:5, s:1.3 }, { k:'crystals', side:'s', at:0.45, out:3 }, { k:'crystals', side:'w', at:0.7, out:4, s:0.8 },
    { k:'veins', side:'n', at:0.7, out:6 }, { k:'veins', side:'w', at:0.3, out:6 } ] },
  high: { tint:'#ffffff', hills:1.4, pieces:[                                  /* the uplink dishes */
    { k:'dish', side:'n', at:0.3, out:6 }, { k:'dish', side:'e', at:0.5, out:9, s:1.2 }, { k:'dish', side:'w', at:0.7, out:7, s:0.9 } ] }
};
const SCENERY_FLAT = new Set(['dome','ruin','mast','dish','headframe','gantry']);   /* landmarks that get level ground under them */
/* per mission: mood (Blackout has been dark for a week: the crescent, not the eclipse, which lasts hours; the three finales, High Ground, The Matron's Call and The Seed Wakes, run under the eclipse; Mare Colony (Blackout, Lights Out, Cold Harvest) has the crescent), extra landmarks (add), and noOpen:true for no 3D opening shot (33e; Cold Harvest: the crew starts in a corridor, the low circling camera only sees walls). A mission not listed: 'earthlight' when it is a dark mission, else 'day'. */
const SCENERY_VEINS = [ { k:'veins', side:'n', at:0.55, out:6 }, { k:'veins', side:'e', at:0.35, out:6 }, { k:'veins', side:'s', at:0.2, out:6 } ];   /* the Mycelium is bigger than this map */
const SCENERY_MISSIONS = {
  'training-corps':{ mood:'day' }, 'training-swarm':{ mood:'day' }, 'training-swarm-tactics':{ mood:'day' },
  'dust-landing':{ mood:'lowsun' }, 'hold-kappa':{ mood:'day' }, 'burn-the-brood':{ mood:'day', add:[{ k:'plume', side:'n', at:0.55, out:8, fire:true }] },
  'hollow-colony':{ mood:'lowsun' }, 'night-shift':{ mood:'earthlight' }, 'blackout':{ mood:'earthlight' }, 'dead-signal':{ mood:'day' },
  'brood-mother':{ mood:'pit' }, 'high-ground':{ mood:'eclipse' },
  'rogue-osprey-down':{ mood:'lowsun', add:[{ k:'plume', side:'e', at:0.3, out:7, fire:true }] }, 'rogue-needle-and-thread':{ mood:'day' },
  'rogue-dead-air':{ mood:'day' }, 'rogue-cold-harvest':{ mood:'earthlight', noOpen:true }, 'rogue-the-fever':{ mood:'lowsun' }, 'rogue-hunted':{ mood:'lowsun' },
  'rogue-among-them':{ mood:'copper' }, 'rogue-mothers-blood':{ mood:'eclipse', add:SCENERY_VEINS },
  'swarm-waking':{ mood:'lowsun', add:SCENERY_VEINS }, 'swarm-graft':{ mood:'day', add:SCENERY_VEINS }, 'swarm-siege':{ mood:'day', add:SCENERY_VEINS },
  'swarm-lights':{ mood:'earthlight', add:SCENERY_VEINS }, 'swarm-choir':{ mood:'copper', add:SCENERY_VEINS }, 'swarm-signal':{ mood:'lowsun', add:SCENERY_VEINS },
  'swarm-mother':{ mood:'eclipse', add:SCENERY_VEINS }
};
function sceneryMood(m){ m=m||G.mission; const s=SCENERY_MISSIONS[m.id]; return SCENERY_MOODS[s&&s.mood]||SCENERY_MOODS[m.dark?'earthlight':'day']; }

/* ---------- shared bits ---------- */
const V3SC = { u:null };
function v3ScU(){ return V3SC.u||(V3SC.u={ scRect:{ value:new THREE.Vector4(0,0,1,1) }, scDim:{ value:0.45 }, scHaze:{ value:new THREE.Vector4(0.4,0.4,0.45,0.8) }, scHz:{ value:new THREE.Vector3(95,4,0.45) }, scTime:{ value:0 }, scRelief:{ value:1.6 } }); }
/* how far a point lies outside the rock border, in the shaders */
const V3SC_GLSL=`uniform vec4 scRect; uniform float scDim; uniform vec4 scHaze; uniform vec3 scHz; uniform float scRelief; varying vec3 scW;
float scOut(vec2 p){ vec2 q=max(vec2(0.0),max(scRect.xy-p,p-scRect.zw)); return length(q); }
vec3 scFade(vec3 c){ c=max(vec3(0.0),(c-0.3)*scRelief+0.3);   /* more contrast between sunny and shady slopes: hills and craters read */
  float h=scHaze.a*(1.0-exp(-scOut(scW.xz)/scHz.x)); h=min(1.0,h*(1.0+0.7*(1.0-smoothstep(0.0,scHz.y,scW.y)))); return mix(c*scDim,scHaze.rgb*scHz.z,h); }`;
/* a lit material for the land and the landmarks: dimmed, and fading into the haze with distance */
function scMat(col,o={}){ const k='sc'+col+JSON.stringify(o); if(MAT[k]) return MAT[k];
  const m=new THREE.MeshLambertMaterial({ color:col, ...o }), U=v3ScU();
  m.customProgramCacheKey=()=>'v3scenery';
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{ scRect:U.scRect, scDim:U.scDim, scHaze:U.scHaze, scHz:U.scHz, scRelief:U.scRelief });
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 scW;')
      .replace('#include <project_vertex>','#include <project_vertex>\n scW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+V3SC_GLSL)
      .replace('#include <dithering_fragment>','#include <dithering_fragment>\n gl_FragColor.rgb=scFade(gl_FragColor.rgb);'); };
  return MAT[k]=m; }
function scLampMat(col){ const k='scl'+col; return MAT[k]||(MAT[k]=new THREE.MeshBasicMaterial({ color:col })); }
function v3ScNoise(x,z,s){ const i=Math.floor(x), j=Math.floor(z), fx=x-i, fz=z-j, ux=fx*fx*(3-2*fx), uz=fz*fz*(3-2*fz);
  const a=hash2(i,j,s), b=hash2(i+1,j,s), c=hash2(i,j+1,s), d=hash2(i+1,j+1,s); return a+(b-a)*ux+(c-a)*uz+(a-b-c+d)*ux*uz; }
function v3ScFbm(x,z,s,o=4){ let v=0,a=1,t=0; for(let k=0;k<o;k++){ v+=a*v3ScNoise(x,z,s+k*7); t+=a; a*=0.5; x*=2.03; z*=2.03; } return v/t; }
/* a regolith texture that repeats (grain, pebbles, small pits), painted once */
function v3ScRegolith(){ if(V3SC.tex) return V3SC.tex;
  const N=256, c=document.createElement('canvas'); c.width=c.height=N; const x=c.getContext('2d',CPU2D), im=x.createImageData(N,N), P=16;
  const pn=(u,v,s)=>{ const i=Math.floor(u), j=Math.floor(v), fx=u-i, fz=v-j, ux=fx*fx*(3-2*fx), uz=fz*fz*(3-2*fz), w=k=>((k%P)+P)%P;   /* wraps every P cells: the texture repeats without a seam */
    const a=hash2(w(i),w(j),s), b=hash2(w(i+1),w(j),s), cc=hash2(w(i),w(j+1),s), d=hash2(w(i+1),w(j+1),s); return a+(b-a)*ux+(cc-a)*uz+(a-b-cc+d)*ux*uz; };
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const u=i/N*P, v=j/N*P;
    let g=0.55*pn(u,v,3)+0.3*pn(u*2%P,v*2%P,4)+0.15*pn(u*4%P,v*4%P,5); g=0.62+(g-0.5)*0.3+(hash2(i,j,9)-0.5)*0.06;   /* soft grain: the relief must read, not the grain */
    if(hash2(i,j,21)>0.997) g+=0.12; if(hash2(i,j,22)>0.998) g-=0.12;
    const k=(j*N+i)*4; im.data[k]=im.data[k+1]=g*255; im.data[k+2]=g*262; im.data[k+3]=255; }
  x.putImageData(im,0,0); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return V3SC.tex=t; }

/* ---------- the land ---------- */
function v3ScRect(){ const m=G.map; return { x0:-V3B, z0:-V3B, x1:m.w+V3B, z1:m.h+V3B }; }
function v3ScOut(R,x,z){ return Math.hypot(Math.max(R.x0-x,0,x-R.x1),Math.max(R.z0-z,0,z-R.z1)); }
/* the height of the land outside at x,z (world tiles) */
function v3ScHeight(S,x,z){ const C=SCENERY3D, R=S.rect, d=v3ScOut(R,x,z);
  const ex=clamp(x,R.x0,R.x1), ez=clamp(z,R.z0,R.z1), edge=v3H(ex,ez);   /* the rock border's own height where it ends */
  let h;
  if(S.cave){ const k=clamp(d/Math.max(1,C.caveRise),0,1), w=k*k*(3-2*k);
    h=edge*(1-w)+C.cave*w*(0.75+0.5*v3ScFbm(x/9,z/9,41))+(v3ScFbm(x/3,z/3,42)-0.5)*1.6*w; return h-0.06; }
  if(S.pit){ const rise=clamp(d/Math.max(1,C.pitRise),0,1), rw=rise*rise*(3-2*rise), rim=C.pitRim*(0.8+0.4*v3ScFbm(x/14,z/14,43)), rough=(v3ScFbm(x/3,z/3,42)-0.5)*1.4;
    const wall=edge*(1-rw)+(rim+rough)*rw, past=d-C.pitRise-C.pitCrest; if(past<=0) return wall-0.06;
    const f=clamp(past/Math.max(1,C.pitFall),0,1), fw=f*f*(3-2*f); return wall*(1-fw)+v3ScOpen(S,x,z,d)*fw; }   /* up the crater wall, then down to the open land */
  return v3ScOpen(S,x,z,d); }
/* the open land outside at x,z, d tiles past the rock border */
function v3ScOpen(S,x,z,d){ const C=SCENERY3D, R=S.rect, ex=clamp(x,R.x0,R.x1), ez=clamp(z,R.z0,R.z1), edge=v3H(ex,ez); let h;
  const near=clamp(d/9,0,1), nw=near*near*(3-2*near);
  h=edge*(1-nw)+(0.35+(v3ScFbm(x/C.rollSize,z/C.rollSize,31)-0.5)*2*C.roll)*nw;
  const f=clamp((d-C.hillsFrom)/Math.max(1,C.hillsTo-C.hillsFrom),0,1); if(f>0) h+=f*f*C.hills*S.hills*Math.pow(v3ScFbm(x/C.hillSize,z/C.hillSize,33,5),1.7)*1.6;
  const ef=clamp(d/6,0,1), eF=ef*ef*(3-2*ef);   /* craters fade out towards the rock border, so the land always meets it */
  if(C.ridges>0){ const mf=clamp((d-C.ridgeFrom)/Math.max(1,C.ridgeRise),0,1);   /* ridged mountains, only where the region noise says so: mountain ranges with plains between */
    if(mf>0){ let rg=clamp((v3ScFbm(x/95,z/95,35,3)-0.4)*3.2,0,1); rg=rg*rg*(3-2*rg); if(rg>0){ const rn=1-Math.abs(2*v3ScFbm(x/C.ridgeSize,z/C.ridgeSize,37,5)-1); h+=mf*mf*(3-2*mf)*rg*C.ridges*S.hills*Math.pow(rn,2.4)*(0.6+0.8*v3ScFbm(x/40,z/40,39,2)); } } }
  for(const c of S.big){ const r2=c[2]*2.2; if(Math.abs(x-c[0])>r2||Math.abs(z-c[1])>r2) continue; const q=Math.hypot(x-c[0],z-c[1])/c[2]; if(q>=2.2) continue;   /* big craters */
    const D=c[2]*0.15*eF, Rim=c[2]*0.09*eF; h+= q<1 ? -D*(1-Math.pow(q,4))+Rim*Math.pow(q,8)+(c[2]>28?eF*c[2]*0.07*Math.exp(-((q/0.16)**2)):0) : Rim*Math.exp(-(((q-1)/0.38)**2)); }
  for(const c of S.craters){ const r6=c[2]*1.6; if(Math.abs(x-c[0])>r6||Math.abs(z-c[1])>r6) continue; const q=Math.hypot(x-c[0],z-c[1])/c[2]; if(q>=1.6) continue;
    h+= eF*(q<1 ? -c[2]*0.16*(1-q*q)+c[2]*0.07*Math.pow(q,6) : c[2]*0.07*Math.pow(Math.cos((q-1)/0.6*Math.PI/2),2)); }
  return h-0.06; }
/* the grid: fine at the rock border, wider further out; inside the border the vertices sink out of sight */
function v3ScAxis(a0,a1,C){ const out=[]; let d=0; const steps=[]; while(d<C.reach){ steps.push(d); d+=C.step+d/C.grow; } steps.push(C.reach);
  for(let i=steps.length-1;i>0;i--) out.push(a0-steps[i]);
  const n=Math.max(2,Math.ceil((a1-a0)/6)); for(let i=0;i<=n;i++) out.push(a0+(a1-a0)*i/n);
  for(let i=1;i<steps.length;i++) out.push(a1+steps[i]); return out; }
/* Built a little at a time (SCENERY3D.budget ms per frame, Dec 2026), so starting a mission does not stall: during the opening shot (33e-view3d-sky.js)
   there are seconds to spare. V3.scen.ready once it is all there; v3SceneryFinish() builds the rest at once. */
function v3SceneryBuild(){ const S=v3ScStart(); S.job=v3ScJob(S); }
function v3SceneryFinish(){ const S=V3.scen; if(!S||!S.job) return; while(!S.job.next().done); S.job=null; }
function v3ScStep(){ const S=V3.scen; if(!S||!S.job) return; const t0=performance.now(), B=Math.max(1,SCENERY3D.budget);
  while(performance.now()-t0<B){ if(S.job.next().done){ S.job=null; break; } } }
function v3ScStart(){ const C=SCENERY3D, m=G.map, mapDef=SCENERY_MAPS[G.mission.map]||SCENERY_MAPS[m.id]||{}, mis=SCENERY_MISSIONS[G.mission.id]||{};
  const S=V3.scen={ group:new THREE.Group(), lamps:[], plumes:[], veins:[], rect:v3ScRect(), cave:mapDef.style==='cave', pit:mapDef.style==='pit', hills:mapDef.hills||1, craters:[], pieces:[] };
  S.group.name='scenery'; V3.g.add(S.group);
  const R=S.rect, cx=(R.x0+R.x1)/2, cz=(R.z0+R.z1)/2, seed=(m.w*31+m.h*17)|0;
  for(let k=0;k<C.craters;k++){ const a=hash2(k,1,seed)*Math.PI*2, r=Math.hypot(R.x1-R.x0,R.z1-R.z0)/2+2+Math.pow(hash2(k,2,seed),1.8)*C.reach*0.9, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r, rad=1.5+Math.pow(hash2(k,3,seed),2.2)*C.craterMax;
    if(v3ScOut(R,x,z)>rad*1.7+3) S.craters.push([x,z,rad]); }
  /* big craters: well away from the rock border, from the landmarks and from each other */
  S.big=[]; for(let k=0;k<C.bigCraters*6&&S.big.length<C.bigCraters;k++){ const a=hash2(k,11,seed)*Math.PI*2, rad=C.bigMin+Math.pow(hash2(k,12,seed),1.5)*(C.bigMax-C.bigMin), r=Math.hypot(R.x1-R.x0,R.z1-R.z0)/2*(0.75+0.25*hash2(k,14,seed))+rad*1.2+Math.pow(hash2(k,13,seed),1.6)*120, x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r;
    if(v3ScOut(R,x,z)<rad*1.25+3) continue;   /* some close to the map, where you see them */ if(S.big.some(b=>Math.hypot(b[0]-x,b[1]-z)<(b[2]+rad)*1.3)) continue; S.big.push([x,z,rad]); }
  /* landmarks first: the ground under them is levelled */
  const pieces=[...(mapDef.pieces||[]),...(mis.add||[])];
  for(const p of pieces){ const at=clamp(p.at??0.5,0,1), out=p.out??15;
    const pos=p.side==='n'?[R.x0+(R.x1-R.x0)*at,R.z0-out]:p.side==='s'?[R.x0+(R.x1-R.x0)*at,R.z1+out]:p.side==='w'?[R.x0-out,R.z0+(R.z1-R.z0)*at]:[R.x1+out,R.z0+(R.z1-R.z0)*at];
    S.pieces.push({ p, x:pos[0], z:pos[1], face:p.side==='n'?0:p.side==='s'?Math.PI:p.side==='w'?Math.PI/2:-Math.PI/2 }); }
  S.big=S.big.filter(b=>!S.pieces.some(q=>Math.hypot(q.x-b[0],q.z-b[1])<b[2]*1.4+6));   /* no landmark in a big crater */
  S.mapDef=mapDef; S.wisp=v3ScWisps(); V3.fxg.add(S.wisp);   /* dust wisps over the map: cheap, at once */
  return S; }
function* v3ScJob(S){ const C=SCENERY3D, mapDef=S.mapDef, R=S.rect;
  /* the land mesh */
  const xs=v3ScAxis(R.x0,R.x1,C), zs=v3ScAxis(R.z0,R.z1,C), NX=xs.length, NZ=zs.length, pos=new Float32Array(NX*NZ*3), uv=new Float32Array(NX*NZ*2), col=new Float32Array(NX*NZ*3);
  const tint=new THREE.Color(mapDef.tint||'#ffffff'), veinAt=S.pieces.filter(q=>q.p.k==='veins');
  for(let j=0;j<NZ;j++) for(let i=0;i<NX;i++){ const x=xs[i], z=zs[j], k=j*NX+i, inside=x>R.x0+0.01&&x<R.x1-0.01&&z>R.z0+0.01&&z<R.z1-0.01;
    let h=inside?-6:v3ScHeight(S,x,z);
    if(!inside) for(const q of S.pieces){ if(!SCENERY_FLAT.has(q.p.k)) continue; const r=(q.p.s||1)*5, dd=Math.hypot(x-q.x,z-q.z); if(dd<r*1.6){ const w=(1-clamp((dd-r)/(r*0.6),0,1))*clamp(v3ScOut(R,x,z)/3,0,1); q.y=q.y??v3ScHeight(S,q.x,q.z); h=h*(1-w)+q.y*w; } }   /* level ground under a building, never at the rock border itself */
    pos[k*3]=x; pos[k*3+1]=h; pos[k*3+2]=z; uv[k*2]=x/7; uv[k*2+1]=z/7;
    let a=0.8+0.24*v3ScFbm(x/40,z/40,51);   /* darker and lighter patches, like old lava and dust */
    a*=0.82+0.3*clamp((v3ScFbm(x/120,z/120,53,3)-0.35)*2.2,0,1);   /* wide dark plains (maria) and lighter highlands */
    for(const c of S.big){ const dd=Math.hypot(x-c[0],z-c[1]), q=dd/c[2]; if(q>4) continue;   /* a big crater: a darker floor, bright rays thrown out around it */
      if(q<0.95) a*=0.88; else { const an=Math.atan2(z-c[1],x-c[0]), ray=Math.pow(Math.max(0,v3ScNoise(an*5+c[0],c[2],57)*1.6-0.6),2); a*=1+0.35*ray*(1-(q-1)/3)+0.12*Math.exp(-(((q-1.1)/0.4)**2)); } }
    let c=[tint.r*a,tint.g*a,tint.b*a*1.02];
    for(const q of veinAt){ const dd=Math.hypot(x-q.x,z-q.z), r=(q.p.s||1)*16; if(dd<r){ const w=(1-dd/r)*0.8; c=[c[0]*(1-w)+0.3*w,c[1]*(1-w)+0.18*w,c[2]*(1-w)+0.34*w]; } }   /* a purple crust round the veins */
    col[k*3]=c[0]; col[k*3+1]=c[1]; col[k*3+2]=c[2]; if(k%300===299) yield; }
  const idx=new Uint32Array((NX-1)*(NZ-1)*6); let p=0;
  for(let j=0;j<NZ-1;j++) for(let i=0;i<NX-1;i++){ const a=j*NX+i, b=a+1, c=a+NX, d=c+1; idx[p++]=a; idx[p++]=c; idx[p++]=b; idx[p++]=b; idx[p++]=c; idx[p++]=d; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.setAttribute('color',new THREE.BufferAttribute(col,3)); g.setIndex(new THREE.BufferAttribute(idx,1)); g.computeVertexNormals();
  const land=new THREE.Mesh(g,scMat('#9a9ca6',{ map:v3ScRegolith(), vertexColors:true })); land.receiveShadow=true; land.raycast=()=>{}; land.name='scenery-land'; S.land=land; S.group.add(land);
  for(const q of S.pieces){ q.y=q.y??v3ScHeight(S,q.x,q.z); const o=v3ScPiece(S,q); if(!o) continue; o.position.set(q.x,q.y,q.z); o.rotation.y=q.face+(q.p.rot||0)*Math.PI/180; if(q.p.k!=='veins') o.scale.multiplyScalar(q.p.s||1);
    o.traverse(c=>{ c.raycast=()=>{}; if(c.isMesh&&!c.userData.lamp) c.castShadow=true; }); o.userData.kind=q.p.k; S.group.add(o); yield; }
  S.ready=true; }

/* ---------- landmarks ---------- */
function v3ScLamp(S,parent,x,y,z,col,o={}){ const b=part(GEO.ball,scLampMat(col),0.18*(o.s||1),0.18*(o.s||1),0.18*(o.s||1),x,y,z); b.userData.lamp=true; b.castShadow=false; parent.add(b);
  const h=new THREE.Sprite(new THREE.SpriteMaterial({ map:V3.glowTex, color:col, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false })); h.position.set(x,y,z); h.scale.setScalar(1.6*(o.s||1)); h.userData.lamp=true; parent.add(h);
  S.lamps.push({ b, h, per:o.per??1.6, ph:o.ph??Math.random()*6, on:o.on??0.35, steady:!!o.steady, size:1.6*(o.s||1) }); }
function v3ScPiece(S,q){ const p=q.p, g=new THREE.Group(), steel=scMat('#8c9099'), dark=scMat('#4a4c54'), pale=scMat('#c2c4ca'), rust=scMat('#7a6656');
  switch(p.k){
    case 'dome': case 'ruin': { const ruin=p.k==='ruin', r=4;
      const shell=new THREE.Mesh(ruin?new THREE.SphereGeometry(r,24,12,0,Math.PI*1.2,0.42,Math.PI/2-0.42):new THREE.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),pale);   /* a ruin: torn open on one side, the top caved in */ shell.scale.y=0.62; if(ruin){ shell.rotation.y=0.6; shell.material=scMat('#a9aab0',{ side:THREE.DoubleSide }); } g.add(shell);
      for(let i=0;i<6;i++){ const rib=new THREE.Mesh(new THREE.TorusGeometry(r*1.005,0.07,4,24,ruin?Math.PI*(0.3+0.25*hash2(i,3,q.x|0)):Math.PI),ruin?rust:steel); rib.rotation.y=i/6*Math.PI; rib.scale.y=0.62; g.add(rib); }   /* a ruin's ribs end in broken stubs */
      g.add(part(GEO.cyl,dark,r*1.04,0.5,r*1.04,0,0.25,0));
      g.add(box(steel,1.4,1.2,2.4,0,0.6,r+0.8));   /* the airlock tunnel */
      if(ruin){ for(let i=0;i<14;i++){ const a=hash2(i,4,q.x|0)*6.28, d=r*(0.2+hash2(i,5,q.z|0)*1.2), w=0.8+hash2(i,6,q.x|0)*2.2; const s=box(i%3?pale:rust,w,0.14,0.5+hash2(i,7,q.z|0)*1.4,Math.cos(a)*d,0.1+hash2(i,10,1)*0.3,Math.sin(a)*d); s.rotation.set((hash2(i,8,1)-0.5)*0.9,a,(hash2(i,9,1)-0.5)*0.7); g.add(s); } }   /* fallen panels */
      else if(!p.dead) for(let i=0;i<5;i++){ const a=(i/5)*Math.PI*2+0.3; v3ScLamp(S,g,Math.cos(a)*r*0.98,0.8,Math.sin(a)*r*0.98,'#ffd690',{ steady:true, s:0.6 }); }
      break; }
    case 'mast': case 'dish': { const H=p.k==='dish'?7:13;
      for(let i=0;i<3;i++){ const a=i/3*Math.PI*2, leg=part(GEO.cyl,steel,0.09,H,0.09,Math.cos(a)*0.55,H/2,Math.sin(a)*0.55); leg.rotation.set(Math.sin(a)*-0.045,0,Math.cos(a)*0.045); g.add(leg); }
      for(let y=1.2;y<H;y+=1.4){ const s=0.55*(1-y/H*0.4); const ring=part(GEO.torus,dark,s,0.4,s,0,y,0); g.add(ring); }
      if(p.k==='dish'){ const d=new THREE.Mesh(new THREE.SphereGeometry(2.6,20,8,0,Math.PI*2,0,Math.PI/3.2),scMat('#c8cad0',{ side:THREE.DoubleSide })); d.rotation.x=-2.1; d.position.set(0,H+0.4,0.6); g.add(d);
        g.add(part(GEO.cyl,steel,0.06,1.6,0.06,0,H+0.6,1.2)); v3ScLamp(S,g,0,H+1.5,1.5,'#ff4a3a',{ per:2.2 }); }
      else { g.add(box(steel,1.6,0.12,0.12,0,H*0.82,0)); g.add(box(steel,0.12,0.12,1.2,0,H*0.7,0)); if(!p.dead){ v3ScLamp(S,g,0,H+0.25,0,'#ff4a3a',{ per:1.8 }); v3ScLamp(S,g,0,H*0.55,0.6,'#ff4a3a',{ per:1.8, ph:0.9, s:0.7 }); } }
      if(p.tilt){ const pivot=new THREE.Group(); while(g.children.length) pivot.add(g.children[0]); pivot.rotation.z=p.tilt*Math.PI/180; g.add(pivot); }   /* toppled */
      g.add(box(dark,1.8,0.4,1.8,0,0.2,0));
      break; }
    case 'headframe': { const H=9;
      for(const sx of [-1,1]){ const l=box(rust,0.3,H,0.3,sx*1.4,H/2,0); l.rotation.z=sx*0.12; g.add(l); const b=box(rust,0.25,H*0.85,0.25,sx*0.9,H*0.43,2.6); b.rotation.x=-0.32; g.add(b); }
      for(let y=2;y<H;y+=2.2) g.add(box(rust,2.6-y*0.12,0.18,0.18,0,y,0));
      const w=part(GEO.torus,dark,1.1,3,1.1,0,H+0.3,0); w.rotation.z=Math.PI/2; g.add(w);
      g.add(box(dark,3,1.8,3.4,0,0.9,-4.2)); g.add(box(rust,3.3,0.25,3.7,0,1.9,-4.2)); const rope=box(dark,0.06,0.06,4.6,0,H*0.62,-2.2); rope.rotation.x=0.95; g.add(rope);   /* the winding house and its rope */
      if(!p.dead) v3ScLamp(S,g,0,H+1,0,'#ffb347',{ per:2.6 });
      break; }
    case 'gantry': { g.add(part(GEO.cyl,dark,5,0.5,5,0,0.25,0)); g.add(part(GEO.ring,scMat('#c9a227'),4.2,1,4.2,0,0.52,0));
      for(let y=0;y<14;y+=1.6){ g.add(box(steel,2,0.15,0.15,-3.6,y+0.8,0)); g.add(box(steel,0.15,0.15,2,-3.6,y+0.8,0)); }
      for(const [dx,dz] of [[-1,-1],[-1,1],[1,-1],[1,1]]) g.add(box(steel,0.18,14,0.18,-3.6+dx,7,dz));
      g.add(box(steel,3.2,0.3,0.4,-2,11,0));   /* the arm */
      v3ScLamp(S,g,-3.6,14.3,0,'#ff4a3a',{ per:1.4 }); for(let i=0;i<6;i++){ const a=i/6*Math.PI*2; v3ScLamp(S,g,Math.cos(a)*4.6,0.6,Math.sin(a)*4.6,'#ffd23f',{ per:3, ph:i*0.5, s:0.6 }); }
      break; }
    case 'beacons': { const n=p.n||6, gap=p.gap||5, len=n*gap+4, sc=p.s||1, cs=Math.cos(q.face), sn=Math.sin(q.face);
      const hAt=(lx,lz)=>{ const wx=q.x+(lx*cs+lz*sn)*sc, wz=q.z+(-lx*sn+lz*cs)*sc; return (v3ScHeight(S,wx,wz)-q.y)/sc; };   /* the land's height under a local spot */
      const N=Math.ceil(len/1.5), P=new Float32Array((N+1)*2*3), I=[];   /* the road: a strip laid on the land, from the border outwards */
      for(let i=0;i<=N;i++){ const lz=-i/N*len; for(let e=0;e<2;e++){ const lx=e?1.2:-1.2, k=(i*2+e)*3; P[k]=lx; P[k+1]=hAt(lx,lz)+0.07; P[k+2]=lz; } if(i<N){ const a=i*2; I.push(a,a+2,a+1,a+1,a+2,a+3); } }
      const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.BufferAttribute(P,3)); rg.setIndex(I); rg.computeVertexNormals();
      const road=new THREE.Mesh(rg,scMat('#5a5b62',{ side:THREE.DoubleSide })); road.receiveShadow=true; road.userData.lamp=true; g.add(road);
      for(let i=0;i<n;i++){ const z=-(i*gap+2); for(const sx of [-1.6,1.6]){ const y=hAt(sx,z); g.add(part(GEO.cyl,dark,0.1,0.8,0.1,sx,y+0.4,z)); v3ScLamp(S,g,sx,y+0.9,z,'#ffb347',{ per:2, ph:i*0.45, on:0.18, s:0.7 }); } }   /* lights that run in towards the map */
      break; }
    case 'plume': { g.add(part(GEO.half,dark,2.4,1.2,2.4,0,0,0)); if(p.fire) v3ScLamp(S,g,0,0.6,0,'#ff8a2a',{ steady:true, s:1.6 });
      S.plumes.push({ x:q.x, y:q.y, z:q.z, fire:!!p.fire, s:p.s||1, t0:Math.random()*10 }); break; }
    case 'crystals': { const m=scMat('#9a7ef0',{ emissive:0x3a2a90 });
      for(let i=0;i<9;i++){ const a=hash2(i,1,q.x|0)*6.28, d=hash2(i,2,q.z|0)*3, h=1.5+hash2(i,3,7)*4; const c=part(GEO.cone,m,0.35+hash2(i,4,1)*0.4,h,0.35,Math.cos(a)*d,h*0.4,Math.sin(a)*d); c.rotation.set((hash2(i,5,1)-0.5)*0.7,a,(hash2(i,6,1)-0.5)*0.7); g.add(c); }
      v3ScLamp(S,g,0,1.4,0,'#b48cff',{ steady:true, s:2.2 }); break; }
    case 'veins': v3ScVeins(S,q,g); break;
    default: return null; }
  return g; }
/* hypha veins on the land outside, crawling towards the map with green pulses running in */
function v3ScVeinMat(){ if(MAT.scVein) return MAT.scVein; const U=v3ScU();
  const m=new THREE.ShaderMaterial({ uniforms:{ scRect:U.scRect, scDim:U.scDim, scHaze:U.scHaze, scHz:U.scHz, scTime:U.scTime, scRelief:U.scRelief },
    vertexShader:`attribute float aS; varying float vS; varying vec3 scW; void main(){ vS=aS; vec4 w=modelMatrix*vec4(position,1.0); scW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:V3SC_GLSL+`\nuniform float scTime; varying float vS;
      void main(){ vec3 c=scFade(vec3(0.42,0.2,0.46)); float x=fract(vS/7.0+scTime*0.35); x=min(x,1.0-x)*7.0; c+=vec3(0.45,1.0,0.3)*exp(-x*x*3.0)*(0.5+0.5*scDim); gl_FragColor=vec4(c,1.0); }` });
  return MAT.scVein=m; }
function v3ScVeins(S,q,g){ const R=S.rect; let n=0; const rnd=()=>hash2(n++,q.x|0,q.z|0);
  const grow=(x,z,a,len,w,depth)=>{ const pts=[]; let s=0;
    for(let i=0;i<len;i++){ a+=(rnd()-0.5)*0.45; x+=Math.cos(a)*0.8; z+=Math.sin(a)*0.8; s+=0.8; if(v3ScOut(R,x,z)<0.5) break; pts.push(new THREE.Vector3(x-q.x,v3ScHeight(S,x,z)+w*0.5-q.y,z-q.z));
      if(depth<2&&rnd()<0.07) grow(x,z,a+(rnd()<0.5?0.9:-0.9),(len*0.5)|0,w*0.6,depth+1); }
    if(pts.length<3) return; const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),pts.length*2,w,5,false), cnt=geo.attributes.position.count, uv=geo.attributes.uv, aS=new Float32Array(cnt), L=pts.length*0.8;
    for(let k=0;k<cnt;k++) aS[k]=(1-uv.getX(k))*L;   /* the pulses run towards the map */
    geo.setAttribute('aS',new THREE.BufferAttribute(aS,1)); const o=new THREE.Mesh(geo,v3ScVeinMat()); o.userData.lamp=true; g.add(o); S.veins.push(o); };
  /* towards the nearest point of the rock border */
  const tx=clamp(q.x,R.x0,R.x1), tz=clamp(q.z,R.z0,R.z1), a0=Math.atan2(tz-q.z,tx-q.x), B=5+(q.p.n||0);
  for(let i=0;i<B;i++) grow(q.x+(rnd()-0.5)*4,q.z+(rnd()-0.5)*4,a0+(rnd()-0.5)*1.4,40,0.16+rnd()*0.12,0);
  g.rotation.set(0,0,0); q.face=0; q.p={ ...q.p, rot:0 }; }

/* ---------- dust wisps over the map ---------- */
function v3ScWisps(){ const U=v3ScU();
  const m=new THREE.ShaderMaterial({ uniforms:{ v3Fog:V3.u.fog, v3Size:V3.u.size, v3Time:V3.u.time, uW:{ value:new THREE.Vector4(0.5,0.5,1,0.3) }, uC:{ value:new THREE.Color('#cfcac2') }, uB:{ value:1 }, uWind:{ value:new THREE.Vector2(0.8,0.6) } },
    vertexShader:`uniform vec4 uW; varying vec3 vW; void main(){ vec3 p=position; p.y+=uW.w; vec4 w=modelMatrix*vec4(p,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`uniform sampler2D v3Fog; uniform vec2 v3Size; uniform float v3Time; uniform vec4 uW; uniform vec3 uC; uniform float uB; uniform vec2 uWind; varying vec3 vW;
      float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
      float fbm(vec2 p){ float s=0.0,a=0.5; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.07+vec2(3.1,1.7); a*=0.5; } return s; }
      void main(){ vec4 f=texture2D(v3Fog,vW.xz/v3Size); if(f.a>0.97) discard;
        vec2 w=normalize(uWind), q=vec2(dot(vW.xz,w),dot(vW.xz,vec2(-w.y,w.x)))/max(0.2,uW.z);
        float t=v3Time*uW.y, n=fbm(vec2(q.x*0.16-t*0.35,q.y*0.55)), n2=fbm(vec2(q.x*0.5-t*0.8,q.y*1.3)+7.0);
        float a=smoothstep(0.52,0.8,n)*(0.55+0.6*n2)*(1.0-smoothstep(0.7,1.7,vW.y-uW.w));   /* thin streaks along the wind, not on high rock */
        gl_FragColor=vec4(uC*uB*(1.0+0.25*f.g),a*uW.x*0.32*(1.0-f.a)); }` });
  m.transparent=true; m.depthWrite=false;
  const o=new THREE.Mesh(V3.hazeGeo||V3.terrain.geometry,m); o.renderOrder=3; o.raycast=()=>{}; o.name='scenery-wisps'; return o; }

/* ---------- every frame: light of the mood, dimming, lamps, smoke ---------- */
function v3SceneryTick(now,dt){ const S=V3.scen, C=SCENERY3D, M=sceneryMood(), U=v3ScU(), T=now/1000, dark=!!G.mission.dark;
  /* the mood's light: colour and direction of the sun, the soft light. How bright stays as before (VIEW3D, Settings) */
  const L=V3.look||{x:0,z:0}, d=M.dir, n=Math.hypot(d[0],d[1],d[2])||1, k=30.2/n, ty=V3.sun.target.position.y;
  V3.sun.position.set(L.x+d[0]*k,ty+d[1]*k,L.z+d[2]*k); V3.sun.color.set(M.sun); V3.hemi.color.set(M.sky); V3.hemi.groundColor.set(M.ground);
  if(!S) return; v3ScStep();
  const on=!!C.on; S.group.visible=on; if(S.wisp) S.wisp.visible=on&&C.wisps*(M.wisps??1)>0;
  if(!on){ V3.u.out.value.z=0; return; }
  /* as dark as a place you saw before (v3Fog's seen darkness, with the Explored areas setting) */
  const seenA=Math.min(250,Math.round((dark?232:140)*(ui.fogDark??1)))/255; let dim=(1-seenA)*C.dim; if(dark) dim=Math.max(dim,C.darkFloor*C.dim);
  const R=S.rect; U.scRect.value.set(R.x0,R.z0,R.x1,R.z1); U.scRelief.value=Math.max(0.2,C.relief); U.scDim.value=dim; U.scTime.value=T;
  const hz=new THREE.Color(M.haze); U.scHaze.value.set(hz.r,hz.g,hz.b,clamp(C.haze,0,1)); U.scHz.value.set(Math.max(5,C.hazeDist),Math.max(0.5,C.hazeLow),dark?Math.max(dim,C.darkHaze):dim);   /* in the dark the far haze glows a little (earthshine), so ridges and landmarks stand out against it */
  if(S.wisp){ const w=S.wisp.material.uniforms; w.uW.value.set(C.wisps*(M.wisps??1),C.wispSpeed,C.wispSize,C.wispLift); w.uC.value.set(M.wisp); w.uB.value=dark?0.3:1; }
  /* lamps: blink (or burn steady), a bit dimmed by the haze far away */
  for(const l of S.lamps){ const ph=((T/l.per+l.ph/6.283)%1+1)%1, lit=l.steady||ph<l.on, a=C.lamps*(l.steady?0.75+0.1*Math.sin(T*3+l.ph):lit?1:0);
    l.b.visible=a>0.02; l.h.visible=a>0.02; l.h.material.opacity=Math.min(1,a*0.9); l.h.scale.setScalar(l.size*(dark?1.5:1)); }
  if(S.land){ S.land.material.color.set('#9a9ca6').multiply((V3SC.c1||(V3SC.c1=new THREE.Color())).set(M.tint));
    /* the rock border round the map blends into this land: same regolith, same colour, same darkness (the terrain shader, V3.u.out) */
    V3.u.rego.value=v3ScRegolith(); V3.u.landCol.value.copy(S.land.material.color).multiply((V3SC.c2||(V3SC.c2=new THREE.Color())).set(S.mapDef.tint||'#ffffff')).multiplyScalar(0.9);
    V3.u.out.value.set(1-dim,V3B,1,Math.max(0.5,C.edgeBlend)); V3.u.rel.value=Math.max(0.2,C.relief); }
}
/* smoke plumes: puffs that rise, drift and spread (fire: a glow at the foot); drawn with render3D's sprite pool */
function v3ScenerySmoke(now,put){ const S=V3.scen, C=SCENERY3D; if(!S||!C.on||!(C.smoke>0)||!S.plumes.length) return; const T=now/1000, dim=v3ScU().scDim.value;
  for(const p of S.plumes) for(let i=0;i<10;i++){ const k=((T*0.05*(1+i*0.03)+i/10+p.t0)%1), x=p.x+k*k*9+Math.sin(T*0.3+i)*0.6, y=p.y+1+k*14*p.s, z=p.z+k*4, foot=p.fire&&k<0.1;
    put(x,y,z,(2+k*8)*p.s,foot?'#ff9a4a':'#8a8690',(foot?0.8:Math.min(1,k*8)*(1-k)*0.6*Math.min(1,dim*2))*C.smoke,!foot); }
}
