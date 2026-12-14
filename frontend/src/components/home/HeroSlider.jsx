import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../../context/CartContext';
import { HeroSideAdSlot } from './HeroSideAdSlot';

const SLIDE_STUDIO_IMAGES = {
  filament: '/filaments/spool_petg_orange.jpg',
  product: '/filaments/dragon_model_black.jpg',
  custom: '/filaments/spool_petg_cf.jpg'
};

export const HeroSlider = () => {
  const {
    heroSlides,
    heroSideBanners,
    heroSettings,
    setCurrentCategory,
    openQuickView,
    products,
    navigateToCustom3DPrint
  } = useCart();

  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const activeSlides = React.useMemo(
    () => (heroSlides || []).filter(s => s.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [heroSlides]
  );

  const activeSideBanners = React.useMemo(
    () => (heroSideBanners || []).filter(b => b.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [heroSideBanners]
  );

  // Keep index within bounds if active slides count changes
  useEffect(() => {
    if (activeSlides.length > 0 && currentSlideIndex >= activeSlides.length) {
      setCurrentSlideIndex(0);
    }
  }, [activeSlides.length, currentSlideIndex]);

  // Autoplay with hover pause
  useEffect(() => {
    if (isPaused || heroSettings?.autoplay === false || activeSlides.length <= 1) return;

    const interval = heroSettings?.autoplayInterval || 5000;
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, interval);

    return () => clearInterval(timer);
  }, [isPaused, heroSettings?.autoplay, heroSettings?.autoplayInterval, activeSlides.length]);

  const showSideBanners = heroSettings?.showSideBanners !== false && activeSideBanners.length > 0;

  if (heroSettings?.enabled === false) {
    return null;
  }

  if (activeSlides.length === 0 && !showSideBanners) {
    return null;
  }

  const goPrev = () => setCurrentSlideIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  const goNext = () => setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);

  // Mobile swipe support
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current == null || activeSlides.length <= 1) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX == null) return;
    const delta = touchStartX.current - endX;
    if (Math.abs(delta) > 42) {
      if (delta > 0) goNext();
      else goPrev();
    }
    touchStartX.current = null;
  };

  // Action Dispatcher for CTAs
  const handleActionClick = (e, actionType, targetValue) => {
    if (actionType === 'product') {
      e.preventDefault();
      const matched = (products || []).find(
        p => p.id === targetValue || String(p.id) === String(targetValue) || p.name.toLowerCase() === (targetValue || '').toLowerCase()
      );
      if (matched) {
        openQuickView(matched);
      } else {
        const catalogEl = document.getElementById('store-catalog');
        if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (actionType === 'category') {
      e.preventDefault();
      setCurrentCategory(targetValue || 'all');
      const catalogEl = document.getElementById('store-catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    } else if (actionType === 'catalog') {
      e.preventDefault();
      setCurrentCategory('all');
      const catalogEl = document.getElementById('store-catalog');
      if (catalogEl) catalogEl.scrollIntoView({ behavior: 'smooth' });
    } else if (actionType === 'link') {
      if (targetValue && (targetValue.startsWith('#') || targetValue.includes('custom-3d'))) {
        e.preventDefault();
        if (targetValue === '#custom-3d-print' || targetValue.includes('custom-3d')) {
          navigateToCustom3DPrint();
          return;
        }
        const targetEl = document.querySelector(targetValue);
        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  };

  const getVisualMeta = (slide) => {
    const titleStr = `${slide.title || ''} ${slide.titleHighlight || ''}`.toLowerCase();
    const rawType = slide.imageType || 'filament';
    const inferredType = (rawType === 'product' || titleStr.includes('printed product') || titleStr.includes('finished print'))
      ? 'product'
      : (rawType === 'custom' || titleStr.includes('custom 3d'))
        ? 'custom'
        : 'filament';

    if (slide.imageUrl) {
      return { src: slide.imageUrl };
    }

    return {
      src: SLIDE_STUDIO_IMAGES[inferredType] || SLIDE_STUDIO_IMAGES.filament
    };
  };

  const renderVisualGraphic = (slide) => {
    const { src } = getVisualMeta(slide);
    const accent = (!slide.badgeColor || slide.badgeColor === '#EA580C' || slide.badgeColor === '#F97316')
      ? 'var(--primary)'
      : slide.badgeColor;

    return (
      <div className="hero-visual-stage" style={{ '--stage-accent': accent }}>
        <div className="hero-visual-halo" />
        <div className="hero-3d-orbit-ring" aria-hidden="true" />
        <div className="hero-visual-frame">
          <img
            src={src}
            alt={slide.title || 'Creotex 3D Product Showcase'}
            className="hero-visual-photo"
            onError={(e) => {
              e.currentTarget.src = '/filaments/spool_pla_blue.jpg';
            }}
          />
          <div className="hero-3d-scanline" aria-hidden="true" />
          <span className="hero-3d-corner tl" aria-hidden="true" />
          <span className="hero-3d-corner tr" aria-hidden="true" />
          <span className="hero-3d-corner bl" aria-hidden="true" />
          <span className="hero-3d-corner br" aria-hidden="true" />
        </div>
      </div>
    );
  };

  return (
    <section className="hero-section" id="hero-slider-section">
      <div className="container hero-container-with-ads">
        <HeroSideAdSlot position="left" />
        <div className={`hero-grid ${!showSideBanners ? 'hero-grid-full' : ''}`} style={!showSideBanners ? { gridTemplateColumns: '1fr' } : {}}>
          {/* Main Slider */}
          {activeSlides.length > 0 && (
            <div
              className="hero-slider-box"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {activeSlides.map((slide, idx) => {
                const isActive = idx === currentSlideIndex;
                const HeadingTag = isActive ? 'h1' : 'h2';

                return (
                  <div
                    key={slide.id || idx}
                    className={`hero-slide ${isActive ? 'active' : ''}`}
                    aria-hidden={!isActive}
                  >
                    <div className="hero-slide-content">
                      <HeadingTag className="hero-title">
                        {slide.title}{' '}
                        {slide.titleHighlight && (
                          <span>{slide.titleHighlight}</span>
                        )}
                      </HeadingTag>

                      {slide.description && (
                        <p className="hero-description">{slide.description}</p>
                      )}

                      {/* Motorsport / Engineering Telemetry Spec Chips */}
                      <div className="hero-telemetry-row">
                        <div className="hero-telemetry-chip">
                          <span className="hero-telemetry-icon" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M12 14l4-4" />
                              <path d="M3.34 19a10 10 0 1 1 17.32 0" />
                            </svg>
                          </span>
                          <div>
                            <div className="hero-telemetry-val mono">600 mm/s</div>
                            <div className="hero-telemetry-sub">Max Print Speed</div>
                          </div>
                        </div>
                        <div className="hero-telemetry-chip">
                          <span className="hero-telemetry-icon" aria-hidden="true">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                              <polygon points="12 2 2 7 12 12 22 7 12 2" />
                              <polyline points="2 17 12 22 22 17" />
                              <polyline points="2 12 12 17 22 12" />
                            </svg>
                          </span>
                          <div>
                            <div className="hero-telemetry-val mono">±0.02mm</div>
                            <div className="hero-telemetry-sub">CF &amp; Polymer Matrix</div>
                          </div>
                        </div>
                      </div>

                      <div className="hero-actions">
                        {slide.primaryBtnText && (
                          <a
                            href={slide.primaryBtnTarget || '#store-catalog'}
                            className="hero-btn-primary"
                            onClick={(e) => handleActionClick(e, slide.primaryBtnAction || 'catalog', slide.primaryBtnTarget)}
                          >
                            {slide.primaryBtnText}
                          </a>
                        )}

                        {slide.secondaryBtnText && (
                          <a
                            href={slide.secondaryBtnTarget || '#robot-builder'}
                            className="hero-btn-secondary"
                            onClick={(e) => handleActionClick(e, slide.secondaryBtnAction || 'link', slide.secondaryBtnTarget)}
                          >
                            {slide.secondaryBtnText}
                          </a>
                        )}
                      </div>

                      {/* Trust Badge Strip */}
                      <div className="hero-trust-strip">
                        <span className="hero-trust-pill">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                          Free Ship ₹999+
                        </span>
                        <span className="hero-trust-pill">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                          24H Dispatch
                        </span>
                        <span className="hero-trust-pill">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                          ±0.02mm Precision
                        </span>
                        <span className="hero-trust-pill">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                          COD Available
                        </span>
                      </div>
                    </div>

                    <div className="hero-visual-box">
                      {renderVisualGraphic(slide)}
                    </div>
                  </div>
                );
              })}

              {/* Slider Dots */}
              {activeSlides.length > 1 && (
                <div className="hero-slider-dots" role="tablist" aria-label="Hero slides">
                  {activeSlides.map((slide, idx) => (
                    <button
                      key={slide.id || idx}
                      type="button"
                      className={`slider-dot ${idx === currentSlideIndex ? 'active' : ''}`}
                      onClick={() => setCurrentSlideIndex(idx)}
                      aria-label={`Go to slide ${idx + 1}`}
                      aria-selected={idx === currentSlideIndex}
                    />
                  ))}
                </div>
              )}

              {/* Prev / Next Arrow Buttons */}
              {activeSlides.length > 1 && (
                <>
                  <button type="button" className="hero-arrow-btn hero-arrow-prev" onClick={goPrev} aria-label="Previous slide">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
                  </button>
                  <button type="button" className="hero-arrow-btn hero-arrow-next" onClick={goNext} aria-label="Next slide">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                  </button>
                </>
              )}
            </div>
          )}

          {/* Side Promo Cards */}
          {showSideBanners && (
            <div className="hero-side-cards">
              {activeSideBanners.map((banner, idx) => {
                const accentClass = banner.accentClass || (idx % 2 === 0 ? 'card-accent-1' : 'card-accent-2');
                const badgeColor = (!banner.badgeColor || banner.badgeColor === '#EA580C' || banner.badgeColor === '#F97316')
                  ? 'var(--primary)'
                  : banner.badgeColor;

                return (
                  <div key={banner.id || idx} className={`promo-card ${accentClass}`}>
                    <div className="promo-card-body">
                      {banner.badge && (
                        <span
                          className="promo-card-tag"
                          style={banner.badgeColor ? { color: badgeColor } : {}}
                        >
                          {banner.badge}
                        </span>
                      )}
                      <h3 className="promo-card-title">{banner.title}</h3>
                      {banner.description && (
                        <p className="promo-card-desc">{banner.description}</p>
                      )}
                    </div>
                    {banner.btnText && (
                      <a
                        href={banner.btnTarget || '#store-catalog'}
                        className="promo-card-link"
                        onClick={(e) => handleActionClick(e, banner.btnAction || 'category', banner.btnTarget)}
                      >
                        {banner.btnText}
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        <HeroSideAdSlot position="right" />
      </div>
    </section>
  );
};
