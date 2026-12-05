import React, { useState, useEffect, useMemo } from 'react';

/**
 * FilamentSpoolViewer
 * Clean single-frame gallery viewer with available color spool thumbnails below the main image.
 */
export const FilamentSpoolViewer = ({
  activeColor = { name: "Pitch Black", hex: "#111111", image: "/filaments/spool_black_dragon.jpg" },
  availableColors = [],
  onSelectColor,
  materialName = "PLA+ Filament"
}) => {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const touchStartXRef = React.useRef(null);

  // Active color's own uploaded photos (supports multi-photo per color + fallback smart-tint when empty)
  const activeColorImgs = useMemo(() => {
    if (Array.isArray(activeColor?.images) && activeColor.images.length > 0) {
      return activeColor.images.filter(Boolean);
    }
    return activeColor?.image ? [activeColor.image] : [];
  }, [activeColor]);

  // Reset sub-photo index whenever selected color changes
  useEffect(() => {
    setSelectedPhotoIdx(0);
  }, [activeColor?.name, activeColor?.image]);

  // Stable 5-thumbnail row: shows 5 available color images (ensuring active color is visible)
  const thumbnails = useMemo(() => {
    const MAX_THUMBS = 5;
    const uniqueList = [];
    const seenUrls = new Set();
    const sourceColors = Array.isArray(availableColors) && availableColors.length > 0
      ? availableColors
      : (activeColor ? [activeColor] : []);

    // Collect distinct-image color entries first
    sourceColors.forEach((col, idx) => {
      if (!col) return;
      const colImgs = Array.isArray(col.images) && col.images.length > 0
        ? col.images.filter(Boolean)
        : (col.image ? [col.image] : []);
      if (colImgs.length === 0) return;

      colImgs.forEach((imgUrl, photoIdx) => {
        if (photoIdx > 0 && activeColor?.name !== col.name) return;
        if (seenUrls.has(imgUrl)) return;
        seenUrls.add(imgUrl);
        uniqueList.push({
          id: `${col.name || idx}-${photoIdx}`,
          label: col.name || `Color ${idx + 1}`,
          url: imgUrl,
          photoIdx,
          colorObj: col
        });
      });
    });

    const selectedFive = uniqueList.slice(0, MAX_THUMBS);

    // If active color has a direct image not yet inside the 5 slots, place it in the 5th slot
    if (activeColorImgs.length > 0) {
      const currentUrl = activeColorImgs[selectedPhotoIdx] || activeColorImgs[0];
      const alreadyShown = selectedFive.some(
        (t) => t.colorObj?.name === activeColor?.name || t.url === currentUrl
      );
      if (!alreadyShown && selectedFive.length === MAX_THUMBS) {
        selectedFive[MAX_THUMBS - 1] = {
          id: `${activeColor?.name || 'active'}-${selectedPhotoIdx}`,
          label: activeColor?.name || 'Selected Color',
          url: currentUrl,
          photoIdx: selectedPhotoIdx,
          colorObj: activeColor
        };
      }
    }

    return selectedFive;
  }, [availableColors, activeColor, activeColorImgs, selectedPhotoIdx]);

  const activeMainUrl = activeColorImgs.length > 0
    ? (activeColorImgs[selectedPhotoIdx] || activeColorImgs[0])
    : '/filaments/spool_white_dragon.jpg';
  const isTinted = activeColorImgs.length === 0;

  const activeThumbIndex = thumbnails.findIndex(
    (t) => (t.colorObj?.name === activeColor?.name && t.photoIdx === selectedPhotoIdx) || t.url === activeMainUrl
  );

  const handleSelectThumb = (thumb) => {
    setSelectedPhotoIdx(thumb.photoIdx || 0);
    if (thumb.colorObj && onSelectColor && thumb.colorObj.name !== activeColor?.name) {
      onSelectColor(thumb.colorObj);
    }
  };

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
    const baseIdx = activeThumbIndex >= 0 ? activeThumbIndex : 0;
    const nextIdx = diff < 0
      ? (baseIdx + 1) % thumbnails.length
      : (baseIdx - 1 + thumbnails.length) % thumbnails.length;
    handleSelectThumb(thumbnails[nextIdx]);
  };

  return (
    <div
      className="filament-spool-viewer"
      style={{
        maxWidth: '560px',
        margin: '0 auto',
        width: '100%'
      }}
    >
      {/* 1. Clean Single-Frame Main Viewport (Touch-Swipeable on Mobile) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          background: '#F4F4F6',
          borderRadius: '16px',
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
          touchAction: 'pan-y'
        }}
      >
        <img
          key={activeMainUrl + (isTinted ? activeColor?.hex : '')}
          src={activeMainUrl}
          alt={`${materialName} - ${activeColor?.name}`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'transform 0.35s ease, opacity 0.25s ease',
            filter: isTinted ? 'contrast(1.05)' : 'none'
          }}
        />

        {/* Dynamic Color Multiplier Overlay for colors without direct photos */}
        {isTinted && (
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

      {/* Mobile Swipe Dot Indicators */}
      {thumbnails.length > 1 && (
        <div className="filament-gallery-dots" aria-label="Gallery slide indicators">
          {thumbnails.map((thumb, idx) => (
            <button
              key={`dot-${thumb.id}`}
              type="button"
              onClick={() => handleSelectThumb(thumb)}
              className={`filament-gallery-dot ${idx === activeThumbIndex ? 'active' : ''}`}
              aria-label={`View ${thumb.label}`}
            />
          ))}
        </div>
      )}

      {/* 2. Clean 5-Image Available Color Thumbnails Grid */}
      {thumbnails.length > 0 && (
        <div
          className="filament-thumbs-gallery"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: '10px',
            marginTop: '14px',
            alignItems: 'center'
          }}
        >
          {thumbnails.map((thumb, idx) => {
            const isSelected = idx === activeThumbIndex;

            return (
              <button
                key={thumb.id}
                type="button"
                onClick={() => handleSelectThumb(thumb)}
                style={{
                  width: '100%',
                  background: '#F4F4F6',
                  border: isSelected ? '2px solid #0066CC' : '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: 0,
                  cursor: 'pointer',
                  aspectRatio: '1 / 1',
                  overflow: 'hidden',
                  position: 'relative',
                  transition: 'border-color 0.2s ease, opacity 0.2s ease',
                  display: 'block'
                }}
                title={thumb.label}
                aria-label={thumb.label}
              >
                <img
                  src={thumb.url}
                  alt={thumb.label}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    display: 'block',
                    opacity: isSelected ? 1 : 0.85,
                    transition: 'opacity 0.2s ease'
                  }}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
