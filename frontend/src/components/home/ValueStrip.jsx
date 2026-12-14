import React from 'react';

export const ValueStrip = () => {
  return (
    <section className="features-strip-section">
      <div className="container">
        <div className="features-grid">
          <div className="feature-item">
            <div className="feature-icon-box">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9"></circle>
                <line x1="12" y1="3" x2="12" y2="7"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
                <line x1="3" y1="12" x2="7" y2="12"></line>
                <line x1="17" y1="12" x2="21" y2="12"></line>
              </svg>
            </div>
            <div className="feature-info">
              <h5>±0.02mm Tolerance</h5>
              <p>Laser-verified filament diameter precision</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon-box">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 14l4-4"></path>
                <path d="M3.34 19a10 10 0 1 1 17.32 0"></path>
              </svg>
            </div>
            <div className="feature-info">
              <h5>600 mm/s High-Flow</h5>
              <p>Engineered for Bambu Lab &amp; Voron farms</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon-box">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="1" y="3" width="15" height="13"></rect>
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                <circle cx="18.5" cy="18.5" r="2.5"></circle>
              </svg>
            </div>
            <div className="feature-info">
              <h5>Pan-India Dispatch</h5>
              <p>Free express shipping above ₹999</p>
            </div>
          </div>

          <div className="feature-item">
            <div className="feature-icon-box">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
            </div>
            <div className="feature-info">
              <h5>Motorsport Grade QC</h5>
              <p>Vacuum-sealed spools &amp; rigid CF matrices</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
