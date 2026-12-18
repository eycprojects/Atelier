(() => {
 const screen=window.decaidConcepts[0].screen,header=screen.querySelector('header');
 const recipe=screen.querySelector('.recipe'),nav=header.querySelector('.topnav'),tools=header.querySelector('.header-tools');
 const oldHealth=screen.querySelector('.machine-health'),health=document.createElement('div');
 health.setAttribute('role','group');health.className=oldHealth.className;health.dataset.state=oldHealth.dataset.state;health.innerHTML=oldHealth.innerHTML;health.onclick=()=>decaidGateway.openDevices('machine');
 const oldScale=screen.querySelector('.scale-health'),scale=document.createElement('div');scale.className=oldScale.className;scale.dataset.state=oldScale.dataset.state;scale.innerHTML=oldScale.innerHTML;oldScale.replaceWith(scale);
 const sleep=tools.querySelector('.sleep-button'),settings=tools.querySelector('.settings-button'),devices=tools.querySelector('.simulator-control');
 header.replaceChildren(recipe,nav,health,scale,sleep,settings);header.classList.add('tablet-header');
 screen.querySelector('.machine-summary').remove();
 const deviceSection=document.createElement('section');deviceSection.className='device-setting';deviceSection.innerHTML='<h4>Machine and scale</h4><p>Manage Decaid device connections.</p>';deviceSection.append(devices);appearanceDialog.querySelector('.sheet-body').append(deviceSection);
 const workspace=document.createElement('div');workspace.className='atelier-workspace';const brew=screen.querySelector('[data-panel="brew"]'),graph=screen.querySelector('[data-panel="graph"]');brew.before(workspace);workspace.append(brew,graph);
 const cup=screen.querySelector('.cup-switch-button'),toolbar=document.createElement('div');toolbar.className='workspace-toolbar';toolbar.append(cup);workspace.prepend(toolbar);
 const camera=screen.querySelector('.camera-option'),cameraSettings=document.createElement('section');cameraSettings.className='camera-setting';cameraSettings.append(camera);appearanceDialog.querySelector('.sheet-body').prepend(cameraSettings);screen.querySelector('.machine-tools').remove();
 const navigation=document.createElement('section');navigation.className='decaid-navigation';navigation.setAttribute('aria-label','Decaid navigation');
 navigation.innerHTML='<h4>Decaid</h4><p>Leave Atelier to change skins or open the app’s settings.</p><div class="decaid-navigation-actions"><button type="button" data-decaid-exit="skins"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg><span><strong>Switch skin</strong><small>Dashboard → Skins</small></span><b aria-hidden="true">↗</b></button><button type="button" data-decaid-exit="settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5a5 5 0 0 0-6.2 6.2L3 18a2.1 2.1 0 0 0 3 3l5.3-5.3a5 5 0 0 0 6.2-6.2L14 13l-3-3 3.5-3.5Z"/></svg><span><strong>Decaid settings</strong><small>Dashboard → Settings</small></span><b aria-hidden="true">↗</b></button></div><p class="decaid-navigation-note" role="status" hidden></p>';
 const dashboardHelp=document.createElement('a');
 dashboardHelp.className='support-issue-link';
 dashboardHelp.href='https://decentespresso.com/docs/how_to_get_back_to_the_dashboard_in_decaid';
 dashboardHelp.target='_blank';dashboardHelp.rel='noopener noreferrer';
 dashboardHelp.textContent='How to return to the Decaid dashboard ↗';
 navigation.append(dashboardHelp);
 navigation.querySelectorAll('[data-decaid-exit]').forEach(button=>button.onclick=()=>{
  const note=navigation.querySelector('.decaid-navigation-note');
  if(typeof window.decentApp?.exitToDashboard!=='function'){note.hidden=false;note.textContent='Open this skin inside Decaid to return to its dashboard.';return;}
  try{window.decentApp.exitToDashboard();}catch{note.hidden=false;note.textContent='Could not open the dashboard. Use Android Back to return to Decaid.';}
 });
 appearanceDialog.querySelector('.sheet-body').prepend(navigation);
 appearanceDialog.addEventListener('close',()=>{navigation.querySelector('.decaid-navigation-note').hidden=true;});
 const note=screen.querySelector('.ritual-number>div:last-child');note.removeAttribute('style');note.classList.add('yield-note');const limits=document.createElement('div');limits.className='yield-scale';limits.innerHTML='<span>0 g</span><span data-yield-max></span>';screen.querySelector('.yield-control').append(limits);
 screen.setAttribute('aria-label','Atelier espresso controls');
 const footer=screen.querySelector('.controls'),statusline=screen.querySelector('.statusline'),context=document.createElement('div');context.className='yield-context';note.before(context);context.append(note);if(statusline)context.append(statusline);if(footer)footer.classList.add('balanced-footer');
 const tabs=[...nav.querySelectorAll('[data-view]')];tabs.forEach((tab,i)=>tab.addEventListener('keydown',event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();tabs[1-i].focus();tabs[1-i].click();}}));
})();
