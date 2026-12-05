import React from 'react';
import { useCart } from '../../context/CartContext';

// Native SVG vector icons for guaranteed bundler compatibility & crisp styling
const FacebookIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
  </svg>
);

const InstagramIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
  </svg>
);

const YoutubeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor"></polygon>
  </svg>
);

const WhatsappIcon = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 13.99c-.24.68-1.4 1.3-1.95 1.38-.51.07-1.16.1-1.87-.12-.43-.14-.98-.32-1.69-.62-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.18-.31.4-.44.54-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.33 2.4 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.49.22.56.35.07.13.07.75-.17 1.43z" />
  </svg>
);

const ChevronRightIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="footer-link-chevron">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

export const Footer = () => {
  const { setCurrentCategory, showToast, navigateToCustom3DPrint } = useCart();

  const handleCategoryNav = (catId) => {
    setCurrentCategory(catId);
    const catalogEl = document.getElementById("store-catalog");
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top-grid">
          {/* Brand Info */}
          <div className="footer-brand">
            <a href="#" className="brand-logo">
              <div className="logo-icon-box">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                  <polyline points="2 17 12 22 22 17"></polyline>
                  <polyline points="2 12 12 17 22 12"></polyline>
                </svg>
              </div>
              <div className="logo-text-box">
                <span className="brand-title">CREOTEX<span>SHOP</span></span>
                <span className="brand-tagline">3D Filaments, Prints &amp; Custom Studio</span>
              </div>
            </a>
            <p>
              India's dedicated 3D printing store for precision 1.75mm filaments, ready-to-ship 3D prints, and custom CAD printing.
            </p>
            <div className="social-links">
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="Facebook" title="Facebook">
                <FacebookIcon />
              </a>
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="Instagram" title="Instagram">
                <InstagramIcon />
              </a>
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="YouTube" title="YouTube">
                <YoutubeIcon />
              </a>
              <a href="https://wa.me" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="WhatsApp" title="WhatsApp">
                <WhatsappIcon />
              </a>
            </div>
          </div>

          {/* 3D Printing Links */}
          <div className="footer-col">
            <h5>3D Printing</h5>
            <ul className="footer-links-list">
              <li>
                <a href="#filament-hub-section">
                  <ChevronRightIcon />
                  3D Filament Spools
                </a>
              </li>
              <li>
                <a href="#section-3d-print-products" onClick={() => handleCategoryNav('3d-products')}>
                  <ChevronRightIcon />
                  3D Print Products
                </a>
              </li>
              <li>
                <a href="#custom-3d-print" onClick={(e) => { e.preventDefault(); navigateToCustom3DPrint(); }}>
                  <ChevronRightIcon />
                  Custom 3D Printing
                </a>
              </li>
              <li>
                <a href="#filament-hub-section">
                  <ChevronRightIcon />
                  Engineering &amp; Carbon Filaments
                </a>
              </li>
            </ul>
          </div>

          {/* Support Links */}
          <div className="footer-col">
            <h5>Support</h5>
            <ul className="footer-links-list">
              <li>
                <a href="#custom-3d-print" onClick={(e) => { e.preventDefault(); navigateToCustom3DPrint(); }}>
                  <ChevronRightIcon />
                  STL / STEP Uploader
                </a>
              </li>
              <li>
                <a href="#" onClick={(e) => { e.preventDefault(); showToast("Free express delivery on all orders above ₹999", "info"); }}>
                  <ChevronRightIcon />
                  Shipping &amp; Delivery
                </a>
              </li>
              <li>
                <a href="#" onClick={(e) => { e.preventDefault(); showToast("7-day replacement warranty on manufacturing defects", "info"); }}>
                  <ChevronRightIcon />
                  7-Day Replacement
                </a>
              </li>
              <li>
                <a href="#" onClick={(e) => { e.preventDefault(); showToast("Tracking dispatch updates via BlueDart/Delhivery", "info"); }}>
                  <ChevronRightIcon />
                  Track Order
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <div className="footer-copyright">
            © 2026 Creotex Shop
          </div>
        </div>
      </div>
    </footer>
  );
};
