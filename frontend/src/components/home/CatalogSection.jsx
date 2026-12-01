import React, { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { CATEGORIES_METADATA } from '../../data/productsData';
import { ProductCard } from './ProductCard';

const POPULAR_TAGS = [
  "All Tags",
  "Articulated & Toys",
  "Desk Organizers",
  "Functional & Mechanics",
  "Enclosures & Mounts",
  "Decor & Lighting",
  "Silk PLA",
  "TPU 95A",
  "Carbon Fiber",
  "PETG"
];

export const CatalogSection = () => {
  const {
    products,
    currentCategory,
    setCurrentCategory,
    currentTag,
    setCurrentTag,
    maxPrice,
    setMaxPrice,
    searchQuery,
    sortBy,
    setSortBy,
    resetFilters
  } = useCart();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const extraActiveFiltersCount =
    (currentTag !== 'all' ? 1 : 0) +
    (maxPrice < 5000 ? 1 : 0);

  const hasAnyFilter =
    currentCategory !== 'all' ||
    currentTag !== 'all' ||
    maxPrice < 5000 ||
    searchQuery !== '';

  // Filtering & Sorting Logic (Memoized)
  const filteredProducts = React.useMemo(() => {
    return (products || []).filter((p) => {
      // Category match
      if (currentCategory !== "all" && p.category !== currentCategory) {
        return false;
      }

      // Tag filter
      if (
        currentTag !== "all" &&
        !p.tags?.some((t) => t.toLowerCase() === currentTag.toLowerCase())
      ) {
        return false;
      }

      // Price match
      if (p.price > maxPrice) {
        return false;
      }

      // Search match
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const inName = p.name?.toLowerCase().includes(q);
        const inDesc = p.shortDesc?.toLowerCase().includes(q);
        const inSku = p.sku?.toLowerCase().includes(q);
        const inTags = p.tags?.some((t) => t.toLowerCase().includes(q));
        if (!inName && !inDesc && !inSku && !inTags) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "price-low") return (a.price || 0) - (b.price || 0);
      if (sortBy === "price-high") return (b.price || 0) - (a.price || 0);
      if (sortBy === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sortBy === "newest") return String(b.id || '').localeCompare(String(a.id || ''));
      return 0;
    });
  }, [products, currentCategory, currentTag, maxPrice, searchQuery, sortBy]);

  return (
    <section className="catalog-section" id="section-3d-print-products" style={{ position: 'relative' }}>
      <div id="store-catalog" style={{ position: 'absolute', top: '-20px' }}></div>
      <div className="container">
        {/* Section 2 Compact Editorial Header */}
        <div className="section-header-clean">
          <div className="section-header-main">
            <span className="section-kicker">
              FINISHED 3D PRINTS • IN STOCK
            </span>
            <h3 className="section-title-clean">
              Ready-to-Ship 3D Printed Products
            </h3>
            <p className="section-subtitle-clean">
              Functional parts, articulated models, desk organization, and engineering prototypes
            </p>
          </div>
          <div className="section-header-meta">
            <span className="section-spec-tag">Precision Manufactured</span>
          </div>
        </div>

        {/* Classic Top Filter & Sort Toolbar (Compact Collapsible on Mobile) */}
        <div className="catalog-toolbar-full">
          {/* Mobile Compact Status & Filter Toggle Header */}
          <div className="toolbar-mobile-top">
            <div className="results-count">
              Showing <strong>{filteredProducts.length}</strong> Items
            </div>
            <div className="toolbar-mobile-btns">
              {hasAnyFilter && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={resetFilters}
                  title="Reset All Filters"
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                className={`mobile-filter-toggle-btn ${mobileFiltersOpen || extraActiveFiltersCount > 0 ? 'active' : ''}`}
                onClick={() => setMobileFiltersOpen(prev => !prev)}
                aria-expanded={mobileFiltersOpen}
              >
                <SlidersHorizontal size={14} />
                <span>Filters</span>
                {extraActiveFiltersCount > 0 && (
                  <span className="mobile-filter-badge">{extraActiveFiltersCount}</span>
                )}
              </button>
            </div>
          </div>

          {/* Left Group: Results & Primary Controls */}
          <div className="toolbar-left-group">
            <div className="results-count desktop-only-count">
              Showing <strong>{filteredProducts.length}</strong> 3D Items
            </div>

            {/* Category Dropdown */}
            <div className="toolbar-control-item toolbar-primary-control">
              <label htmlFor="catalog-category-select">Category:</label>
              <select
                id="catalog-category-select"
                className="toolbar-select category-dropdown-select"
                value={currentCategory}
                onChange={(e) => setCurrentCategory(e.target.value)}
              >
                <option value="all">All 3D Products</option>
                {CATEGORIES_METADATA.filter(c => c.id !== 'all').map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Secondary Filters (Always visible on desktop, expandable on mobile) */}
            <div className={`toolbar-secondary-filters ${mobileFiltersOpen ? 'is-open' : ''}`}>
              <div className="toolbar-control-item">
                <label htmlFor="catalog-tag-select">Tag:</label>
                <select
                  id="catalog-tag-select"
                  className="toolbar-select"
                  value={currentTag}
                  onChange={(e) => setCurrentTag(e.target.value === "All Tags" ? "all" : e.target.value)}
                >
                  {POPULAR_TAGS.map((tag) => (
                    <option key={tag} value={tag === "All Tags" ? "all" : tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>

              <div className="toolbar-control-item">
                <label htmlFor="catalog-price-select">Max Price:</label>
                <select
                  id="catalog-price-select"
                  className="toolbar-select"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(parseInt(e.target.value))}
                >
                  <option value="5000">Up to ₹5,000 (All)</option>
                  <option value="3500">Under ₹3,500</option>
                  <option value="2000">Under ₹2,000</option>
                  <option value="1000">Under ₹1,000</option>
                  <option value="500">Under ₹500</option>
                </select>
              </div>
            </div>
          </div>

          {/* Right Group: Reset & Sort Dropdown */}
          <div className="toolbar-right-group">
            {hasAnyFilter && (
              <button
                type="button"
                className="btn btn-secondary btn-sm desktop-reset-btn"
                onClick={resetFilters}
                title="Reset All Filters"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}
              >
                <RotateCcw size={13} />
                <span>Reset Filters</span>
              </button>
            )}

            <div className="toolbar-control-item toolbar-primary-control">
              <label htmlFor="catalog-sort-select">Sort By:</label>
              <select
                className="toolbar-select"
                id="catalog-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="featured">Featured &amp; Recommended</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">New Arrivals</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4-Column Full-Width Products Grid */}
        {filteredProducts.length > 0 ? (
          <div className="products-grid products-grid-4col">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="cart-empty-state">
            <div className="cart-empty-icon" style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
              <Search size={44} color="var(--text-secondary)" style={{ opacity: 0.6 }} />
            </div>
            <h3>No 3D products found</h3>
            <p>Try resetting your category or tag filters to view all 3D printed items.</p>
            <button
              className="btn btn-primary"
              style={{ marginTop: '14px' }}
              onClick={resetFilters}
            >
              Reset All Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
