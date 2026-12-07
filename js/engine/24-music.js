'use strict';
/* ---------- 2v. music: the Hollow Colony soundtrack ----------
   Generated live with Web Audio: no audio files. Plays on the menu screens and, by default, softly during a mission
   (Menu → Settings, "Music in missions", hc-game-music; on unless switched off), there softer (GAME_MUSIC_LEVEL × the music volume).
   Every track is a list of sections (a few bars each) with its own tempo, key, reverb and colour; see TRACKS below.
     Hollow Light            doom, black metal, industrial and cyberpunk in four movements (the original)
     Hollow Light: Drowned   the same, slower, a whole tone lower and deeper in the hall
     Iron Psalm              the industrial side: anvils, pistons and palm-muted guitar
     Event Horizon           space black metal: synth nebulae, tremolo walls, far-away blast beats
     Selene's Silence        ambient black metal: clean arpeggios, wind, a storm that builds and fades
     Cold Quarters           depressive black metal: lo-fi, a lonely piano motif, a howling lead
     Dead Satellite          dark ambient: pulsar ticks, Morse, a drifting pad
     Funeral Orbit           funeral doom: a procession at 48 BPM under tolling bells
     Hollow Light: Starfall  the black movement of Hollow Light, grown into a whole song under the stars
     Mare Tranquillitatis    atmospheric space black metal in B minor: a tide of tremolo melody over a quiet shore
     Cold Light of Distant Suns  fast space black metal in E minor: tremolo-picked riffs, an eclipse, and an aurora at the end
     Perihelion              cosmic black metal: an arpeggiator orbit, a slow swing past the sun and the burn of the close pass
     The Firmament Hums      raw atmospheric black metal: one buzzing fuzz riff repeated until it hypnotises, an organ under it, a voice far away
   The briefing and the Cenotaph have their own pieces (in zombie mode with an out-of-tune music box).
   The music player (button "Tracks", bottom right of the menu screens) lets you listen to each one and pick the menu music. */
const MUSIC=(()=>{
  let BEAT=60/72, S16=BEAT/4, BAR=BEAT*4, TR=0;
  const D2=73.42, N=s=>D2*Math.pow(2,(s+TR)/12);   // semitones above D2 (D=0, Eb=1, F=3, G=5, A=7, Bb=8, C=10, D3=12), shifted by the track's key
  function setTempo(trk){ BEAT=60/trk.bpm; S16=BEAT/4; BAR=BEAT*4; TR=trk.tr||0; }
  let ac=null, noiseBuf=null, irBuf=null, shapeHeavy=null, shapeLead=null, shapeFuzz=null, crushCurve=null;
  let on=store.get('hc-music',true), 
    vol=store.get('hc-music-vol',0.3), 
    menuTrack=store.get('hc-music-track','hollow'), 
    shuffle=store.get('hc-music-shuffle',false), 
    autoplay=store.get('hc-music-auto',false),
    gameOn=store.get('hc-game-music',true);
  const GAME_MUSIC_LEVEL=0.45;   /* in a mission the music stays in the background */
  if(shuffle&&autoplay) autoplay=false;
  if(menuTrack==='shuffle'){ menuTrack='hollow'; store.set('hc-music-track',menuTrack); }   /* older saves kept shuffle as a track; shuffle is now its own switch, off by default */
  let S=null, timer=null, preview=null;          // S = the running session (own buses, so stopping cuts everything cleanly)

  /* ---------- set-up ---------- */
  function ctx(){ if(ac) return ac;
    try{ prep(new (window.AudioContext||window.webkitAudioContext)()); }catch(e){ ac=null; return null; }
    return ac; }
  function prep(c){ ac=c;
    noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const nd=noiseBuf.getChannelData(0); for(let i=0;i<nd.length;i++) nd[i]=Math.random()*2-1;
    const len=Math.floor(ac.sampleRate*4.8); irBuf=ac.createBuffer(2,len,ac.sampleRate);          // a big dark hall
    for(let c=0;c<2;c++){ const d=irBuf.getChannelData(c); let lp=0; for(let i=0;i<len;i++){ const k=i/len; lp=lp*0.82+(Math.random()*2-1)*0.18; d[i]=lp*Math.pow(1-k,3.4)*(i<ac.sampleRate*0.012?0.3:1); } }
    shapeHeavy=curve(70); shapeLead=curve(28);
    shapeFuzz=new Float32Array(4096); for(let i=0;i<4096;i++){ const x=i/4095*2-1; shapeFuzz[i]=Math.tanh((x+0.06)*40)-Math.tanh(0.06*40); }   // a cheap fuzz pedal: hard, a little lopsided (the buzz)
    crushCurve=new Float32Array(1024); for(let i=0;i<1024;i++){ const x=i/1023*2-1; crushCurve[i]=Math.round(x*24)/24; } }
  function curve(k){ const n=4096, c=new Float32Array(n); for(let i=0;i<n;i++){ const x=i/(n-1)*2-1; c[i]=(1+k)*x/(1+k*Math.abs(x)); } return c; }
  function g(v){ const n=ac.createGain(); n.gain.value=v; return n; }
  function filt(type,f,q){ const n=ac.createBiquadFilter(); n.type=type; n.frequency.value=f; if(q!=null) n.Q.value=q; return n; }
  function pan(p){ const n=ac.createStereoPanner?ac.createStereoPanner():g(1); if(n.pan) n.pan.value=p; return n; }

  function buildSession(trk){
    const s={}; s.out=g(0); s.comp=ac.createDynamicsCompressor(); s.comp.threshold.value=-20; s.comp.ratio.value=4; s.comp.attack.value=0.01; s.comp.release.value=0.25;
    s.mix=g(1); s.comp.connect(s.out); s.out.connect(ac.destination);
    if(trk.lofi){ const sh=ac.createWaveShaper(); sh.curve=crushCurve; s.mix.connect(filt('lowpass',2600,0.8)).connect(filt('highpass',120)).connect(sh).connect(s.comp); }   // a cassette in a cold room
    else s.mix.connect(s.comp);
    s.rev=ac.createConvolver(); s.rev.buffer=irBuf; s.revIn=g(1); s.revIn.connect(filt('highpass',180)).connect(s.rev); s.rev.connect(g(0.85*(trk.rev||1))).connect(s.mix);
    // rhythm guitar: one distortion, then double-tracked hard left and right
    s.gtr=g(1); const pre=g(7), sh=ac.createWaveShaper(); sh.curve=shapeHeavy; sh.oversample='4x';
    const cab=filt('lowpass',trk.lofi?2200:3000,0.9), hp=filt('highpass',85), mid=filt('peaking',720,1); mid.gain.value=-7; const post=g(0.16);
    s.gtr.connect(pre).connect(sh).connect(hp).connect(mid).connect(cab).connect(post);
    const dl=ac.createDelay(0.05), dr=ac.createDelay(0.05); dl.delayTime.value=0.011; dr.delayTime.value=0.024;
    post.connect(dl).connect(pan(-0.75)).connect(s.mix); post.connect(dr).connect(pan(0.75)).connect(s.mix); post.connect(g(0.22*(trk.gtrRev||1))).connect(s.revIn);
    // tremolo lead: thinner, far away in the hall
    s.lead=g(1); const lpre=g(4), lsh=ac.createWaveShaper(); lsh.curve=shapeLead; lsh.oversample='4x'; const lpost=g(0.05);
    s.lead.connect(lpre).connect(lsh).connect(filt('highpass',260)).connect(filt('lowpass',4200,0.7)).connect(lpost);
    lpost.connect(pan(0.25)).connect(s.mix); lpost.connect(g(1.4)).connect(s.revIn);
    // dotted-eighth delay for arpeggios, stars and the music box
    s.dly=g(1); const d=ac.createDelay(3), fb=g(0.42), dlp=filt('lowpass',2400); d.delayTime.value=BEAT*0.75;
    s.dly.connect(d); d.connect(dlp).connect(fb).connect(d); dlp.connect(pan(-0.5)).connect(s.mix); dlp.connect(g(0.4)).connect(s.revIn);
    // fuzz guitar (tracks with fuzz:true): a buzzing, muffled wall, as if the amp were in the next room
    if(trk.fuzz){ s.fuzz=g(1); const fpre=g(20), fsh=ac.createWaveShaper(); fsh.curve=shapeFuzz; fsh.oversample='2x';
      const fhp=filt('highpass',110), buzz=filt('peaking',1400,1.1), scoop=filt('peaking',500,1); buzz.gain.value=6; scoop.gain.value=-5; const flp=filt('lowpass',2300,0.6), fpost=g(0.075);
      s.fuzz.connect(fpre).connect(fsh).connect(fhp).connect(scoop).connect(buzz).connect(flp).connect(fpost);
      const fl=ac.createDelay(0.05), fr=ac.createDelay(0.05); fl.delayTime.value=0.008; fr.delayTime.value=0.021;
      fpost.connect(fl).connect(pan(-0.6)).connect(s.mix); fpost.connect(fr).connect(pan(0.6)).connect(s.mix); fpost.connect(g(0.45)).connect(s.revIn); }
    return s; }

  /* ---------- instruments ---------- */
  function osc(type,f,t,end,dest,cents){ const o=ac.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); if(cents) o.detune.value=cents; o.connect(dest); o.start(t); o.stop(end+0.05); return o; }
  function env(node,t,a,peak,hold,rel){ const p=node.gain; p.setValueAtTime(0.0001,t); p.exponentialRampToValueAtTime(peak,t+a); p.setValueAtTime(peak,t+a+hold); p.exponentialRampToValueAtTime(0.0001,t+a+hold+rel); return t+a+hold+rel; }
  function noise(t,dur,dest){ const n=ac.createBufferSource(); n.buffer=noiseBuf; n.connect(dest); n.start(t,Math.random()*1.5); n.stop(t+dur+0.05); return n; }

  function guitar(t,root,len16,mute,v=1){ const dur=mute?S16*0.7:len16*S16;
    for(const iv of [0,7,12]){ const e=g(0), lp=filt('lowpass',mute?650:5200); lp.connect(e).connect(S.gtr);
      const end=env(e,t,0.004,0.11*v,Math.max(0.01,dur-0.09),mute?0.06:0.12);
      osc('sawtooth',N(root+iv),t,end,lp,-9); osc('sawtooth',N(root+iv),t,end,lp,9); } }
  function bass(t,root,len16,v=1,stacc){ const dur=stacc?S16*0.6:len16*S16, e=g(0), lp=filt('lowpass',stacc?520:300,4);
    lp.connect(e).connect(S.mix); const end=env(e,t,0.006,0.16*v,Math.max(0.01,dur-0.08),0.1);
    osc('sawtooth',N(root-12),t,end,lp); osc('square',N(root-24),t,end,lp);
    if(stacc){ lp.frequency.setValueAtTime(1600,t); lp.frequency.exponentialRampToValueAtTime(260,t+0.14); } }
  function tremolo(t,note,dur,v=1){ for(let k=0;k*S16/2<dur-0.01;k++){ const tt=t+k*S16/2, e=g(0); e.connect(S.lead);
      const end=env(e,tt,0.003,0.12*v*(k%2?0.8:1),0.02,0.05); osc('sawtooth',N(note),tt,end,e,-6); osc('sawtooth',N(note),tt,end,e,7); } }
  function leadLong(t,note,dur,v=1){ const e=g(0); e.connect(S.lead); const end=env(e,t,0.05,0.1*v,dur-0.3,0.6);
    const o=osc('sawtooth',N(note),t,end,e), lfo=ac.createOscillator(), lg=g(9); lfo.frequency.value=5.2; lfo.connect(lg).connect(o.detune); lfo.start(t+0.4); lfo.stop(end); }
  function choir(t,notes,dur,v=1){ for(const nt of notes){ const sum=g(1), f1=filt('bandpass',350,7), f2=filt('bandpass',820,9), e=g(0);
      sum.connect(f1).connect(e); sum.connect(f2).connect(e); e.connect(S.mix); e.connect(S.revIn);
      f1.frequency.setValueAtTime(350,t); f1.frequency.linearRampToValueAtTime(760,t+dur); f2.frequency.setValueAtTime(820,t); f2.frequency.linearRampToValueAtTime(1180,t+dur);   // "oo" opens to "ah"
      const end=env(e,t,1.8,0.22*v,Math.max(0.1,dur-1.8),2.6);
      for(const c of [-11,0,12]) osc('sawtooth',N(nt),t,end,sum,c); } }
  function drone(t,dur){ const e=g(0), lp=filt('lowpass',130,3); lp.connect(e).connect(S.mix); const end=env(e,t,3,0.2,Math.max(0.1,dur-3),3);
    osc('sawtooth',N(-12),t,end,lp); osc('sawtooth',N(-12),t,end,lp,7); osc('sawtooth',N(-5),t,end,lp,-4);
    const lfo=ac.createOscillator(), lg=g(60); lfo.frequency.value=0.07; lfo.connect(lg).connect(lp.frequency); lfo.start(t); lfo.stop(end); }
  function kick(t,v=1,low){ const e=g(0); e.connect(S.mix); const end=env(e,t,0.002,0.75*v,0.04,low?0.5:0.32);
    const o=osc('sine',low?95:140,t,end,e); o.frequency.exponentialRampToValueAtTime(low?36:42,t+0.16);
    const c=g(0), hp=filt('highpass',2500); hp.connect(c).connect(S.mix); env(c,t,0.001,0.12*v,0.002,0.015); noise(t,0.03,hp); }
  function snare(t,v=1){ const e=g(0), bp=filt('bandpass',1900,0.7); bp.connect(e); e.connect(S.mix); e.connect(g(0.9)).connect(S.revIn);
    env(e,t,0.002,0.32*v,0.02,0.22); noise(t,0.3,bp); const b=g(0); b.connect(S.mix); const end=env(b,t,0.002,0.22*v,0.01,0.09); osc('triangle',185,t,end,b); }
  function hat(t,v=1){ const e=g(0), hp=filt('highpass',7600); hp.connect(e).connect(pan(Math.random()*0.8-0.4)).connect(S.mix); env(e,t,0.001,0.07*v,0.005,0.035); noise(t,0.05,hp); }
  function crash(t,v=1){ const e=g(0), hp=filt('highpass',4800); hp.connect(e); e.connect(S.mix); e.connect(S.revIn); env(e,t,0.002,0.09*v,0.05,1.6); noise(t,1.8,hp); }
  function clang(t,v=1,f=310){ const e=g(0), bp=filt('bandpass',2600,1.8); bp.connect(e); e.connect(pan(Math.random()*1.2-0.6)).connect(S.mix); e.connect(g(1.2)).connect(S.revIn);
    const end=env(e,t,0.001,0.06*v,0.01,0.9); for(const r of [1,1.37,1.93,2.58,3.17]) osc('square',f*r,t,end,bp); }
  function piston(t,v=1){ const e=g(0), lp=filt('lowpass',3200,6); lp.connect(e).connect(S.mix); env(e,t,0.005,0.12*v,0.05,0.3);
    lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(180,t+0.35); noise(t,0.4,lp); kick(t+0.01,0.35*v,true); }
  function arp(t,note,v=1){ const e=g(0), lp=filt('lowpass',4200,9); lp.connect(e); e.connect(S.mix); e.connect(S.dly);
    lp.frequency.setValueAtTime(4200,t); lp.frequency.exponentialRampToValueAtTime(320,t+0.17); const end=env(e,t,0.003,0.075*v,0.03,0.16);
    osc('square',N(note),t,end,lp); osc('sawtooth',N(note),t,end,lp,6); }
  function bell(t,note,v=1){ const parts=[[0.5,7],[1,5.5],[1.19,3.5],[1.56,3],[2,2.5],[2.51,2],[3.01,1.6],[4.1,1.1]];
    for(const [r,dec] of parts){ const e=g(0); e.connect(S.mix); e.connect(g(0.7)).connect(S.revIn); const end=env(e,t,0.003,0.05*v/Math.sqrt(r),0.01,dec); osc('sine',N(note)*r,t,end,e); } }
  function musicBox(t,note,v=1){ const e=g(0); e.connect(S.mix); e.connect(S.dly); const end=env(e,t,0.002,0.06*v,0.02,1.3);
    osc('triangle',N(note),t,end,e,Math.random()*50-25); osc('sine',N(note)*4.02,t,t+0.3,e); }
  function glitch(t,v=1){ for(let k=0;k<7;k++){ const tt=t+k*0.034, e=g(0), bp=filt('bandpass',400+Math.random()*5000,6); bp.connect(e).connect(S.mix); env(e,tt,0.001,0.09*v,0.012,0.01); noise(tt,0.04,bp); } }
  function radio(t,dur,v=1){ const e=g(0), bp=filt('bandpass',1700,1.2); bp.connect(e).connect(pan(0.6)).connect(S.mix);
    e.gain.setValueAtTime(0.0001,t); for(let k=0;k<dur;k+=0.06) e.gain.setValueAtTime((Math.random()<0.6?0.035:0.004)*v,t+k); e.gain.setValueAtTime(0.0001,t+dur); noise(t,dur,bp); }
  function heartbeat(t,v=1){ kick(t,0.45*v,true); kick(t+0.27,0.3*v,true); }
  function breath(t,dur,v=1){ const e=g(0), bp=filt('bandpass',900,2); bp.connect(e); e.connect(S.revIn); e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.05*v,t+dur*0.85); e.gain.linearRampToValueAtTime(0.0001,t+dur); noise(t,dur,bp); }

  /* ---- newer instruments ---- */
  function pad(t,notes,dur,v=1,bright=1){ for(const nt of notes){ const lp=filt('lowpass',350,1.5), e=g(0), p=pan(Math.random()*1.4-0.7);
      lp.connect(e); e.connect(p).connect(S.mix); e.connect(g(1.1)).connect(S.revIn);
      lp.frequency.setValueAtTime(350,t); lp.frequency.linearRampToValueAtTime(1500*bright,t+dur*0.55); lp.frequency.linearRampToValueAtTime(380,t+dur);
      const end=env(e,t,Math.min(3,dur*0.4),0.05*v,Math.max(0.1,dur-Math.min(3,dur*0.4)),3);
      for(const c of [-17,-6,5,16]) osc('sawtooth',N(nt),t,end,lp,c); } }
  function tremChord(t,root,dur,v=1,third){ const ivs=third==null?[0,7,12]:[0,third,7];
    for(let k=0;k*S16/2<dur-0.01;k++){ const tt=t+k*S16/2, e=g(0); e.connect(S.gtr); const end=env(e,tt,0.003,0.07*v*(k%2?0.8:1),0.03,0.04);
      for(const iv of ivs) osc('sawtooth',N(root+iv),tt,end,e,(k%2?-8:8)); } }
  function clean(t,note,v=1){ const lp=filt('lowpass',3200,1.2), e=g(0); lp.connect(e); e.connect(S.mix); e.connect(g(0.6)).connect(S.revIn); e.connect(g(0.35)).connect(S.dly);
    lp.frequency.setValueAtTime(3200,t); lp.frequency.exponentialRampToValueAtTime(700,t+1.2); const end=env(e,t,0.003,0.09*v,0.02,1.8);
    osc('triangle',N(note),t,end,lp); osc('sawtooth',N(note),t,end,lp,5); }
  function piano(t,note,v=1){ const e=g(0), lp=filt('lowpass',2400); lp.connect(e); e.connect(S.mix); e.connect(g(0.7)).connect(S.revIn);
    const end=env(e,t,0.004,0.1*v,0.03,2.6); osc('sine',N(note),t,end,lp); osc('triangle',N(note)*2,t,t+0.6,lp); osc('sine',N(note)*3.01,t,t+0.25,lp);
    const c=g(0), hp=filt('highpass',3000); hp.connect(c).connect(S.mix); env(c,t,0.001,0.02*v,0.002,0.02); noise(t,0.03,hp); }
  function wail(t,note,dur,v=1){ const e=g(0), lp=filt('lowpass',2200,2); lp.connect(e); e.connect(S.lead); const end=env(e,t,0.6,0.11*v,Math.max(0.1,dur-1.4),0.8);
    const o=osc('sawtooth',N(note),t,end,lp), lfo=ac.createOscillator(), lg=g(22); lfo.frequency.value=5.6; lfo.connect(lg).connect(o.detune); lfo.start(t+0.5); lfo.stop(end);
    o.frequency.setValueAtTime(N(note-1),t); o.frequency.exponentialRampToValueAtTime(N(note),t+0.35); }       // slides up into the note, like a voice
  function wind(t,dur,v=1){ const e=g(0), bp=filt('bandpass',500,1.4); bp.connect(e); e.connect(pan(Math.random()-0.5)).connect(S.mix); e.connect(S.revIn);
    bp.frequency.setValueAtTime(300+Math.random()*300,t); bp.frequency.linearRampToValueAtTime(700+Math.random()*900,t+dur*0.5); bp.frequency.linearRampToValueAtTime(260,t+dur);
    e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.06*v,t+dur*0.45); e.gain.exponentialRampToValueAtTime(0.0001,t+dur); noise(t,dur,bp); }
  function hiss(t,dur,v=1){ const e=g(0.012*v), hp=filt('highpass',5000); hp.connect(e).connect(S.mix); noise(t,dur,hp); }
  function star(t,note,v=1){ const e=g(0); e.connect(pan(Math.random()*1.6-0.8)).connect(S.mix); e.connect(S.dly); e.connect(g(0.8)).connect(S.revIn);
    const end=env(e,t,0.004,0.045*v,0.01,2.2); osc('sine',N(note),t,end,e); osc('sine',N(note)*2.756,t,t+0.4,e); }
  function pulsar(t,v=1){ const e=g(0), bp=filt('bandpass',1250,9); bp.connect(e).connect(pan(0.7)).connect(S.mix); e.connect(S.dly); env(e,t,0.001,0.08*v,0.004,0.03); noise(t,0.05,bp); }
  function morse(t,code,v=1){ let k=0; for(const ch of code){ if(ch===' '){ k+=0.24; continue; } const d=ch==='-'?0.18:0.06, e=g(0); e.connect(pan(-0.6)).connect(S.mix); e.connect(g(0.5)).connect(S.revIn);
      env(e,t+k,0.004,0.03*v,d,0.01); osc('sine',880,t+k,t+k+d+0.02,e); k+=d+0.07; } }
  function sub(t,note,dur,v=1){ const e=g(0); e.connect(S.mix); const end=env(e,t,1.5,0.18*v,Math.max(0.1,dur-2),1.5); osc('sine',N(note),t,end,e); osc('triangle',N(note),t,end,e,4); }
  function blast(t,v=1){ for(let k=0;k<16;k++){ if(k%2===0) kick(at(t,k),0.28*v); else snare(at(t,k),0.35*v); } }
  /* a tremolo-picked riff note on the rhythm guitar (note + octave), for melodic black metal riffs */
  function tremRiff(t,note,dur,v=1){ for(let k=0;k*S16/2<dur-0.01;k++){ const tt=t+k*S16/2, e=g(0); e.connect(S.gtr); const end=env(e,tt,0.003,0.075*v*(k%2?0.8:1),0.025,0.04);
      osc('sawtooth',N(note),tt,end,e,k%2?-7:7); osc('sawtooth',N(note+12),tt,end,e,k%2?5:-5); } }
  /* a slow swell that rises out of nothing (like a reversed cymbal) */
  function swellUp(t,dur,v=1){ const e=g(0), hp=filt('highpass',3000); hp.frequency.setValueAtTime(5000,t); hp.frequency.exponentialRampToValueAtTime(900,t+dur);
    hp.connect(e); e.connect(S.mix); e.connect(S.revIn); e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.08*v,t+dur); e.gain.linearRampToValueAtTime(0.0001,t+dur+0.05); noise(t,dur+0.05,hp); }
  /* a shimmering high chord: three detuned sines per note, slow tremble, very far away */
  function shimmer(t,notes,dur,v=1){ for(const nt of notes){ const e=g(0); e.connect(pan(Math.random()*1.6-0.8)).connect(S.mix); e.connect(g(1.4)).connect(S.revIn);
      const end=env(e,t,Math.min(2.5,dur*0.4),0.02*v,Math.max(0.1,dur-Math.min(2.5,dur*0.4)),2.5); for(const c of [-9,0,11]) osc('sine',N(nt),t,end,e,c); } }   /* the detuned sines beat against each other: the shimmer */
  function tom(t,v=1,note=-5){ const e=g(0); e.connect(S.mix); e.connect(g(0.6)).connect(S.revIn); const end=env(e,t,0.003,0.4*v,0.02,0.5);
    const o=osc('sine',N(note)*2,t,end,e); o.frequency.exponentialRampToValueAtTime(N(note),t+0.25); }

  /* ---- The Firmament Hums ---- */
  /* fuzz chord, picked fast (16ths) so the strokes blur into one buzzing wall */
  function fuzzChord(t,root,dur,v=1){ for(let k=0;k*S16<dur-0.01;k++){ const tt=t+k*S16, e=g(0); e.connect(S.fuzz);
      const end=env(e,tt,0.004,0.09*v*(k%2?0.85:1),S16*0.55,0.06); for(const iv of [0,7,12]) osc('sawtooth',N(root+iv),tt,end,e,k%2?-6:6); } }
  /* one strummed fuzz chord left to ring and slowly die */
  function fuzzRing(t,root,dur,v=1){ const e=g(0); e.connect(S.fuzz); const end=env(e,t,0.006,0.1*v,0.2,Math.max(0.3,dur-0.2));
    for(const iv of [0,7,12]) { osc('sawtooth',N(root+iv),t,end,e,-5); osc('square',N(root+iv),t,end,e,5); } }
  /* feedback: a high tone creeping out of the amp */
  function feedback(t,note,dur,v=1){ const e=g(0); e.connect(S.fuzz); e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.03*v,t+dur*0.8); e.gain.linearRampToValueAtTime(0.0001,t+dur);
    osc('sine',N(note),t,t+dur,e); }
  /* a cheap organ/string synth: two detuned saws and a square an octave down, slow attack, a little vibrato */
  function keys(t,note,dur,v=1){ const lp=filt('lowpass',1500,0.9), e=g(0); lp.connect(e); e.connect(pan(0.15)).connect(S.mix); e.connect(g(1.1)).connect(S.revIn);
    const end=env(e,t,0.25,0.06*v,Math.max(0.05,dur-0.45),0.7);
    const a=osc('sawtooth',N(note),t,end,lp,-10), b=osc('sawtooth',N(note),t,end,lp,10); osc('square',N(note-12),t,end,lp);
    const lfo=ac.createOscillator(), lg=g(7); lfo.frequency.value=4.6; lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune); lfo.start(t+0.3); lfo.stop(end); }
  /* a rasping voice far away in the hall: breath through vowel formants, shaking */
  function rasp(t,dur,v=1){ const sum=g(1), e=g(0), shake=ac.createOscillator(), sg=g(0.4); sum.connect(e); e.connect(g(0.25)).connect(S.mix); e.connect(g(1.6)).connect(S.revIn);
    for(const [f,q,a] of [[650+Math.random()*250,5,1],[1250+Math.random()*300,6,0.7],[2600,4,0.4]]){ const bp=filt('bandpass',f,q), ga=g(a); bp.connect(ga).connect(sum); noise(t,dur,bp); }
    e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.14*v,t+0.12); e.gain.setValueAtTime(0.14*v,t+dur*0.7); e.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    shake.frequency.value=7+Math.random()*4; shake.connect(sg).connect(sum.gain); shake.start(t); shake.stop(t+dur+0.05); }
  function hum(t,dur,v=1){ const e=g(0), lp=filt('lowpass',400); lp.connect(e).connect(S.mix); e.gain.setValueAtTime(0.0001,t); e.gain.exponentialRampToValueAtTime(0.03*v,t+1.5); e.gain.setValueAtTime(0.03*v,t+dur-1.5); e.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    osc('sawtooth',50,t,t+dur,lp); osc('sine',100,t,t+dur,lp); }

  /* ---------- the score ---------- */
  function at(t,s16){ return t+s16*S16; }
  const tri=(r,minor)=>[r,r+(minor?3:4),r+7];
  // Hollow Light
  const CHOIR=[[12,15,19],[13,17,20],[12,15,19],[19,23,26]];                 // Dm, Eb, Dm, A
  const RIFF=[ [[0,0,6],[6,0,1,1],[7,0,1,1],[8,0,4],[12,3,4]],               // D ... F
               [[0,1,12],[12,0,2],[14,-2,2]],                                // Eb (the phrygian ache), D, C
               [[0,0,6],[6,0,1,1],[7,0,1,1],[8,5,4],[12,3,4]],               // D ... G F
               [[0,1,8],[8,-2,4],[12,-5,4]] ];                               // Eb, C, A: the drop
  const BLACK_ROOTS=[0,-4,-2,-5,0,-4,3,1], BLACK_MEL=[[31,32],[31,29],[27,29],[29,31],[36,34],[32,31],[27,29],[25,24]];
  const BLACK_CHORD=r=>[r+24,r+24+(r===0?3:4),r+31];                         // D minor, the others major
  const ARP=[24,27,31,36,31,27,24,19,24,27,31,34,31,27,24,22];
  const MACH_ROOTS=[0,0,1,0,3,0,-2,-5];
  const LULLABY=[36,39,43,41,39,38,36,null, 36,39,43,46,44,43,41,null];      // D F A G F E D . D F A C Bb A G
  // Iron Psalm: palm-muted chugs with Eb and F accents
  const FORGE=[[0,0,1,1],[1,0,1,1],[2,0,1,1],[4,0,1,1],[5,0,1,1],[6,1,2,0],[8,0,1,1],[9,0,1,1],[10,0,1,1],[12,0,1,1],[13,3,3,0]];
  // Event Horizon (D aeolian): Dm Bb F C / Dm Eb Bb A
  const SPACE=[[0,1],[-4,0],[3,0],[-2,0],[0,1],[1,0],[-4,0],[-5,0]];
  const SPACE_MEL=[31,29,27,26,31,32,29,28], STARS=[36,39,41,43,46,48,51,53];
  // Selene's Silence (E minor): Em C G D
  const FOREST=[[0,1],[-4,0],[3,0],[-2,0]], PICK=[12,19,24,27,26,19,24,19], SELENE_MEL=[31,28,26,29];
  const pickNote=(r,m,k)=>r+PICK[k]+(!m&&PICK[k]%12===3?1:0);                // minor third in a minor chord, major third otherwise
  // Cold Quarters (A minor): Am F Dm E, a lonely piano motif and a howl
  const COLD=[[0,1],[-4,0],[5,1],[7,0]];
  const COLD_PIANO=[[31,null,27,null,24,null,27,29],[29,null,24,null,20,null,24,27],[32,null,29,null,24,null,29,31],[31,null,26,null,23,null,26,31]];
  const COLD_WAIL=[31,29,32,35];
  // Funeral Orbit
  const PROCESSION=[0,0,1,1,-2,-2,-4,-5], FUNERAL_MEL=[31,32,31,29,27,29,25,24];
  // Hollow Light: Starfall (D minor, the black progression of Hollow Light). The melody gets a diatonic third above it.
  const D_MINOR=[0,2,3,5,7,8,10];
  const dia=(nt,steps,scale=D_MINOR)=>{ const o=Math.floor(nt/12), pc=((nt%12)+12)%12; let i=scale.indexOf(pc); if(i<0) return nt+3; i+=steps; return o*12+scale[((i%7)+7)%7]+Math.floor(i/7)*12; };
  const STARFALL_MEL=[[31,32,34,32],[31,29,27,29],[27,29,31,29],[29,31,35,31],[36,34,32,34],[32,31,29,31],[27,29,31,32],[32,31,29,25]];   // four notes a bar, over BLACK_ROOTS
  // Mare Tranquillitatis (B minor: 0 = B): Bm G D A | Bm G Em F#
  const TIDE=[[0,1],[-4,0],[3,0],[-2,0],[0,1],[-4,0],[5,1],[7,0]];
  const TIDE_MEL=[[31,29,27,26],[27,26,24,26],[27,29,31,34],[34,31,29,26],[36,34,31,34],[32,31,27,31],[29,31,32,34],[38,35,31,35]];
  const SHORE_PICK=[0,7,12,15,19,15,12,7];                                    // a slow arpeggio: root, fifth, octave, third, fifth …
  // Cold Light of Distant Suns (E minor: 0 = E): Em D C B, twice; then the aurora in G
  const SUNS=[[0,1],[-2,0],[-4,0],[-5,0],[0,1],[-2,0],[-4,0],[-5,0]];
  const SUNS_RIFF=[[24,22,19,22,24,22,19,15],[22,19,17,19,22,19,17,14],[20,19,15,19,20,19,15,12],[19,23,26,23,19,23,26,27],
                   [27,26,24,26,27,26,24,19],[26,22,17,22,26,22,17,14],[24,20,19,20,24,27,24,20],[23,19,26,23,31,26,23,19]];
  const AURORA=[[3,0],[-2,0],[-5,0],[0,1],[3,0],[-2,0],[-4,0],[-2,0]];          // G D B Em G D C D: the light comes up
  const AURORA_MEL=[31,34,35,36,38,41,39,38];
  // Perihelion (C minor: 0 = C): Cm Ab Eb Bb, then Db for the close pass (the burn)
  const PERI=[[0,1],[-4,0],[3,0],[-2,0],[0,1],[-4,0],[1,0],[-2,0]];
  const PERI_ARP=[12,19,24,27,31,27,24,19,15,19,24,31,36,31,24,19];
  const PERI_MEL=[[31,32],[32,31],[34,31],[29,27],[31,34],[36,32],[37,36],[34,31]];
  // The Firmament Hums (E minor: 0 = E). One chord per beat; the riff turns round and round.
  const FIRM_A=[[0,0,0,3],[0,0,-2,-2],[-4,-4,-4,-2],[-5,-5,-2,-2]];            // Em . . G | Em . D . | C . . D | B . D .
  const FIRM_B=[[-4,-4,-2,-2],[-5,-5,0,0],[-4,-4,-2,-2],[3,3,5,5]];            // C D | B Em | C D | G A: the riff lifts its head
  const FIRM_KEYS=[[31,29],[27,26],[24,26],[26,29]], FIRM_KEYS2=[[34,31],[31,29],[27,29],[31,26]], FIRM_KEYS_B=[[24],[23],[24],[27,29]];

  const SECTIONS={
    /* --- Hollow Light (+ Drowned, Iron Psalm) --- */
    ruins(t,i){ if(i===0) drone(t,BAR*8+2);
      if(i%2===0) choir(t,CHOIR[(i/2)%4],BAR*2-0.2,0.9);
      if(i%2===0) clang(at(t,0),0.7,280+Math.random()*80); if(i%2===1) piston(at(t,8),0.6);
      if(i>=4) for(let k=0;k<16;k+=2) arp(at(t,k),ARP[k]+(i>=6?1:0),0.35+i*0.05);
      if(Math.random()<0.4) radio(at(t,4+Math.floor(Math.random()*8)),0.6+Math.random());
      if(i===7) for(let k=12;k<16;k++) snare(at(t,k),0.25+0.15*(k-12)); },
    doom(t,i){ const r=RIFF[i%4]; for(const [p,root,len,m] of r){ guitar(at(t,p),root,len,m); bass(at(t,p),root,len); }
      if(i===0||i===4) crash(t,1); kick(at(t,0)); kick(at(t,6),0.8); if(i%2) kick(at(t,10),0.7); snare(at(t,8),1.1);
      for(let k=0;k<16;k+=2) hat(at(t,k),k%4?0.5:0.8); if(i%4===0) clang(at(t,0),0.5);
      if(i>=4) leadLong(at(t,0),[31,32,31,29][i-4],BAR,0.9); },
    doomLead(t,i){ SECTIONS.doom(t,i); if(i<4) leadLong(at(t,0),[36,37,36,34][i],BAR,0.7); if(i%2===0) choir(t,CHOIR[(i/2)%4],BAR*2-0.2,0.6); },
    black(t,i){ const r=BLACK_ROOTS[i]; guitar(t,r,16,false,0.8); bass(t,r,16,0.9);
      tremolo(at(t,0),BLACK_MEL[i][0],BAR/2); tremolo(at(t,8),BLACK_MEL[i][1],BAR/2);
      if(i%2===0) choir(t,BLACK_CHORD(r),BAR*2-0.2,0.7); if(i===0||i===4) crash(t,1.1);
      for(let k=0;k<16;k++) kick(at(t,k),0.32); for(let k=4;k<16;k+=8) snare(at(t,k),0.8); for(let k=0;k<16;k+=2) hat(at(t,k),0.4); },
    machine(t,i){ const r=MACH_ROOTS[i];
      for(let k=0;k<16;k+=4) kick(at(t,k),0.95); snare(at(t,4),0.7); snare(at(t,12),0.7);
      clang(at(t,3),0.8,300); clang(at(t,11),0.6,i%2?420:240); piston(at(t,6),0.7); piston(at(t,14),0.5);
      for(let k=0;k<16;k++){ hat(at(t,k),k%4===2?0.9:0.35); arp(at(t,k),ARP[k]+r,0.8+(k%4===0?0.3:0)); bass(at(t,k),k%2?r+12:r,1,0.75,true); }
      if(i===3||i===7) glitch(at(t,14),1); if(i===7) guitar(at(t,12),1,4,false,0.9); },
    forge(t,i){ for(const [p,root,len,m] of FORGE){ guitar(at(t,p),root+(i>=4&&!m?-2*(i%2):0),len,!!m,0.95); if(!m) bass(at(t,p),root,len); }
      for(let k=0;k<16;k+=4) kick(at(t,k),1); kick(at(t,7),0.6); snare(at(t,4),0.9); snare(at(t,12),0.9);
      clang(at(t,2),0.7,320); clang(at(t,10),0.7,i%2?460:260); piston(at(t,14),0.6); for(let k=1;k<16;k+=2) hat(at(t,k),0.6);
      if(i%4===0) crash(t,0.8); if(i===3||i===7) glitch(at(t,15),0.8); if(i>=4) for(let k=0;k<16;k+=2) arp(at(t,k),ARP[k],0.45); },
    /* --- Event Horizon: space black metal --- */
    void(t,i){ const [r,m]=SPACE[i%8]; if(i===0) sub(t,-12,BAR*8+2,0.9);
      if(i%2===0) pad(t,tri(r+24,m),BAR*2-0.1,1,0.8);
      for(let k=0;k<4;k++) if(Math.random()<0.7) star(at(t,k*4+Math.floor(Math.random()*3)),STARS[Math.floor(Math.random()*STARS.length)],0.8);
      for(let k=0;k<16;k+=8) pulsar(at(t,k+3),0.6); if(i===7) for(let k=8;k<16;k++) tom(at(t,k),0.2+0.06*(k-8),-5+(k%3)); },
    nebula(t,i){ const [r,m]=SPACE[i%8]; tremChord(t,r,BAR,0.85); bass(t,r,16,0.8); pad(t,tri(r+24,m),BAR,0.9,1.3);
      tremolo(at(t,0),SPACE_MEL[i%8]+12,BAR,0.65); blast(t,0.9); if(i%4===0) crash(t,1.1);
      if(Math.random()<0.5) star(at(t,8),STARS[Math.floor(Math.random()*STARS.length)]+12,0.7); },
    drift(t,i){ const [r,m]=SPACE[i%8]; guitar(t,r,16,false,0.7); bass(t,r,16,0.8); if(i%2===0) pad(t,tri(r+24,m),BAR*2-0.1,1,1);
      kick(at(t,0),0.8); kick(at(t,10),0.5); snare(at(t,8),0.9); for(let k=0;k<16;k+=4) hat(at(t,k),0.5);
      leadLong(at(t,0),SPACE_MEL[i%8],BAR,0.8); for(let k=2;k<16;k+=4) star(at(t,k),STARS[(i+k)%8],0.5); },
    /* --- Selene's Silence: ambient black metal --- */
    forest(t,i){ const [r,m]=FOREST[i%4]; for(let k=0;k<8;k++) clean(at(t,k*2),pickNote(r,m,k),0.85);
      if(i%2===0) pad(t,tri(r+12,m),BAR*2-0.1,0.6,0.7); if(i===0||i===4) wind(t,BAR*4,0.9); if(i%4===0) sub(t,r-12,BAR*4,0.5); },
    swell(t,i){ const [r,m]=FOREST[i%4]; for(let k=0;k<8;k++) clean(at(t,k*2),pickNote(r,m,k),0.6);
      tremChord(t,r,BAR,0.25+0.06*i,m?3:4); pad(t,tri(r+24,m),BAR,0.7,1); tom(at(t,0),0.4+0.05*i,r); tom(at(t,8),0.3+0.05*i,r+3);
      if(i>=4) for(let k=0;k<16;k+=2) kick(at(t,k),0.12+0.03*(i-4)); if(i===7) crash(at(t,12),0.7); },
    storm(t,i){ const [r,m]=FOREST[i%4]; tremChord(t,r,BAR,0.9,m?3:4); bass(t,r,16,0.8); pad(t,tri(r+24,m),BAR,0.8,1.4);
      blast(t,0.85); if(i%4===0) crash(t,1); wail(at(t,0),SELENE_MEL[i%4]+12,BAR,0.75); if(i%2===0) wind(t,BAR*2,0.7); },
    /* --- Cold Quarters: depressive black metal --- */
    room(t,i){ const [r,m]=COLD[i%4], mot=COLD_PIANO[i%4]; hiss(t,BAR+0.05,1); piano(at(t,0),r+12,0.7);
      mot.forEach((nt,k)=>{ if(nt!=null) piano(at(t,k*2),nt,0.85); }); if(i%2===0) pad(t,tri(r+12,m),BAR*2-0.1,0.45,0.6); if(i%4===3) wind(at(t,4),BAR,0.5); },
    ache(t,i){ const [r,m]=COLD[i%4]; hiss(t,BAR+0.05,1.2); tremChord(t,r,BAR,0.8,m?3:4); bass(t,r,16,0.75);
      kick(at(t,0),0.7); snare(at(t,8),0.75); kick(at(t,10),0.4); for(let k=0;k<16;k+=4) hat(at(t,k),0.45);
      if(i>=2) wail(at(t,0),COLD_WAIL[i%4]+12*(i>=6?1:0),BAR,0.8);
      if(i>=4) COLD_PIANO[i%4].forEach((nt,k)=>{ if(nt!=null&&k%2===0) piano(at(t,k*2),nt+12,0.5); }); },
    /* --- Dead Satellite: dark ambient --- */
    orbit(t,i){ if(i%4===0){ sub(t,-12,BAR*4+1,0.8); pad(t,i%8===0?[12,15,19,24]:[13,17,20,25],BAR*4-0.1,0.9,0.6); }
      for(let k=0;k<16;k+=4) pulsar(at(t,k),0.7); if(i%2===1) radio(at(t,6),1.4,0.9);
      if(i%4===2) morse(at(t,2),['... --- ...','.-.. ..- -. .- .-.','-.. ..- ... -'][Math.floor(Math.random()*3)],1);
      if(Math.random()<0.6) star(at(t,Math.floor(Math.random()*14)),STARS[Math.floor(Math.random()*STARS.length)]-12,0.7);
      if(i===3||i===7) wind(t,BAR*1.5,0.6); if(i===6) bell(at(t,0),0,0.5); },
    /* --- Funeral Orbit: funeral doom --- */
    toll(t,i){ if(i===0) drone(t,BAR*4+2); bell(at(t,0),i%2?7:12,1); if(i%2===0) choir(t,[12,15,19],BAR*2-0.2,0.8); if(i===3) for(let k=8;k<16;k+=2) tom(at(t,k),0.3+0.05*k,-5); },
    procession(t,i){ const r=PROCESSION[i]; guitar(t,r,16,false,1); bass(t,r,16,1); if(i%2===0) choir(t,tri(r+12,r!==0&&r!==-5?0:1),BAR*2-0.2,0.7);
      kick(at(t,0),1,true); snare(at(t,8),1.1); for(let k=0;k<16;k+=4) hat(at(t,k),0.35); if(i%2===0) crash(t,0.9);
      leadLong(at(t,0),FUNERAL_MEL[i],BAR,0.85); if(i%4===0) bell(at(t,0),12,0.6); },
    /* --- Hollow Light: Starfall --- */
    fallIntro(t,i){ const r=BLACK_ROOTS[i]; if(i===0) sub(t,-12,BAR*8+2,0.8);
      if(i%2===0) pad(t,BLACK_CHORD(r).map(x=>x-12),BAR*2-0.1,0.9,0.7);
      for(let k=0;k<3;k++) if(Math.random()<0.75) star(at(t,k*5+Math.floor(Math.random()*4)),STARS[Math.floor(Math.random()*8)],0.7);
      if(i>=4) for(let k=0;k<16;k+=4) clean(at(t,k),STARFALL_MEL[i][k/4]-12,0.5);
      if(i===6) swellUp(at(t,0),BAR*2-0.1,0.8); if(i===7) for(let k=8;k<16;k++) tom(at(t,k),0.2+0.07*(k-8),-5+(k%2)*3); },
    blackStar(t,i){ const r=BLACK_ROOTS[i], mel=STARFALL_MEL[i]; guitar(t,r,16,false,0.8); bass(t,r,16,0.9);
      mel.forEach((nt,k)=>{ tremolo(at(t,k*4),nt,BAR/4,0.95); tremolo(at(t,k*4),dia(nt,2),BAR/4,0.55); });
      if(i%2===0) choir(t,BLACK_CHORD(r),BAR*2-0.2,0.7); if(i%4===0) crash(t,1);
      for(let k=0;k<16;k++) kick(at(t,k),0.32); for(let k=4;k<16;k+=8) snare(at(t,k),0.8); for(let k=0;k<16;k+=2) hat(at(t,k),0.4);
      for(let k=2;k<16;k+=4) if(Math.random()<0.6) star(at(t,k),STARS[(i*3+k)%8]+12,0.45); },
    blackStorm(t,i){ const r=BLACK_ROOTS[i]; tremChord(t,r,BAR,0.75,r===0?3:4); bass(t,r,16,0.9); pad(t,BLACK_CHORD(r),BAR,0.7,1.4);
      leadLong(at(t,0),STARFALL_MEL[i][0]+12,BAR/2,0.8); leadLong(at(t,8),STARFALL_MEL[i][2]+12,BAR/2,0.8);
      if(i%2===0) choir(t,BLACK_CHORD(r),BAR*2-0.2,0.9); blast(t,0.95); if(i%4===0) crash(t,1.2); if(i===7) crash(at(t,12),0.9); },
    /* --- Mare Tranquillitatis --- */
    shore(t,i){ const [r,m]=TIDE[i%8]; if(i===0) sub(t,-12,BAR*8+2,0.7);
      if(i%2===0) pad(t,tri(r+12,m),BAR*2-0.1,0.8,0.7); if(i%4===0) shimmer(t,tri(r+36,m),BAR*4-0.2,1);
      for(let k=0;k<8;k++) clean(at(t,k*2),r+SHORE_PICK[k]+(!m&&SHORE_PICK[k]===15?1:0),0.7);
      if(Math.random()<0.6) star(at(t,4+Math.floor(Math.random()*10)),STARS[Math.floor(Math.random()*8)],0.6);
      if(i===3) wind(t,BAR*3,0.5); if(i===7){ swellUp(at(t,0),BAR-0.05,0.9); for(let k=12;k<16;k++) tom(at(t,k),0.25+0.1*(k-12),r); } },
    tide(t,i,hi){ const [r,m]=TIDE[i%8], up=hi?12:0; guitar(t,r,16,false,0.8); bass(t,r,16,0.9);
      TIDE_MEL[i%8].forEach((nt,k)=>tremolo(at(t,k*4),nt+up,BAR/4,0.9));
      if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.6); if(i%4===0) crash(t,1);
      for(let k=0;k<16;k++) kick(at(t,k),0.3); for(let k=4;k<16;k+=8) snare(at(t,k),0.8); for(let k=0;k<16;k+=2) hat(at(t,k),0.35);
      if(i%2===1) star(at(t,10),STARS[(i*2)%8]+(hi?12:0),0.5); },
    tideHigh(t,i){ SECTIONS.tide(t,i,true); pad(t,tri(TIDE[i%8][0]+24,TIDE[i%8][1]),BAR,0.5,1.2); },
    apogee(t,i){ const [r,m]=TIDE[i%8], mel=TIDE_MEL[i%8]; tremChord(t,r,BAR,0.8,m?3:4); bass(t,r,16,0.9); pad(t,tri(r+24,m),BAR,0.8,1.5);
      leadLong(at(t,0),mel[0]+12,BAR/2,0.85); leadLong(at(t,8),mel[2]+12,BAR/2,0.85); if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.85);
      blast(t,0.9); if(i%4===0) crash(t,1.1); if(i%4===0) shimmer(t,tri(r+36,m),BAR*4-0.2,0.8); },
    /* --- Cold Light of Distant Suns --- */
    pulse(t,i){ const [r,m]=SUNS[i%8]; if(i===0) sub(t,-12,BAR*8+2,0.8);
      for(let k=0;k<16;k++) arp(at(t,k),r+[12,19,24,19,15+(m?0:1),19,24,27][k%8],0.3+0.04*i);
      kick(at(t,0),0.6,true); if(i>=2) kick(at(t,8),0.5,true); for(let k=0;k<16;k+=8) pulsar(at(t,k+5),0.6);
      if(i%2===0) pad(t,tri(r+24,m),BAR*2-0.1,0.6,0.8); if(i>=4) for(let k=2;k<16;k+=4) hat(at(t,k),0.35);
      if(i===7){ swellUp(at(t,0),BAR-0.05,1); for(let k=8;k<16;k++) snare(at(t,k),0.2+0.08*(k-8)); } },
    distant(t,i){ const [r,m]=SUNS[i%8], riff=SUNS_RIFF[i%8]; riff.forEach((nt,k)=>tremRiff(at(t,k*2),nt,S16*2,0.95)); bass(t,r,16,0.9);
      if(i%2===0) pad(t,tri(r+24,m),BAR*2-0.1,0.6,1.2); blast(t,0.95); if(i%4===0) crash(t,1.1);
      if(i>=4) tremolo(at(t,0),riff[0]+12,BAR,0.5); },
    eclipse(t,i){ const [r,m]=SUNS[i%8]; guitar(t,r,16,false,0.85); bass(t,r,16,0.9); if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.8);
      kick(at(t,0),1,true); snare(at(t,8),1.1); if(i%2) kick(at(t,12),0.6,true); for(let k=0;k<16;k+=4) hat(at(t,k),0.4);
      wail(at(t,0),SUNS_RIFF[i%8][0]+12,BAR,0.8); if(i%2===0) shimmer(t,tri(r+36,m),BAR*2-0.1,0.8);
      for(let k=0;k<4;k++) if(Math.random()<0.5) star(at(t,k*4+2),STARS[Math.floor(Math.random()*8)]+2,0.5); if(i===7) crash(at(t,12),0.8); },
    aurora(t,i){ const [r,m]=AURORA[i%8]; tremChord(t,r,BAR,0.75,m?3:4); bass(t,r,16,0.9); pad(t,tri(r+24,m),BAR,0.9,1.6);
      leadLong(at(t,0),AURORA_MEL[i%8],BAR,0.9); tremolo(at(t,0),AURORA_MEL[i%8]+12,BAR,0.35); if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.9);
      blast(t,0.9); if(i%4===0){ crash(t,1.1); shimmer(t,tri(r+36,m),BAR*4-0.2,1); } if(i===7) for(let k=0;k<16;k+=2) star(at(t,k),STARS[k/2],0.6); },
    /* --- Perihelion --- */
    approach(t,i){ const [r,m]=PERI[i%8]; if(i%4===0) sub(t,r-12,BAR*4+1,0.7);
      for(let k=0;k<16;k++) arp(at(t,k),r+PERI_ARP[k]-(m?0:(PERI_ARP[k]%12===3?-1:0)),0.25+0.05*i);
      if(i%2===0) pad(t,tri(r+12,m),BAR*2-0.1,0.7,0.6+0.1*i); if(i>=4) heartbeat(at(t,0),0.7);
      if(i===7) swellUp(at(t,0),BAR-0.05,1); },
    orbitBlack(t,i){ const [r,m]=PERI[i%8], mel=PERI_MEL[i%8]; guitar(t,r,16,false,0.8); bass(t,r,16,0.9);
      tremolo(at(t,0),mel[0],BAR/2,0.9); tremolo(at(t,8),mel[1],BAR/2,0.9);
      for(let k=0;k<16;k+=2) arp(at(t,k),r+PERI_ARP[k]+12-(m?0:(PERI_ARP[k]%12===3?-1:0)),0.3);
      if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.6); if(i%4===0) crash(t,1);
      for(let k=0;k<16;k++) kick(at(t,k),0.3); for(let k=4;k<16;k+=8) snare(at(t,k),0.8); for(let k=0;k<16;k+=2) hat(at(t,k),0.35); },
    swing(t,i){ const [r,m]=PERI[i%8]; guitar(t,r,16,false,0.9); bass(t,r,16,1); pad(t,tri(r+24,m),BAR,0.6,1);
      kick(at(t,0),1,true); snare(at(t,8),1.1); for(let k=0;k<16;k+=4) hat(at(t,k),0.4); if(i%2===0) crash(t,0.8);
      leadLong(at(t,0),PERI_MEL[i%8][0]+12,BAR,0.85); if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.7); if(i===3||i===7) for(let k=12;k<16;k++) tom(at(t,k),0.3+0.1*(k-12),r); },
    burn(t,i){ const [r,m]=PERI[i%8], mel=PERI_MEL[i%8]; tremChord(t,r,BAR,0.85,m?3:4); bass(t,r,16,0.95); pad(t,tri(r+24,m),BAR,0.8,1.6);
      tremolo(at(t,0),mel[0]+12,BAR/2,0.6); tremolo(at(t,8),mel[1]+12,BAR/2,0.6); leadLong(at(t,0),mel[0]+12,BAR,0.7);
      if(i%2===0) choir(t,tri(r+24,m),BAR*2-0.2,0.9); blast(t,1); if(i%2===0) crash(t,1.1); if(i===6) swellUp(at(t,0),BAR-0.05,0.8);
      if(i%4===0) shimmer(t,tri(r+36,m),BAR*4-0.2,1); },
    /* --- The Firmament Hums: raw atmospheric black metal --- */
    hollowHum(t,i){ if(i===0){ hum(t,BAR*4+1); hiss(t,BAR*4+0.1,1.5); fuzzRing(t,0,BAR*2+0.8,0.8); }
      if(i===2){ fuzzRing(t,-4,BAR*2,0.7); feedback(t,24,BAR*2-0.1,1); } if(i===3) for(let k=8;k<16;k+=2) tom(at(t,k),0.25+0.05*k,-2); },
    firm(t,i,o={}){ const riff=(o.b?FIRM_B:FIRM_A)[i%4]; hiss(t,BAR+0.05,1.2);
      riff.forEach((r,k)=>{ fuzzChord(at(t,k*4),r,BEAT,0.95); bass(at(t,k*4),r,4,0.85); });
      if(i>=(o.drumsIn||0)){ kick(at(t,0),0.85); kick(at(t,8),0.75); if(i%2) kick(at(t,10),0.55); snare(at(t,4),0.75); snare(at(t,12),0.75);
        for(let k=0;k<16;k+=2) hat(at(t,k),k%4?0.3:0.45); if(i%4===0) crash(t,0.7);
        if(i%16===15) for(let k=12;k<16;k++) tom(at(t,k),0.35+0.08*(k-12),[5,3,0,-2][k-12]); }
      if(o.keys){ const mel=o.b?FIRM_KEYS_B[i%4]:(o.high&&i%8>=4?FIRM_KEYS2:FIRM_KEYS)[i%4]; const len=BAR/mel.length;
        mel.forEach((nt,k)=>keys(at(t,k*16/mel.length),nt+(o.high?12:0),len,o.keys)); }
      if(o.voice && i%4===o.voice-1) rasp(at(t,Math.random()<0.5?0:2),BAR*(0.6+Math.random()*0.5),0.9); },
    firmIn(t,i){ SECTIONS.firm(t,i,{drumsIn:4}); },
    firmKeys(t,i){ SECTIONS.firm(t,i,{keys:0.8,voice:3}); },
    firmRise(t,i){ SECTIONS.firm(t,i,{b:true,keys:0.9,voice:2}); },
    firmHigh(t,i){ SECTIONS.firm(t,i,{keys:1,high:true}); if(i%4===0) pad(t,[12,15,19],BAR*4-0.2,0.7,0.8); },
    firmFade(t,i){ const r=FIRM_A[i%4][0]; hiss(t,BAR+0.05,1.4);
      if(i<4){ fuzzRing(t,r,BAR,0.75-0.12*i); bass(t,r,16,0.6-0.1*i); } FIRM_KEYS[i%4].forEach((nt,k)=>keys(at(t,k*8),nt,BAR/2,0.9-0.08*i));
      if(i===0) hum(t,BAR*8); if(i===4) feedback(t,24,BAR*3,0.7); },
    /* --- screen moods --- */
    brief(t,i){ if(i===0) drone(t,BAR*8+2); heartbeat(at(t,0)); heartbeat(at(t,8),0.8);
      if(i%4===0) choir(t,[12,15],BAR*4-0.3,0.5); if(Math.random()<0.6) radio(at(t,Math.floor(Math.random()*12)),0.4+Math.random()*1.2,1.2);
      if(i>=2) for(let k=0;k<16;k+=4) arp(at(t,k+2),ARP[(k+i*4)%16],0.3); if(i%4===3) clang(at(t,12),0.4,260); },
    requiem(t,i){ if(i===0) drone(t,BAR*8+2);
      if(i%4===0) choir(t,i%8===0?[12,15,19]:[13,17,20],BAR*4-0.3,0.85);
      if(i%2===0) bell(at(t,0),i%4===0?12:7,1); else bell(at(t,8),0,0.6);
      if(ui.zombie){ const half=(i%2)*8; for(let k=0;k<8;k++){ const nt=LULLABY[half+k]; if(nt!=null) musicBox(at(t,k*2),nt,0.9); } if(i%4===3) breath(at(t,4),BAR*0.7); } }
  };

  /* The tracks. plan(cycle) returns the sections to play, as [name, bars]. */
  const flip=a=>Math.random()<0.5?a:a.slice().reverse();
  const TRACKS=[
    { id:'hollow',  title:'Hollow Light', style:'Doom · black · industrial', bpm:72,
      desc:'The original. Ruins, doom, black and machine in four movements, in a different order every time.',
      plan:c=>[[ 'ruins',c?4:8],['doom',8],...flip([['black',8],['machine',8]]),...(Math.random()<0.4?[['doom',8]]:[])] },
    { id:'drowned', title:'Hollow Light: Drowned', style:'Variant · funeral doom', bpm:60, tr:-2, rev:1.5, gtrRev:1.8,
      desc:'Slower, a whole tone lower and much deeper in the hall. The machine is gone; the lead sings over the riff.',
      plan:c=>[['ruins',8],['doom',8],['doomLead',8],['black',8]] },
    { id:'iron',    title:'Iron Psalm', style:'Variant · industrial metal', bpm:84,
      desc:'The machine side of Hollow Light: anvils, pistons and palm-muted chugs with the Eb that hurts.',
      plan:c=>[['forge',8],['machine',8],['forge',8],['doom',8]] },
    { id:'horizon', title:'Event Horizon', style:'Space black metal', bpm:68, rev:1.4,
      desc:'Synth nebulae, a wall of tremolo guitar and blast beats far away, as if heard from the other side of the Moon.',
      plan:c=>[['void',8],['nebula',8],['drift',8],['nebula',8]] },
    { id:'selene',  title:"Selene's Silence", style:'Ambient black metal', bpm:60, tr:2, rev:1.3, gain:1.35,
      desc:'Clean guitar in the wind. A storm builds in the distance, breaks over you and fades back into silence.',
      plan:c=>[['forest',8],['swell',8],['storm',8],['forest',8]] },
    { id:'cold',    title:'Cold Quarters', style:'Depressive black metal', bpm:58, tr:7, lofi:true, rev:1.2, gain:1.6,
      desc:'Lo-fi, like a tape in an empty bunk room. A lonely piano motif, a howling lead, plodding drums.',
      plan:c=>[['room',8],['ache',8],['room',4],['ache',8]] },
    { id:'satellite', title:'Dead Satellite', style:'Dark ambient', bpm:50, rev:1.6,
      desc:'No drums. Pulsar ticks, Morse from nobody, a pad drifting in orbit.',
      plan:c=>[['orbit',8]] },
    { id:'orbit',   title:'Funeral Orbit', style:'Funeral doom', bpm:48, tr:-4, rev:1.5,
      desc:'A procession at 48 beats per minute under tolling bells. The heaviest thing on the Moon.',
      plan:c=>[['toll',4],['procession',8]] },
    { id:'starfall', title:'Hollow Light: Starfall', style:'Variant · space black metal', bpm:72, rev:1.35,
      desc:'The black movement of Hollow Light, grown into a whole song: stars falling over the progression, a melody in thirds and a storm of blast beats.',
      plan:c=>[['fallIntro',c?4:8],['black',8],['blackStar',8],['blackStorm',8],['blackStar',8]] },
    { id:'tranquility', title:'Mare Tranquillitatis', style:'Atmospheric space black metal', bpm:66, tr:-3, rev:1.45,
      desc:'A quiet shore of clean guitar and starlight, then a tide of tremolo melody that rises to its apogee and falls back.',
      plan:c=>[['shore',8],['tide',8],['tideHigh',8],['apogee',8],['shore',4]] },
    { id:'suns', title:'Cold Light of Distant Suns', style:'Space black metal', bpm:84, tr:2, rev:1.3,
      desc:'A pulsing arpeggiator, then tremolo-picked riffs at full speed. An eclipse in half time, and at the end an aurora in a major key.',
      plan:c=>[['pulse',c?4:8],['distant',8],['eclipse',8],['distant',8],['aurora',8]] },
    { id:'perihelion', title:'Perihelion', style:'Cosmic black metal', bpm:70, tr:-2, rev:1.4,
      desc:'An arpeggiator in orbit around a black metal riff, a slow swing past the sun, and the burn of the closest pass.',
      plan:c=>[['approach',8],['orbitBlack',8],['swing',8],['burn',8],['orbitBlack',8]] },
    { id:'firmament', title:'The Firmament Hums', style:'Raw atmospheric black metal', bpm:96, tr:2, lofi:true, fuzz:true, rev:1.25, gain:1.5,
      desc:'One buzzing fuzz riff, round and round until it hypnotises. An old organ rises under it, a voice rasps somewhere far away in the dark.',
      plan:c=>[['hollowHum',c?2:4],['firmIn',16],['firmKeys',16],['firmRise',8],['firmKeys',8],['firmHigh',16],['firmRise',8],['firmFade',8]] },
    { id:'brief',   title:'Briefing', style:'Screen · mission briefing', bpm:72, screen:true,
      desc:'A heartbeat, static on the radio and a sparse arpeggio. Plays while you read the briefing.', plan:c=>[['brief',8]] },
    { id:'requiem', title:'Cenotaph', style:'Screen · Cenotaph', bpm:72, screen:true,
      desc:'A funeral bell and the choir. In zombie mode a music box joins in, slightly out of tune.', plan:c=>[['requiem',8]] }
  ];
  const TRACK=Object.fromEntries(TRACKS.map(t=>[t.id,t]));
  const MENU_TRACKS=TRACKS.filter(t=>!t.screen);

  /* ---------- transport ---------- */
  function tick(){ if(!S) return; scheduleUntil(ac.currentTime+0.7);
    if(S && S.shuffleNext){ const nx=S.shuffleNext, o={shuffle:S.shuffle,auto:S.auto}; S.shuffleNext=null; start(nx,o); } }
  function scheduleUntil(limit){ setTempo(S.track);
    while(S.next < limit){
      if(!S.queue.length){
        if(S.shuffle && S.cycle>0){ const pool=MENU_TRACKS.filter(t=>t.id!==S.track.id); S.shuffleNext=pick(pool).id; return; }   // next track, crossfaded
        if(S.auto && S.cycle>0){ const i=MENU_TRACKS.findIndex(t=>t.id===S.track.id); S.shuffleNext=MENU_TRACKS[(i+1)%MENU_TRACKS.length].id; return; }   // autoplay: the next one in the list
        S.queue=S.track.plan(S.cycle).map(x=>x.slice()); S.cycle++; newPass(S.next,0); }
      const cur=S.queue[0]; try{ SECTIONS[cur[0]](S.next,S.bar); }catch(e){ console.error(e); }
      S.next+=BAR; S.bar++; if(S.bar>=cur[1]){ S.queue.shift(); S.bar=0; }
    } }
  function start(id,opt={}){ if(!ctx()) return; if(ac.state==='suspended') ac.resume();
    const trk=TRACK[id]||TRACK.hollow; if(S && S.track===trk && !!S.shuffle===!!opt.shuffle && !!S.auto===!!opt.auto && opt.from==null) return;
    if(S) stop(opt.from!=null?1.2:3);                                          // crossfade into a fresh session
    setTempo(trk); S=buildSession(trk); S.track=trk; S.shuffle=!!opt.shuffle; S.auto=!!opt.auto; S.queue=[]; S.bar=0; S.cycle=0; S.next=ac.currentTime+0.15;
    if(opt.from!=null && opt.plan){ S.queue=opt.plan.map(x=>x.slice()); S.cycle=opt.cycle||1; newPass(S.next,opt.from); S.queue.splice(0,opt.from); }   // jump to a section
    S.out.gain.setValueAtTime(0.0001,ac.currentTime); S.out.gain.exponentialRampToValueAtTime(level(),ac.currentTime+(opt.fast?1.5:4));
    clearInterval(timer); timer=setInterval(tick,60); tick(); refreshPanel(); }
  function stop(fade=1.6){ if(!S) return; const s=S; S=null; clearInterval(timer); timer=null;
    const now=ac.currentTime; s.out.gain.cancelScheduledValues(now); s.out.gain.setValueAtTime(Math.max(0.0001,s.out.gain.value),now); s.out.gain.exponentialRampToValueAtTime(0.0001,now+fade);
    setTimeout(()=>{ try{ s.out.disconnect(); }catch(e){} },fade*1000+4000); refreshPanel(); }
  let duckK=1;   /* the music sinks while the briefing is read over the intercom (BRIEF_VOICE, 22-squad-life.js) */
  function duck(on){ duckK=on?(typeof INTERCOM!=='undefined'?INTERCOM.musicDuck:0.35):1; if(S&&ac) S.out.gain.setTargetAtTime(level(),ac.currentTime,0.3); }
  const level=()=>Math.max(0.0001,vol*0.6*duckK*((S&&S.track&&S.track.gain)||1)*(scene==='game'?GAME_MUSIC_LEVEL:1));
  const MOODS={ menu:'menu', campaign:'menu', skirmish:'menu', manual:'menu', veterans:'menu', intel:'menu', trophies:'menu', brief:'brief', cenotaph:'requiem', end:'end', game:'game' };
  let scene='menu', armed=false;                 /* browsers only allow sound after the first click or key press */
  function sceneTrack(){ let m=MOODS[scene]; if(!m) return null; if(m==='end') m=(G&&G.over&&G.over.win===false)?'requiem':'menu'; if(m==='game'){ if(!gameOn) return null; m='menu'; }   /* victory: your menu music; defeat: the Cenotaph piece */
    if(m!=='menu') return m; if(shuffle) return S&&S.shuffle&&!S.track.screen?S.track.id:pick(MENU_TRACKS).id;
    if(autoplay) return S&&S.auto&&!S.track.screen?S.track.id:menuTrack; return menuTrack; }
  function applyScene(){ if(preview) return; const id=sceneTrack(); if(!id){ stop(1.2); return; } if(on&&armed){ start(id,{shuffle:!TRACK[id].screen&&shuffle, auto:!TRACK[id].screen&&autoplay}); if(S) S.out.gain.setTargetAtTime(level(),ac.currentTime,0.8); } }   /* same track, other scene: only the loudness changes */
  function setGameOn(v){ gameOn=!!v; store.set('hc-game-music',gameOn); if(gameOn&&!on){ on=true; store.set('hc-music',true); label(); } armed=true; if(scene==='game') applyScene(); gameLabel(); }
  function gameLabel(){ const b=document.getElementById('btn-gmusic'); if(b){ b.textContent=gameOn?'Music on':'Music off'; b.setAttribute('aria-pressed',gameOn); } }
  function setScene(name){ scene=name; if(!MOODS[name]){ preview=null; stop(name==null?1.2:2.5); closePanel(); return; } applyScene(); }
  function setOn(v){ on=!!v; store.set('hc-music',on); if(on){ armed=true; applyScene(); } else { preview=null; stop(0.8); } label(); }
  function setVol(v){ vol=clamp(+v,0,1); store.set('hc-music-vol',vol); if(S) S.out.gain.setTargetAtTime(level(),ac.currentTime,0.1); }
  function playPreview(id){ armed=true; if(!on){ on=true; store.set('hc-music',true); label(); } preview=id; start(id,{fast:true}); }
  function stopPreview(){ preview=null; if(S) stop(1); applyScene(); refreshPanel(); }
  function setMenuTrack(id){ menuTrack=id; store.set('hc-music-track',id); setShuffle(false,true); preview=null; if(S&&S.track.id===id&&MOODS[scene]==='menu'){ S.shuffle=false; refreshPanel(); return; } applyScene(); refreshPanel(); }
  function setShuffle(v,quiet){ shuffle=!!v; store.set('hc-music-shuffle',shuffle); if(shuffle&&autoplay){ autoplay=false; store.set('hc-music-auto',false); } shuffleLabel(); if(quiet) return; preview=null;
    if(S&&MOODS[scene]==='menu'&&!S.track.screen){ S.shuffle=shuffle; S.auto=autoplay; if(!shuffle&&!autoplay&&S.track.id!==menuTrack) applyScene(); } else applyScene(); refreshPanel(); }
  /* autoplay: when a track has played through once, the next one in the list follows (and after the last, the first again) */
  function setAutoplay(v){ autoplay=!!v; store.set('hc-music-auto',autoplay); if(autoplay&&shuffle){ shuffle=false; store.set('hc-music-shuffle',false); } shuffleLabel(); preview=null;
    if(S&&MOODS[scene]==='menu'&&!S.track.screen){ S.auto=autoplay; S.shuffle=shuffle; } else applyScene(); refreshPanel(); }
  function shuffleLabel(){ const b=document.getElementById('btn-shuffle'); if(b){ b.textContent=shuffle?'⤨ Shuffle on':'⤨ Shuffle off'; b.setAttribute('aria-pressed',shuffle); }
    const a=document.getElementById('btn-auto'); if(a){ a.textContent=autoplay?'▶▶ Autoplay on':'▶▶ Autoplay off'; a.setAttribute('aria-pressed',autoplay); }
    const c=document.getElementById('music-shuffle'); if(c) c.checked=shuffle; }

  /* ---------- timeline: one pass through a track's plan ---------- */
  const SECTION_NAME={ ruins:'Ruins', doom:'Doom', doomLead:'Doom', black:'Black', machine:'Machine', forge:'Forge', void:'Void', nebula:'Nebula', drift:'Drift',
    forest:'Forest', swell:'Swell', storm:'Storm', room:'Room', ache:'Ache', orbit:'Orbit', toll:'Toll', procession:'Procession', brief:'Briefing', requiem:'Requiem',
    fallIntro:'Starfall', blackStar:'Black stars', blackStorm:'Storm', shore:'Shore', tide:'Tide', tideHigh:'High tide', apogee:'Apogee',
    pulse:'Pulse', distant:'Distant suns', eclipse:'Eclipse', aurora:'Aurora', approach:'Approach', orbitBlack:'Orbit', swing:'Swing-by', burn:'Burn',
    hollowHum:'Hum', firmIn:'Riff', firmKeys:'Organ', firmRise:'Rise', firmHigh:'Firmament', firmFade:'Fade' };
  function newPass(at0,skip){ const parts=S.queue.map(([n,b])=>({n,b})); let pre=0; for(let k=0;k<skip;k++) pre+=parts[k].b;
    S.pass={ id:(S.pass?S.pass.id+1:1), parts, bars:parts.reduce((a,p)=>a+p.b,0), bar:BAR, start:at0-pre*BAR, plan:parts.map(p=>[p.n,p.b]), cycle:S.cycle }; }
  function passLen(trk){ setTempo(trk); const L=[]; for(let k=0;k<12;k++) L.push(trk.plan(0).reduce((a,p)=>a+p[1],0)*BAR); if(S) setTempo(S.track); return [Math.min(...L),Math.max(...L)]; }
  const mmss=x=>{ x=Math.max(0,Math.round(x)); return Math.floor(x/60)+':'+String(x%60).padStart(2,'0'); };
  function seek(k){ if(!S||!S.pass) return; const p=S.pass; start(S.track.id,{from:k,plan:p.plan,cycle:p.cycle,shuffle:S.shuffle,auto:S.auto,fast:true}); if(preview) preview=S.track.id; }

  /* ---------- the music player (fold-out panel) ---------- */
  const $id=x=>document.getElementById(x);
  function label(){ const b=$id('btn-music'); if(b){ b.textContent=on?'♪ Music on':'♪ Music off'; b.setAttribute('aria-pressed',on); } }
  function openPanel(open){ const p=$id('music-panel'), b=$id('btn-tracks'); if(!p) return; p.hidden=!open; b.setAttribute('aria-expanded',open); clearInterval(tlTimer); if(open) tlTimer=setInterval(()=>drawTimeline(false),250); if(open){ refreshPanel(); const f=p.querySelector('button'); if(f) f.focus({preventScroll:true}); } }
  function closePanel(){ openPanel(false); }
  function refreshPanel(){ const list=$id('music-list'); if(!list||$id('music-panel').hidden) return;
    const playing=S&&S.track.id;
    $id('music-now').innerHTML=playing?`<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span> ${S.track.title}${preview?' · preview':S.shuffle?' · shuffle':S.auto?' · autoplay':''}`:'Silent';
    list.innerHTML=TRACKS.map(t=>{ const isP=playing===t.id, isM=menuTrack===t.id;
      return `<li class="trk ${isP?'playing':''}"><button type="button" class="play" data-mplay="${t.id}" aria-label="${isP?'Stop':'Play'} ${t.title}">${isP?'■':'▶'}</button>
        <div class="ti"><b>${t.title}</b><span class="st">${t.style} · ${t.bpm} BPM · ${(()=>{ const [lo,hi]=passLen(t); return hi-lo>1?`${mmss(lo)}–${mmss(hi)}`:mmss(lo); })()}</span><span class="ds">${t.desc}</span></div>
        ${t.screen?'<span class="pin dim">screen</span>':`<button type="button" class="pin ${isM?'on':''}" data-mmenu="${t.id}" aria-pressed="${isM}" title="Play this on the menu screens">${isM?'★ Menu':'☆ Menu'}</button>`}</li>`; }).join('');
    shuffleLabel(); drawTimeline(true); }
  let tlPass=null, tlTimer=null;
  function drawTimeline(rebuild){ const el=$id('music-tl'); if(!el) return;
    if(!S||!S.pass){ el.hidden=true; tlPass=null; return; } el.hidden=false; const p=S.pass;
    if(rebuild||tlPass!==p.id+':'+S.track.id){ tlPass=p.id+':'+S.track.id; let acc=0;
      el.innerHTML=`<div class="tl-bar">${p.parts.map((x,k)=>{ const w=x.b/p.bars*100, l=acc/p.bars*100; acc+=x.b; return `<button type="button" class="tl-seg" data-mseek="${k}" style="left:${l}%;width:${w}%" title="Jump to ${SECTION_NAME[x.n]||x.n}"><span>${SECTION_NAME[x.n]||x.n}</span></button>`; }).join('')}<i class="tl-head" id="music-head"></i></div>
        <div class="tl-time"><span id="music-pos">0:00</span><span>${mmss(p.bars*p.bar)}</span></div>`; }
    const pos=clamp(ac.currentTime-p.start,0,p.bars*p.bar), f=pos/(p.bars*p.bar);
    const h=$id('music-head'); if(h) h.style.left=(f*100)+'%'; const t=$id('music-pos'); if(t) t.textContent=mmss(pos);
    let acc=0; el.querySelectorAll('.tl-seg').forEach((b,k)=>{ const x=p.parts[k]; b.classList.toggle('on',pos>=acc*p.bar&&pos<(acc+x.b)*p.bar); acc+=x.b; }); }
  function initUI(){ const r=$id('music-vol'); if(r){ r.value=Math.round(vol*100); r.addEventListener('input',()=>setVol(r.value/100)); }
    const b=$id('btn-music'); if(b) b.addEventListener('click',()=>setOn(!on)); label();
    const tb=$id('btn-tracks'); if(tb) tb.addEventListener('click',()=>openPanel($id('music-panel').hidden));
    const np=$id('music-np'); if(np) np.addEventListener('click',()=>openPanel(true));
    const sb=$id('btn-shuffle'); if(sb) sb.addEventListener('click',()=>setShuffle(!shuffle));
    const ab=$id('btn-auto'); if(ab) ab.addEventListener('click',()=>setAutoplay(!autoplay)); shuffleLabel();
    initBoot();
    const p=$id('music-panel'); if(!p) return;
    p.addEventListener('click',e=>{ const pl=e.target.closest('[data-mplay]'), mm=e.target.closest('[data-mmenu]');
      if(e.target.closest('#music-close')){ closePanel(); $id('btn-tracks').focus(); return; }
      if(pl){ const id=pl.dataset.mplay; if(S&&S.track.id===id) stopPreview(); else playPreview(id); const nb=p.querySelector(`[data-mplay="${id}"]`); if(nb) nb.focus({preventScroll:true}); return; }
      if(mm){ setMenuTrack(mm.dataset.mmenu); return; }
      const sk=e.target.closest('[data-mseek]'); if(sk){ seek(+sk.dataset.mseek); drawTimeline(true); return; } });
    $id('music-shuffle').addEventListener('change',e=>setShuffle(e.target.checked));
    p.addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); closePanel(); $id('btn-tracks').focus(); } }); }
  /* the now-playing chip next to the buttons: title, section and progress; it flashes when the track changes (shuffle) */
  let npTrack=null;
  function drawNowPlaying(){ const el=$id('music-np'); if(!el) return;
    if(!S||!S.pass||!ac){ el.hidden=true; npTrack=null; return; } el.hidden=false; const p=S.pass, pos=clamp(ac.currentTime-p.start,0,p.bars*p.bar);
    let acc=0, sec=p.parts[0]; for(const x of p.parts){ if(pos<(acc+x.b)*p.bar){ sec=x; break; } acc+=x.b; }
    if(npTrack!==S.track.id){ npTrack=S.track.id; el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
    el.innerHTML=`<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="nt"><b>${S.track.title}</b> <small>· ${SECTION_NAME[sec.n]||sec.n} · ${mmss(pos)} / ${mmss(p.bars*p.bar)}</small></span><span class="nbar"><i style="width:${pos/(p.bars*p.bar)*100}%"></i></span>`; }
  setInterval(drawNowPlaying,500);
  /* boot gate: the first screen waits for a click or key, so the music can start right away */
  function initBoot(){ const b=$id('boot'); if(!b) return;
    try{ const probe=ctx(); if(probe && probe.state==='running'){ armed=true; return; } }catch(e){}   // sound already allowed (e.g. an installed app): no gate needed
    if(!on) return; b.hidden=false; b.focus({preventScroll:true});
    const go=e=>{ if(e) e.preventDefault(); b.classList.add('out'); setTimeout(()=>{ b.hidden=true; },950); b.removeEventListener('click',go); b.removeEventListener('keydown',go);
      const f=document.querySelector('#s-menu .menu-btn'); if(f) f.focus({preventScroll:true}); };
    b.addEventListener('click',go); b.addEventListener('keydown',go); }
  const kick0=()=>{ armed=true; if(ac&&ac.state==='suspended') ac.resume(); if(on&&MOODS[scene]&&!S) applyScene(); };
  document.addEventListener('pointerdown',kick0,{capture:true}); document.addEventListener('keydown',kick0,{capture:true});
  /* test hook: render a track offline (for checking levels without speakers) */
  async function renderOffline(sec,id){ const keep={ac,noiseBuf,irBuf,S}, trk=TRACK[id]||TRACK.hollow;
    prep(new OfflineAudioContext(2,Math.ceil(44100*sec),44100)); setTempo(trk); S=buildSession(trk); S.track=trk; S.queue=[]; S.bar=0; S.cycle=0; S.next=0.05; S.out.gain.value=level();
    scheduleUntil(sec); const buf=await ac.startRendering(); ({ac,noiseBuf,irBuf,S}=keep); return buf; }
  return { get vol(){ return vol; }, renderOffline, duck, setScene, setGameOn, gameLabel, get gameOn(){ return gameOn; }, setOn, setVol, initUI, playPreview, stopPreview, setMenuTrack, tracks:TRACKS.map(t=>t.id),
    get on(){ return on; }, get playing(){ return !!S; }, get track(){ return S&&S.track.id; }, get mood(){ return S&&S.track.id; } };
})();
MUSIC.initUI(); MUSIC.setScene('menu');
{ const b=document.getElementById('btn-gmusic'); if(b) b.addEventListener('click',()=>{ MUSIC.setGameOn(!MUSIC.gameOn); if(typeof uiUsed==='function') uiUsed('gamemusic'); }); MUSIC.gameLabel(); }
