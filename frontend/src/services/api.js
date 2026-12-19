/**
 * CreotexShop API Client Service
 * Configured to communicate with the Node.js Express backend (Render / Production / Local)
 */

const RENDER_API_URL = 'https://creotex-backend-ogvh.onrender.com/api';
const REMOTE_API_URL = (
  import.meta?.env?.VITE_API_BASE_URL ||
  import.meta?.env?.VITE_API_URL ||
  RENDER_API_URL
).replace(/\/+$/, '');

// CreotexShop API Client Service
let currentBaseUrl = (() => {
  if (typeof window !== 'undefined') {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalhost) {
      return (import.meta?.env?.VITE_API_LOCAL_URL || 'http://localhost:5000/api').replace(/\/+$/, '');
    }
  }
  return REMOTE_API_URL;
})();

/**
 * Custom fetch wrapper with automatic JWT Authorization header and JSON response parsing
 */
const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem('creotex_auth_token');

  // If uploading FormData (files), do not set Content-Type header so browser sets multipart boundary
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  const defaultHeaders = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };

  const config = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers
    }
  };

  const fetchWithTimeout = async (url, reqConfig, timeoutMs) => {
    if (reqConfig.signal || typeof AbortController === 'undefined') {
      return fetch(url, reqConfig);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...reqConfig, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let response;
    const isLocalhostApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(currentBaseUrl);
    const initialTimeout = isLocalhostApi ? 15000 : 35000;
    try {
      response = await fetchWithTimeout(`${currentBaseUrl}${endpoint}`, config, initialTimeout);
    } catch (fetchErr) {
      // Only fail over when local backend is actually unreachable (network error, not timeout abort)
      const isNetworkFailure = fetchErr?.name !== 'AbortError';
      if (isLocalhostApi && isNetworkFailure && !endpoint.includes('health') && REMOTE_API_URL !== currentBaseUrl) {
        console.warn('Local API unreachable, attempting remote cloud backend...');
        try {
          response = await fetchWithTimeout(`${REMOTE_API_URL}${endpoint}`, config, 35000);
          currentBaseUrl = REMOTE_API_URL;
        } catch (remoteErr) {
          throw new Error(
            `Unable to connect to local backend (${currentBaseUrl}) or cloud API. Please ensure the backend server is running.`
          );
        }
      } else if (fetchErr?.name === 'AbortError') {
        throw new Error('Request timed out while waiting for server response. Please try again.');
      } else {
        throw fetchErr;
      }
    }

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401 && data.message && (data.message.includes('expired') || data.message.includes('TokenExpiredError'))) {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('creotex:session-expired'));
        }
      }
      const error = new Error(data.message || `Request failed with status ${response.status}`);
      error.status = response.status;
      error.data = data;
      throw error;
    }

    // Sync storefront cache version & invalidate stale timestamps when mutating API calls succeed
    const method = (options.method || 'GET').toUpperCase();
    if (method !== 'GET') {
      const clearCacheKey = (key) => {
        try {
          if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
        } catch {}
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
        } catch {}
      };
      if (endpoint.startsWith('/products') || endpoint.startsWith('/settings') || endpoint.startsWith('/media')) {
        const nextVersion = data?.storefrontVersion ?? data?.data?.storefrontVersion;
        if (nextVersion != null) {
          try {
            if (typeof localStorage !== 'undefined') {
              localStorage.setItem('creotex_storefront_version', String(nextVersion));
            }
          } catch {}
        } else if (endpoint.startsWith('/products') || endpoint.startsWith('/settings')) {
          clearCacheKey('creotex_storefront_version');
        }
        clearCacheKey('creotex_storefront_cache_ts');
      }
      if (endpoint.startsWith('/orders')) {
        clearCacheKey('creotex_admin_orders_cache_ts');
        clearCacheKey('creotex_admin_cache_ts');
      } else if (endpoint.startsWith('/customers')) {
        clearCacheKey('creotex_admin_customers_cache_ts');
        clearCacheKey('creotex_admin_cache_ts');
      } else if (endpoint.startsWith('/auth/users')) {
        clearCacheKey('creotex_admin_users_cache_ts');
        clearCacheKey('creotex_admin_cache_ts');
      } else if (endpoint.startsWith('/coupons')) {
        clearCacheKey('creotex_admin_coupons_cache_ts');
        clearCacheKey('creotex_admin_cache_ts');
      }
    }

    return data;
  } catch (error) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, error.message);
    throw error;
  }
};

export const api = {
  // Healthcheck & Endpoint Helpers
  healthCheck: () => request('/health'),
  getApiBaseUrl: () => currentBaseUrl,
  getProductionHealthUrl: () => `${RENDER_API_URL}/health`,

  // Authentication & Users
  auth: {
    login: (credentials) =>
      request('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials)
      }),
    register: (userData) =>
      request('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      }),
    getProfile: () => request('/auth/profile'),
    updateProfile: (profileData) =>
      request('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(profileData)
      }),
    getAllUsers: () => request('/auth/users'),
    createUser: (userData) =>
      request('/auth/users', {
        method: 'POST',
        body: JSON.stringify(userData)
      }),
    updateUser: (id, userData) =>
      request(`/auth/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(userData)
      }),
    deleteUser: (id) =>
      request(`/auth/users/${id}`, {
        method: 'DELETE'
      })
  },

  // Products Catalog
  products: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/products${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/products/${id}`),
    getCategories: () => request('/products/categories/all'),
    create: (productData) =>
      request('/products', {
        method: 'POST',
        body: JSON.stringify(productData)
      }),
    update: (id, productData) =>
      request(`/products/${id}`, {
        method: 'PUT',
        body: JSON.stringify(productData)
      }),
    delete: (id) =>
      request(`/products/${id}`, {
        method: 'DELETE'
      }),
    deleteBySubcategory: (subCategory) =>
      request(`/products/subcategory/${encodeURIComponent(subCategory)}`, {
        method: 'DELETE'
      })
  },

  // Orders
  orders: {
    create: (orderData) =>
      request('/orders', {
        method: 'POST',
        body: JSON.stringify(orderData)
      }),
    getMyOrders: () => request('/orders/my-orders'),
    track: (query) => request(`/orders/track/${encodeURIComponent(String(query || '').trim())}`),
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/orders${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/orders/${id}`),
    updateStatus: (id, statusData) =>
      request(`/orders/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify(statusData)
      }),
    delete: (id) =>
      request(`/orders/${id}`, {
        method: 'DELETE'
      })
  },

  // Coupons
  coupons: {
    getAll: () => request('/coupons'),
    validate: (code, subtotal) =>
      request('/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal })
      }),
    create: (couponData) =>
      request('/coupons', {
        method: 'POST',
        body: JSON.stringify(couponData)
      }),
    update: (id, couponData) =>
      request(`/coupons/${id}`, {
        method: 'PUT',
        body: JSON.stringify(couponData)
      }),
    delete: (id) =>
      request(`/coupons/${id}`, {
        method: 'DELETE'
      })
  },

  // Customers (CRM)
  customers: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/customers${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/customers/${id}`),
    create: (customerData) =>
      request('/customers', {
        method: 'POST',
        body: JSON.stringify(customerData)
      }),
    update: (id, customerData) =>
      request(`/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(customerData)
      }),
    delete: (id) =>
      request(`/customers/${id}`, {
        method: 'DELETE'
      })
  },

  // Store Settings
  settings: {
    get: () => request('/settings'),
    getVersion: () => request('/settings/version'),
    update: (settingsData) =>
      request('/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsData)
      })
  },

  // Admin Image Library (On-demand only, zero storefront load)
  media: {
    getAll: () => request('/media'),
    uploadBatch: (items) =>
      request('/media', {
        method: 'POST',
        body: JSON.stringify({ items })
      }),
    update: (id, data) =>
      request(`/media/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      }),
    delete: (id) =>
      request(`/media/${id}`, {
        method: 'DELETE'
      }),
    deleteByUrl: (url) =>
      request('/media/delete-by-url', {
        method: 'POST',
        body: JSON.stringify({ url })
      })
  },

  // Hybrid OrcaSlicer Analysis (server .3mf metadata / optional CLI / fallback)
  slicer: {
    getStatus: () => request('/slicer/status'),
    analyze: (file, params = {}) => {
      const formData = new FormData();
      formData.append('cadFile', file);
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(key, String(val));
        }
      });
      return request('/slicer/analyze', {
        method: 'POST',
        body: formData
      });
    }
  },

  // 3D CAD & File Uploads (Storage & Download)
  uploads: {
    uploadCad: (file) => {
      const formData = new FormData();
      formData.append('cadFile', file);
      return request('/uploads/cad', {
        method: 'POST',
        body: formData
      });
    },
    getBaseUrl: () => currentBaseUrl.replace(/\/api\/?$/, ''),
    getDownloadUrl: (filenameOrUrl) => {
      if (!filenameOrUrl) return '';
      if (typeof filenameOrUrl !== 'string') return '';
      if (
        filenameOrUrl.startsWith('data:') ||
        filenameOrUrl.startsWith('blob:') ||
        filenameOrUrl.startsWith('http://') ||
        filenameOrUrl.startsWith('https://')
      ) {
        return filenameOrUrl;
      }
      const base = currentBaseUrl.replace(/\/api\/?$/, '');
      const rawName = filenameOrUrl.replace(/^\/uploads\/cad\//, '').replace(/^\/api\/uploads\/download\//, '');
      return `${base}/api/uploads/download/${encodeURIComponent(rawName)}`;
    },
    downloadCad: async (filenameOrUrl, downloadName = 'custom-3d-model.stl') => {
      const url = api.uploads.getDownloadUrl(filenameOrUrl);
      if (!url) throw new Error('Invalid CAD file reference');
      const token = localStorage.getItem('creotex_auth_token');
      const res = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) {
        let msg = `Download failed (${res.status})`;
        try {
          const errJson = await res.json();
          if (errJson?.message) msg = errJson.message;
        } catch {}
        throw new Error(msg);
      }
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = downloadName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
  }
};

export default api;
