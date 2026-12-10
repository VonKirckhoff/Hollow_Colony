'use strict';
/* Bigger craters (Dec 2026), shared by the game and the Map Editor.
     O  medium crater, 1.5 tiles across, centred on its tile
     @  large crater, 2 tiles across: the tile is the top-left of a 2×2 square, the crater sits in its middle
   Both are plain walkable ground (no cover, nothing blocks): a bowl painted into the ground with a lit rim, a faint ring of thrown-out
   dust round it and a few pebbles, every crater a little different (slightly oval, turned, deeper or shallower). In 3D the ground
   dips a little (CRATERS.depth). The small one-tile crater 'o' stays as it was.
   Changes here show on the next map load (reload the page). */
const CRATERS = {
  medium:{ r:0.75, depth:0.16 },   /* radius in tiles, how deep the bowl sinks in 3D (tiles) */
  large:{ r:1.0, depth:0.26 },
  oval:0.16,      /* how oval a crater may be (0 = always round) */
  ejecta:1.65,    /* the thrown-out dust ring reaches this many radii out */
  dust:20,        /* how much lighter that dust ring is at the rim (colour steps) */
  wall:30,        /* how much the inner wall darkens on the shadow side and lightens on the lit side */
  rim:22,         /* how bright the lit side of the rim is */
  pebbles:4,      /* at most this many small stones on and round the rim */
  blend:0.7,      /* how much the bowl takes on one ground tone (0 = it keeps the tiles' own colours) */
  floor:[68,69,77]   /* that tone (r,g,b) */
};
const CRATER_CH = { O:'medium', '@':'large' };
/* ground a big crater may be painted on (it never paints over rock, rims, cliffs, plating, ice or ramps) */
const CRATER_GROUND = { '.':1, ',':1, 'o':1, 'O':1, '@':1, '_':0 };
/* every big crater in a layout: get(x,y) gives the raw character */
function craterSpots(get,w,h){ const out=[];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const ch=get(x,y), k=CRATER_CH[ch]; if(!k) continue; const C=CRATERS[k];
    const big=ch==='@', s=Math.floor(hash2(x,y,41)*1e6);
    out.push({ x:x+(big?1:0.5), y:y+(big?1:0.5), r:C.r*(0.94+hash2(x,y,42)*0.12), depth:C.depth*(0.8+hash2(x,y,43)*0.4), kind:k,
      sq:1-CRATERS.oval*hash2(x,y,44), rot:hash2(x,y,45)*Math.PI, seed:s }); }
  return out; }
/* paint the craters into RGBA pixels d (pw pixels wide, S pixels per tile); get(tx,ty) gives the tile's ground character */
function craterPaint(d,pw,ph,S,get,spots){
  const L=[-0.42,-0.91];   /* the light comes from the top (as for the small crater): the upper inner wall lies in shadow */
  const ok=(px,py)=>{ const c=get(Math.floor(px/S),Math.floor(py/S)); return CRATER_GROUND[c]===1; };
  for(const c of spots){ const R=c.r*S, E=CRATERS.ejecta, cx=c.x*S, cy=c.y*S, co=Math.cos(c.rot), si=Math.sin(c.rot);
    const x0=Math.max(0,Math.floor(cx-R*E-1)), x1=Math.min(pw-1,Math.ceil(cx+R*E+1)), y0=Math.max(0,Math.floor(cy-R*E-1)), y1=Math.min(ph-1,Math.ceil(cy+R*E+1));
    for(let py=y0;py<=y1;py++) for(let px=x0;px<=x1;px++){ if(!ok(px,py)) continue;
      const dx=px+0.5-cx, dy=py+0.5-cy, u=(dx*co+dy*si), v=(-dx*si+dy*co)/c.sq, dd=Math.sqrt(u*u+v*v)/R; if(dd>E) continue;
      const len=Math.sqrt(dx*dx+dy*dy)||1, dl=(dx*L[0]+dy*L[1])/len;   /* +1: this side faces the light */
      const n=hash2(px>>1,py>>1,c.seed&1023), ang=Math.atan2(dy,dx); let k=0;
      if(dd<1){ const w=Math.max(0,(dd-0.35)/0.65); k=-5 - w*w*CRATERS.wall*dl*1.1 + (n-0.5)*5;            /* the bowl: darker floor, walls shaded */
        if(dd>0.86) k+=CRATERS.rim*(dl>0?-0.5:0.8)*(1-(1-dd)/0.14);                                          /* the inner lip */
      } else if(dd<1.16){ const t=(dd-1)/0.16; k=CRATERS.rim*(0.35+0.65*dl)*(1-t*0.6)+(n-0.5)*6; }           /* the raised rim */
      else { const t=(dd-1.16)/(E-1.16), ray=0.55+0.45*Math.sin(ang*(5+(c.seed%4))+(c.seed%97)), fall=(1-t)*(1-t);
        k=CRATERS.dust*fall*(0.5+0.5*ray)*(0.6+0.8*n);                                                       /* thrown-out dust */
        if(dl<-0.2&&dd<1.34) k-=10*(-dl)*(1-(dd-1.16)/0.18); }                                                 /* the rim's shadow */
      const i=(py*pw+px)*4;
      if(dd<1.12){ const f=CRATERS.blend*Math.min(1,(1.12-dd)/0.22), F=CRATERS.floor;   /* the bowl takes one tone, so dust and regolith tiles do not show their edges in it */
        d[i]=d[i]*(1-f)+F[0]*f; d[i+1]=d[i+1]*(1-f)+F[1]*f; d[i+2]=d[i+2]*(1-f)+F[2]*f; }
      d[i]=Math.max(0,Math.min(255,d[i]+k)); d[i+1]=Math.max(0,Math.min(255,d[i+1]+k)); d[i+2]=Math.max(0,Math.min(255,d[i+2]+k*0.95)); }
    /* pebbles: a few small stones on the rim and the thrown-out ring, lit on top */
    const np=1+Math.floor(hash2(c.seed,3,46)*CRATERS.pebbles);
    for(let q=0;q<np;q++){ const a=hash2(c.seed,q,47)*Math.PI*2, rr=R*(1.05+hash2(c.seed,q,48)*0.45), sx=Math.round(cx+Math.cos(a)*rr), sy=Math.round(cy+Math.sin(a)*rr*c.sq), sz=hash2(c.seed,q,49)>0.6?2:1;
      for(let j=0;j<=sz;j++) for(let i2=0;i2<=sz;i2++){ const px=sx+i2, py=sy+j; if(px<0||py<0||px>=pw||py>=ph||!ok(px,py)) continue; const p=(py*pw+px)*4, k=j===0?16:j===sz?-18:-4;
        d[p]=Math.max(0,Math.min(255,d[p]+k)); d[p+1]=Math.max(0,Math.min(255,d[p+1]+k)); d[p+2]=Math.max(0,Math.min(255,d[p+2]+k)); } } } }
/* the bowl's depth at a point (tiles; 0 outside every crater): the 3D ground sinks by this */
function craterDip(spots,x,z){ let h=0; for(const c of spots){ const dx=x-c.x, dy=z-c.y; if(Math.abs(dx)>c.r*1.3||Math.abs(dy)>c.r*1.3) continue;
    const co=Math.cos(c.rot), si=Math.sin(c.rot), u=dx*co+dy*si, v=(-dx*si+dy*co)/c.sq, dd=Math.sqrt(u*u+v*v)/c.r;
    if(dd<1) h-=c.depth*(1-dd*dd)*(1-dd*dd)*1.15; else if(dd<1.25) h+=c.depth*0.25*Math.sin((dd-1)/0.25*Math.PI); }
  return h; }
