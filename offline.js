// A controlled page plus an explicit full-cache acknowledgement is required.
const indicator = document.querySelector('#offline-status');
let checking = false;
function show(ready, text) {
  indicator.classList.toggle('ready', ready);
  indicator.textContent = text || (ready ? (navigator.onLine ? '✓ Offline ready' : '✓ Offline ready · offline now') : 'Offline not ready · reconnect & reload');
}
async function check(repair = false) {
  if (checking) return;
  const controller = navigator.serviceWorker.controller;
  if (!controller) { show(false); return; }
  checking = true;
  try {
    const ready = await new Promise(resolve => {
      const channel = new MessageChannel();
      const timer = setTimeout(() => { channel.port1.close(); resolve(false); }, 5000);
      channel.port1.onmessage = event => { clearTimeout(timer); channel.port1.close(); resolve(event.data?.ready === true); };
      controller.postMessage({type:'CHECK_OFFLINE', repair: repair === true && navigator.onLine}, [channel.port2]);
    });
    show(ready);
  } catch { show(false); }
  finally { checking = false; }
}
export async function initOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) {
    show(false, 'Offline unavailable · use HTTPS'); return;
  }
  show(false, 'Preparing offline adventure…');
  navigator.serviceWorker.addEventListener('controllerchange', () => check(true));
  window.addEventListener('online', () => check(true));
  window.addEventListener('offline', () => check(false));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  const timeout = setTimeout(() => show(false), 12000);
  try {
    const registration = await navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'});
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant') { clearTimeout(timeout); show(false); }
        if (worker.state === 'installed' && registration.waiting) {
          // Old cache remains usable; closing all windows activates the update.
          document.querySelector('footer').title = 'An app update is ready. Close all Nature Quest windows and reopen to update. Your discoveries will be kept.';
        }
      });
    });
    await navigator.serviceWorker.ready;
    clearTimeout(timeout);
    await check(true);
  } catch {
    clearTimeout(timeout);
    // Existing offline installation can still be healthy when update checks fail.
    if (navigator.serviceWorker.controller) await check(true); else show(false);
  }
}
