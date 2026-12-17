import React from 'react';
import { Home, Store, ShoppingCart, User, MoreHorizontal } from 'lucide-react';
import { useCart } from '../../context/CartContext';

/**
 * Fixed bottom navigation bar for mobile viewports (<= 768px)
 * matching Theme 2 mobile chrome while preserving CartContext actions.
 */
export const MobileBottomNav = ({ onOpenMore }) => {
  const {
    currentView,
    totalCount,
    setIsCartOpen,
    currentUser,
    openAuthModal,
    navigateToHome,
    openTrackOrderModal,
    setCurrentCategory
  } = useCart();

  const [activeTab, setActiveTab] = React.useState('home');

  React.useEffect(() => {
    if (currentView === 'storefront') {
      setActiveTab('home');
    }
  }, [currentView]);

  const handleShopClick = () => {
    setActiveTab('shop');
    if (currentView !== 'storefront') {
      navigateToHome();
      setTimeout(() => {
        document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
      }, 140);
      return;
    }
    setCurrentCategory('all');
    document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleHomeClick = () => {
    setActiveTab('home');
    navigateToHome();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAccountClick = () => {
    setActiveTab('account');
    if (currentUser) {
      if (typeof onOpenMore === 'function') {
        onOpenMore('account');
      } else {
        openTrackOrderModal();
      }
      return;
    }
    openAuthModal('login');
  };

  return (
    <nav className="mobile-bottom-nav mobile-bottom-nav--festive" aria-label="Mobile quick navigation">
      {/* Subtle Festive Corner Snow & Pine Accents Resting on Top Rim */}
      <svg className="mobile-nav-festive-pile mobile-nav-festive-pile--left" viewBox="0 0 42 18" fill="none" aria-hidden="true">
        <path d="M1,18 C6,10 13,9 19,12 C25,6 34,7 41,18 Z" fill="rgba(241,247,255,0.95)" stroke="rgba(125,211,252,0.85)" strokeWidth="1" />
        <path d="M12,11 L16,3 L20,11 Z" fill="#16A34A" />
        <circle cx="16" cy="3" r="1.4" fill="#FACC15" />
      </svg>
      <svg className="mobile-nav-festive-pile mobile-nav-festive-pile--right" viewBox="0 0 42 18" fill="none" aria-hidden="true">
        <path d="M1,18 C7,7 17,6 23,12 C29,9 36,10 41,18 Z" fill="rgba(241,247,255,0.95)" stroke="rgba(125,211,252,0.85)" strokeWidth="1" />
        <circle cx="24" cy="11" r="1.8" fill="#EF4444" />
        <circle cx="27.2" cy="12" r="1.4" fill="#16A34A" />
      </svg>

      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'home' ? 'active' : ''}`}
        onClick={handleHomeClick}
      >
        <Home size={20} strokeWidth={2} />
        <span>Home</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'shop' ? 'active' : ''}`}
        onClick={handleShopClick}
      >
        <Store size={20} strokeWidth={2} />
        <span>Shop</span>
      </button>

      <button
        type="button"
        className="mobile-nav-item mobile-nav-cart"
        onClick={() => setIsCartOpen(true)}
        aria-label={`Shopping cart with ${totalCount} items`}
      >
        <span className="mobile-nav-icon-wrap">
          <ShoppingCart size={20} strokeWidth={2} />
          {totalCount > 0 && (
            <span className="mobile-nav-badge">{totalCount}</span>
          )}
        </span>
        <span>Cart</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-item ${activeTab === 'account' ? 'active' : ''}`}
        onClick={handleAccountClick}
      >
        <User size={20} strokeWidth={2} />
        <span>{currentUser ? 'Account' : 'Login'}</span>
      </button>

      <button
        type="button"
        className="mobile-nav-item"
        onClick={() => typeof onOpenMore === 'function' && onOpenMore('menu')}
        aria-label="Open full navigation menu"
      >
        <MoreHorizontal size={20} strokeWidth={2} />
        <span>More</span>
      </button>
    </nav>
  );
};

export default MobileBottomNav;
