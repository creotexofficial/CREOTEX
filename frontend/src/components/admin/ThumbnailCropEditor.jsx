import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Check,
  Crop,
  FlipHorizontal,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  X,
  ZoomIn
} from 'lucide-react';
import { resolveImageUrl } from '../../data/productImages';
import { mediaLibraryService } from '../../services/mediaLibraryService';

const BG_PRESETS = [
  { id: 'white', label: 'Studio White', color: '#FFFFFF' },
  { id: 'rose', label: 'Soft Rose', color: '#FFF5F6' },
  { id: 'slate', label: 'Cool Gray', color: '#F1F5F9' },
  { id: 'dark', label: 'Carbon Dark', color: '#0F172A' }
];

/**
 * Interactive Live Preview Crop, Pan, Zoom, Rotate & Color-Adjust Studio
 * Outputs pixel-accurate cropped thumbnails (4:3 or 1:1) via HTML5 Canvas.
 */
export const ThumbnailCropEditor = ({
  imageSrc,
  aspectRatio = '4/3',
  defaultBg = '#FFFFFF',
  sourceTag = 'Product',
  title = 'Live Thumbnail Adjust & Crop',
  onApply,
  onClose
}) => {
  const resolvedSrc = resolveImageUrl(imageSrc) || imageSrc || '';
  const viewportRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, startPanX: 0, startPanY: 0 });

  const [vpSize, setVpSize] = useState({ width: 320, height: aspectRatio === '1/1' ? 320 : 240 });
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [aspect, setAspect] = useState(aspectRatio);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 }); // Normalized fraction of viewport width/height
  const [rotate, setRotate] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [bgColor, setBgColor] = useState(defaultBg);
  const [isApplying, setIsApplying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset adjustments when switching to a brand new source URL/key
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotate(0);
    setFlipX(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setErrorMsg('');
    setNaturalSize({ width: 0, height: 0 });
  }, [resolvedSrc]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setVpSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [aspect]);

  const handleReset = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotate(0);
    setFlipX(false);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setErrorMsg('');
  }, []);

  const handleFillFrame = useCallback(() => {
    if (!naturalSize.width || !naturalSize.height || !vpSize.width || !vpSize.height) {
      setZoom(1.25);
      setPan({ x: 0, y: 0 });
      return;
    }
    const containScale = Math.min(vpSize.width / naturalSize.width, vpSize.height / naturalSize.height);
    const coverScale = Math.max(vpSize.width / naturalSize.width, vpSize.height / naturalSize.height);
    const fillZoom = Math.min(3, Math.max(1, Number((coverScale / containScale).toFixed(2))));
    setZoom(fillZoom);
    setPan({ x: 0, y: 0 });
  }, [naturalSize, vpSize]);

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || !vpSize.width || !vpSize.height) return;
    const dx = (e.clientX - dragStateRef.current.startX) / vpSize.width;
    const dy = (e.clientY - dragStateRef.current.startY) / vpSize.height;
    setPan({
      x: Math.max(-1.2, Math.min(1.2, dragStateRef.current.startPanX + dx)),
      y: Math.max(-1.2, Math.min(1.2, dragStateRef.current.startPanY + dy))
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleApplyCrop = async () => {
    if (!resolvedSrc) {
      setErrorMsg('No image selected to edit.');
      return;
    }
    setIsApplying(true);
    setErrorMsg('');

    try {
      const img = await new Promise((resolve, reject) => {
        const loader = new Image();
        const isLocalOrData =
          resolvedSrc.startsWith('data:') ||
          resolvedSrc.startsWith('blob:') ||
          resolvedSrc.startsWith('/');
        if (!isLocalOrData) {
          loader.crossOrigin = 'anonymous';
        }
        loader.onload = () => resolve(loader);
        loader.onerror = () => reject(new Error('Could not load image for cropping.'));
        loader.src = resolvedSrc;
      });

      const outW = 800;
      const outH = aspect === '1/1' ? 800 : 600;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      ctx.fillStyle = bgColor || '#FFFFFF';
      ctx.fillRect(0, 0, outW, outH);

      const natW = img.naturalWidth || outW;
      const natH = img.naturalHeight || outH;
      const outBaseScale = Math.min(outW / natW, outH / natH);
      const drawW = natW * outBaseScale;
      const drawH = natH * outBaseScale;

      ctx.save();
      ctx.translate(outW / 2 + pan.x * outW, outH / 2 + pan.y * outH);
      ctx.scale(zoom, zoom);
      ctx.rotate((rotate * Math.PI) / 180);
      if (flipX) ctx.scale(-1, 1);
      if ('filter' in ctx) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`;
      }
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);

      mediaLibraryService
        .saveSingleToDatabase({
          name: `cropped-${sourceTag.toLowerCase()}-${Date.now()}`,
          url: dataUrl,
          width: outW,
          height: outH,
          mimeType: 'image/jpeg',
          sizeBytes: dataUrl.length,
          source: sourceTag
        })
        .catch(() => {});

      onApply?.(dataUrl, { width: outW, height: outH });
      onClose?.();
    } catch (err) {
      const msg = String(err?.message || '');
      if (/tainted|cross-origin|security/i.test(msg)) {
        setErrorMsg('This external URL blocks pixel cropping (CORS). Upload the image file or pick a local preset to crop.');
      } else {
        setErrorMsg('Could not process crop for this image. Try uploading a local image file or choosing a preset.');
      }
    } finally {
      setIsApplying(false);
    }
  };

  const containScale = naturalSize.width && naturalSize.height
    ? Math.min(vpSize.width / naturalSize.width, vpSize.height / naturalSize.height)
    : 1;
  const baseW = naturalSize.width ? naturalSize.width * containScale : vpSize.width;
  const baseH = naturalSize.height ? naturalSize.height * containScale : vpSize.height;

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1.5px solid var(--primary-border)',
        borderRadius: '14px',
        padding: '14px',
        marginTop: '12px',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.22)'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.84rem', fontWeight: '800', color: 'var(--text-primary)' }}>
          <Crop size={15} color="var(--primary)" />
          <span>{title}</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setAspect('4/3')}
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '0.7rem',
              fontWeight: '700',
              border: '1px solid var(--border-color)',
              background: aspect === '4/3' ? 'var(--primary)' : 'var(--bg-surface)',
              color: aspect === '4/3' ? '#FFFFFF' : 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            4:3 Card
          </button>
          <button
            type="button"
            onClick={() => setAspect('1/1')}
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              fontSize: '0.7rem',
              fontWeight: '700',
              border: '1px solid var(--border-color)',
              background: aspect === '1/1' ? 'var(--primary)' : 'var(--bg-surface)',
              color: aspect === '1/1' ? '#FFFFFF' : 'var(--text-secondary)',
              cursor: 'pointer'
            }}
          >
            1:1 Square
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close image editor"
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace: Interactive Crop Frame + Sliders */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px', alignItems: 'start' }}>
        {/* Left: Interactive Drag-to-Crop Viewport */}
        <div>
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              width: '100%',
              aspectRatio: aspect === '1/1' ? '1 / 1' : '4 / 3',
              maxHeight: '250px',
              margin: '0 auto',
              borderRadius: '12px',
              background: bgColor,
              border: '2px solid var(--primary)',
              position: 'relative',
              overflow: 'hidden',
              cursor: 'grab',
              touchAction: 'none',
              userSelect: 'none',
              boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.08)'
            }}
            title="Drag image to reposition inside thumbnail"
          >
            {resolvedSrc ? (
              <img
                src={resolvedSrc}
                alt="Live crop preview"
                draggable={false}
                onLoad={(e) => {
                  setNaturalSize({
                    width: e.currentTarget.naturalWidth || 800,
                    height: e.currentTarget.naturalHeight || 600
                  });
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: `${baseW}px`,
                  height: `${baseH}px`,
                  maxWidth: 'none',
                  maxHeight: 'none',
                  pointerEvents: 'none',
                  transformOrigin: 'center center',
                  transform: `translate(-50%, -50%) translate(${pan.x * vpSize.width}px, ${pan.y * vpSize.height}px) scale(${zoom}) rotate(${rotate}deg) scaleX(${flipX ? -1 : 1})`,
                  filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%)`
                }}
              />
            ) : (
              <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748B', fontSize: '0.78rem' }}>
                Select or upload an image first
              </div>
            )}

            {/* Subtle Rule-of-Thirds Crop Grid Overlay */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                backgroundImage:
                  'linear-gradient(to right, rgba(230,41,46,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(230,41,46,0.22) 1px, transparent 1px)',
                backgroundSize: '33.333% 33.333%',
                opacity: 0.55
              }}
            />
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '6px' }}>
            Drag image directly to center or crop ({aspect === '1/1' ? '800×800' : '800×600'})
          </div>
        </div>

        {/* Right: Quick Action Bar + Adjustment Sliders */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
          {/* Quick Transform Actions */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            <button
              type="button"
              onClick={handleFillFrame}
              className="admin-action-pill-btn secondary"
              style={{ fontSize: '0.7rem', padding: '4px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Fill thumbnail frame (auto cover zoom)"
            >
              <Maximize2 size={12} /> Fill
            </button>
            <button
              type="button"
              onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
              className="admin-action-pill-btn secondary"
              style={{ fontSize: '0.7rem', padding: '4px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Fit whole product inside thumbnail"
            >
              <Minimize2 size={12} /> Fit
            </button>
            <button
              type="button"
              onClick={() => setRotate((r) => ((r - 90 + 540) % 360) - 180)}
              className="admin-action-pill-btn secondary"
              style={{ fontSize: '0.7rem', padding: '4px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Rotate 90° left"
            >
              <RotateCcw size={12} /> -90°
            </button>
            <button
              type="button"
              onClick={() => setRotate((r) => ((r + 90 + 540) % 360) - 180)}
              className="admin-action-pill-btn secondary"
              style={{ fontSize: '0.7rem', padding: '4px 8px', height: '28px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              title="Rotate 90° right"
            >
              <RotateCw size={12} /> +90°
            </button>
            <button
              type="button"
              onClick={() => setFlipX((v) => !v)}
              className="admin-action-pill-btn secondary"
              style={{
                fontSize: '0.7rem',
                padding: '4px 8px',
                height: '28px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                borderColor: flipX ? 'var(--primary)' : undefined,
                color: flipX ? 'var(--primary)' : undefined
              }}
              title="Flip horizontally"
            >
              <FlipHorizontal size={12} /> Flip
            </button>
          </div>

          {/* Zoom Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><ZoomIn size={12} /> Zoom</span>
              <span>{Math.round(zoom * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.02"
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
          </div>

          {/* Rotate Fine Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><RotateCw size={12} /> Rotate</span>
              <span>{rotate}°</span>
            </div>
            <input
              type="range"
              min="-180"
              max="180"
              step="1"
              value={rotate}
              onChange={(e) => setRotate(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
          </div>

          {/* Brightness & Contrast */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><SlidersHorizontal size={11} /> Bright</span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                step="1"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}><Sparkles size={11} /> Contrast</span>
                <span>{contrast}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                step="1"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
              />
            </div>
          </div>

          {/* Saturation */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
              <span>Color Vividness (Saturation)</span>
              <span>{saturate}%</span>
            </div>
            <input
              type="range"
              min="50"
              max="160"
              step="1"
              value={saturate}
              onChange={(e) => setSaturate(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
          </div>

          {/* Backdrop Color Swatches */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: '700', color: 'var(--text-secondary)' }}>Background:</span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              {BG_PRESETS.map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBgColor(bg.color)}
                  title={bg.label}
                  aria-label={bg.label}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '50%',
                    background: bg.color,
                    border: bgColor === bg.color ? '2.5px solid var(--primary)' : '1.5px solid var(--border-color)',
                    cursor: 'pointer',
                    padding: 0
                  }}
                />
              ))}
            </div>
          </div>

          {errorMsg && (
            <div style={{ fontSize: '0.72rem', color: '#EF4444', fontWeight: '600', lineHeight: 1.35 }}>
              {errorMsg}
            </div>
          )}

          {/* Save / Reset Buttons */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              type="button"
              onClick={handleReset}
              className="admin-action-pill-btn secondary"
              style={{ fontSize: '0.74rem', padding: '6px 12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <RotateCcw size={12} /> Reset
            </button>
            <button
              type="button"
              disabled={!resolvedSrc || isApplying}
              onClick={handleApplyCrop}
              className="admin-action-pill-btn primary"
              style={{
                flex: 1,
                fontSize: '0.76rem',
                fontWeight: '800',
                padding: '7px 14px',
                justifyContent: 'center',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                opacity: !resolvedSrc || isApplying ? 0.6 : 1
              }}
            >
              <Check size={14} />
              <span>{isApplying ? 'Saving Crop...' : 'Apply Crop to Thumbnail'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThumbnailCropEditor;
