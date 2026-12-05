import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../../data/productImages';
import { ProfileDropdown } from './ProfileDropdown';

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
    navigateToHome
  } = useCart();

  const [isSearchPopupOpen, setIsSearchPopupOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const searchBoxRef = useRef(null);
  const profileMenuRef = useRef(null);

  // Search matches using dynamic catalog products (Memoized)
  const matches = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return (products || []).filter(p => (
      p.name?.toLowerCase().includes(q) ||
      (p.tags && p.tags.some(t => t.toLowerCase().includes(q))) ||
      p.sku?.toLowerCase().includes(q)
    )).slice(0, 6);
  }, [searchQuery, products]);

  // Close search & profile dropdowns when clicking outside or pressing Escape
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
      }
    };
    document.addEventListener("click", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("click", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setIsProfileOpen(false);
    }
  }, [currentUser]);

  return (
    <header className="site-header">
      <div className="container">
        <div className="header-main">
          {/* Logo */}
          <a href="#" className="brand-logo" onClick={(e) => { e.preventDefault(); navigateToHome(); }}>
            <div className="logo-icon-box">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                <polyline points="2 17 12 22 22 17"></polyline>
                <polyline points="2 12 12 17 22 12"></polyline>
              </svg>
            </div>
            <div className="logo-text-box">
              <span className="brand-title">CREOTEX<span>SHOP</span></span>
              <span className="brand-tagline">3D Filaments, Prints &amp; Custom Studio</span>
            </div>
          </a>

          {/* Live Search Bar */}
          <div className="header-search-box" ref={searchBoxRef}>
            <div className="search-input-group">
              <input
                type="text"
                className="search-input"
                aria-label="Search 3D filaments, spools, printed models, custom parts"
                placeholder="Search 3D filaments, spools, printed models, custom parts..."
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
                className="search-btn"
                aria-label="Submit search"
                onClick={() => {
                  const el = document.getElementById("section-3d-print-products") || document.getElementById("store-catalog");
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  setIsSearchPopupOpen(false);
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </button>
            </div>

            {/* Live Auto-suggest Popup */}
            {isSearchPopupOpen && searchQuery.trim() !== "" && (
              <div className="search-results-popup active">
                {matches.length > 0 ? (
                  matches.map((m) => (
                    <div
                      key={m.id}
                      className="search-result-item"
                      onClick={() => {
                        openQuickView(m);
                        setIsSearchPopupOpen(false);
                      }}
                    >
                      <div className="search-result-thumb">
                        <ProductImage type={m.image} className="product-svg-img" />
                      </div>
                      <div className="search-result-info">
                        <div className="search-result-title">{m.name}</div>
                        <div className="search-result-price">
                          ₹{m.price.toLocaleString('en-IN')}{' '}
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                            ₹{m.originalPrice}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '14px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    No matching robotics components found.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Header Actions */}
          <div className="header-actions">
            {/* User Account / Sign In Action */}
            {currentUser ? (
              <div ref={profileMenuRef} className="profile-dropdown-wrapper" style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="header-action-btn user-account-btn"
                  onClick={() => setIsProfileOpen((prev) => !prev)}
                  aria-label="User profile"
                  aria-expanded={isProfileOpen}
                  title="Profile"
                  style={{
                    background: isProfileOpen ? 'rgba(249, 115, 22, 0.14)' : 'rgba(255, 255, 255, 0.05)',
                    border: isProfileOpen ? '1px solid #F97316' : '1px solid var(--border-color)',
                    padding: '6px 12px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}
                >
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                    color: '#FFFFFF',
                    fontSize: '0.72rem',
                    fontWeight: '800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    boxShadow: '0 2px 8px rgba(249, 115, 22, 0.35)'
                  }}>
                    {currentUser.name && !/^root(\s+admin(istrator)?)?$/i.test(currentUser.name.trim())
                      ? currentUser.name.trim().substring(0, 2).toUpperCase()
                      : 'PR'}
                  </div>
                  <span style={{ fontSize: '0.84rem', fontWeight: '600', maxWidth: '100px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Profile
                  </span>
                </button>

                <ProfileDropdown
                  isOpen={isProfileOpen}
                  onClose={() => setIsProfileOpen(false)}
                />
              </div>
            ) : (
              <button
                className="header-action-btn signin-btn"
                onClick={() => openAuthModal('login')}
                aria-label="Login or Signup"
                title="Login / Signup"
                style={{
                  background: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid var(--border-color)'
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Login</span>
              </button>
            )}

            {/* Cart Action */}
            <button
              className="header-action-btn cart-action-btn btn-open-cart"
              title="Shopping Cart"
              aria-label={`Shopping cart with ${totalCount} items`}
              onClick={() => setIsCartOpen(true)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1"></circle>
                <circle cx="20" cy="21" r="1"></circle>
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
              </svg>
              <span>Cart</span>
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
  );
};

export default Header;
