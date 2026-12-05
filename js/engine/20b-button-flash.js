/* Button flash (Dec 2026): a pressed button lights up its edge for a moment, whether it was clicked or pressed with its hotkey
   (R lights up the Sentry Gun button, C the Follow button …), so a recorded video shows which buttons the player used.
   The command card is rebuilt many times a second, so its flashes are kept by command (cmdId), not by element, and painted again
   after every rebuild (paintCmdFlash, called from renderCmdCard). Other buttons keep their element. Real time, so it also fades while paused. */
const BTN_FLASH = { dur:0.6, hold:0.35, glow:12 };
const FLASH = { cmd:new Map(), els:new Map(), raf:0 };
function cmdId(c){ return c.fid||(c.row||'Orders')+'|'+(c.key||'')+'|'+(c.glyph||''); }
function flashLeft(t,now){ const d=BTN_FLASH.dur*1000; return t==null?0:Math.max(0,1-(now-t)/d); }
function flashPaint(el,f){ const s=el.style;
  const a=f>=1-BTN_FLASH.hold/BTN_FLASH.dur?1:f/Math.max(0.01,1-BTN_FLASH.hold/BTN_FLASH.dur);   /* full for `hold` s, then fading out */
  if(a<0.06){ if(el.dataset.flash){ s.boxShadow=''; s.borderColor=''; s.zIndex=''; delete el.dataset.flash; } return; }
  el.dataset.flash='1'; s.zIndex='3'; s.borderColor=`rgba(255,232,170,${a.toFixed(2)})`;
  s.boxShadow=`0 0 0 2px rgba(255,214,120,${(0.95*a).toFixed(2)}), 0 0 ${BTN_FLASH.glow}px ${Math.round(BTN_FLASH.glow/3)}px rgba(255,176,60,${(0.7*a).toFixed(2)})`; }
function paintCmdFlash(now){ if(!FLASH.cmd.size&&!document.querySelector('#cmdcard [data-flash]')) return; now=now||performance.now();
  for(const el of document.querySelectorAll('#cmdcard [data-cmd]')){ const c=CMDS[+el.dataset.cmd]; flashPaint(el,c?flashLeft(FLASH.cmd.get(cmdId(c)),now):0); } }
function flashTick(){ FLASH.raf=0; const now=performance.now(), d=BTN_FLASH.dur*1000; let live=false;
  for(const [el,t] of FLASH.els){ const f=flashLeft(t,now); flashPaint(el,f); if(f<=0||!el.isConnected) FLASH.els.delete(el); else live=true; }
  for(const [id,t] of FLASH.cmd) if(now-t>=d) FLASH.cmd.delete(id); else live=true;
  paintCmdFlash(now);
  if(live) FLASH.raf=requestAnimationFrame(flashTick); }
function flashRun(){ if(!FLASH.raf) FLASH.raf=requestAnimationFrame(flashTick); }
function flashCmd(c){ if(!c) return; FLASH.cmd.set(cmdId(c),performance.now()); paintCmdFlash(); flashRun(); }
function flashEl(el){ if(typeof el==='string') el=$(el); if(!el||el.hidden) return; FLASH.els.set(el,performance.now()); flashPaint(el,1); flashRun(); }
/* a click on any other button (top bar, menus, settings) */
document.addEventListener('pointerdown',e=>{ const b=e.target.closest&&e.target.closest('button'); if(!b||b.disabled||b.closest('#cmdcard,#dev')) return; flashEl(b); },true);
/* hotkeys of the top-bar buttons; capture, so the state is read before the game handles the key */
window.addEventListener('keydown',e=>{ if(e.repeat||!G||e.target&&e.target.closest&&e.target.closest('#dev,input,textarea,select')) return;
  if(e.key==='F3'){ if(ui.mode==='game'||ui.mode==='pause') flashEl('#btn-view'); return; }
  if(ui.mode!=='game'||G.over||e.ctrlKey||e.metaKey||e.altKey) return;
  const k=e.key.toLowerCase();
  if(k==='p'||(e.key==='Escape'&&!ui.burrow&&!ui.rallyPick&&!ui.flare&&!ui.picking&&!ui.placing&&!ui.amove)) flashEl('#btn-menu');
  else if(k==='c') flashEl('#btn-follow');
  else { const z=camHeightKey(e); if(z===1) flashEl('#btn-cam-down'); else if(z===-1) flashEl('#btn-cam-up'); }
},true);
