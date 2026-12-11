// Dedicated development-only database. Never used for player saves.
const NAME = 'infinite-castle-v0-smoke';
const STORE = 'checks';
const KEY = 'marker';

function open() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('瀏覽器不提供 IndexedDB'));
    const request = indexedDB.open(NAME, 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => blocked ? request.result.close() : resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => { blocked = true; reject(new Error('資料庫被其他頁面占用')); };
  });
}

async function access(mode, operation = () => {}) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = operation(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error || new Error('資料庫操作中止'));
    });
  } finally {
    db.close();
  }
}

export const checkStorage = () => access('readonly');
export const writeMarker = (record) => access('readwrite', (store) => store.put(record, KEY));
export const readMarker = () => access('readonly', (store) => store.get(KEY));
