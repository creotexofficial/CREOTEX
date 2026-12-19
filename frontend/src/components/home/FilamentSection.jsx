import React, { useState, useMemo } from 'react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { DEFAULT_FILAMENT_COLORS, FILAMENT_SUBCATEGORIES } from '../../data/productsData';
import { resolveImageUrl } from '../../data/productImages';

const MAX_VISIBLE_SWATCHES = 11;

const FILTER_TABS = [
  {
    id: 'all',
    label: 'All Filaments',
    filterFn: () => true
  },
  {
    id: 'pla',
    label: 'Hyper PLA & Tough',
    filterFn: (s) => s.displayName?.includes('PLA') && !['PLA Stone', 'PLA Wood', 'PLA Starlight', 'PLA Glow in the Dark'].includes(s.displayName)
  },
  {
    id: 'petg',
    label: 'PETG & Translucent',
    filterFn: (s) => s.displayName?.includes('PETG')
  },
  {
    id: 'engineering',
    label: 'ABS, ASA & CF Carbon',
    filterFn: (s) => ['ABS', 'ASA', 'PETG CF', 'PLA CF'].some(k => s.displayName?.includes(k))
  },
  {
    id: 'specialty',
    label: 'Glow, Wood & Stone',
    filterFn: (s) => ['Stone', 'Wood', 'Glow', 'Starlight', 'Silk', 'Dual'].some(k => s.displayName?.includes(k))
  }
];

const getColorImage = (col) => {
  if (!col) return '';
  let raw = '';
  if (Array.isArray(col.images)) {
    raw = col.images.find(Boolean) || '';
  }
  if (!raw) raw = col.image || '';
  return raw ? (resolveImageUrl(raw) || raw) : '';
};

const FilamentSeriesCard = ({ sub, matchedProduct, animDelay, onNavigate }) => {
  const [hoveredColor, setHoveredColor] = useState(null);
  const accent = sub.accentColor || '#EF4444';

  const validColors = useMemo(() => {
    const subColors = Array.isArray(sub.colors) ? sub.colors.filter(c => c && (c.hex || c.name)) : [];
    const prodColors = Array.isArray(matchedProduct?.colors) ? matchedProduct.colors.filter(c => c && (c.hex || c.name)) : [];
    if (subColors.length > 0) return subColors;
    if (prodColors.length > 0) return prodColors;
    return DEFAULT_FILAMENT_COLORS;
  }, [matchedProduct?.colors, sub.colors]);

  const visibleColors = validColors.slice(0, MAX_VISIBLE_SWATCHES);
  const extraColorCount = Math.max(0, validColors.length - MAX_VISIBLE_SWATCHES);

  const hoveredImg = hoveredColor ? getColorImage(hoveredColor) : '';
  const isTintedPreview = Boolean(hoveredColor && !hoveredImg);
  const subCoverImg = sub.image ? (resolveImageUrl(sub.image) || sub.image) : '';
  const firstColorImg = validColors[0] ? getColorImage(validColors[0]) : '';
  const displayImg = hoveredColor
    ? (hoveredImg || '/filaments/spool_white_dragon.jpg')
    : (subCoverImg || firstColorImg || '/filaments/spool_pla_blue.jpg');

  const priceNum = sub?.price != null ? Number(sub.price) : null;
  const origPriceNum = sub?.originalPrice != null ? Number(sub.originalPrice) : null;
  const discountPercent =
    priceNum != null && origPriceNum != null && origPriceNum > priceNum
      ? Math.round(((origPriceNum - priceNum) / origPriceNum) * 100)
      : 0;

  return (
    <div
      className="filament-clean-card"
      onClick={() => onNavigate(sub.subCategoryKey)}
      onMouseLeave={() => setHoveredColor(null)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onNavigate(sub.subCategoryKey);
        }
      }}
      style={{
        '--card-accent': accent,
        '--card-glow': `${accent}40`,
        animationDelay: `${animDelay}ms`
      }}
    >
      {/* Crisp Studio Spool Media Box */}
      <div className="filament-clean-img-box">
        <img
          src={displayImg}
          alt={hoveredColor ? `${sub.displayName} - ${hoveredColor.name}` : sub.displayName}
          loading="eager"
          decoding="async"
          className="filament-clean-img"
          onError={(e) => {
            e.currentTarget.src = '/filaments/spool_pla_blue.jpg';
          }}
        />
        {discountPercent > 0 && (
          <span className="card-img-discount-badge">{discountPercent}% OFF</span>
        )}
        {isTintedPreview && (
          <div
            className="filament-tint-overlay"
            style={{ backgroundColor: hoveredColor?.hex || '#111111' }}
            aria-hidden="true"
          />
        )}
        {hoveredColor && (
          <span className="filament-hover-color-pill">
            <span
              className="filament-hover-color-dot"
              style={{ backgroundColor: hoveredColor.hex || '#FFFFFF' }}
            />
            <span>{hoveredColor.name || 'Color'}</span>
          </span>
        )}
      </div>

      {/* Metadata, Swatch Circles & Dynamic 2-Tier Shop CTA Footer */}
      <div className="filament-clean-info">
        <div className="filament-clean-category">
          {sub.subtitle || '1.75mm Precision Spool'}
        </div>
        <h4 className="filament-clean-title">
          <span className="filament-clean-name-wrap">
            <span
              className="filament-clean-dot"
              style={{ background: hoveredColor?.hex || accent }}
            />
            <span>{sub.displayName}</span>
          </span>
        </h4>

        {/* Actual Color Swatches Row (max 11 dots + overflow count) */}
        {visibleColors.length > 0 && (
          <div
            className="filament-card-swatches"
            onClick={(e) => e.stopPropagation()}
            aria-label={`${sub.displayName} available colors`}
          >
            {visibleColors.map((col, cIdx) => {
              const isHovered = hoveredColor?.name === col.name && hoveredColor?.hex === col.hex;
              return (
                <button
                  key={`${col.name || 'col'}-${cIdx}`}
                  type="button"
                  className={`filament-swatch-dot ${isHovered ? 'active' : ''}`}
                  style={{ backgroundColor: col.hex || '#888888' }}
                  title={col.name || 'Color option'}
                  aria-label={`Preview ${col.name || 'color'}`}
                  onMouseEnter={() => setHoveredColor(col)}
                  onFocus={() => setHoveredColor(col)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setHoveredColor(col);
                  }}
                />
              );
            })}
            {extraColorCount > 0 && (
              <span className="filament-swatch-more" title={`${validColors.length} total colors`}>
                +{extraColorCount}
              </span>
            )}
          </div>
        )}

        <div className="filament-clean-meta">
          {priceNum != null && (
            <div className="filament-price-bar">
              <span className="filament-clean-price-group">
                <span className="filament-clean-price">
                  ₹{priceNum.toLocaleString('en-IN')}
                </span>
                {origPriceNum != null && origPriceNum > priceNum && (
                  <span className="filament-clean-strike">
                    ₹{origPriceNum.toLocaleString('en-IN')}
                  </span>
                )}
              </span>
            </div>
          )}

          <button
            type="button"
            className={`filament-clean-cta ${hoveredColor ? 'has-live-color' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(sub.subCategoryKey);
            }}
            aria-label={
              hoveredColor
                ? `Shop ${sub.displayName} in ${hoveredColor.name}`
                : `Shop ${sub.displayName}`
            }
          >
            {hoveredColor ? (
              <span
                className="cta-live-color-dot"
                style={{ backgroundColor: hoveredColor.hex || '#FFFFFF' }}
                aria-hidden="true"
              />
            ) : (
              <ShoppingBag size={14} strokeWidth={2.2} className="filament-cta-icon" />
            )}
            <span className="filament-cta-label">Shop Now</span>
            <ArrowRight size={14} strokeWidth={2.3} className="filament-cta-arrow" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const FilamentSection = () => {
  const {
    products,
    filamentSubcategories,
    filamentSectionSettings,
    navigateToFilaments
  } = useCart();

  const [activeTab, setActiveTab] = useState('all');
  const settings = filamentSectionSettings || {};

  const allSubcategories = (filamentSubcategories && filamentSubcategories.length > 0)
    ? filamentSubcategories
    : FILAMENT_SUBCATEGORIES;

  // Filter out unpublished or admin-hidden subcategories (Memoized)
  const subcategoriesList = useMemo(() => {
    const hiddenKeys = settings.hiddenSubcategoryKeys || [];
    return allSubcategories.filter(
      s => s.published !== false && !hiddenKeys.includes(s.subCategoryKey)
    );
  }, [allSubcategories, settings.hiddenSubcategoryKeys]);

  const productBySubCategory = useMemo(() => {
    const map = new Map();
    (products || []).forEach((p) => {
      if (p?.subCategory) {
        map.set(p.subCategory.toLowerCase(), p);
      }
    });
    return map;
  }, [products]);

  const displayedSubcategories = useMemo(() => {
    const currentTabObj = FILTER_TABS.find(t => t.id === activeTab) || FILTER_TABS[0];
    return subcategoriesList.filter(currentTabObj.filterFn);
  }, [subcategoriesList, activeTab]);

  if (settings.enabled === false) {
    return null;
  }

  return (
    <section className="filament-section" id="filament-hub-section">
      <div className="container">
        {/* 1. Clean Editorial Section Header */}
        <div className="section-header-clean">
          <div className="section-header-main">
            <h2 className="section-title-clean">
              {!settings.title || settings.title === '3D Printer Filament Spool Zone' ? (
                <>
                  3D Printer <span className="section-title-accent">Filament Spool Zone</span>
                </>
              ) : (
                settings.title
              )}
            </h2>
          </div>

          <div className="section-header-meta">
            <button
              type="button"
              className="section-action-btn"
              onClick={() => navigateToFilaments('all')}
            >
              <span>{settings.buttonText || 'Explore All 3D Filaments'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* 2. Interactive Material Filter Navigation Tabs */}
        {settings.showSubcategoriesGrid !== false && subcategoriesList.length > 0 && (
          <div className="filament-catalog-block">
            <div className="filament-filter-tabs" role="tablist" aria-label="Filter filaments by series">
              {FILTER_TABS.map((tab) => {
                const count = subcategoriesList.filter(tab.filterFn).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`filament-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                  >
                    <span>{tab.label}</span>
                    <span className="filament-tab-count">{count}</span>
                  </button>
                );
              })}
            </div>

            {/* 3. Classic E-Commerce Filament Grid */}
            <div className="filament-subcats-grid">
              {displayedSubcategories.map((sub, idx) => (
                <FilamentSeriesCard
                  key={`${activeTab}-${sub.id}`}
                  sub={sub}
                  matchedProduct={productBySubCategory.get((sub.subCategoryKey || '').toLowerCase())}
                  animDelay={Math.min(idx, 10) * 40}
                  onNavigate={navigateToFilaments}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
