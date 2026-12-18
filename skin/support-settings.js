((root) => {
 'use strict';
 const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim() : '';
 const limit = (value, max) => clean(value).slice(0, max);
 const categories = [['bug', 'Bug report', 'Something is not working'], ['feature', 'Feature request', 'Suggest an improvement'], ['question', 'General feedback', 'Share a thought or question']];
 const areas = [['skin', 'Atelier', 'This interface'], ['app', 'Decaid', 'App or machine connection'], ['plugin', 'A plugin', 'An installed extension']];

 function feedbackPayload({ type, area, title, description, plugin, includeLogs = false, includeSystemInfo = false }) {
  if (!categories.some(([id]) => id === type)) throw Error('Choose a feedback category.');
  if (!areas.some(([id]) => id === area)) throw Error('Choose what the feedback is about.');
  const heading = clean(title), body = clean(description);
  if (!heading || heading.length > 160 || /[\r\n]/.test(heading)) throw Error('Enter a title of 1–160 characters on one line.');
  if (!body || body.length > 12000) throw Error('Enter a description of 1–12,000 characters.');
  const areaName = area === 'skin' ? 'Atelier skin' : area === 'app' ? 'Decaid app' : 'Plugin';
  const details = ['Area: ' + areaName];
  if (area === 'plugin') details.push('Plugin: ' + (limit(plugin?.name || plugin?.id, 120) || 'Not sure / not listed') + (plugin?.version ? ' · ' + limit(plugin.version, 60) : ''));
  return { description: '[' + areaName + '] ' + heading + '\n\n' + details.join('\n') + '\n\n' + body, type, includeLogs: !!includeLogs, includeSystemInfo: !!includeSystemInfo };
 }

 function supportBody(subject, message, machine, app) {
  const title = clean(subject), text = clean(message);
  if (!title || title.length > 160 || /[\r\n]/.test(title)) throw Error('Enter a subject of 1–160 characters on one line.');
  if (!text || text.length > 12000) throw Error('Enter a message of 1–12,000 characters.');
  const details = [['Model', machine?.model], ['Firmware', machine?.version], ['Serial', machine?.serialNumber], ['App version', app?.version]].filter(([, value]) => value != null && String(value).trim()).map(([label, value]) => '- ' + label + ': ' + String(value).replace(/[\r\n]/g, ' ').slice(0, 160));
  return { subject: title, body: text + (details.length ? '\n\n---\nMachine info\n' + details.join('\n') : '') };
 }

 function normalizeThread(value) {
  if (typeof value === 'string') {
   const sanitized = value.replace(/"(\w+)":\s*,/g, '"$1": null,');
   try { value = JSON.parse(sanitized); } catch { throw Error('Decent returned an unreadable conversation. Try Refresh messages.'); }
  }
  if (!Array.isArray(value)) throw Error('Decent returned an unreadable conversation. Try Refresh messages.');
  return value.slice(-500).filter(item => item && typeof item === 'object').map((item, index) => ({
   id: limit(String(item.id ?? item.message_id ?? index), 100), sender: limit(item.from_user, 80), subject: limit(item.subject, 300),
   body: limit(item.body || item.message || item.subject, 20000), timestamp: Number.isFinite(Number(item.now)) && Number(item.now) > 0 && Number(item.now) < 1e11 ? Number(item.now) : null,
   automatic: !!item.automsg
  })).filter(item => item.body || item.subject).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
 }

 function safeIssueUrl(value) {
  try { const url = new URL(value); return url.protocol === 'https:' && url.hostname === 'github.com' && !url.username && !url.password && /^\/[^/]+\/[^/]+\/issues\/\d+\/?$/.test(url.pathname) ? url.href : null; } catch { return null; }
 }

 const model = { categories, areas, feedbackPayload, supportBody, normalizeThread, safeIssueUrl };
 if (typeof module !== 'undefined' && module.exports) { module.exports = model; return; }
 root.AtelierSupportModel = model;
 const extensions = root.decaidSettingsExtensions ||= {};

 function scope() {
  const controllers = new Set(); let disposed = false;
  const dispose = () => { disposed = true; controllers.forEach(controller => controller.abort()); controllers.clear(); root.removeEventListener('pagehide', dispose); };
  root.addEventListener('pagehide', dispose, { once: true });
  return { get disposed() { return disposed; }, dispose, controllers };
 }

 function message(h, target, text, error = false) {
  target.textContent = text; target.classList.toggle('is-error', error); target.setAttribute('role', error ? 'alert' : 'status');
 }

 function field(h, parent, label, tag = 'input', name = '') {
  const wrapper = h.node('label', 'support-field'), text = h.node('span', '', label), input = h.node(tag);
  if (name) input.name = name;
  if (tag === 'input') input.type = 'text';
  wrapper.append(text, input); parent.append(wrapper); return input;
 }

 function checkbox(h, parent, label, detail, name) {
  const row = h.node('label', 'support-check'), input = h.node('input'), words = h.node('span'); input.type = 'checkbox'; input.name = name;
  words.append(h.node('strong', '', label), h.node('small', '', detail)); row.append(input, words); parent.append(row); return input;
 }

 function card(h, panel, title, note) {
  const element = h.node('section', 'settings-card support-card'); if (title) element.append(h.node('h4', '', title)); if (note) h.note(element, note); panel.append(element); return element;
 }

 function accountCard(panel, h, lifecycle, change = () => {}) {
  const section = card(h, panel, 'Decent account'), row = h.node('div', 'support-account-row'), badge = h.node('span', 'support-account-mark', 'D'), words = h.node('div');
  const title = h.node('strong', '', 'Checking account…'), detail = h.node('p', 'settings-explanation', 'The account is managed securely by Decaid.');
  words.append(title, detail); row.append(badge, words); section.append(row);
  const actions = h.node('div', 'support-actions'), status = h.node('p', 'support-result'); status.setAttribute('role', 'status');
  let linked = false, reading = false, generation = 0;
  const manage = h.button('Manage account in Decaid ↗', () => {
   try {
    if (typeof root.decentApp?.exitToDashboard !== 'function') throw Error('Account linking is available in the Decaid Android app. Open Decaid’s dashboard, then its account settings.');
    root.decentApp.exitToDashboard();
   } catch (error) { message(h, status, error.message, true); }
  });
  const refreshButton = h.button('Refresh account', refresh, 'settings-revert'); actions.append(manage, refreshButton); section.append(actions);
  h.note(section, 'Linking and unlinking are available only in Decaid’s native account screen. This button opens the dashboard; choose the account settings there, then return and refresh. Atelier does not collect your login or display your email address.');
  section.append(status);
  async function refresh() {
   if (reading || lifecycle.disposed) return; const current = ++generation; reading = true; refreshButton.disabled = true; linked = false; change(false, true);
   title.textContent = 'Checking account…'; badge.dataset.linked = 'false'; message(h, status, '');
   try {
    const value = await h.api.request('/api/v1/account/decent');
    if (lifecycle.disposed || current !== generation) return;
    if (typeof value?.loggedIn !== 'boolean') throw Error('Decaid did not return an account status.');
    linked = value.loggedIn; title.textContent = linked ? 'Decent account linked' : 'No Decent account linked';
    detail.textContent = linked ? 'Ready for support messages and feedback.' : 'Link your account in Decaid to send support messages and feedback.';
    badge.dataset.linked = String(linked); change(linked, false);
   } catch (error) {
    if (lifecycle.disposed || current !== generation) return;
    title.textContent = 'Account status unavailable'; detail.textContent = 'Reconnect to Decaid and refresh the account status.'; message(h, status, error.message, true); change(false, false);
   } finally { reading = false; if (!lifecycle.disposed) refreshButton.disabled = false; }
  }
  const ready = refresh();
  return { ready, refresh, get linked() { return linked; }, get reading() { return reading; } };
 }

 async function proxy(h, lifecycle, endpoint, query = '') {
  if (!['emails', 'email'].includes(endpoint)) throw Error('Unsupported support request.');
  const token = root.__REA_PROXY_TOKEN__;
  if (typeof token !== 'string' || !token) throw Error('The Decaid support connection is not available in this page. Open Atelier inside Decaid and refresh.');
  const controller = new AbortController(); lifecycle.controllers.add(controller); const timeout = setTimeout(() => controller.abort(), 45000);
  try {
   const fetcher = h.api.fetcher || root.fetch.bind(root);
   const response = await fetcher(h.api.base + '/api/v1/account/proxy/support/api/' + endpoint + query, { method: 'GET', headers: { Authorization: 'Bearer ' + token }, signal: controller.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
   const text = await response.text(); if (text.length > 1000000) throw Error('The support response is too large.');
   let value; try { value = JSON.parse(text); } catch { value = text.trim(); }
   if (!response.ok || value === 0 || value === '0' || value?.success === false) throw Error(limit(value?.message || value?.error || value?.errorMessage, 300) || (response.status === 401 ? 'Refresh your linked Decent account and try again.' : response.status === 403 ? 'Decaid has not allowed this support request. Review its native account permission prompt.' : 'Decent could not complete the request.'));
   if (endpoint === 'email' && !text.trim()) throw Error('No delivery confirmation was returned. Refresh messages before sending again.');
   return value;
  } catch (error) {
   if (controller.signal.aborted) throw Error(endpoint === 'email' ? 'Delivery was not confirmed in time. Refresh messages before sending again to avoid a duplicate.' : 'The support request timed out. Refresh messages to try again.');
   throw error;
  } finally { clearTimeout(timeout); lifecycle.controllers.delete(controller); }
 }

 function composer(h, parent, name, label) {
  const input = field(h, parent, label, 'textarea', name); input.rows = 7; input.maxLength = 12000; input.placeholder = 'Write here…';
  const toolbar = h.node('div', 'support-editor-tools'); toolbar.setAttribute('aria-label', 'Text formatting');
  for (const [label, before, after] of [['Bold', '**', '**'], ['Italic', '_', '_'], ['List', '\n- ', '']]) {
   toolbar.append(h.button(label, () => {
    const start = input.selectionStart, end = input.selectionEnd, selected = input.value.slice(start, end), replacement = before + (selected || 'text') + after;
    input.setRangeText(replacement, start, end, 'select'); input.focus(); input.dispatchEvent(new Event('input', { bubbles: true }));
   }, 'settings-revert'));
  }
  input.parentElement.append(toolbar, h.node('small', 'support-field-help', 'Markdown is supported. Your text is sent exactly as written.'));
  return input;
 }

 extensions.account = async (panel, h) => {
  const lifecycle = scope(); h.note(panel, 'Use the same Decent account for support and shot sharing.');
  const account = accountCard(panel, h, lifecycle), links = h.node('div', 'support-actions');
  links.append(h.button('Talk to Decent', () => h.select('support')), h.button('Send feedback', () => h.select('feedback'), 'settings-revert')); panel.append(links);
  await account.ready; return lifecycle.dispose;
 };

 extensions.about = (panel, h) => {
  const credit = card(h, panel, 'Atelier Decaid Skin', 'By coffeeianism');
  credit.classList.add('atelier-credit-card');
  h.note(credit, 'Tested on a Samsung Tablet. Layout and performance may vary on Decent’s stock tablet.');
  h.note(credit, 'Made for the moments around a good cup of coffee. Follow @coffeeianism on Instagram for Atelier updates and coffee moments.');
  const actions = h.node('div', 'atelier-credit-actions');
  const links = [
   ['instagram', 'Follow @coffeeianism on Instagram', 'https://www.instagram.com/coffeeianism/'],
   ['coffee', 'Buy Ian a coffee', 'https://ko-fi.com/coffeeianism'],
   ['website', 'Visit the Atelier website', 'https://www.coffeeianism.com/atelier/'],
   ['github', 'View Atelier on GitHub', 'https://github.com/eycprojects/Atelier'],
  ];
  for (const [name, label, url] of links) {
   const link = h.node('a', 'settings-action atelier-support-link atelier-' + name + '-link', label + ' ↗');
   link.href = url;
   link.target = '_blank';
   link.rel = 'noopener noreferrer';
   actions.append(link);
  }
  credit.append(actions);
  h.note(credit, 'If Atelier makes your coffee ritual a little better, you can buy me a coffee. Your support helps me spend more time refining the details, creating new features and making Atelier better for everyone. — Ian');
  h.note(credit, 'A follow, a thoughtful suggestion, or sharing Atelier with a fellow coffee lover helps too.');
  const thanks = card(h, panel, 'Made possible by a remarkable community');
  h.note(thanks, 'Thank you to Decaid, Decent Espresso and the Decent community for building the best coffee machine and a great community. Your creativity, generosity and shared love of coffee make Atelier possible.');
  const streamlineCredit = h.node('p', 'settings-explanation');
  const streamline = h.node('a', 'support-issue-link', 'Streamline.js');
  streamline.href = 'https://github.com/allofmeng/streamline_project';
  streamline.target = '_blank';
  streamline.rel = 'noopener noreferrer';
  streamlineCredit.append('Atelier draws on ', streamline, ' for its translations, settings and recipe editor. Thank you to its contributors.');
  thanks.append(streamlineCredit);
 };

 extensions.quickstart = async (panel, h) => {
  h.note(panel, 'A short guide to using your DE1 through Atelier. Each chapter opens the relevant setting without starting the machine.');
  const chapters = [
   ['01', 'Connect your machine and scale', ['Open Machine to select your DE1 and check its connection. Decaid remembers saved devices.', 'Connect a compatible scale for live weight and stop-at-weight. Its sleep behaviour is controlled in Scale settings.', 'The top bar shows machine readiness and the current scale connection.', 'The blue gauge beside the machine shows the tank level. The gold mark is the refill threshold. Tap the gauge to change its placement or units.'], [['machine','Machine connections'],['scale','Scale connections'],['tank','Water tank']]],
   ['02', 'Choose a recipe and adjust brew temperature', ['Tap a favourite, or use the profile selector to browse all recipes. Press and hold a favourite to arrange the five slots.', 'Use the target-yield bar or − / + to adjust the drink weight for the selected recipe.',
    'On Brew, tap the status dot or machine status text to open Devices. Tap the temperature while the machine is idle or heating to adjust it. The large number on the card is the live reading. The window opens at the first step of the active recipe.',
    'Drag the slider or tap the number to use the keypad. Tap Apply temperature to shift every step equally. Changing the first step from 93°C to 94°C moves a 91°C finish to 92°C.',
    'The saved recipe stays unchanged. The adjustment carries over to your next shots. To restore the original temperatures, select the recipe again on Brew. This also restores its target yield.',
    'To keep the change, open the recipe editor with the pencil on the selected profile. Review the steps and save the recipe or a copy.'], [['profiles','Recipes & profiles'],['temperature','Temperature units']]],
   ['03', 'Prepare and pull a shot', ['Prepare the basket and coffee, lock in the portafilter and place the cup under the group head.', 'Check the machine is ready. With a scale connected, tare it and confirm the target yield before starting.', 'Start brewing changes to Stop when an operation is running. Without working weight feedback, watch the shot and stop manually.', 'If the machine reports that its group-head controller owns starts, use the physical controller. Changing skins does not override that controller state.'], [['flow','Stop-at-target calibration'],['machine-info','Machine information']]],
   ['04', 'Steam, water and flush', ['Tap Steam to request steam. If the group-head guide appears, follow it to start. Once steaming, tap Steam again or use Stop. Stop also ends Flush and Hot water.', 'Adjust each service’s temperature, duration and flow in its own settings page. Machine limits still apply.', 'Purge is optional. Service buttons lets you show it, arrange the controls and choose their colours.'], [['steam','Steam'],['hotwater','Hot water'],['flush','Flush'],['services','Service buttons']]],
   ['05', 'Make Atelier yours', ['Swipe or tap a cup in the cup switcher to select it. Edit the collection to rename and arrange your cups.', 'In Machine appearance, turn on Mirror Atelier screen to show the live Brew dashboard on the 3D tablet. Popups stay private.', 'The sleep clock has nine faces, optional quotes and display-saving choices. Previewing a clock leaves the machine unchanged.'], [['cups','Cup collection'],['appearance','Appearance'],['sleep-clock','Sleep clock']]],
   ['06', 'Navigate and maintain', ['The settings sidebar groups everyday adjustments, connections, calibration and maintenance. Search for a setting by name.', 'Active skin switches interfaces; Decaid settings contains the host app preferences.', 'Cleaning, descaling and transport each have a guided screen. Read its preparation steps and Decent’s machine instructions before starting. During a procedure, use its own progress and stop controls.'], [['skins','Active skin'],['app','Decaid settings'],['clean','Cleaning'],['descale','Descaling'],['transport','Transport']]],
   ['07', 'When something needs attention', ['If a device stays disconnected, open its connection screen and reconnect. Confirm another app or tablet is not holding the machine connection.', 'If a scale drops when the machine sleeps, review Scale while sleeping in Scale settings.', 'A start that only lights the group-head control may be a controller-ownership restriction. Check machine status and the message shown; do not repeatedly retry a start.', 'Use Talk to Decent for a support conversation. Send feedback creates a public issue for the app or interface; optional diagnostics are shown before submission.'], [['machine','Connections'],['support','Talk to Decent'],['feedback','Feedback']]]
  ];
  const guide = h.node('div', 'support-guide');
  for (const [number, title, steps, destinations] of chapters) {
   const chapter = h.node('details', 'support-guide-chapter'), summary = h.node('summary');
   summary.append(h.node('span', 'support-guide-number', number), h.node('strong', '', title)); chapter.append(summary);
   const content = h.node('div', 'support-guide-content'), list = h.node('ol');
   steps.forEach(step => list.append(h.node('li', '', step))); content.append(list);
   const actions = h.node('div', 'support-actions'); destinations.forEach(([id, label]) => actions.append(h.button(label + ' ↗', () => h.select(id), 'settings-revert')));
   content.append(actions); chapter.append(content); guide.append(chapter);
  }
  guide.firstElementChild.open = true; panel.append(guide);
  const references = h.node('div', 'support-actions');
  for (const [label, url] of [['Decent machine quick start ↗','https://decentespresso.com/doc/quickstart/'],['Streamline reference manual ↗','https://github.com/decentespresso/streamline-js/blob/main/README.md']]) { const link = h.node('a','settings-action',label); link.href=url; link.target='_blank'; link.rel='noopener noreferrer'; references.append(link); }
  panel.append(references);
 };

 extensions.support = async (panel, h) => {
  const lifecycle = scope(); h.note(panel, 'Your conversation with the Decent support team. Replies also arrive by email.');
  const accountContainer = h.node('div'); panel.append(accountContainer);
  const conversation = card(h, panel, 'Conversation'), thread = h.node('div', 'support-thread'), threadStatus = h.node('p', 'support-result'), threadActions = h.node('div', 'support-actions');
  thread.setAttribute('aria-label', 'Messages with Decent'); threadStatus.setAttribute('role', 'status');
  const refreshHistory = h.button('Refresh messages ↻', refreshMessages, 'settings-revert'); threadActions.append(refreshHistory); conversation.append(threadActions, thread, threadStatus);
  const compose = card(h, panel, 'New message'), form = h.node('form', 'support-form'), fields = h.node('fieldset'); fields.disabled = true; form.append(fields); compose.append(form);
  const subject = field(h, fields, 'Subject', 'input', 'subject'); subject.maxLength = 160; subject.required = true; subject.placeholder = 'What can we help with?';
  const body = composer(h, fields, 'message', 'Message'); body.required = true;
  const attach = checkbox(h, fields, 'Attach machine information', 'Model, firmware, serial number and Decaid version. Review the details below before sending.', 'attachMachine');
  const attachment = h.node('pre', 'support-attachment'); attachment.hidden = true; fields.append(attachment);
  const actions = h.node('div', 'support-actions'), send = h.button('Send to Decent', () => {}), status = h.node('p', 'support-result'); send.type = 'submit'; send.onclick = null; status.setAttribute('role', 'status'); actions.append(send); fields.append(actions); form.append(status);
  let sending = false, reading = false, received = [], loaded = false, linked = false, attachmentLoading = false, machine = null, app = null, attachmentRevision = 0;
  function controls() { const token = typeof root.__REA_PROXY_TOKEN__ === 'string' && !!root.__REA_PROXY_TOKEN__; fields.disabled = !linked || !token || sending; send.disabled = !linked || !token || sending || attachmentLoading; refreshHistory.disabled = !linked || !token || reading || sending; }
  function paintThread() {
   thread.replaceChildren();
   if (!received.length) { thread.append(h.node('p', 'support-empty', linked ? 'No messages yet. Compose one below to start a conversation.' : 'Your conversation appears after you link your account.')); return; }
   for (const item of received) {
    const bubble = h.node('article', 'support-message' + (item.sender ? '' : ' is-you')), header = h.node('div', 'support-message-meta');
    header.append(h.node('strong', '', item.sender || 'You')); if (item.automatic) header.append(h.node('span', 'support-auto', 'Automatic'));
    if (item.timestamp) header.append(h.node('time', '', new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(item.timestamp * 1000)));
    bubble.append(header); if (item.subject) bubble.append(h.node('h5', '', item.subject)); bubble.append(h.node('p', '', item.body)); thread.append(bubble);
   }
   thread.scrollTop = thread.scrollHeight;
  }
  async function refreshMessages() {
   if (reading || !linked || lifecycle.disposed) return; reading = true; controls(); message(h, threadStatus, 'Loading messages…');
   try { const values = await proxy(h, lifecycle, 'emails'); if (lifecycle.disposed) return; received = normalizeThread(values); loaded = true; paintThread(); message(h, threadStatus, 'Messages are up to date.'); }
   catch (error) { if (!lifecycle.disposed) message(h, threadStatus, error.message, true); }
   finally { reading = false; if (!lifecycle.disposed) controls(); }
  }
  async function readAttachments() {
   const revision = ++attachmentRevision; attachment.hidden = !attach.checked; machine = null; app = null;
   if (!attach.checked) { attachmentLoading = false; controls(); return; }
   attachmentLoading = true; attachment.textContent = 'Reading machine information…'; controls();
   try {
    const results = await Promise.allSettled([h.api.request('/api/v1/machine/info'), h.api.request('/api/v1/info')]);
    if (lifecycle.disposed || revision !== attachmentRevision) return;
    machine = results[0].status === 'fulfilled' ? results[0].value : null; app = results[1].status === 'fulfilled' ? results[1].value : null;
    const text = supportBody('Preview', 'Preview', machine, app).body.split('\n\n---\n')[1];
    attachment.textContent = text || 'Machine information is unavailable. Turn off this attachment to send only your message.';
   } finally { if (revision === attachmentRevision) { attachmentLoading = false; controls(); } }
  }
  attach.addEventListener('change', readAttachments);
  form.addEventListener('submit', async event => {
   event.preventDefault(); if (sending || lifecycle.disposed) return;
   try {
    if (!linked) throw Error('Link and refresh your Decent account before sending.');
    if (attachmentLoading) throw Error('Wait for the machine information to finish loading.');
    if (attach.checked && !machine && !app) throw Error('Machine information is unavailable. Turn off the attachment to send only your message.');
    const payload = supportBody(subject.value, body.value, attach.checked ? machine : null, attach.checked ? app : null);
    sending = true; controls(); send.textContent = 'Sending…'; message(h, status, '');
    await proxy(h, lifecycle, 'email', '?' + new URLSearchParams(payload).toString());
    if (lifecycle.disposed) return;
    subject.value = ''; body.value = ''; message(h, status, 'Message sent. Decent support will reply by email.');
    received.push({ id: 'sent-' + Date.now(), subject: payload.subject, body: payload.body, sender: '', timestamp: Date.now() / 1000 }); paintThread();
   } catch (error) { if (!lifecycle.disposed) message(h, status, error.message, true); }
   finally { sending = false; if (!lifecycle.disposed) { send.textContent = 'Send to Decent'; controls(); } }
  });
  const account = accountCard(accountContainer, h, lifecycle, (value, checking) => {
   linked = value; controls();
   if (!value) { received = []; loaded = false; paintThread(); }
   if (value && !root.__REA_PROXY_TOKEN__) message(h, threadStatus, 'Support messages require Atelier to run inside Decaid with account access.', true);
   else if (value && !loaded && !checking) refreshMessages();
  });
  paintThread(); await account.ready; return lifecycle.dispose;
 };

 extensions.feedback = async (panel, h) => {
  const lifecycle = scope(); h.note(panel, 'Feedback creates a public GitHub issue in Decaid’s repository. Your title and description will be public; keep personal details out of the report.');
  const accountContainer = h.node('div'); panel.append(accountContainer);
  const compose = card(h, panel, 'Write feedback'), form = h.node('form', 'support-form'), fields = h.node('fieldset'); fields.disabled = true; form.append(fields); compose.append(form);
  let type = 'bug', area = 'skin', sending = false, linked = false, pluginsLoaded = false, plugins = [], pluginLoading = false;
  function choices(label, values, selected, choose) {
   const group = h.node('div', 'support-choice-group'); group.append(h.node('h5', '', label)); const row = h.node('div', 'support-choice-grid');
   for (const [id, title, detail] of values) { const b = h.button('', () => { choose(id); row.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.value === id))); }); b.dataset.value = id; b.setAttribute('aria-pressed', String(id === selected)); b.append(h.node('strong', '', title), h.node('span', '', detail)); row.append(b); }
   group.append(row); fields.append(group);
  }
  choices('Category', categories, type, value => { type = value; });
  choices('What is it about?', areas, area, value => { area = value; plugin.parentElement.hidden = value !== 'plugin'; if (value === 'plugin') loadPlugins(); });
  const plugin = field(h, fields, 'Which plugin?', 'select', 'plugin'); plugin.append(h.node('option', '', 'Not sure / not listed')); plugin.options[0].value = ''; plugin.parentElement.hidden = true;
  const title = field(h, fields, 'Title', 'input', 'title'); title.maxLength = 160; title.required = true; title.placeholder = 'A short summary';
  const description = composer(h, fields, 'description', 'Description'); description.required = true; description.placeholder = 'What happened? What did you expect? Include steps to reproduce a problem.';
  const systemInfo = checkbox(h, fields, 'Attach system information', 'Includes Decaid version, platform and OS version.', 'includeSystemInfo');
  const logs = checkbox(h, fields, 'Attach application logs', 'Logs are uploaded to an unlisted Gist linked from the public issue. Anyone with access to the issue can read them.', 'includeLogs');
  const status = h.node('p', 'support-result'), actions = h.node('div', 'support-actions'), submit = h.button('Submit public feedback', () => {}); submit.type = 'submit'; submit.onclick = null; status.setAttribute('role', 'status'); actions.append(submit); fields.append(actions); form.append(status);
  function controls() { fields.disabled = !linked || sending; submit.disabled = !linked || sending; plugin.disabled = pluginLoading; }
  async function loadPlugins() {
   if (pluginsLoaded || pluginLoading) return; pluginLoading = true; controls();
   try { const value = await h.api.request('/api/v1/plugins'); if (lifecycle.disposed) return; if (!Array.isArray(value)) throw Error('The plugin list is unavailable.'); plugins = value.filter(item => item && typeof item.id === 'string').slice(0,100).sort((a,b) => String(a.name || a.id).localeCompare(String(b.name || b.id))); for (const item of plugins) { const option = h.node('option', '', limit(item.name || item.id, 120) + (item.version ? ' · ' + limit(item.version, 60) : '')); option.value = item.id; plugin.append(option); } pluginsLoaded = true; }
   catch (error) { if (!lifecycle.disposed) message(h, status, 'The plugin list could not be loaded. You can name the plugin in your description.', true); }
   finally { pluginLoading = false; if (!lifecycle.disposed) controls(); }
  }
  form.addEventListener('submit', async event => {
   event.preventDefault(); if (sending || lifecycle.disposed) return;
   try {
    if (!linked) throw Error('Link and refresh your Decent account before submitting feedback.');
    const payload = feedbackPayload({ type, area, title: title.value, description: description.value, plugin: plugins.find(item => item.id === plugin.value), includeLogs: logs.checked, includeSystemInfo: systemInfo.checked });
    sending = true; controls(); submit.textContent = 'Submitting…'; message(h, status, '');
    const value = await h.api.request('/api/v1/feedback', 'POST', payload);
    if (lifecycle.disposed) return;
    if (value?.success !== true) throw Error(limit(value?.errorMessage || value?.message || value?.error, 300) || 'Decaid did not confirm that the feedback was submitted.');
    title.value = ''; description.value = ''; message(h, status, 'Feedback submitted.');
    const url = safeIssueUrl(value.issueUrl); if (url) { const link = h.node('a', 'support-issue-link', 'View public issue ↗'); link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; status.append(' ', link); }
   } catch (error) { if (!lifecycle.disposed) message(h, status, error.message + (/time|respond|abort/i.test(error.message) ? ' Submission may still complete. Check your support conversation before trying again.' : ''), true); }
   finally { sending = false; if (!lifecycle.disposed) { submit.textContent = 'Submit public feedback'; controls(); } }
  });
  const account = accountCard(accountContainer, h, lifecycle, value => { linked = value; controls(); });
  await account.ready; return lifecycle.dispose;
 };
})(globalThis);
