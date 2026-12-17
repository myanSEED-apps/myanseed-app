const DB_NAME = "myanseed-offline";
const DB_VERSION = 1;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("sessions"))
        db.createObjectStore("sessions", { keyPath: "id" });
      if (!db.objectStoreNames.contains("events")) {
        const events = db.createObjectStore("events", { keyPath: "eventId" });
        events.createIndex("by-state", "syncState");
        events.createIndex("by-session", "sessionId");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction(storeName, mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const result = operation(transaction.objectStore(storeName));
    transaction.oncomplete = () => {
      db.close();
      resolve(result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function cacheOfflineSession(session) {
  return transaction("sessions", "readwrite", (store) =>
    store.put({ ...session, cachedAt: new Date().toISOString() }),
  );
}

export async function getOfflineSession(sessionId) {
  return transaction(
    "sessions",
    "readonly",
    (store) =>
      new Promise((resolve) => {
        const request = store.get(sessionId);
        request.onsuccess = () => resolve(request.result || null);
      }),
  );
}

export async function listOfflineSessions() {
  return transaction(
    "sessions",
    "readonly",
    (store) =>
      new Promise((resolve) => {
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
      }),
  );
}

export async function removeOfflineSession(sessionId) {
  return transaction("sessions", "readwrite", (store) =>
    store.delete(sessionId),
  );
}

export async function queueAttendanceEvent(event) {
  const record = {
    ...event,
    syncState: "pending",
    queuedAt: new Date().toISOString(),
  };
  await transaction("events", "readwrite", (store) => store.put(record));
  return record;
}

export async function listPendingAttendanceEvents() {
  return transaction(
    "events",
    "readonly",
    (store) =>
      new Promise((resolve) => {
        const request = store.getAll();
        request.onsuccess = () =>
          resolve(
            (request.result || []).filter(
              (event) => event.syncState !== "synced",
            ),
          );
      }),
  );
}

export async function markAttendanceEvent(eventId, syncState, error = null) {
  const current = await transaction(
    "events",
    "readonly",
    (store) =>
      new Promise((resolve) => {
        const request = store.get(eventId);
        request.onsuccess = () => resolve(request.result);
      }),
  );
  if (!current) return;
  return transaction("events", "readwrite", (store) =>
    store.put({
      ...current,
      syncState,
      error,
      syncedAt:
        syncState === "synced" ? new Date().toISOString() : current.syncedAt,
    }),
  );
}

export async function pendingAttendanceCount() {
  return (await listPendingAttendanceEvents()).filter(
    (event) => event.syncState === "pending" || event.syncState === "failed",
  ).length;
}

export function makeAttendanceEvent({
  programId,
  sessionId,
  traineeId,
  staffId,
  deviceId,
  status,
  source,
  baseRevision = null,
}) {
  return {
    eventId: crypto.randomUUID(),
    programId,
    sessionId,
    traineeId,
    staffId,
    deviceId,
    status,
    source,
    clientRecordedAt: new Date().toISOString(),
    baseRevision,
  };
}

export function getDeviceId() {
  const key = "myanseed-offline-device-id";
  let value = localStorage.getItem(key);
  if (!value) {
    value = crypto.randomUUID();
    localStorage.setItem(key, value);
  }
  return value;
}

export async function clearExpiredOfflineData(maxAgeDays = 14) {
  const cutoff = Date.now() - maxAgeDays * 24 * 60 * 60 * 1000;
  const sessions = await listOfflineSessions();
  await Promise.all(
    sessions
      .filter((session) => Date.parse(session.cachedAt || 0) < cutoff)
      .map((session) => removeOfflineSession(session.id)),
  );
}
