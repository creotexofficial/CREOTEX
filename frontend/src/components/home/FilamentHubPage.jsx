import React, { useState, useEffect } from 'react';
import { Settings, Zap, Star, ShoppingCart, CheckCircle2, Sparkles } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { FILAMENT_SUBCATEGORIES, DEFAULT_FILAMENT_COLORS } from '../../data/productsData';
import { FilamentSpoolViewer } from './FilamentSpoolViewer';
import { getValidColorImages, sanitizeFilamentUrl } from './FilamentSpoolFallback';
import { ProductCard } from './ProductCard';
import { Header } from '../layout/Header';
import { MegaNav } from '../layout/MegaNav';
import { Footer } from '../layout/Footer';
import { NeuralBackground } from '../layout/NeuralBackground';

/** Corner-to-corner diagonal cross line overlay for Out-of-Stock variant buttons */
const OutOfStockCrossLine = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    style={{
      position: 'absolute',
      inset: 0,
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: 2
    }}
  >
    <line
      x1="0"
      y1="100"
      x2="100"
      y2="0"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeOpacity="0.72"
      vectorEffect="non-scaling-stroke"
    />
  </svg>
);

export const FilamentHubPage = () => {
  const {
    products,
    filamentSubcategories,
    filamentSectionSettings,
    activeFilamentSubcategory,
    addItem,
    setCurrentView,
    setAdminActiveTab,
    currentUser
  } = useCart();

  const allSubcategories = (filamentSubcategories && filamentSubcategories.length > 0)
    ? filamentSubcategories
    : FILAMENT_SUBCATEGORIES;

  // Filter published subcategories for customer storefront
  const subcategoriesList = allSubcategories.filter(s => s.published !== false);

  // Selected subcategory metadata (default to PLA or first subcategory if 'all')
  const defaultSub = subcategoriesList.find(s => s.subCategoryKey === "PLA") || subcategoriesList[0] || allSubcategories[0];
  const currentSubMeta = (activeFilamentSubcategory && activeFilamentSubcategory !== 'all')
    ? allSubcategories.find(s =>
        s.subCategoryKey?.toLowerCase() === activeFilamentSubcategory.toLowerCase() ||
        s.displayName?.toLowerCase() === activeFilamentSubcategory.toLowerCase()
      ) || defaultSub
    : defaultSub;

  // Strictly match the product for this exact subcategory (never inherit another filament's colors)
  const matchedProduct = React.useMemo(() => {
    const subKey = String(currentSubMeta?.subCategoryKey || '').toLowerCase();
    const subDisplay = String(currentSubMeta?.displayName || '').toLowerCase();
    const subName = String(currentSubMeta?.name || '').toLowerCase();
    return (products || []).find((p) => {
      if (!p?.subCategory) return false;
      const pSub = String(p.subCategory).toLowerCase();
      return pSub === subKey || (subDisplay && pSub === subDisplay) || (subName && pSub === subName);
    }) || null;
  }, [products, currentSubMeta?.subCategoryKey, currentSubMeta?.displayName, currentSubMeta?.name]);

  // Swatch colors list: prefer subcategory's configured colors, then exact matched product's colors, else defaults
  const availableColors = React.useMemo(() => {
    const subColors = Array.isArray(currentSubMeta?.colors) ? currentSubMeta.colors.filter(c => c && (c.hex || c.name)) : [];
    const prodColors = Array.isArray(matchedProduct?.colors) ? matchedProduct.colors.filter(c => c && (c.hex || c.name)) : [];
    if (subColors.length > 0) return subColors;
    if (prodColors.length > 0) return prodColors;
    return DEFAULT_FILAMENT_COLORS;
  }, [currentSubMeta?.colors, matchedProduct?.colors]);

  // Cart item fallback if this subcategory has no separate product document in catalog
  const underlyingProduct = React.useMemo(() => {
    if (matchedProduct) return matchedProduct;
    return {
      id: `fil-${currentSubMeta?.id || currentSubMeta?.subCategoryKey || 'custom'}`,
      name: `Creotex ${currentSubMeta?.displayName || '3D'} Filament 1.75mm`,
      category: 'filaments',
      subCategory: currentSubMeta?.subCategoryKey || 'PLA',
      categoryLabel: '3D Printing & Filaments',
      price: Number(currentSubMeta?.price) || 999,
      originalPrice: Number(currentSubMeta?.originalPrice) || 1499,
      stock: Number(currentSubMeta?.stock) || 150,
      image: sanitizeFilamentUrl(currentSubMeta?.image) || getValidColorImages(availableColors[0])[0] || ''
    };
  }, [matchedProduct, currentSubMeta, availableColors]);

  // Dynamic Type & Net Weight options controlled from Admin Filament Hub
  const fSettings = filamentSectionSettings || {};
  const enabledTypeOptions = React.useMemo(() => {
    const list = [];
    if (fSettings.spoolTypeEnabled !== false) {
      list.push({
        id: 'spool',
        label: 'Filament with Spool',
        multiplier: 1,
        available: fSettings.spoolTypeAvailable !== false,
        showNew: Boolean(fSettings.spoolTagEnabled),
        tagText: String(fSettings.spoolTagText || 'BEST').trim()
      });
    }
    if (fSettings.refillEnabled !== false) {
      list.push({
        id: 'refill',
        label: 'Refill',
        multiplier: 0.9,
        available: fSettings.refillAvailable !== false,
        showNew: fSettings.refillNewBadge !== false,
        tagText: String(fSettings.refillTagText || 'NEW').trim()
      });
    }
    if (Array.isArray(fSettings.customTypeOptions)) {
      fSettings.customTypeOptions.forEach((opt) => {
        if (opt && opt.label && opt.enabled !== false) {
          list.push({
            id: opt.id || opt.label,
            label: opt.label,
            multiplier: Number(opt.multiplier) > 0 ? Number(opt.multiplier) : 1,
            available: opt.available !== false,
            showNew: Boolean(opt.showNew),
            tagText: String(opt.tagText || 'NEW').trim()
          });
        }
      });
    }
    return list;
  }, [
    fSettings.spoolTypeEnabled,
    fSettings.spoolTypeAvailable,
    fSettings.spoolTagEnabled,
    fSettings.spoolTagText,
    fSettings.refillEnabled,
    fSettings.refillAvailable,
    fSettings.refillNewBadge,
    fSettings.refillTagText,
    fSettings.customTypeOptions
  ]);

  const enabledWeightOptions = React.useMemo(() => {
    const raw = Array.isArray(fSettings.netWeightOptions) && fSettings.netWeightOptions.length > 0
      ? fSettings.netWeightOptions
      : [
          { id: '1kg', label: '1 kg', multiplier: 1, enabled: true, available: true },
          { id: '3kg', label: '3 kg', multiplier: 2.7, enabled: true, available: true }
        ];
    return raw
      .filter((w) => w && w.label && w.enabled !== false)
      .map((w) => ({ ...w, available: w.available !== false }));
  }, [fSettings.netWeightOptions]);

  // State for interactive customizer
  const [selectedColor, setSelectedColor] = useState(availableColors[0] || { name: "Pitch Black", hex: "#111111", image: "" });
  const [hoveredColor, setHoveredColor] = useState(null);
  const [selectedType, setSelectedType] = useState(() => (enabledTypeOptions.find(t => t.available) || enabledTypeOptions[0])?.label || "Filament with Spool");
  const [selectedWeight, setSelectedWeight] = useState(() => (enabledWeightOptions.find(w => w.available) || enabledWeightOptions[0])?.label || "1 kg");
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showMoreDesc, setShowMoreDesc] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  // Sync selected color when subcategory or its colors/images update
  useEffect(() => {
    if (availableColors && availableColors.length > 0) {
      setSelectedColor((prev) => {
        if (prev?.name) {
          const updatedSame = availableColors.find((c) => c.name === prev.name);
          if (updatedSame) return updatedSame;
        }
        return availableColors[0];
      });
    }
  }, [currentSubMeta.id, currentSubMeta.subCategoryKey, availableColors]);

  // Keep selectedType valid & available if Admin toggles ON/OFF or Out-of-Stock
  useEffect(() => {
    if (enabledTypeOptions.length === 0) return;
    const cur = enabledTypeOptions.find((t) => t.label === selectedType);
    if (!cur || !cur.available) {
      const firstAvail = enabledTypeOptions.find((t) => t.available) || enabledTypeOptions[0];
      if (firstAvail && firstAvail.label !== selectedType) {
        setSelectedType(firstAvail.label);
      }
    }
  }, [enabledTypeOptions, selectedType]);

  // Keep selectedWeight valid & available if Admin toggles ON/OFF or Out-of-Stock
  useEffect(() => {
    if (enabledWeightOptions.length === 0) return;
    const cur = enabledWeightOptions.find((w) => w.label === selectedWeight);
    if (!cur || !cur.available) {
      const firstAvail = enabledWeightOptions.find((w) => w.available) || enabledWeightOptions[0];
      if (firstAvail && firstAvail.label !== selectedWeight) {
        setSelectedWeight(firstAvail.label);
      }
    }
  }, [enabledWeightOptions, selectedWeight]);

  // Dynamic price calculation using enabled Type & Net Weight multipliers
  const base1KgSpoolPrice = Number(matchedProduct?.price ?? currentSubMeta?.price) || 999;
  const baseOriginalPrice = Number(matchedProduct?.originalPrice ?? currentSubMeta?.originalPrice) || 1499;

  const activeTypeMeta = enabledTypeOptions.find((t) => t.label === selectedType);
  const activeWeightMeta = enabledWeightOptions.find((w) => w.label === selectedWeight);
  const isSelectedVariantOutOfStock = Boolean(
    (activeTypeMeta && !activeTypeMeta.available) ||
    (activeWeightMeta && !activeWeightMeta.available)
  );
  const typeMultiplier = activeTypeMeta ? activeTypeMeta.multiplier : 1;
  const weightMultiplier = activeWeightMeta ? activeWeightMeta.multiplier : 1;

  const currentPrice = Math.round(Math.round(base1KgSpoolPrice * typeMultiplier) * weightMultiplier);
  const currentOriginalPrice = Math.round(Math.round(baseOriginalPrice * typeMultiplier) * weightMultiplier);

  // Handle Add to Cart
  const handleAddToCart = () => {
    const selectedColorImg = getValidColorImages(selectedColor)[0] || '';

    addItem(
      underlyingProduct,
      quantity,
      {
        material: currentSubMeta.displayName,
        color: selectedColor.name,
        colorHex: selectedColor.hex,
        type: selectedType,
        weight: selectedWeight,
        customPrice: currentPrice,
        image: selectedColorImg
      }
    );

    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3000);
  };

  // Other related filaments
  const otherFilaments = (products || [])
    .filter(p => p.category === 'filaments' && p.id !== underlyingProduct.id)
    .slice(0, 4);

  return (
    <>
      <NeuralBackground />
      <div className="creotex-app-root" style={{ position: 'relative', zIndex: 1 }}>
        <Header />
        <MegaNav />

        <main id="main-content" className="filament-hub-main" style={{ minHeight: '85vh', padding: '24px 0 70px' }}>
          <div className="container">
            {/* Super Admin Quick Edit Action (if logged in as super_admin) */}
            {currentUser?.role === 'super_admin' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '14px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAdminActiveTab('filaments');
                    setCurrentView('admin');
                  }}
                  style={{
                    background: 'var(--primary-soft, rgba(230, 41, 46, 0.12))',
                    border: '1.5px solid var(--primary)',
                    color: 'var(--primary)',
                    borderRadius: '10px',
                    padding: '7px 14px',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    backdropFilter: 'var(--glass-blur-sm)'
                  }}
                  title="Open Admin Panel to manage subcategory pricing, engineering specs, colors and images"
                >
                  <Settings size={14} />
                  <span>Admin: Edit Subcategory &amp; Colors</span>
                </button>
              </div>
            )}

            {/* NuMakers-Style 2-Column Customizer Layout */}
            <div
              className="filament-customizer-card"
              style={{
                background: 'var(--glass-bg)',
                backdropFilter: 'var(--glass-blur)',
                WebkitBackdropFilter: 'var(--glass-blur)',
                border: '1px solid var(--glass-border)',
                borderRadius: '20px',
                padding: '32px',
                boxShadow: 'var(--glass-highlight), 0 14px 40px rgba(0, 0, 0, 0.18)',
                marginBottom: '40px'
              }}
            >
              <div
                className="filament-customizer-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))',
                  gap: '40px',
                  alignItems: 'start'
                }}
              >
                {/* Left Column: Interactive Spool + Dragon Visualizer & 5 Thumbnails */}
                <div className="filament-left-col">
                  <div className="filament-spool-viewer-wrap">
                    <FilamentSpoolViewer
                      key={currentSubMeta.subCategoryKey || currentSubMeta.id || currentSubMeta.displayName}
                      activeColor={selectedColor}
                      availableColors={availableColors}
                      onSelectColor={setSelectedColor}
                      materialName={currentSubMeta.displayName}
                    />
                  </div>

                  {/* Material Highlights Box */}
                  <div
                    className="filament-specs-card"
                    style={{
                      marginTop: '20px',
                      background: 'var(--glass-bg-elevated)',
                      backdropFilter: 'var(--glass-blur-sm)',
                      WebkitBackdropFilter: 'var(--glass-blur-sm)',
                      border: '1px solid var(--glass-border)',
                      boxShadow: 'var(--glass-highlight)',
                      borderRadius: '12px',
                      padding: '16px'
                    }}
                  >
                    <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Zap size={14} color="#F97316" />
                      <span>Print Engineering Profile:</span>
                    </div>
                    <div className="filament-specs-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        Nozzle: <strong style={{ color: 'var(--text-primary)' }}>{currentSubMeta.printTemp}</strong>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        Bed Temp: <strong style={{ color: 'var(--text-primary)' }}>{currentSubMeta.bedTemp}</strong>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        Print Speed: <strong style={{ color: 'var(--primary)' }}>{currentSubMeta.speed}</strong>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>
                        Dimensional: <strong style={{ color: 'var(--text-primary)' }}>±0.02 mm</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column: Title, Wishlist, Description, Type, Weight, Swatches, Pricing & Checkout */}
                <div className="filament-right-col">
                  {/* Title & Wishlist Star Button */}
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px', marginBottom: '12px' }}>
                    <div>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '8px', padding: '3px 10px', borderRadius: '999px', background: 'var(--primary-soft, rgba(230, 41, 46, 0.12))', border: '1px solid var(--primary-border, rgba(230, 41, 46, 0.35))', fontSize: '11px', fontWeight: '800', color: 'var(--primary)' }}>
                        <Sparkles size={12} />
                        <span>{currentSubMeta.badge || 'Festive Studio Edition'}</span>
                      </div>
                      <h1
                        className="filament-title-h1"
                        style={{
                          fontSize: '28px',
                          fontWeight: '900',
                          color: 'var(--text-primary)',
                          margin: 0,
                          letterSpacing: '-0.5px'
                        }}
                      >
                        {currentSubMeta.displayName} Filament
                      </h1>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsWishlisted(!isWishlisted)}
                      title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        border: '1.5px solid var(--border-color)',
                        background: isWishlisted ? '#FEF3C7' : 'var(--bg-surface)',
                        color: isWishlisted ? '#D97706' : 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        flexShrink: 0
                      }}
                    >
                      <Star size={18} fill={isWishlisted ? '#D97706' : 'none'} color={isWishlisted ? '#D97706' : 'currentColor'} />
                    </button>
                  </div>

                  {/* Description with Show More Toggle */}
                  <div style={{ marginBottom: '24px' }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '14px',
                        color: 'var(--text-secondary)',
                        lineHeight: '1.6'
                      }}
                    >
                      {currentSubMeta.displayName} is our most popular high-performance filament and we highly recommend it for both beginners and competition robotics teams, because of its trouble-free printing experience.
                      {showMoreDesc && (
                        <span>
                          {' '}Manufactured using 100% pure high-purity virgin polymer resin without low-grade chalk or talc fillers. Offers outstanding 3D printing characteristics such as crisp fine-feature detail, excellent build plate adhesion, zero warping or curling, and negligible odor. Tested rigorously across Bambu Lab X1C/P1S, Creality K1, Voron 2.4, and Prusa MK4 printers.
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowMoreDesc(!showMoreDesc)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--primary)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        padding: 0,
                        marginTop: '6px',
                        textDecoration: 'underline'
                      }}
                    >
                      {showMoreDesc ? 'Show less' : 'Show more'}
                    </button>
                  </div>

                  {/* Type Selector (Controlled from Admin Panel) */}
                  {enabledTypeOptions.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                        Type: <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>{selectedType}</span>
                      </div>

                      <div className="filament-type-pills" style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                        {enabledTypeOptions.map((opt) => {
                          const isChosen = selectedType === opt.label && opt.available;
                          const isUnavailable = !opt.available;
                          return (
                            <div key={opt.id} style={{ position: 'relative' }}>
                              <button
                                type="button"
                                className={`filament-option-pill ${isChosen ? 'is-active' : ''}`}
                                disabled={isUnavailable}
                                title={isUnavailable ? `${opt.label} — Currently Out of Stock` : opt.label}
                                onClick={() => {
                                  if (!isUnavailable) setSelectedType(opt.label);
                                }}
                                style={{
                                  position: 'relative',
                                  overflow: 'hidden',
                                  background: isChosen ? undefined : "var(--glass-bg-elevated)",
                                  color: isChosen ? "var(--primary-btn-text, #FFFFFF)" : (isUnavailable ? "var(--text-secondary)" : "var(--text-primary)"),
                                  border: `1.5px ${isUnavailable ? 'dashed' : 'solid'} ${isChosen ? "var(--primary)" : "var(--glass-border)"}`,
                                  borderRadius: '10px',
                                  padding: '9px 18px',
                                  fontSize: '13px',
                                  fontWeight: '700',
                                  cursor: isUnavailable ? 'not-allowed' : 'pointer',
                                  opacity: isUnavailable ? 0.56 : 1
                                }}
                              >
                                <span>{opt.label}</span>
                                {isUnavailable && <OutOfStockCrossLine />}
                              </button>
                              {opt.showNew && opt.tagText && (
                                <span
                                  style={{
                                    position: 'absolute',
                                    top: '-8px',
                                    right: '-6px',
                                    background: '#EAB308',
                                    color: '#000000',
                                    fontSize: '9px',
                                    fontWeight: '900',
                                    padding: '1px 5px',
                                    borderRadius: '4px',
                                    letterSpacing: '0.5px',
                                    pointerEvents: 'none',
                                    textTransform: 'uppercase',
                                    opacity: isUnavailable ? 0.55 : 1
                                  }}
                                >
                                  {opt.tagText}
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Net Weight Selector (Controlled from Admin Panel) */}
                  {enabledWeightOptions.length > 0 && (
                    <div style={{ marginBottom: '22px' }}>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px' }}>
                        Net Weight: <span style={{ fontWeight: '500', color: 'var(--text-secondary)' }}>{selectedWeight}</span>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        {enabledWeightOptions.map((wtObj) => {
                          const wt = wtObj.label;
                          const isChosen = selectedWeight === wt && wtObj.available;
                          const isUnavailable = !wtObj.available;
                          return (
                            <button
                              key={wtObj.id || wt}
                              type="button"
                              className={`filament-option-pill ${isChosen ? 'is-active' : ''}`}
                              disabled={isUnavailable}
                              title={isUnavailable ? `${wt} — Currently Out of Stock` : wt}
                              onClick={() => {
                                if (!isUnavailable) setSelectedWeight(wt);
                              }}
                              style={{
                                position: 'relative',
                                overflow: 'hidden',
                                background: isChosen ? undefined : "var(--glass-bg-elevated)",
                                color: isChosen ? "var(--primary-btn-text, #FFFFFF)" : (isUnavailable ? "var(--text-secondary)" : "var(--text-primary)"),
                                border: `1.5px ${isUnavailable ? 'dashed' : 'solid'} ${isChosen ? "var(--primary)" : "var(--glass-border)"}`,
                                borderRadius: '10px',
                                padding: '8px 20px',
                                fontSize: '13px',
                                fontWeight: '700',
                                cursor: isUnavailable ? 'not-allowed' : 'pointer',
                                opacity: isUnavailable ? 0.56 : 1
                              }}
                            >
                              <span>{wt}</span>
                              {isUnavailable && <OutOfStockCrossLine />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Color Swatches Grid with Live Dynamic Label & Hover */}
                  <div style={{ marginBottom: '28px' }}>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '12px' }}>
                      Color:{' '}
                      <span style={{ color: 'var(--primary)', fontWeight: '800' }}>
                        {hoveredColor ? hoveredColor.name : selectedColor.name}
                      </span>
                    </div>

                    {/* Circular Swatches Grid */}
                    <div
                      className="filament-swatches-grid"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(28px, 1fr))',
                        gap: '10px',
                        maxWidth: '480px'
                      }}
                    >
                      {availableColors.map((col, idx) => {
                        const isSelected = selectedColor.name === col.name;
                        const isHovered = hoveredColor?.name === col.name;

                        return (
                          <div
                            key={col.name + idx}
                            style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}
                          >
                            <button
                              type="button"
                              className={`filament-swatch-btn ${isSelected ? 'is-selected' : ''}`}
                              onClick={() => setSelectedColor(col)}
                              onMouseEnter={() => setHoveredColor(col)}
                              onMouseLeave={() => setHoveredColor(null)}
                              title={col.name}
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                backgroundColor: col.hex,
                                border: isSelected
                                  ? '2.5px solid var(--primary)'
                                  : isHovered
                                  ? '2px solid #94A3B8'
                                  : '1.5px solid rgba(255, 255, 255, 0.22)',
                                outline: isSelected ? '2px solid #FFFFFF' : 'none',
                                outlineOffset: '-4px',
                                cursor: 'pointer',
                                padding: 0,
                                transform: isSelected || isHovered ? 'scale(1.18)' : 'scale(1)',
                                transition: 'transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease'
                              }}
                            />

                            {/* Floating hover tooltip matching screenshot */}
                            {isHovered && (
                              <div
                                style={{
                                  position: 'absolute',
                                  bottom: '36px',
                                  background: '#0F172A',
                                  color: '#FFFFFF',
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  whiteSpace: 'nowrap',
                                  zIndex: 50,
                                  boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                                  pointerEvents: 'none'
                                }}
                              >
                                {col.name}
                                <div
                                  style={{
                                    position: 'absolute',
                                    top: '100%',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    borderWidth: '4px',
                                    borderStyle: 'solid',
                                    borderColor: '#0F172A transparent transparent transparent'
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price & Quantity & Actions */}
                  <div
                    style={{
                      borderTop: '1px solid var(--border-color)',
                      paddingTop: '20px'
                    }}
                  >
                    {/* Price display */}
                    <div className="filament-price-row" style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '18px' }}>
                      <span style={{ fontSize: '28px', fontWeight: '900', color: 'var(--text-primary)' }}>
                        ₹{currentPrice.toLocaleString('en-IN')}
                      </span>
                      <span style={{ fontSize: '16px', color: 'var(--text-secondary)', textDecoration: 'line-through' }}>
                        ₹{currentOriginalPrice.toLocaleString('en-IN')}
                      </span>
                      <span
                        style={{
                          background: 'rgba(34, 197, 94, 0.15)',
                          color: '#16A34A',
                          border: '1px solid rgba(34, 197, 94, 0.3)',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '800'
                        }}
                      >
                        {Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100)}% OFF
                      </span>
                    </div>

                    {/* Quantity & CTA buttons */}
                    <div className="filament-actions-row" style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                      {/* Quantity Stepper */}
                      <div
                        className="filament-stepper-box"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          border: '1.5px solid var(--border-color)',
                          borderRadius: '8px',
                          background: 'var(--bg-surface)',
                          overflow: 'hidden'
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-primary)',
                            padding: '10px 14px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: '700'
                          }}
                        >
                          -
                        </button>
                        <span
                          style={{
                            padding: '0 12px',
                            fontSize: '14px',
                            fontWeight: '800',
                            color: 'var(--text-primary)',
                            minWidth: '24px',
                            textAlign: 'center'
                          }}
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(quantity + 1)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-primary)',
                            padding: '10px 14px',
                            cursor: 'pointer',
                            fontSize: '16px',
                            fontWeight: '700'
                          }}
                        >
                          +
                        </button>
                      </div>

                      {/* Add to Cart Button */}
                      <button
                        type="button"
                        className="filament-add-cart-btn"
                        disabled={isSelectedVariantOutOfStock}
                        onClick={handleAddToCart}
                        style={{
                          flex: 1,
                          minWidth: '160px',
                          background: isSelectedVariantOutOfStock ? '#64748B' : 'linear-gradient(135deg, #0066CC, #004C99)',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '8px',
                          padding: '12px 24px',
                          fontSize: '14px',
                          fontWeight: '800',
                          cursor: isSelectedVariantOutOfStock ? 'not-allowed' : 'pointer',
                          opacity: isSelectedVariantOutOfStock ? 0.7 : 1,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          boxShadow: isSelectedVariantOutOfStock ? 'none' : '0 4px 16px rgba(0, 102, 204, 0.35)',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <ShoppingCart size={15} />
                        <span>{isSelectedVariantOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
                      </button>
                    </div>

                    {/* Success Toast */}
                    {addedToast && (
                      <div
                        style={{
                          marginTop: '12px',
                          background: 'rgba(34, 197, 94, 0.15)',
                          color: '#15803D',
                          border: '1px solid rgba(34, 197, 94, 0.4)',
                          borderRadius: '8px',
                          padding: '8px 14px',
                          fontSize: '13px',
                          fontWeight: '700',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                      >
                        <CheckCircle2 size={15} color="#15803D" />
                        <span>
                          Added {quantity}x <strong>{currentSubMeta.displayName}</strong> ({selectedColor.name}, {selectedWeight}, {selectedType}) to cart!
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Related Engineering Filaments Shelf */}
            <div style={{ marginTop: '30px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  Explore Other High-Precision Filaments
                </h3>
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  All 8 engineering grades tested for high-speed 3D printing
                </span>
              </div>

              <div
                className="products-grid"
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
                  gap: '20px'
                }}
              >
                {otherFilaments.map((prod) => (
                  <ProductCard key={prod.id} product={prod} />
                ))}
              </div>
            </div>
          </div>
        </main>

        {/* Mobile Sticky Quick-Buy Footer Bar (Visible <= 768px only) */}
        <div className="filament-mobile-sticky-bar">
          <div className="filament-sticky-meta">
            <div className="filament-sticky-title">
              <span
                className="filament-sticky-dot"
                style={{ backgroundColor: selectedColor?.hex || '#111111' }}
              />
              <span>{currentSubMeta.displayName} · {selectedWeight}</span>
            </div>
            <div className="filament-sticky-price">
              ₹{currentPrice.toLocaleString('en-IN')}{' '}
              <span className="filament-sticky-color-name">({selectedColor?.name})</span>
            </div>
          </div>
          <button
            type="button"
            className="filament-sticky-cta"
            disabled={isSelectedVariantOutOfStock}
            onClick={handleAddToCart}
            style={{ opacity: isSelectedVariantOutOfStock ? 0.7 : 1, cursor: isSelectedVariantOutOfStock ? 'not-allowed' : 'pointer' }}
          >
            <ShoppingCart size={14} />
            <span>{isSelectedVariantOutOfStock ? 'Out of Stock' : 'Add to Cart'}</span>
          </button>
        </div>

        <Footer />
      </div>
    </>
  );
};
