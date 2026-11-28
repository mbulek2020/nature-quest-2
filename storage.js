// No localStorage: both profile and photos live in IndexedDB.
let connection;
export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nature-quest-2', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile');
      if (!db.objectStoreNames.contains('missions')) db.createObjectStore('missions', {keyPath:'id'});
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Close other Nature Quest tabs and retry.'));
    request.onsuccess = () => {
      connection = request.result;
      connection.onversionchange = () => { connection.close(); location.reload(); };
      resolve(connection);
    };
  });
}
export function transaction(store, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = connection.transaction(store, mode);
    let result;
    const request = action(tx.objectStore(store));
    request.onsuccess = () => { result = request.result; };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(tx.error || new Error('Storage operation cancelled.'));
    tx.onerror = () => {}; // onabort is the authoritative failure, not request success.
  });
}
export const loadProfile = () => transaction('profile', 'readonly', store => store.get('player'));
export const saveProfile = profile => transaction('profile', 'readwrite', store => store.put(profile, 'player'));
export const loadRecords = () => transaction('missions', 'readonly', store => store.getAll());
export const saveRecord = record => transaction('missions', 'readwrite', store => store.put(record));
export const deleteRecord = id => transaction('missions', 'readwrite', store => store.delete(id));
export function resetAdventure() {
  return new Promise((resolve, reject) => {
    const tx = connection.transaction(['profile', 'missions'], 'readwrite');
    tx.objectStore('profile').clear();
    tx.objectStore('missions').clear();
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error('Reset cancelled.'));
    tx.onerror = () => {};
  });
}
