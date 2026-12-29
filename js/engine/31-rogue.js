'use strict';
/* ---------- 31. Rogue Strain: the Osprey crew goes AWOL ----------
   The third campaign (ROGUE_MISSIONS, js/content/rogue.js). You play the Osprey crew: seven named soldiers who carry their rank,
   their strains and their taint from mission to mission (hc-rogue). No base, no dropship.
   - DNA: Swarm the crew kills (not with fire) can leave a sample; walk over it. A hive killed without fire leaves several.
   - Splice (campaign screen, Rogue side): a sample strain gives a soldier a lasting ability (STRAINS) and taint.
   - Taint: double-edged. More damage (fever), the hunt passes him by, the creep heals him; but from 85 he has seizures and at 100
     he goes feral for a while: out of your control, then he collapses. A Medic with a stabilizer dose (J) brings it down.
   - The loyal Lunar Corps (faction 'loyal') hunts the crew: they fight the Mycelium and the crew alike.
   Tunables: ROGUE (js/content/rogue.js), also in the dev panel (tab Rogue). */
const ROGUE_KEY='hc-rogue';
const isRogue=()=>!!(G&&G.mission&&G.mission.rogue);
function freshCrew(c){ return { id:c.id, name:c.name, type:c.type, rank:c.rank, xp:c.xp, kills:0, missions:0, healed:0, repaired:0, sex:c.sex||undefined, capt:c.capt||undefined, strains:[], taint:c.taint||0 }; }   /* your own soldier starts at 25: the Matron's lair left something in him */
function loadRogue(){ const r=store.get(ROGUE_KEY,null)||{}; r.crew=Array.isArray(r.crew)?r.crew:[];
  for(const v of r.crew) if(v.id==='osp-haesaert'){ v.id='osp-kerckhoffs'; v.name='Kerckhoffs'; }   /* the Captain was Haesaert before Nov 2026: keep his strains and taint */
  for(const v of r.crew) if(v.id==='osp-braet') v.id='osp-self';   /* Braet's place went to your own soldier (Nov 2026): his rank, strains and taint carry over */
  for(const c of ROGUE_CREW) if(!r.crew.some(v=>v.id===c.id)) r.crew.push(freshCrew(c));
  r.crew=r.crew.filter(v=>ROGUE_CREW.some(c=>c.id===v.id)); for(const v of r.crew){ v.strains=v.strains||[]; v.taint=v.taint||0; }
  r.dna=r.dna||{}; r.flags=r.flags||{}; r.stab=r.stab||0; selfCrew(r); return r; }
/* your own soldier in the crew: his name and sex are the ones you enlisted with on the Lunar Corps side (fixed for good). Before you enlist, the place keeps the name Braet. */
function selfCrew(r){ const me=typeof selfOf==='function'&&ui.roster?selfOf():null, v=r.crew.find(x=>x.id==='osp-self'); if(!v) return;
  if(me){ v.name=me.name; v.sex=me.sex==='f'?'f':undefined; v.self=true; } else { v.name=crewDef('osp-self').name; v.sex=undefined; }
  v.type=SELF_TYPE; delete r.selfRole; }   /* always a Trooper, as in the Corps (Nov 2026; the role pick in the splice lab is gone) */
/* your own soldier in the jobs' lines: his name and his rank + name (Rogue Strain is a sequel to the Corps campaign: he came over from Squad Dust) */
const selfV=()=>rogueStore().crew.find(x=>x.id==='osp-self')||null;
const selfName=()=>(selfV()||{name:'Braet'}).name;
const selfRankName=()=>{ const v=selfV(); return v?`${RANKS[v.rank].name} ${v.name}`:'Private Braet'; };
/* #he / #He / #his / #His / #him in a crew text, for that crew member's sex */
const crewText=(v,t)=>String(t||'').replace(/#(He|he|His|his|him)\b/g,(m,f)=>{ const w=pron(v,f.toLowerCase()); return f[0]==='H'?w[0].toUpperCase()+w.slice(1):w; });
/* the Osprey crew on the Cenotaph: the Corps lists them as lost once it has found the wreck at Hollow Colony (Corps mission 4) */
function markOspreyLost(){ if(ui.progress.ospreyLost) return; ui.progress.ospreyLost=Date.now(); store.set('hc-progress',ui.progress); }
function ospreyOnStone(){ return !!ui.progress.ospreyLost||isDone('hollow-colony'); }
function rogueStore(){ if(!ui.rogue) ui.rogue=loadRogue(); else selfCrew(ui.rogue); return ui.rogue; }
function saveRogue(){ store.set(ROGUE_KEY,rogueStore()); }
function resetRogue(){ ui.rogue=null; try{ localStorage.removeItem(ROGUE_KEY); }catch(e){} rogueStore(); saveRogue(); }
/* the Rogue side opens once the whole Lunar Corps campaign is won on Normal or Hard (Easy does not count): only then is the Osprey story told */
const ROGUE_UNLOCK_DIFF='normal';
/* Nov 2026 the Corps campaign grew from 8 to 9 missions (Night Shift; Kill Order and The Matron's Seed were added and cut again). Whoever had already won the
   8 old ones on Normal or Hard keeps the Rogue campaign open; a new player only reaches the old missions through the new ones. */
const ROGUE_LEGACY=['dust-landing','hold-kappa','burn-the-brood','hollow-colony','blackout','dead-signal','brood-mother','high-ground'];
const wonFor=id=>{ const r=resultOf(id); return !!r&&DIFF_RANK[r.diff]>=DIFF_RANK[ROGUE_UNLOCK_DIFF]; };
function rogueUnlocked(){ if(typeof devUnlock!=='undefined'&&devUnlock) return true;   /* dev unlock (28-dev.js) */
  return MISSIONS.length>0&&(MISSIONS.every(m=>wonFor(m.id))||ROGUE_LEGACY.every(wonFor)); }
/* how far the Corps is on the way there, for the hint on the campaign screen */
function rogueUnlockCount(){ return MISSIONS.filter(m=>{ const r=resultOf(m.id); return r&&DIFF_RANK[r.diff]>=DIFF_RANK[ROGUE_UNLOCK_DIFF]; }).length; }
/* the Rogue side of the campaign screen before it opens: what it takes, and how far the Corps campaign is (in place of the splice lab) */
function buildRogueLock(el=$('#hero-card')){ const n=rogueUnlockCount(), N=MISSIONS.length, D=DIFFICULTY[ROGUE_UNLOCK_DIFF].label;
  el.innerHTML=`<div class="lbl">🔒 Playable after the Corps campaign</div>
    <p class="lede" style="margin:0">Win every Lunar Corps mission on ${D} or Hard and the Osprey crew answers. A mission won only on Easy does not count. The splice lab opens with the campaign, in the briefing of every job.</p>
    <div class="rlock-bar" title="${n} of ${N} Corps missions won on ${D} or Hard"><span style="width:${Math.round(n/Math.max(1,N)*100)}%"></span></div>
    <p class="rdim" style="margin:0;font-size:12px">Lunar Corps: ${n} / ${N} missions won on ${D} or Hard.</p>`; }
const crewDef=id=>ROGUE_CREW.find(c=>c.id===id)||{};
const crewTitle=v=>`${RANKS[v.rank].abbr} ${v.name}`;
const dnaTotal=d=>Object.values(d||{}).reduce((s,n)=>s+n,0);

/* ---- a mission starts: the crew from hc-rogue takes the field ---- */
function rogueDeploy(){
  const R=rogueStore(), st=G.mission.start, at=pt(st.crewAt||st.camera||'P'), list=R.crew.filter(v=>!(st.crewOnly&&!st.crewOnly.includes(v.id)));
  G.rogue={ dna:{}, stab:R.stab+ROGUE.stab.start+(G.mission.stab||0)+(R.flags.formula?ROGUE.stab.formula:0), feral:0, harvested:0, burnt:0, ending:null, out:[], exitOpen:false, veilBroken:0 };   /* formula: Maas's formula (Needle and Thread), Devreese brews a dose before every job */
  const spots=freeTilesNear(at.x,at.y,list.length);
  list.forEach((v,i)=>{ const s=spots[i]||at, u=makeUnit(v.type,'corps',(s.x+.5)*TILE+rand(-4,4),(s.y+.5)*TILE+rand(-4,4));
    u.vet={ ...v, strains:[...(v.strains||[])], taint:v.taint||0 }; delete u.vet.fallen; u.crew=true; u.sprite='crew_'+v.type; u.home={x:u.x,y:u.y}; applyRank(u); u.hp=u.maxHp; G.deployedIds.add(v.id); });
  if(G.usedNames) for(const v of list) G.usedNames.add(v.name);
}
/* strains on top of the rank bonuses (called from applyRank, so a promotion keeps them) */
function rogueStrainApply(u){ const s=u.vet.strains||[];
  u.sightAdd=0; u.nightEyes=false; u.knit=0; u.scent=false; u.acidRounds=false; if(u.chitin){ u.armor=undefined; u.chitin=false; }
  if(s.includes('crawler')){ u.sightAdd=2; u.nightEyes=true; u.speedMul*=1.05; }
  if(s.includes('drone')) u.speedMul*=1.15;
  if(s.includes('spitter')){ u.dmgMul*=1.15; u.acidRounds=true; }
  if(s.includes('brute')){ u.armor=(u.def.armor||0)+0.2; u.chitin=true; const f=u.hp/u.maxHp; u.maxHp*=1.15; u.hp=u.maxHp*f; }
  if(s.includes('husk')) u.knit=2.5;
  if(s.includes('hive')) u.scent=true;
  if(u.feral) u.speedMul*=1.3; }
/* fever: taint makes him hit harder (fire() multiplies by this) */
function feverOf(u){ return u&&u.crew&&u.vet&&u.vet.taint>0 ? 1+u.vet.taint*ROGUE.taint.fever : 1; }
/* the Mycelium smells one of its own: the hunt passes him by (taint ≥ scent, or the Hive strain) */
function rogueHuntSkip(e){ return !!(e.crew&&e.vet&&(e.scent||e.vet.taint>=ROGUE.taint.scent)); }

/* ---- the crew's voice: their own lines (ROGUE_VOICE), and a tone that drops as the taint climbs ---- */
function crewVoicePool(u,kind){ const T=ROGUE.taint, t=u.vet.taint||0;
  if(u.feral>0) return ROGUE_VOICE.feral;
  if(t>=T.seizure&&kind!=='down'&&kind!=='seizure'&&kind!=='feral'&&Math.random()<ROGUE_VOICE_TONE.taintChance) return ROGUE_VOICE.taint;
  return ROGUE_VOICE[kind]||null; }
function crewTone(u,urgent){ const V=ROGUE_VOICE_TONE, h=nameHash(u.vet.name), f=u.vet.sex==='f', k=Math.min(1,(u.vet.taint||0)/100);
  if(u.feral>0) return { pitch:V.feralPitch, rate:V.feralRate };
  const base=(f?V.pitchF:V.pitch)+(h%4)*0.03;
  return { pitch:Math.max(0.1,base*(1-V.drop*k)), rate:Math.max(0.5,V.rate*(1-V.rateDrop*k)+(urgent?0.15:0)) }; }
/* ---- the mission is won: what the crew carries home ---- */
function rogueSettle(){
  const R=rogueStore(), T=ROGUE.taint, alive=new Map(), FV=G.fallenVets||{}, res={ back:[], dna:{...G.rogue.dna}, promoted:[], taint:[] };
  for(const u of G.ents) if(!u.dead&&u.kind==='unit'&&u.crew) alive.set(u.vet.id,u);
  for(const o of G.rogue.out||[]) alive.set(o.id,{ vet:o });   /* went down the shaft: home, alive */
  for(const v of R.crew){ if(!G.deployedIds.has(v.id)) continue; const u=alive.get(v.id), n=u?u.vet:FV[v.id]; if(!n) continue;
    const r0=v.rank; v.xp=n.xp; v.rank=Math.max(v.rank,n.rank||0); v.kills=n.kills||0; v.healed=n.healed||0; v.repaired=n.repaired||0; v.missions=(v.missions||0)+1;
    if(v.rank>r0) res.promoted.push({ name:v.name, rank:v.rank });
    const was=Math.round(n.taint||0);
    if(u) v.taint=Math.max(0,was-T.rest);
    else { v.taint=Math.min(T.feral-5,was+T.fallen); res.back.push(v.name); }   /* the strain stitched him back together */
    res.taint.push({ name:v.name, from:was, to:v.taint, back:!u }); }
  for(const [k,n] of Object.entries(G.rogue.dna)) R.dna[k]=(R.dna[k]||0)+n;
  R.stab=Math.max(0,G.rogue.stab);
  if(G.rogue.feral>0) R.flags.feral=true;
  if(G.rogue.formula&&!R.flags.formula){ R.flags.formula=true; res.formula=true; }
  if(G.mission.veil&&!G.rogue.veilBroken) R.flags.wolf=true;   /* Among Them won without a veil ever breaking */
  if(G.rogue.ending){ R.ending=G.rogue.ending; if(G.rogue.ending==='ascend') for(const v of R.crew) if(!v.strains.includes('mother')) v.strains.push('mother'); }
  saveRogue(); G.rogueResult=res; G.rogueWon=checkRogueTrophies(); }
/* ---- trophies of the Rogue campaign (a row on the Trophy wall) ---- */
/* the end screen's lines for trophies just won: the difficulty trophies (often won together at the end of the campaign) share one sentence */
function rogueWonLines(ids){ const ts=ids.map(id=>ROGUE_TROPHIES.find(x=>x.id===id)).filter(Boolean), story=ts.filter(t=>!t.diff), diff=ts.filter(t=>t.diff);
  const and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  const out=story.map(t=>`${t.name}: ${t.what.toLowerCase()}. It hangs on the Trophy wall.`);
  if(diff.length) out.push(`${and(diff.map(t=>t.name))}: win every Rogue Strain mission on ${and(diff.map(t=>DIFFICULTY[t.diff].label))}. ${diff.length>1?'They hang':'It hangs'} on the Trophy wall.`);
  return out; }
/* Rogue missions won on difficulty k or harder (the best win per mission is in hc-progress) */
function rogueDiffCount(k){ return ROGUE_MISSIONS.filter(m=>{ const r=resultOf(m.id); return r&&DIFF_RANK[r.diff]>=DIFF_RANK[k]; }).length; }
function rogueTrophyHave(id){ const t=ROGUE_TROPHIES.find(x=>x.id===id); if(t&&t.diff) return ROGUE_MISSIONS.length>0&&rogueDiffCount(t.diff)>=ROGUE_MISSIONS.length;
  const R=rogueStore(), all=ROGUE_MISSIONS.length&&ROGUE_MISSIONS.every(m=>isDone(m.id));
  if(id==='rogue:ascend') return R.ending==='ascend';
  if(id==='rogue:full') return R.crew.some(v=>STRAIN_ORDER.every(k=>v.strains.includes(k))); if(id==='rogue:cold') return all&&!R.flags.feral; if(id==='rogue:wolf') return !!R.flags.wolf; return false; }
function checkRogueTrophies(){ const T=trophies(), won=[]; for(const t of ROGUE_TROPHIES){ if(!T[t.id]&&rogueTrophyHave(t.id)){ T[t.id]={ at:Date.now() }; won.push(t.id); } }
  if(won.length) store.set('hc-trophies',T); return won; }

/* ---- splicing (campaign screen) ---- */
const SPLICE_MAX=95;   /* Devreese will not push anyone past this much taint */
function canSplice(v,k){ const R=rogueStore(), S=STRAINS[k]; if(!S||v.strains.includes(k)) return 'He already carries it.';
  if((R.dna[k]||0)<S.cost) return `Needs ${S.cost} ${S.from} samples.`; if(v.taint+S.taint>SPLICE_MAX) return `Too much taint: ${v.name} cannot take another strain yet.`; return null; }
function splice(id,k){ const R=rogueStore(), v=R.crew.find(x=>x.id===id); if(!v) return 'Nobody to splice.'; const err=canSplice(v,k); if(err) return err;
  const S=STRAINS[k]; R.dna[k]-=S.cost; v.strains.push(k); v.taint=Math.min(SPLICE_MAX,v.taint+S.taint); saveRogue(); checkRogueTrophies(); return null; }
function stabilizeCrew(id){ const R=rogueStore(), v=R.crew.find(x=>x.id===id); if(!v) return 'Nobody.'; if(R.stab<1) return 'No stabilizer left.'; if(v.taint<1) return `${v.name} is clean.`;
  R.stab--; v.taint=Math.max(0,v.taint-ROGUE.stab.amount); saveRogue(); return null; }

/* ---- during a mission ---- */
/* the loyal Corps' field mortar (BUILDINGS.mortar; Needle and Thread): while a loyal Engineer stands within crewR tiles of it, it lobs a shell
   every `every` seconds at the thickest group of the crew (or anyone hostile to the loyal Corps) that a loyal soldier or gun can see,
   between `min` and `range` tiles away. With no Engineer at it, a loyal Trooper standing there loads it too, `slow` times slower. The shell is a grenade shot (15-main-update.js: same blast, a soldier takes PERKS.trooper.vsSoldier of it)
   that hangs `flight` seconds in the air: its red ring on the ground is the warning. Kill the Engineer or blow up the mortar to silence it. */
/* LOYAL_MORTAR (its numbers) lives in js/content/rogue.js, so the dev panel sees it */
function loyalMortarTick(dt){ const M=LOYAL_MORTAR;
  for(const b of G.ents){ if(b.dead||b.type!=='mortar'||b.faction!=='loyal'||!b.built) continue;
    const near=u=>!u.dead&&!u.downed&&!u.hidden&&u.kind==='unit'&&u.faction==='loyal'&&Math.hypot(u.x-b.x,u.y-b.y)<M.crewR*TILE;
    const eng=G.ents.find(u=>near(u)&&u.def.builder), man=eng||G.ents.find(u=>near(u)&&u.type==='trooper');   /* an Engineer, or else a Trooper (slower: M.slow) */
    b.manned=!!man; b.slowMan=!!man&&!eng; if(!man){ b.fireAt=Math.max(b.fireAt||0,G.time+M.first); continue; }   /* nobody at it: a few seconds to get it going again once someone is */
    if(b.fireAt==null) b.fireAt=G.time+M.first; if(G.time<b.fireAt) continue;
    const foes=G.ents.filter(e=>!e.dead&&!e.downed&&!e.hidden&&!e.aboard&&!e.invuln&&e.kind==='unit'&&hostile('loyal',e.faction)&&e.faction!=='wild'&&loyalSees(e));
    let best=null, bn=0; for(const e of foes){ const d=Math.hypot(e.x-b.x,e.y-b.y); if(d>M.range*TILE||d<M.min*TILE) continue;
      const n=foes.filter(o=>Math.hypot(o.x-e.x,o.y-e.y)<M.radius*TILE).length+(e.crew?0.5:0); if(n>bn){ bn=n; best=e; } }
    if(!best){ b.fireAt=G.time+1; continue; }
    const grp=foes.filter(o=>Math.hypot(o.x-best.x,o.y-best.y)<M.radius*TILE), tx=grp.reduce((a,o)=>a+o.x,0)/grp.length, ty=grp.reduce((a,o)=>a+o.y,0)/grp.length;   /* the middle of the group */
    G.shots.push({k:'grenade',shell:true,sx:b.x,sy:b.y-12,tx,ty,t:0,dur:M.flight,src:b,dmg:M.damage,splash:M.radius*TILE,faction:'loyal'});
    b.fireAt=G.time+M.every*(b.slowMan?M.slow:1); b.angle=Math.atan2(ty-b.y,tx-b.x); b.recoil=0.3; SFX.play('mortar',b.x,b.y); SFX.play('shell',tx,ty);
    G.fx.push({k:'flash',x:b.x+Math.cos(b.angle)*8,y:b.y-14,t:0.12,max:0.12}); for(let i=0;i<6;i++) G.fx.push({k:'dust',x:b.x+rand(-6,6),y:b.y-10,vx:rand(-20,20),vy:rand(-50,-20),t:0.8,max:0.8,col:'#9a9a9a'});
    if(Math.random()<0.6) bark(man,'grenade'); } }
/* does any loyal soldier or gun see e (within its sight, no rock in the way)? */
function loyalSees(e){ return G.ents.some(o=>!o.dead&&!o.downed&&!o.hidden&&o.faction==='loyal'&&o.def&&o.def.sight>0&&(o.kind==='unit'||o.built)&&Math.hypot(o.x-e.x,o.y-e.y)<o.def.sight*TILE&&!fireBlocked(o,e)); }
function rogueTick(dt){ loyalMortarTick(dt); if(!isRogue()||!G.rogue) return; const T=ROGUE.taint;
  G.rogueAcidT=(G.rogueAcidT||0)-dt; const acidTick=G.rogueAcidT<=0; if(acidTick) G.rogueAcidT=0.25;
  for(const u of G.ents){ if(u.dead||u.kind!=='unit') continue;
    if(u.rogueAcid>0&&acidTick){ u.rogueAcid-=0.25; const fl=u.flash; damage(u,2*0.25*4,u.acidBy&&!u.acidBy.dead?u.acidBy:{faction:'corps',dead:true,def:{}}); u.flash=fl;
      if(!u.dead&&Math.random()<0.5&&animOnScreen(u.x,u.y)) G.fx.push({k:'spark',x:u.x+rand(-5,5),y:u.y-rand(4,14),vx:rand(-10,10),vy:rand(-30,-10),t:0.4,max:0.4,col:'#a6ff4a'}); }
    if(!u.crew||u.dead||!u.vet) continue; const v=u.vet;
    if(veilOn()) veilTick(u);
    if(u.sorryAt&&G.time>u.sorryAt&&!(u.feral>0)&&!u.downed){ u.sorryAt=null; G.barkNext=0; bark(u,'sorry'); }   /* back to his senses */
    if(u.feral>0){ u.feral-=dt; if(u.feral<=0) endFeral(u,false); continue; }
    if(u.downed) continue;
    if(creepAt(u.x,u.y)>0.3){ v.taint=Math.min(T.feral,v.taint+T.creep*dt); if(v.taint>=T.mend&&u.hp<u.maxHp) u.hp=Math.min(u.maxHp,u.hp+T.mendRate*dt); }
    if(u.knit&&u.hp<u.maxHp&&G.time-(u.hitAt??-99)>4) u.hp=Math.min(u.maxHp,u.hp+u.knit*dt);
    if(v.taint>=T.seizure){ u.seizeT=(u.seizeT??rand(T.seizureEvery,T.seizureEvery2)*0.5)-dt;
      if(u.seizeT<=0){ u.seizeT=rand(T.seizureEvery,T.seizureEvery2); u.stunT=T.seizureTime; u.target=null; G.fx.push({k:'text',x:u.x,y:u.y-30,t:1.2,max:1.2,txt:'SEIZURE',col:'#9dff6a'});
        G.barkNext=0; bark(u,'seizure');
        if(!G.saidSeize){ G.saidSeize=true; sayOnce('seize','Devreese',`${v.name} is seizing! Too much strain in the blood. A stabilizer dose brings it down: select me and press J.`,'crew'); } } }
    else u.seizeT=null;
    if(v.taint>=T.warn&&!u.taintWarned) taintWarning(u);
    if(v.taint>=T.feral) goFeral(u); }
  /* samples: walk over them; they rot away after a while */
  for(const c of G.ents){ if(c.dead||!c.rogue||c.heart) continue; c.t-=dt; if(c.t<=0){ c.dead=true; continue; }   /* c.heart: the Matron's Seed (job 8), the mission decides */
    const u=G.ents.find(e=>e.kind==='unit'&&!e.dead&&!e.downed&&e.crew&&!e.feral&&dist(e,c)<e.r+12); if(!u) continue; c.dead=true;
    if(c.dna){ G.rogue.dna[c.dna]=(G.rogue.dna[c.dna]||0)+1; SFX.play('pickup'); G.fx.push({k:'text',x:c.x,y:c.y-10,t:1.2,max:1.2,txt:`+1 ${STRAINS[c.dna].from} DNA`,col:'#9dff6a'});
      if(!G.saidDna){ G.saidDna=true; sayOnce('dna','Devreese','Got it, a clean sample. Keep them coming: every strain I can bottle, I can put into one of us between jobs.','crew'); } }
    if(c.stab){ G.rogue.stab+=c.stab; SFX.play('pickup'); G.fx.push({k:'text',x:c.x,y:c.y-10,t:1.2,max:1.2,txt:`+${c.stab} stabilizer`,col:'#7fdfff'}); }
    if(c.loot){ G.salvage+=c.loot; SFX.play('pickup'); G.fx.push({k:'text',x:c.x,y:c.y-10,t:1.2,max:1.2,txt:'+'+c.loot,col:'#ffb347'}); G.stats.crates++; } }
  exitTick(); loyalAI(dt); lullTick(); }
function goFeral(u){ const T=ROGUE.taint; if(u.feral>0) return; if(veilOn()&&veiled(u)) G.rogue.veilBroken++; u.feral=T.feralTime; G.rogue.feral++; u.order=null; u.path=null; u.target=null; u.stance=null;
  u.feralForm=u.formation||null; u.feralSlot=u.slot||null; u.feralSeq=u.formSeq; u.formation=null; u.slot=null;   /* he keeps his place; he takes it again afterwards */
  if(G.sel.includes(u)){ G.sel=G.sel.filter(x=>x!==u); G.selDirty=true; }
  applyRank(u); G.barkNext=0; bark(u,'feral'); SFX.play('huskroar',u.x,u.y); G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.6,max:1.6,txt:'FERAL',col:'#ff5a4f'}); G.pings.push({x:u.x,y:u.y,t:0,col:'#ff5a4f'});
  say(u.vet.type==='medic'?'Capt. Kerckhoffs':'Devreese',`${u.vet.name} has gone feral! Stay clear of ${pron(u.vet,'him')}, it passes. Or get a stabilizer into ${pron(u.vet,'him')}.`,'crew alert'); }
function endFeral(u,dosed){ const T=ROGUE.taint; u.feral=0; applyRank(u); u.target=null; u.order=null;
  if(!dosed){ u.stunT=T.collapse; u.vet.taint=T.after; G.fx.push({k:'text',x:u.x,y:u.y-30,t:1.4,max:1.4,txt:'COLLAPSES',col:'#9dff6a'}); }
  else u.stunT=0.8;
  u.home={x:u.x,y:u.y}; G.selDirty=true; backToSquad(u); u.sorryAt=G.time+u.stunT+0.6; }
/* after a feral fit he goes back to his squad: his old place in the formation if it still exists, else to the nearest of the crew */
function backToSquad(u){ const f=u.feralForm; u.feralForm=null;
  if(f&&G.ents.some(e=>e!==u&&!e.dead&&!e.downed&&e.kind==='unit'&&e.formation===f)){ u.formation=f; u.slot=u.feralSlot; u.formSeq=u.feralSeq; backInFormation(u); if(rejoinFormation(u)) return; }
  u.formation=null; u.slot=null;
  const m=nearestOf(u,e=>e!==u&&e.kind==='unit'&&e.crew&&!e.dead&&!e.downed&&!(e.feral>0)); if(!m||dist(u,m)<2*TILE) return;
  const p=freeTilesNear(Math.floor(m.x/TILE),Math.floor(m.y/TILE),4).find(t=>!G.ents.some(e=>e.kind==='unit'&&!e.dead&&e!==u&&Math.floor(e.x/TILE)===t.x&&Math.floor(e.y/TILE)===t.y))||{x:Math.floor(m.x/TILE),y:Math.floor(m.y/TILE)};
  u.order={type:'move',x:(p.x+.5)*TILE,y:(p.y+.5)*TILE}; setPath(u,u.order.x,u.order.y); }

/* ---- the way out: a mine shaft (start.shafts entry exit:true). Once the job opens it (g.openExit), whoever of the crew walks
   into it is safe; right-click it to send the selection in. The job is won when nobody is left standing on the field. ---- */
const exits=()=>G.ents.filter(e=>!e.dead&&e.exit);
/* the tile in front of the shaft (it sits half in the wall) */
function exitSpot(s){ if(s.spot) return s.spot; const c={x:Math.floor(s.x/TILE),y:Math.floor(s.y/TILE)}, f=freeTilesNear(c.x,c.y,1)[0]||c; return s.spot={x:(f.x+.5)*TILE,y:(f.y+.5)*TILE}; }
function exitAt(wx,wy){ if(!isRogue()) return null; return exits().find(s=>Math.hypot(s.x-wx,s.y-wy)<1.6*TILE||Math.hypot(exitSpot(s).x-wx,exitSpot(s).y-wy)<0.8*TILE)||null; }
function exitOrder(units,s){ const p=exitSpot(s); leaveFormation(units); moveGroup(units,p.x,p.y,'move'); SFX.play('ack'); G.pings.push({x:p.x,y:p.y,t:2.4,col:'#e2556b'});
  if(!G.rogue.exitOpen) toast('Not yet: the job is not done.'); }
function exitTick(){ if(!G.rogue.exitOpen) return;
  for(const s of exits()){ const p=exitSpot(s);
    for(const u of G.ents){ if(u.dead||u.kind!=='unit'||!u.crew||u.downed||u.feral>0) continue;
      if(Math.hypot(u.x-p.x,u.y-p.y)>1.3*TILE&&Math.hypot(u.x-s.x,u.y-s.y)>1.7*TILE) continue;
      u.dead=true; G.rogue.out.push({ ...u.vet, strains:[...(u.vet.strains||[])] }); if(G.sel.includes(u)){ G.sel=G.sel.filter(x=>x!==u); G.selDirty=true; }
      dustPuff(u.x,u.y,8); SFX.play('ack'); G.fx.push({k:'text',x:u.x,y:u.y-24,t:1.2,max:1.2,txt:'INTO THE DARK',col:'#e2556b'}); } } }
/* a feral soldier runs at whatever is closest and hostile; nobody can give him orders */
function feralThink(u,dt){
  u.growlT=(u.growlT??rand(2,4))-dt; if(u.growlT<=0){ u.growlT=rand(3,6); bark(u,'feral'); }   /* he growls now and then */
  if(!u.target||!validTarget(u,u.target)||dist(u,u.target)>14*TILE){ u.feralScan=(u.feralScan||0)-dt;
    if(u.feralScan<=0){ u.feralScan=0.5; u.target=nearestOf(u,e=>e.kind==='unit'&&!e.dead&&!e.downed&&hostile(u.faction,e.faction)&&e.faction!=='wild'&&dist(u,e)<14*TILE&&!e.invuln); } }
  if(u.target){ engage(u,dt,false); return; }
  if(!u.path||u.pi>=u.path.length){ const a=rand(0,Math.PI*2), r=rand(2,4)*TILE, x=u.x+Math.cos(a)*r, y=u.y+Math.sin(a)*r; if(walkableP(x,y)) setPath(u,x,y); }
  stepMove(u,dt); }
/* a Medic of the crew with a dose: the most tainted one in reach (a feral one first) */
function stabTarget(m){ let best=null, bs=-1; for(const u of G.ents){ if(u.dead||u.kind!=='unit'||!u.crew||u.downed) continue; if(dist(m,u)>ROGUE.stab.reach*TILE) continue;
    const s=(u.feral>0?1000:0)+u.vet.taint; if(u.vet.taint>=5&&s>bs){ bs=s; best=u; } } return best; }
function rogueStabilize(){ const meds=myUnits().filter(u=>u.crew&&u.def.heal);
  if(!meds.length){ toast('Select a Medic of the crew.'); return; } if(!(G.rogue.stab>0)){ toast('No stabilizer left.'); return; }
  let t=null, by=null; for(const m of meds){ const x=stabTarget(m); if(x&&(!t||(x.feral>0)>(t.feral>0)||x.vet.taint>t.vet.taint)){ t=x; by=m; } }
  if(!t){ toast(`Nobody within ${ROGUE.stab.reach} tiles needs a dose.`); return; }
  G.rogue.stab--; t.vet.taint=Math.max(0,t.vet.taint-ROGUE.stab.amount); if(t.feral>0) endFeral(t,true); t.seizeT=null; uiUsed('stab');
  SFX.play('heal',t.x,t.y); G.fx.push({k:'text',x:t.x,y:t.y-30,t:1.4,max:1.4,txt:'STABILIZED',col:'#7fdfff'}); for(let i=0;i<10;i++) G.fx.push({k:'spark',x:t.x+rand(-6,6),y:t.y-rand(4,18),vx:rand(-20,20),vy:rand(-50,-10),t:0.6,max:0.6,col:'#7fdfff'});
  by.face=t.x>=by.x?1:-1; G.barkNext=0; bark(by,'stab'); G.selDirty=true; }

/* ---- kills: samples, harvests and the loyal Corps ---- */
const burntBy=(e,src)=>!!((src&&src.def&&src.def.attack==='flame')||e.burnT>0||(src&&src.dead&&!src.def));
function dropSample(x,y,dna,spread){ let px=x, py=y;
  for(let k=0;k<12;k++){ const a=rand(0,Math.PI*2), r=spread?rand(0.4,spread)*TILE:k*3; px=x+Math.cos(a)*r; py=y+Math.sin(a)*r; if(walkableP(px,py)) break; px=null; }
  if(px==null){ const f=freeTilesNear(Math.floor(x/TILE),Math.floor(y/TILE),1)[0]; if(!f) return; px=(f.x+.5)*TILE; py=(f.y+.5)*TILE; }   /* never lost in the rock */
  G.ents.push({ id:NEXT_ID++, kind:'crate', rogue:true, dna, x:px, y:py, r:7, faction:'none', t:ROGUE.dna.life, seed:Math.random()*9 }); }
function rogueKill(e,src){ if(!isRogue()||!G.rogue) return;
  if(e.kind==='unit'&&e.faction==='loyal'&&src&&src.faction==='corps'&&src.vet&&!src.dead){ src.vet.kills++; gainXP(src,ROGUE.loyal.xp); G.stats.loyal=(G.stats.loyal||0)+1; }
  if(e.kind==='unit'&&e.crew){ const f=(G.fallenVets||{})[e.vet.id]; if(f) f.taint=e.vet.taint; if(e.feral>0) e.feral=0;
    const v=e.vet, doc=e.def.heal?'Capt. Kerckhoffs':'Devreese';
    if(!G.saidCrewDown){ G.saidCrewDown=true; setTimeout(()=>{ if(G&&!G.over) sayOnce('crewdown',doc,doc==='Devreese'?`We lost ${v.name}... no. Wait. The strain is still moving in ${pron(v,'him')}. Win this, and I can bring ${pron(v,'him')} back. ${pron(v,'He')} will not come back clean.`:`Devreese is down... but look at her hand, it is still twitching. The strain will not let her go. Win this and we carry her out.`,'crew'); },1500); }
    else say('Crew',`${crewTitle(v)} is down. Win the job and the strain brings ${pron(v,'him')} back, tainted.`,'alert');
    return; }
  const crewKill=src&&(src.crew||src.faction==='corps');   /* the crew, or something of theirs: a Sentry Gun they built, a round from a crew member who has since fallen */
  if(e.kind==='building'&&e.type==='hive'){ if(!crewKill) return;
    if(burntBy(e,src)){ G.rogue.burnt++; G.fx.push({k:'text',x:e.x,y:e.y-40,t:1.6,max:1.6,txt:'BURNT · NO SAMPLES',col:'#ff9a3c'});
      if(!G.saidBurnt){ G.saidBurnt=true; sayOnce('burnt','Devreese','Mortier! You cooked it. There is nothing left in there I can use. Kill them with lead if you want samples.','crew'); } return; }
    G.rogue.harvested++; for(let i=0;i<ROGUE.dna.hive;i++) dropSample(e.x,e.y+TILE,'hive',2.4); G.fx.push({k:'text',x:e.x,y:e.y-40,t:1.6,max:1.6,txt:'HARVEST',col:'#9dff6a'}); return; }
  if(e.kind!=='unit'||e.faction!=='swarm'||!crewKill) return; const ch=ROGUE.dna[e.type]; if(!ch||e.def.boss) return;
  if(burntBy(e,src)) return;   /* fire leaves nothing to harvest */
  if(Math.random()<ch) dropSample(e.x,e.y,e.type,0); }
/* Acid Blood: his rounds leave acid in the wound */
function acidRound(u,t){ if(t.kind!=='unit'||t.faction==='corps'||t.def.boss) return; t.rogueAcid=2; t.acidBy=u; }

/* ---- the loyal Lunar Corps: they hold, patrol or hunt, and come to help each other ---- */
function loyalScale(u){ const L=ROGUE.loyal, k=G.diffKey||'normal', J=G.mission.job, H=(J&&J.loyalHp)||L.hp; u.hpMul=(u.hpMul||1)*(H[k]||1);   /* job.loyalHp: a mission that keeps its own toughness (Needle and Thread) */ u.diffDmg=(u.diffDmg||1)*(L.dmg[k]||1);   /* kept through applyRank (AI_RANKS) */
  if(u.vet) applyRank(u); else { u.maxHp=u.def.hp*u.hpMul; u.dmgMul=u.diffDmg; } u.hp=u.maxHp; }
function loyalAI(dt){ G.loyalT=(G.loyalT||0)-dt; if(G.loyalT>0) return; G.loyalT=0.5;
  const L=ROGUE.loyal, hit=G.ents.filter(e=>!e.dead&&e.faction==='loyal'&&e.hitAt!=null&&G.time-e.hitAt<3);
  for(const u of G.ents){ if(u.dead||u.kind!=='unit'||u.faction!=='loyal'||u.downed) continue;
    if(hit.length&&!u.target&&u.def.damage&&!(u.order&&u.order.type==='move')){ const h=hit.find(e=>e!==u&&dist(e,u)<L.help*TILE);
      if(h){ const foe=nearestOf(h,e=>e.kind==='unit'&&!e.dead&&!e.downed&&!outLeash(u,e)&&(e.faction==='corps'||e.faction==='swarm')&&dist(e,h)<9*TILE); if(foe) u.target=foe; } }
    if(u.target) continue;
    if(u.hunter&&(!u.order||u.order.type!=='amove'||G.time>(u.huntAt||0)+12)&&G.time>(u.huntAt||0)){ u.huntAt=G.time+5;
      const t=nearestOf(u,e=>e.kind==='unit'&&e.crew&&!e.dead); if(t){ u.home=null; u.order={type:'amove',x:t.x+rand(-24,24),y:t.y+rand(-24,24)}; setPath(u,u.order.x,u.order.y); } continue; }
    if(u.patrol&&!u.order){ const P=u.patrol, p=ptWorld(P.pts[P.i%P.pts.length]); P.i++; if(p){ u.home=null; u.order={type:'amove',x:p.x+rand(-20,20),y:p.y+rand(-20,20)}; setPath(u,u.order.x,u.order.y); } } } }
/* the extra mission API for Rogue missions (mixed into g) */
function rogueApi(){ return {
  /* loyal(type, at, n, { hunter, patrol:[points], hold, tough, rank }) : Lunar Corps soldiers who shoot the crew on sight.
     rank (0…4, RANKS in veterans.js): a seasoned soldier with the rank's hp, damage and fire rate (and from Lieutenant on his ability, e.g. a
     Trooper's grenade); his mark shows over his head. He never gains experience (gainXP) and never goes on any roster (u.npc). */
  loyal(type,at,n=1,opt={}){ const us=spawnAt(type,'loyal',at,n);
    for(const u of us){ if(opt.rank!=null) u.rankFixed=true;   /* a rank the script chose: AI_RANKS leaves him alone */
      if(opt.rank>0&&isSoldierType(u.type)){ u.vet={ id:'loyal'+u.id, name:freshName(), type:u.type, rank:Math.min(4,Math.round(opt.rank)), xp:0, kills:0, missions:0, healed:0, repaired:0 }; u.npc=true; applyRank(u); u.hp=u.maxHp; }
      loyalScale(u); u.home={x:u.x,y:u.y}; if(opt.hunter) u.hunter=true; if(opt.patrol) u.patrol={ pts:opt.patrol, i:Math.floor(Math.random()*opt.patrol.length) };
      if(opt.hold) u.order={type:'hold'}; if(opt.tough){ u.hpMul=(u.hpMul||1)*opt.tough; u.hp=u.maxHp=u.maxHp*opt.tough; } if(opt.name) u.loyalName=opt.name; }
    return us; },
  /* loyalB(type, at): a Lunar Corps structure (relay, sentry, barricade) that belongs to them */
  loyalB(type,at){ const p=pt(at); if(!p) return null; const s=BUILDINGS[type].size; for(const o of SPIRAL){ const x=p.x+o.x, y=p.y+o.y; let ok=true;
      for(let j=0;j<s&&ok;j++) for(let i=0;i<s;i++) if(!walkableT(x+i,y+j)){ ok=false; break; } if(ok){ const b=makeBuilding(type,'loyal',x,y,true); return b; } } return null; },
  loyals:()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.faction==='loyal'),
  hunt(list){ for(const u of list||[]) if(!u.dead){ u.hunter=true; u.patrol=null; if(u.order&&u.order.type==='hold') u.order=null; } },
  crew:()=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.crew),
  crewUp:()=>G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.crew).length,
  /* the way out: openExit() lets the crew in; out() = how many went in; allOut() = nobody left standing on the field, and someone made it */
  openExit(){ G.rogue.exitOpen=true; for(const s of exits()) G.pings.push({x:s.x,y:s.y,t:3,col:'#e2556b'}); },
  out:()=>G.rogue.out.length,
  allOut:()=>G.rogue.out.length>0&&!G.ents.some(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.crew),
  exitMark(id){ const s=exits()[0]; if(s){ const p=exitSpot(s); G.api.marker(id,{x:Math.floor(p.x/TILE),y:Math.floor(p.y/TILE)},s.label); } },
  crewNear(at,r){ const p=ptWorld(at); if(!p) return 0; return G.ents.filter(e=>!e.dead&&!e.downed&&e.kind==='unit'&&e.crew&&Math.hypot(e.x-p.x,e.y-p.y)<=r*TILE).length; },
  crewMember:id=>G.ents.find(e=>!e.dead&&e.kind==='unit'&&e.crew&&e.vet.id===id)||null,
  /* spotted(): a loyal soldier or gun that is shooting at (or about to shoot) one of the crew, or null */
  spotted(){ return G.ents.find(e=>!e.dead&&e.faction==='loyal'&&e.target&&!e.target.dead&&e.target.crew)||null; },
  dna:k=>k?(G.rogue.dna[k]||0):dnaTotal(G.rogue.dna),
  harvested:()=>G.rogue.harvested,
  sample(k,at,n=1,spread=1.2){ const p=ptWorld(at); if(p) for(let i=0;i<n;i++) dropSample(p.x,p.y,k,spread); },
  cache(at,{ stab=0, loot=0 }={}){ const p=ptWorld(at); if(!p) return; G.ents.push({ id:NEXT_ID++, kind:'crate', rogue:true, stab:stab||undefined, loot:loot||undefined, x:p.x, y:p.y, r:8, faction:'none', t:1e9, seed:Math.random()*9 }); },
  stabs:()=>G.rogue.stab,
  say:(who,text)=>say(who,text,'script'),
  crewSay:(who,text)=>say(who,text,'crew script'),
  ending(k){ G.rogue.ending=k; },
  /* formula(): Maas's formula is in the crew's hands; from the next job on Devreese brews ROGUE.stab.formula doses before every job */
  formula(){ G.rogue.formula=true; },
  /* the veil (missions with veil:true): veiled(u) = the Mycelium does not see him right now; veilKin(u) = his blood is far enough gone (or Hive Scent) */
  veiled:u=>veiled(u), veilKin:u=>veilKin(u),
  /* lull(seconds): the brood sleeps: it attacks nobody and the hunt stops; lulled() = still asleep */
  lull(sec){ G.rogue.lullUntil=G.time+sec; if(G.rogue.huntWas===undefined){ G.rogue.huntWas=G.swarm.cfg.hunt; G.swarm.cfg.hunt=false; } },
  lulled:()=>G.time<(G.rogue.lullUntil||0)
}; }

/* ---- the veil (a mission with veil:true, Among Them): the Mycelium does not see one of its own ----
   A crew member with ROGUE.veil.taint or more (or the Hive Scent strain) walks among the brood unseen: no Swarm unit or hive picks him
   as a target. Firing a shot (or going feral) tears the veil: for ROGUE.veil.broken seconds they see him like anyone else. */
function veilOn(){ return isRogue()&&!!G.rogue&&!!G.mission.veil; }
function veilKin(e){ return !!(e&&e.crew&&e.vet&&!(e.feral>0)&&(e.scent||e.vet.taint>=ROGUE.veil.taint)); }
function veiled(e){ return veilOn()&&veilKin(e)&&!e.downed&&!(G.time<(e.seenUntil||0)); }
function breakVeil(u){ if(!veilOn()||!u.crew) return; const was=veiled(u); u.seenUntil=G.time+ROGUE.veil.broken; if(!was) return;
  G.rogue.veilBroken++; u.veilWas=false; G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.4,max:1.4,txt:'SEEN',col:'#ff5a4f'});
  for(const e of G.ents) if(!e.dead&&e.kind==='unit'&&e.faction==='swarm'&&!e.target&&dist(e,u)<5*TILE) e.target=u;   /* the ones close by smell the powder at once */
  if(!G.saidSeen){ G.saidSeen=true; sayOnce('seen','Devreese',`${u.vet.name} fired! They smell the powder on ${pron(u.vet,'him')} now. Hold fire (Q) in the nest, or the veil is gone for ${ROGUE.veil.broken} seconds.`,'crew alert'); } }
function veilTick(u){ const v=veiled(u); if(v===!!u.veilWas) return; u.veilWas=v; if(u.downed) return;
  if(v){ G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.4,max:1.4,txt:'VEILED',col:'#c38bff'});
    if(!G.saidVeil){ G.saidVeil=true; sayOnce('veil','Devreese',`${u.vet.name} smells like them now. As long as ${pron(u.vet,'he')} does not shoot, the brood looks right through ${pron(u.vet,'him')}.`,'crew'); } }
  else if(!(G.time<(u.seenUntil||0))&&!(u.feral>0)){ G.fx.push({k:'text',x:u.x,y:u.y-34,t:1.4,max:1.4,txt:'SEEN',col:'#ff5a4f'});
    if(!G.saidClean){ G.saidClean=true; sayOnce('clean','Devreese',`${u.vet.name} is too clean now: under ${ROGUE.veil.taint} the brood sees ${pron(u.vet,'him')} again. Careful with the needle in there.`,'crew alert'); } } }
/* the lull: while it lasts, every Swarm unit keeps a truce with the crew (they sleep), and the hunt is off */
function lullTick(){ const R=G.rogue; if(!R.lullUntil) return; const on=G.time<R.lullUntil;
  for(const e of G.ents){ if(e.dead||e.kind!=='unit'||e.faction!=='swarm') continue;
    if(on){ if(!e.lulled){ e.lulled=true; e.truce='corps'; e.target=null; if(e.order&&e.order.type==='amove') e.order=null; }
      if(Math.random()<0.004&&animOnScreen(e.x,e.y)) G.fx.push({k:'text',x:e.x+rand(-4,4),y:e.y-18,t:1.6,max:1.6,txt:'z',col:'#c38bff'}); }
    else if(e.lulled){ e.lulled=false; e.truce=null; } }
  if(!on){ R.lullUntil=0; if(R.huntWas!==undefined){ G.swarm.cfg.hunt=R.huntWas; delete R.huntWas; } } }
/* the veil, drawn: a cold purple shimmer and motes rising off him */
function drawVeil(u,now){ if(!veiled(u)) return; const p=0.5+0.5*Math.sin(now/260+u.id);
  ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(u.x,u.y-10,2,u.x,u.y-10,22); g.addColorStop(0,`rgba(195,139,255,${0.22+0.14*p})`); g.addColorStop(1,'rgba(195,139,255,0)'); ctx.fillStyle=g; ctx.fillRect(u.x-24,u.y-34,48,48); ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle=`rgba(195,139,255,${0.35+0.25*p})`; ctx.lineWidth=1; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.ellipse(u.x,u.y+3,u.r+3,(u.r+3)*0.45,0,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);   /* a broken purple ring at his feet */
  for(let i=0;i<4;i++){ const q=((now/1400+i/4+u.id*0.13)%1); ctx.fillStyle=`rgba(210,170,255,${0.9*(1-q)})`; ctx.fillRect(Math.round(u.x+Math.sin(i*2.1+now/500)*7),Math.round(u.y-4-q*28),2,2); } }
/* a choir pod: it swells and sends out rings while it sings; quiet, it hangs grey and still */
function drawChoirPod(b,art,now){ const w=art.width*2, h=art.height*2, q=b.quiet, k=q?0:0.5+0.5*Math.sin(now/300+b.id), s=1+0.06*k;
  if(!q){ ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(b.x,b.y-10,2,b.x,b.y-10,34); g.addColorStop(0,`rgba(195,139,255,${0.32+0.2*k})`); g.addColorStop(1,'rgba(195,139,255,0)'); ctx.fillStyle=g; ctx.fillRect(b.x-36,b.y-46,72,72); ctx.globalCompositeOperation='source-over';
    for(let i=0;i<2;i++){ const r=((now/1600+i/2)%1); ctx.strokeStyle=`rgba(210,170,255,${0.8*(1-r)})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(b.x,b.y-2,8+r*40,(8+r*40)*0.45,0,0,Math.PI*2); ctx.stroke(); } }
  if(q) ctx.globalAlpha=0.55; ctx.drawImage(art,Math.round(b.x-w*s*0.65),Math.round(b.y-h*s*1.3+8),Math.round(w*s*1.3),Math.round(h*s*1.3)); ctx.globalAlpha=1;   /* a bit bigger than a soldier */
  if(b.quietP>0&&!q){ ctx.fillStyle='#000'; ctx.fillRect(b.x-17,b.y-h*1.3-8,34,5); ctx.fillStyle='#c38bff'; ctx.fillRect(b.x-16,b.y-h*1.3-7,Math.round(32*Math.min(1,b.quietP)),3); } }   /* how quiet it is: over its head, where the soldier does not cover it */


/* ---- drawing ---- */
/* The Osprey crew wears black and dark brown with a red band round the arm; the loyal Corps keeps the normal Corps kit.
   CREW_KIT: which sprite colours become which, and where the armband sits per type ([row, [columns]] in the sprite grid). */
const CREW_KIT = { colors:{ a:'#3b2b20', A:'#1d1712', w:'#4a3727', W:'#2a2018' }, engineerY:'#4a3727', band:'#c8202e',
  arm:{ trooper:[6,[3,4]], gunner:[6,[2,3]], pyro:[6,[4]], medic:[6,[3,4]], engineer:[6,[3,4]] } };
function buildCrewSprite(type){ const rows=SPRITES[UNITS[type].sprite], arm=CREW_KIT.arm[type]||[6,[]];
  const recolored=rows.map((r,j)=>[...r].map((ch,i)=>{ if(j===arm[0]&&arm[1].includes(i)&&ch!=='.'&&ch!=='k') return '\u0001';
    if(type==='engineer'&&ch==='y') return '\u0002'; return ch; }).join(''));
  const pal=ch=>ch==='\u0001'?CREW_KIT.band:ch==='\u0002'?CREW_KIT.engineerY:CREW_KIT.colors[ch]||PALETTE[ch]||'#ff00ff';
  const h=recolored.length, w=Math.max(...recolored.map(r=>r.length));
  const mk=fn=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const ch=recolored[j][i]; if(!ch||ch==='.') continue; x.fillStyle=fn(ch); x.fillRect(i,j,1,1); } return c; };
  const img=mk(pal), flash=mk(()=>'#ffffff'); return { img, flip:mirror(img), flash, flashFlip:mirror(flash), w, h, url:img.toDataURL() }; }
for(const t of ['trooper','gunner','pyro','medic','engineer']) SPR['crew_'+t]=buildCrewSprite(t);   /* used as u.sprite for the crew (rogueDeploy) */
/* taint: a green glow that grows with it; above the mend line the veins show through; feral: a red one */
function drawTaint(u,now,x,y,w,h,sp){ const t=u.vet.taint||0;
  if(u.feral>0){ const p=0.5+0.5*Math.sin(now/90); ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(u.x,u.y-10,2,u.x,u.y-10,26); g.addColorStop(0,`rgba(255,70,60,${0.28+0.18*p})`); g.addColorStop(1,'rgba(255,70,60,0)'); ctx.fillStyle=g; ctx.fillRect(u.x-28,u.y-38,56,56); ctx.globalCompositeOperation='source-over'; return; }
  if(t<15) return; const a=Math.min(1,t/100), p=0.5+0.5*Math.sin(now/(420-a*250)+u.id);
  ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(u.x,u.y-10,2,u.x,u.y-10,14+a*10); g.addColorStop(0,`rgba(130,255,90,${(0.06+0.16*a)*(0.6+0.4*p)})`); g.addColorStop(1,'rgba(130,255,90,0)'); ctx.fillStyle=g; ctx.fillRect(u.x-26,u.y-36,52,52); ctx.globalCompositeOperation='source-over'; }
function drawTaintVeins(u,x,y,w,h,sp){ const t=u.vet.taint||0; if(t<ROGUE.taint.mend||u.feral>0) return; const z=risenSprite(sp); ctx.globalAlpha=Math.min(0.75,(t-ROGUE.taint.mend)/55); ctx.drawImage(u.face>0?z.img:z.flip,x,y,w,h); ctx.globalAlpha=1; }
/* about to go feral (ROGUE.taint.warn): once per soldier per mission a ping, a heartbeat and a warning from the Medic (the Captain when it is the Medic herself) */
function taintWarning(u){ u.taintWarned=true; const v=u.vet; G.pings.push({x:u.x,y:u.y,t:0,col:'#ff5a4f'}); SFX.play('heartbeat');
  const medic=G.ents.find(e=>!e.dead&&!e.downed&&e.crew&&e.def.heal&&e!==u), who=v.id==='osp-devreese'||!medic?'Capt. Kerckhoffs':'Devreese';
  const how=G.rogue.stab>0?(medic?`Get a stabilizer into ${pron(v,'him')}, now! Select ${medic.vet.name==='Devreese'?'me':medic.vet.name} and press J.`:`Get ${pron(v,'him')} off the hypha, and fast.`):`No doses left. Get ${pron(v,'him')} off the hypha and away from the rest of us!`;
  say(who,`${v.name} is about to snap! ${how}`,'crew alert'); }
const taintWarn=u=>!!(u&&u.crew&&u.vet&&!(u.feral>0)&&!u.downed&&u.vet.taint>=ROGUE.taint.warn);
const blinkOn=()=>Math.floor(performance.now()/300)%2===0;
/* the taint bar under the health bar (crew only): green, orange from seizures, red and blinking when he is about to snap. Also the "!" over him. */
function drawTaintBar(e,x,y,w,now){ const T=ROGUE.taint, t=e.vet.taint||0; if(e.feral>0) return;
  const warn=taintWarn(e), col=warn?(blinkOn()?'#ff5a4f':'#b02a20'):t>=T.seizure?'#ff9a3c':'#9dff6a';
  ctx.fillStyle='#000'; ctx.fillRect(x-1,y+3,w+2,4); ctx.fillStyle='#14200f'; ctx.fillRect(x,y+4,w,2); ctx.fillStyle=col; ctx.fillRect(x,y+4,Math.round(w*Math.min(1,t/T.feral)),2);
  if(veilOn()){ ctx.fillStyle='#c38bff'; ctx.fillRect(x+Math.round(w*ROGUE.veil.taint/T.feral),y+3,1,4); }   /* the veil line */
  if(warn){ const p=0.5+0.5*Math.sin(now/110), cx=Math.round(e.x), cy=y-10; ctx.font='16px Silkscreen, monospace'; ctx.textAlign='center';
    ctx.fillStyle='#000'; ctx.fillText('!',cx+1,cy+1); ctx.fillStyle=`rgba(255,${Math.round(90+80*p)},70,1)`; ctx.fillText('!',cx,cy); } }
/* the ring at his feet when he is about to snap (drawn under the sprite) */
function drawTaintRing(u,now){ if(!taintWarn(u)) return; const p=0.5+0.5*Math.sin(now/110);
  ctx.strokeStyle=`rgba(255,70,60,${0.45+0.4*p})`; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(u.x,u.y+3,u.r+4+p*3,(u.r+4+p*3)*0.45,0,0,Math.PI*2); ctx.stroke(); ctx.lineWidth=1; }
/* the selection panel: a red, blinking frame round a soldier who is about to snap */
const taintWarnCls=e=>taintWarn(e)?(blinkOn()?' taint-warn':' taint-warn dim'):'';
/* The Seed's split husk (Nov 2026; crate flags heart+husk): what Dust finds at the back of the Matron's lair in The Matron.
   The same knot as drawMatronSeed, but dead: torn open from the top into three curled-back shards of rind, hollow and dark
   inside, its root fibres withered, a dried purple crust where the sap ran out. Nothing glows or pulses. */
function drawSeedHusk(cx,x,gy){
  cx.fillStyle='rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(x,gy-1,13,3.5,0,0,Math.PI*2); cx.fill();
  cx.fillStyle='rgba(110,60,140,.45)'; cx.beginPath(); cx.ellipse(x+5,gy,9,2.5,0.1,0,Math.PI*2); cx.fill();   /* the dried sap */
  cx.lineCap='round';
  for(const [a,dx,dy] of [[-1,-14,3],[-0.5,-10,6],[0.2,6,6],[0.8,13,4]]){ const sx=x+a*8, sy=gy-3;
    cx.strokeStyle='#2a2119'; cx.lineWidth=1.6; cx.beginPath(); cx.moveTo(sx,sy); cx.quadraticCurveTo(sx+dx*0.5,sy+dy*0.3,x+dx,gy-3+dy*0.5); cx.stroke(); }
  cx.lineCap='butt';
  cx.save(); cx.translate(x,gy-3);
  /* the hollow inside, seen through the split */
  cx.fillStyle='#120c08'; cx.beginPath(); cx.ellipse(0,-9,8,6,0,0,Math.PI*2); cx.fill();
  cx.fillStyle='rgba(120,70,150,.5)'; cx.fillRect(-3,-8,2,1); cx.fillRect(2,-6,3,1);
  /* the bottom of the bulb, still whole */
  cx.fillStyle='#140d08'; cx.beginPath(); cx.moveTo(-12,-9); cx.bezierCurveTo(-12,1,12,1,12,-9); cx.lineTo(9,-6); cx.lineTo(4,-9); cx.lineTo(0,-5); cx.lineTo(-4,-9); cx.lineTo(-9,-6); cx.closePath(); cx.fill();
  cx.fillStyle='#3d2f22'; cx.beginPath(); cx.moveTo(-11,-8); cx.bezierCurveTo(-11,0,11,0,11,-8); cx.lineTo(8,-5); cx.lineTo(4,-8); cx.lineTo(0,-4); cx.lineTo(-4,-8); cx.lineTo(-8,-5); cx.closePath(); cx.fill();
  cx.strokeStyle='#241a12'; cx.lineWidth=1; cx.beginPath(); cx.arc(-3,-2,5,0.3,2.2); cx.stroke(); cx.beginPath(); cx.arc(5,-3,4,-0.4,1.6); cx.stroke();
  /* three shards of rind, curled back outward */
  for(const [px,py,rx,ry,rot] of [[-10,-13,4,8,-0.9],[10,-14,4,8,0.9],[1,-19,3.5,7,0.15]]){
    cx.save(); cx.translate(px,py); cx.rotate(rot);
    cx.fillStyle='#140d08'; cx.beginPath(); cx.ellipse(0,0,rx+1,ry+1,0,Math.PI*0.05,Math.PI*1.1); cx.fill();
    cx.fillStyle='#4a3a2b'; cx.beginPath(); cx.ellipse(0,0,rx,ry,0,Math.PI*0.05,Math.PI*1.1); cx.fill();
    cx.fillStyle='#2a2018'; cx.fillRect(-1,-ry+2,1,ry); cx.restore(); }
  cx.restore(); }
/* The Matron's Seed (Nov 2026; crate flag `heart`), drawn on the map and in Intel: a knot as big as a man, torn out of her roots.
   Torn root fibres splayed over the ground with beads of sap, a bark rind in plates, purple sap glowing through the cracks
   with a double thump, and a bent tip with a green bud. (x, gy) = where it sits on the ground; t in seconds. */
function seedBeat(t){ return Math.max(0,Math.sin(t*5.5))**8+0.5*Math.max(0,Math.sin(t*5.5+0.6))**8; }   /* 0 … 1.5 */
function drawMatronSeed(cx,x,gy,t){ const k=seedBeat(t), sw=1+0.03*k;
  cx.globalCompositeOperation='lighter'; const gl=cx.createRadialGradient(x,gy-12,2,x,gy-12,26+6*k); gl.addColorStop(0,`rgba(195,139,255,${0.3+0.25*k})`); gl.addColorStop(1,'rgba(195,139,255,0)');
  cx.fillStyle=gl; cx.fillRect(x-34,gy-46,68,68); cx.globalCompositeOperation='source-over';
  cx.fillStyle='rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(x,gy-1,13,3.5,0,0,Math.PI*2); cx.fill();
  /* the torn root fibres */
  const roots=[[-1,-16,3],[-0.6,-12,6],[-0.2,-5,7],[0.3,7,6],[0.7,13,5],[1,17,2]];
  cx.lineCap='round';
  for(const [a,dx,dy] of roots){ const sx=x+a*8, sy=gy-3;
    cx.strokeStyle='#1e140d'; cx.lineWidth=2.4; cx.beginPath(); cx.moveTo(sx,sy); cx.quadraticCurveTo(sx+dx*0.6,sy+dy*0.2,x+dx,gy-3+dy*0.5); cx.stroke();
    cx.strokeStyle='#5e4129'; cx.lineWidth=1; cx.beginPath(); cx.moveTo(sx,sy-0.5); cx.quadraticCurveTo(sx+dx*0.6,sy+dy*0.2-0.5,x+dx,gy-3.5+dy*0.5); cx.stroke();
    cx.fillStyle=`rgba(195,139,255,${0.45+0.4*k})`; cx.fillRect(Math.round(sx+dx*0.55),Math.round(gy-3+dy*0.3),2,2); }
  cx.lineCap='butt';
  cx.save(); cx.translate(x,gy-3); cx.scale(sw,sw);
  /* the bent tip, behind the body */
  cx.fillStyle='#3b2a1c'; cx.beginPath(); cx.moveTo(-3,-23); cx.quadraticCurveTo(0,-31,7,-33); cx.quadraticCurveTo(3,-28,3,-22); cx.closePath(); cx.fill();
  cx.fillStyle='#a6ff4a'; cx.fillRect(6,-35,2,2); cx.fillStyle='rgba(166,255,74,.5)'; cx.fillRect(5,-36,1,1);
  /* the body: a bulb that narrows upward, dark outline, bark rind, a lit side */
  const bulb=(e)=>{ cx.beginPath(); cx.moveTo(0,-25-e); cx.bezierCurveTo(6+e,-21-e,12+e,-13,11+e,-5); cx.bezierCurveTo(10+e,1+e,-10-e,1+e,-11-e,-5); cx.bezierCurveTo(-12-e,-13,-6-e,-21-e,0,-25-e); cx.closePath(); };
  cx.fillStyle='#140d08'; bulb(1.2); cx.fill(); cx.fillStyle='#4a3322'; bulb(0); cx.fill();
  cx.fillStyle='#6b4a30'; cx.beginPath(); cx.ellipse(-5,-12,3,7,0.2,0,Math.PI*2); cx.fill();
  /* bark plates */
  cx.strokeStyle='#2a1d14'; cx.lineWidth=1;
  for(const [px,py,r,a0,a1] of [[-3,-16,6,0.3,2.2],[5,-9,6,-0.6,1.6],[-6,-4,5,0.2,2.4],[3,-19,4,-1,1.2],[7,-2,4,0.6,2.6]]){ cx.beginPath(); cx.arc(px,py,r,a0,a1); cx.stroke(); }
  /* the cracks: purple sap shows through, brightest on the beat */
  cx.strokeStyle=`rgba(195,139,255,${0.5+0.45*Math.min(1,k)})`; cx.lineWidth=1.4;
  for(const c of [[[1,-22],[-1,-17],[2,-13],[0,-8]],[[7,-14],[5,-10],[8,-6]],[[-7,-15],[-5,-11],[-8,-7],[-6,-3]]]){ cx.beginPath(); cx.moveTo(c[0][0],c[0][1]); for(const p of c.slice(1)) cx.lineTo(p[0],p[1]); cx.stroke(); }
  cx.fillStyle=`rgba(239,217,255,${0.4+0.5*Math.min(1,k)})`; cx.fillRect(0,-14,2,2); cx.fillRect(6,-10,1,1); cx.fillRect(-7,-11,1,1);
  cx.restore(); }
/* a sample (a pulsing vial of ichor), a stabilizer case or a loot case */
function drawRogueCrate(c,now){ const bob=Math.sin(now/280+c.seed)*1.5, x=Math.round(c.x), y=Math.round(c.y+bob);
  if(c.husk){ drawSeedHusk(ctx,c.x,c.y+8); return; }   /* its split husk (The Matron): dead, it does not bob or pulse */
  if(c.heart){ drawMatronSeed(ctx,c.x,c.y+8,now/1000); return; }   /* the Matron's Seed (crate flag heart): rooted, it does not bob */
  if(c.dna){ const fade=c.t<10?(0.4+0.6*Math.abs(Math.sin(now/120))):1; ctx.globalAlpha=fade;
    ctx.globalCompositeOperation='lighter'; const g=ctx.createRadialGradient(x,y-4,1,x,y-4,12); g.addColorStop(0,'rgba(150,255,90,.45)'); g.addColorStop(1,'rgba(150,255,90,0)'); ctx.fillStyle=g; ctx.fillRect(x-12,y-16,24,24); ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#0a0b10'; ctx.fillRect(x-3,y-11,7,12); ctx.fillStyle='#cfd8e0'; ctx.fillRect(x-2,y-12,5,2); ctx.fillStyle=c.dna==='hive'?'#c38bff':'#8dff4a'; ctx.fillRect(x-2,y-8,5,8); ctx.fillStyle='#e8ffd0'; ctx.fillRect(x-1,y-7,1,3); ctx.globalAlpha=1; return; }
  ctx.fillStyle='#0a0b10'; ctx.fillRect(x-7,y-9,15,11); ctx.fillStyle=c.stab?'#3a6f86':'#6b5a3a'; ctx.fillRect(x-6,y-8,13,9); ctx.fillStyle=c.stab?'#7fdfff':'#ffb347'; ctx.fillRect(x-1,y-7,3,7); ctx.fillRect(x-4,y-5,9,3); }

/* ---- HUD ---- */
function rogueHud(){ const on=isRogue()&&!!G.rogue, w=$('#r-dna-wrap'), s=$('#r-stab-wrap'); if(w) w.hidden=!on; if(s) s.hidden=!on; if(!on) return; $('#r-supply-wrap').hidden=true;   /* no base, no supply */
  $('#r-dna').textContent=dnaTotal(G.rogue.dna); $('#r-stab').textContent=G.rogue.stab;
  w.dataset.tip='DNA samples this mission|'+(STRAIN_ORDER.filter(k=>G.rogue.dna[k]).map(k=>`${G.rogue.dna[k]}× ${STRAINS[k].from}`).join(', ')||'None yet. Kill the Mycelium\'s Brood without fire and walk over what they leave.')+' They go into the splice lab (in the briefing) when you win.';
  s.dataset.tip=`Stabilizer|Doses left. Select a Medic of the crew and press J: the most tainted soldier within ${ROGUE.stab.reach} tiles loses ${ROGUE.stab.amount} taint, and a feral one comes back to his senses. Doses you do not use are kept.`; }
function rogueStats(e){ if(!isRogue()||!e.crew||!e.vet) return ''; const v=e.vet, T=ROGUE.taint, t=Math.round(v.taint);
  const st=(v.strains||[]).filter(k=>STRAINS[k]).map(k=>STRAINS[k].name).join(', ');
  const fx=[t>=T.scent||e.scent?'the hunt passes him by':'', t>=T.mend?'the hypha heals him':'', t>=T.seizure?'seizures':''].filter(Boolean).join(', ');
  return `<span>Taint <b style="color:${t>=T.seizure?'#ff5a4f':t>=T.mend?'#9dff6a':'#cfe8b0'}">${t}%</b></span>${t>0?`<span>Fever <b>+${Math.round(t*T.fever*100)}% dmg</b></span>`:''}${fx?`<span><b style="color:#9dff6a">${fx}</b></span>`:''}${veilOn()&&veilKin(e)?(veiled(e)?'<span><b style="color:#c38bff">Veiled: the Mycelium\'s Brood looks right through him</b></span>':`<span><b style="color:#ff5a4f">Seen ${Math.max(0,Math.ceil((e.seenUntil||0)-G.time))} s</b></span>`):''}${e.feral>0?'<span><b style="color:#ff5a4f">FERAL</b></span>':taintWarn(e)?'<span><b style="color:#ff5a4f">About to go feral</b></span>':''}${st?`<span>Strains <b>${st}</b></span>`:''}`; }
function rogueButtons(units,out){ if(!isRogue()||!units.some(u=>u.crew&&u.def.heal)) return;
  out.push({ row:'Orders', key:'J', glyph:'✚', cost:`${G.rogue.stab}`, off:!(G.rogue.stab>0), tip:`Stabilizer|The Medic injects the most tainted soldier within ${ROGUE.stab.reach} tiles: ${ROGUE.stab.amount} taint less, and a feral one comes back to his senses at once. ${G.rogue.stab} dose${G.rogue.stab===1?'':'s'} left.`, act:rogueStabilize }); }

/* ---- campaign screen, Rogue side: the crew and the splice lab ---- */
let crewSel=null;
function taintBar(t){ const T=ROGUE.taint, col=t>=T.seizure?'#ff5a4f':t>=T.mend?'#9dff6a':t>=T.scent?'#c9f07a':'#7d8a6e';
  return `<span class="tbar2" title="Taint ${Math.round(t)}%"><span style="width:${Math.min(100,t)}%;background:${col}"></span><i style="left:${T.scent}%"></i><i style="left:${T.mend}%"></i><i style="left:${T.seizure}%"></i></span>`; }
function buildCrew(el=$('#hero-card')){ const R=rogueStore(); if(!crewSel||!R.crew.some(v=>v.id===crewSel)) crewSel=R.crew[0].id;
  const v=R.crew.find(x=>x.id===crewSel), T=ROGUE.taint, d=crewDef(v.id);
  const dna=STRAIN_ORDER.map(k=>`<span class="dchip ${R.dna[k]?'':'zero'}" title="${STRAINS[k].from} samples">${STRAINS[k].glyph} ${STRAINS[k].from} <b>${R.dna[k]||0}</b></span>`).join('');
  el.innerHTML=`<div class="lbl">The Osprey crew · splice lab${el.id==='b-lab'?' · before you go dark':''}</div>
    <div class="dna-row">${dna}<span class="dchip stab" title="Stabilizer doses: take one into the next mission, or use one here">✚ Stabilizer <b>${R.stab}</b></span></div>
    <div class="crew-list">${R.crew.map(c=>`<button type="button" class="crow ${c.id===crewSel?'on':''}" data-crew="${c.id}"><img alt="" src="${SPR['crew_'+c.type].url}"><span class="cn">${c.capt?'✪ ':''}${crewTitle(c)}<small>${UNITS[c.type].name}${c.missions?` · ${c.missions} job${c.missions>1?'s':''}`:''}</small></span>${taintBar(c.taint)}<span class="cs">${c.strains.map(k=>k==='mother'?'<b title="Matron strain" class="ms">♛</b>':`<b title="${STRAINS[k]?STRAINS[k].name:k}">${STRAINS[k]?STRAINS[k].glyph:'?'}</b>`).join('')}</span></button>`).join('')}</div>
    <div class="crew-detail"><p class="lede" style="margin:0"><b>${crewTitle(v)}</b>, ${UNITS[v.type].name}${v.sex==='f'?' (she)':''}. ${crewText(v,d.bio)} Taint <b>${Math.round(v.taint)}%</b>${v.taint>=T.seizure?': seizures, close to going feral.':v.taint>=T.mend?': the hypha heals '+pron(v,'him')+'.':v.taint>=T.scent?': the hunt passes '+pron(v,'him')+' by.':'.'}</p>
      <div class="splice-row">${STRAIN_ORDER.map(k=>{ const S=STRAINS[k], has=v.strains.includes(k), err=has?null:canSplice(v,k);
        return `<button type="button" class="splice ${has?'has':''}" data-splice="${k}" ${has||err?'disabled':''} title="${S.name}: ${S.text}${err&&!has?' · '+err:''}"><span class="g">${S.glyph}</span><b>${S.name}</b><small>${has?'carries it':`${S.cost} ${S.from} · +${S.taint} taint`}</small></button>`; }).join('')}
        <button type="button" class="splice stabb" data-stabcrew="1" ${R.stab<1||v.taint<1?'disabled':''} title="A stabilizer dose: −${ROGUE.stab.amount} taint"><span class="g">✚</span><b>Stabilize</b><small>1 dose · −${ROGUE.stab.amount} taint</small></button></div>
      <p class="rdim" style="margin:0;font-size:12px">Taint: from ${T.scent}% the hunt passes ${pron(v,'him')} by, from ${T.mend}% the hypha heals ${pron(v,'him')}, from ${T.seizure}% seizures, at ${T.feral}% ${pron(v,'he')} goes feral for ${T.feralTime} s. Every point of taint adds ${(T.fever*100).toFixed(1)}% damage. After every won job ${T.rest} taint fades. A fallen crew member comes back with +${T.fallen}.</p></div>`; }
/* the lab, in the briefing of a Rogue job (no longer on the campaign screen since Dec 2026) */
function labClick(e,el,after){
  const c=e.target.closest('[data-crew]'); if(c){ crewSel=c.dataset.crew; buildCrew(el); return; }
  const s=e.target.closest('[data-splice]'); if(s&&!s.disabled){ const v=rogueStore().crew.find(x=>x.id===crewSel), k=s.dataset.splice, err=splice(crewSel,k); if(err){ toast(err); return; }
    SFX.play('squelch'); buildCrew(el); after(); toast(`${v.name} takes the ${STRAINS[k].name} strain.`,true); return; }
  const b=e.target.closest('[data-stabcrew]'); if(b&&!b.disabled){ const err=stabilizeCrew(crewSel); if(err){ toast(err); return; } SFX.play('heal'); buildCrew(el); after(); toast('One dose of stabilizer.',true); } }
$('#hero-card').addEventListener('click',e=>{ if(ui.campSide!=='rogue') return; labClick(e,$('#hero-card'),()=>{}); });
$('#b-lab').addEventListener('click',e=>{ if($('#b-lab').hidden) return; labClick(e,$('#b-lab'),()=>{ const n=$('#b-crewnote'); if(n) n.outerHTML=rogueBriefNote(); }); });
/* the briefing of a Rogue mission: who goes, how tainted, what you have in the lab */
function rogueBriefNote(){ const R=rogueStore(); return `<p class="rdim" id="b-crewnote">The crew: ${R.crew.map(v=>`${crewTitle(v)}${v.taint>=ROGUE.taint.seizure?' <b style="color:#ff5a4f">(taint '+Math.round(v.taint)+'%)</b>':v.taint>0?' ('+Math.round(v.taint)+'%)':''}`).join(', ')}. Stabilizer: ${R.stab+ROGUE.stab.start+(R.flags.formula?ROGUE.stab.formula:0)} dose${R.stab+ROGUE.stab.start+(R.flags.formula?ROGUE.stab.formula:0)===1?'':'s'}${R.flags.formula?' (Devreese brews '+ROGUE.stab.formula+' from Maas\'s formula)':''}.</p>`; }
/* the end screen of a won Rogue mission */
function rogueEndHtml(){ const r=G.rogueResult; if(!r) return ''; const out=[];
  const got=STRAIN_ORDER.filter(k=>r.dna[k]).map(k=>`${r.dna[k]}× ${STRAINS[k].from}`).join(', ');
  out.push(`<div class="vsec"><span class="lbl">Samples</span><div>${got||'No samples this time.'}${G.rogue.harvested?` · ${G.rogue.harvested} hive${G.rogue.harvested>1?'s':''} harvested`:''}${G.rogue.burnt?` · ${G.rogue.burnt} burnt`:''}. They wait in the splice lab, in the briefing of the next job.</div></div>`);
  if(r.formula) out.push(`<div class="vsec"><span class="lbl">Maas's formula</span><div>Devreese can brew the stabilizer herself now: +${ROGUE.stab.formula} dose before every job.</div></div>`);
  if(r.back.length) out.push(`<div class="vsec fallen"><span class="lbl">Back from the dead</span><div>${r.back.join(', ')}: the strain stitched ${r.back.length>1?'them':pron(rogueStore().crew.find(v=>v.name===r.back[0]),'him')} back together (+${ROGUE.taint.fallen} taint).</div></div>`);
  if(r.promoted.length) out.push(`<div class="vsec"><span class="lbl">Promotions</span><div>${r.promoted.map(p=>`${p.name}: ${RANKS[p.rank].name}`).join(', ')}</div></div>`);
  out.push(`<div class="vsec"><span class="lbl">Taint</span><div>${r.taint.map(x=>`${x.name} ${x.to}%`).join(' · ')}</div></div>`);
  if((G.rogueWon||[]).length) out.push(`<div class="vsec troph"><span class="lbl">🏆 Trophy earned</span>${rogueWonLines(G.rogueWon).map(l=>`<div>${l}</div>`).join('')}</div>`);
  return out.join(''); }
/* on the Trophy wall (21-screens.js): the story plaques go into the special block, the difficulty ones into the Rogue row */

/* ---- Intel, tab Rogue Strain: the crew (as they stand now), the six strains, and how taint, samples, the stabilizer, the loyal Corps and the way out work ---- */
const ART_CACHE={};
function rogueArt(kind,col){ const k=kind+col; if(ART_CACHE[k]) return ART_CACHE[k]; const c=document.createElement('canvas'); c.width=16; c.height=16; const x=c.getContext('2d');
  if(kind==='vial'){ x.fillStyle='#0a0b10'; x.fillRect(5,1,7,14); x.fillStyle='#cfd8e0'; x.fillRect(6,1,5,2); x.fillStyle=col; x.fillRect(6,5,5,9); x.fillStyle='#e8ffd0'; x.fillRect(7,6,1,4); }
  else if(kind==='case'){ x.fillStyle='#0a0b10'; x.fillRect(1,4,14,10); x.fillStyle='#3a6f86'; x.fillRect(2,5,12,8); x.fillStyle=col; x.fillRect(7,6,2,6); x.fillRect(5,8,6,2); }
  else if(kind==='eye'){ oval(x,8,8,7,4,'#0a0b10'); oval(x,8,8,6,3,'#2a1030'); disc(x,8,8,2,col); x.fillStyle='#000'; x.fillRect(8,6,1,4); x.fillStyle='#fff'; x.fillRect(6,7,1,1); }
  else if(kind==='shaft'){ x.fillStyle='#0a0b10'; x.fillRect(1,3,14,12); x.fillStyle='#2a2018'; x.fillRect(2,4,12,10); x.fillStyle='#000'; x.fillRect(4,7,8,7); x.fillStyle=col; x.fillRect(4,6,8,1); }
  return ART_CACHE[k]=c.toDataURL(); }
const ROGUE_INTEL=[
  { id:'order10', anim:'pyro', name:'Containment Order 10', role:'Why you ran', art:()=>iconUrl('pyro'), text:'Issued by Tycho Command the morning after High Ground. Every soldier exposed in the Matron\'s lair, and every patient at the Kappa field hospital, is to report to the nearest transport for containment. Nobody who boarded one has been heard from since.', note:'Your own soldier stood in her lair when she died. The Corps lists you on the order by rank and name.', stats:()=>[['Issued by','Cmdr. Varga'],['Applies to','The lair, Kappa']] },
  { id:'dna', anim:'vial:#8dff4a', name:'DNA samples', role:'Harvest', art:()=>rogueArt('vial','#8dff4a'), text:'The Mycelium\'s Brood that the crew kills can leave a sample: a small vial on the ground. Walk over it. Fire leaves nothing: what burns, or dies in burning ground, is useless. A hive killed without fire leaves several Hive samples. Samples rot away after a while.', note:'The Pyro is your best weapon and your worst harvester. Burn what attacks you, shoot what you want to keep.', stats:()=>[['Crawler',Math.round(ROGUE.dna.crawler*100)+'%'],['Scuttler',Math.round(ROGUE.dna.drone*100)+'%'],['Spitter',Math.round(ROGUE.dna.spitter*100)+'%'],['Brute',Math.round(ROGUE.dna.brute*100)+'%'],['Husk',Math.round(ROGUE.dna.husk*100)+'%'],['Per hive',ROGUE.dna.hive],['Rots after',ROGUE.dna.life+' s']] },
  { id:'taint', anim:'taint', name:'Taint', role:'The price', art:()=>SPR.crew_trooper.url, text:'Every splice, and every second on the hypha, puts the strain deeper into a soldier. Taint makes him stronger and stranger.', note:'A feral fit is a temporary punishment: he comes back to his squad afterwards. A crew member who falls in a job you win comes back too, with extra taint.', stats:()=>{ const T=ROGUE.taint; return [['Fever',`+${(T.fever*100).toFixed(1)}% dmg per point`],['Hunt ignores him',T.scent+'%'],['Hypha heals him',T.mend+'%'],['Seizures',T.seizure+'%'],['Feral',`${T.feral}% · ${T.feralTime} s`],['On the hypha',`+${T.creep}/s`],['After a won job',`−${T.rest}`],['Back from the dead',`+${T.fallen}`]]; } },
  { id:'stab', anim:'stabcase', name:'Stabilizer', role:'Medicine', art:()=>rogueArt('case','#7fdfff'), text:'Dr. Maas\'s own stabilizer. Select a Medic of the crew and press J: the most tainted soldier near him gets a dose, and a feral one comes back to his senses at once. In the splice lab a dose works too.', note:'Doses you do not use carry over to the next job. Supply caches sometimes hold more. Once the crew has Dr. Maas\'s formula (Needle and Thread), Devreese brews more herself before every job.', stats:()=>[['Taint per dose','−'+ROGUE.stab.amount],['Reach',ROGUE.stab.reach+' tiles'],['Free each job',ROGUE.stab.start+(rogueStore().flags.formula?ROGUE.stab.formula:0)],['Key','J']] },
  { id:'loyal', anim:'trooper', name:'The loyal Corps', role:'Hostile', art:()=>iconUrl('trooper'), text:'Your old comrades, in the normal Corps kit. They shoot the crew on sight, fight the Mycelium\'s Brood too, come to help each other, and some of them hunt you across the map. Their Relay Towers call for more of them.', note:'Hold fire (Q) lets the crew slip past without a shot. A loyal soldier killed leaves a body: the Mycelium\'s Brood will make a Husk of it.', stats:()=>[['XP per kill',ROGUE.loyal.xp],['Help radius',ROGUE.loyal.help+' tiles'],['HP Easy/Normal/Hard',`${Math.round(ROGUE.loyal.hp.easy*100)}% / ${Math.round(ROGUE.loyal.hp.normal*100)}% / ${Math.round(ROGUE.loyal.hp.hard*100)}%`]] },
  { id:'mortar', anim:'mortar', name:'Mortar', role:'Hostile · Needle and Thread', art:()=>iconUrl('mortar'), text:BUILDINGS.mortar.desc, note:`A shell hangs ${LOYAL_MORTAR.flight} seconds in the air: get out of the red ring. With its Engineer gone a Trooper loads it, but slower. Blow it up, or kill whoever stands at it.`, stats:()=>{ const M=LOYAL_MORTAR; return [['HP',BUILDINGS.mortar.hp],['Shell every',M.every+' s'],['Reach',M.min+'–'+M.range+' tiles'],['Damage',M.damage+' (½ on soldiers)']]; } },
  { id:'veil', anim:'veil', name:'The veil', role:'Among Them', art:()=>rogueArt('eye','#c38bff'), text:`In a nest where the crew must walk among the brood, the strain becomes a disguise. A crew member with ${ROGUE.veil.taint}% taint or more, or one who carries Hive Scent, is veiled: no Mycelium creature and no hive picks him as a target. A purple shimmer shows who is veiled; a line on the taint bar marks ${ROGUE.veil.taint}%.`, note:`Firing a shot, or going feral, tears the veil: for ${ROGUE.veil.broken} seconds the brood sees him like anyone else. Use Hold fire (Q). Careful with the stabilizer: a dose can push him back under the line. Not far enough gone? Stand on the hypha until he is.`, stats:()=>[['Veiled from',ROGUE.veil.taint+'% taint'],['Torn for',ROGUE.veil.broken+' s'],['Hive Scent','always veiled']] },
  { id:'choirpod', name:'Choir Pod', role:'Among Them', anim:'choirpod', art:()=>iconUrl('choirpod'), text:BUILDINGS.choirpod.desc+' A veiled crew member has to stand at it a while; walk away and it slowly wakes again.', note:'Each pod that falls silent drops a Hive sample, and sends the brood after the clean soldiers. All three silent, and the brood sleeps for a while.', stats:()=>{ const m=ROGUE_MISSIONS.find(x=>x.id==='rogue-among-them'), J=(m&&m.job)||{}; return [['To quiet it',(J.pod||12)+' s'],['The brood sleeps',(J.lull||90)+' s']]; } },
  { id:'heir', anim:'heir', name:'The Heir', role:'The Seed Wakes', art:()=>iconUrl('heir'), text:UNITS.heir.desc+' She fights like her mother: she charges, spits, lays eggs and crawls back to her lair to heal. Bled badly enough, she tears her roots loose and flees into the deep, and leaves the Seed behind.', note:'Her lair is sealed with living membrane: burn its three egg chambers, or stand a crew member with 60% taint or more against it.', stats:()=>[['HP (this job)',Math.round(UNITS.heir.hp*0.8)],['Speed',fmt1(UNITS.heir.speed/TILE)+' tiles/s'],['Size','60% of the Matron']] },
  { id:'exit', anim:'shaft', name:'The way out', role:'Mine shaft', art:()=>rogueArt('shaft','#e2556b'), text:'Most jobs end down an old mine shaft. Once the job is done, right-click the shaft: whoever reaches it is safe. The job is won when nobody of the crew is left standing on the field.', note:'Before the job is done the shaft stays shut. The Mycelium\'s Brood does not use it: their own shafts take over from the hives you destroy.', stats:()=>[] }
];
/* your own soldier shows up in Intel only once he is one of the crew: the Corps campaign done and the first Rogue job (Dead Man's Frequency) won */
function selfJoined(){ return rogueUnlocked()&&isDone(ROGUE_MISSIONS[0].id); }
/* before the Corps campaign is won the Rogue tab shows only a lock: its crew, strains and Containment Order 10 would give the story away */
function buildRogueIntelLock(){ const n=rogueUnlockCount(), N=MISSIONS.length, D=DIFFICULTY[ROGUE_UNLOCK_DIFF].label;
  $('#intel-list').innerHTML='';
  $('#intel-grid').innerHTML=`<article class="icard f-rogue rintel-lock"><h3>🔒 Classified</h3><div class="role">Rogue Strain · playable after the Corps campaign</div>
    <p>These files open once every Lunar Corps mission is won on ${D} or Hard. Until then, what is in them stays sealed.</p>
    <div class="rlock-bar" title="${n} of ${N} Corps missions won on ${D} or Hard"><span style="width:${Math.round(n/Math.max(1,N)*100)}%"></span></div>
    <p class="note">Lunar Corps: ${n} / ${N} missions won on ${D} or Hard.</p></article>`; }
function buildRogueIntel(){ if(!rogueUnlocked()){ buildRogueIntelLock(); return; } const R=rogueStore(), items=[...R.crew.filter(v=>v.id!=='osp-self'||selfJoined()).map(v=>({crew:v})),...STRAIN_ORDER.map(k=>({strain:k})),...ROGUE_INTEL.map(x=>({info:x}))];
  const sel=Math.min(intelSel.rogue||0,items.length-1);
  $('#intel-list').innerHTML=items.map((it,i)=>{ const pic=it.crew?SPR['crew_'+it.crew.type].url:it.strain?rogueArt('vial',it.strain==='hive'?'#c38bff':'#8dff4a'):it.info.art();
    const nm=it.crew?crewTitle(it.crew):it.strain?STRAINS[it.strain].name:it.info.name, sub=it.crew?UNITS[it.crew.type].name+(it.crew.capt?' · Captain':''):it.strain?`Strain · from the ${STRAINS[it.strain].from}`:it.info.role;
    const an=it.crew?'crew_'+it.crew.type:it.strain?'vial:'+(it.strain==='hive'?'#c38bff':'#8dff4a'):it.info.anim||'';
    return `<button type="button" role="option" class="ili f-rogue ${i===sel?'on':''}" data-isel="${i}" aria-selected="${i===sel}"><span class="pic"${an?` data-anim="${an}"`:''}><img alt="" src="${pic}"></span><span><b>${nm}</b><small>${sub}</small></span></button>`; }).join('');
  const it=items[sel]; let html='';
  if(it.crew){ const v=it.crew, d=UNITS[v.type], st=[['HP',d.hp],['Rank',RANKS[v.rank].name],['Taint',Math.round(v.taint)+'%'],['Jobs',v.missions||0],['Kills',v.kills||0]].map(([k,x])=>intelStat(k,x));
    if(d.damage) st.splice(1,0,intelStat('Damage/s',fmt1(d.damage/d.cooldown)));
    const tags=(v.strains||[]).map(k=>k==='mother'?'♛ Matron strain':STRAINS[k]?`${STRAINS[k].glyph} ${STRAINS[k].name}`:k);
    html=intelCard(SPR['crew_'+v.type].url,crewTitle(v),`${d.name} of the Osprey${v.capt?' · Captain, leads the squad':''}`,'rogue',crewText(v,crewDef(v.id).intel||crewDef(v.id).bio),v.strains.length?'Carries: '+v.strains.filter(k=>STRAINS[k]).map(k=>STRAINS[k].name).join(', ')+'.':'No strain in the blood yet. Splice one on the campaign screen.',st,tags,''); }
  else if(it.strain){ const S=STRAINS[it.strain], who=R.crew.filter(v=>v.strains.includes(it.strain)).map(v=>v.name);
    html=intelCard(rogueArt('vial',it.strain==='hive'?'#c38bff':'#8dff4a'),S.name,`Strain · from the ${S.from}`,'rogue',S.text,who.length?'Carried by '+who.join(', ')+'.':'Nobody carries it yet.',[intelStat('Samples',S.cost),intelStat('Taint','+'+S.taint),intelStat('In the lab',R.dna[it.strain]||0)],[`${S.glyph} ${S.from} DNA`],''); }
  else { const x=it.info; html=intelCard(x.art(),x.name,x.role,'rogue',x.text,x.note,x.stats().map(([k,v])=>intelStat(k,v)),[],''); }
  const an=it.crew?'crew_'+it.crew.type:it.strain?'vial:'+(it.strain==='hive'?'#c38bff':'#8dff4a'):it.info.anim||'';   /* the moving picture (21b-intel-anim.js) */
  if(an) html=html.replace('<div class="pic">',`<div class="pic" data-anim="${an}">`);
  $('#intel-grid').innerHTML=html; }
