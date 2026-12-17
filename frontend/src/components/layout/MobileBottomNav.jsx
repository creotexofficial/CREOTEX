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
    <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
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
