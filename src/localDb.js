const DB_NAME = 'study-desk-local-db';
const DB_VERSION = 1;
const PLAN_STORE = 'plans';
const NOTE_STORE = 'notes';
const NOTE_ID = 'main-note';

function openDb() {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PLAN_STORE)) {
        db.createObjectStore(PLAN_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(NOTE_STORE)) {
        db.createObjectStore(NOTE_STORE, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getStore(storeName, mode = 'readonly') {
  const db = await openDb();
  const transaction = db.transaction(storeName, mode);
  return transaction.objectStore(storeName);
}

export async function getPlansFromDb() {
  const store = await getStore(PLAN_STORE);
  return requestToPromise(store.getAll());
}

export async function replacePlansInDb(plans) {
  const store = await getStore(PLAN_STORE, 'readwrite');
  await requestToPromise(store.clear());
  await Promise.all(plans.map((plan) => requestToPromise(store.put(plan))));
}

export async function getNoteFromDb() {
  const store = await getStore(NOTE_STORE);
  const record = await requestToPromise(store.get(NOTE_ID));
  return record?.content ?? null;
}

export async function saveNoteToDb(content) {
  const store = await getStore(NOTE_STORE, 'readwrite');
  return requestToPromise(
    store.put({
      id: NOTE_ID,
      content,
      updatedAt: new Date().toISOString(),
    }),
  );
}
