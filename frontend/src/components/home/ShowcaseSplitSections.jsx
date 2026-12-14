import React from 'react';

export const ShowcaseSplitSections = () => {
  return (
    <section className="showcase-split-section" aria-label="3D Filament and Custom 3D Print Showcases">
      <div className="container showcase-split-stack">
        {/* Showcase 1: Filament Image Left + Title & Short Text Right */}
        <div className="showcase-split-card">
          <div className="showcase-media-col">
            <div className="showcase-3d-frame">
              <img
                src="/filaments/spool_abs_red.jpg"
                alt="Creotex 1.75mm Precision 3D Filament Spool"
                className="showcase-3d-img"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/filaments/spool_petg_cf.jpg';
                }}
              />
            </div>
          </div>

          <div className="showcase-text-col">
            <h3 className="showcase-title">
              Precision 3D Filaments <span>Built for High Speed</span>
            </h3>
            <p className="showcase-desc">
              Laser-checked 1.75mm virgin polymers engineered for smooth high-speed extrusion, tangle-free spooling, and crisp surface finish.
            </p>
          </div>
        </div>

        {/* Showcase 2: Title & Short Text Left + Custom 3D Printed Model Image Right */}
        <div className="showcase-split-card showcase-split-reverse">
          <div className="showcase-media-col">
            <div className="showcase-3d-frame">
              <img
                src="/filaments/dragon_model_black.jpg"
                alt="Custom 3D Printed Model"
                className="showcase-3d-img"
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  e.currentTarget.src = '/filaments/spool_black_dragon.jpg';
                }}
              />
            </div>
          </div>

          <div className="showcase-text-col">
            <h3 className="showcase-title">
              Custom 3D Printed Models <span>&amp; Precision Parts</span>
            </h3>
            <p className="showcase-desc">
              Clean layer precision and durable engineering polymers crafted for functional prototypes, custom brackets, and intricate 3D models.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ShowcaseSplitSections;
