import {missions, maxScore} from './missions.js';
import {openDB, loadProfile, saveProfile, loadRecords, saveRecord, deleteRecord, resetAdventure} from './storage.js';
import {compressPhoto} from './photos.js';
import {initOffline} from './offline.js';
initOffline();
const $ = selector => document.querySelector(selector);
let profile;
let records = new Map();
const escapeHTML = text => String(text).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
function message(text, error = false) {
  $('#message').textContent = text;
  $('#message').hidden = !text;
  $('#message').classList.toggle('error', error);
  $('#message').setAttribute('role', error ? 'alert' : 'status');
}
function storageError(error) {
  console.warn('Local storage operation failed:', error.name);
  message('Could not save on this device. Nothing was marked successful. Free some device storage, allow website data, close other tabs and try again. Safari may remove website data; keep important originals in Photos.', true);
}
const photoURLs = new Map();
let busy = false;
let view = 'missions';
let filter = 'all';
function applyFilter() {
  document.querySelectorAll('#mission-list .mission-card').forEach(card => {
    const r = records.get(card.dataset.id);
    const done = !!r && r.status !== 'rejected';
    card.hidden = filter === 'completed' ? !done : filter === 'incomplete' ? done : false;
  });
  document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
}
const thumbnail = m => `<button class="thumb-button" data-enlarge="${m.id}" aria-label="View ${escapeHTML(m.title)} photo"><img src="${photoURLs.get(m.id)}" alt="Your ${escapeHTML(m.title)} discovery"></button>`;
const achievements = [{count:5,icon:'🌱',title:'Junior Explorer'},{count:10,icon:'🔎',title:'Nature Detective'},{count:15,icon:'⛰️',title:'Wilderness Adventurer'},{count:20,icon:'🏆',title:'Nature Champion'}];
const badgeMarkup = count => achievements.map(b => `<div class="badge ${count >= b.count ? 'earned' : ''}"><span aria-hidden="true">${b.icon}</span><strong>${b.title}</strong>${count >= b.count ? 'Earned' : `${b.count} discoveries`}</div>`).join('');
const reviewStatus = r => !r ? 'To discover' : r.status === 'approved' ? 'Approved' : r.status === 'rejected' ? 'Try again — rejected' : 'Pending review';
function showView(next) {
  view = next;
  document.querySelectorAll('.view').forEach(section => { section.hidden = section.id !== view; });
  document.querySelectorAll('[data-view]').forEach(button => { if (button.dataset.view === view) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current'); });
}
function render() {
  for (const url of photoURLs.values()) URL.revokeObjectURL(url);
  photoURLs.clear();
  for (const [id, record] of records) if (record.blob) photoURLs.set(id, URL.createObjectURL(record.blob));
  $('#setup').hidden = !!profile;
  $('#dashboard').hidden = !profile;
  if (!profile) return;
  $('#player-name').textContent = profile.nickname;
  $('#player-avatar').textContent = profile.avatar;
  $('#max-score').textContent = maxScore;
  const submitted = missions.filter(m => records.has(m.id) && records.get(m.id).status !== 'rejected');
  $('#completed').textContent = `${submitted.length} / ${missions.length}`;
  $('#score').textContent = submitted.reduce((sum, m) => sum + m.points, 0);
  $('#progress').max = missions.length;
  $('#progress').value = submitted.length;
  $('#progress-label').textContent = `${missions.length - submitted.length} discoveries still to find`;
  $('#mission-list').innerHTML = missions.map((m, i) => {
    const r = records.get(m.id);
    const status = !r ? 'To discover' : r.status === 'approved' ? 'Approved' : r.status === 'rejected' ? 'Try again — rejected' : 'Pending review';
    return `<article class="mission-card" data-id="${m.id}"><div class="card-top"><span class="mission-icon" aria-hidden="true">${m.icon}</span><span class="point-tag">${m.points} pts</span></div><div class="mission-number">DISCOVERY ${String(i+1).padStart(2,'0')}</div><h3>${escapeHTML(m.title)}</h3><p>${escapeHTML(m.description)}</p><span class="status ${r?.status || ''}">${status}</span>${r ? thumbnail(m) : ''}<label class="camera-button" for="photo-${m.id}">📷 ${r ? 'Retake / replace' : 'Take photo'}<span class="sr-only"> for ${escapeHTML(m.title)}</span></label><input class="file-input" type="file" id="photo-${m.id}" data-mission="${m.id}" accept="image/*" capture="environment">${r ? `<button class="text-button danger" data-action="remove" data-id="${m.id}">Remove photo</button>` : ''}</article>`;
  }).join('');
  const approved = submitted.filter(m => records.get(m.id).status === 'approved');
  const approvedPoints = approved.reduce((sum, m) => sum + (records.get(m.id).adjustedPoints ?? m.points), 0);
  $('#approved-score').textContent = approvedPoints;
  $('#review-summary').textContent = `${submitted.filter(m => records.get(m.id).status === 'pending').length} pending submissions · ${approved.length} approved · ${approvedPoints} approved points`;
  $('#review-list').innerHTML = missions.map(m => {
    const r = records.get(m.id);
    return `<article class="mission-card" data-id="${m.id}"><h3>${m.icon} ${escapeHTML(m.title)}</h3><p>${escapeHTML(m.description)} Base: ${m.points} points.</p><span class="status ${r?.status || ''}">${reviewStatus(r)}</span>${r ? `${thumbnail(m)}<div class="review-actions"><button data-action="approve" data-id="${m.id}">Approve</button><button data-action="reject" data-id="${m.id}" class="danger">Reject</button></div><label class="adjust-label" for="adjust-${m.id}">Points for ${escapeHTML(m.title)}</label><div class="adjust-row"><input id="adjust-${m.id}" type="number" min="0" max="999" step="1" value="${r.adjustedPoints ?? m.points}"><button data-action="adjust" data-id="${m.id}">Save points</button></div><small>Whole numbers 0–999. Counted only when approved.</small>` : '<small>No photo yet.</small>'}</article>`;
  }).join('');
  $('#gallery-list').innerHTML = missions.filter(m => records.has(m.id)).map(m => {
    const r = records.get(m.id);
    return `<article class="mission-card" data-id="${m.id}">${thumbnail(m)}<h3>${m.icon} ${escapeHTML(m.title)}</h3><p>${m.points} base points · ${r.status === 'approved' ? (r.adjustedPoints ?? m.points) : 0} approved points</p><span class="status ${r.status}">${reviewStatus(r)}</span></article>`;
  }).join('') || '<p class="empty">Your first discovery belongs here. Take a photo on a mission to begin!</p>';
  $('#badges').innerHTML = badgeMarkup(submitted.length);
  $('#results-content').innerHTML = `<div class="result-card"><div class="eyebrow">YOUR ADVENTURE, AT A GLANCE</div><div class="trophy" aria-hidden="true">🏆</div><h2>${escapeHTML(profile.avatar)} ${escapeHTML(profile.nickname)}</h2><div id="result-score" class="result-score">${approvedPoints}</div><p>Final approved points · ${maxScore} maximum base score</p><p><strong id="result-submitted">${submitted.length}</strong> / ${missions.length} submitted · <strong id="result-approved">${approved.length}</strong> approved</p><p>${submitted.length - approved.length} awaiting review. Rejected photos do not count as submitted or earn points. Manual adjustments can change the final score beyond the base maximum.</p><div class="badges">${badgeMarkup(submitted.length)}</div><p>Compare this screen with the other iPads — games do not sync.</p></div>`;
  applyFilter();
  showView(view);
}
document.addEventListener('click', async event => {
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) { filter = filterButton.dataset.filter; applyFilter(); return; }
  const enlarge = event.target.closest('[data-enlarge]');
  if (enlarge) {
    const m = missions.find(m => m.id === enlarge.dataset.enlarge);
    $('#photo-title').textContent = m.title;
    $('#full-photo').src = photoURLs.get(m.id);
    $('#full-photo').alt = `Your ${m.title} discovery`;
    $('#photo-dialog').showModal(); return;
  }
  const tab = event.target.closest('[data-view]');
  if (tab) { showView(tab.dataset.view); return; }
  const button = event.target.closest('button[data-action]');
  if (!button || busy) return;
  const r = records.get(button.dataset.id);
  if (!r) return;
  if (button.dataset.action === 'remove') {
    if (!confirm('Remove this photo and its points? This cannot be undone.')) return;
    busy = true;
    try { await deleteRecord(r.id); records.delete(r.id); render(); message('Photo removed from this device.'); }
    catch (error) { storageError(error); }
    finally { busy = false; }
    return;
  }
  const next = {...r};
  if (button.dataset.action === 'adjust') {
    const input = $(`#adjust-${r.id}`);
    const points = Number(input.value);
    if (input.value === '' || !Number.isInteger(points) || points < 0 || points > 999) {
      message('Use a whole number from 0 to 999 for points.', true); input.focus(); return;
    }
    next.adjustedPoints = points;
  } else { next.status = button.dataset.action === 'approve' ? 'approved' : 'rejected'; }
  busy = true; button.disabled = true;
  try { await saveRecord(next); records.set(next.id, next); render(); message('Review saved on this device.'); }
  catch (error) { storageError(error); }
  finally { busy = false; button.disabled = false; }
});
$('#reset-button').addEventListener('click', () => {
  if (busy) { message('Please wait for your discovery to finish saving.'); return; }
  $('#reset-dialog').showModal();
  $('#cancel-reset').focus();
});
$('#cancel-reset').addEventListener('click', () => $('#reset-dialog').close());
$('#confirm-reset').addEventListener('click', async () => {
  if (busy) return;
  busy = true; $('#confirm-reset').disabled = true;
  try {
    await resetAdventure();
    records.clear(); profile = undefined; filter = 'all'; view = 'missions';
    $('#profile-form').reset(); $('#reset-dialog').close(); render();
    message('A fresh trail awaits. Your previous adventure was deleted from this device.');
    $('#nickname').focus();
  } catch (error) { storageError(error); }
  finally { busy = false; $('#confirm-reset').disabled = false; }
});
$('#close-photo').addEventListener('click', () => $('#photo-dialog').close());
$('#photo-dialog').addEventListener('close', () => $('#full-photo').removeAttribute('src'));
$('#profile-form').addEventListener('submit', async event => {
  event.preventDefault();
  const nickname = $('#nickname').value.trim();
  if (!nickname) { message('Choose a nickname before starting.', true); $('#nickname').focus(); return; }
  const next = {nickname, avatar: new FormData(event.target).get('avatar')};
  const button = event.target.querySelector('button'); button.disabled = true;
  try { await saveProfile(next); profile = next; message(''); render(); }
  catch (error) { storageError(error); }
  finally { button.disabled = false; }
});
document.addEventListener('change', async event => {
  const input = event.target.closest('input[data-mission]');
  if (!input || !input.files?.length) return;
  const file = input.files[0]; input.value = '';
  if (busy) { message('Please wait for your last discovery to finish saving.'); return; }
  busy = true; input.disabled = true;
  message('Preparing your photo on this device…');
  try {
    let blob;
    try { blob = await compressPhoto(file); }
    catch (error) { message(error.message, true); return; }
    const record = {id: input.dataset.mission, blob, status:'pending', updatedAt:Date.now()};
    await saveRecord(record);
    records.set(record.id, record);
    render();
    const allDone = missions.every(m => records.has(m.id) && records.get(m.id).status !== 'rejected');
    message(allDone ? '🏆 All 20 discoveries! You are a Nature Champion. Time to celebrate — and ask a grown-up to review your adventure!' : 'Discovery saved! A grown-up can review it when you are ready.');
    if (allDone) { $('.hero').classList.remove('celebrate'); void $('.hero').offsetWidth; $('.hero').classList.add('celebrate'); }
  } catch (error) { storageError(error); }
  finally { busy = false; input.disabled = false; }
});
async function boot() {
  try {
    await openDB();
    profile = await loadProfile();
    records = new Map((await loadRecords()).map(record => [record.id, record]));
    render();
  } catch (error) { $('#setup').hidden = false; $('#profile-form button').disabled = true; storageError(error); }
}
boot();
