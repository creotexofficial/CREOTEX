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
  colorName: item.colorName || '',
  hexCode: item.hexCode || '',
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

export const normalizeHexCode = (hex) => {
  if (!hex || typeof hex !== 'string') return '';
  let clean = hex.trim().toLowerCase();
  if (!clean) return '';
  if (!clean.startsWith('#')) clean = `#${clean}`;
  if (/^#[0-9a-f]{3}$/i.test(clean)) {
    clean = `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
  }
  return /^#[0-9a-f]{6}$/i.test(clean) ? clean.toUpperCase() : '';
};

/**
 * Extract a #RRGGBB or #RGB hex code embedded inside a filename or title (e.g. "Light Gray #D1D5DB.png").
 */
const extractHexFromText = (text) => {
  if (!text || typeof text !== 'string') return '';
  const match = text.match(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/i);
  return match ? normalizeHexCode(match[0]) : '';
};

const normalizeNameTokens = (text) =>
  String(text || '')
    .replace(/\.[a-z0-9]{2,5}$/i, '')
    .replace(/#([0-9a-f]{6}|[0-9a-f]{3})(?![0-9a-f])/gi, ' ')
    .replace(/[_\-()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const COMMON_FILAMENT_HEX_MAP = {
  'pitch black': '#111111',
  black: '#111111',
  'jet black': '#0F172A',
  'matte black': '#18181B',
  'pure white': '#FFFFFF',
  'vivid white': '#F8FAFC',
  'bone white': '#F5F0EB',
  'warm white': '#FAF5EB',
  white: '#FFFFFF',
  silver: '#C0C0C0',
  'metallic silver': '#CBD5E1',
  'silver gray': '#94A3B8',
  'silver grey': '#94A3B8',
  'light gray': '#D1D5DB',
  'light grey': '#D1D5DB',
  'dark gray': '#4B5563',
  'dark grey': '#4B5563',
  'slate gray': '#64748B',
  'slate grey': '#64748B',
  'graphite charcoal': '#374151',
  charcoal: '#374151',
  gray: '#6B7280',
  grey: '#6B7280',
  'crimson red': '#DC2626',
  red: '#DC2626',
  'dark maroon': '#881337',
  maroon: '#881337',
  'royal blue': '#1D4ED8',
  'light blue': '#38BDF8',
  'sky blue': '#38BDF8',
  'ocean blue': '#0284C7',
  'deep navy': '#1E1B4B',
  'navy blue': '#1E3A8A',
  blue: '#2563EB',
  cyan: '#06B6D4',
  'pacific cyan': '#06B6D4',
  teal: '#0D9488',
  'dark teal': '#0F766E',
  green: '#16A34A',
  'emerald green': '#047857',
  'olive green': '#4D7C0F',
  'army green': '#3F4E3A',
  'light green': '#4ADE80',
  'neon green': '#22C55E',
  yellow: '#EAB308',
  'lemon yellow': '#FACC15',
  'sunburst yellow': '#EAB308',
  orange: '#EA580C',
  'signal orange': '#EA580C',
  'rust orange': '#C2410C',
  pink: '#EC4899',
  'blush pink': '#F472B6',
  purple: '#7C3AED',
  'electric purple': '#7C3AED',
  violet: '#7C3AED',
  magenta: '#E11D48',
  gold: '#D97706',
  'metallic gold': '#D97706',
  bronze: '#92400E',
  'antique bronze': '#713F12',
  brown: '#78350F',
  'earth brown': '#92400E',
  'deep chocolate': '#451A03'
};

/**
 * Resolve clean Color Name & Hex Code from a Media Library asset, falling back to
 * embedded #hex in filename/label, provided category color palette, or standard color map.
 */
export const resolveAssetColorMeta = (asset, fallbackColors = []) => {
  if (!asset) return { colorName: '', hexCode: '' };

  const rawColorName = String(asset.colorName || '').trim();
  const rawLabel = String(asset.label || asset.name || '').trim();
  const cleanedName = rawColorName || normalizeNameTokens(rawLabel);

  let hexCode =
    normalizeHexCode(asset.hexCode) ||
    extractHexFromText(rawColorName) ||
    extractHexFromText(rawLabel);

  const lowerName = cleanedName.toLowerCase();
  if (!hexCode && lowerName && Array.isArray(fallbackColors)) {
    const palMatch = fallbackColors.find(
      (c) => String(c?.name || '').trim().toLowerCase() === lowerName
    );
    if (palMatch?.hex) hexCode = normalizeHexCode(palMatch.hex);
  }

  if (!hexCode && lowerName && COMMON_FILAMENT_HEX_MAP[lowerName]) {
    hexCode = COMMON_FILAMENT_HEX_MAP[lowerName];
  }

  return { colorName: cleanedName, hexCode };
};

/**
 * Find a matching Media Library image asset by Hex Code or Color Name (case-insensitive).
 * Handles underscores/hyphens and #hex embedded inside image filenames or colorName metadata.
 */
export const findMatchingMediaAsset = (colorName, hexCode, assets = []) => {
  if (!Array.isArray(assets) || assets.length === 0) return null;
  const normHex = normalizeHexCode(hexCode);
  const normName = normalizeNameTokens(colorName).toLowerCase();

  if (normHex) {
    const hexMatch = assets.find((a) => {
      const aHex =
        normalizeHexCode(a?.hexCode) ||
        extractHexFromText(a?.colorName) ||
        extractHexFromText(a?.label || a?.name);
      return aHex === normHex;
    });
    if (hexMatch) return hexMatch;
  }

  if (normName) {
    const exactNameMatch = assets.find(
      (a) => normalizeNameTokens(a?.colorName).toLowerCase() === normName
    );
    if (exactNameMatch) return exactNameMatch;

    const exactLabelMatch = assets.find(
      (a) => normalizeNameTokens(a?.label || a?.name).toLowerCase() === normName
    );
    if (exactLabelMatch) return exactLabelMatch;

    if (normName.length >= 3) {
      const escaped = normName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRegex = new RegExp(`(^|\\s)${escaped}(\\s|$)`, 'i');
      const wordMatch = assets.find((a) => {
        const cStr = normalizeNameTokens(a?.colorName);
        const lStr = normalizeNameTokens(a?.label || a?.name);
        return wordRegex.test(cStr) || wordRegex.test(lStr);
      });
      if (wordMatch) return wordMatch;
    }
  }

  return null;
};
