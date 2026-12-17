import React, { useMemo } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { ProductCard } from './ProductCard';

/**
 * Storefront Ready-to-Ship 3D Printed Products catalog grid.
 * Displays 3D printed products below the Filament Spool Zone without sidebar filters,
 * while still supporting global header search and category/tag navigation.
 */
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

  const trimmedQuery = searchQuery.trim();
  const isSearchActive = trimmedQuery !== '';
  const isDefaultReadyView = !isSearchActive && currentTag === 'all' && (currentCategory === 'all' || currentCategory === '3d-products');

  const filteredProducts = useMemo(() => {
    const queryLower = trimmedQuery.toLowerCase();

    return (products || [])
      .filter((product) => {
        if (!product) return false;

        // Default storefront view focuses on Ready-to-Ship 3D Printed Products
        if (isDefaultReadyView) {
          if (product.category === 'filaments') return false;
        } else if (!isSearchActive && currentCategory !== 'all' && product.category !== currentCategory) {
          return false;
        }

        if (
          currentTag !== 'all' &&
          !product.tags?.some((tag) => tag.toLowerCase() === currentTag.toLowerCase())
        ) {
          return false;
        }

        if (Number(product.price || 0) > Number(maxPrice || Infinity)) {
          return false;
        }

        if (isSearchActive) {
          const inName = product.name?.toLowerCase().includes(queryLower);
          const inDesc = product.shortDesc?.toLowerCase().includes(queryLower);
          const inSku = product.sku?.toLowerCase().includes(queryLower);
          const inSub = product.subCategory?.toLowerCase().includes(queryLower);
          const inTags = product.tags?.some((tag) => tag.toLowerCase().includes(queryLower));
          if (!inName && !inDesc && !inSku && !inSub && !inTags) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-low') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'price-high') return (b.price || 0) - (a.price || 0);
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        if (sortBy === 'newest') return String(b.id || '').localeCompare(String(a.id || ''));

        const scoreA = (a.isBestSeller ? 2 : 0) + (a.isFeatured ? 1 : 0);
        const scoreB = (b.isBestSeller ? 2 : 0) + (b.isFeatured ? 1 : 0);
        return scoreB - scoreA;
      });
  }, [
    products,
    isDefaultReadyView,
    isSearchActive,
    trimmedQuery,
    currentCategory,
    currentTag,
    maxPrice,
    sortBy
  ]);

  const headerMeta = useMemo(() => {
    if (isSearchActive) {
      return {
        kicker: 'SEARCH RESULTS',
        title: `Results for "${trimmedQuery}"`,
        subtitle: `Showing ${filteredProducts.length} matching ${filteredProducts.length === 1 ? 'item' : 'items'} across our 3D store`,
        showReset: true,
        resetLabel: 'Clear Search'
      };
    }

    if (!isDefaultReadyView) {
      return {
        kicker: 'FILTERED CATALOG',
        title: currentCategory === 'filaments' ? '3D Printer Filaments' : 'Ready-to-Ship 3D Printed Products',
        subtitle: `Showing ${filteredProducts.length} matching ${filteredProducts.length === 1 ? 'item' : 'items'}`,
        showReset: true,
        resetLabel: 'Show Ready-to-Ship Prints'
      };
    }

    return {
      kicker: '',
      title: 'Ready-to-Ship 3D Printed Products',
      subtitle: '',
      showReset: false,
      resetLabel: ''
    };
  }, [isSearchActive, trimmedQuery, isDefaultReadyView, currentCategory, filteredProducts.length]);

  return (
    <section className="catalog-section" id="section-3d-print-products" style={{ position: 'relative' }}>
      <div id="store-catalog" style={{ position: 'absolute', top: '-20px' }} />
      <div className="container">
        <div className="section-header-clean">
          <div className="section-header-main">
            {headerMeta.kicker && <span className="section-kicker">{headerMeta.kicker}</span>}
            <h2 className="section-title-clean">{headerMeta.title}</h2>
            {headerMeta.subtitle && <p className="section-subtitle-clean">{headerMeta.subtitle}</p>}
          </div>
          <div className="section-header-meta">
            {headerMeta.showReset ? (
              <button type="button" className="section-action-btn" onClick={resetFilters}>
                <RotateCcw size={14} />
                <span>{headerMeta.resetLabel}</span>
              </button>
            ) : (
              <span className="section-spec-tag">Precision Manufactured</span>
            )}
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="products-grid">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="cart-empty-state">
            <div className="cart-empty-icon" style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
              <Search size={42} color="var(--text-secondary)" style={{ opacity: 0.65 }} />
            </div>
            <h3>No matching 3D products found</h3>
            <p>Try clearing your search or viewing all ready-to-ship 3D printed items.</p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: '14px' }}
              onClick={resetFilters}
            >
              Show All 3D Printed Products
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default CatalogSection;
