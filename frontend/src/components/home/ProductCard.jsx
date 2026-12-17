import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Star, Heart, ShoppingCart, Check, Minus, Plus, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../../data/productImages';

const MAX_CARD_SWATCHES = 6;

const getSwatchImage = (col) => {
  if (!col) return '';
  if (Array.isArray(col.images)) {
    const first = col.images.find(Boolean);
    if (first) return first;
  }
  return col.image || '';
};

const formatReviews = (count) => {
  const num = Number(count || 0);
  if (num >= 1000) {
    return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(num);
};

export const ProductCard = React.memo(({ product }) => {
  const {
    items,
    addItem,
    updateQuantity,
    setIsCartOpen,
    toggleWishlist,
    isInWishlist,
    openQuickView
  } = useCart();

  const [hoveredColor, setHoveredColor] = useState(null);
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const isWish = isInWishlist(product.id);
  const inStock = product?.stock == null || Number(product.stock) > 0;
  const maxStock = product?.stock != null ? Math.max(1, Number(product.stock)) : 99;

  const availableColors = useMemo(() => {
    if (!Array.isArray(product?.colors)) return [];
    return product.colors.filter((c) => c && (c.hex || c.name));
  }, [product?.colors]);

  const visibleColors = availableColors.slice(0, MAX_CARD_SWATCHES);
  const extraColorCount = Math.max(0, availableColors.length - MAX_CARD_SWATCHES);

  const swatchImg = hoveredColor ? getSwatchImage(hoveredColor) : '';
  const displayImg = swatchImg || product.image;

  const productCartItems = useMemo(() => {
    if (!Array.isArray(items) || !product?.id) return [];
    return items.filter((item) => item && item.id === product.id);
  }, [items, product?.id]);

  const activeCartItem = useMemo(() => {
    if (productCartItems.length === 0) return null;
    if (hoveredColor?.name) {
      return productCartItems.find(
        (item) => item.customConfig?.color === hoveredColor.name
      ) || null;
    }
    return productCartItems[0];
  }, [productCartItems, hoveredColor?.name]);

  const totalInCart = useMemo(
    () => productCartItems.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [productCartItems]
  );

  const displayedCartQty = hoveredColor?.name
    ? Number(activeCartItem?.quantity || 0)
    : totalInCart;

  const priceNum = product?.price != null ? Number(product.price) : 0;
  const origPriceNum = product?.originalPrice != null ? Number(product.originalPrice) : 0;
  const discountPercent =
    origPriceNum > priceNum && priceNum > 0
      ? Math.round(((origPriceNum - priceNum) / origPriceNum) * 100)
      : 0;

  const specSummary = useMemo(() => {
    const parts = [];
    const specs = product?.specs || {};
    const diameter = specs.Diameter || specs['Diameter'];
    if (diameter && String(diameter).includes('1.75')) {
      parts.push('1.75mm');
    }
    if (product?.subCategory) {
      parts.push(product.subCategory);
    } else if (product?.categoryLabel) {
      parts.push(product.categoryLabel);
    }
    const netWeight = specs['Net Weight'] || specs['Weight'];
    if (netWeight) {
      const m = String(netWeight).match(/[\d.]+\s*kg/i);
      if (m) parts.push(m[0].toLowerCase());
    }
    if (parts.length > 0) return parts.join(' • ');
    return product?.sku ? `SKU: ${product.sku}` : '3D Precision Grade';
  }, [product]);

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (!inStock) return;
    const added = hoveredColor
      ? addItem(product.id, 1, {
          color: hoveredColor.name,
          colorHex: hoveredColor.hex,
          image: swatchImg || product.image
        })
      : addItem(product.id, 1);

    if (added) {
      setJustAdded(true);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      addedTimerRef.current = setTimeout(() => {
        setJustAdded(false);
      }, 1200);
    }
  };

  const handleStepCart = (e, delta) => {
    e.stopPropagation();
    if (!activeCartItem) return;
    const nextQty = Number(activeCartItem.quantity || 0) + delta;
    updateQuantity(activeCartItem.cartItemId, nextQty);
  };

  return (
    <article
      className="product-card"
      data-product-id={product.id}
      onMouseLeave={() => setHoveredColor(null)}
    >
      {/* Top Studio Image Stage + Floating Wishlist Heart */}
      <div
        className="product-image-box"
        role="button"
        tabIndex={0}
        aria-label={`Quick view ${product.name}`}
        onClick={() => openQuickView(product)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openQuickView(product);
          }
        }}
      >
        <ProductImage
          type={displayImg}
          alt={hoveredColor ? `${product.name} - ${hoveredColor.name}` : product.name}
          className="product-svg-img"
        />

        {!inStock ? (
          <span className="product-oos-badge">Out of Stock</span>
        ) : (
          discountPercent > 0 && (
            <span className="card-img-discount-badge">{discountPercent}% OFF</span>
          )
        )}

        <button
          type="button"
          className={`card-action-btn btn-wishlist-toggle ${isWish ? 'active-wishlist' : ''}`}
          title={isWish ? 'Remove from Wishlist' : 'Save to Wishlist'}
          aria-label={`Save ${product.name} to wishlist`}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
        >
          <Heart size={15} fill={isWish ? 'currentColor' : 'none'} strokeWidth={2.1} />
        </button>

        {hoveredColor && (
          <span className="product-color-preview-pill">
            <span
              className="product-color-preview-dot"
              style={{ backgroundColor: hoveredColor.hex || '#FFFFFF' }}
            />
            <span>{hoveredColor.name}</span>
          </span>
        )}
      </div>

      {/* Carbon Dark Card Body */}
      <div className="product-card-body">
        <h3 className="product-card-title" title={product.name}>
          <button
            type="button"
            onClick={() => openQuickView(product)}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              font: 'inherit',
              color: 'inherit',
              textAlign: 'left',
              cursor: 'pointer',
              width: '100%'
            }}
          >
            {product.name}
          </button>
        </h3>

        <div className="product-category-text" title={specSummary}>
          {specSummary}
        </div>

        {/* Available Color Swatches */}
        {visibleColors.length > 0 && (
          <div
            className="product-card-swatches"
            onClick={(e) => e.stopPropagation()}
            aria-label={`Available colors for ${product.name}`}
          >
            {visibleColors.map((col, idx) => {
              const isSelected = hoveredColor?.name === col.name && hoveredColor?.hex === col.hex;
              return (
                <button
                  key={`${col.name || 'swatch'}-${idx}`}
                  type="button"
                  className={`product-swatch-dot ${isSelected ? 'active' : ''}`}
                  style={{ backgroundColor: col.hex || '#888888' }}
                  title={col.name || 'Color variant'}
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
              <span className="product-swatch-more">+{extraColorCount}</span>
            )}
          </div>
        )}

        {/* Rating & Reviews */}
        <div className="product-card-rating">
          <span className="stars-row" aria-label={`Rated ${product.rating || 4.8} out of 5`}>
            <Star size={13} fill="#F59E0B" color="#F59E0B" />
            <span className="rating-score">{Number(product.rating || 4.8).toFixed(1)}</span>
          </span>
          <span className="review-count">
            ({formatReviews(product.reviewsCount || 0)})
          </span>
        </div>

        {/* Dynamic 2-Tier Price & Add to Cart Footer */}
        <div className="product-card-footer">
          <div className="product-price-bar">
            <div className="price-inline-row">
              <span className="current-price">
                ₹{priceNum.toLocaleString('en-IN')}
              </span>
              {origPriceNum > priceNum && (
                <span className="strike-price">
                  ₹{origPriceNum.toLocaleString('en-IN')}
                </span>
              )}
            </div>
          </div>

          {!inStock ? (
            <button
              type="button"
              disabled
              className="btn-add-cart btn-add-item-to-cart is-disabled"
              aria-label={`${product.name} is out of stock`}
            >
              <span className="btn-add-cart-label">Out of Stock</span>
            </button>
          ) : justAdded ? (
            <button
              type="button"
              className="btn-add-cart btn-add-item-to-cart is-added"
              aria-label={`${product.name} added to cart`}
              onClick={(e) => {
                e.stopPropagation();
                setIsCartOpen(true);
              }}
            >
              <Check size={15} strokeWidth={2.6} className="btn-add-cart-icon" />
              <span className="btn-add-cart-label">Added!</span>
            </button>
          ) : displayedCartQty > 0 && activeCartItem ? (
            <div
              className="card-cart-stepper"
              onClick={(e) => e.stopPropagation()}
              role="group"
              aria-label={`${product.name} quantity in cart`}
            >
              <button
                type="button"
                className="card-cart-step-btn"
                onClick={(e) => handleStepCart(e, -1)}
                title={activeCartItem.quantity <= 1 ? 'Remove from cart' : 'Decrease quantity'}
                aria-label={activeCartItem.quantity <= 1 ? `Remove ${product.name} from cart` : `Decrease ${product.name} quantity`}
              >
                {activeCartItem.quantity <= 1 ? (
                  <Trash2 size={13} strokeWidth={2.2} />
                ) : (
                  <Minus size={14} strokeWidth={2.4} />
                )}
              </button>

              <button
                type="button"
                className="card-cart-qty-status"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsCartOpen(true);
                }}
                title="Open Shopping Cart"
                aria-label={`${displayedCartQty} in cart, open cart`}
              >
                <ShoppingCart size={13} strokeWidth={2.2} />
                <span className="card-cart-qty-num">{displayedCartQty}</span>
                <span className="card-cart-qty-text">in Cart</span>
              </button>

              <button
                type="button"
                className="card-cart-step-btn"
                disabled={Number(activeCartItem.quantity || 0) >= maxStock}
                onClick={(e) => handleStepCart(e, 1)}
                title="Increase quantity"
                aria-label={`Increase ${product.name} quantity`}
              >
                <Plus size={14} strokeWidth={2.4} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={`btn-add-cart btn-add-item-to-cart ${hoveredColor ? 'has-live-color' : ''}`}
              title="Add to Cart"
              aria-label={
                hoveredColor
                  ? `Add ${product.name} (${hoveredColor.name}) to cart`
                  : `Add ${product.name} to cart`
              }
              onClick={handleAddToCart}
            >
              {hoveredColor ? (
                <span
                  className="cta-live-color-dot"
                  style={{ backgroundColor: hoveredColor.hex || '#FFFFFF' }}
                  aria-hidden="true"
                />
              ) : (
                <ShoppingCart size={15} strokeWidth={2.2} className="btn-add-cart-icon" />
              )}
              <span className="btn-add-cart-label">Add to Cart</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
});

export default ProductCard;
