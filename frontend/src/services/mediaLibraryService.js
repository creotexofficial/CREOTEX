import { api } from './api';

const isRemoteAssetId = (id) => {
  const s = String(id || '');
  return Boolean(s && !s.startsWith('media-') && !s.startsWith('db-'));
};

// Clear any legacy local IndexedDB store so images are NEVER kept locally in the browser
if (typeof indexedDB !== 'undefined') {
  try {
    indexedDB.deleteDatabase('creotex_media_library_db');
  } catch {
    // ignore cleanup errors
  }
}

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

const mapServerAsset = (item) => ({
  id: item._id || item.id,
  name: item.name,
  url: item.url,
  width: item.width || 0,
  height: item.height || 0,
  sizeBytes: item.sizeBytes || (item.url ? item.url.length : 0),
  mimeType: item.mimeType || 'image/jpeg',
  source: item.source || 'Library',
  createdAt: item.createdAt || new Date().toISOString()
});

let cachedAssets = null;
let inFlightListPromise = null;

if (typeof window !== 'undefined') {
  window.addEventListener('creotex:clear-media-cache', () => {
    cachedAssets = null;
    inFlightListPromise = null;
  });
}

export const mediaLibraryService = {
  getCached() {
    return cachedAssets;
  },

  invalidateCache() {
    cachedAssets = null;
  },

  // Fetch from MongoDB once per session and cache in memory across admin tab switches
  async list({ forceRefresh = false } = {}) {
    if (!forceRefresh && cachedAssets !== null) {
      return cachedAssets;
    }
    if (!forceRefresh && inFlightListPromise) {
      return inFlightListPromise;
    }
    inFlightListPromise = (async () => {
      const res = await api.media.getAll();
      if (!res?.success || !Array.isArray(res.data)) {
        throw new Error(res?.message || 'Failed to load images from MongoDB.');
      }
      const mapped = res.data.map(mapServerAsset);
      cachedAssets = mapped;
      return mapped;
    })();
    try {
      return await inFlightListPromise;
    } finally {
      inFlightListPromise = null;
    }
  },

  // Upload strictly to MongoDB in small chunks of 3 (throws on failure, never saves locally only)
  async uploadBatch(items) {
    if (!Array.isArray(items) || items.length === 0) return [];
    const savedAll = [];
    for (let i = 0; i < items.length; i += 3) {
      const chunk = items.slice(i, i + 3);
      const res = await api.media.uploadBatch(chunk);
      if (!res?.success || !Array.isArray(res.data)) {
        throw new Error(res?.message || 'MongoDB image upload failed.');
      }
      savedAll.push(...res.data.map(mapServerAsset));
    }
    if (cachedAssets !== null && savedAll.length > 0) {
      const existingKeys = new Set(cachedAssets.map((a) => a.id || a.url));
      const fresh = savedAll.filter((a) => !existingKeys.has(a.id || a.url));
      cachedAssets = [...fresh, ...cachedAssets];
    }
    return savedAll;
  },

  // Register any admin-uploaded image (Hero, Filament, Product, Library) in the unified MediaAsset DB
  async saveSingleToDatabase(item) {
    if (!item?.url) return null;
    const saved = await this.uploadBatch([item]);
    return saved[0] || null;
  },

  async updateAsset(id, oldUrl, patch) {
    if (!isRemoteAssetId(id)) {
      throw new Error('Missing database asset ID.');
    }
    const res = await api.media.update(id, patch);
    if (!res?.success) {
      throw new Error(res?.message || 'Failed to update image in MongoDB.');
    }
    const updated = res.data ? mapServerAsset(res.data) : null;
    if (cachedAssets !== null && updated) {
      cachedAssets = cachedAssets.map((a) =>
        a.id === id || (oldUrl && a.url === oldUrl) ? updated : a
      );
    }
    return updated;
  },

  async deleteAsset(id, url) {
    if (isRemoteAssetId(id)) {
      await api.media.delete(id);
    } else if (url) {
      await api.media.deleteByUrl(url);
    }
    if (cachedAssets !== null) {
      cachedAssets = cachedAssets.filter((a) => {
        if (isRemoteAssetId(id) && a.id === id) return false;
        if (url && a.url === url) return false;
        return true;
      });
    }
  }
};
