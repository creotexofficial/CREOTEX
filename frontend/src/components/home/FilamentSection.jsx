import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { FILAMENT_SUBCATEGORIES } from '../../data/productsData';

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

export const FilamentSection = () => {
  const {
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
  const subcategoriesList = React.useMemo(() => {
    const hiddenKeys = settings.hiddenSubcategoryKeys || [];
    return allSubcategories.filter(
      s => s.published !== false && !hiddenKeys.includes(s.subCategoryKey)
    );
  }, [allSubcategories, settings.hiddenSubcategoryKeys]);

  const displayedSubcategories = React.useMemo(() => {
    const currentTabObj = FILTER_TABS.find(t => t.id === activeTab) || FILTER_TABS[0];
    return subcategoriesList.filter(currentTabObj.filterFn);
  }, [subcategoriesList, activeTab]);

  if (settings.enabled === false) {
    return null;
  }

  return (
    <section className="filament-section" id="filament-hub-section">
      <div className="container">
        {/* 1. Compact Editorial Section Header */}
        <div className="section-header-clean">
          <div className="section-header-main">
            <span className="section-kicker">
              1.75MM PRECISION POLYMERS • ±0.02MM TOLERANCE
            </span>
            <h3 className="section-title-clean">
              {settings.title || '3D Printer Filament Spool Zone'}
            </h3>
            <p className="section-subtitle-clean">
              {settings.subtitle || 'Precision 1.75mm virgin polymers with ±0.02mm laser diameter inspection. Vacuum sealed with desiccant for high-speed Bambu Lab, Voron & Creality 3D printers.'}
            </p>
          </div>

          <div className="section-header-meta">
            <button
              type="button"
              className="section-action-btn"
              onClick={() => navigateToFilaments('all')}
            >
              <span>{settings.buttonText || 'Explore All 3D Filaments'}</span>
              <ArrowRight size={14} />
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
              {displayedSubcategories.map((sub, idx) => {
                const accent = sub.accentColor || '#EA580C';
                return (
                  <div
                    key={`${activeTab}-${sub.id}`}
                    className="filament-clean-card"
                    onClick={() => navigateToFilaments(sub.subCategoryKey)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigateToFilaments(sub.subCategoryKey);
                      }
                    }}
                    style={{
                      '--card-accent': accent,
                      '--card-glow': `${accent}40`,
                      animationDelay: `${Math.min(idx, 10) * 40}ms`
                    }}
                  >
                    {/* Crisp Studio Spool Media Box */}
                    <div className="filament-clean-img-box">
                      <img
                        src={sub.image || '/filaments/spool_pla_blue.jpg'}
                        alt={sub.displayName}
                        loading="eager"
                        decoding="async"
                        className="filament-clean-img"
                        onError={(e) => {
                          e.currentTarget.src = '/filaments/spool_pla_blue.jpg';
                        }}
                      />
                    </div>

                    {/* Classic E-Commerce Metadata Footer */}
                    <div className="filament-clean-info">
                      <div className="filament-clean-category">
                        {sub.subtitle || '1.75mm Precision Spool'}
                      </div>
                      <h4 className="filament-clean-title">
                        <span className="filament-clean-name-wrap">
                          <span
                            className="filament-clean-dot"
                            style={{ background: accent }}
                          />
                          <span>{sub.displayName}</span>
                        </span>
                        <ArrowRight size={14} className="filament-clean-arrow" />
                      </h4>
                      {sub.price != null && (
                        <div className="filament-clean-meta">
                          <span className="filament-clean-price-group">
                            <span className="filament-clean-price">
                              From ₹{Number(sub.price).toLocaleString('en-IN')}
                            </span>
                            {sub.originalPrice != null && Number(sub.originalPrice) > Number(sub.price) && (
                              <span className="filament-clean-strike">
                                ₹{Number(sub.originalPrice).toLocaleString('en-IN')}
                              </span>
                            )}
                          </span>
                          <span className="filament-clean-cta">Select</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
