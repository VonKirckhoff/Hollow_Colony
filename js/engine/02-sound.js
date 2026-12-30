'use strict';
/* ---------- 2a2. sound (synthesised with Web Audio, no files needed) ---------- */
const SFX=(()=>{
  let ac=null, master=null, noiseBuf=null, muted=store.get('hc-mute',false); const last={};
  function init(){ if(ac){ if(ac.state==='suspended') ac.resume(); return; }
    try{ ac=new (window.AudioContext||window.webkitAudioContext)(); master=ac.createGain(); master.gain.value=muted?0:0.45; master.connect(ac.destination);
      noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }catch(e){ ac=null; } }
  function env(g,t,vol,dur,att=0.004){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(vol,0.0002),t+att); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); }
  /* o2 (optional): att = attack in s, vib = [rate Hz, depth Hz, rate at the end] a trembling pitch */
  function tone(f,f2,dur,type,vol,delay=0,o2){ const t=ac.currentTime+delay, o=ac.createOscillator(), g=ac.createGain();
    o.type=type; o.frequency.setValueAtTime(f,t); if(f2!==f) o.frequency.exponentialRampToValueAtTime(f2,t+dur);
    if(o2&&o2.vib){ const l=ac.createOscillator(), lg=ac.createGain(); l.frequency.setValueAtTime(o2.vib[0],t); if(o2.vib[2]) l.frequency.exponentialRampToValueAtTime(o2.vib[2],t+dur); lg.gain.value=o2.vib[1]; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t+dur+0.05); }
    env(g,t,vol,dur,o2&&o2.att||0.004); o.connect(g).connect(bus||master); o.start(t); o.stop(t+dur+0.02); }
  function noise(dur,freq,ftype,q,vol,delay=0,freq2,att){ const t=ac.currentTime+delay, s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain();
    s.buffer=noiseBuf; s.loop=dur>0.5; f.type=ftype; f.frequency.setValueAtTime(freq,t); if(freq2) f.frequency.exponentialRampToValueAtTime(freq2,t+dur); f.Q.value=q;
    env(g,t,vol,dur,att); s.connect(f).connect(g).connect(bus||master); s.start(t,Math.random()*0.5); s.stop(t+dur+0.02); }
  /* zombie mode on the Cenotaph (Dec 2026, Von's pick): a cracked funeral bell (inharmonic partials, the low ones ring longest),
     a dead throat (two detuned saws through a vowel-like filter that opens and closes) and a heartbeat (lub-dub) */
  function bell(f,vol,delay=0,dur=3.2){ [[0.5,1,1],[1,0.8,0.8],[1.19,0.45,0.55],[1.56,0.35,0.45],[2,0.3,0.4],[2.51,0.2,0.3],[3.03,0.12,0.2]]
    .forEach(([m,a,d])=>tone(f*m*(1+(Math.random()-0.5)*0.004),f*m,dur*d,'sine',vol*a,delay,{att:0.003})); }
  function groan(f,f2,dur,vol,delay=0,open=900){ const t=ac.currentTime+delay, flt=ac.createBiquadFilter(), g=ac.createGain();
    flt.type='bandpass'; flt.Q.value=5; flt.frequency.setValueAtTime(260,t); flt.frequency.linearRampToValueAtTime(open,t+dur*0.35); flt.frequency.linearRampToValueAtTime(220,t+dur);
    env(g,t,vol,dur,dur*0.25); flt.connect(g).connect(bus||master);
    for(const det of [0,7]){ const o=ac.createOscillator(), l=ac.createOscillator(), lg=ac.createGain();
      o.type='sawtooth'; o.detune.value=det; o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(f2,t+dur);
      l.frequency.value=5.5+det/7; lg.gain.value=f*0.04; l.connect(lg).connect(o.frequency);
      o.connect(flt); o.start(t); l.start(t); o.stop(t+dur+0.05); l.stop(t+dur+0.05); } }
  /* a beast's throat (Dec 2026, the grazer's "short bellow", Von's pick B): detuned saws through a resonant low-pass that opens and closes.
     o.f / o.open: [fraction of dur, Hz]; o.p: pitch factor (every grazer sounds a little different); o.breath: breath noise under it */
  function voice(o){ const t=ac.currentTime+(o.delay||0), dur=o.dur, p=o.p||1, flt=ac.createBiquadFilter(), g=ac.createGain();
    flt.type='lowpass'; flt.Q.value=o.q||5; flt.frequency.setValueAtTime(o.open[0][1],t); for(const [k,f] of o.open.slice(1)) flt.frequency.linearRampToValueAtTime(f,t+k*dur);
    const att=o.att||0.07; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(o.vol,t+att); g.gain.setValueAtTime(o.vol,t+Math.max(att,dur*(o.hold||0.65))); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    flt.connect(g).connect(bus||master);
    for(const det of [0,9]){ const osc=ac.createOscillator(); osc.type='sawtooth'; osc.detune.value=det;
      osc.frequency.setValueAtTime(o.f[0][1]*p,t); for(const [k,f] of o.f.slice(1)) osc.frequency.exponentialRampToValueAtTime(f*p,t+k*dur);
      osc.connect(flt); osc.start(t); osc.stop(t+dur+0.05); }
    if(o.breath) noise(dur*0.9,o.breathHz||650,'bandpass',1.2,o.breath,o.delay||0,undefined,0.06); }
  /* the grazer: a snort and a short, startled bellow; die = the longer bellow sinking away; delay = later (a herd mate answering) */
  function bellow(v,die,delay=0,p=0.92+Math.random()*0.16){ if(!delay) noise(0.09,1100,'bandpass',1.5,0.16*v,0,500);
    voice({ delay:delay+0.07, dur:die?0.95:0.42, p, f:[[0,150],[0.3,168],[1,die?70:110]], open:[[0,320],[0.25,1300],[1,die?220:420]], q:4, vol:0.26*v, att:0.03, hold:die?0.4:0.55, breath:0.04*v, breathHz:900 }); }
  /* a petted grazer (Dec 2026, 09b-pets.js): a soft, low, contented moo with the mouth half shut; PET.mooType 0 = one long moo, 1 = a humming "mm-moo", 2 = a purr that sinks away */
  function purrMoo(v,k,p=0.94+Math.random()*0.12){
    if(k===1){ voice({ dur:0.45, p, f:[[0,92],[1,98]], open:[[0,190],[1,230]], q:2, vol:0.2*v, att:0.12, hold:0.6 }); voice({ delay:0.38, dur:1.15, p, f:[[0,98],[0.3,112],[1,84]], open:[[0,230],[0.35,460],[1,200]], q:2.5, vol:0.24*v, att:0.16, hold:0.5, breath:0.012*v, breathHz:500 }); }
    else if(k===2){ for(let i=0;i<7;i++) voice({ delay:i*0.16, dur:0.2, p, f:[[0,78-i*1.5],[1,72-i*1.5]], open:[[0,260],[0.5,360-i*18],[1,220]], q:1.6, vol:(0.2-i*0.016)*v, att:0.05, hold:0.4 }); }
    else voice({ dur:1.5, p, f:[[0,88],[0.3,106],[0.6,102],[1,76]], open:[[0,200],[0.35,430],[0.7,380],[1,180]], q:2.5, vol:0.25*v, att:0.22, hold:0.45, breath:0.012*v, breathHz:500 }); }
  function morseTone(n,v){ const len=n*(typeof UPLINK_FX!=='undefined'?UPLINK_FX.unit:0.13), k=v*(typeof UPLINK_FX!=='undefined'?UPLINK_FX.volume:1), t=ac.currentTime, o=ac.createOscillator(), g=ac.createGain();
    o.type='sine'; o.frequency.value=640; g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(0.055*k,t+0.012); g.gain.setValueAtTime(0.055*k,t+Math.max(0.014,len-0.02)); g.gain.linearRampToValueAtTime(0.0001,t+len+0.01);
    o.connect(g).connect(bus||master); o.start(t); o.stop(t+len+0.03); noise(len,2400,'bandpass',3,0.006*k); }
  function heartbeat(vol,delay){ for(const [d,k] of [[0,1],[0.22,0.72]]){ tone(62,38,0.18,'sine',vol*k,delay+d); noise(0.08,180,'lowpass',1,vol*k*0.4,delay+d); } }
  /* toll/beatsAt/beat: seconds between the three tolls, when the heart starts, between heartbeats.
     The zombie sounds go through their own bus: louder than the other effects (they play over the Requiem and the intercom voice)
     and they follow the music volume: gain = loud × (base + perVol × music volume), so 1 × loud at the default music volume 0.3;
     a compressor keeps the loud end from clipping. */
  const ZOMBIE={ toll:2.4, beatsAt:7.6, beat:0.95, loud:2.4, base:0.4, perVol:2 };
  let bus=null;   /* while set, tone/noise/groan play into it instead of master */
  function zombieBus(){ const mv=typeof MUSIC!=='undefined'&&MUSIC.vol!==undefined?MUSIC.vol:0.3, g=ac.createGain(), c=ac.createDynamicsCompressor();
    g.gain.value=ZOMBIE.loud*(ZOMBIE.base+ZOMBIE.perVol*mv); c.threshold.value=-10; c.knee.value=6; c.ratio.value=8; c.attack.value=0.003; c.release.value=0.25;
    g.connect(c).connect(master); return g; }
  function onBus(fn){ bus=zombieBus(); try{ fn(); } finally{ bus=null; } }
  // name: [minimum gap in seconds, sound]
  const DEF={
    /* zombie mode switched on: the bell tolls three times, a pause after each, then three heartbeats; switched off: one toll and a groan sinking back */
    zombieOn: [9,   ()=>onBus(()=>{ for(let i=0;i<3;i++) bell(150,0.3,i*ZOMBIE.toll); for(let i=0;i<3;i++) heartbeat(0.7,ZOMBIE.beatsAt+i*ZOMBIE.beat); })],
    zombieOff:[3,   ()=>onBus(()=>{ bell(150,0.32); groan(68,52,2.2,0.16,0.7,600); })],
    /* the beacons' Morse (10b-beacons.js): a soft, round radio tone, a dot and a dash, with the faintest hiss of the carrier */
    morseDit:  [0.02,v=>morseTone(1,v),1.2],
    morseDah:  [0.02,v=>morseTone(3,v),1.2],
    /* lunar fauna (Dec 2026): a hit grazer bellows (FAUNA.cry s apart per grazer), one that falls gives a longer bellow, and the herd answers, quieter */
    grazerHit: [0.25,v=>bellow(0.8*v,false)],
    grazerDie: [0.2, v=>bellow(0.8*v,true)],
    grazerPurr:[0.8, v=>purrMoo(v,typeof PET!=='undefined'?PET.mooType:0)],
    grazerAsk: [0.8, v=>voice({ dur:0.6, p:1.0+Math.random()*0.12, f:[[0,104],[1,138]], open:[[0,220],[0.6,480],[1,300]], q:2.5, vol:0.15*v, att:0.1, hold:0.5 })],   /* a short, rising "hm?": she hopes for another stroke */
    /* the pets' tricks (09c-pet-tricks.js): a small bell, the calf, a snore, the alarm, and the choir's notes (do re mi; S short, L long) */
    calfMoo:   [0.5, v=>voice({ dur:0.62, p:1.0+Math.random()*0.12, f:[[0,255],[0.35,330],[1,235]], open:[[0,480],[0.35,1250],[1,420]], q:3, vol:0.17*v, att:0.05, hold:0.5 })],
    cowSnore:  [2,   v=>{ noise(1.1,260,'bandpass',2.5,0.1*v,0,420,0.5); noise(1.2,900,'lowpass',1,0.045*v,1.35,300,0.3); }],
    bullPurr:  [0.8, v=>purrMoo(1.25*v,0,0.7)],   /* Endgame, the bull: the same contented moo, a good deal deeper */
    calfSnore: [1.5, v=>{ noise(0.6,520,'bandpass',3,0.05*v,0,760,0.25); noise(0.6,1500,'lowpass',1,0.02*v,0.75,600,0.15); }],
    bullSnort: [0.5, v=>{ noise(0.26,900,'bandpass',0.8,0.34*v,0,320); noise(0.34,700,'bandpass',0.8,0.4*v,0.3,240); voice({ dur:0.3, delay:0.3, p:0.6, f:[[0,95],[1,70]], open:[[0,400],[1,250]], q:2, vol:0.16*v, att:0.03, hold:0.5, breath:0.1*v, breathHz:700 }); }],   /* the bull: two blasts through the nose */
    calfSniff: [0.2, v=>{ for(let i=0;i<3;i++) noise(0.05,1900+i*250,'bandpass',2,0.07*v,i*0.1,2700); }],
    calfBonk:  [0.3, v=>{ tone(210,90,0.12,'sine',0.35*v); noise(0.05,900,'lowpass',1,0.3*v,0,200); for(let i=0;i<4;i++) tone(1500+i*330,1700+i*300,0.09,'triangle',0.05*v,0.16+i*0.1); },1.2],   /* head first into a crate, and the little birds */
    calfHowl:  [0.3, v=>{ const p=0.86+Math.random()*0.34; voice({ dur:0.55, p, f:[[0,330],[0.35,560],[0.8,520],[1,400]], open:[[0,450],[0.35,1500],[1,500]], q:4, vol:0.15*v, att:0.06, hold:0.7 }); }],   /* never the cows' note */
    calfHowlL: [1, v=>{ voice({ dur:1.6, p:1.05, f:[[0,300],[0.2,610],[0.45,560],[0.7,640],[1,330]], open:[[0,420],[0.25,1800],[0.8,1300],[1,420]], q:4, vol:0.19*v, att:0.08, hold:0.75 }); }],
    calfSnort: [0.3, v=>{ const p=0.92+Math.random()*0.16; noise(0.09,2300*p,'bandpass',0.9,0.2*v,0,1200); for(let i=0;i<7;i++) noise(0.035,(1500-i*110)*p,'bandpass',1.4,(0.2-i*0.02)*v,0.1+i*0.036,700);   /* Pepper: his father's snort in small, with fluttering lips and a squeak at the end */
      voice({ dur:0.13, delay:0.34, p, f:[[0,420],[0.6,700],[1,620]], open:[[0,700],[0.5,2200],[1,900]], q:3, vol:0.09*v, att:0.02, hold:0.4 }); },1.3],
    bullPaw:   [0.3, v=>{ noise(0.22,420,'lowpass',0.7,0.22*v,0,1100); tone(70,48,0.08,'sine',0.14*v); },1.2],   /* a hoof scraping over the ground */
    bullStamp: [0.15,v=>{ tone(95,38,0.16,'sine',0.5*v); noise(0.1,260,'lowpass',0.8,0.4*v,0,90); noise(0.2,900,'bandpass',0.6,0.08*v,0.03,300); },1.5],
    endgame:   [1, v=>{ tone(58,29,1.9,'sine',0.55*v); tone(87,43,1.6,'triangle',0.2*v); noise(1.7,130,'lowpass',0.8,0.4*v,0,55,0.15); tone(41,27,1.2,'sine',0.35*v,0.5); }],   /* the rumble under the name of Endgame */
    bullCharge:[1, v=>{ voice({ dur:0.75, p:0.62, f:[[0,130],[0.25,215],[1,110]], open:[[0,400],[0.3,1700],[1,400]], q:3, vol:0.5*v, att:0.04, hold:0.6, breath:0.1*v, breathHz:900 }); },1.6],
    calfYap:   [0.14,v=>{ const p=0.95+Math.random()*0.14; voice({ dur:0.12, p, f:[[0,480],[0.3,820],[1,390]], open:[[0,900],[0.25,3400],[1,800]], q:3, vol:0.26*v, att:0.006, hold:0.4, breath:0.04*v, breathHz:2600 }); noise(0.035,2600,'bandpass',1,0.07*v,0,1300); },1.4],   /* the calf: a puppy's yap */
    cowBark:   [0.2, v=>{ const p=0.94+Math.random()*0.12; voice({ dur:0.2, p, f:[[0,190],[0.22,345],[1,140]], open:[[0,450],[0.2,2300],[0.6,1200],[1,350]], q:3, vol:0.42*v, att:0.008, hold:0.45, breath:0.07*v, breathHz:1500 }); noise(0.06,1300,'bandpass',0.9,0.16*v,0,500); },1.6],   /* a grazer that barks: a dog's woof out of a cow's chest */
    ...Object.fromEntries([['cowDo',130.8],['cowRe',146.8],['cowMi',164.8]].flatMap(([n,f])=>[['S',0.3],['',0.52],['L',1.0]].map(([k,dur])=>[n+k,[0.05,v=>voice({ dur, p:1, f:[[0,f*0.97],[0.12,f],[0.85,f],[1,f*0.97]], open:[[0,260],[0.25,900],[0.8,760],[1,260]], q:2.5, vol:0.28*v, att:0.04, hold:0.75 })]]))),
    grazerHerd:[1.5, v=>{ const n=1+(Math.random()<0.5?1:0); for(let i=0;i<n;i++) bellow((0.35+Math.random()*0.15)*0.8*v,false,0.55+i*0.45+Math.random()*0.25,0.88+Math.random()*0.25); }],
    rifle:   [0.06,v=>{ noise(0.07,2400,'bandpass',0.8,0.5*v); tone(160,60,0.06,'triangle',0.25*v); }],
    gunner:  [0.07,v=>{ noise(0.045,1500,'bandpass',1,0.4*v); tone(110,50,0.04,'square',0.1*v); }],
    sentry:  [0.07,v=>{ noise(0.06,3200,'bandpass',1.2,0.35*v); tone(300,120,0.05,'square',0.07*v); }],
    flame:   [0.2, v=>{ noise(0.28,1100,'lowpass',0.6,0.3*v,0,350); }],
    spit:    [0.12,v=>{ tone(520,140,0.18,'sine',0.22*v); noise(0.12,700,'lowpass',1,0.18*v); }],
    splat:   [0.1, v=>{ noise(0.18,600,'lowpass',2,0.3*v,0,150); }],
    /* the doors of a town (10d-doors.js): a hab door slides with a sigh of air, a shutter rattles up, a Brute against steel, the blow that breaks it */
    doorSlide:[0.12,v=>{ noise(0.42,1500,'bandpass',0.8,0.1*v,0,420,0.05); tone(120,190,0.38,'triangle',0.06*v); noise(0.05,700,'lowpass',1,0.2*v,0.4,200); }],
    doorRoll: [0.2, v=>{ for(let i=0;i<9;i++) noise(0.04,1100+(i%3)*260,'bandpass',2.5,0.09*v,i*0.075,700); tone(70,96,0.7,'sawtooth',0.03*v); }],
    doorRam:  [0.2, v=>{ tone(74,40,0.4,'sine',0.55*v); noise(0.2,420,'lowpass',1,0.5*v,0,90); for(const f of [310,487,733]) tone(f,f*0.97,0.55,'triangle',0.05*v); }],
    doorBreak:[0.3, v=>{ tone(62,30,0.7,'sine',0.6*v); noise(0.5,900,'lowpass',0.8,0.6*v,0,100); for(const [f,d] of [[290,0],[415,0.05],[655,0.3],[240,0.52]]) tone(f,f*0.94,0.6,'triangle',0.07*v,d); noise(0.18,500,'lowpass',1,0.45*v,0.52,90); }],
    townHum:  [0.5, v=>{ tone(50,50,1.4,'sawtooth',0.03*v,0,{att:0.5}); for(let i=0;i<4;i++) noise(0.03,3000,'highpass',1,0.05*v,0.1+i*0.17*(1+i*0.2)); }],
    hiss:    [0.25,v=>{ noise(0.45,4200,'highpass',0.7,0.22*v,0,300); noise(0.3,900,'bandpass',2,0.1*v); }],   /* acid eating into armour (HIVE_ACID) */
    wade:    [0.12,v=>{ noise(0.16,900,'bandpass',0.9,0.2*v,0,320); noise(0.1,2600,'highpass',0.6,0.06*v,0.05); },0.8],   /* stepping into a pool */
    slash:   [0.08,v=>{ noise(0.06,4200,'highpass',0.5,0.22*v); }],
    squelch: [0.08,v=>{ tone(190,60,0.2,'sawtooth',0.1*v); noise(0.2,600,'lowpass',3,0.28*v,0,200); }],
    death:   [0.15,v=>{ tone(150,50,0.3,'triangle',0.3*v); noise(0.15,1200,'bandpass',1,0.18*v); }],
    boom:    [0.15,v=>{ noise(0.8,500,'lowpass',0.7,0.7*v,0,60); tone(85,30,0.7,'sine',0.5*v); }],
    heal:    [0.7, v=>{ tone(660,660,0.12,'sine',0.1*v); tone(990,990,0.2,'sine',0.08*v,0.08); }],
    contact: [4,   v=>{ tone(880,880,0.07,'square',0.1*v); tone(660,660,0.1,'square',0.1*v,0.1); }],
    weld:    [0.32,v=>{ noise(0.09,5200,'bandpass',4,0.16*v); tone(1400,1700,0.05,'square',0.03*v,0.03); }],
    wrench:  [0.42,v=>{ tone(1250,1250,0.04,'triangle',0.16*v); tone(1650,1650,0.06,'triangle',0.12*v,0.05); noise(0.04,3000,'highpass',1,0.1*v); }],
    /* building and mending (Nov 2026, Von's pick): each a mix that plays one of its sounds at random, never the same twice running (WORK_MIX) */
    build:      [0.45,v=>workMix('build',v)],   /* a construction site: weld spark, hammer on steel, rivet gun */
    buildTower: [0.5, v=>workMix('buildTower',v)],   /* a Relay Tower going up: arc weld and scaffolding */
    repair:     [0.45,v=>workMix('repair',v)],   /* mending: wrench and ratchet */
    repairTower:[0.8, v=>workMix('repairTower',v)],   /* mending a Relay Tower: the hydraulic press */
    plasma:  [0.2, v=>{ tone(1600,240,0.22,'sawtooth',0.12*v); noise(0.1,6000,'highpass',1,0.12*v); }],
    hatch:   [0.2, v=>{ noise(0.25,800,'bandpass',2,0.3*v,0,300); tone(300,700,0.15,'sawtooth',0.07*v); }],
    /* the turning of a fallen soldier */
    infect:  [0.7, v=>{ for(let i=0;i<3;i++) noise(0.09,420+Math.random()*300,'lowpass',4,0.3*v,i*0.13,140); tone(95,55,0.45,'sawtooth',0.06*v,0.05); }],
    heartbeat:[0.25,v=>{ tone(62,40,0.13,'sine',0.55*v); noise(0.06,180,'lowpass',1,0.25*v); tone(55,36,0.12,'sine',0.4*v,0.17); }],
    /* a meteorite: a thin whistle falling in pitch, then a dull thud in the dust (no crack: that is an egg) */
    meteor:  [0.4, v=>{ tone(2600,700,0.5,'sine',0.05*v); noise(0.5,3000,'bandpass',6,0.06*v); noise(0.35,260,'lowpass',1,0.45*v,0.55,60); tone(70,34,0.4,'sine',0.4*v,0.55); }],
    /* a mortar: the hollow thump of the shell leaving the tube, then its whistle coming down */
    mortar:  [0.3, v=>{ tone(110,45,0.22,'sine',0.55*v); noise(0.18,600,'lowpass',1,0.4*v); noise(0.12,2000,'bandpass',2,0.08*v,0.02); }],
    shell:   [1,   v=>{ tone(2200,600,1.4,'sine',0.045*v); noise(1.3,2600,'bandpass',8,0.03*v); }],
    crack:   [0.12,v=>{ for(let i=0;i<4;i++) noise(0.025,2600+Math.random()*2400,'highpass',1.5,0.32*v,i*0.035+Math.random()*0.02); tone(240,90,0.08,'square',0.05*v); }],
    huskborn:[1,   v=>{ for(let i=0;i<6;i++) noise(0.03,3000+Math.random()*3000,'highpass',1,0.35*v,i*0.03);
                         noise(0.7,900,'lowpass',2,0.45*v,0.12,120); tone(85,30,0.8,'sine',0.5*v,0.1);
                         tone(1250,190,0.9,'sawtooth',0.08*v,0.2); tone(1330,170,0.9,'sawtooth',0.07*v,0.22); tone(640,120,1.1,'square',0.04*v,0.25); }],
    molt:    [0.6, v=>{ for(let i=0;i<9;i++) noise(0.02,1800+Math.random()*3500,'highpass',2,0.25*v,Math.random()*0.9);
                         tone(150,62,1.0,'sawtooth',0.07*v); tone(158,66,1.0,'sawtooth',0.05*v,0.03); noise(0.9,350,'lowpass',3,0.2*v,0,90); }],
    huskroar:[1,   v=>{ tone(240,105,1.2,'sawtooth',0.11*v); tone(361,150,1.2,'sawtooth',0.07*v,0.04); tone(118,52,1.3,'square',0.06*v); noise(1.1,800,'bandpass',1.5,0.25*v,0,200); }],
    /* a hive's last scream (HIVE_DEATH.scream long): its heart races faster and faster under a rising, trembling wail of several throats and a wet gurgle */
    hivescream:[0.3,v=>{ let t=0; for(let i=0;i<14&&t<1.8;i++){ const k=i/14; tone(70,40,0.12,'sine',0.99*v*(0.6+0.4*k),t); noise(0.08,300,'lowpass',1,0.4*v,t); tone(60,38,0.1,'sine',0.59*v*(0.6+0.4*k),t+0.14*(1-k*0.6)); t+=0.42*Math.pow(1-k,1.7)+0.08; }
      tone(170,560,1.7,'sawtooth',0.22*v,0,{ vib:[6,8,22], att:0.25 }); tone(255,830,1.7,'sawtooth',0.13*v,0.03,{ vib:[7,14,26], att:0.3 });
      noise(1.7,700,'bandpass',3,0.4*v,0,2600,0.3); noise(1.6,250,'lowpass',4,0.33*v,0.1,600,0.2); }, 1.6],
    crumble: [0.3, v=>{ noise(1.4,1800,'bandpass',0.7,0.12*v,0.15,300,0.05); for(let i=0;i<10;i++) noise(0.05,900+Math.random()*1500,'bandpass',2,(0.1+Math.random()*0.1)*v,0.2+Math.random()*1.1); }],   /* earth and bits of shell coming down */
    ack:     [0.1, ()=>tone(520,720,0.05,'square',0.06)],
    attack:  [0.1, ()=>{ tone(420,260,0.07,'square',0.08); tone(420,260,0.07,'square',0.06,0.08); }],
    select:  [0.08,()=>tone(900,900,0.03,'sine',0.07)],
    place:   [0.1, ()=>tone(300,300,0.06,'square',0.1)],
    error:   [0.2, ()=>tone(200,140,0.15,'square',0.1)],
    complete:[0.3, ()=>{ tone(523,523,0.1,'triangle',0.18); tone(659,659,0.1,'triangle',0.18,0.1); tone(784,784,0.2,'triangle',0.18,0.2); }],
    ready:   [0.2, ()=>tone(700,1000,0.08,'triangle',0.14)],
    pickup:  [0.1, ()=>{ tone(988,988,0.06,'square',0.08); tone(1319,1319,0.12,'square',0.08,0.06); }],
    alarm:   [1,   ()=>{ for(let i=0;i<2;i++){ tone(740,740,0.16,'sawtooth',0.09,i*0.4); tone(554,554,0.16,'sawtooth',0.09,i*0.4+0.2); } }],
    horn:    [2,   ()=>{ tone(110,96,1.0,'sawtooth',0.14); tone(55,48,1.0,'sine',0.3); }],
    trk1:    [0.15,()=>tone(1320,1320,0.06,'sine',0.05)],
    trk2:    [0.12,()=>tone(1560,1560,0.06,'sine',0.06)],
    trk3:    [0.1, ()=>tone(1860,1860,0.05,'sine',0.07)],
    chirp:   [0.25,()=>{ noise(0.05,3000,'bandpass',4,0.06); tone(1500,1100,0.04,'square',0.025,0.05); }],
    flare:   [0.4, ()=>{ noise(0.5,2200,'highpass',0.5,0.12,0.15,6000); tone(220,180,0.08,'triangle',0.08); }],
    engine:  [3,   v=>{ noise(2.6,220,'lowpass',0.8,0.35*v,0,420); tone(70,95,2.6,'sawtooth',0.05*v); }],
    land:    [1,   v=>{ noise(0.9,700,'lowpass',0.6,0.4*v,0,120); tone(120,60,0.5,'triangle',0.15*v); }],
    /* the briefing intercom (BRIEF_VOICE in 22-squad-life.js): a three-tone PA chime, and the click when the line closes */
    pa:      [1,   ()=>{ [[784,0],[659,0.42],[523,0.84]].forEach(([f,d])=>{ tone(f,f,1.1,'sine',0.16,d); tone(f*2,f*2,0.5,'sine',0.03,d); }); noise(0.06,2500,'bandpass',2,0.08); }],
    paOff:   [0.3, ()=>{ noise(0.05,3000,'bandpass',1.5,0.18); tone(1100,260,0.07,'square',0.035); }],
    radio:   [0.3, ()=>{ noise(0.08,2500,'bandpass',3,0.1); tone(1200,1200,0.03,'sine',0.05,0.08); }],
    win:     [1,   ()=>[523,659,784,1047].forEach((f,i)=>tone(f,f,0.25,'triangle',0.2,i*0.14))],
    lose:    [1,   ()=>[392,330,262,196].forEach((f,i)=>tone(f,f*0.98,0.35,'triangle',0.2,i*0.2))]
  };
  /* the single sounds the work mixes are made of */
  const WORK={
    weld:     v=>DEF.weld[1](v),
    wrench:   v=>DEF.wrench[1](v),
    hammer:   v=>{ noise(0.02,3500,'highpass',1,0.25*v); [[540,0.35],[1380,0.18],[2650,0.08]].forEach(([f,d])=>tone(f,f*0.995,d,'sine',0.13*v)); },   /* a plate knocked into place */
    rivet:    v=>{ for(let i=0;i<6;i++){ noise(0.015,2600,'bandpass',3,0.2*v,i*0.045); tone(820,700,0.02,'square',0.03*v,i*0.045); } },   /* a pneumatic rivet gun */
    arc:      v=>{ for(let i=0;i<5;i++) noise(0.01+Math.random()*0.02,3000+Math.random()*4000,'bandpass',2,(0.08+Math.random()*0.1)*v,i*(0.03+Math.random()*0.03)); noise(0.25,2400,'highpass',0.7,0.05*v); tone(100,100,0.25,'sawtooth',0.02*v); },   /* crackling arc weld */
    scaffold: v=>{ tone(310,300,0.4,'triangle',0.12*v); tone(880,870,0.25,'sine',0.05*v); noise(0.03,1500,'bandpass',2,0.15*v); noise(0.015,4000,'highpass',1,0.12*v,0.22); tone(1600,1600,0.03,'square',0.03*v,0.22); },   /* pipe on pipe, a coupler clicking shut */
    ratchet:  v=>{ for(let i=0;i<3;i++){ noise(0.012,3800,'bandpass',4,0.22*v,i*0.07); tone(2200,2000,0.015,'square',0.025*v,i*0.07); } },
    press:    v=>{ noise(0.35,2600,'bandpass',0.8,0.12*v,0,900); tone(1900,1900,0.03,'square',0.04*v,0.32); noise(0.02,3500,'highpass',1,0.12*v,0.32); }   /* a sigh of compressed air and a metal click */
  };
  const WORK_MIX={ build:['weld','hammer','rivet'], buildTower:['arc','scaffold'], repair:['wrench','ratchet'], repairTower:['press'] }, lastWork={};
  function workMix(k,v){ const l=WORK_MIX[k]; let n=l[Math.floor(Math.random()*l.length)]; if(l.length>1&&n===lastWork[k]) n=l[(l.indexOf(n)+1)%l.length]; lastWork[k]=n; WORK[n](v); }
  function play(name,x,y,vol=1){   /* vol: softer for a small one (a little meteorite) */
    if(!ac||muted||!DEF[name]) return; const now=ac.currentTime, [gap,fn,far=1]=DEF[name];   /* far: carries that many times farther (a hive's last scream) */
    if(last[name]!==undefined && now-last[name]<gap) return;
    let v=1;
    if(x!==undefined && G){ const {x:cx,y:cy}=viewCenter(), R=Math.max(viewW(),viewH())*0.9*far, d=Math.hypot(x-cx,y-cy); if(d>R) return; v=clamp(1-d/R,far>1?0.35:0.12,1); }
    last[name]=now; try{ fn(v*vol); }catch(e){}
  }
  /* the intercom line under the briefing voice: mains hum, line hiss and a crackle now and then (o = INTERCOM) */
  let bed=null;
  function bedStart(o){ init(); if(!ac||bed) return; const t=ac.currentTime, out=ac.createGain(); out.gain.setValueAtTime(0.0001,t); out.gain.exponentialRampToValueAtTime(1,t+0.3); out.connect(master);
    const hum=ac.createOscillator(), hf=ac.createBiquadFilter(), hg=ac.createGain(); hum.type='sawtooth'; hum.frequency.value=o.humHz; hf.type='lowpass'; hf.frequency.value=320; hg.gain.value=o.hum; hum.connect(hf).connect(hg).connect(out); hum.start();
    const hs=ac.createBufferSource(), bf=ac.createBiquadFilter(), sg=ac.createGain(); hs.buffer=noiseBuf; hs.loop=true; bf.type='bandpass'; bf.frequency.value=2300; bf.Q.value=0.8; sg.gain.value=o.hiss; hs.connect(bf).connect(sg).connect(out); hs.start();
    const timer=setInterval(()=>{ if(muted||Math.random()>o.crackle) return; for(let i=0,n=1+(Math.random()*3|0);i<n;i++) noise(0.01+Math.random()*0.02,2500+Math.random()*3500,'highpass',1,o.crackleVol*(0.4+Math.random()*0.6),i*0.03+Math.random()*0.02); },150);
    bed={out,hum,hs,timer}; }
  function bedStop(){ if(!bed) return; const b=bed; bed=null; clearInterval(b.timer); const t=ac.currentTime; b.out.gain.setTargetAtTime(0.0001,t,0.06); try{ b.hum.stop(t+0.6); b.hs.stop(t+0.6); }catch(e){} }
  function toggle(){ muted=!muted; store.set('hc-mute',muted); if(master) master.gain.value=muted?0:0.45; return muted; }
  return { init, play, toggle, bedStart, bedStop, get bed(){ return !!bed; }, get muted(){ return muted; } };
})();
document.addEventListener('pointerdown',()=>SFX.init(),{capture:true});
document.addEventListener('keydown',()=>SFX.init(),{capture:true});
