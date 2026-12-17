import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext';

const HERO_STAGE_ARTWORK = {
  filamentDesktop: '/hero/hero-desktop-spools.jpg',
  filamentMobile: '/hero/hero-mobile-spool.jpg',
  printedProducts: '/hero/hero-3d-products.jpg',
  customPrinting: '/hero/hero-products-desktop-1.jpg'
};

const isFeaturedFilamentSlide = (slide) =>
  slide.id === 'slide-1' || (
    slide.title === 'Premium 3D Printer' && slide.titleHighlight === 'Filament Collection'
  );

export const HeroSlider = () => {
  const {
    heroSlides,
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

  // Keep index within bounds if active slides count changes
  useEffect(() => {
    if (activeSlides.length > 0 && currentSlideIndex >= activeSlides.length) {
      setCurrentSlideIndex(0);
    }
  }, [activeSlides.length, currentSlideIndex]);

  // Autoplay with hover pause
  useEffect(() => {
    if (isPaused || heroSettings?.autoplay === false || activeSlides.length <= 1 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const interval = heroSettings?.autoplayInterval || 5000;
    const timer = setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
    }, interval);

    return () => clearInterval(timer);
  }, [isPaused, heroSettings?.autoplay, heroSettings?.autoplayInterval, activeSlides.length]);

  if (heroSettings?.enabled === false || activeSlides.length === 0) {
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
        p => p.id === targetValue || String(p.id) === String(targetValue) || p.name?.toLowerCase() === (targetValue || '').toLowerCase()
      );
      if (matched) {
        openQuickView(matched);
      } else {
        document.getElementById('store-catalog')?.scrollIntoView({ behavior: 'smooth' });
      }
    } else if (actionType === 'category') {
      e.preventDefault();
      setCurrentCategory(targetValue || 'all');
      document.getElementById('store-catalog')?.scrollIntoView({ behavior: 'smooth' });
    } else if (actionType === 'catalog') {
      e.preventDefault();
      setCurrentCategory('all');
      document.getElementById('store-catalog')?.scrollIntoView({ behavior: 'smooth' });
    } else if (actionType === 'link') {
      if (targetValue && (targetValue.startsWith('#') || targetValue.includes('custom-3d'))) {
        e.preventDefault();
        if (targetValue === '#custom-3d-print' || targetValue.includes('custom-3d')) {
          navigateToCustom3DPrint();
          return;
        }
        document.querySelector(targetValue)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const getVisualSources = (slide, isFeatured) => {
    const titleStr = `${slide?.title || ''} ${slide?.titleHighlight || ''}`.toLowerCase();
    const rawType = slide?.imageType || 'filament';

    const isCustomPrintSlide =
      !isFeatured && (
        rawType === 'custom' ||
        slide?.id === 'slide-3' ||
        titleStr.includes('custom 3d') ||
        titleStr.includes('instant automated') ||
        titleStr.includes('custom printing')
      );

    if (isCustomPrintSlide) {
      return {
        desktop: HERO_STAGE_ARTWORK.customPrinting,
        mobile: HERO_STAGE_ARTWORK.customPrinting,
        type: 'custom'
      };
    }

    const isProductSlide =
      !isFeatured && (
        rawType === 'product' ||
        slide?.id === 'slide-2' ||
        titleStr.includes('printed product') ||
        titleStr.includes('manufactured')
      );

    if (isProductSlide) {
      return {
        desktop: HERO_STAGE_ARTWORK.printedProducts,
        mobile: HERO_STAGE_ARTWORK.printedProducts,
        type: 'product'
      };
    }

    const customUrl =
      slide?.imageUrl && slide.imageUrl !== '/hero/hero-custom-prints.jpg'
        ? slide.imageUrl
        : '';
    if (!isFeatured && customUrl) {
      return { desktop: customUrl, mobile: customUrl, type: 'custom' };
    }

    return {
      desktop: HERO_STAGE_ARTWORK.filamentDesktop,
      mobile: HERO_STAGE_ARTWORK.filamentMobile,
      type: 'filament'
    };
  };

  return (
    <section className="hero-section" id="hero-slider-section">
      <div className="container">
        <div
          className="hero-slider-box"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocus={() => setIsPaused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsPaused(false);
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {activeSlides.map((slide, idx) => {
            const isActive = idx === currentSlideIndex;
            const HeadingTag = isActive ? 'h1' : 'h2';
            const isFeatured = isFeaturedFilamentSlide(slide);
            const visuals = getVisualSources(slide, isFeatured);
            const titleHighlight = isFeatured ? 'Filament Collection' : slide.titleHighlight;
            const description = isFeatured ? 'Unleash Your Creativity with World-Class Quality' : slide.description;
            const desktopBtnLabel = isFeatured
              ? 'Shop Now'
              : String(slide.primaryBtnText || 'Shop Now').replace(/\s*→$/, '');
            const mobileBtnLabel = isFeatured
              ? 'Shop Now'
              : visuals.type === 'custom'
                ? 'Order Now'
                : 'Shop Now';

            return (
              <div
                key={slide.id || idx}
                className={`hero-slide${isFeatured ? ' hero-slide--featured' : ' hero-slide--showcase'}${isActive ? ' active' : ''}`}
                aria-hidden={!isActive}
              >
                {/* Full-bleed dark studio visual seamlessly faded behind left typography */}
                <div className="hero-bg-stage" aria-hidden="true">
                  <picture className={`hero-art hero-art--${visuals.type}`}>
                    <source media="(max-width: 768px)" srcSet={visuals.mobile} />
                    <img
                      src={visuals.desktop}
                      alt=""
                      className="hero-bg-img"
                      loading="eager"
                      fetchPriority={idx === 0 ? 'high' : 'auto'}
                      decoding="async"
                      onError={(e) => {
                        const source = e.currentTarget.parentElement.querySelector('source');
                        if (source?.hasAttribute('srcset')) source.removeAttribute('srcset');
                        const fallbackImg =
                          visuals.type === 'product'
                            ? HERO_STAGE_ARTWORK.printedProducts
                            : visuals.type === 'custom'
                              ? HERO_STAGE_ARTWORK.customPrinting
                              : HERO_STAGE_ARTWORK.filamentDesktop;
                        if (e.currentTarget.getAttribute('src') !== fallbackImg) {
                          e.currentTarget.src = fallbackImg;
                        }
                      }}
                    />
                  </picture>
                  <div className="hero-bg-scrim" />
                </div>

                <div className="hero-slide-content">
                  <HeadingTag className="hero-title">
                    {isFeatured ? 'Premium 3D Printer' : slide.title}
                    {titleHighlight && (
                      <>
                        {' '}
                        <span className="hero-title-accent">
                          {isFeatured ? (
                            <>Filament<span className="hero-title-collection"> Collection</span></>
                          ) : titleHighlight}
                        </span>
                      </>
                    )}
                  </HeadingTag>

                  {(description || slide.mobileDescription) && (
                    <p className="hero-description">
                      <span className="hero-desc-desktop">{description}</span>
                      <span className="hero-desc-mobile">{slide.mobileDescription || description}</span>
                    </p>
                  )}

                  <div className="hero-actions">
                    <a
                      href={slide.primaryBtnTarget || '#store-catalog'}
                      className="hero-btn-primary"
                      onClick={(e) => handleActionClick(e, slide.primaryBtnAction || 'catalog', slide.primaryBtnTarget || '#store-catalog')}
                    >
                      <span className="hero-btn-label-desktop">{desktopBtnLabel}</span>
                      <span className="hero-btn-label-mobile">{mobileBtnLabel}</span>
                      <ArrowRight size={16} strokeWidth={2.5} />
                    </a>
                  </div>
                </div>
              </div>
            );
          })}

          {activeSlides.length > 1 && (
            <div className="hero-slider-dots" role="group" aria-label="Hero slides">
              {activeSlides.map((slide, idx) => (
                <button
                  key={slide.id || idx}
                  type="button"
                  className={`slider-dot ${idx === currentSlideIndex ? 'active' : ''}`}
                  onClick={() => setCurrentSlideIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  aria-pressed={idx === currentSlideIndex}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default HeroSlider;
