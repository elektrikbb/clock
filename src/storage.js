const keys = [
  "orbit1",
  "orbitCalendar",
  "orbitPins",
  "orbitTasks",
  "orbitBoard",
  "orbitChime",
];
function notice(message) {
  let el = document.getElementById("storageNotice");
  if (!el) {
    el = document.createElement("div");
    el.id = "storageNotice";
    el.setAttribute("role", "alert");
    el.style.cssText =
      "position:fixed;bottom:12px;left:5%;max-width:90%;background:#fff0ce;color:#693d00;padding:12px;border-radius:10px;z-index:1000";
    document.body.append(el);
  }
  el.textContent = message;
}
function legacy() {
  return Object.fromEntries(
    keys.map((key) => [key, localStorage.getItem(key)]),
  );
}
function connect() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("OrbitClock", 1);
    request.onblocked = () =>
      notice("Close other Orbit tabs to finish opening your saved data.");
    request.onerror = () => reject(request.error);
    request.onupgradeneeded = () => {
      // Copy and verify inside the version transaction. Aborting rolls back the entire import.
      const store = request.result.createObjectStore("data");
      if (localStorage.orbitMigrated) {
        request.transaction.abort();
        return;
      }
      for (const [key, value] of Object.entries(legacy())) {
        if (value === null) continue;
        JSON.parse(value);
        store.add(value, key);
        const check = store.get(key);
        check.onsuccess = () => {
          if (check.result !== value) request.transaction.abort();
        };
      }
    };
    request.onsuccess = () => resolve(request.result);
  });
}
function read(db) {
  return new Promise((resolve, reject) => {
    const data = {};
    const tx = db.transaction("data");
    tx.onabort = () => reject(tx.error);
    tx.oncomplete = () => resolve(data);
    for (const key of keys) {
      const request = tx.objectStore("data").get(key);
      request.onsuccess = () => (data[key] = request.result);
    }
  });
}
export async function openStorage() {
  let db, data;
  try {
    db = await connect();
    data = await read(db);
    document.getElementById("storageNotice")?.remove();
    db.onversionchange = () => {
      db.close();
      notice("Reload Orbit to continue saving changes.");
    };
    try {
      localStorage.orbitMigrated = "1";
    } catch {}
  } catch (error) {
    db?.close();
    db = null;
    try {
      // A post-migration failure must never reopen a stale backup for editing.
      if (localStorage.orbitMigrated) throw error;
      data = legacy();
      Object.values(data).forEach((value) => JSON.parse(value));
      notice("IndexedDB unavailable. Saving in localStorage until you reload.");
    } catch {
      notice(
        "Could not open saved data. Check browser storage permissions and reload. Your saved data has not been replaced.",
      );
      throw error;
    }
  }
  const failed = () =>
    notice(
      "Changes could not be saved. Keep this tab open and check browser storage space and permissions.",
    );
  function write(values) {
    try {
      if (!db) {
        if (localStorage.orbitMigrated) return failed();
        for (const [key, value] of Object.entries(values))
          localStorage.setItem(key, JSON.stringify(value));
        return;
      }
      const tx = db.transaction("data", "readwrite");
      tx.onabort = failed;
      try {
        for (const [key, value] of Object.entries(values))
          tx.objectStore("data").put(
            key === "orbitBoard" || key === "orbitChime"
              ? value
              : JSON.stringify(value),
            key,
          );
      } catch {
        tx.abort();
        failed();
      }
    } catch {
      failed();
    }
  }
  return { data, write, supportsBlobs: !!db };
}
