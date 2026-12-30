'use strict';
// 웹 방식의 저장소. 프로젝트와 음악, 고른 사진 폴더의 위치를 이 브라우저 안에만 둔다. 사진은 복사하지 않는다
const WebStore = (() => {
  let opened = null;
  const open = () => (opened ??= new Promise((done, stop) => {
    const r = indexedDB.open('image-slider', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('projects', { keyPath: 'id' });
      r.result.createObjectStore('music');  // '@music/이름' → Blob
      r.result.createObjectStore('roots');  // 폴더 이름 → FileSystemDirectoryHandle
    };
    r.onsuccess = () => { r.result.onclose = () => { opened = null; }; done(r.result); };
    r.onerror = () => { opened = null; stop(r.error); };
  }));
  const run = async (store, mode, fn) => {
    const db = await open();
    return new Promise((done, stop) => {
      const t = db.transaction(store, mode);
      const r = fn(t.objectStore(store));
      t.oncomplete = () => done(r.result);
      t.onabort = () => stop(t.error);
    });
  };
  return {
    get: (store, key) => run(store, 'readonly', (s) => s.get(key)),
    all: (store) => run(store, 'readonly', (s) => s.getAll()),
    keys: (store) => run(store, 'readonly', (s) => s.getAllKeys()),
    put: (store, value, key) => run(store, 'readwrite', (s) => s.put(value, key)),
    remove: (store, key) => run(store, 'readwrite', (s) => s.delete(key)),
  };
})();
