import React, { useState } from 'react';
import { ArrowRight, X, Mail, CheckCircle2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { CreotexCubeMark } from './Header';

const POLICY_CONTENT = {
  shipping: {
    title: 'Shipping & Return Policy',
    body: [
      'Free express shipping across India on all orders above ₹999. Standard pan-India delivery takes 2–5 business days with live courier tracking.',
      '7-Day Replacement Guarantee: Any spool with tolerance deviation or 3D printed part damaged in transit is eligible for an immediate free replacement or refund.'
    ]
  },
  support: {
    title: 'Customer Support',
    body: [
      'Our 3D printing engineers assist with slicer profiles, nozzle temperatures, and CAD printability reviews.',
      'Reach us Monday–Saturday, 9:30 AM – 7:30 PM IST at admin@creotex.in or +91 80 4912 8800.'
    ]
  },
  privacy: {
    title: 'Privacy Policy',
    body: [
      'Uploaded CAD files (.STL, .STEP, .3MF, .OBJ) are encrypted and used exclusively for slicing quotations and manufacturing your parts.',
      'Customer account credentials, shipping addresses, and order records are protected under strict access controls and never sold to third parties.'
    ]
  },
  terms: {
    title: 'Terms & Conditions',
    body: [
      'All filament weights (1 kg / 3 kg) exclude spool tare weight and meet ±0.02mm diameter accuracy checks.',
      'Custom 3D print quotes lock material allocation and farm queue slot upon order confirmation.'
    ]
  }
};

export const Footer = () => {
  const {
    setCurrentCategory,
    navigateToHome,
    navigateToFilaments,
    navigateToCustom3DPrint,
    openTrackOrderModal,
    currentView,
    storeSettings
  } = useCart();

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState(''); // '' | 'subscribed' | 'invalid'
  const [activePolicyKey, setActivePolicyKey] = useState(null);

  const handleCatalogNav = (catId) => {
    if (currentView !== 'storefront') {
      navigateToHome();
      setTimeout(() => {
        setCurrentCategory(catId);
        document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
      }, 140);
      return;
    }
    setCurrentCategory(catId);
    document.getElementById('section-3d-print-products')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterStatus('invalid');
      return;
    }
    try {
      const existing = JSON.parse(localStorage.getItem('creotex_newsletter_emails') || '[]');
      const next = Array.from(new Set([...(Array.isArray(existing) ? existing : []), trimmed]));
      localStorage.setItem('creotex_newsletter_emails', JSON.stringify(next));
    } catch {}
    setNewsletterStatus('subscribed');
    setNewsletterEmail('');
  };

  const activePolicy = activePolicyKey ? POLICY_CONTENT[activePolicyKey] : null;

  return (
    <>
      <footer className="site-footer">
        <div className="container">
          <div className="footer-top-grid">
            {/* Brand + Social Column */}
            <div className="footer-brand">
              <a
                href="/"
                className="brand-logo"
                onClick={(e) => {
                  e.preventDefault();
                  navigateToHome();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <div className="logo-icon-box">
                  <CreotexCubeMark size={22} />
                </div>
                <div className="logo-text-box">
                  <span className="brand-title">CREOTEX<span>3D</span></span>
                  <span className="brand-tagline">Build • Print • Innovate</span>
                </div>
              </a>
              <p>
                Your trusted partner for precision 1.75mm 3D printing filaments, ready-to-ship 3D prints, printers, accessories, and custom CAD manufacturing.
              </p>
              <div className="social-links">
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="YouTube" title="YouTube">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
                    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="currentColor"></polygon>
                  </svg>
                </a>
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="Facebook" title="Facebook">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"></path>
                  </svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="Instagram" title="Instagram">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                </a>
                <a href="https://wa.me" target="_blank" rel="noopener noreferrer" className="social-btn" aria-label="WhatsApp" title="WhatsApp">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.77 13.99c-.24.68-1.4 1.3-1.95 1.38-.51.07-1.16.1-1.87-.12-.43-.14-.98-.32-1.69-.62-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.18-.31.4-.44.54-.15.15-.3.31-.13.61.17.3.77 1.27 1.66 2.06 1.14 1.02 2.1 1.33 2.4 1.48.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.49.22.56.35.07.13.07.75-.17 1.43z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div className="footer-col">
              <h5>Products</h5>
              <ul className="footer-links-list">
                <li>
                  <a href="#filaments" onClick={(e) => { e.preventDefault(); navigateToFilaments('PLA'); }}>
                    3D Filament Spools
                  </a>
                </li>
                <li>
                  <a href="#section-3d-print-products" onClick={(e) => { e.preventDefault(); handleCatalogNav('3d-products'); }}>
                    Ready-to-Ship 3D Prints
                  </a>
                </li>
                <li>
                  <a href="#section-3d-print-products" onClick={(e) => { e.preventDefault(); handleCatalogNav('all'); }}>
                    3D Printers &amp; Accessories
                  </a>
                </li>
                <li>
                  <a href="/custom-3d-print" onClick={(e) => { e.preventDefault(); navigateToCustom3DPrint(); }}>
                    Custom 3D Printing
                  </a>
                </li>
              </ul>
            </div>

            {/* Customer Support & Policies */}
            <div className="footer-col">
              <h5>Support</h5>
              <ul className="footer-links-list">
                <li>
                  <a href="#track-order" onClick={(e) => { e.preventDefault(); openTrackOrderModal(); }}>
                    Track Order
                  </a>
                </li>
                <li>
                  <a href="#shipping-policy" onClick={(e) => { e.preventDefault(); setActivePolicyKey('shipping'); }}>
                    Shipping &amp; Returns
                  </a>
                </li>
                <li>
                  <a href="#support" onClick={(e) => { e.preventDefault(); setActivePolicyKey('support'); }}>
                    Customer Support
                  </a>
                </li>
                <li>
                  <a href={`mailto:${storeSettings?.contactEmail || 'admin@creotex.in'}`}>
                    {storeSettings?.contactEmail || 'admin@creotex.in'}
                  </a>
                </li>
              </ul>
            </div>

            {/* Newsletter Column */}
            <div className="footer-col footer-newsletter-col">
              <h5>Newsletter</h5>
              <p className="footer-newsletter-desc">
                Get updates on new filament shades, restocks, and special offers.
              </p>
              <form className="footer-newsletter-form" onSubmit={handleNewsletterSubmit} noValidate>
                <input
                  type="email"
                  className="footer-newsletter-input"
                  placeholder="Your Email"
                  aria-label="Email address for newsletter"
                  value={newsletterEmail}
                  onChange={(e) => {
                    setNewsletterEmail(e.target.value);
                    if (newsletterStatus) setNewsletterStatus('');
                  }}
                />
                <button
                  type="submit"
                  className="footer-newsletter-btn"
                  aria-label="Subscribe to newsletter"
                >
                  <ArrowRight size={17} strokeWidth={2.3} />
                </button>
              </form>
              {newsletterStatus === 'subscribed' && (
                <div className="footer-newsletter-msg success">
                  <CheckCircle2 size={14} />
                  <span>Subscribed for Creotex 3D updates!</span>
                </div>
              )}
              {newsletterStatus === 'invalid' && (
                <div className="footer-newsletter-msg error">
                  <Mail size={14} />
                  <span>Please enter a valid email address.</span>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="footer-bottom">
            <div className="footer-copyright">
              © 2026 Creotex 3D. All Rights Reserved.
            </div>
            <div className="footer-legal-links">
              <button type="button" onClick={() => setActivePolicyKey('privacy')}>Privacy Policy</button>
              <span>|</span>
              <button type="button" onClick={() => setActivePolicyKey('terms')}>Terms &amp; Conditions</button>
            </div>
          </div>
        </div>
      </footer>

      {/* Policy / Support Info Modal */}
      {activePolicy && (
        <div
          className="modal-backdrop active"
          onClick={() => setActivePolicyKey(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activePolicy.title}
        >
          <div className="modal-card footer-policy-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close-btn"
              aria-label="Close policy dialog"
              onClick={() => setActivePolicyKey(null)}
            >
              <X size={18} />
            </button>
            <h3 style={{ marginBottom: '12px' }}>{activePolicy.title}</h3>
            {activePolicy.body.map((paragraph, i) => (
              <p key={i} style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '10px' }}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default Footer;
