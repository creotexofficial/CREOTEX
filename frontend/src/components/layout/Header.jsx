import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  X,
  Search,
  User,
  ShoppingCart,
  Sun,
  Moon,
  ChevronRight,
  Printer,
  Disc,
  Package,
  Truck,
  ShieldCheck
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../../data/productImages';
import { ProfileDropdown } from './ProfileDropdown';

export const CreotexCubeMark = ({ size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 2.5 20.5 7.2v9.6L12 21.5 3.5 16.8V7.2L12 2.5Z" />
    <path d="M12 12 20.5 7.2" />
    <path d="M12 12 3.5 7.2" />
    <path d="M12 12v9.5" />
  </svg>
);

export const Header = () => {
  const {
    products,
    totalCount,
    setIsCartOpen,
    openQuickView,
    searchQuery,
    setSearchQuery,
    currentUser,
    openAuthModal,
    navigateToHome,
    navigateToFilaments,
    navigateToCustom3DPrint,
    openTrackOrderModal,
    setCurrentCategory,
    currentView,
    theme,
    toggleTheme,
    storeSettings,
    setCurrentView,
    setAdminActiveTab,
    logout
  } = useCart();

  const [isSearchPopupOpen, setIsSearchPopupOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const searchBoxRef = useRef(null);
  const profileMenuRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof document === 'undefined') return undefined;
    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty('--site-header-h', `${el.offsetHeight}px`);
    };
    syncHeaderHeight();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(syncHeaderHeight);
      ro.observe(el);
    }
    window.addEventListener('resize', syncHeaderHeight, { passive: true });
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', syncHeaderHeight);
    };
  }, []);

  // Search matches using dynamic catalog products (Memoized)
  const matches = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return (products || []).filter(p => (
      p.name?.toLowerCase().includes(q) ||
      p.subCategory?.toLowerCase().includes(q) ||
      p.categoryLabel?.toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(q))) ||
      p.sku?.toLowerCase().includes(q)
    )).slice(0, 6);
  }, [searchQuery, products]);

  // Close dropdowns when clicking outside or pressing Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setIsSearchPopupOpen(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setIsProfileOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsSearchPopupOpen(false);
        setIsProfileOpen(false);
        setIsMobileDrawerOpen(false);
      }
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setIsProfileOpen(false);
    }
  }, [currentUser]);

  // Listen for custom global drawer event from MobileBottomNav if mounted independently
  useEffect(() => {
    const handleDrawerEvent = () => setIsMobileDrawerOpen(true);
    window.addEventListener('creotex:open-mobile-drawer', handleDrawerEvent);
    return () => window.removeEventListener('creotex:open-mobile-drawer', handleDrawerEvent);
  }, []);

  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    setIsSearchPopupOpen(false);
    if (currentView !== 'storefront') {
      navigateToHome();
      setTimeout(() => {
        document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
      return;
    }
    const el = document.getElementById('section-3d-print-products') || document.getElementById('store-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const navigateAndCloseDrawer = (action) => {
    setIsMobileDrawerOpen(false);
    action();
  };

  return (
    <>
      <header className="site-header site-header--festive" ref={headerRef}>
        {/* Festive Christmas Snow Drift Trim Resting Along Bottom Edge of Header */}
        <div className="header-snow-trim" aria-hidden="true">
          <svg className="header-snow-svg" viewBox="0 0 1440 18" preserveAspectRatio="none">
            <path
              className="snow-drift-fill"
              d="M0,18 L0,10 C55,4 110,13 170,8 C235,3 295,12 360,7 C425,2 480,12 545,8 C610,3 670,13 735,8 C800,3 855,12 920,7 C985,2 1040,12 1110,8 C1170,4 1225,13 1285,8 C1345,3 1395,12 1440,8 L1440,18 Z"
            />
            <path
              className="snow-drift-highlight"
              d="M0,10 C55,4 110,13 170,8 C235,3 295,12 360,7 C425,2 480,12 545,8 C610,3 670,13 735,8 C800,3 855,12 920,7 C985,2 1040,12 1110,8 C1170,4 1225,13 1285,8 C1345,3 1395,12 1440,8"
              fill="none"
              strokeWidth="1.4"
            />
          </svg>
        </div>

        <div className="container">
          <div className="header-main">
            {/* Mobile Hamburger Button (<= 768px) */}
            <button
              type="button"
              className="mobile-menu-trigger"
              aria-label="Open navigation menu"
              aria-expanded={isMobileDrawerOpen}
              onClick={() => setIsMobileDrawerOpen(true)}
            >
              <Menu size={22} />
            </button>

            {/* Brand Logo */}
            <a
              href="/"
              className="brand-logo"
              onClick={(e) => {
                e.preventDefault();
                navigateToHome();
              }}
            >
              <div className="logo-icon-box logo-icon-box--festive">
                <CreotexCubeMark size={24} />
                {/* Miniature Festive Santa Hat Accent */}
                <svg className="logo-santa-hat" viewBox="0 0 32 24" fill="none" aria-hidden="true">
                  <path d="M5 17C7 8 15 3 24 6C21 9 22 14 25 17H5Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="1" />
                  <circle cx="26.5" cy="7.5" r="3" fill="#FFFFFF" />
                  <rect x="3.5" y="15.5" width="22" height="5" rx="2.5" fill="#FFFFFF" />
                </svg>
              </div>
              <div className="logo-text-box">
                <span className="brand-title">CREOTEX<span>SHOP</span></span>
                <span className="brand-tagline">
                  {storeSettings?.storeTagline ? 'Build • Print • Innovate' : '3D Printing Studio'}
                </span>
              </div>
            </a>

            {/* Snow Pile #1: Right after CREOTEX SHOP */}
            <div className="header-snow-pile header-snow-pile--logo" aria-hidden="true">
              <svg viewBox="0 0 64 26" fill="none">
                <path
                  d="M2,24 C6,15 14,14 20,17 C24,9 35,7 41,14 C47,12 56,15 62,24 Z"
                  fill="rgba(248, 250, 252, 0.88)"
                  stroke="rgba(186, 230, 253, 0.65)"
                  strokeWidth="1"
                />
                <path d="M27,9 L31,4 L35,9 Z" fill="#16A34A" />
                <circle cx="31" cy="11" r="2.1" fill="#EF4444" />
                <circle cx="34.2" cy="12" r="1.7" fill="#DC2626" />
              </svg>
            </div>

            {/* Live Search Bar */}
            <form className="header-search-box" ref={searchBoxRef} onSubmit={handleSearchSubmit}>
              <div className="search-input-group">
                <input
                  type="text"
                  className="search-input"
                  role="combobox"
                  aria-label="Search filament, 3D printer, accessories or custom parts"
                  aria-autocomplete="list"
                  aria-expanded={isSearchPopupOpen && searchQuery.trim() !== ''}
                  aria-controls="header-search-listbox"
                  placeholder="Search filament, printer, 3D print..."
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchPopupOpen(true);
                  }}
                  onFocus={() => {
                    if (searchQuery.trim()) setIsSearchPopupOpen(true);
                  }}
                />
                <button
                  type="submit"
                  className="search-btn"
                  aria-label="Submit search"
                >
                  <Search size={18} strokeWidth={2.2} />
                </button>
              </div>

              {/* Live Auto-suggest Popup */}
              {isSearchPopupOpen && searchQuery.trim() !== '' && (
                <div className="search-results-popup active" id="header-search-listbox" role="listbox" aria-label="Search suggestions">
                  {matches.length > 0 ? (
                    matches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        role="option"
                        className="search-result-item"
                        style={{ width: '100%', textAlign: 'left', background: 'transparent', border: 'none' }}
                        onClick={() => {
                          openQuickView(m);
                          setIsSearchPopupOpen(false);
                        }}
                      >
                        <div className="search-result-thumb">
                          <ProductImage type={m.image} alt={m.name} className="product-svg-img" />
                        </div>
                        <div className="search-result-info">
                          <div className="search-result-title">{m.name}</div>
                          <div className="search-result-price">
                            ₹{Number(m.price || 0).toLocaleString('en-IN')}{' '}
                            {m.originalPrice > m.price && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                                ₹{Number(m.originalPrice).toLocaleString('en-IN')}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))
                  ) : (
                    <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      No matching 3D filaments or products found.
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Snow Pile #2: Right after Search Bar */}
            <div className="header-snow-pile header-snow-pile--search" aria-hidden="true">
              <svg viewBox="0 0 56 24" fill="none">
                <path
                  d="M2,22 C7,14 14,13 19,16 C23,9 33,8 38,14 C44,12 50,15 54,22 Z"
                  fill="rgba(248, 250, 252, 0.85)"
                  stroke="rgba(186, 230, 253, 0.6)"
                  strokeWidth="1"
                />
                <circle cx="28" cy="11" r="1.8" fill="#EF4444" />
                <path d="M24,10 L28,5 L32,10 Z" fill="#16A34A" />
              </svg>
            </div>

            {/* Right Header Actions */}
            <div className="header-actions">
              <button
                type="button"
                className="theme-toggle-btn desktop-only-toggle"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Carbon Dark Mode'}
                aria-label="Toggle color theme"
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
              </button>

              {currentUser ? (
                <div ref={profileMenuRef} className="profile-dropdown-wrapper" style={{ position: 'relative' }}>
                  <button
                    type="button"
                    className="header-action-btn user-account-btn"
                    onClick={() => setIsProfileOpen((prev) => !prev)}
                    aria-label="Account profile"
                    aria-expanded={isProfileOpen}
                    title="Account"
                  >
                    <span className="header-avatar-dot">
                      {currentUser.name && !/^root(\s+admin(istrator)?)?$/i.test(currentUser.name.trim())
                        ? currentUser.name.trim().substring(0, 2).toUpperCase()
                        : 'PR'}
                    </span>
                    <span className="header-btn-text">Account</span>
                  </button>

                  <ProfileDropdown
                    isOpen={isProfileOpen}
                    onClose={() => setIsProfileOpen(false)}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  className="header-action-btn signin-btn"
                  onClick={() => openAuthModal('login')}
                  aria-label="Account Login or Signup"
                  title="Account"
                >
                  <User size={18} strokeWidth={2} />
                  <span className="header-btn-text">Account</span>
                </button>
              )}

              <button
                type="button"
                className="header-action-btn cart-action-btn btn-open-cart"
                title="Shopping Cart"
                aria-label={`Shopping cart with ${totalCount} items`}
                onClick={() => setIsCartOpen(true)}
              >
                <ShoppingCart size={19} strokeWidth={2} />
                <span className="header-btn-text">Cart ({totalCount})</span>
                {totalCount > 0 && (
                  <span className="action-badge cart-count-badge">
                    {totalCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Slide-In Navigation Drawer */}
      {isMobileDrawerOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setIsMobileDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
        >
          <div className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <div className="mobile-drawer-brand">
                <span className="logo-icon-box" style={{ width: 32, height: 32 }}>
                  <CreotexCubeMark size={18} />
                </span>
                <div>
                  <div className="brand-title" style={{ fontSize: '1.05rem' }}>
                    CREOTEX<span>SHOP</span>
                  </div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)' }}>
                    3D Printing Ecosystem
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                aria-label="Close navigation menu"
                onClick={() => setIsMobileDrawerOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-drawer-links">
              <button
                type="button"
                className="mobile-drawer-link"
                onClick={() => navigateAndCloseDrawer(() => {
                  if (currentView !== 'storefront') navigateToHome();
                  setCurrentCategory('all');
                  setTimeout(() => document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' }), 120);
                })}
              >
                <Package size={17} />
                <span>All 3D Products &amp; Filaments</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              <button
                type="button"
                className="mobile-drawer-link"
                onClick={() => navigateAndCloseDrawer(() => navigateToFilaments('PLA'))}
              >
                <Disc size={17} />
                <span>3D Filament Configurator</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              <button
                type="button"
                className="mobile-drawer-link"
                onClick={() => navigateAndCloseDrawer(() => {
                  if (currentView !== 'storefront') navigateToHome();
                  setCurrentCategory('3d-products');
                  setTimeout(() => document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' }), 120);
                })}
              >
                <Package size={17} />
                <span>Ready-to-Ship 3D Prints</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              <button
                type="button"
                className="mobile-drawer-link highlight"
                onClick={() => navigateAndCloseDrawer(() => navigateToCustom3DPrint())}
              >
                <Printer size={17} />
                <span>Custom 3D Print Studio</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              <button
                type="button"
                className="mobile-drawer-link"
                onClick={() => navigateAndCloseDrawer(() => openTrackOrderModal())}
              >
                <Truck size={17} />
                <span>Track Order</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              <button
                type="button"
                className="mobile-drawer-link"
                onClick={() => navigateAndCloseDrawer(() => toggleTheme())}
              >
                {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Carbon Dark'}</span>
                <ChevronRight size={15} className="mobile-drawer-chevron" />
              </button>

              {currentUser?.role === 'super_admin' && (
                <button
                  type="button"
                  className="mobile-drawer-link"
                  onClick={() => navigateAndCloseDrawer(() => {
                    setAdminActiveTab('dashboard');
                    setCurrentView('admin');
                  })}
                >
                  <ShieldCheck size={17} />
                  <span>Admin Dashboard</span>
                  <ChevronRight size={15} className="mobile-drawer-chevron" />
                </button>
              )}
            </div>

            <div className="mobile-drawer-footer">
              {currentUser ? (
                <div className="mobile-drawer-user">
                  <div className="mobile-drawer-user-info">
                    <strong>{currentUser.name || 'Customer'}</strong>
                    <span>{currentUser.email}</span>
                  </div>
                  <button
                    type="button"
                    className="mobile-drawer-auth-btn"
                    onClick={() => {
                      logout();
                      setIsMobileDrawerOpen(false);
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => navigateAndCloseDrawer(() => openAuthModal('login'))}
                >
                  <User size={16} />
                  <span>Sign In / Register</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
