(() => {
 const spanner='<svg viewBox="0 0 28 28" width="26" height="26" fill="none" aria-hidden="true"><path d="m17.3 5.1-3.1 3.1 1 3.7 3.7 1L22 9.8a6.1 6.1 0 0 1-7.7 7.7l-6.2 6.2a2.5 2.5 0 0 1-3.5-3.5l6.2-6.2a6.1 6.1 0 0 1 6.5-8.9Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.9" cy="21.4" r=".85" fill="currentColor"/></svg>';
 const zzz='<svg viewBox="0 0 32 32" width="29" height="29" fill="none" aria-hidden="true"><path d="M4 20h5l-5 5h5M12 13h7l-7 7h7M22 5h8l-8 8h8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 const sheet=document.createElement('style');sheet.textContent=`
 .screen header{min-height:56px;height:56px}.header-tools{gap:8px}
 .settings-button,.sleep-button{display:grid;place-items:center;width:56px;height:56px;min-width:56px;padding:0;flex-shrink:0;border:1px solid #3b4142;border-radius:50%;background:#111718;color:#bccbd0;transition:background .16s,border-color .16s,transform .16s}
 .settings-button:hover,.sleep-button:hover{background:#24251f;border-color:#b9a681;color:#f0dfc0}.settings-button:active,.sleep-button:active{transform:scale(.94)}
 .settings-button[aria-expanded=true],.sleep-button[aria-pressed=true]{background:#2a251b;border-color:#d9bf8c;color:#f3dba9;box-shadow:inset 0 1px 0 #fff1}
 .sleep-sheet{padding:48px 36px;min-width:280px;width:420px;max-width:calc(100% - 32px);border:1px solid #3e3a30;border-radius:28px;background:#080b0c;color:#e8dfcd;text-align:center}.sleep-sheet::backdrop{background:#000d;backdrop-filter:blur(12px)}.sleep-sheet>svg{width:56px;height:56px;margin:0 auto 22px;display:block;color:#d9bf8c}.sleep-sheet h3{font-size:26px;font-weight:400;margin:0 0 12px}.sleep-sheet p{font-size:12px;color:#8d9b9e;line-height:1.7;margin:0 0 28px}.wake-button{min-height:56px;width:100%;border-radius:16px;border:1px solid var(--brew-outline);background:var(--brew-fill);color:var(--brew-text);font-size:13px}
 .machine-health[data-state=sleeping] i{background:#a797c1;box-shadow:none}.machine-health[data-state=sleeping] .heat-track{visibility:hidden}html.machine-sleeping *,html.machine-sleeping *:before,html.machine-sleeping *:after{animation-play-state:paused!important}
 @media(max-width:520px){.screen header{height:auto;min-height:56px;flex-wrap:wrap;row-gap:10px}.screen .header-tools{margin-left:auto}.screen .topnav{order:3;margin:0 auto}.settings-button,.sleep-button{width:52px;height:52px;min-width:52px}}
 @media(prefers-reduced-motion:reduce){.settings-button,.sleep-button{transition:none}}
 `;document.head.append(sheet);
 const dialog=document.createElement('dialog');dialog.className='sleep-sheet';dialog.setAttribute('aria-labelledby','sleep-title');dialog.innerHTML=zzz+'<h3 id="sleep-title">Resting for a moment</h3><p>Machine asleep · Your recipe is saved.<br>Wake it whenever you’re ready.</p><button class="wake-button">Wake machine</button>';document.body.append(dialog);
 const buttons=[];
 function sync(){const sleeping=window.decaidHardware.getState().machine==='sleeping';document.documentElement.classList.toggle('machine-sleeping',sleeping);buttons.forEach(button=>{button.setAttribute('aria-pressed',String(sleeping));button.setAttribute('aria-label',sleeping?'Wake machine':'Put machine to sleep');button.title=sleeping?'Wake machine':'Sleep';});return sleeping;}
 async function wake(){try{await window.decaidHardware.wake();if(!sync()&&dialog.open)dialog.close();}catch(error){notify(error.message);}}
 async function sleep(){if(sync()){await wake();return;}document.querySelectorAll('dialog[open]').forEach(d=>d.close());try{await window.decaidHardware.sleep();if(sync()&&!dialog.open){dialog.showModal();dialog.querySelector('button').focus({preventScroll:true});}}catch(error){notify(error.message);}}
 window.decaidConcepts.forEach(controller=>{
  const tools=controller.screen.querySelector('.header-tools'),settings=tools.querySelector('.settings-button');settings.innerHTML=spanner;settings.setAttribute('aria-label','Settings');settings.title='Settings';settings.setAttribute('aria-expanded','false');
  const button=document.createElement('button');button.className='sleep-button';button.type='button';button.innerHTML=zzz;button.onclick=sleep;settings.before(button);buttons.push(button);
 });
 dialog.querySelector('button').onclick=wake;dialog.addEventListener('cancel',event=>{event.preventDefault();if(window.decaidSleepClock?.isPreview())window.decaidSleepClock.closePreview();else wake();});dialog.addEventListener('close',()=>{if(!window.decaidSleepClock&&sync())wake();});
 appearanceDialog.addEventListener('close',()=>document.querySelectorAll('.settings-button').forEach(b=>b.setAttribute('aria-expanded','false')));
 document.querySelectorAll('.settings-button').forEach(button=>button.addEventListener('click',()=>button.setAttribute('aria-expanded','true')));
 window.addEventListener('decaidpowerchange',()=>{if(window.decaidSleepClock){sync();window.decaidSleepClock.reflect();return;}if(sync()&&!dialog.open)dialog.showModal();else if(!sync()&&dialog.open)dialog.close();});
 sync();window.decaidPower={sleep,wake,isSleeping:()=>window.decaidHardware.getState().machine==='sleeping'};
})();
