export function record(page, key, value) {
  return page.evaluate(
    ([key, value]) =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open("OrbitClock");
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const db = open.result;
          const tx = db.transaction("data", "readwrite");
          const store = tx.objectStore("data");
          if (value !== undefined) store.put(JSON.stringify(value), key);
          const req = store.get(key);
          tx.oncomplete = () => {
            db.close();
            resolve(JSON.parse(req.result ?? "null"));
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    [key, value],
  );
}
