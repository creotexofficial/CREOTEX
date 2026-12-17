import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Layers, Zap, ChevronDown, ArrowRight, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { FILAMENT_SUBCATEGORIES } from '../../data/productsData';

const FilamentSpoolProIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <ellipse cx="12" cy="6.5" rx="8" ry="3" />
    <path d="M4 6.5v11c0 1.66 3.58 3 8 3s8-1.34 8-3v-11" />
    <ellipse cx="12" cy="6.5" rx="2.7" ry="1.1" />
    <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
    <path d="M20 15.5h2.2a1 1 0 0 1 1 1V20" />
  </svg>
);

const PrintedModelProIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Z" />
    <path d="M12 12 20.5 7" />
    <path d="M12 12 3.5 7" />
    <path d="M12 12v9.5" />
    <path d="M7.5 14.5 12 17l4.5-2.5" />
  </svg>
);

const CustomNozzleProIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8 3h8v4H8z" />
    <path d="M9.5 7h5v3l-2.5 4.2L9.5 10V7Z" />
    <path d="M12 14.2V17" />
    <path d="M6 19.5h12" />
    <path d="M4 21.5h16" />
  </svg>
);

const renderNavIcon = (cat) => {
  const icon = String(cat?.icon || cat?.id || '').toLowerCase();
  if (icon.includes('filament') || icon.includes('disc') || icon.includes('spool') || icon === '🧵') {
    return <FilamentSpoolProIcon />;
  }
  if (icon.includes('product') || icon.includes('package') || icon.includes('box') || icon === '📦') {
    return <PrintedModelProIcon />;
  }
  if (icon.includes('custom') || icon.includes('print') || icon === '🧊' || icon === '🖨️') {
    return <CustomNozzleProIcon />;
  }
  if (icon.includes('zap') || icon.includes('speed') || icon === '⚡') {
    return <Zap size={16} strokeWidth={2} />;
  }
  return <Layers size={16} strokeWidth={2} />;
};

const groupFilamentColumns = (list) => {
  const cols = {
    functionalPla: [],
    aestheticPla: [],
    petg: [],
    engineering: []
  };

  (list || []).forEach((sub) => {
    const key = `${sub.subCategoryKey || ''} ${sub.displayName || ''}`.toLowerCase();
    if (key.includes('petg')) {
      cols.petg.push(sub);
    } else if (
      key.includes('silk') ||
      key.includes('metallic') ||
      key.includes('stone') ||
      key.includes('starlight') ||
      key.includes('glow') ||
      key.includes('wood') ||
      key.includes('dual')
    ) {
      cols.aestheticPla.push(sub);
    } else if (key.includes('pla')) {
      cols.functionalPla.push(sub);
    } else {
      cols.engineering.push(sub);
    }
  });

  return [
    { id: 'functional-pla', title: 'Functional PLA', items: cols.functionalPla },
    { id: 'aesthetic-pla', title: 'Aesthetic PLA', items: cols.aestheticPla },
    { id: 'petg', title: 'PETG', items: cols.petg },
    { id: 'engineering', title: 'Engineering', items: cols.engineering }
  ].filter((c) => c.items.length > 0);
};

export const MegaNav = () => {
  const {
    currentCategory,
    setCurrentCategory,
    navbarCategories,
    navbarSettings,
    currentView,
    filamentSubcategories,
    activeFilamentSubcategory,
    navigateToFilaments,
    navigateToCustom3DPrint,
    navigateToHome,
    openTrackOrderModal,
    resetFilters
  } = useCart();

  const [isMaterialsOpen, setIsMaterialsOpen] = useState(false);
  const [isHiddenOnScroll, setIsHiddenOnScroll] = useState(false);
  const navRef = useRef(null);
  const closeTimerRef = useRef(null);
  const isMaterialsOpenRef = useRef(isMaterialsOpen);
  isMaterialsOpenRef.current = isMaterialsOpen;

  // Hide categories bar while scrolling down; reveal immediately when scrolling up
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    let lastY = window.scrollY || 0;
    let rafId = null;

    const updateOnScroll = () => {
      rafId = null;
      const y = window.scrollY || 0;
      const delta = y - lastY;

      if (y <= 110 || isMaterialsOpenRef.current) {
        setIsHiddenOnScroll(false);
      } else if (delta > 6) {
        setIsHiddenOnScroll(true);
      } else if (delta < -4) {
        setIsHiddenOnScroll(false);
      }
      lastY = y;
    };

    const handleScroll = () => {
      if (rafId == null) {
        rafId = window.requestAnimationFrame(updateOnScroll);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId != null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Published materials grouped into NuMakers-style columns
  const publishedFilaments = useMemo(() => {
    const src = (filamentSubcategories && filamentSubcategories.length > 0)
      ? filamentSubcategories
      : FILAMENT_SUBCATEGORIES;
    return src.filter((s) => s.published !== false);
  }, [filamentSubcategories]);

  const megaColumns = useMemo(
    () => groupFilamentColumns(publishedFilaments),
    [publishedFilaments]
  );

  // Close dropdown on click outside or Escape key
  useEffect(() => {
    const handleDocClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setIsMaterialsOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setIsMaterialsOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleKey);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // If master setting is unpublished / disabled, hide entire nav strip
  if (navbarSettings?.enabled === false) {
    return null;
  }

  const categories = (navbarCategories || [])
    .filter(cat => cat.active !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  const openMenu = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setIsMaterialsOpen(true);
  };

  const scheduleCloseMenu = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setIsMaterialsOpen(false);
    }, 180);
  };

  const scrollToSection = (catId) => {
    if (catId === 'custom-3d-print') {
      navigateToCustom3DPrint();
      return;
    }

    if (catId === 'all') {
      resetFilters();
      const el = document.getElementById('section-3d-print-products') || document.getElementById('store-catalog');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (catId === 'filaments') {
      setCurrentCategory('filaments');
      const el = document.getElementById('filament-hub-section') || document.getElementById('section-3d-print-products');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    if (catId === '3d-products') {
      setCurrentCategory('3d-products');
      const el = document.getElementById('section-3d-print-products') || document.getElementById('store-catalog');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    setCurrentCategory(catId);
    const el = document.getElementById('store-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCategoryClick = (cat, e) => {
    e.preventDefault();

    if (cat.id === 'filaments') {
      setIsMaterialsOpen((prev) => !prev);
      return;
    }

    setIsMaterialsOpen(false);

    if (cat.id === 'custom-3d-print') {
      navigateToCustom3DPrint();
      return;
    }

    if (currentView === 'filaments' || currentView === 'custom-3d-print') {
      navigateToHome();
      setTimeout(() => {
        scrollToSection(cat.id);
      }, 100);
      return;
    }

    scrollToSection(cat.id);
  };

  return (
    <nav
      className={`nav-bar nav-bar--festive ${isHiddenOnScroll && !isMaterialsOpen ? 'nav-bar--scroll-hidden' : ''}`}
      aria-label="Store categories"
      ref={navRef}
      onMouseLeave={scheduleCloseMenu}
    >
      {/* Delicate Snow Piles Along Bottom Edge of Nav */}
      <div className="nav-snow-mounds" aria-hidden="true">
        <svg viewBox="0 0 1440 16" preserveAspectRatio="none">
          <path d="M0,16 L0,10 C48,3 92,13 145,8 C198,3 245,14 310,9 C375,4 430,13 495,7 C560,1 618,12 685,8 C752,4 810,14 875,8 C940,2 998,13 1065,9 C1132,5 1190,14 1255,7 C1320,1 1385,12 1440,8 L1440,16 Z" />
        </svg>
      </div>

      <div className="container">
        <div className="nav-categories">
          {/* Theme 2 Primary Red Pill: All Products */}
          <a
            href="#section-3d-print-products"
            className={`nav-link nav-all-products-pill ${currentView === 'storefront' && currentCategory === 'all' && !isMaterialsOpen ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              setIsMaterialsOpen(false);
              if (currentView !== 'storefront') {
                navigateToHome();
                setTimeout(() => scrollToSection('all'), 110);
              } else {
                scrollToSection('all');
              }
            }}
          >
            <span className="nav-link-label">All Products</span>
            <ChevronDown size={13} className="nav-dropdown-caret" aria-hidden="true" />
          </a>

          {categories.map((cat) => {
            const isFilamentCat = cat.id === 'filaments';
            const isActive = isFilamentCat
              ? (currentView === 'filaments' || isMaterialsOpen || (currentView === 'storefront' && currentCategory === 'filaments'))
              : currentView === 'custom-3d-print'
                ? cat.id === 'custom-3d-print'
                : (currentCategory === cat.id && currentView === 'storefront');

            return (
              <a
                key={cat.id}
                href={cat.id === 'custom-3d-print' ? '/custom-3d-print' : (cat.targetUrl || '#store-catalog')}
                className={`nav-link ${isActive ? 'active' : ''}`}
                aria-expanded={isFilamentCat ? isMaterialsOpen : undefined}
                onMouseEnter={() => {
                  if (isFilamentCat && typeof window !== 'undefined' && window.innerWidth > 768) {
                    openMenu();
                  }
                }}
                onClick={(e) => handleCategoryClick(cat, e)}
              >
                <span className="nav-link-icon">{renderNavIcon(cat)}</span>
                <span className="nav-link-label">
                  {String(cat.name || '').replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA70}-\u{1FAFF}]/gu, '').trim()}
                </span>
                {isFilamentCat && (
                  <ChevronDown
                    size={14}
                    className={`nav-dropdown-caret ${isMaterialsOpen ? 'open' : ''}`}
                    aria-hidden="true"
                  />
                )}
              </a>
            );
          })}

          <a
            href="#track-order"
            className="nav-link"
            onClick={(e) => {
              e.preventDefault();
              setIsMaterialsOpen(false);
              openTrackOrderModal();
            }}
          >
            <span className="nav-link-label">Track Order</span>
          </a>
        </div>
      </div>

      {/* NuMakers-Style Materials Mega Menu Dropdown */}
      {isMaterialsOpen && megaColumns.length > 0 && (
        <div
          className="nav-mega-dropdown"
          onMouseEnter={openMenu}
          onMouseLeave={scheduleCloseMenu}
        >
          <div className="container">
            <div className="nav-mega-mobile-header">
              <span>Select 3D Filament Grade ({publishedFilaments.length})</span>
              <button
                type="button"
                className="nav-mega-close-btn"
                onClick={() => setIsMaterialsOpen(false)}
                aria-label="Close materials menu"
              >
                <X size={16} />
              </button>
            </div>

            <div className="nav-mega-grid">
              {megaColumns.map((col) => (
                <div key={col.id} className="nav-mega-col">
                  <div className="nav-mega-col-title">{col.title}</div>
                  <div className="nav-mega-list">
                    {col.items.map((sub) => {
                      const isSelected =
                        currentView === 'filaments' &&
                        activeFilamentSubcategory?.toLowerCase() === sub.subCategoryKey?.toLowerCase();
                      return (
                        <button
                          key={sub.id || sub.subCategoryKey}
                          type="button"
                          className={`nav-mega-item ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            setIsMaterialsOpen(false);
                            navigateToFilaments(sub.subCategoryKey);
                          }}
                        >
                          <div className="nav-mega-item-top">
                            <span
                              className="nav-mega-dot"
                              style={{ backgroundColor: sub.accentColor || '#EA580C' }}
                            />
                            <span className="nav-mega-name">{sub.displayName}</span>
                          </div>
                          {sub.subtitle && (
                            <div className="nav-mega-sub">{sub.subtitle}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="nav-mega-footer">
              <span className="nav-mega-count">
                {publishedFilaments.length} Engineering Materials · 1.75mm (±0.02mm)
              </span>
              <button
                type="button"
                className="nav-mega-all-btn"
                onClick={() => {
                  setIsMaterialsOpen(false);
                  if (currentView !== 'storefront') {
                    navigateToHome();
                    setTimeout(() => {
                      document.getElementById('filament-hub-section')?.scrollIntoView({ behavior: 'smooth' });
                    }, 120);
                  } else {
                    document.getElementById('filament-hub-section')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
              >
                <span>View All Filament Cards</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};
