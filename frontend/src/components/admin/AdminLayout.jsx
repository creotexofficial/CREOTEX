import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import {
  Bot,
  LayoutDashboard,
  Users,
  Boxes,
  CircleDot,
  Image as ImageIcon,
  FolderOpen,
  Layers,
  ShoppingBag,
  TicketPercent,
  GraduationCap,
  Settings,
  Sun,
  Moon,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Printer,
  AlertCircle,
  RefreshCw
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { AdminDashboard } from './AdminDashboard';
import { AdminUnsavedProvider, useAdminUnsaved } from './AdminUnsavedContext';
import '../../styles/admin.css';

// Lazy-loaded admin tabs so post-login initial load is minimal, then idle-prefetched for zero tab-switch lag
const AdminProducts = lazy(() => import('./AdminProducts').then(m => ({ default: m.AdminProducts })));
const AdminOrders = lazy(() => import('./AdminOrders').then(m => ({ default: m.AdminOrders })));
const AdminCoupons = lazy(() => import('./AdminCoupons').then(m => ({ default: m.AdminCoupons })));
const AdminUsers = lazy(() => import('./AdminUsers').then(m => ({ default: m.AdminUsers })));
const AdminCustomers = lazy(() => import('./AdminCustomers').then(m => ({ default: m.AdminCustomers })));
const AdminSettings = lazy(() => import('./AdminSettings').then(m => ({ default: m.AdminSettings })));
const AdminCategories = lazy(() => import('./AdminCategories').then(m => ({ default: m.AdminCategories })));
const AdminHeroBanners = lazy(() => import('./AdminHeroBanners').then(m => ({ default: m.AdminHeroBanners })));
const AdminFilamentHub = lazy(() => import('./AdminFilamentHub').then(m => ({ default: m.AdminFilamentHub })));
const AdminCustom3DStudio = lazy(() => import('./AdminCustom3DStudio').then(m => ({ default: m.AdminCustom3DStudio })));
const AdminMediaLibrary = lazy(() => import('./AdminMediaLibrary'));

const AdminLayoutContent = () => {
  const {
    adminActiveTab,
    setAdminActiveTab,
    registerAdminExitInterceptor,
    navigateToStorefront,
    theme,
    toggleTheme,
    currentUser,
    openAuthModal,
    logout,
    isAdminSyncing,
    refreshAdminData
  } = useCart();

  // Quietly prefetch secondary admin tab chunks during browser idle time so tab switches are instant
  useEffect(() => {
    const prefetchTabs = () => {
      import('./AdminOrders').catch(() => {});
      import('./AdminProducts').catch(() => {});
      import('./AdminFilamentHub').catch(() => {});
      import('./AdminCustom3DStudio').catch(() => {});
      import('./AdminHeroBanners').catch(() => {});
      import('./AdminCategories').catch(() => {});
      import('./AdminCoupons').catch(() => {});
      import('./AdminCustomers').catch(() => {});
      import('./AdminUsers').catch(() => {});
      import('./AdminSettings').catch(() => {});
    };
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(prefetchTabs, { timeout: 2000 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timer = setTimeout(prefetchTabs, 700);
    return () => clearTimeout(timer);
  }, []);

  const { hasUnsavedChanges, requestGuardedAction, autoSaveAll } = useAdminUnsaved();
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  hasUnsavedRef.current = hasUnsavedChanges;
  const requestGuardedActionRef = useRef(requestGuardedAction);
  requestGuardedActionRef.current = requestGuardedAction;
  const autoSaveAllRef = useRef(autoSaveAll);
  autoSaveAllRef.current = autoSaveAll;

  useEffect(() => {
    if (!registerAdminExitInterceptor) return undefined;
    return registerAdminExitInterceptor({
      hasUnsaved: () => hasUnsavedRef.current,
      promptExit: (fn) => requestGuardedActionRef.current(fn),
      autoSaveAll: () => autoSaveAllRef.current()
    });
  }, [registerAdminExitInterceptor]);

  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
    { id: 'products', label: '3D Catalog & Inventory', icon: Boxes },
    { id: 'filaments', label: '3D Filaments & Spool Hub', icon: CircleDot },
    { id: 'custom-3d-studio', label: 'Custom 3D Studio', icon: Printer },
    { id: 'hero-banners', label: 'Hero Banners & Slider', icon: ImageIcon },
    { id: 'media-library', label: 'Database Image Library', icon: FolderOpen },
    { id: 'categories', label: 'Navbar 3D Categories', icon: Layers },
    { id: 'orders', label: 'Orders & Fulfillment', icon: ShoppingBag },
    { id: 'coupons', label: 'Promotions & Coupons', icon: TicketPercent },
    { id: 'customers', label: 'Customer Accounts & Profiles', icon: GraduationCap },
    { id: 'users', label: 'User Logins & Accounts', icon: Users },
    { id: 'settings', label: 'Global Store Settings', icon: Settings }
  ];

  const renderActiveView = () => {
    switch (adminActiveTab) {
      case 'dashboard': return <AdminDashboard />;
      case 'products': return <AdminProducts />;
      case 'filaments': return <AdminFilamentHub />;
      case 'custom-3d-studio': return <AdminCustom3DStudio />;
      case 'hero-banners': return <AdminHeroBanners />;
      case 'media-library':
        return (
          <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Image Library...</div>}>
            <AdminMediaLibrary />
          </Suspense>
        );
      case 'categories': return <AdminCategories />;
      case 'orders': return <AdminOrders />;
      case 'coupons': return <AdminCoupons />;
      case 'customers': return <AdminCustomers />;
      case 'users': return <AdminUsers />;
      case 'settings': return <AdminSettings />;
      default: return <AdminDashboard />;
    }
  };

  const getTitle = () => {
    const current = navItems.find(item => item.id === adminActiveTab);
    return current ? current.label : 'Control Center';
  };

  const rawAdminName = (currentUser?.name || '').trim();
  const adminDisplayName =
    !rawAdminName || /^root(\s+admin(istrator)?)?$/i.test(rawAdminName)
      ? 'Creotex'
      : rawAdminName;

  return (
    <div className="creotex-admin-wrapper">
      {/* Mobile Backdrop */}
      <div
        className={`admin-sidebar-backdrop ${isMobileNavOpen ? 'visible' : ''}`}
        onClick={() => setIsMobileNavOpen(false)}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${isMobileNavOpen ? 'open' : ''}`}>
        <div className="admin-sidebar-header">
          <a
            href="#"
            className="admin-brand"
            onClick={(e) => {
              e.preventDefault();
              requestGuardedAction(navigateToStorefront);
            }}
          >
            <div className="admin-brand-icon">
              <Bot size={20} strokeWidth={2.4} />
            </div>
            <div className="admin-brand-text">
              <span className="admin-brand-title">CREOTEX<span>ADMIN</span></span>
              <span className="admin-brand-badge">Super Admin v2.4</span>
            </div>
          </a>

          {/* Close Sidebar Button for Mobile */}
          <button
            type="button"
            className="admin-sidebar-close-btn"
            onClick={() => setIsMobileNavOpen(false)}
            title="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation Modules */}
        <nav className="admin-nav">
          <div className="admin-nav-section-title">Navigation Modules</div>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = adminActiveTab === item.id;
            return (
              <button
                key={item.id}
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => {
                  if (item.id === adminActiveTab) {
                    setIsMobileNavOpen(false);
                    return;
                  }
                  requestGuardedAction(() => {
                    setAdminActiveTab(item.id);
                    setIsMobileNavOpen(false);
                  });
                }}
              >
                <Icon size={18} className="admin-nav-item-icon" />
                <span className="admin-nav-item-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="admin-sidebar-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div
            className="admin-user-profile"
            style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}
            onClick={() => openAuthModal('profile')}
            title="Click to view profile & account settings"
          >
            <div className="admin-avatar">
              {adminDisplayName.substring(0, 2).toUpperCase()}
            </div>
            <div className="admin-user-info" style={{ minWidth: 0 }}>
              <div className="admin-user-name" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {adminDisplayName}
              </div>
              <div className="admin-user-role">
                <span className="pulse-dot" style={{ display: 'inline-block' }}></span>
                {currentUser?.role === 'super_admin' ? 'Super Admin' : 'Authorized'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => requestGuardedAction(logout)}
            title="Log Out from Admin Portal"
            className="admin-logout-btn"
            style={{
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#EF4444',
              borderRadius: '8px',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              transition: 'all 0.2s'
            }}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Main Container */}
      <div className="admin-main-container">
        {/* Topbar */}
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <button
              type="button"
              className="admin-mobile-toggle"
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              title="Toggle sidebar navigation"
            >
              <Menu size={20} />
            </button>
            <h1 className="admin-view-title">{getTitle()}</h1>
          </div>

          <div className="admin-topbar-actions">
            {hasUnsavedChanges && (
              <span
                className="admin-unsaved-topbar-pill"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 11px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  background: 'var(--primary-soft)',
                  border: '1px solid var(--primary-border)',
                  color: 'var(--primary)'
                }}
                title="Save your changes before switching sections"
              >
                <AlertCircle size={13} />
                <span>Unsaved edits</span>
              </span>
            )}

            {/* Theme Toggle */}
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title="Toggle Dark/Light Mode"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Manual Cache Refresh Button */}
            <button
              type="button"
              className="admin-action-pill-btn"
              onClick={() => refreshAdminData?.()}
              disabled={isAdminSyncing}
              title="Refresh live data from server"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                opacity: isAdminSyncing ? 0.7 : 1
              }}
            >
              <RefreshCw
                size={14}
                style={isAdminSyncing ? { animation: 'spinClockwise 0.9s linear infinite' } : undefined}
              />
              <span>{isAdminSyncing ? 'Syncing...' : 'Sync'}</span>
            </button>

            {/* Switch to Storefront Button */}
            <button
              className="admin-action-pill-btn"
              onClick={() => requestGuardedAction(navigateToStorefront)}
              title="Return to Customer Storefront Preview"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px'
              }}
            >
              <ExternalLink size={15} />
              <span>Storefront</span>
            </button>

            {/* Admin Logout Button */}
            <button
              className="admin-action-pill-btn"
              onClick={() => requestGuardedAction(logout)}
              title="Sign Out from Super Admin Portal"
              style={{
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#EF4444',
                fontWeight: '700',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px'
              }}
            >
              <LogOut size={15} />
              <span>Log Out</span>
            </button>
          </div>
        </header>

        {/* Content Body */}
        <Suspense fallback={<div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading section...</div>}>
          {renderActiveView()}
        </Suspense>
      </div>
    </div>
  );
};

export const AdminLayout = () => (
  <AdminUnsavedProvider>
    <AdminLayoutContent />
  </AdminUnsavedProvider>
);
