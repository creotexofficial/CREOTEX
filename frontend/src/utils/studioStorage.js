// Client-side persistence for Custom 3D Printing Studio (IndexedDB for binary CAD files + localStorage for settings)

const DB_NAME = 'creotex_c3d_studio_db';
const STORE_NAME = 'files';
const FILE_KEY = 'active_cad';
const STATE_STORAGE_KEY = 'creotex_c3d_studio_state_v1';

function openStudioDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

/**
 * Persist an uploaded File (.STL, .STEP, .3MF, Image) in IndexedDB so it survives page reloads.
 */
export async function saveUploadedFileToDb(file) {
  if (!file) return false;
  try {
    const db = await openStudioDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(
        {
          blob: file,
          name: file.name,
          type: file.type || 'application/octet-stream',
          size: file.size,
          lastModified: file.lastModified || Date.now()
        },
        FILE_KEY
      );
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Restore the last uploaded File from IndexedDB after reload or navigation.
 */
export async function loadUploadedFileFromDb() {
  try {
    const db = await openStudioDb();
    const record = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(FILE_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!record || !record.blob || !record.name) return null;
    return new File([record.blob], record.name, {
      type: record.type || 'application/octet-stream',
      lastModified: record.lastModified || Date.now()
    });
  } catch {
    return null;
  }
}

/**
 * Remove any persisted CAD file from IndexedDB when the user clicks Clear or switches to a demo model.
 */
export async function clearUploadedFileFromDb() {
  try {
    const db = await openStudioDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(FILE_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Safe no-op if storage is unavailable
  }
}

export function saveStudioState(stateObj) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(stateObj));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

export function loadStudioState() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}
