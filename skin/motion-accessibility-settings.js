(() => {
 const api=window.decaidMotionAccessibility;if(!api)return;
 decaidSettings.register('motion-accessibility',(panel,h)=>{
  const card=h.node('section','settings-card');card.append(h.node('h4','','Reduce motion'));
  h.note(card,'Off keeps Atelier’s full animations when the tablet allows them. On reduces decorative movement, including popup zooms, cup flights and the pixel-art scene.');
  const row=h.node('label','settings-toggle'),input=document.createElement('input');input.type='checkbox';input.checked=api.getState().enabled;row.append(input,h.node('span','','Reduce motion in Atelier'));card.append(row);
  const status=h.node('p','settings-explanation');card.append(status);
  h.note(card,'Samsung tablet setting: Android Settings → Accessibility → Visibility enhancements (or Vision enhancements) → Remove animations.');
  const render=()=>{const state=api.getState();input.checked=state.enabled;status.textContent=state.system?'The tablet currently requests reduced motion. Atelier honours that preference.':state.enabled?'Reduced motion is on for Atelier.':'Full animations are on. The tablet is not requesting reduced motion.';};
  input.onchange=()=>api.setEnabled(input.checked);window.addEventListener('ateliermotionpreferencechange',render);render();panel.append(card);
  return()=>window.removeEventListener('ateliermotionpreferencechange',render);
 });
})();
