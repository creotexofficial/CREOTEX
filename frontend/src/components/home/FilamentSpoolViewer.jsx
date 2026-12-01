import React, { useState, useEffect } from 'react';
import { Disc, Package } from 'lucide-react';

/**
 * FilamentSpoolViewer
 * NuMakers-style left column with interactive 3D Spool + Dragon Model visualizer
 * and 5 thumbnail previews. Supports dynamic real-time color switching,
 * custom admin-uploaded images, and refill spool mode.
 */
export const FilamentSpoolViewer = ({
  activeColor = { name: "Pitch Black", hex: "#111111", image: "/filaments/spool_black_dragon.jpg" },
  selectedType = "Filament with Spool",
  selectedWeight = "1 kg",
  materialName = "PLA+ Filament"
}) => {
  const [activeThumb, setActiveThumb] = useState(0);
  const touchStartXRef = React.useRef(null);

  // Extract all photos attached to the active color variant
  const colorImages = Array.isArray(activeColor?.images) && activeColor.images.length > 0
    ? activeColor.images.filter(Boolean)
    : (activeColor?.image ? [activeColor.image] : []);

  // Automatically reset to main view #1 when color changes so active color's cover image is visible
  useEffect(() => {
    setActiveThumb(0);
  }, [activeColor?.name, activeColor?.image, colorImages.length]);

  // Construct dynamic gallery thumbnails strictly from photos of active color that were actually added
  const thumbnails = [];
  if (colorImages.length > 0) {
    colorImages.forEach((imgUrl, idx) => {
      thumbnails.push({
        id: idx,
        label: idx === 0 ? `${activeColor?.name || 'Spool'} (Main #1)` : `${activeColor?.name || 'Spool'} (Photo #${idx + 1})`,
        getImage: () => imgUrl,
        isDynamic: false,
        isColorPhoto: true,
        photoNum: idx + 1
      });
    });
  } else {
    thumbnails.push({
      id: 0,
      label: `${activeColor?.name || 'Spool'} (Smart Tint)`,
      getImage: () => "/filaments/spool_white_dragon.jpg",
      isDynamic: true,
      isColorPhoto: false,
      photoNum: 1
    });
  }

  // Determine main image to display
  const getMainImage = () => {
    const currentThumb = thumbnails[activeThumb] || thumbnails[0];
    if (currentThumb) {
      return {
        url: currentThumb.getImage() || "/filaments/spool_white_dragon.jpg",
        isTinted: currentThumb.isDynamic
      };
    }

    return { url: "/filaments/spool_white_dragon.jpg", isTinted: true };
  };

  const currentMain = getMainImage();

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length > 0) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || thumbnails.length <= 1) return;
    const endX = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : touchStartXRef.current;
    const diff = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(diff) < 36) return;
    if (diff < 0) {
      setActiveThumb((prev) => (prev + 1) % thumbnails.length);
    } else {
      setActiveThumb((prev) => (prev - 1 + thumbnails.length) % thumbnails.length);
    }
  };

  return (
    <div className="filament-spool-viewer" style={{
          maxWidth: '560px',
          margin: '0 auto',
          background: 'rgba(255,255,255,0.25)',
          borderRadius: '12px',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
          padding: '16px',
          width: '100%'
        }}>
      {/* 1. Main Viewport (Touch-Swipeable on Mobile) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          background: 'linear-gradient(145deg, #FFFFFF, #F1F5F9)',
          borderRadius: '16px',
          border: '1px solid rgba(0, 0, 0, 0.08)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.06)',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.3s ease',
          touchAction: 'pan-y'
        }}
      >
        {/* Quality Badges */}
        <div
          className="filament-spool-top-badges-left"
          style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            zIndex: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}
        >
          <span
            style={{
              background: 'rgba(15, 23, 42, 0.85)',
              color: '#FFFFFF',
              backdropFilter: 'blur(8px)',
              padding: '4px 10px',
              borderRadius: '6px',
              fontSize: '11px',
              fontWeight: '700',
              letterSpacing: '0.5px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
          >
            {selectedType === "Refill" ? (
              <>
                <Package size={13} color="#38BDF8" />
                <span>REFILL PACK</span>
              </>
            ) : (
              <>
                <Disc size={13} color="#F97316" />
                <span>1.75mm SPOOL</span>
              </>
            )}
          </span>
          <span
            style={{
              background: 'rgba(234, 88, 12, 0.9)',
              color: '#FFFFFF',
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '10px',
              fontWeight: '800'
            }}
          >
            {selectedWeight}
          </span>
        </div>

        {/* Color Badge */}
        <div
          className="filament-spool-top-badges-right"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(255, 255, 255, 0.9)',
            border: '1px solid rgba(0,0,0,0.1)',
            padding: '4px 10px',
            borderRadius: '20px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
          }}
        >
          <span
            style={{
              width: '12px',
              height: '12px',
              borderRadius: '50%',
              background: activeColor?.hex || '#111111',
              border: '1px solid rgba(0,0,0,0.2)',
              display: 'inline-block'
            }}
          />
          <span style={{ fontSize: '11px', fontWeight: '700', color: '#1E293B' }}>
            {activeColor?.name || 'Default'}
          </span>
        </div>

        {/* Image Container with Dynamic Color Tinting */}
        <div
          className="filament-main-viewport-padding"
          style={{
            position: 'relative',
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px'
          }}
        >
          <img
            key={currentMain.url + (currentMain.isTinted ? activeColor?.hex : '')}
            src={currentMain.url}
            alt={`${materialName} - ${activeColor?.name}`}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
              display: 'block',
              transition: 'transform 0.4s ease, opacity 0.3s ease',
              filter: currentMain.isTinted ? 'contrast(1.05)' : 'none'
            }}
          />

          {/* Dynamic Color Multiplier Overlay for colors without direct photos */}
          {currentMain.isTinted && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundColor: activeColor?.hex || '#111111',
                mixBlendMode: 'multiply',
                opacity: 0.85,
                pointerEvents: 'none',
                maskImage: `radial-gradient(circle at center, black 65%, transparent 95%)`,
                WebkitMaskImage: `radial-gradient(circle at center, black 65%, transparent 95%)`
              }}
            />
          )}
        </div>
      </div>

      {/* Mobile Swipe Dot Indicators */}
      {thumbnails.length > 1 && (
        <div className="filament-gallery-dots" aria-label="Gallery slide indicators">
          {thumbnails.map((thumb) => (
            <button
              key={`dot-${thumb.id}`}
              type="button"
              onClick={() => setActiveThumb(thumb.id)}
              className={`filament-gallery-dot ${activeThumb === thumb.id ? 'active' : ''}`}
              aria-label={`View photo ${thumb.id + 1}`}
            />
          ))}
        </div>
      )}

      {/* 2. Color Photos Gallery Row (Shows exactly as many thumbnails as images added for this color) */}
      {thumbnails.length > 0 && (
        <div
          className="filament-thumbs-gallery"
          style={{
            display: 'flex',
            gap: '10px',
            marginTop: '16px',
            overflowX: 'auto',
            paddingBottom: '4px',
            alignItems: 'center'
          }}
        >
          {thumbnails.map((thumb) => {
            const isSelected = activeThumb === thumb.id;
            const thumbImg = thumb.getImage();

            return (
              <button
                key={thumb.id + (thumbImg || '')}
                type="button"
                onClick={() => setActiveThumb(thumb.id)}
                style={{
                  width: '68px',
                  height: '68px',
                  flexShrink: 0,
                  background: '#FFFFFF',
                  border: isSelected ? '2.5px solid #0066CC' : '1.5px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '4px',
                  cursor: 'pointer',
                  aspectRatio: '1 / 1',
                  overflow: 'hidden',
                  position: 'relative',
                  boxShadow: isSelected ? '0 0 0 3px rgba(0, 102, 204, 0.25)' : 'none',
                  transition: 'all 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title={thumb.label}
              >
              <img
                src={thumbImg}
                alt={thumb.label}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  borderRadius: '6px',
                  opacity: isSelected ? 1 : 0.85,
                  transition: 'opacity 0.2s ease'
                }}
              />
              {/* Photo position indicator tag (#1, #2, #3) */}
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  left: '2px',
                  background: isSelected ? '#0066CC' : 'rgba(15, 23, 42, 0.75)',
                  color: '#FFFFFF',
                  fontSize: '9px',
                  fontWeight: '800',
                  padding: '1px 5px',
                  borderRadius: '4px',
                  lineHeight: '1.2'
                }}
              >
                #{thumb.photoNum || (thumb.id + 1)}
              </span>
            </button>
          );
        })}
        </div>
      )}
    </div>
  );
};
