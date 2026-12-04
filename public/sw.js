const SHARE_DB_NAME = 'ezetu-share-db';
const SHARE_STORE_NAME = 'shared-files';
const SHARE_KEY = 'pending-photo';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function saveSharedFile(file) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SHARE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
        db.createObjectStore(SHARE_STORE_NAME);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(SHARE_STORE_NAME, 'readwrite');
      tx.objectStore(SHARE_STORE_NAME).put(file, SHARE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
    req.onerror = () => reject(req.error);
  });
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          let file = formData.get('photo');
          if (!(file instanceof File)) {
            for (const val of formData.values()) {
              if (val instanceof File && val.type.startsWith('image/')) {
                file = val;
                break;
              }
            }
          }
          if (file instanceof File) {
            await saveSharedFile(file);
          }
        } catch (err) {
          console.error('[Ezetu SW] Error al recibir foto compartida:', err);
        }
        return Response.redirect('/?shared=1', 303);
      })(),
    );
  }
});