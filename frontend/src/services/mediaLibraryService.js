import { api } from './api';

const DB_NAME = 'creotex_media_library_db';
const DB_VERSION = 1;
const STORE_NAME = 'assets';

/**
 * Lightweight IndexedDB wrapper so uploaded/edited image binaries NEVER bloat localStorage
 * or slow down customer storefront loads.
 */
const openMediaDb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error || new Error('IndexedDB open failed'));
  });

const idbGetAll = async () => {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
};

const idbPutMany = async (items) => {
  try {
    const db = await openMediaDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      items.forEach((item) => {
        if (item && item.id) store.put(item);
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore fallback errors
  }
};

const idbDeleteByIdOrUrl = async (id, url) => {
  try {
    const all = await idbGetAll();
    const db = await openMediaDb();
    await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      all.forEach((item) => {
        if ((id && item.id === id) || (url && item.url === url)) {
          store.delete(item.id);
        }
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore
  }
};

/**
 * Compress an image file cleanly using HTML5 canvas (max 960px dimension)
 * Keeps payload tiny (~40-100KB) for fast batch uploads (10-30+ images at once).
 */
export const compressImageFile = (file, maxDim = 960, quality = 0.84) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = (ev) => {
      const rawUrl = ev.target?.result;
      if (!rawUrl || typeof rawUrl !== 'string') {
        reject(new Error('Invalid image data'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const origW = width;
        const origH = height;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({
            name: file.name,
            url: rawUrl,
            width: origW,
            height: origH,
            mimeType: file.type || 'image/jpeg',
            sizeBytes: rawUrl.length
          });
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const keepPng = file.type === 'image/png' && file.size < 220 * 1024;
        const mimeType = keepPng ? 'image/png' : 'image/jpeg';
        const outUrl = keepPng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality);
        const finalUrl = outUrl.length < rawUrl.length ? outUrl : rawUrl;
        resolve({
          name: file.name.replace(/\.[^.]+$/, ''),
          url: finalUrl,
          width: canvas.width,
          height: canvas.height,
          mimeType,
          sizeBytes: finalUrl.length
        });
      };
      img.onerror = () =>
        resolve({
          name: file.name,
          url: rawUrl,
          width: 0,
          height: 0,
          mimeType: file.type || 'image/jpeg',
          sizeBytes: rawUrl.length
        });
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });

export const mediaLibraryService = {
  async list() {
    const localAssets = await idbGetAll();
    try {
      const res = await api.media.getAll();
      if (res?.success && Array.isArray(res.data)) {
        const remote = res.data.map((item) => ({
          id: item._id || item.id,
          name: item.name,
          url: item.url,
          width: item.width || 0,
          height: item.height || 0,
          sizeBytes: item.sizeBytes || (item.url ? item.url.length : 0),
          mimeType: item.mimeType || 'image/jpeg',
          createdAt: item.createdAt || new Date().toISOString()
        }));
        const remoteUrls = new Set(remote.map((r) => r.url));
        const localOnly = localAssets.filter((l) => !remoteUrls.has(l.url));
        return [...remote, ...localOnly];
      }
    } catch {
      // Fallback to IndexedDB when backend offline
    }
    return localAssets.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  },

  async uploadBatch(items) {
    const now = new Date().toISOString();
    const localItems = items.map((item, idx) => ({
      id: `media-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      name: item.name || `Image ${idx + 1}`,
      url: item.url,
      width: item.width || 0,
      height: item.height || 0,
      sizeBytes: item.sizeBytes || (item.url ? item.url.length : 0),
      mimeType: item.mimeType || 'image/jpeg',
      source: 'Library',
      createdAt: now
    }));

    try {
      const res = await api.media.uploadBatch(items);
      if (res?.success && Array.isArray(res.data)) {
        const saved = res.data.map((d) => ({
          id: d._id || d.id,
          name: d.name,
          url: d.url,
          width: d.width || 0,
          height: d.height || 0,
          sizeBytes: d.sizeBytes || 0,
          mimeType: d.mimeType || 'image/jpeg',
          source: d.source || 'Library',
          createdAt: d.createdAt || now
        }));
        await idbPutMany(saved);
        return saved;
      }
    } catch {
      // Save locally in IndexedDB so it works in hybrid offline mode too
    }
    await idbPutMany(localItems);
    return localItems;
  },

  async updateAsset(id, oldUrl, patch) {
    const existing = await idbGetAll();
    const target = existing.find((a) => (id && a.id === id) || (oldUrl && a.url === oldUrl));
    if (target) {
      await idbPutMany([{ ...target, ...patch, id: target.id }]);
    }
    if (id && !String(id).startsWith('media-') && !String(id).startsWith('db-')) {
      try {
        await api.media.update(id, patch);
      } catch {
        // ignore if offline
      }
    }
  },

  async deleteAsset(id, url) {
    await idbDeleteByIdOrUrl(id, url);
    try {
      if (id && !String(id).startsWith('media-') && !String(id).startsWith('db-')) {
        await api.media.delete(id);
      } else if (url) {
        await api.media.deleteByUrl(url);
      }
    } catch {
      // ignore if offline
    }
  }
};

