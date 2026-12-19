import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { getValidColorImages, VectorSpoolSvg } from './FilamentSpoolFallback';

const MAX_THUMBS = 5;

const getColorKey = (col, fallbackIdx = 0) =>
  `${String(col?.name || fallbackIdx).trim()}::${String(col?.hex || '').trim()}`;

/**
 * FilamentSpoolViewer
 * Clean single-frame gallery viewer with a sliding 5-color thumbnail bar below.
 * Never renders deleted `/filaments/...` placeholder boxes; uses crisp colored 3D spool SVG when no photo is uploaded.
 */
export const FilamentSpoolViewer = ({
  activeColor = { name: "Pitch Black", hex: "#111111", image: "" },
  availableColors = [],
  onSelectColor,
  materialName = "PLA+ Filament"
}) => {
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [failedUrls, setFailedUrls] = useState(() => new Set());
  const [visibleKeys, setVisibleKeys] = useState([]);
  const touchStartXRef = React.useRef(null);

  const markUrlFailed = useCallback((url) => {
    if (!url) return;
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  // Active color's valid uploaded photos (filtered against deleted static paths & failed loads)
  const activeColorImgs = useMemo(
    () => getValidColorImages(activeColor, failedUrls),
    [activeColor, failedUrls]
  );

  // Reset sub-photo index whenever selected color changes
  useEffect(() => {
    setSelectedPhotoIdx(0);
  }, [activeColor?.name, activeColor?.hex, activeColor?.image, activeColor?.images?.[0]]);

  // Normalized list of colors for the active filament category
  const colorEntries = useMemo(() => {
    const source = Array.isArray(availableColors) && availableColors.length > 0
      ? availableColors
      : (activeColor ? [activeColor] : []);

    const seenKeys = new Set();
    const list = [];
    source.forEach((col, idx) => {
      if (!col || (!col.name && !col.hex)) return;
      const key = getColorKey(col, idx);
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      list.push({
        key,
        label: col.name || `Color ${idx + 1}`,
        hex: col.hex || '#64748B',
        imgs: getValidColorImages(col, failedUrls),
        colorObj: col
      });
    });
    return list;
  }, [availableColors, activeColor, failedUrls]);

  // Reset 5-slot window to the first 5 colors whenever switching material/category
  useEffect(() => {
    setVisibleKeys(colorEntries.slice(0, MAX_THUMBS).map((c) => c.key));
  }, [materialName]);

  // Keep visible 5-color collection initialized & slide newly selected colors in one by one
  useEffect(() => {
    if (colorEntries.length === 0) {
      setVisibleKeys([]);
      return;
    }

    const entryMap = new Map(colorEntries.map((c) => [c.key, c]));
    const activeKey = activeColor ? getColorKey(activeColor) : '';

    setVisibleKeys((prev) => {
      // Filter stale keys that no longer exist in this category
      let next = prev.filter((k) => entryMap.has(k));

      // Backfill from first 5 colors if uninitialized or fewer than MAX_THUMBS
      if (next.length === 0) {
        next = colorEntries.slice(0, MAX_THUMBS).map((c) => c.key);
      } else if (next.length < Math.min(MAX_THUMBS, colorEntries.length)) {
        for (const entry of colorEntries) {
          if (next.length >= MAX_THUMBS) break;
          if (!next.includes(entry.key)) next.push(entry.key);
        }
      }

      // If newly selected color is outside the current 5, shift oldest out and append new color
      if (activeKey && entryMap.has(activeKey) && !next.includes(activeKey)) {
        if (next.length >= MAX_THUMBS) {
          next = [...next.slice(1), activeKey];
        } else {
          next = [...next, activeKey];
        }
      }

      if (next.length === prev.length && next.every((k, i) => k === prev[i])) {
        return prev;
      }
      return next;
    });
  }, [colorEntries, activeColor]);

  // Resolve the up-to-5 thumbnail cards from visibleKeys
  const thumbnails = useMemo(() => {
    const entryMap = new Map(colorEntries.map((c) => [c.key, c]));
    const activeKey = activeColor ? getColorKey(activeColor) : '';
    return visibleKeys
      .map((k) => entryMap.get(k))
      .filter(Boolean)
      .slice(0, MAX_THUMBS)
      .map((entry) => {
        const isCurrent = entry.key === activeKey;
        const url = isCurrent && activeColorImgs.length > 0
          ? (activeColorImgs[selectedPhotoIdx] || activeColorImgs[0])
          : (entry.imgs[0] || '');
        return {
          id: entry.key,
          label: entry.label,
          hex: entry.hex,
          url,
          colorObj: entry.colorObj
        };
      });
  }, [visibleKeys, colorEntries, activeColor, activeColorImgs, selectedPhotoIdx]);

  const activeMainUrl = activeColorImgs.length > 0
    ? (activeColorImgs[selectedPhotoIdx] || activeColorImgs[0])
    : '';

  const activeKey = activeColor ? getColorKey(activeColor) : '';
  const activeThumbIndex = thumbnails.findIndex((t) => t.id === activeKey);

  const handleSelectThumb = (thumb) => {
    if (!thumb) return;
    if (thumb.id === activeKey && activeColorImgs.length > 1) {
      setSelectedPhotoIdx((prev) => (prev + 1) % activeColorImgs.length);
      return;
    }
    setSelectedPhotoIdx(0);
    if (thumb.colorObj && onSelectColor && thumb.id !== activeKey) {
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
        className="filament-spool-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1 / 1',
          background: 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #F8F5F6 100%)',
          borderRadius: '16px',
          border: '1px solid var(--glass-border)',
          overflow: 'hidden',
          touchAction: 'pan-y'
        }}
      >
        {activeMainUrl ? (
          <img
            key={activeMainUrl}
            src={activeMainUrl}
            alt={`${materialName} - ${activeColor?.name || 'Color'}`}
            onError={() => markUrlFailed(activeMainUrl)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              transition: 'transform 0.35s ease, opacity 0.25s ease'
            }}
          />
        ) : (
          <VectorSpoolSvg
            colorHex={activeColor?.hex || '#64748B'}
            colorName={`${materialName} - ${activeColor?.name || 'Color'}`}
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

      {/* 2. Dynamic 5-Color Thumbnails Strip (Uploaded Photo or Colored Spool Vector) */}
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
                  background: '#FFFFFF',
                  border: isSelected ? '2px solid var(--primary)' : '1px solid var(--glass-border)',
                  boxShadow: isSelected ? '0 0 12px var(--primary-glow)' : 'var(--glass-highlight)',
                  borderRadius: '10px',
                  padding: 0,
                  cursor: 'pointer',
                  aspectRatio: '1 / 1',
                  overflow: 'hidden',
                  position: 'relative',
                  transition: 'border-color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease',
                  display: 'block'
                }}
                title={thumb.label}
                aria-label={thumb.label}
              >
                {thumb.url ? (
                  <img
                    src={thumb.url}
                    alt={thumb.label}
                    onError={() => markUrlFailed(thumb.url)}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      opacity: isSelected ? 1 : 0.85,
                      transition: 'opacity 0.2s ease'
                    }}
                  />
                ) : (
                  <VectorSpoolSvg
                    colorHex={thumb.hex}
                    colorName={thumb.label}
                    compact
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
