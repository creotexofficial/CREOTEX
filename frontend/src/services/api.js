/**
 * CreotexShop API Client Service
 * Configured to communicate with the Node.js Express backend (Render / Production / Local)
 */

// CreotexShop API Client Service
let currentBaseUrl = (() => {
  if (typeof window !== 'undefined') {
    const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (isLocalhost) {
      return import.meta?.env?.VITE_API_LOCAL_URL || 'http://localhost:5000/api';
    }
  }
  return (
    import.meta?.env?.VITE_API_BASE_URL ||
    import.meta?.env?.VITE_API_URL ||
    'https://creotex-backend-ogvh.onrender.com/api'
  ).replace(/\/+$/, '');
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
    const isLocalhost = currentBaseUrl.includes('localhost:5000');
    const isGet = !config.method || config.method.toUpperCase() === 'GET';
    const initialTimeout = isLocalhost && isGet ? 2500 : 10000;
    try {
      response = await fetchWithTimeout(`${currentBaseUrl}${endpoint}`, config, initialTimeout);
    } catch (fetchErr) {
      // If local server unreachable on localhost, fallback to live Render backend
      if (isLocalhost && !endpoint.includes('health')) {
        console.warn('Local API unreachable, failing over to Render cloud backend...');
        currentBaseUrl = 'https://creotex-backend-ogvh.onrender.com/api';
        response = await fetchWithTimeout(`${currentBaseUrl}${endpoint}`, config, 10000);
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

    return data;
  } catch (error) {
    console.error(`API Error on [${options.method || 'GET'} ${endpoint}]:`, error.message);
    throw error;
  }
};

export const api = {
  // Healthcheck
  healthCheck: () => request('/health'),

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

  // Datasheets
  datasheets: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString();
      return request(`/datasheets${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/datasheets/${id}`),
    trackDownload: (id) =>
      request(`/datasheets/${id}/download`, {
        method: 'POST'
      }),
    create: (datasheetData) =>
      request('/datasheets', {
        method: 'POST',
        body: JSON.stringify(datasheetData)
      }),
    update: (id, datasheetData) =>
      request(`/datasheets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(datasheetData)
      }),
    delete: (id) =>
      request(`/datasheets/${id}`, {
        method: 'DELETE'
      })
  },

  // Store Settings
  settings: {
    get: () => request('/settings'),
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

  // Competition Robot Builder
  robotBuilder: {
    get: () => request('/robot-builder'),
    updatePresets: (presets) =>
      request('/robot-builder/presets', {
        method: 'PUT',
        body: JSON.stringify({ presets })
      }),
    updateSlots: (slots) =>
      request('/robot-builder/slots', {
        method: 'PUT',
        body: JSON.stringify({ slots })
      }),
    updateSettings: (settings) =>
      request('/robot-builder/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      })
  },

  // Analytics & Stats (Dashboard)
  stats: {
    getDashboard: () => request('/stats/dashboard')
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
