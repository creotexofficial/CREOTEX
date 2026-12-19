import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { PRODUCTS_DATA, COUPON_CODES, FILAMENT_SUBCATEGORIES, DEFAULT_FILAMENT_COLORS } from '../data/productsData';
import { resolveImageUrl } from '../data/productImages';
import { DEFAULT_STOREFRONT_ACCENT, ACCENT_THEME_STORAGE_KEY, applyStorefrontAccentTheme } from '../data/themePresets';
import { api } from '../services/api';

const DEFAULT_PAYMENT_SETTINGS = {
  upiEnabled: true,
  upiId: '',
  upiMerchantName: 'CreotexShop',
  gpayBusinessId: '',
  razorpayEnabled: false,
  razorpayMode: 'test',
  razorpayKeyId: '',
  cardEnabled: true,
  netbankingEnabled: true,
  codEnabled: true,
  codMaxAmount: 0,
  gatewayNote: ''
};

const DEFAULT_KEEP_ALIVE_SETTINGS = {
  browserAutoPing: true,
  pingIntervalMinutes: 10,
  wakeupOnAuthOpen: true,
  publicHealthUrl: 'https://creotex-backend-ogvh.onrender.com/api/health',
  externalMonitorNote: ''
};

const DEFAULT_STORE_SETTINGS = {
  storeName: "Creotex 3D Printing & Filament Superstore",
  storeTagline: "3D Filament Spools, 3D Printed Products & Custom Manufacturing Studio",
  contactEmail: "admin@creotex.in",
  supportPhone: "+91 80 4912 8800",
  gstRate: 18,
  freeShippingThreshold: 999,
  standardShippingCost: 79,
  currencySymbol: "₹",
  announcementBanner: "Free Express Shipping on all 3D Filament Spools & Print Orders over ₹999 across India!",
  bannerActive: true,
  maintenanceMode: false,
  storefrontAccentTheme: DEFAULT_STOREFRONT_ACCENT,
  paymentSettings: DEFAULT_PAYMENT_SETTINGS,
  keepAliveSettings: DEFAULT_KEEP_ALIVE_SETTINGS
};

const STOREFRONT_CACHE_KEY = 'creotex_storefront_cache_ts';
const STOREFRONT_VERSION_KEY = 'creotex_storefront_version';
const ADMIN_CACHE_KEY = 'creotex_admin_cache_ts';
const ADMIN_ORDERS_CACHE_KEY = 'creotex_admin_orders_cache_ts';
const ADMIN_CUSTOMERS_CACHE_KEY = 'creotex_admin_customers_cache_ts';
const ADMIN_USERS_CACHE_KEY = 'creotex_admin_users_cache_ts';
const ADMIN_COUPONS_CACHE_KEY = 'creotex_admin_coupons_cache_ts';
const ADMIN_USERS_SESSION_KEY = 'creotex_admin_users_session';
const PROFILE_CACHE_KEY = 'creotex_profile_cache_ts';
const SESSION_CACHE_TTL_MS = 15 * 60 * 1000;

const ADMIN_TAB_REQUIRED_DATASETS = {
  dashboard: ['orders', 'customers', 'users', 'coupons'],
  orders: ['orders'],
  customers: ['customers'],
  users: ['users'],
  coupons: ['coupons']
};

const isSessionCacheFresh = (key, storage = 'local') => {
  try {
    const store = storage === 'session'
      ? (typeof sessionStorage !== 'undefined' ? sessionStorage : null)
      : (typeof localStorage !== 'undefined' ? localStorage : null);
    const fallbackStore = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    const raw = (store && store.getItem(key)) || (fallbackStore && fallbackStore.getItem(key)) || '0';
    const ts = Number(raw);
    return ts > 0 && (Date.now() - ts < SESSION_CACHE_TTL_MS);
  } catch {
    return false;
  }
};

const markSessionCacheFresh = (key, storage = 'local') => {
  const now = String(Date.now());
  try {
    if (storage !== 'session' && typeof localStorage !== 'undefined') {
      localStorage.setItem(key, now);
    }
  } catch {}
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(key, now);
    }
  } catch {}
};

const clearSessionCache = (key) => {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
  } catch {}
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  } catch {}
};

const clearAllAdminCaches = () => {
  clearSessionCache(ADMIN_CACHE_KEY);
  clearSessionCache(ADMIN_ORDERS_CACHE_KEY);
  clearSessionCache(ADMIN_CUSTOMERS_CACHE_KEY);
  clearSessionCache(ADMIN_USERS_CACHE_KEY);
  clearSessionCache(ADMIN_COUPONS_CACHE_KEY);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(ADMIN_USERS_SESSION_KEY);
    }
  } catch {}
};

const DEFAULT_NAVBAR_CATEGORIES = [
  { id: 'filaments', name: '3D Filament Spool', icon: 'disc', badge: '', badgeType: 'hot', targetType: 'link', targetUrl: '#filament-hub-section', active: true, order: 1 },
  { id: '3d-products', name: '3D Print Product', icon: 'package', badge: '', badgeType: 'pro', targetType: 'link', targetUrl: '#section-3d-print-products', active: true, order: 2 },
  { id: 'custom-3d-print', name: 'Custom 3D Print', icon: 'printer', badge: '', badgeType: 'new', targetType: 'link', targetUrl: '/custom-3d-print', active: true, order: 3 }
];

const DEFAULT_NAVBAR_SETTINGS = {
  enabled: true,
  showToolsLink: true,
  toolsLinkLabel: 'Custom 3D Print Quote',
  toolsLinkUrl: '/custom-3d-print',
  toolsLinkIcon: ''
};

const DEFAULT_HERO_SLIDES = [
  {
    id: 'slide-1',
    badge: 'Precision 3D Filament Spools',
    badgeColor: '#E6292E',
    title: 'Premium 3D Printer',
    titleHighlight: 'Filament Collection',
    description: 'Unleash Your Creativity with World-Class Quality',
    mobileDescription: 'High Quality • Excellent Precision',
    primaryBtnText: 'Explore Filament Spools →',
    primaryBtnAction: 'link',
    primaryBtnTarget: '#filament-hub-section',
    imageType: 'filament',
    active: true,
    order: 1
  },
  {
    id: 'slide-2',
    badge: 'Ready-to-Ship Finished Prints',
    badgeColor: '#E6292E',
    title: 'Precision Manufactured',
    titleHighlight: '3D Printed Products',
    description: 'Articulated dragons, desk docks, Voronoi decor & planetary gearboxes.',
    mobileDescription: 'Ready-to-Ship • Studio Finished',
    primaryBtnText: 'Shop Now →',
    primaryBtnAction: 'category',
    primaryBtnTarget: '3d-products',
    imageType: 'product',
    active: true,
    order: 2
  },
  {
    id: 'slide-3',
    badge: 'Bambu Lab & Voron Print Farm',
    badgeColor: '#E6292E',
    title: 'On-Demand Industrial',
    titleHighlight: 'Custom 3D Printing',
    description: 'Upload .STL or .STEP files for live slicing and instant quoting from ₹3.5/gram.',
    mobileDescription: 'Instant CAD Quote • 24H Dispatch',
    primaryBtnText: 'Upload CAD →',
    primaryBtnAction: 'link',
    primaryBtnTarget: '/custom-3d-print',
    imageType: 'custom',
    active: true,
    order: 3
  }
];

const DEFAULT_HERO_SIDE_BANNERS = [
  {
    id: 'side-1',
    badge: 'Spool Highlights',
    badgeColor: '#E6292E',
    title: 'Hyper PLA & PETG-CF Spools',
    description: 'Up to 600mm/s high-flow printing. 30+ vibrant color shades in stock.',
    btnText: 'Shop Spools →',
    btnAction: 'link',
    btnTarget: '#filament-hub-section',
    accentClass: 'card-accent-1',
    active: true,
    order: 1
  },
  {
    id: 'side-2',
    badge: 'On-Demand Studio',
    badgeColor: '#6366F1',
    title: 'Custom 3D Print Quote',
    description: 'Upload CAD files & get instant pricing from ₹3.5/gram with 24H dispatch.',
    btnText: 'Upload Model →',
    btnAction: 'link',
    btnTarget: '/custom-3d-print',
    accentClass: 'card-accent-2',
    active: true,
    order: 2
  }
];

const DEFAULT_HERO_SETTINGS = {
  enabled: true,
  autoplay: true,
  autoplayInterval: 5000,
  showSideBanners: true
};

const DEFAULT_FILAMENT_SECTION_SETTINGS = {
  enabled: true,
  title: '3D Printer Filament Spool Zone',
  subtitle: '',
  icon: 'disc',
  badgeText: '',
  buttonText: 'Explore All 3D Filaments',
  buttonLink: '#filaments-hub',
  showSubcategoriesGrid: true,
  showShelf: true,
  shelfTitle: 'Popular In-Stock 1KG Spools',
  shelfSubtitle: 'Bambu Lab RFID & Standard 1KG spools vacuum-sealed with desiccant',
  shelfButtonText: 'View All Filaments',
  maxShelfProducts: 4,
  customShelfProductIds: [],
  hiddenSubcategoryKeys: [],
  spoolTypeEnabled: true,
  spoolTypeAvailable: true,
  spoolTagEnabled: false,
  spoolTagText: 'BEST',
  refillEnabled: true,
  refillAvailable: true,
  refillNewBadge: true,
  refillTagText: 'NEW',
  customTypeOptions: [],
  netWeightOptions: [
    { id: '1kg', label: '1 kg', multiplier: 1, enabled: true, available: true, isDefault: true },
    { id: '3kg', label: '3 kg', multiplier: 2.7, enabled: true, available: true, isDefault: true }
  ]
};

export const DEFAULT_CUSTOM_3D_STUDIO_SETTINGS = {
  materials: [
    { id: 'pla-hyper', name: 'PLA Hyper Pro', ratePerGram: 3.5, density: 1.24, tag: 'Fast Prototyping', enabled: true, colorIds: ['black', 'white', 'orange', 'green', 'blue', 'red', 'grey', 'gold', 'clear', 'purple'] },
    { id: 'pla-plus', name: 'PLA+ Tough Impact', ratePerGram: 4.2, density: 1.25, tag: 'High Impact Gear', enabled: true, colorIds: ['black', 'white', 'orange', 'blue', 'red', 'grey', 'purple'] },
    { id: 'petg-pro', name: 'PETG Pro Tough', ratePerGram: 5.0, density: 1.27, tag: 'UV & Heat Resistant', enabled: true, colorIds: ['black', 'white', 'orange', 'blue', 'grey', 'clear'] },
    { id: 'abs-industrial', name: 'ABS Industrial Grade', ratePerGram: 5.5, density: 1.05, tag: 'Robotics Chassis', enabled: true, colorIds: ['black', 'white', 'red', 'grey'] },
    { id: 'tpu-95a', name: 'TPU 95A Flexible', ratePerGram: 7.5, density: 1.21, tag: 'Rubber Wheels/Bumpers', enabled: true, colorIds: ['black', 'white', 'orange', 'green', 'blue'] },
    { id: 'petg-cf', name: 'Carbon Fiber PETG/Nylon', ratePerGram: 11.0, density: 1.30, tag: 'Ultra-Stiff Drone Arms', enabled: true, colorIds: ['black', 'grey'] },
    { id: 'sla-resin', name: 'SLA Photopolymer Resin', ratePerGram: 9.5, density: 1.15, tag: 'Micron Precision', enabled: true, colorIds: ['black', 'white', 'clear'] }
  ],
  colors: [
    { id: 'black', name: 'Onyx Black', hex: '#111827', accent: '#374151', text: '#FFFFFF', enabled: true },
    { id: 'white', name: 'Signal White', hex: '#F8FAFC', accent: '#CBD5E1', text: '#0F172A', enabled: true },
    { id: 'orange', name: 'Creotex Orange', hex: '#F97316', accent: '#EA580C', text: '#FFFFFF', enabled: true },
    { id: 'green', name: 'Cyber Lime Green', hex: '#10B981', accent: '#059669', text: '#FFFFFF', enabled: true },
    { id: 'blue', name: 'Cobalt Blue', hex: '#2563EB', accent: '#1D4ED8', text: '#FFFFFF', enabled: true },
    { id: 'red', name: 'Crimson Racing Red', hex: '#DC2626', accent: '#B91C1C', text: '#FFFFFF', enabled: true },
    { id: 'grey', name: 'Titanium Grey', hex: '#64748B', accent: '#475569', text: '#FFFFFF', enabled: true },
    { id: 'gold', name: 'Silk Metallic Gold', hex: '#D97706', accent: '#B45309', text: '#FFFFFF', enabled: true },
    { id: 'clear', name: 'Translucent Clear', hex: '#CBD5E1', accent: '#94A3B8', text: '#0F172A', enabled: true },
    { id: 'purple', name: 'Deep Cyber Purple', hex: '#7C3AED', accent: '#6D28D9', text: '#FFFFFF', enabled: true }
  ],
  processControls: {
    layerHeightEnabled: true,
    nozzleEnabled: true,
    supportsEnabled: true,
    infillEnabled: true,
    wallsEnabled: true,
    patternEnabled: true,
    autoOrientEnabled: true,
    layerPresets: [
      { value: '0.12', enabled: true },
      { value: '0.16', enabled: true },
      { value: '0.20', enabled: true },
      { value: '0.28', enabled: true }
    ],
    nozzles: [
      { value: 0.2, enabled: true },
      { value: 0.4, enabled: true },
      { value: 0.6, enabled: true }
    ],
    supports: [
      { id: 'none', enabled: true },
      { id: 'tree', enabled: true },
      { id: 'normal', enabled: true }
    ],
    infillPatterns: [
      { id: 'Gyroid', enabled: true },
      { id: 'Cross', enabled: true },
      { id: 'Honeycomb', enabled: true },
      { id: 'Grid', enabled: true }
    ]
  },
  pricing: {
    baseSetupFee: 79,
    setupWaiverThreshold: 450,
    minUnitPrice: 69,
    rushEnabled: true,
    rushFee: 149,
    discountTier3: 8,
    discountTier6: 12,
    discountTier10: 18
  }
};

const CartContext = createContext();

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

const normalizeCustom3dStudioSettings = (raw) => {
  const merged = {
    ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS,
    ...(raw && typeof raw === 'object' ? raw : {}),
    processControls: {
      ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.processControls,
      ...(raw?.processControls || {})
    },
    pricing: {
      ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.pricing,
      ...(raw?.pricing || {})
    }
  };
  const defaultMatMap = new Map(DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.materials.map((m) => [m.id, m]));
  const fallbackIds = (merged.colors || []).map((c) => c.id);
  merged.materials = (merged.materials || DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.materials).map((m) => ({
    ...m,
    colorIds: Array.isArray(m?.colorIds)
      ? m.colorIds
      : (defaultMatMap.get(m?.id)?.colorIds || fallbackIds),
    ...(m?.colorOverrides && typeof m.colorOverrides === 'object' ? { colorOverrides: m.colorOverrides } : {})
  }));
  return merged;
};

const normalizeHeroSlides = (slides) => {
  if (!Array.isArray(slides) || slides.length === 0) return DEFAULT_HERO_SLIDES;
  return slides.map((s) =>
    s?.id === 'slide-1' &&
    s?.title === 'High-Flow 1.75mm Filaments &' &&
    s?.titleHighlight === '1KG Engineering Spools'
      ? {
          ...s,
          title: DEFAULT_HERO_SLIDES[0].title,
          titleHighlight: DEFAULT_HERO_SLIDES[0].titleHighlight
        }
      : s
  );
};

const VALID_ADMIN_TABS = [
  'dashboard',
  'products',
  'filaments',
  'custom-3d-studio',
  'hero-banners',
  'media-library',
  'categories',
  'orders',
  'coupons',
  'customers',
  'users',
  'settings'
];

const getInitialAdminTab = () => {
  if (typeof window !== 'undefined') {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') || params.get('adminTab') || params.get('section');
      if (tabParam && VALID_ADMIN_TABS.includes(tabParam.toLowerCase())) {
        return tabParam.toLowerCase();
      }
    } catch {}

    try {
      const rawHash = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (rawHash) {
        if (VALID_ADMIN_TABS.includes(rawHash)) {
          return rawHash;
        }
        if (rawHash.includes('tab=')) {
          const hashParams = new URLSearchParams(rawHash.includes('?') ? rawHash.split('?')[1] : rawHash);
          const hashTab = hashParams.get('tab');
          if (hashTab && VALID_ADMIN_TABS.includes(hashTab.toLowerCase())) {
            return hashTab.toLowerCase();
          }
        }
        const hashParts = rawHash.split('/');
        const lastPart = hashParts[hashParts.length - 1];
        if (VALID_ADMIN_TABS.includes(lastPart)) {
          return lastPart;
        }
      }
    } catch {}

    try {
      const pathParts = window.location.pathname.toLowerCase().split('/').filter(Boolean);
      const lastPart = pathParts[pathParts.length - 1];
      if (VALID_ADMIN_TABS.includes(lastPart)) {
        return lastPart;
      }
    } catch {}

    try {
      const saved = localStorage.getItem('creotex_admin_active_tab');
      if (saved && VALID_ADMIN_TABS.includes(saved.toLowerCase())) {
        return saved.toLowerCase();
      }
    } catch {}
  }

  return 'dashboard';
};

export const CartProvider = ({ children }) => {
  // Storage Keys
  const cartKey = "creotex_cart_items";
  const wishlistKey = "creotex_wishlist_items";
  const couponKey = "creotex_applied_coupon";
  const themeKey = "creotex_theme_v4";
  const productsKey = "creotex_admin_products_v4";
  const ordersKey = "creotex_admin_orders";
  const couponsKey = "creotex_admin_coupons";
  const customersKey = "creotex_admin_customers";
  const settingsKey = "creotex_admin_settings";
  const viewKey = "creotex_current_view";
  const adminTabKey = "creotex_admin_active_tab";
  const usersKey = "creotex_users";
  const authKey = "creotex_auth_user";
  const navbarCategoriesKey = "creotex_navbar_categories_v4";
  const navbarSettingsKey = "creotex_navbar_settings_v4";
  const heroSlidesKey = "creotex_hero_slides_v4";
  const heroSideBannersKey = "creotex_hero_side_banners_v4";
  const heroSettingsKey = "creotex_hero_settings";
  const filamentSubcategoriesKey = "creotex_filament_subcategories";
  const filamentSectionSettingsKey = "creotex_filament_section_settings";
  const custom3dStudioSettingsKey = "creotex_custom_3d_studio_settings_v1";
  const deletedMediaKey = "creotex_deleted_media_urls_v1";

  // Load helper
  const load = (key, fallback) => {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallback;
    } catch {
      return fallback;
    }
  };

  // Safe Save helper - Never throws QuotaExceededError or crashes the app
  const safeSave = (key, value) => {
    try {
      localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn(`[LocalStorage] Quota exceeded or error saving "${key}":`, e.message);
      return false;
    }
  };

  // State
  const [items, setItems] = useState(() => load(cartKey, []));
  const [wishlist, setWishlist] = useState(() => load(wishlistKey, []));
  const [appliedCoupon, setAppliedCoupon] = useState(() => load(couponKey, null));
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(themeKey);
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return "dark";
  });

  // Auth & User State
  const [users, setUsers] = useState(() => {
    try {
      const savedToken = typeof window !== 'undefined' ? localStorage.getItem('creotex_auth_token') : null;
      if (!savedToken || typeof sessionStorage === 'undefined') return [];
      const raw = sessionStorage.getItem(ADMIN_USERS_SESSION_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isAdminSyncing, setIsAdminSyncing] = useState(false);
  const [currentUser, setCurrentUser] = useState(() => {
    const savedUser = load(authKey, null);
    const savedToken = typeof window !== 'undefined' ? localStorage.getItem('creotex_auth_token') : null;
    if (savedUser && !savedToken) {
      return null;
    }
    return savedUser;
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState("login");

  // Helper to determine active view based on browser URL / hash
  const getViewFromLocation = () => {
    if (typeof window !== 'undefined') {
      try {
        const p = (window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/');
        const h = window.location.hash.toLowerCase();
        if (p === '/404' || h === '#404' || h === '#/404') {
          return "404";
        }
        if (p.includes('super') || h.includes('super') || p.includes('admin') || h.includes('admin')) {
          return "admin";
        }
        if (p === '/custom-3d-print' || p.startsWith('/custom-3d-print/') || h.includes('custom-3d')) {
          return "custom-3d-print";
        }
        if (p === '/filaments' || p.startsWith('/filaments/') || h.includes('filaments')) {
          return "filaments";
        }
        if (p === '/' || p === '/index.html') {
          return "storefront";
        }
        return "404";
      } catch {}
    }
    return "storefront";
  };

  // Navigation & Admin View State
  const [currentView, setCurrentView] = useState(() => getViewFromLocation());
  const [adminActiveTab, setAdminActiveTabState] = useState(() => getInitialAdminTab());
  const currentViewRef = useRef(currentView);
  currentViewRef.current = currentView;
  const adminActiveTabRef = useRef(adminActiveTab);
  adminActiveTabRef.current = adminActiveTab;
  const adminExitInterceptorRef = useRef(null);

  const registerAdminExitInterceptor = useCallback((interceptor) => {
    adminExitInterceptorRef.current = interceptor;
    return () => {
      if (adminExitInterceptorRef.current === interceptor) {
        adminExitInterceptorRef.current = null;
      }
    };
  }, []);

  // Filament URL Slug helpers
  const slugifyFilament = (key) =>
    String(key || '')
      .toLowerCase()
      .replace(/\+/g, '-plus')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const getFilamentKeyFromPath = (subList) => {
    if (typeof window === 'undefined') return 'all';
    try {
      const p = window.location.pathname.toLowerCase();
      const match = p.match(/\/filaments\/([^/?#]+)/);
      if (match && match[1]) {
        const slug = match[1].toLowerCase();
        const found = (subList || []).find(
          (s) =>
            slugifyFilament(s.subCategoryKey) === slug ||
            slugifyFilament(s.displayName) === slug ||
            String(s.subCategoryKey || '').toLowerCase() === slug
        );
        return found ? found.subCategoryKey : 'all';
      }
    } catch {}
    return 'all';
  };

  // Dynamic Store Data with LocalStorage Sync
  const [products, setProducts] = useState(() => load(productsKey, PRODUCTS_DATA));
  const [filamentSubcategories, setFilamentSubcategories] = useState(
    () => load(filamentSubcategoriesKey, FILAMENT_SUBCATEGORIES)
  );
  const productsRef = useRef(products);
  productsRef.current = products;
  const filamentSubcategoriesRef = useRef(filamentSubcategories);
  filamentSubcategoriesRef.current = filamentSubcategories;
  const [activeFilamentSubcategory, setActiveFilamentSubcategory] = useState(() =>
    getFilamentKeyFromPath(load(filamentSubcategoriesKey, FILAMENT_SUBCATEGORIES))
  );
  const [orders, setOrders] = useState(() => {
    const loaded = load(ordersKey, []);
    return Array.isArray(loaded) ? loaded : [];
  });
  const [coupons, setCoupons] = useState(() => load(couponsKey, COUPON_CODES));
  const [customers, setCustomers] = useState(() => {
    const loaded = load(customersKey, []);
    return Array.isArray(loaded) ? loaded : [];
  });
  const [storeSettings, setStoreSettings] = useState(() => {
    const s = load(settingsKey, DEFAULT_STORE_SETTINGS);
    if (s && s.announcementBanner) {
      s.announcementBanner = s.announcementBanner.replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA70}-\u{1FAFF}]/gu, '').trim();
    }
    return s;
  });

  // Storefront Navbar Categories & Navigation Data State
  const [navbarCategories, setNavbarCategories] = useState(() => {
    let loaded = load(navbarCategoriesKey, DEFAULT_NAVBAR_CATEGORIES);
    if (Array.isArray(loaded)) {
      loaded = loaded.map(c => {
        let cleanIcon = c.icon;
        if (cleanIcon === '🧵' || cleanIcon === 'disc') cleanIcon = 'disc';
        else if (cleanIcon === '📦' || cleanIcon === 'package') cleanIcon = 'package';
        else if (cleanIcon === '🧊' || cleanIcon === '🖨️' || cleanIcon === 'printer') cleanIcon = 'printer';
        else if (cleanIcon === '⚡' || cleanIcon === 'zap') cleanIcon = 'zap';
        const cleanName = String(c.name || '').replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA70}-\u{1FAFF}]/gu, '').trim();
        return { ...c, name: cleanName || c.name, icon: cleanIcon };
      });
      if (!loaded.some(c => c.id === 'custom-3d-print')) {
        const copy = [...loaded];
        copy.splice(1, 0, {
          id: 'custom-3d-print',
          name: 'Custom 3D Print',
          icon: 'printer',
          badge: '',
          badgeType: 'new',
          targetType: 'link',
          targetUrl: '/custom-3d-print',
          active: true,
          order: 2
        });
        return copy;
      }
      return loaded;
    }
    return DEFAULT_NAVBAR_CATEGORIES;
  });
  const [navbarSettings, setNavbarSettings] = useState(() => load(navbarSettingsKey, DEFAULT_NAVBAR_SETTINGS));

  // Storefront Hero Carousel & Side Promo Banners State
  const [heroSlides, setHeroSlides] = useState(() => normalizeHeroSlides(load(heroSlidesKey, DEFAULT_HERO_SLIDES)));
  const [heroSideBanners, setHeroSideBanners] = useState(() => load(heroSideBannersKey, DEFAULT_HERO_SIDE_BANNERS));
  const [heroSettings, setHeroSettings] = useState(() => load(heroSettingsKey, DEFAULT_HERO_SETTINGS));

  // Storefront Home Page Section: Filament Spool Zone
  const [filamentSectionSettings, setFilamentSectionSettings] = useState(
    () => load(filamentSectionSettingsKey, DEFAULT_FILAMENT_SECTION_SETTINGS)
  );
  // Storefront Custom 3D Printing Studio Settings
  const [custom3dStudioSettings, setCustom3dStudioSettings] = useState(
    () => normalizeCustom3dStudioSettings(load(custom3dStudioSettingsKey, DEFAULT_CUSTOM_3D_STUDIO_SETTINGS))
  );
  const [deletedMediaUrls, setDeletedMediaUrls] = useState(() => load(deletedMediaKey, []));

  // Modals & Drawers state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState(1);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);
  const [trackOrderInitialQuery, setTrackOrderInitialQuery] = useState('');

  // Filter & Search state (Storefront)
  const [currentCategory, setCurrentCategory] = useState("all");
  const [currentTag, setCurrentTag] = useState("all");
  const [maxPrice, setMaxPrice] = useState(50000);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  // Silent Toast Notification handler (defined early so all effects & helpers can reference it)
  const showToast = useCallback(() => {}, []);

  // Persist State to LocalStorage only after initial mount (avoids 15+ sync writes on reload)
  const hasMountedPersistRef = useRef(false);
  useEffect(() => {
    if (!hasMountedPersistRef.current) {
      hasMountedPersistRef.current = true;
      return;
    }
    const ok = safeSave(filamentSubcategoriesKey, filamentSubcategories);
    if (!ok) {
      clearSessionCache(STOREFRONT_CACHE_KEY);
      clearSessionCache(STOREFRONT_VERSION_KEY);
    }
  }, [filamentSubcategories]);

  useEffect(() => { if (hasMountedPersistRef.current) safeSave(cartKey, items); }, [items]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(wishlistKey, wishlist); }, [wishlist]);

  useEffect(() => {
    if (!hasMountedPersistRef.current) return;
    if (appliedCoupon) {
      safeSave(couponKey, appliedCoupon);
    } else {
      try { localStorage.removeItem(couponKey); } catch {}
    }
  }, [appliedCoupon]);

  useEffect(() => {
    if (!hasMountedPersistRef.current) return;
    const ok = safeSave(productsKey, products);
    if (!ok) {
      clearSessionCache(STOREFRONT_CACHE_KEY);
      clearSessionCache(STOREFRONT_VERSION_KEY);
    }
  }, [products]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(ordersKey, orders); }, [orders]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(couponsKey, coupons); }, [coupons]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(customersKey, customers); }, [customers]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(settingsKey, storeSettings); }, [storeSettings]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(navbarCategoriesKey, navbarCategories); }, [navbarCategories]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(navbarSettingsKey, navbarSettings); }, [navbarSettings]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(heroSlidesKey, heroSlides); }, [heroSlides]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(heroSideBannersKey, heroSideBanners); }, [heroSideBanners]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(heroSettingsKey, heroSettings); }, [heroSettings]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(filamentSectionSettingsKey, filamentSectionSettings); }, [filamentSectionSettings]);
  useEffect(() => { if (hasMountedPersistRef.current) safeSave(custom3dStudioSettingsKey, custom3dStudioSettings); }, [custom3dStudioSettings]);

  // Persist admin users list in sessionStorage (memory for active tab/reload, cleared on logout)
  useEffect(() => {
    if (typeof sessionStorage === 'undefined') return;
    try {
      if (currentUser && (currentUser.role === 'super_admin' || currentUser.role === 'admin') && Array.isArray(users) && users.length > 0) {
        sessionStorage.setItem(ADMIN_USERS_SESSION_KEY, JSON.stringify(users));
      }
    } catch {}
  }, [users, currentUser]);

  useEffect(() => {
    if (currentUser) {
      safeSave(authKey, currentUser);
      if (currentUser.role === 'super_admin') {
        try {
          if (currentUser.token) {
            localStorage.setItem('creotex_auth_token', currentUser.token);
          }
          if (!localStorage.getItem('creotex_admin_session_start')) {
            localStorage.setItem('creotex_admin_session_start', Date.now().toString());
          }
        } catch {}
      }
    } else {
      try {
        localStorage.removeItem(authKey);
        localStorage.removeItem('creotex_admin_session_start');
      } catch {}
    }
  }, [currentUser]);

  // Super Admin 1-Hour Session Auto-Expiration Watcher (auto-saves active edits before logout)
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'super_admin') return;

    let isAutoLoggingOut = false;

    const completeSessionLogout = async ({ saveToServer, toastMsg }) => {
      if (isAutoLoggingOut) return;
      isAutoLoggingOut = true;

      let savedTitles = [];
      let failedTitles = [];

      if (saveToServer && typeof adminExitInterceptorRef.current?.autoSaveAll === 'function') {
        try {
          const res = await adminExitInterceptorRef.current.autoSaveAll();
          if (res?.savedTitles) savedTitles = res.savedTitles;
          if (res?.failedTitles) failedTitles = res.failedTitles;
        } catch {}
      }

      try {
        window.dispatchEvent(new CustomEvent('creotex:backup-admin-drafts'));
      } catch {}

      try {
        if (savedTitles.length > 0) {
          sessionStorage.setItem(
            'creotex_admin_last_autosave_msg',
            `1-hour session completed — automatically saved: ${savedTitles.join(', ')}.`
          );
        } else if (failedTitles.length > 0 || !saveToServer) {
          sessionStorage.setItem(
            'creotex_admin_last_autosave_msg',
            'Session expired — any pending editor changes were backed up locally for recovery upon sign-in.'
          );
        }
      } catch {}

      setCurrentUser(null);
      localStorage.removeItem(authKey);
      localStorage.removeItem('creotex_auth_token');
      localStorage.removeItem('creotex_admin_session_start');
      clearAllAdminCaches();
      clearSessionCache(PROFILE_CACHE_KEY);
      setCurrentView('admin');
      showToast(
        savedTitles.length > 0
          ? `${toastMsg} Auto-saved: ${savedTitles.join(', ')}`
          : toastMsg,
        savedTitles.length > 0 ? 'success' : 'warning'
      );
    };

    const checkAdminSession = () => {
      const sessionStart = parseInt(localStorage.getItem('creotex_admin_session_start') || '0', 10);
      const ONE_HOUR_MS = 60 * 60 * 1000;
      const PRE_LOGOUT_SAVE_MS = ONE_HOUR_MS - 15000; // Run 15s before 1h JWT expiry so server saves succeed cleanly

      if (sessionStart && (Date.now() - sessionStart >= PRE_LOGOUT_SAVE_MS)) {
        const stillValidForServer = Date.now() - sessionStart < ONE_HOUR_MS;
        console.warn('Super Admin 1-hour session limit reached — saving active work and logging out.');
        completeSessionLogout({
          saveToServer: stillValidForServer,
          toastMsg: '1-hour session ended (Please sign in again).'
        });
      }
    };

    checkAdminSession();
    const interval = setInterval(checkAdminSession, 10000);

    const handleSessionExpiredEvent = () => {
      completeSessionLogout({
        saveToServer: false,
        toastMsg: 'Super Admin session expired. Pending work backed up locally — sign in to continue.'
      });
    };

    window.addEventListener('creotex:session-expired', handleSessionExpiredEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('creotex:session-expired', handleSessionExpiredEvent);
    };
  }, [currentUser, authKey, showToast]);

  // Admin Browser Auto-Ping Keep-Alive (prevents Render free-tier sleep while Admin Panel is open)
  useEffect(() => {
    const isAdminUser = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
    const keepAlive = storeSettings?.keepAliveSettings || DEFAULT_KEEP_ALIVE_SETTINGS;
    if (currentView !== 'admin' || !isAdminUser || keepAlive.browserAutoPing === false) {
      return undefined;
    }

    const intervalMinutes = Math.min(14, Math.max(1, Number(keepAlive.pingIntervalMinutes) || 10));
    const intervalMs = intervalMinutes * 60 * 1000;

    const runAutoPing = async () => {
      const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
      let entry;
      try {
        const res = await api.healthCheck();
        const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start));
        entry = {
          id: `${Date.now()}-auto`,
          timestamp: new Date().toISOString(),
          source: 'auto',
          ok: true,
          latencyMs,
          uptime: res?.uptime || '',
          dbState: res?.dbState || res?.database || ''
        };
      } catch (err) {
        const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start));
        entry = {
          id: `${Date.now()}-auto`,
          timestamp: new Date().toISOString(),
          source: 'auto',
          ok: false,
          latencyMs,
          error: err?.message || 'Health ping failed'
        };
      }

      try {
        if (typeof sessionStorage !== 'undefined') {
          const existing = JSON.parse(sessionStorage.getItem('creotex_health_ping_log') || '[]');
          const next = [entry, ...(Array.isArray(existing) ? existing : [])].slice(0, 12);
          sessionStorage.setItem('creotex_health_ping_log', JSON.stringify(next));
        }
      } catch {}

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('creotex:health-ping', { detail: entry }));
      }
    };

    const timer = setInterval(runAutoPing, intervalMs);
    return () => clearInterval(timer);
  }, [currentView, currentUser?.role, storeSettings?.keepAliveSettings]);

  useEffect(() => {
    safeSave(viewKey, currentView);
  }, [currentView]);

  useEffect(() => {
    if (adminActiveTab) {
      safeSave(adminTabKey, adminActiveTab);
    }
  }, [adminActiveTab]);

  useEffect(() => {
    if (currentView === 'admin' && typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        let urlModified = false;
        if (!url.pathname.toLowerCase().includes('super')) {
          url.pathname = '/super';
          urlModified = true;
        }
        if (url.searchParams.has('tab') || url.searchParams.has('adminTab') || url.searchParams.has('section')) {
          url.searchParams.delete('tab');
          url.searchParams.delete('adminTab');
          url.searchParams.delete('section');
          urlModified = true;
        }
        if (url.hash && url.hash.toLowerCase().includes('super')) {
          url.hash = '';
          urlModified = true;
        }
        if (urlModified) {
          const cleanSearch = url.searchParams.toString() ? `?${url.searchParams.toString()}` : '';
          window.history.replaceState({ view: 'admin', tab: adminActiveTab }, '', `/super${cleanSearch}`);
        }
      } catch {}
    }
  }, [currentView, adminActiveTab]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(themeKey, theme);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', theme === 'dark' ? '#0D0D10' : '#F8FAFC');
      }
    } catch (_) {}
  }, [theme]);

  useEffect(() => {
    const savedAccent = typeof localStorage !== 'undefined' ? localStorage.getItem(ACCENT_THEME_STORAGE_KEY) : null;
    const accentId = storeSettings?.storefrontAccentTheme || savedAccent || DEFAULT_STOREFRONT_ACCENT;
    applyStorefrontAccentTheme(accentId);
  }, [storeSettings?.storefrontAccentTheme]);

  const inFlightAdminSyncRef = useRef(new Set());
  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const lastVersionCheckRef = useRef(0);
  const inFlightStorefrontSyncRef = useRef(null);

  // Smart Storefront Sync: fetches full catalog/settings ONLY when uncached or when server storefrontVersion changed
  const syncStorefrontIfNeeded = useCallback(async ({ force = false } = {}) => {
    if (inFlightStorefrontSyncRef.current) {
      return inFlightStorefrontSyncRef.current;
    }

    const runSync = async () => {
      const setIfChanged = (setter, nextVal) => {
        setter(prev => {
          try {
            if (JSON.stringify(prev) === JSON.stringify(nextVal)) return prev;
          } catch {}
          return nextVal;
        });
      };

      const hasLocalStorefront = (() => {
        try {
          return Boolean(
            localStorage.getItem(productsKey) &&
            localStorage.getItem(settingsKey) &&
            localStorage.getItem(filamentSubcategoriesKey)
          );
        } catch {
          return false;
        }
      })();

      if (!force && hasLocalStorefront) {
        let shouldFetch = false;
        try {
          lastVersionCheckRef.current = Date.now();
          const verRes = await api.settings.getVersion();
          const serverVer = verRes?.data?.version;
          const localVer = localStorage.getItem(STOREFRONT_VERSION_KEY);
          if (serverVer == null || String(serverVer) !== String(localVer)) {
            shouldFetch = true;
          }
        } catch (err) {
          // Fallback for older backends without /api/settings/version
          if (err?.status === 404) {
            shouldFetch = !isSessionCacheFresh(STOREFRONT_CACHE_KEY);
          } else {
            // Network/cold-start error: keep cached data rather than hammering DB
            shouldFetch = false;
          }
        }
        if (!shouldFetch) {
          return false;
        }
      }

      const results = await Promise.allSettled([
        // 1. Fetch live products from backend
        api.products.getAll({ limit: 200 })
          .then(res => {
            if (!isMountedRef.current) return false;
            if (res && res.data && Array.isArray(res.data)) {
              setIfChanged(setProducts, res.data);
              return true;
            }
            return false;
          })
          .catch(err => {
            console.info('[Creotex API] Operating in hybrid fallback mode:', err.message);
            return false;
          }),

        // 2. Fetch live store settings from backend
        api.settings.get()
          .then(res => {
            if (!isMountedRef.current) return false;
            if (res && res.data) {
              setStoreSettings(prev => {
                const merged = {
                  ...prev,
                  ...res.data,
                  paymentSettings: {
                    ...DEFAULT_PAYMENT_SETTINGS,
                    ...(prev?.paymentSettings || {}),
                    ...(res.data?.paymentSettings || {})
                  },
                  keepAliveSettings: {
                    ...DEFAULT_KEEP_ALIVE_SETTINGS,
                    ...(prev?.keepAliveSettings || {}),
                    ...(res.data?.keepAliveSettings || {})
                  }
                };
                try {
                  if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
                } catch {}
                return merged;
              });
              if (res.data.navbarCategories && Array.isArray(res.data.navbarCategories) && res.data.navbarCategories.length > 0) {
                setIfChanged(setNavbarCategories, res.data.navbarCategories);
              }
              if (res.data.navbarSettings && typeof res.data.navbarSettings === 'object') {
                setIfChanged(setNavbarSettings, { ...DEFAULT_NAVBAR_SETTINGS, ...res.data.navbarSettings });
              }
              if (res.data.heroSlides && Array.isArray(res.data.heroSlides) && res.data.heroSlides.length > 0) {
                setIfChanged(setHeroSlides, normalizeHeroSlides(res.data.heroSlides));
              }
              if (res.data.heroSideBanners && Array.isArray(res.data.heroSideBanners) && res.data.heroSideBanners.length > 0) {
                setIfChanged(setHeroSideBanners, res.data.heroSideBanners);
              }
              if (res.data.filamentSubcategories && Array.isArray(res.data.filamentSubcategories) && res.data.filamentSubcategories.length > 0) {
                setIfChanged(setFilamentSubcategories, res.data.filamentSubcategories);
              }
              if (res.data.filamentSectionSettings && typeof res.data.filamentSectionSettings === 'object') {
                setFilamentSectionSettings(prev => {
                  const merged = { ...DEFAULT_FILAMENT_SECTION_SETTINGS, ...prev, ...res.data.filamentSectionSettings };
                  try {
                    if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
                  } catch {}
                  return merged;
                });
              }
              if (res.data.custom3dStudioSettings && typeof res.data.custom3dStudioSettings === 'object') {
                setCustom3dStudioSettings(prev => {
                  const merged = normalizeCustom3dStudioSettings({
                    ...prev,
                    ...res.data.custom3dStudioSettings
                  });
                  try {
                    if (JSON.stringify(prev) === JSON.stringify(merged)) return prev;
                  } catch {}
                  return merged;
                });
              }
              if (res.data.storefrontVersion != null) {
                try {
                  localStorage.setItem(STOREFRONT_VERSION_KEY, String(res.data.storefrontVersion));
                } catch {}
              }
              return true;
            }
            return false;
          })
          .catch(() => false)
      ]);

      if (!isMountedRef.current) return false;
      const okCount = results.filter(r => r.status === 'fulfilled' && r.value === true).length;
      if (okCount === 2) {
        markSessionCacheFresh(STOREFRONT_CACHE_KEY);
        return true;
      }
      return false;
    };

    const promise = runSync().finally(() => {
      inFlightStorefrontSyncRef.current = null;
    });
    inFlightStorefrontSyncRef.current = promise;
    return promise;
  }, [productsKey, settingsKey, filamentSubcategoriesKey]);

  // Initial Sync with Live Backend API + Same-Browser Tab Sync + Focus Version Check
  useEffect(() => {
    let isMounted = true;

    syncStorefrontIfNeeded();

    // 3. Verify JWT token via /api/auth/profile only when profile cache is stale
    const token = localStorage.getItem('creotex_auth_token');
    if (token) {
      const skipProfileCheck =
        Boolean(load(authKey, null)) &&
        isSessionCacheFresh(PROFILE_CACHE_KEY);

      if (!skipProfileCheck) {
        api.auth.getProfile()
          .then(profileRes => {
            if (!isMounted || !profileRes?.data) return;
            const serverUser = { ...profileRes.data, token };
            setCurrentUser(serverUser);
            markSessionCacheFresh(PROFILE_CACHE_KEY);
          })
          .catch(err => {
            if (!isMounted) return;
            if (err?.status === 401 || err?.status === 403) {
              setCurrentUser(null);
              localStorage.removeItem(authKey);
              localStorage.removeItem('creotex_auth_token');
              localStorage.removeItem('creotex_admin_session_start');
              clearSessionCache(PROFILE_CACHE_KEY);
              clearAllAdminCaches();
            }
          });
      }
    } else {
      localStorage.removeItem(usersKey);
      localStorage.removeItem(authKey);
    }

    // Instant cross-tab sync within the same browser (0 DB requests)
    const handleStorageSync = (e) => {
      if (!e?.key || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        if (e.key === productsKey && Array.isArray(parsed)) setProducts(parsed);
        else if (e.key === filamentSubcategoriesKey && Array.isArray(parsed)) setFilamentSubcategories(parsed);
        else if (e.key === settingsKey && parsed && typeof parsed === 'object') setStoreSettings(parsed);
        else if (e.key === navbarCategoriesKey && Array.isArray(parsed)) setNavbarCategories(parsed);
        else if (e.key === navbarSettingsKey && parsed) setNavbarSettings(parsed);
        else if (e.key === heroSlidesKey && Array.isArray(parsed)) setHeroSlides(normalizeHeroSlides(parsed));
        else if (e.key === heroSideBannersKey && Array.isArray(parsed)) setHeroSideBanners(parsed);
        else if (e.key === filamentSectionSettingsKey && parsed) setFilamentSectionSettings(parsed);
        else if (e.key === custom3dStudioSettingsKey && parsed) setCustom3dStudioSettings(normalizeCustom3dStudioSettings(parsed));
      } catch {}
    };

    // Lightweight version check when returning to tab (pulls updates immediately if admin saved anywhere)
    const handleVisibilitySync = () => {
      if (document.visibilityState !== 'visible') return;
      if (currentViewRef.current === 'admin') return;
      if (Date.now() - lastVersionCheckRef.current < 5000) return;
      syncStorefrontIfNeeded();
    };

    window.addEventListener('storage', handleStorageSync);
    document.addEventListener('visibilitychange', handleVisibilitySync);

    return () => {
      isMounted = false;
      window.removeEventListener('storage', handleStorageSync);
      document.removeEventListener('visibilitychange', handleVisibilitySync);
    };
  }, [syncStorefrontIfNeeded]);

  // Helper to sync only requested admin datasets if not already fresh in cache
  const syncAdminDatasets = useCallback(async (datasets = [], { force = false } = {}) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('creotex_auth_token') : null;
    if (!token || !Array.isArray(datasets) || datasets.length === 0) return;

    const hasStorageKey = (storeType, key) => {
      try {
        const store = storeType === 'session' ? sessionStorage : localStorage;
        return typeof store !== 'undefined' && store.getItem(key) !== null;
      } catch {
        return false;
      }
    };

    const datasetConfig = {
      orders: {
        cacheKey: ADMIN_ORDERS_CACHE_KEY,
        storageKey: ordersKey,
        storage: 'local',
        fetch: () => api.orders.getAll(),
        apply: (data) => setOrders(data)
      },
      customers: {
        cacheKey: ADMIN_CUSTOMERS_CACHE_KEY,
        storageKey: customersKey,
        storage: 'local',
        fetch: () => api.customers.getAll(),
        apply: (data) => setCustomers(data)
      },
      users: {
        cacheKey: ADMIN_USERS_CACHE_KEY,
        storageKey: ADMIN_USERS_SESSION_KEY,
        storage: 'session',
        fetch: () => api.auth.getAllUsers(),
        apply: (data) => setUsers(data)
      },
      coupons: {
        cacheKey: ADMIN_COUPONS_CACHE_KEY,
        storageKey: couponsKey,
        storage: 'local',
        fetch: () => api.coupons.getAll(),
        apply: (data) => {
          const mapped = {};
          data.forEach(c => {
            if (!c?.code) return;
            const code = String(c.code).toUpperCase();
            mapped[code] = {
              id: c.id || c._id,
              code,
              discountPercent: c.discountType === 'percentage' ? Number(c.discountValue) || 0 : 0,
              flatDiscount: c.discountType === 'fixed' ? Number(c.discountValue) || 0 : 0,
              maxDiscount: c.maxDiscount || null,
              minOrder: Number(c.minOrderValue) || 0,
              label: c.description || (c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`),
              isActive: c.isActive !== false,
              usedCount: c.usedCount || 0
            };
          });
          setCoupons(mapped);
        }
      }
    };

    const tasks = [];
    for (const name of datasets) {
      const cfg = datasetConfig[name];
      if (!cfg || inFlightAdminSyncRef.current.has(name)) continue;
      if (!force && isSessionCacheFresh(cfg.cacheKey, cfg.storage) && hasStorageKey(cfg.storage, cfg.storageKey)) {
        continue;
      }
      inFlightAdminSyncRef.current.add(name);
      tasks.push(
        cfg.fetch()
          .then(res => {
            if (isMountedRef.current && Array.isArray(res?.data)) {
              cfg.apply(res.data);
              markSessionCacheFresh(cfg.cacheKey, cfg.storage);
            }
          })
          .finally(() => inFlightAdminSyncRef.current.delete(name))
      );
    }

    if (tasks.length === 0) return;

    setIsAdminSyncing(true);
    try {
      await Promise.allSettled(tasks);
      markSessionCacheFresh(ADMIN_CACHE_KEY);
    } finally {
      if (isMountedRef.current) {
        setIsAdminSyncing(false);
      }
    }
  }, [ordersKey, customersKey, couponsKey]);

  const refreshAdminData = useCallback(async () => {
    const required = ADMIN_TAB_REQUIRED_DATASETS[adminActiveTab] || ['orders', 'customers', 'users', 'coupons'];
    await syncAdminDatasets(required, { force: true });
  }, [adminActiveTab, syncAdminDatasets]);

  // Load ONLY the datasets needed for the active Admin tab, using cache when fresh
  useEffect(() => {
    if (currentView !== 'admin') return;
    const isAdminUser = currentUser?.role === 'super_admin' || currentUser?.role === 'admin';
    const token = typeof window !== 'undefined' ? localStorage.getItem('creotex_auth_token') : null;
    if (!isAdminUser || !token) return;

    const requiredDatasets = ADMIN_TAB_REQUIRED_DATASETS[adminActiveTab] || [];
    if (requiredDatasets.length > 0) {
      syncAdminDatasets(requiredDatasets, { force: false });
    }
  }, [currentView, currentUser?.role, adminActiveTab, syncAdminDatasets]);

  const persistDelete = async (request, updateLocalState, itemLabel) => {
    try {
      await request();
      updateLocalState();
    } catch (error) {
      if (error.status === 404) {
        updateLocalState();
        return;
      }
      window.alert(`Could not delete ${itemLabel} from the database: ${error.message}`);
    }
  };

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  }, []);

  // View Navigation
  const setAdminActiveTab = useCallback((tab) => {
    const validTab = VALID_ADMIN_TABS.includes(tab) ? tab : 'dashboard';
    setAdminActiveTabState(validTab);
    try {
      localStorage.setItem(adminTabKey, validTab);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (url.pathname.toLowerCase() !== '/super' || url.searchParams.has('tab') || url.searchParams.has('adminTab') || url.searchParams.has('section')) {
          url.pathname = '/super';
          url.searchParams.delete('tab');
          url.searchParams.delete('adminTab');
          url.searchParams.delete('section');
          const cleanSearch = url.searchParams.toString() ? `?${url.searchParams.toString()}` : '';
          window.history.replaceState({ view: 'admin', tab: validTab }, '', `/super${cleanSearch}`);
        }
      }
    } catch {}
  }, []);

  const navigateToAdmin = useCallback((tab = null) => {
    const targetTab = (tab && VALID_ADMIN_TABS.includes(tab)) ? tab : 'dashboard';
    setAdminActiveTab(targetTab);
    setCurrentView("admin");
    try {
      window.history.pushState({ view: 'admin', tab: targetTab }, '', '/super');
    } catch {
      window.location.hash = 'super';
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [setAdminActiveTab]);

  const navigateToStorefront = useCallback(() => {
    setCurrentView("storefront");
    try {
      const p = window.location.pathname.toLowerCase();
      if (p !== '/' || window.location.hash.toLowerCase().includes('super') || window.location.hash.toLowerCase().includes('404') || window.location.search.toLowerCase().includes('tab=')) {
        window.history.pushState({ view: 'storefront' }, '', '/');
      }
    } catch {
      window.location.hash = '';
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const navigateToHome = useCallback(() => {
    setCurrentCategory("all");
    setCurrentView("storefront");
    try {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      if (p !== '/' || h.includes('custom-3d') || h.includes('filaments') || h.includes('404')) {
        window.history.pushState({ view: 'storefront' }, '', '/');
      }
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const navigateToFilaments = useCallback((subCat = "all") => {
    setActiveFilamentSubcategory(subCat);
    setCurrentCategory("filaments");
    setCurrentView("filaments");
    try {
      const slug = subCat && subCat !== 'all' ? slugifyFilament(subCat) : '';
      const nextUrl = slug ? `/filaments/${slug}` : '/filaments';
      if (window.location.pathname !== nextUrl) {
        window.history.pushState({ view: 'filaments', subCat }, '', nextUrl);
      }
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const navigateToCustom3DPrint = useCallback(() => {
    setCurrentCategory("custom-3d-print");
    setCurrentView("custom-3d-print");
    try {
      if (window.location.pathname !== '/custom-3d-print' || window.location.hash) {
        window.history.pushState({ view: 'custom-3d-print' }, '', '/custom-3d-print');
      }
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const navigateTo404 = useCallback(() => {
    setCurrentView("404");
    try {
      window.history.pushState({ view: '404' }, '', '/404');
    } catch {
      window.location.hash = '404';
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Sync state on browser back/forward or hash changes
  useEffect(() => {
    const handleLocationChange = () => {
      const detected = getViewFromLocation();
      if (
        currentViewRef.current === 'admin' &&
        detected !== 'admin' &&
        adminExitInterceptorRef.current?.hasUnsaved?.()
      ) {
        const targetUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        try {
          window.history.pushState({ view: 'admin', tab: adminActiveTabRef.current }, '', '/super');
        } catch {}
        adminExitInterceptorRef.current.promptExit(() => {
          try {
            window.history.replaceState({ view: detected }, '', targetUrl || '/');
          } catch {}
          setCurrentView(detected);
          if (detected === 'filaments') {
            setActiveFilamentSubcategory(getFilamentKeyFromPath(filamentSubcategories));
          }
        });
        return;
      }
      setCurrentView(detected);
      if (detected === 'filaments') {
        setActiveFilamentSubcategory(getFilamentKeyFromPath(filamentSubcategories));
      }
    };

    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, [filamentSubcategories]);

  // 3D Filament Subcategory & Color Variant CRUD
  const updateFilamentSubcategory = useCallback(async (subCategoryKey, updatedMeta) => {
    const keyLower = String(subCategoryKey || '').toLowerCase();
    const currentSubs = filamentSubcategoriesRef.current || [];
    const nextSubs = currentSubs.map(sub => {
      const match = (sub.subCategoryKey && sub.subCategoryKey.toLowerCase() === keyLower) ||
                    (sub.id && updatedMeta.id && sub.id === updatedMeta.id);
      if (match) {
        return { ...sub, ...updatedMeta };
      }
      return sub;
    });
    setFilamentSubcategories(nextSubs);

    const currentProducts = productsRef.current || [];
    let matchedProd = null;
    const nextProducts = currentProducts.map(prod => {
      const match = (prod.subCategory && prod.subCategory.toLowerCase() === keyLower) ||
                    (prod.category === 'filaments' && updatedMeta.productId && prod.id === updatedMeta.productId);
      if (!match) return prod;

      const updatedColors = updatedMeta.colors !== undefined ? updatedMeta.colors : (prod.colors || DEFAULT_FILAMENT_COLORS);
      const discountStr = (updatedMeta.originalPrice && updatedMeta.price && updatedMeta.originalPrice > updatedMeta.price)
        ? `${Math.round(((updatedMeta.originalPrice - updatedMeta.price) / updatedMeta.originalPrice) * 100)}% OFF`
        : prod.discount;

      const updatedProd = {
        ...prod,
        name: updatedMeta.productName || prod.name,
        price: updatedMeta.price !== undefined ? parseFloat(updatedMeta.price) : prod.price,
        originalPrice: updatedMeta.originalPrice !== undefined ? parseFloat(updatedMeta.originalPrice) : prod.originalPrice,
        discount: discountStr,
        badge: updatedMeta.badge !== undefined ? updatedMeta.badge : prod.badge,
        shortDesc: updatedMeta.desc !== undefined ? updatedMeta.desc : prod.shortDesc,
        stock: updatedMeta.stock !== undefined ? parseInt(updatedMeta.stock, 10) : prod.stock,
        image: updatedMeta.image !== undefined ? updatedMeta.image : prod.image,
        colors: updatedColors,
        spoolTypes: updatedMeta.spoolTypes || prod.spoolTypes || ['Filament with Spool', 'Refill'],
        weights: updatedMeta.weights || prod.weights || ['1 kg', '3 kg'],
        specs: {
          ...prod.specs,
          ...(updatedMeta.specs || {}),
          "Print Temp": updatedMeta.printTemp || prod.specs?.["Print Temp"],
          "Bed Temp": updatedMeta.bedTemp || prod.specs?.["Bed Temp"],
          "Recommended Speed": updatedMeta.speed || prod.specs?.["Recommended Speed"],
          "Impact Strength": updatedMeta.strength || prod.specs?.["Impact Strength"]
        }
      };
      matchedProd = updatedProd;
      return updatedProd;
    });

    let createdProd = null;
    if (!matchedProd) {
      const targetSub = nextSubs.find(s => s.subCategoryKey?.toLowerCase() === keyLower) || updatedMeta;
      const cleanKey = (targetSub.subCategoryKey || subCategoryKey || 'CUSTOM').trim();
      const slugKey = cleanKey.toUpperCase().replace(/[^A-Z0-9]/g, '') || Date.now().toString(36).toUpperCase();
      const newProdId = `fil-${targetSub.id || Date.now().toString(36)}`;
      const sellingPrice = parseFloat(updatedMeta.price ?? targetSub.price) || 899;
      const mrpPrice = parseFloat(updatedMeta.originalPrice ?? targetSub.originalPrice) || 1399;
      createdProd = {
        id: newProdId,
        customId: newProdId,
        name: `Creotex ${targetSub.displayName || cleanKey} 1.75mm - Multi-Color`,
        category: 'filaments',
        subCategory: cleanKey,
        categoryLabel: '3D Printing & Filaments',
        price: sellingPrice,
        originalPrice: mrpPrice,
        discount: mrpPrice > sellingPrice ? `${Math.round(((mrpPrice - sellingPrice) / mrpPrice) * 100)}% OFF` : '',
        rating: 4.9,
        reviewsCount: 12,
        stock: parseInt(updatedMeta.stock ?? targetSub.stock, 10) || 150,
        isBestSeller: false,
        isFeatured: targetSub.published !== false,
        isDeal: false,
        badge: targetSub.badge || 'High Precision',
        shortDesc: targetSub.desc || '',
        specs: {
          "Material": targetSub.displayName || cleanKey,
          "Diameter": "1.75mm ± 0.02mm Precision",
          "Print Temp": targetSub.printTemp || '200°C - 230°C',
          "Bed Temp": targetSub.bedTemp || '50°C - 65°C',
          "Recommended Speed": targetSub.speed || 'Up to 500 mm/s',
          "Impact Strength": targetSub.strength || 'High Durability'
        },
        tags: [cleanKey, 'Filaments', '3D Printing'],
        sku: `CTX-3DP-${slugKey}`,
        image: targetSub.image || '/filaments/spool_pla_blue.jpg',
        colors: updatedMeta.colors || targetSub.colors || DEFAULT_FILAMENT_COLORS,
        spoolTypes: ['Filament with Spool', 'Refill'],
        weights: ['1 kg', '3 kg']
      };
      setProducts([createdProd, ...nextProducts]);
    } else {
      setProducts(nextProducts);
    }

    await api.settings.update({ filamentSubcategories: nextSubs });
    if (matchedProd) {
      await api.products.update(matchedProd.id, matchedProd);
    } else if (createdProd) {
      try {
        await api.products.create(createdProd);
      } catch (createErr) {
        // Fallback if SKU collided with an existing product
        await api.products.create({
          ...createdProd,
          sku: `${createdProd.sku}-${Date.now().toString(36).toUpperCase()}`
        });
      }
    }
    markSessionCacheFresh(STOREFRONT_CACHE_KEY);
    return { success: true };
  }, []);

  const addFilamentSubcategory = useCallback(async (newSub) => {
    const baseKey = (newSub.subCategoryKey || newSub.name || 'CUSTOM')
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '') || 'CUSTOM';
    const currentSubs = filamentSubcategoriesRef.current || [];
    let subKey = baseKey;
    let suffix = 2;
    while (currentSubs.some(s => s.subCategoryKey && s.subCategoryKey.toLowerCase() === subKey.toLowerCase())) {
      subKey = `${baseKey}_${suffix++}`;
    }

    const subId = newSub.id || `sub-${Date.now().toString(36)}`;
    const clonedColors = JSON.parse(
      JSON.stringify(newSub.colors && newSub.colors.length > 0 ? newSub.colors : DEFAULT_FILAMENT_COLORS)
    );
    const fullSub = {
      id: subId,
      name: newSub.name || subKey,
      displayName: newSub.displayName || newSub.name || subKey,
      subCategoryKey: subKey,
      badge: newSub.badge || "High Precision",
      badgeColor: newSub.badgeColor || "#06B6D4",
      accentColor: newSub.accentColor || "#06B6D4",
      subtitle: newSub.subtitle || newSub.desc || "Engineering filament formulation for clean, warp-free prints.",
      printTemp: newSub.printTemp || "200°C - 230°C",
      bedTemp: newSub.bedTemp || "50°C - 65°C",
      speed: newSub.speed || "Up to 500 mm/s",
      strength: newSub.strength || "High Durability",
      bestFor: newSub.bestFor || "Robotics Brackets & Rapid Prototyping",
      desc: newSub.desc || "High-performance 3D printing filament engineered for ultra-smooth extrusion and precision layer adhesion.",
      image: newSub.image || "",
      colors: clonedColors,
      price: parseFloat(newSub.price) || 899,
      originalPrice: parseFloat(newSub.originalPrice) || 1399,
      stock: parseInt(newSub.stock, 10) || 150,
      published: newSub.published !== undefined ? Boolean(newSub.published) : true
    };

    const nextSubs = [fullSub, ...currentSubs];
    setFilamentSubcategories(nextSubs);

    const newProduct = {
      id: `fil-${subId}`,
      name: `Creotex ${fullSub.displayName} 1.75mm - Multi-Color`,
      category: "filaments",
      subCategory: subKey,
      categoryLabel: "3D Printing & Filaments",
      price: fullSub.price,
      originalPrice: fullSub.originalPrice,
      discount: fullSub.originalPrice > fullSub.price ? `${Math.round(((fullSub.originalPrice - fullSub.price) / fullSub.originalPrice) * 100)}% OFF` : "30% OFF",
      rating: 4.9,
      reviewsCount: 12,
      stock: fullSub.stock,
      isBestSeller: false,
      isFeatured: fullSub.published,
      isDeal: false,
      badge: fullSub.badge,
      shortDesc: fullSub.desc,
      specs: {
        "Material": fullSub.displayName,
        "Diameter": "1.75mm ± 0.02mm Precision",
        "Print Temp": fullSub.printTemp,
        "Bed Temp": fullSub.bedTemp,
        "Recommended Speed": fullSub.speed,
        "Impact Strength": fullSub.strength,
        "Net Weight": "1.0 KG (2.2 lbs) Spool"
      },
      tags: [subKey, "Filaments", "3D Printing", "Robotics"],
      sku: `CTX-3DP-${subKey.replace(/[^A-Z0-9]/g, '') || subId.toUpperCase()}`,
      image: fullSub.image,
      colors: clonedColors,
      spoolTypes: newSub.spoolTypes || ["Filament with Spool", "Refill"],
      weights: newSub.weights || ["1 kg", "3 kg"]
    };

    setProducts(prev => [newProduct, ...prev]);

    await api.settings.update({ filamentSubcategories: nextSubs });
    try {
      await api.products.create({
        ...newProduct,
        customId: newProduct.id
      });
    } catch {
      await api.products.create({
        ...newProduct,
        customId: newProduct.id,
        sku: `${newProduct.sku}-${Date.now().toString(36).toUpperCase()}`
      });
    }
    markSessionCacheFresh(STOREFRONT_CACHE_KEY);

    return fullSub;
  }, []);

  const toggleFilamentSubcategoryPublish = useCallback(async (subKey) => {
    const keyLower = String(subKey || '').toLowerCase();
    const currentSubs = filamentSubcategoriesRef.current || [];
    const nextSubs = currentSubs.map(s => {
      if (s.subCategoryKey && s.subCategoryKey.toLowerCase() === keyLower) {
        return { ...s, published: s.published === false };
      }
      return s;
    });
    setFilamentSubcategories(nextSubs);

    let targetProd = null;
    setProducts(prev => prev.map(p => {
      if (p.subCategory && p.subCategory.toLowerCase() === keyLower) {
        const updated = { ...p, isFeatured: !p.isFeatured };
        targetProd = updated;
        return updated;
      }
      return p;
    }));

    try {
      await api.settings.update({ filamentSubcategories: nextSubs });
      if (targetProd) {
        await api.products.update(targetProd.id, { isFeatured: targetProd.isFeatured });
      }
      markSessionCacheFresh(STOREFRONT_CACHE_KEY);
    } catch (err) {
      console.warn('[CartContext] Could not sync filament publish state to MongoDB:', err.message);
    }
  }, []);

  const deleteFilamentSubcategory = useCallback((subKey) => {
    setFilamentSubcategories(prev => {
      const next = prev.filter(s => s.subCategoryKey.toLowerCase() !== subKey.toLowerCase());
      api.settings.update({ filamentSubcategories: next }).catch(err => console.warn('[CartContext] Could not sync deleted filament subcategory to MongoDB:', err.message));
      return next;
    });

    setProducts(prev => prev.filter(p => !p.subCategory || p.subCategory.toLowerCase() !== subKey.toLowerCase()));
    api.products.deleteBySubcategory(subKey).catch(err => console.warn('[CartContext] Could not delete products by subcategory from MongoDB:', err.message));
  }, []);

  const resetFilamentSubcategoriesDefaults = useCallback(() => {
    localStorage.removeItem(filamentSubcategoriesKey);
    setFilamentSubcategories(FILAMENT_SUBCATEGORIES);
    api.settings.update({ filamentSubcategories: FILAMENT_SUBCATEGORIES }).catch(err => console.warn('[CartContext] Could not reset filament subcategories in MongoDB:', err.message));
  }, [filamentSubcategoriesKey]);

  const pendingCheckoutRef = useRef(false);

  // Auth Handlers
  const openAuthModal = useCallback((mode = 'login') => {
    if (currentUser) return;
    setAuthModalMode(mode === 'profile' ? 'login' : mode);
    setIsAuthModalOpen(true);
  }, [currentUser]);

  const closeAuthModal = useCallback(() => {
    pendingCheckoutRef.current = false;
    setIsAuthModalOpen(false);
  }, []);

  const login = useCallback(async (email, password, directUserData = null) => {
    const resumePendingCheckout = () => {
      const shouldResume = pendingCheckoutRef.current;
      pendingCheckoutRef.current = false;
      setIsAuthModalOpen(false);
      if (shouldResume) {
        setCheckoutStep(1);
        setIsCheckoutOpen(true);
      }
    };

    if (directUserData) {
      if (directUserData.token) {
        localStorage.setItem('creotex_auth_token', directUserData.token);
      }
      setCurrentUser(directUserData);
      resumePendingCheckout();
      return { success: true };
    }

    try {
      const response = await api.auth.login({ email, password });
      if (response && response.data) {
        const u = response.data;
        if (u.token) {
          localStorage.setItem('creotex_auth_token', u.token);
        }
        setCurrentUser(u);
        resumePendingCheckout();
        return { success: true };
      }
      return { success: false, message: 'Authentication failed.' };
    } catch (apiErr) {
      return { success: false, message: apiErr.message || 'Invalid email address or password.' };
    }
  }, []);

  const signup = useCallback(async (formData) => {
    try {
      const response = await api.auth.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone || '',
        city: formData.city || 'India'
      });

      if (response && (response.data || response.success)) {
        // Do NOT auto-login after signup; user must log in explicitly on the Login form
        try {
          localStorage.removeItem('creotex_auth_token');
          localStorage.removeItem(authKey);
        } catch {}
        return {
          success: true,
          message: 'Account created successfully! Please login with your email and password.'
        };
      }
      return { success: false, message: 'Registration failed.' };
    } catch (apiErr) {
      return { success: false, message: apiErr.message || 'Unable to register account right now.' };
    }
  }, [authKey]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    setUsers([]);
    localStorage.removeItem(authKey);
    localStorage.removeItem('creotex_auth_token');
    localStorage.removeItem('creotex_admin_session_start');
    clearAllAdminCaches();
    clearSessionCache(PROFILE_CACHE_KEY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('creotex:clear-media-cache'));
    }
    setCurrentView('storefront');
  }, [authKey]);

  const updateProfile = useCallback(async (profileData) => {
    if (!currentUser) return { success: false, message: 'Not logged in' };
    try {
      const response = await api.auth.updateProfile({
        name: profileData.name,
        phone: profileData.phone,
        city: profileData.city
      });
      const serverData = response?.data || profileData;
      const updated = { ...currentUser, ...serverData, token: currentUser.token };
      setCurrentUser(updated);
      setUsers(prev => prev.map(u => ((u.id || u._id) === (currentUser.id || currentUser._id) ? updated : u)));
      return { success: true, data: updated };
    } catch (err) {
      return { success: false, message: err?.message || 'Could not update profile in database' };
    }
  }, [currentUser]);

  // Admin User CRUD (synced with MongoDB)
  const addUser = useCallback(async (userData) => {
    const response = await api.auth.createUser(userData);
    if (response?.data) {
      const created = {
        ...response.data,
        id: response.data.id || response.data._id
      };
      setUsers(prev => [created, ...prev]);
      return { success: true, data: created };
    }
    throw new Error('Failed to create user on server');
  }, []);

  const updateUser = useCallback(async (userId, updatedData) => {
    const response = await api.auth.updateUser(userId, updatedData);
    const merged = response?.data ? { ...response.data, id: response.data.id || response.data._id || userId } : updatedData;
    setUsers(prev => prev.map(u => ((u.id || u._id) === userId ? { ...u, ...merged } : u)));
    if ((currentUser?.id || currentUser?._id) === userId) {
      setCurrentUser(prev => ({ ...prev, ...merged }));
    }
    return { success: true, data: merged };
  }, [currentUser]);

  const deleteUser = useCallback(async (userId) => {
    await persistDelete(
      () => api.auth.deleteUser(userId),
      () => setUsers(prev => prev.filter(u => (u.id || u._id) !== userId)),
      'user'
    );
  }, []);

  const resetUserPassword = useCallback(async (userId, newPassword) => {
    await api.auth.updateUser(userId, { password: newPassword });
    return { success: true };
  }, []);

  const toggleUserStatus = useCallback(async (userId) => {
    const existing = users.find(u => (u.id || u._id) === userId);
    if (!existing) return;
    const nextStatus = existing.status === 'Active' ? 'Suspended' : 'Active';
    await api.auth.updateUser(userId, { status: nextStatus });
    setUsers(prev => prev.map(u => ((u.id || u._id) === userId ? { ...u, status: nextStatus } : u)));
  }, [users]);

  // Cart Methods
  const addItem = useCallback((productId, quantity = 1, customConfig = null) => {
    const product = typeof productId === 'object' ? productId : products.find(p => p.id === productId);
    if (!product) return false;

    const cartItemId = customConfig ? `${product.id}-${JSON.stringify(customConfig)}` : product.id;

    setItems(prev => {
      const existingIndex = prev.findIndex(item => item.cartItemId === cartItemId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = Math.min(updated[existingIndex].quantity + quantity, product.stock || 99);
        updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
        return updated;
      } else {
        const resolvedImage = customConfig && Object.prototype.hasOwnProperty.call(customConfig, 'image')
          ? customConfig.image
          : product.image;
        return [
          ...prev,
          {
            cartItemId,
            id: product.id,
            name: product.name,
            price: customConfig && customConfig.customPrice ? customConfig.customPrice : product.price,
            originalPrice: product.originalPrice,
            image: resolvedImage,
            category: product.category,
            sku: product.sku,
            stock: product.stock || 99,
            quantity: Math.min(quantity, product.stock || 99),
            customConfig: customConfig
          }
        ];
      }
    });

    setIsCartOpen(true);
    return true;
  }, [products]);

  const updateQuantity = useCallback((cartItemId, quantity) => {
    if (quantity <= 0) {
      setItems(prev => prev.filter(item => item.cartItemId !== cartItemId));
    } else {
      setItems(prev => prev.map(item => {
        if (item.cartItemId === cartItemId) {
          return { ...item, quantity: Math.min(quantity, item.stock) };
        }
        return item;
      }));
    }
  }, []);

  const removeItem = useCallback((cartItemId) => {
    setItems(prev => prev.filter(item => item.cartItemId !== cartItemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  // Coupon Methods (validated against MongoDB /api/coupons/validate)
  const applyCoupon = useCallback(async (code) => {
    const upperCode = String(code || '').trim().toUpperCase();
    if (!upperCode) {
      return { success: false, message: 'Please enter a coupon code.' };
    }

    const currentSubtotal = items.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);

    try {
      const response = await api.coupons.validate(upperCode, currentSubtotal);
      if (response?.data) {
        const d = response.data;
        setAppliedCoupon({
          code: d.code || upperCode,
          discountPercent: d.discountType === 'percentage' ? Number(d.discountValue) || 0 : 0,
          flatDiscount: d.discountType === 'fixed' ? Number(d.discountValue) || 0 : 0,
          maxDiscount: d.maxDiscount || null,
          minOrder: Number(d.minOrderValue) || 0,
          label: response.message || d.code || upperCode
        });
        return { success: true, message: response.message || 'Coupon applied!' };
      }
      return { success: false, message: 'Invalid coupon code!' };
    } catch (err) {
      return { success: false, message: err?.message || 'Invalid or expired coupon code.' };
    }
  }, [items]);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  // Wishlist
  const toggleWishlist = useCallback((productId) => {
    setWishlist(prev => (prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]));
  }, []);

  const isInWishlist = useCallback((productId) => wishlist.includes(productId), [wishlist]);

  // Unified Cart Calculations (Single memoized loop for max performance)
  const cartCalculations = useMemo(() => {
    let count = 0;
    let subtotal = 0;
    let originalSubtotal = 0;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const qty = item.quantity || 1;
      count += qty;
      subtotal += (item.price || 0) * qty;
      originalSubtotal += (item.originalPrice || item.price || 0) * qty;
    }

    let discountAmount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.flatDiscount) {
        discountAmount = Math.min(appliedCoupon.flatDiscount, subtotal);
      } else if (appliedCoupon.discountPercent) {
        discountAmount = Math.round((subtotal * appliedCoupon.discountPercent) / 100);
        if (appliedCoupon.maxDiscount && discountAmount > appliedCoupon.maxDiscount) {
          discountAmount = appliedCoupon.maxDiscount;
        }
      }
    }

    const freeThreshold = storeSettings.freeShippingThreshold || 999;
    const stdShipping = storeSettings.standardShippingCost || 79;
    const gstRateVal = (storeSettings.gstRate || 18) / 100;

    const shippingCost = (subtotal === 0 || subtotal >= freeThreshold) ? 0 : stdShipping;
    const total = Math.max(0, subtotal - discountAmount + shippingCost);
    const basePrice = Math.round(total / (1 + gstRateVal));
    const gstAmount = total - basePrice;

    const needed = Math.max(0, freeThreshold - subtotal);
    const percent = Math.min(100, Math.round((subtotal / freeThreshold) * 100));

    return {
      totalCount: count,
      subtotal,
      originalSubtotal,
      discountAmount,
      shippingCost,
      total,
      gst: { basePrice, gstAmount },
      freeShipping: {
        qualified: subtotal >= freeThreshold,
        subtotal,
        threshold: freeThreshold,
        needed,
        percent
      },
      totalSavings: (originalSubtotal - subtotal) + discountAmount
    };
  }, [items, appliedCoupon, storeSettings.freeShippingThreshold, storeSettings.standardShippingCost, storeSettings.gstRate]);

  // Filters Reset
  const resetFilters = useCallback(() => {
    setCurrentCategory("all");
    setCurrentTag("all");
    setMaxPrice(50000);
    setSearchQuery("");
    setSortBy("featured");
  }, []);

  const openQuickView = useCallback((productId) => {
    const product = typeof productId === 'object' ? productId : products.find(p => p.id === productId);
    if (product) {
      setQuickViewProduct(product);
    }
  }, [products]);

  const closeQuickView = useCallback(() => setQuickViewProduct(null), []);

  const openCheckoutModal = useCallback(() => {
    if (items.length === 0) return;
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('creotex_auth_token'));
    if (!currentUser || !hasToken) {
      pendingCheckoutRef.current = true;
      setIsCartOpen(false);
      openAuthModal('login');
      return;
    }
    setIsCartOpen(false);
    setCheckoutStep(1);
    setIsCheckoutOpen(true);
  }, [items.length, currentUser, openAuthModal]);

  const closeCheckoutModal = useCallback(() => setIsCheckoutOpen(false), []);

  const openTrackOrderModal = useCallback((initialQuery = '') => {
    setIsCheckoutOpen(false);
    setIsCartOpen(false);
    setTrackOrderInitialQuery(String(initialQuery || '').trim());
    setIsTrackOrderOpen(true);
  }, []);

  const closeTrackOrderModal = useCallback(() => setIsTrackOrderOpen(false), []);

  // Product CRUD
  const addProduct = useCallback(async (productData) => {
    const newId = productData.id || `3dp-${Date.now().toString().slice(-4)}`;
    const productToAdd = {
      ...productData,
      id: newId,
      customId: newId,
      rating: productData.rating || 5.0,
      reviewsCount: productData.reviewsCount || 1,
      createdAt: new Date().toISOString()
    };

    // 1. Instantly update local state so UI updates with zero lag
    setProducts(prev => [productToAdd, ...prev]);

    // 2. Persist to MongoDB database via Backend API
    try {
      const response = await api.products.create({
        ...productToAdd,
        customId: newId,
        sku: (productToAdd.sku || `CTX-${Date.now()}`).toUpperCase().trim()
      });
      if (response && response.data) {
        const saved = response.data;
        const normalized = {
          ...saved,
          id: saved.customId || (saved._id ? saved._id.toString() : newId)
        };
        setProducts(prev => prev.map(p => (p.id === newId ? normalized : p)));
        return normalized;
      }
    } catch (err) {
      console.warn('[CartContext] Could not persist product to MongoDB:', err.message);
    }
    return productToAdd;
  }, []);

  const updateProduct = useCallback(async (id, updatedData) => {
    const existing = (productsRef.current || []).find(p => p.id === id);
    const mergedProd = existing ? { ...existing, ...updatedData } : updatedData;
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, ...updatedData } : p)));

    // Keep filamentSubcategories in sync when a filament product is edited from Admin Products
    let syncedSubs = null;
    if (mergedProd?.category === 'filaments' && mergedProd?.subCategory) {
      const subLower = String(mergedProd.subCategory).toLowerCase();
      const currentSubs = filamentSubcategoriesRef.current || [];
      let changed = false;
      const nextSubs = currentSubs.map((sub) => {
        if (sub.subCategoryKey && sub.subCategoryKey.toLowerCase() === subLower) {
          changed = true;
          return {
            ...sub,
            ...(updatedData.colors !== undefined ? { colors: updatedData.colors } : {}),
            ...(updatedData.price !== undefined ? { price: parseFloat(updatedData.price) } : {}),
            ...(updatedData.originalPrice !== undefined ? { originalPrice: parseFloat(updatedData.originalPrice) } : {}),
            ...(updatedData.stock !== undefined ? { stock: parseInt(updatedData.stock, 10) } : {}),
            ...(updatedData.image !== undefined ? { image: updatedData.image } : {})
          };
        }
        return sub;
      });
      if (changed) {
        syncedSubs = nextSubs;
        setFilamentSubcategories(nextSubs);
      }
    }

    try {
      await api.products.update(id, updatedData);
      if (syncedSubs) {
        await api.settings.update({ filamentSubcategories: syncedSubs });
      }
      markSessionCacheFresh(STOREFRONT_CACHE_KEY);
    } catch (err) {
      console.warn('[CartContext] Could not update product in MongoDB:', err.message);
      throw err;
    }
  }, []);

  const deleteProduct = useCallback(async (id) => {
    await persistDelete(
      () => api.products.delete(id),
      () => setProducts(prev => prev.filter(p => p.id !== id)),
      'product'
    );
  }, []);

  const updateStock = useCallback(async (id, newStock) => {
    const stockVal = Math.max(0, parseInt(newStock, 10));
    setProducts(prev => prev.map(p => (p.id === id ? { ...p, stock: stockVal } : p)));

    try {
      await api.products.update(id, { stock: stockVal });
    } catch (err) {
      console.warn('[CartContext] Could not update stock in MongoDB:', err.message);
    }
  }, []);

  // Order CRUD
  const createOrder = useCallback(async (orderData) => {
    const hasToken = typeof window !== 'undefined' && Boolean(localStorage.getItem('creotex_auth_token'));
    if (!currentUser || !hasToken) {
      throw new Error('Please login to place an order.');
    }
    const response = await api.orders.create(orderData);
    if (response && response.data) {
      const o = response.data;
      const normalized = {
        ...o,
        id: o.orderId || o.id || `ORD-${Date.now().toString().slice(-4)}`
      };
      setOrders(prev => [normalized, ...prev]);
      try {
        const recentRaw = localStorage.getItem('creotex_recent_orders');
        const recentList = recentRaw ? JSON.parse(recentRaw) : [];
        const updatedRecent = [
          {
            orderId: normalized.id,
            trackingNumber: normalized.trackingNumber || '',
            totalAmount: normalized.totalAmount || 0,
            createdAt: normalized.createdAt || new Date().toISOString()
          },
          ...(Array.isArray(recentList) ? recentList.filter(r => r?.orderId !== normalized.id) : [])
        ].slice(0, 6);
        localStorage.setItem('creotex_recent_orders', JSON.stringify(updatedRecent));
      } catch {}
      clearCart();
      return normalized;
    }
    throw new Error('Failed to create order on server');
  }, [clearCart, currentUser]);

  const updateOrderStatus = useCallback(async (orderId, newStatus, trackingNumber, trackingCarrier, note) => {
    setOrders(prev => prev.map(o => {
      if (o.id !== orderId && o.orderId !== orderId) return o;
      const nextTimeline = Array.isArray(o.timeline) ? [...o.timeline] : [];
      if (newStatus || trackingNumber !== undefined || note) {
        nextTimeline.push({
          status: newStatus || o.orderStatus,
          timestamp: new Date().toISOString(),
          note: note || (trackingNumber !== undefined && trackingNumber !== o.trackingNumber
            ? `Tracking AWB updated to ${trackingNumber}`
            : `Status updated to ${newStatus || o.orderStatus}`)
        });
      }
      return {
        ...o,
        ...(newStatus ? { orderStatus: newStatus } : {}),
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(trackingCarrier !== undefined ? { trackingCarrier } : {}),
        timeline: nextTimeline
      };
    }));

    try {
      const payload = {
        ...(newStatus ? { orderStatus: newStatus } : {}),
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(trackingCarrier !== undefined ? { trackingCarrier } : {}),
        ...(note !== undefined ? { note } : {})
      };
      await api.orders.updateStatus(orderId, payload);
    } catch (err) {
      console.warn('[CartContext] Could not update order status in MongoDB:', err.message);
    }
  }, []);

  const deleteOrder = useCallback(async (orderId) => {
    await persistDelete(
      () => api.orders.delete(orderId),
      () => setOrders(prev => prev.filter(o => o.id !== orderId)),
      'order'
    );
  }, []);

  // Coupon CRUD (synced with MongoDB)
  const addCoupon = useCallback(async (code, couponData) => {
    const upper = String(code || '').trim().toUpperCase();
    const isFixed = Boolean(couponData.flatDiscount);
    const payload = {
      code: upper,
      discountType: isFixed ? 'fixed' : 'percentage',
      discountValue: Number(isFixed ? couponData.flatDiscount : (couponData.discountPercent || couponData.discountValue || 10)),
      minOrderValue: Number(couponData.minOrder || couponData.minOrderValue || 0),
      description: couponData.label || couponData.description || `Special coupon ${upper}`
    };

    const res = await api.coupons.create(payload);
    const saved = res?.data;
    setCoupons(prev => ({
      ...prev,
      [upper]: {
        ...couponData,
        id: saved?.id || saved?._id || upper,
        code: upper,
        minOrder: payload.minOrderValue,
        label: payload.description
      }
    }));
    return res;
  }, []);

  const deleteCoupon = useCallback(async (code) => {
    const target = coupons?.[code];
    const identifier = target?.id || code;
    await persistDelete(
      () => api.coupons.delete(identifier),
      () => {
        setCoupons(prev => {
          const next = { ...prev };
          delete next[code];
          return next;
        });
      },
      'coupon'
    );
  }, [coupons]);

  // Customer CRUD
  const addCustomer = useCallback(async (customerData) => {
    const id = `CUST-${Date.now().toString().slice(-3)}`;
    const newCust = {
      ...customerData,
      id,
      totalOrders: 1,
      joinedDate: new Date().toISOString().slice(0, 10),
      status: "Active"
    };
    setCustomers(prev => [newCust, ...prev]);

    try {
      await api.customers.create(newCust);
    } catch (err) {
      console.warn('[CartContext] Could not persist customer to MongoDB:', err.message);
    }
  }, []);

  const updateCustomer = useCallback(async (id, data) => {
    setCustomers(prev => prev.map(c => (c.id === id ? { ...c, ...data } : c)));

    try {
      await api.customers.update(id, data);
    } catch (err) {
      console.warn('[CartContext] Could not update customer in MongoDB:', err.message);
    }
  }, []);

  const deleteCustomer = useCallback(async (id) => {
    await persistDelete(
      () => api.customers.delete(id),
      () => setCustomers(prev => prev.filter(c => c.id !== id)),
      'customer'
    );
  }, []);

  // Store Settings & Reset
  const updateStoreSettings = useCallback(async (newSettings) => {
    setStoreSettings(prev => ({ ...prev, ...newSettings }));

    try {
      await api.settings.update(newSettings);
      return true;
    } catch (err) {
      console.warn('[CartContext] Could not persist settings to MongoDB:', err.message);
      return false;
    }
  }, []);

  const resetDemoData = useCallback(async () => {
    localStorage.removeItem(productsKey);
    localStorage.removeItem(ordersKey);
    localStorage.removeItem(couponsKey);
    localStorage.removeItem(customersKey);
    localStorage.removeItem(settingsKey);
    localStorage.removeItem(usersKey);
    localStorage.removeItem(authKey);
    localStorage.removeItem(navbarCategoriesKey);
    localStorage.removeItem(navbarSettingsKey);
    localStorage.removeItem(filamentSectionSettingsKey);
    clearSessionCache(STOREFRONT_CACHE_KEY);
    clearAllAdminCaches();
    clearSessionCache(PROFILE_CACHE_KEY);

    const demo = await import('../data/adminDemoData');
    setProducts(PRODUCTS_DATA);
    setOrders(demo.INITIAL_ORDERS || []);
    setCoupons(COUPON_CODES);
    setCustomers(demo.INITIAL_CUSTOMERS || []);
    setStoreSettings(demo.INITIAL_SETTINGS || DEFAULT_STORE_SETTINGS);
    setUsers(demo.INITIAL_USERS || []);
    setCurrentUser(null);
    setNavbarCategories(DEFAULT_NAVBAR_CATEGORIES);
    setNavbarSettings(DEFAULT_NAVBAR_SETTINGS);
    setFilamentSectionSettings(DEFAULT_FILAMENT_SECTION_SETTINGS);
  }, [productsKey, ordersKey, couponsKey, customersKey, settingsKey, usersKey, authKey, navbarCategoriesKey, navbarSettingsKey, filamentSectionSettingsKey]);

  // Navbar Categories CRUD (syncs to localStorage + MongoDB StoreSettings)
  const addNavbarCategory = useCallback((newCat) => {
    const id = newCat.id ? newCat.id.toLowerCase().replace(/[^a-z0-9_-]/g, '-') : `cat-${Date.now().toString(36)}`;
    setNavbarCategories(prev => {
      const order = newCat.order || (prev.length + 1);
      const catToAdd = {
        ...newCat,
        id,
        order: Number(order),
        active: newCat.active !== undefined ? newCat.active : true
      };
      const next = [...prev, catToAdd];
      api.settings.update({ navbarCategories: next }).catch(err => console.warn('[CartContext] Could not sync navbar categories:', err.message));
      return next;
    });
  }, []);

  const updateNavbarCategory = useCallback((id, updatedData) => {
    setNavbarCategories(prev => {
      const next = prev.map(c => (c.id === id ? { ...c, ...updatedData } : c));
      api.settings.update({ navbarCategories: next }).catch(err => console.warn('[CartContext] Could not sync updated navbar category:', err.message));
      return next;
    });
  }, []);

  const deleteNavbarCategory = useCallback((id) => {
    setNavbarCategories(prev => {
      const next = prev.filter(c => c.id !== id);
      api.settings.update({ navbarCategories: next }).catch(err => console.warn('[CartContext] Could not sync deleted navbar category:', err.message));
      return next;
    });
  }, []);

  const toggleNavbarCategoryActive = useCallback((id) => {
    setNavbarCategories(prev => {
      const next = prev.map(c => (c.id === id ? { ...c, active: !c.active } : c));
      api.settings.update({ navbarCategories: next }).catch(err => console.warn('[CartContext] Could not sync navbar category toggle:', err.message));
      return next;
    });
  }, []);

  const updateNavbarSettings = useCallback((newSettings) => {
    setNavbarSettings(prev => {
      const next = { ...prev, ...newSettings };
      api.settings.update({ navbarSettings: next }).catch(err => console.warn('[CartContext] Could not sync navbar settings:', err.message));
      return next;
    });
  }, []);

  const reorderNavbarCategories = useCallback((reorderedCats) => {
    setNavbarCategories(reorderedCats);
    api.settings.update({ navbarCategories: reorderedCats }).catch(err => console.warn('[CartContext] Could not sync reordered navbar categories:', err.message));
  }, []);

  const resetNavbarCategoriesDefaults = useCallback(() => {
    localStorage.removeItem(navbarCategoriesKey);
    localStorage.removeItem(navbarSettingsKey);
    setNavbarCategories(DEFAULT_NAVBAR_CATEGORIES);
    setNavbarSettings(DEFAULT_NAVBAR_SETTINGS);
    api.settings.update({
      navbarCategories: DEFAULT_NAVBAR_CATEGORIES,
      navbarSettings: DEFAULT_NAVBAR_SETTINGS
    }).catch(() => {});
  }, [navbarCategoriesKey, navbarSettingsKey]);

  // Hero Slides & Banners CRUD (syncs to localStorage + MongoDB StoreSettings)
  const addHeroSlide = useCallback((newSlide) => {
    setHeroSlides(prev => {
      const id = newSlide.id || `slide-${Date.now().toString(36)}`;
      const order = newSlide.order || (prev.length + 1);
      const slideToAdd = {
        ...newSlide,
        id,
        order: Number(order),
        active: newSlide.active !== undefined ? newSlide.active : true
      };
      const next = [...prev, slideToAdd];
      api.settings.update({ heroSlides: next }).catch(err => console.warn('[CartContext] Could not sync added hero slide:', err.message));
      return next;
    });
  }, []);

  const updateHeroSlide = useCallback((id, updatedData) => {
    setHeroSlides(prev => {
      const next = prev.map(s => (s.id === id ? { ...s, ...updatedData } : s));
      api.settings.update({ heroSlides: next }).catch(err => console.warn('[CartContext] Could not sync updated hero slide:', err.message));
      return next;
    });
  }, []);

  const deleteHeroSlide = useCallback((id) => {
    setHeroSlides(prev => {
      const next = prev.filter(s => s.id !== id);
      api.settings.update({ heroSlides: next }).catch(err => console.warn('[CartContext] Could not sync deleted hero slide:', err.message));
      return next;
    });
  }, []);

  const toggleHeroSlideActive = useCallback((id) => {
    setHeroSlides(prev => {
      const next = prev.map(s => (s.id === id ? { ...s, active: !s.active } : s));
      api.settings.update({ heroSlides: next }).catch(err => console.warn('[CartContext] Could not sync hero slide toggle:', err.message));
      return next;
    });
  }, []);

  const reorderHeroSlides = useCallback((reorderedSlides) => {
    setHeroSlides(reorderedSlides);
    api.settings.update({ heroSlides: reorderedSlides }).catch(err => console.warn('[CartContext] Could not sync reordered hero slides:', err.message));
  }, []);

  const addHeroSideBanner = useCallback((newBanner) => {
    setHeroSideBanners(prev => {
      const id = newBanner.id || `side-${Date.now().toString(36)}`;
      const order = newBanner.order || (prev.length + 1);
      const bannerToAdd = {
        ...newBanner,
        id,
        order: Number(order),
        active: newBanner.active !== undefined ? newBanner.active : true
      };
      const next = [...prev, bannerToAdd];
      api.settings.update({ heroSideBanners: next }).catch(err => console.warn('[CartContext] Could not sync added side banner:', err.message));
      return next;
    });
  }, []);

  const updateHeroSideBanner = useCallback((id, updatedData) => {
    setHeroSideBanners(prev => {
      const next = prev.map(b => (b.id === id ? { ...b, ...updatedData } : b));
      api.settings.update({ heroSideBanners: next }).catch(err => console.warn('[CartContext] Could not sync updated side banner:', err.message));
      return next;
    });
  }, []);

  const deleteHeroSideBanner = useCallback((id) => {
    setHeroSideBanners(prev => {
      const next = prev.filter(b => b.id !== id);
      api.settings.update({ heroSideBanners: next }).catch(err => console.warn('[CartContext] Could not sync deleted side banner:', err.message));
      return next;
    });
  }, []);

  const toggleHeroSideBannerActive = useCallback((id) => {
    setHeroSideBanners(prev => {
      const next = prev.map(b => (b.id === id ? { ...b, active: !b.active } : b));
      api.settings.update({ heroSideBanners: next }).catch(err => console.warn('[CartContext] Could not sync side banner toggle:', err.message));
      return next;
    });
  }, []);

  const reorderHeroSideBanners = useCallback((reorderedBanners) => {
    setHeroSideBanners(reorderedBanners);
    api.settings.update({ heroSideBanners: reorderedBanners }).catch(err => console.warn('[CartContext] Could not sync reordered side banners:', err.message));
  }, []);

  const updateHeroSettings = useCallback((newSettings) => {
    setHeroSettings(prev => ({ ...prev, ...newSettings }));
  }, []);

  const resetHeroDefaults = useCallback(() => {
    localStorage.removeItem(heroSlidesKey);
    localStorage.removeItem(heroSideBannersKey);
    localStorage.removeItem(heroSettingsKey);
    setHeroSlides(DEFAULT_HERO_SLIDES);
    setHeroSideBanners(DEFAULT_HERO_SIDE_BANNERS);
    setHeroSettings(DEFAULT_HERO_SETTINGS);
    api.settings.update({
      heroSlides: DEFAULT_HERO_SLIDES,
      heroSideBanners: DEFAULT_HERO_SIDE_BANNERS
    }).catch(err => console.warn('[CartContext] Could not reset hero banners in MongoDB:', err.message));
  }, [heroSlidesKey, heroSideBannersKey, heroSettingsKey]);

  // Filament Section Settings
  const updateFilamentSectionSettings = useCallback((newSettings) => {
    setFilamentSectionSettings(prev => {
      const next = { ...prev, ...newSettings };
      api.settings.update({ filamentSectionSettings: next })
        .catch(err => console.warn('[CartContext] Could not sync filament section settings to MongoDB:', err.message));
      return next;
    });
  }, []);

  const resetFilamentSectionDefaults = useCallback(() => {
    localStorage.removeItem(filamentSectionSettingsKey);
    setFilamentSectionSettings(DEFAULT_FILAMENT_SECTION_SETTINGS);
    api.settings.update({ filamentSectionSettings: DEFAULT_FILAMENT_SECTION_SETTINGS })
      .catch(() => {});
  }, [filamentSectionSettingsKey]);

  // Custom 3D Printing Studio Settings (synced to MongoDB)
  const updateCustom3dStudioSettings = useCallback(async (newSettings) => {
    let nextMerged = null;
    setCustom3dStudioSettings(prev => {
      nextMerged = { ...prev, ...newSettings };
      return nextMerged;
    });
    try {
      await api.settings.update({ custom3dStudioSettings: nextMerged || newSettings });
      return true;
    } catch (err) {
      console.warn('[CartContext] Could not sync custom 3d studio settings to MongoDB:', err.message);
      return false;
    }
  }, []);

  const resetCustom3dStudioDefaults = useCallback(() => {
    localStorage.removeItem(custom3dStudioSettingsKey);
    setCustom3dStudioSettings(DEFAULT_CUSTOM_3D_STUDIO_SETTINGS);
    api.settings.update({ custom3dStudioSettings: DEFAULT_CUSTOM_3D_STUDIO_SETTINGS })
      .catch(() => {});
  }, [custom3dStudioSettingsKey]);

  // Global Website Media Management (called from Admin Image Library)
  const deleteImageAcrossSite = useCallback((rawUrl) => {
    if (!rawUrl) return;
    const resolvedTarget = resolveImageUrl(rawUrl) || rawUrl;
    const matchesTarget = (candidate) => {
      if (!candidate) return false;
      return candidate === rawUrl || resolveImageUrl(candidate) === resolvedTarget;
    };

    // Track deleted URL so static assets stay removed from the library view
    setDeletedMediaUrls((prev) => {
      const next = Array.from(new Set([...prev, rawUrl, resolvedTarget]));
      safeSave(deletedMediaKey, next);
      return next;
    });

    // 1. Clean Hero Slides
    setHeroSlides((prev) => {
      let changed = false;
      const next = prev.map((s) => {
        if (matchesTarget(s.imageUrl)) {
          changed = true;
          return { ...s, imageUrl: '' };
        }
        return s;
      });
      if (changed) {
        api.settings.update({ heroSlides: next }).catch(() => {});
      }
      return changed ? next : prev;
    });

    // 2. Clean Filament Subcategories & Color Variants
    setFilamentSubcategories((prev) => {
      let changed = false;
      const next = prev.map((sub) => {
        let subChanged = false;
        let nextSubImg = sub.image;
        if (matchesTarget(sub.image)) {
          nextSubImg = '';
          subChanged = true;
        }
        const nextColors = (sub.colors || []).map((col) => {
          let colChanged = false;
          let nextColImg = col.image;
          if (matchesTarget(col.image)) {
            nextColImg = '';
            colChanged = true;
          }
          const origImgs = Array.isArray(col.images) ? col.images : [];
          const nextImgs = origImgs.filter((u) => !matchesTarget(u));
          if (nextImgs.length !== origImgs.length) colChanged = true;
          if (colChanged) {
            subChanged = true;
            if (!nextColImg && nextImgs.length > 0) nextColImg = nextImgs[0];
            return { ...col, image: nextColImg, images: nextImgs };
          }
          return col;
        });
        if (subChanged) {
          changed = true;
          return { ...sub, image: nextSubImg, colors: nextColors };
        }
        return sub;
      });
      if (changed) {
        api.settings.update({ filamentSubcategories: next }).catch(() => {});
      }
      return changed ? next : prev;
    });

    // 3. Clean Products using this image (image, images[], and colors[])
    setProducts((prev) => {
      const updates = [];
      const next = prev.map((p) => {
        let pChanged = false;
        const patch = {};
        let nextImg = p.image;
        if (matchesTarget(p.image)) {
          nextImg = '';
          patch.image = '';
          pChanged = true;
        }
        let nextImgs = p.images;
        if (Array.isArray(p.images)) {
          const filteredImgs = p.images.filter((u) => !matchesTarget(u));
          if (filteredImgs.length !== p.images.length) {
            nextImgs = filteredImgs;
            patch.images = filteredImgs;
            pChanged = true;
          }
        }
        let nextColors = p.colors;
        if (Array.isArray(p.colors)) {
          let colorsChanged = false;
          const mappedColors = p.colors.map((col) => {
            let colChanged = false;
            let nextColImg = col.image;
            if (matchesTarget(col.image)) {
              nextColImg = '';
              colChanged = true;
            }
            const origColImgs = Array.isArray(col.images) ? col.images : [];
            const filteredColImgs = origColImgs.filter((u) => !matchesTarget(u));
            if (filteredColImgs.length !== origColImgs.length) colChanged = true;
            if (colChanged) {
              colorsChanged = true;
              if (!nextColImg && filteredColImgs.length > 0) nextColImg = filteredColImgs[0];
              return { ...col, image: nextColImg, images: filteredColImgs };
            }
            return col;
          });
          if (colorsChanged) {
            nextColors = mappedColors;
            patch.colors = mappedColors;
            pChanged = true;
          }
        }
        if (pChanged) {
          updates.push({ id: p.id, patch });
          return { ...p, image: nextImg, images: nextImgs, colors: nextColors };
        }
        return p;
      });
      updates.forEach(({ id: pid, patch }) => {
        api.products.update(pid, patch).catch(() => {});
      });
      return updates.length > 0 ? next : prev;
    });
  }, [deletedMediaKey]);

  const replaceImageAcrossSite = useCallback((oldRawUrl, newUrl) => {
    if (!oldRawUrl || !newUrl) return;
    const resolvedOld = resolveImageUrl(oldRawUrl) || oldRawUrl;
    const matchesOld = (candidate) => {
      if (!candidate) return false;
      return candidate === oldRawUrl || resolveImageUrl(candidate) === resolvedOld;
    };

    // 1. Update Hero Slides
    setHeroSlides((prev) => {
      let changed = false;
      const next = prev.map((s) => {
        if (matchesOld(s.imageUrl)) {
          changed = true;
          return { ...s, imageUrl: newUrl };
        }
        return s;
      });
      if (changed) {
        api.settings.update({ heroSlides: next }).catch(() => {});
      }
      return changed ? next : prev;
    });

    // 2. Update Filament Subcategories & Colors
    setFilamentSubcategories((prev) => {
      let changed = false;
      const next = prev.map((sub) => {
        let subChanged = false;
        let nextSubImg = sub.image;
        if (matchesOld(sub.image)) {
          nextSubImg = newUrl;
          subChanged = true;
        }
        const nextColors = (sub.colors || []).map((col) => {
          let colChanged = false;
          let nextColImg = col.image;
          if (matchesOld(col.image)) {
            nextColImg = newUrl;
            colChanged = true;
          }
          const origImgs = Array.isArray(col.images) ? col.images : [];
          const nextImgs = origImgs.map((u) => {
            if (matchesOld(u)) {
              colChanged = true;
              return newUrl;
            }
            return u;
          });
          if (colChanged) {
            subChanged = true;
            return { ...col, image: nextColImg, images: nextImgs };
          }
          return col;
        });
        if (subChanged) {
          changed = true;
          return { ...sub, image: nextSubImg, colors: nextColors };
        }
        return sub;
      });
      if (changed) {
        api.settings.update({ filamentSubcategories: next }).catch(() => {});
      }
      return changed ? next : prev;
    });

    // 3. Update Products using this image
    setProducts((prev) => {
      const affectedIds = [];
      const next = prev.map((p) => {
        if (matchesOld(p.image)) {
          affectedIds.push(p.id);
          return { ...p, image: newUrl };
        }
        return p;
      });
      affectedIds.forEach((pid) => {
        api.products.update(pid, { image: newUrl }).catch(() => {});
      });
      return affectedIds.length > 0 ? next : prev;
    });
  }, []);

  // Master Memoized Context Value
  const contextValue = useMemo(() => ({
    // Auth & Profile
    currentUser,
    users,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    signup,
    logout,
    updateProfile,

    // Cart & Navigation
    items,
    wishlist,
    appliedCoupon,
    theme,
    currentView,
    setCurrentView,
    adminActiveTab,
    setAdminActiveTab,
    registerAdminExitInterceptor,
    navigateToAdmin,
    navigateToStorefront,
    navigateToHome,
    navigateToFilaments,
    navigateToCustom3DPrint,
    navigateTo404,
    isCartOpen,
    setIsCartOpen,
    quickViewProduct,
    openQuickView,
    closeQuickView,
    isCheckoutOpen,
    setIsCheckoutOpen,
    checkoutStep,
    setCheckoutStep,
    openCheckoutModal,
    closeCheckoutModal,
    isTrackOrderOpen,
    trackOrderInitialQuery,
    openTrackOrderModal,
    closeTrackOrderModal,

    // Storefront Filters
    currentCategory,
    setCurrentCategory,
    currentTag,
    setCurrentTag,
    maxPrice,
    setMaxPrice,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    resetFilters,

    // Performance-Calculated Cart Totals
    totalCount: cartCalculations.totalCount,
    subtotal: cartCalculations.subtotal,
    originalSubtotal: cartCalculations.originalSubtotal,
    discountAmount: cartCalculations.discountAmount,
    shippingCost: cartCalculations.shippingCost,
    total: cartCalculations.total,
    gst: cartCalculations.gst,
    freeShipping: cartCalculations.freeShipping,
    totalSavings: cartCalculations.totalSavings,

    // Cart Actions
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    toggleWishlist,
    isInWishlist,
    toggleTheme,
    showToast,

    // Admin Catalog & Operations
    products,
    orders,
    coupons,
    customers,
    storeSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    updateStock,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    addCoupon,
    deleteCoupon,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addUser,
    updateUser,
    deleteUser,
    resetUserPassword,
    toggleUserStatus,
    updateStoreSettings,
    resetDemoData,

    // Navbar Categories Manager
    navbarCategories,
    navbarSettings,
    addNavbarCategory,
    updateNavbarCategory,
    deleteNavbarCategory,
    toggleNavbarCategoryActive,
    updateNavbarSettings,
    reorderNavbarCategories,
    resetNavbarCategoriesDefaults,

    // Hero Carousel Manager
    heroSlides,
    heroSideBanners,
    heroSettings,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    toggleHeroSlideActive,
    reorderHeroSlides,
    addHeroSideBanner,
    updateHeroSideBanner,
    deleteHeroSideBanner,
    toggleHeroSideBannerActive,
    reorderHeroSideBanners,
    updateHeroSettings,
    resetHeroDefaults,

    // 3D Filaments & Materials Hub
    filamentSubcategories,
    activeFilamentSubcategory,
    setActiveFilamentSubcategory,
    updateFilamentSubcategory,
    addFilamentSubcategory,
    toggleFilamentSubcategoryPublish,
    deleteFilamentSubcategory,
    resetFilamentSubcategoriesDefaults,

    // Storefront Filament Section Settings
    filamentSectionSettings,
    updateFilamentSectionSettings,
    resetFilamentSectionDefaults,
    // Storefront Custom 3D Studio Settings
    custom3dStudioSettings,
    updateCustom3dStudioSettings,
    resetCustom3dStudioDefaults,
    deletedMediaUrls,
    deleteImageAcrossSite,
    replaceImageAcrossSite,
    isAdminSyncing,
    refreshAdminData
  }), [
    currentUser,
    users,
    isAuthModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    login,
    signup,
    logout,
    updateProfile,
    items,
    wishlist,
    appliedCoupon,
    theme,
    currentView,
    adminActiveTab,
    setAdminActiveTab,
    registerAdminExitInterceptor,
    navigateToAdmin,
    navigateToStorefront,
    navigateToHome,
    navigateToFilaments,
    navigateToCustom3DPrint,
    navigateTo404,
    isCartOpen,
    quickViewProduct,
    openQuickView,
    closeQuickView,
    isCheckoutOpen,
    setIsCheckoutOpen,
    checkoutStep,
    openCheckoutModal,
    closeCheckoutModal,
    isTrackOrderOpen,
    trackOrderInitialQuery,
    openTrackOrderModal,
    closeTrackOrderModal,
    currentCategory,
    currentTag,
    maxPrice,
    searchQuery,
    sortBy,
    resetFilters,
    cartCalculations,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    applyCoupon,
    removeCoupon,
    toggleWishlist,
    isInWishlist,
    toggleTheme,
    showToast,
    products,
    orders,
    coupons,
    customers,
    storeSettings,
    addProduct,
    updateProduct,
    deleteProduct,
    updateStock,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    addCoupon,
    deleteCoupon,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addUser,
    updateUser,
    deleteUser,
    resetUserPassword,
    toggleUserStatus,
    updateStoreSettings,
    resetDemoData,
    navbarCategories,
    navbarSettings,
    addNavbarCategory,
    updateNavbarCategory,
    deleteNavbarCategory,
    toggleNavbarCategoryActive,
    updateNavbarSettings,
    reorderNavbarCategories,
    resetNavbarCategoriesDefaults,
    heroSlides,
    heroSideBanners,
    heroSettings,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    toggleHeroSlideActive,
    reorderHeroSlides,
    addHeroSideBanner,
    updateHeroSideBanner,
    deleteHeroSideBanner,
    toggleHeroSideBannerActive,
    reorderHeroSideBanners,
    updateHeroSettings,
    resetHeroDefaults,
    filamentSubcategories,
    activeFilamentSubcategory,
    updateFilamentSubcategory,
    addFilamentSubcategory,
    toggleFilamentSubcategoryPublish,
    deleteFilamentSubcategory,
    resetFilamentSubcategoriesDefaults,
    filamentSectionSettings,
    updateFilamentSectionSettings,
    resetFilamentSectionDefaults,
    custom3dStudioSettings,
    updateCustom3dStudioSettings,
    resetCustom3dStudioDefaults,
    deletedMediaUrls,
    deleteImageAcrossSite,
    replaceImageAcrossSite,
    isAdminSyncing,
    refreshAdminData
  ]);

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
};

export default CartContext;
