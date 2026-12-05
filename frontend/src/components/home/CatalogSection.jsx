import React from 'react';
import { Search } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { ProductCard } from './ProductCard';

export const CatalogSection = () => {
  const {
    products,
    currentCategory,
    currentTag,
    maxPrice,
    searchQuery,
    sortBy,
    resetFilters
  } = useCart();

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
