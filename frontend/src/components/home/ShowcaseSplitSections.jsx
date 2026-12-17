import React from 'react';
import { ArrowRight, UploadCloud } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export const ShowcaseSplitSections = () => {
  const {
    heroSideBanners,
    heroSettings,
    setCurrentCategory,
    navigateToCustom3DPrint,
    navigateToFilaments
  } = useCart();

  const activePromos = React.useMemo(
    () => (heroSideBanners || []).filter((b) => b.active !== false).sort((a, b) => (a.order || 0) - (b.order || 0)),
    [heroSideBanners]
  );

  const handlePromoClick = (banner, e) => {
    e.preventDefault();
    const target = banner?.btnTarget || '';
    if (banner?.btnAction === 'link' && target.includes('custom-3d')) {
      navigateToCustom3DPrint();
      return;
    }
    if (target.includes('filament')) {
      navigateToFilaments('PLA');
      return;
    }
    setCurrentCategory('all');
    document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="showcase-split-section" aria-label="Ready-to-Ship 3D Prints and Custom 3D Printing Services">
      <div className="container showcase-split-stack">
        {/* Promotional Highlight 1: Ready-to-Ship 3D Printed Products */}
        <div className="showcase-split-card">
          <div className="showcase-media-col">
            <div className="showcase-3d-frame">
              <img
                src="/filaments/dragon_model_black.jpg"
                alt="Ready-to-Ship 3D Printed Products"
                className="showcase-3d-img"
                loading="eager"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/filaments/spool_abs_red.jpg';
                }}
              />
            </div>
          </div>

          <div className="showcase-text-col">
            <span className="showcase-kicker">READY TO SHIP</span>
            <h3 className="showcase-title">
              Ready-to-Ship <span>3D Printed Products</span>
            </h3>
            <p className="showcase-desc">
              Articulated collectibles, desk accessories, functional brackets, and robotics hardware printed on calibrated Bambu Lab farms for fast nationwide dispatch.
            </p>
            <button
              type="button"
              className="showcase-cta-btn"
              onClick={() => {
                setCurrentCategory('3d-products');
                document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <span>Shop 3D Printed Products</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Promotional Highlight 2: Custom 3D Printing Services & Upload Model CTA */}
        <div className="showcase-split-card showcase-split-reverse">
          <div className="showcase-media-col">
            <div className="showcase-3d-frame">
              <img
                src="/filaments/spool_petg_cf.jpg"
                alt="Custom 3D Printing Services Studio"
                className="showcase-3d-img"
                loading="eager"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/filaments/spool_black_dragon.jpg';
                }}
              />
            </div>
          </div>

          <div className="showcase-text-col">
            <span className="showcase-kicker">ON-DEMAND STUDIO</span>
            <h3 className="showcase-title">
              Custom 3D Printing <span>Services</span>
            </h3>
            <p className="showcase-desc">
              Upload your .STL, .STEP, or .3MF CAD model for instant automated pricing from ₹3.5/gram in PLA+, PETG-CF, ABS, TPU 95A, or SLA Resin.
            </p>
            <button
              type="button"
              className="showcase-cta-btn"
              onClick={() => navigateToCustom3DPrint()}
            >
              <UploadCloud size={16} />
              <span>Upload Your 3D Model</span>
            </button>
          </div>
        </div>

        {/* Admin-Configured Promotional Cards (if enabled in AdminHeroBanners) */}
        {heroSettings?.showSideBanners !== false && activePromos.length > 0 && (
          <div className="promo-banners-grid">
            {activePromos.map((banner, idx) => (
              <div key={banner.id || idx} className="promo-card">
                <div className="promo-card-body">
                  {banner.badge && <span className="promo-card-tag">{banner.badge}</span>}
                  <h4 className="promo-card-title">{banner.title}</h4>
                  {banner.description && <p className="promo-card-desc">{banner.description}</p>}
                </div>
                {banner.btnText && (
                  <a
                    href={banner.btnTarget || '#store-catalog'}
                    className="promo-card-link"
                    onClick={(e) => handlePromoClick(banner, e)}
                  >
                    <span>{banner.btnText.replace(/\s*→$/, '')}</span>
                    <ArrowRight size={14} />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ShowcaseSplitSections;
