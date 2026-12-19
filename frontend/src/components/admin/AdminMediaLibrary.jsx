import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Edit3,
  Search,
  Check,
  X,
  ZoomIn,
  ZoomOut,
  Crop,
  Scissors,
  RotateCw,
  FlipHorizontal,
  RefreshCw,
  Copy,
  CheckSquare,
  Square,
  Layers,
  Palette,
  Save
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { resolveImageUrl } from '../../data/productImages';
import { compressImageFile, mediaLibraryService } from '../../services/mediaLibraryService';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';

const isDeletedStaticAsset = (url) => typeof url === 'string' && url.trim().startsWith('/filaments/');

const ASPECT_PRESETS = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:3', label: '4:3 Classic', ratio: 4 / 3 },
  { id: '16:9', label: '16:9 Wide', ratio: 16 / 9 },
  { id: '3:4', label: '3:4 Tall', ratio: 3 / 4 }
];

const PAGE_BATCH_SIZE = 24;

/**
 * Lightweight Native HTML5 Canvas Image Editor Modal (Crop, Zoom, Cut, Rotate, Flip)
 * Zero external dependencies — renders cleanly on demand only.
 */
const normalizeHexInput = (val) => {
  const s = String(val || '').trim();
  if (!s) return '';
  const withHash = s.startsWith('#') ? s : `#${s}`;
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(withHash) ? withHash.toUpperCase() : s;
};

const ImageCanvasEditorModal = ({ imageItem, onClose, onSaveReplace, onSaveCopy, onSaveMetadata, showToast }) => {
  const previewCanvasRef = useRef(null);
  const loadedImgRef = useRef(null);
  const dragStateRef = useRef(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [naturalDims, setNaturalDims] = useState({ w: 0, h: 0 });

  // Transform & Tool State
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [aspectId, setAspectId] = useState('1:1');
  const [cropBox, setCropBox] = useState({ x: 8, y: 8, w: 84, h: 84 }); // percentages 0-100
  const [cutMode, setCutMode] = useState('crop'); // 'crop' | 'cut-inner'
  const [cutBox, setCutBox] = useState({ x: 30, y: 30, w: 40, h: 40 }); // inner cutout %
  const { requestGuardedAction } = useAdminUnsaved();
  const [editName, setEditName] = useState(imageItem?.label || 'Edited Image');
  const [editColorName, setEditColorName] = useState(imageItem?.colorName || '');
  const [editHexCode, setEditHexCode] = useState(imageItem?.hexCode || '');
  const [isSaving, setIsSaving] = useState(false);

  // Load image into canvas safely
  useEffect(() => {
    if (!imageItem?.src) return;
    setImgLoaded(false);
    setImgError(false);

    const img = new Image();
    if (/^https?:\/\//i.test(imageItem.src) && !imageItem.src.startsWith(window.location.origin)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      loadedImgRef.current = img;
      setNaturalDims({ w: img.naturalWidth || 800, h: img.naturalHeight || 800 });
      setImgLoaded(true);
    };
    img.onerror = () => {
      setImgError(true);
    };
    img.src = imageItem.src;
  }, [imageItem?.src]);

  // Adjust crop frame when aspect preset changes
  const handleSelectAspect = (preset) => {
    setAspectId(preset.id);
    if (!preset.ratio) return;
    setCropBox((prev) => {
      const centerX = prev.x + prev.w / 2;
      const centerY = prev.y + prev.h / 2;
      let nextW = prev.w;
      let nextH = nextW / preset.ratio;
      if (nextH > 92) {
        nextH = 92;
        nextW = nextH * preset.ratio;
      }
      if (nextW > 92) {
        nextW = 92;
        nextH = nextW / preset.ratio;
      }
      const nextX = Math.max(0, Math.min(100 - nextW, centerX - nextW / 2));
      const nextY = Math.max(0, Math.min(100 - nextH, centerY - nextH / 2));
      return { x: nextX, y: nextY, w: nextW, h: nextH };
    });
  };

  // Render live interactive editor canvas
  const drawEditorCanvas = useCallback(() => {
    const canvas = previewCanvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img) return;

    const size = 420;
    if (canvas.width !== size || canvas.height !== size) {
      canvas.width = size;
      canvas.height = size;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, size, size);

    // Checkerboard transparent pattern
    const cell = 16;
    for (let y = 0; y < size; y += cell) {
      for (let x = 0; x < size; x += cell) {
        ctx.fillStyle = ((x / cell + y / cell) % 2 === 0) ? '#1F2026' : '#282A33';
        ctx.fillRect(x, y, cell, cell);
      }
    }

    // Draw transformed image
    const baseScale = Math.min(size / (img.naturalWidth || 1), size / (img.naturalHeight || 1)) * 0.92;
    ctx.save();
    ctx.translate(size / 2 + pan.x, size / 2 + pan.y);
    ctx.rotate((rotateDeg * Math.PI) / 180);
    ctx.scale((flipX ? -1 : 1) * zoom * baseScale, zoom * baseScale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    // Crop overlay
    const cx = (cropBox.x / 100) * size;
    const cy = (cropBox.y / 100) * size;
    const cw = (cropBox.w / 100) * size;
    const ch = (cropBox.h / 100) * size;

    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.58)';
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.rect(cx, cy, cw, ch);
    ctx.fill('evenodd');

    // Crop border & rule-of-thirds grid
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cw, ch);

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx + cw / 3, cy);
    ctx.lineTo(cx + cw / 3, cy + ch);
    ctx.moveTo(cx + (2 * cw) / 3, cy);
    ctx.lineTo(cx + (2 * cw) / 3, cy + ch);
    ctx.moveTo(cx, cy + ch / 3);
    ctx.lineTo(cx + cw, cy + ch / 3);
    ctx.moveTo(cx, cy + (2 * ch) / 3);
    ctx.lineTo(cx + cw, cy + (2 * ch) / 3);
    ctx.stroke();

    // Inner Cut preview overlay when Cut mode active
    if (cutMode === 'cut-inner') {
      const kx = (cutBox.x / 100) * size;
      const ky = (cutBox.y / 100) * size;
      const kw = (cutBox.w / 100) * size;
      const kh = (cutBox.h / 100) * size;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
      ctx.fillRect(kx, ky, kw, kh);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(kx, ky, kw, kh);
    }
    ctx.restore();
  }, [zoom, pan, rotateDeg, flipX, cropBox, cutMode, cutBox]);

  useEffect(() => {
    if (imgLoaded) drawEditorCanvas();
  }, [imgLoaded, drawEditorCanvas]);

  // Pointer drag to pan image cleanly
  const handlePointerDown = (e) => {
    const pt = e.touches ? e.touches[0] : e;
    dragStateRef.current = { startX: pt.clientX, startY: pt.clientY, origPan: { ...pan } };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current) return;
    const pt = e.touches ? e.touches[0] : e;
    const dx = pt.clientX - dragStateRef.current.startX;
    const dy = pt.clientY - dragStateRef.current.startY;
    setPan({ x: dragStateRef.current.origPan.x + dx, y: dragStateRef.current.origPan.y + dy });
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  // Export final cropped + zoomed + cut high-res image data URL
  const exportEditedDataUrl = () => {
    const img = loadedImgRef.current;
    if (!img) throw new Error('Image not ready');

    const stageSize = 420;
    const outScale = 2; // export at 2x resolution (up to 840px crisp output)
    const cx = (cropBox.x / 100) * stageSize;
    const cy = (cropBox.y / 100) * stageSize;
    const cw = Math.max(20, (cropBox.w / 100) * stageSize);
    const ch = Math.max(20, (cropBox.h / 100) * stageSize);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = Math.round(cw * outScale);
    outCanvas.height = Math.round(ch * outScale);
    const ctx = outCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unsupported');

    // Fill clean background (white for JPG compatibility; preserve clear if PNG cutout)
    if (cutMode !== 'cut-inner') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    }

    const baseScale = Math.min(stageSize / (img.naturalWidth || 1), stageSize / (img.naturalHeight || 1)) * 0.92;

    ctx.save();
    ctx.scale(outScale, outScale);
    ctx.translate(-cx, -cy);
    ctx.translate(stageSize / 2 + pan.x, stageSize / 2 + pan.y);
    ctx.rotate((rotateDeg * Math.PI) / 180);
    ctx.scale((flipX ? -1 : 1) * zoom * baseScale, zoom * baseScale);
    ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
    ctx.restore();

    if (cutMode === 'cut-inner') {
      const kx = ((cutBox.x / 100) * stageSize - cx) * outScale;
      const ky = ((cutBox.y / 100) * stageSize - cy) * outScale;
      const kw = (cutBox.w / 100) * stageSize * outScale;
      const kh = (cutBox.h / 100) * stageSize * outScale;
      ctx.clearRect(kx, ky, kw, kh);
    }

    const mimeType = cutMode === 'cut-inner' ? 'image/png' : 'image/jpeg';
    const dataUrl = mimeType === 'image/png'
      ? outCanvas.toDataURL('image/png')
      : outCanvas.toDataURL('image/jpeg', 0.88);

    return {
      url: dataUrl,
      width: outCanvas.width,
      height: outCanvas.height,
      mimeType,
      sizeBytes: dataUrl.length
    };
  };

  const handleSave = async (mode) => {
    setIsSaving(true);
    try {
      const cleanHex = normalizeHexInput(editHexCode);
      const validHex = /^#[0-9A-F]{3}([0-9A-F]{3})?$/i.test(cleanHex) ? cleanHex : '';
      const result = exportEditedDataUrl();
      if (mode === 'replace') {
        await onSaveReplace(imageItem, {
          ...result,
          name: editName,
          colorName: editColorName.trim(),
          hexCode: validHex
        });
      } else {
        await onSaveCopy(imageItem, {
          ...result,
          name: `${editName} (Edited)`,
          colorName: editColorName.trim(),
          hexCode: validHex
        });
      }
      onClose();
      return true;
    } catch (err) {
      showToast(
        err.message?.includes('Tainted') || err.name === 'SecurityError'
          ? 'External URL blocked CORS canvas export. Upload image from device to edit & save.'
          : 'Could not export edited image.',
        'error'
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveMetaOnly = async () => {
    if (!onSaveMetadata) return;
    setIsSaving(true);
    try {
      const cleanHex = normalizeHexInput(editHexCode);
      const validHex = /^#[0-9A-F]{3}([0-9A-F]{3})?$/i.test(cleanHex) ? cleanHex : '';
      await onSaveMetadata(imageItem, {
        name: editName.trim() || imageItem?.label || 'Image Asset',
        colorName: editColorName.trim(),
        hexCode: validHex
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const isMediaEditDirty = Boolean(
    zoom !== 1 ||
    pan.x !== 0 ||
    pan.y !== 0 ||
    rotateDeg !== 0 ||
    flipX ||
    aspectId !== '1:1' ||
    cutMode !== 'crop' ||
    editName !== (imageItem?.label || 'Edited Image') ||
    editColorName !== (imageItem?.colorName || '') ||
    editHexCode !== (imageItem?.hexCode || '')
  );

  useAdminUnsavedGuard('media-editor-modal', {
    isDirty: isMediaEditDirty,
    title: 'Image Canvas Editor',
    onSave: () => handleSave('replace'),
    onDiscard: () => onClose?.()
  });

  const resetTransforms = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setRotateDeg(0);
    setFlipX(false);
    setAspectId('1:1');
    setCropBox({ x: 8, y: 8, w: 84, h: 84 });
    setCutBox({ x: 30, y: 30, w: 40, h: 40 });
    setCutMode('crop');
  };

  return (
    <div className="admin-modal-overlay" onClick={() => requestGuardedAction(onClose, 'media-editor-modal')}>
      <div className="admin-modal-box" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
        <div className="admin-modal-header">
          <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Crop size={18} style={{ color: 'var(--primary)' }} />
            <span>Image Editor — Crop, Zoom &amp; Cut</span>
          </h3>
          <button type="button" className="btn-table-icon" onClick={() => requestGuardedAction(onClose, 'media-editor-modal')} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="admin-modal-body">
          <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 0.85fr)', gap: '18px', alignItems: 'start' }}>
            {/* Left: Interactive Canvas Viewport */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '100%',
                  maxWidth: '420px',
                  aspectRatio: '1 / 1',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  border: '1.5px solid var(--border-color)',
                  background: '#18181B',
                  cursor: imgLoaded ? 'grab' : 'default',
                  touchAction: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onMouseLeave={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
              >
                {imgError ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: '#EF4444', fontSize: '13px' }}>
                    Could not load image into editor canvas.
                  </div>
                ) : !imgLoaded ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    Loading photo...
                  </div>
                ) : (
                  <canvas ref={previewCanvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
                )}
              </div>

              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', textAlign: 'center' }}>
                Drag image to pan · Output: <strong>{Math.round((cropBox.w / 100) * 840)} × {Math.round((cropBox.h / 100) * 840)} px</strong>
                {naturalDims.w > 0 && ` (Source: ${naturalDims.w}×${naturalDims.h})`}
              </div>
            </div>

            {/* Right: Metadata, Crop, Zoom, Cut & Transform Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label className="admin-form-label">Image Name</label>
                <input
                  type="text"
                  className="admin-form-input"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              {/* Color Name & Hex Code Metadata */}
              <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <Palette size={14} color="#EA580C" /> Color Name &amp; Hex Code (Auto-Fill in Filament Hub)
                  </span>
                  {(editColorName || editHexCode) && (
                    <button
                      type="button"
                      onClick={() => { setEditColorName(''); setEditHexCode(''); }}
                      style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '11px', fontWeight: '700', cursor: 'pointer', padding: 0 }}
                    >
                      Clear
                    </button>
                  )}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '8px', alignItems: 'end' }}>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                      Color Name
                    </label>
                    <input
                      type="text"
                      className="admin-form-input"
                      placeholder="e.g. Crimson Red"
                      value={editColorName}
                      onChange={(e) => setEditColorName(e.target.value)}
                      style={{ fontSize: '12px', height: '32px' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                      Hex Code
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                      <input
                        type="color"
                        value={/^#[0-9a-fA-F]{6}$/.test(editHexCode) ? editHexCode : '#DC2626'}
                        onChange={(e) => setEditHexCode(e.target.value.toUpperCase())}
                        style={{ width: '32px', height: '32px', padding: '1px', border: '1px solid var(--border-color)', borderRadius: '5px', cursor: 'pointer', background: 'transparent', flexShrink: 0 }}
                      />
                      <input
                        type="text"
                        className="admin-form-input"
                        placeholder="#DC2626"
                        value={editHexCode}
                        onChange={(e) => setEditHexCode(e.target.value.toUpperCase())}
                        style={{ fontSize: '12px', height: '32px', fontFamily: 'monospace', minWidth: 0 }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Zoom Slider */}
              <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <ZoomIn size={14} color="#EA580C" /> Zoom ({zoom.toFixed(2)}x)
                  </span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button type="button" className="btn-table-icon" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.15).toFixed(2)))} title="Zoom Out">
                      <ZoomOut size={13} />
                    </button>
                    <button type="button" className="btn-table-icon" onClick={() => setZoom((z) => Math.min(3.5, +(z + 0.15).toFixed(2)))} title="Zoom In">
                      <ZoomIn size={13} />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="3.5"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(parseFloat(e.target.value))}
                  style={{ width: '100%', accentColor: '#EA580C' }}
                />
              </div>

              {/* Crop Aspect Ratio Presets & Crop Width/Height */}
              <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Crop size={14} color="#EA580C" /> Crop Frame &amp; Aspect Ratio
                </div>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {ASPECT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectAspect(p)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        border: `1px solid ${aspectId === p.id ? '#EA580C' : 'var(--border-color)'}`,
                        background: aspectId === p.id ? '#EA580C' : 'var(--bg-card)',
                        color: aspectId === p.id ? '#FFFFFF' : 'var(--text-primary)',
                        cursor: 'pointer'
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                  <label>
                    Crop W: {Math.round(cropBox.w)}%
                    <input
                      type="range"
                      min="25"
                      max="100"
                      value={cropBox.w}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
                        setCropBox((prev) => {
                          const h = preset?.ratio ? Math.min(100, val / preset.ratio) : prev.h;
                          return { x: Math.max(0, (100 - val) / 2), y: Math.max(0, (100 - h) / 2), w: val, h };
                        });
                      }}
                      style={{ width: '100%', accentColor: '#EA580C' }}
                    />
                  </label>
                  <label>
                    Crop H: {Math.round(cropBox.h)}%
                    <input
                      type="range"
                      min="25"
                      max="100"
                      value={cropBox.h}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        const preset = ASPECT_PRESETS.find((p) => p.id === aspectId);
                        setCropBox((prev) => {
                          const w = preset?.ratio ? Math.min(100, val * preset.ratio) : prev.w;
                          return { x: Math.max(0, (100 - w) / 2), y: Math.max(0, (100 - val) / 2), w, h: val };
                        });
                      }}
                      style={{ width: '100%', accentColor: '#EA580C' }}
                    />
                  </label>
                </div>
              </div>

              {/* Cut Tool (Trim Outer Crop vs Cut Inner Box) */}
              <div style={{ background: 'var(--bg-secondary)', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Scissors size={14} color="#EA580C" /> Cut Tool
                </div>
                <div style={{ display: 'flex', gap: '6px', marginBottom: cutMode === 'cut-inner' ? '8px' : 0 }}>
                  <button
                    type="button"
                    onClick={() => setCutMode('crop')}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      border: `1px solid ${cutMode === 'crop' ? '#EA580C' : 'var(--border-color)'}`,
                      background: cutMode === 'crop' ? 'rgba(234, 88, 12, 0.14)' : 'var(--bg-card)',
                      color: cutMode === 'crop' ? '#EA580C' : 'var(--text-primary)',
                      cursor: 'pointer'
                    }}
                  >
                    Cut Outer Edges
                  </button>
                  <button
                    type="button"
                    onClick={() => setCutMode('cut-inner')}
                    style={{
                      flex: 1,
                      padding: '6px 8px',
                      borderRadius: '6px',
                      fontSize: '11.5px',
                      fontWeight: '700',
                      border: `1px solid ${cutMode === 'cut-inner' ? '#EF4444' : 'var(--border-color)'}`,
                      background: cutMode === 'cut-inner' ? 'rgba(239, 68, 68, 0.14)' : 'var(--bg-card)',
                      color: cutMode === 'cut-inner' ? '#EF4444' : 'var(--text-primary)',
                      cursor: 'pointer'
                    }}
                  >
                    Cut Inner Box
                  </button>
                </div>

                {cutMode === 'cut-inner' && (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                    <label>
                      Cut X: {cutBox.x}%
                      <input type="range" min="0" max="80" value={cutBox.x} onChange={(e) => setCutBox((b) => ({ ...b, x: +e.target.value }))} style={{ width: '100%', accentColor: '#EF4444' }} />
                    </label>
                    <label>
                      Cut Y: {cutBox.y}%
                      <input type="range" min="0" max="80" value={cutBox.y} onChange={(e) => setCutBox((b) => ({ ...b, y: +e.target.value }))} style={{ width: '100%', accentColor: '#EF4444' }} />
                    </label>
                    <label>
                      Cut W: {cutBox.w}%
                      <input type="range" min="10" max="90" value={cutBox.w} onChange={(e) => setCutBox((b) => ({ ...b, w: +e.target.value }))} style={{ width: '100%', accentColor: '#EF4444' }} />
                    </label>
                    <label>
                      Cut H: {cutBox.h}%
                      <input type="range" min="10" max="90" value={cutBox.h} onChange={(e) => setCutBox((b) => ({ ...b, h: +e.target.value }))} style={{ width: '100%', accentColor: '#EF4444' }} />
                    </label>
                  </div>
                )}
              </div>

              {/* Rotate, Flip, Reset */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button type="button" onClick={() => setRotateDeg((d) => (d + 90) % 360)} className="admin-action-pill-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                  <RotateCw size={13} /> Rotate 90°
                </button>
                <button type="button" onClick={() => setFlipX((f) => !f)} className="admin-action-pill-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                  <FlipHorizontal size={13} /> Flip
                </button>
                <button type="button" onClick={resetTransforms} className="admin-action-pill-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                  <RefreshCw size={13} /> Reset
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-modal-footer" style={{ flexWrap: 'wrap', gap: '8px' }}>
          <button type="button" onClick={() => requestGuardedAction(onClose, 'media-editor-modal')} className="admin-action-pill-btn">
            Cancel
          </button>
          {imageItem?.id && (
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSaveMetaOnly}
              className="admin-action-pill-btn"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', borderColor: '#0066CC', color: '#0066CC' }}
              title="Save Image Name, Color Name & Hex Code without re-cropping"
            >
              <Save size={14} />
              <span>Save Name &amp; Hex</span>
            </button>
          )}
          <button
            type="button"
            disabled={!imgLoaded || isSaving}
            onClick={() => handleSave('copy')}
            className="admin-action-pill-btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Copy size={14} />
            <span>Save as New</span>
          </button>
          <button
            type="button"
            disabled={!imgLoaded || isSaving}
            onClick={() => handleSave('replace')}
            className="admin-action-pill-btn primary"
            style={{ background: '#EA580C', color: '#FFFFFF', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Check size={15} />
            <span>{isSaving ? 'Saving...' : 'Save & Update Website'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export const AdminMediaLibrary = () => {
  const {
    products,
    heroSlides,
    filamentSubcategories,
    deletedMediaUrls,
    deleteImageAcrossSite,
    replaceImageAcrossSite,
    showToast
  } = useCart();

  const fileInputRef = useRef(null);
  const [libraryAssets, setLibraryAssets] = useState(() => mediaLibraryService.getCached() || []);
  const [isLoadingAssets, setIsLoadingAssets] = useState(() => mediaLibraryService.getCached() === null);
  const [uploadProgress, setUploadProgress] = useState(null); // { done, total }
  const [isDragging, setIsDragging] = useState(false);

  const [filterScope, setFilterScope] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_BATCH_SIZE);
  const [selectedSrcs, setSelectedSrcs] = useState([]);
  const [editingItem, setEditingItem] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { mode: 'single' | 'bulk', item?, step: 1 | 2, isDeleting?: boolean }
  const [syncNotice, setSyncNotice] = useState(null); // { type: 'success' | 'warning' | 'error', text: string }
  const [uploadColorName, setUploadColorName] = useState('');
  const [uploadHexCode, setUploadHexCode] = useState('');

  const loadLibrary = useCallback(async (forceRefresh = false) => {
    const cached = mediaLibraryService.getCached();
    if (!forceRefresh && cached !== null) {
      setLibraryAssets(cached);
      setIsLoadingAssets(false);
      return;
    }
    setIsLoadingAssets(true);
    try {
      const items = await mediaLibraryService.list({ forceRefresh });
      setLibraryAssets(items);
    } catch (err) {
      if (cached === null) setLibraryAssets([]);
      setSyncNotice({
        type: 'error',
        text: `Could not load images from MongoDB: ${err?.message || 'Please check login/server connection.'}`
      });
    } finally {
      setIsLoadingAssets(false);
    }
  }, []);

  useEffect(() => {
    loadLibrary(false);
  }, [loadLibrary]);

  // Build deduplicated catalog strictly from uploaded Database Media Library (MongoDB MediaAsset)
  const allImages = useMemo(() => {
    const deletedSet = new Set(
      (deletedMediaUrls || []).flatMap((u) => [u, resolveImageUrl(u)].filter(Boolean))
    );
    const map = new Map();

    // Collect where each URL is currently used across Hero, Filaments, and Products
    const usageMap = new Map();
    const recordUsage = (rawUrl, tag) => {
      if (!rawUrl || isDeletedStaticAsset(rawUrl)) return;
      const resolved = resolveImageUrl(rawUrl) || (typeof rawUrl === 'string' && rawUrl.startsWith('data:') ? rawUrl : null);
      if (!resolved) return;
      if (!usageMap.has(resolved)) usageMap.set(resolved, new Set());
      usageMap.get(resolved).add(tag);
    };

    (heroSlides || []).forEach((s) => recordUsage(s?.imageUrl, 'Hero'));
    (filamentSubcategories || []).forEach((sub) => {
      recordUsage(sub?.image, 'Filament');
      (sub?.colors || []).forEach((col) => {
        recordUsage(col?.image, 'Filament');
        (col?.images || []).forEach((u) => recordUsage(u, 'Filament'));
      });
    });
    (products || []).forEach((p) => {
      recordUsage(p?.image, 'Product');
      (p?.colors || []).forEach((col) => {
        recordUsage(col?.image, 'Product');
        (col?.images || []).forEach((u) => recordUsage(u, 'Product'));
      });
    });

    (libraryAssets || []).forEach((item) => {
      const rawUrl = item?.url;
      if (!rawUrl || isDeletedStaticAsset(rawUrl)) return;
      const resolved = resolveImageUrl(rawUrl) || (typeof rawUrl === 'string' && rawUrl.startsWith('data:') ? rawUrl : null);
      if (!resolved) return;
      if (deletedSet.has(rawUrl) || deletedSet.has(resolved)) return;
      if (map.has(resolved)) return;

      const usages = ['Library'];
      const usedIn = usageMap.get(resolved);
      if (usedIn) {
        usedIn.forEach((tag) => {
          if (!usages.includes(tag)) usages.push(tag);
        });
      }

      map.set(resolved, {
        src: resolved,
        rawUrl,
        id: item.id || null,
        label: item.name || 'Uploaded Photo',
        colorName: item.colorName || '',
        hexCode: item.hexCode || '',
        usages,
        width: item.width || 0,
        height: item.height || 0,
        sizeBytes: item.sizeBytes || 0
      });
    });

    return Array.from(map.values());
  }, [libraryAssets, heroSlides, filamentSubcategories, products, deletedMediaUrls]);

  // Filtered view
  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allImages.filter((item) => {
      if (filterScope !== 'all' && !item.usages.some((u) => u.toLowerCase() === filterScope)) {
        return false;
      }
      if (q) {
        return (
          item.label.toLowerCase().includes(q) ||
          (item.colorName && item.colorName.toLowerCase().includes(q)) ||
          (item.hexCode && item.hexCode.toLowerCase().includes(q)) ||
          item.usages.some((u) => u.toLowerCase().includes(q)) ||
          item.src.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allImages, filterScope, searchQuery]);

  const displayedImages = filteredImages.slice(0, visibleLimit);

  // Batch upload handler (uploads directly to MongoDB only — zero local browser storage)
  const processMultiUpload = async (fileList) => {
    const files = Array.from(fileList || []).filter((f) => f.type?.startsWith('image/'));
    if (files.length === 0) {
      setSyncNotice({ type: 'error', text: 'Please choose valid image files (JPG, PNG, WEBP).' });
      return;
    }

    const cleanTagColor = uploadColorName.trim();
    const cleanTagHex = normalizeHexInput(uploadHexCode);
    const validTagHex = /^#[0-9A-F]{3}([0-9A-F]{3})?$/i.test(cleanTagHex) ? cleanTagHex : '';

    setUploadProgress({ done: 0, total: files.length });
    const compressedBatch = [];

    for (let i = 0; i < files.length; i += 3) {
      const slice = files.slice(i, i + 3);
      const results = await Promise.all(
        slice.map((file) => compressImageFile(file).catch(() => null))
      );
      results.filter(Boolean).forEach((item) => compressedBatch.push({
        ...item,
        ...(cleanTagColor ? { colorName: cleanTagColor } : {}),
        ...(validTagHex ? { hexCode: validTagHex } : {})
      }));
      setUploadProgress({ done: Math.min(i + slice.length, files.length), total: files.length });
    }

    if (compressedBatch.length > 0) {
      try {
        const saved = await mediaLibraryService.uploadBatch(compressedBatch);
        const cached = mediaLibraryService.getCached();
        setLibraryAssets(cached !== null ? cached : await mediaLibraryService.list());
        setSyncNotice({
          type: 'success',
          text: `${saved.length} image(s) saved directly to MongoDB! Visible on both localhost and live website.`
        });
        showToast(`${saved.length} images saved to MongoDB!`, 'success');
      } catch (err) {
        setSyncNotice({
          type: 'error',
          text: `Database upload failed (${err?.message || 'please re-login as Super Admin'}). Image was NOT saved locally.`
        });
      }
    }
    setUploadProgress(null);
  };

  // Step 1 trigger for single image delete (opens 2-step confirmation modal)
  const handleDeleteImage = (item) => {
    setDeleteConfirm({ mode: 'single', item, step: 1, isDeleting: false });
  };

  // Step 1 trigger for bulk delete (opens 2-step confirmation modal)
  const handleBulkDelete = () => {
    if (selectedSrcs.length === 0) return;
    setDeleteConfirm({ mode: 'bulk', count: selectedSrcs.length, step: 1, isDeleting: false });
  };

  // Execute permanent deletion ONLY after Step 2 confirmation
  const executeConfirmedDelete = async () => {
    if (!deleteConfirm || deleteConfirm.step !== 2) return;
    setDeleteConfirm((prev) => (prev ? { ...prev, isDeleting: true } : null));

    if (deleteConfirm.mode === 'single' && deleteConfirm.item) {
      const item = deleteConfirm.item;
      await mediaLibraryService.deleteAsset(item.id, item.src);
      deleteImageAcrossSite(item.src);
      setLibraryAssets((prev) => prev.filter((a) => a.id !== item.id && a.url !== item.src));
      setSelectedSrcs((prev) => prev.filter((s) => s !== item.src));
      showToast(`Deleted "${item.label}" across entire website.`, 'info');
    } else if (deleteConfirm.mode === 'bulk') {
      const targets = [...selectedSrcs];
      for (const src of targets) {
        const match = allImages.find((img) => img.src === src);
        await mediaLibraryService.deleteAsset(match?.id, src);
        deleteImageAcrossSite(src);
      }
      const selSet = new Set(targets);
      setLibraryAssets((prev) => prev.filter((a) => !selSet.has(a.url)));
      setSelectedSrcs([]);
      showToast(`${targets.length} images deleted across website.`, 'success');
    }

    setDeleteConfirm(null);
  };

  const toggleSelectSrc = (src) => {
    setSelectedSrcs((prev) => (prev.includes(src) ? prev.filter((s) => s !== src) : [...prev, src]));
  };

  // Save edited image to MongoDB (replace across site OR save as new copy)
  const handleSaveReplace = async (oldItem, edited) => {
    try {
      replaceImageAcrossSite(oldItem.src, edited.url);
      if (oldItem.id) {
        await mediaLibraryService.updateAsset(oldItem.id, oldItem.src, edited);
      } else {
        await mediaLibraryService.uploadBatch([edited]);
      }
      const cached = mediaLibraryService.getCached();
      setLibraryAssets(cached !== null ? cached : await mediaLibraryService.list());
      setSyncNotice({ type: 'success', text: 'Edited image saved to MongoDB & updated across website!' });
      showToast('Edited image saved & updated across website!', 'success');
    } catch (err) {
      setSyncNotice({ type: 'error', text: `Failed to save edit to MongoDB: ${err?.message || 'server error'}` });
    }
  };

  const handleSaveCopy = async (_oldItem, edited) => {
    try {
      await mediaLibraryService.uploadBatch([edited]);
      const cached = mediaLibraryService.getCached();
      setLibraryAssets(cached !== null ? cached : await mediaLibraryService.list());
      setSyncNotice({ type: 'success', text: 'Saved new edited copy directly to MongoDB!' });
      showToast('Saved new edited copy to Image Library!', 'success');
    } catch (err) {
      setSyncNotice({ type: 'error', text: `Failed to save copy to MongoDB: ${err?.message || 'server error'}` });
    }
  };

  const handleSaveMetadata = async (oldItem, meta) => {
    try {
      if (oldItem?.id) {
        await mediaLibraryService.updateAsset(oldItem.id, oldItem.src, meta);
      }
      const cached = mediaLibraryService.getCached();
      setLibraryAssets(cached !== null ? cached : await mediaLibraryService.list());
      setSyncNotice({ type: 'success', text: `Saved name & hex metadata for "${meta.name}"!` });
      showToast('Image name & hex code saved!', 'success');
    } catch (err) {
      setSyncNotice({ type: 'error', text: `Failed to save metadata to MongoDB: ${err?.message || 'server error'}` });
    }
  };

  const copyImageUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast('Image URL copied!', 'success');
    } catch {
      showToast('Copy failed', 'error');
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1240px', margin: '0 auto' }}>
      {/* Header & Stats */}
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '18px 20px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ImageIcon size={20} style={{ color: 'var(--primary)' }} />
              <span>Database Image Library</span>
            </h3>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: '800',
                padding: '3px 10px',
                borderRadius: '999px',
                background: 'rgba(234, 88, 12, 0.14)',
                color: '#EA580C'
              }}
            >
              {allImages.length} Total Images
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Manage all Hero, Product, Filament &amp; Library images. Batch upload 10–30+ photos, crop/zoom/cut, or delete across the entire website.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => loadLibrary(true)}
            disabled={isLoadingAssets}
            title="Sync latest images from MongoDB"
            style={{
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12.5px',
              fontWeight: '700',
              cursor: isLoadingAssets ? 'wait' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <RefreshCw size={14} className={isLoadingAssets ? 'animate-spin' : ''} />
            <span>Sync</span>
          </button>

          {selectedSrcs.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                color: '#EF4444',
                border: '1px solid rgba(239, 68, 68, 0.45)',
                borderRadius: '8px',
                padding: '8px 14px',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Trash2 size={14} />
              <span>Delete Selected ({selectedSrcs.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              background: '#EA580C',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '9px',
              padding: '9px 18px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              boxShadow: '0 2px 10px rgba(234, 88, 12, 0.3)'
            }}
          >
            <UploadCloud size={16} />
            <span>Upload 10–30 Images</span>
          </button>
        </div>
      </div>

      {/* Sync / Upload Status Banner */}
      {syncNotice && (
        <div
          style={{
            marginBottom: '14px',
            padding: '10px 14px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            fontSize: '12.5px',
            fontWeight: '600',
            background:
              syncNotice.type === 'success'
                ? 'rgba(16, 185, 129, 0.12)'
                : syncNotice.type === 'warning'
                ? 'rgba(245, 158, 11, 0.14)'
                : 'rgba(239, 68, 68, 0.12)',
            border:
              syncNotice.type === 'success'
                ? '1px solid rgba(16, 185, 129, 0.4)'
                : syncNotice.type === 'warning'
                ? '1px solid rgba(245, 158, 11, 0.45)'
                : '1px solid rgba(239, 68, 68, 0.45)',
            color:
              syncNotice.type === 'success'
                ? '#10B981'
                : syncNotice.type === 'warning'
                ? '#F59E0B'
                : '#EF4444'
          }}
        >
          <span>{syncNotice.text}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: '2px' }}
            aria-label="Dismiss notice"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Optional Color Name & Hex Code Pre-Tag Bar for Uploads */}
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '12px 16px',
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
          <Palette size={16} color="#EA580C" />
          <span>Tag Color Name &amp; Hex Code on Upload (Optional):</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: '1 1 340px', justifyContent: 'flex-end' }}>
          <input
            type="text"
            className="admin-form-input"
            placeholder="Color Name (e.g. Crimson Red)"
            value={uploadColorName}
            onChange={(e) => setUploadColorName(e.target.value)}
            style={{ fontSize: '12px', height: '34px', flex: '1 1 160px', maxWidth: '220px' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(uploadHexCode) ? uploadHexCode : '#DC2626'}
              onChange={(e) => setUploadHexCode(e.target.value.toUpperCase())}
              style={{ width: '34px', height: '34px', padding: '2px', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
              title="Pick Hex Code for uploaded image"
            />
            <input
              type="text"
              className="admin-form-input"
              placeholder="#DC2626"
              value={uploadHexCode}
              onChange={(e) => setUploadHexCode(e.target.value.toUpperCase())}
              style={{ fontSize: '12px', height: '34px', width: '96px', fontFamily: 'monospace' }}
            />
          </div>
          {(uploadColorName || uploadHexCode) && (
            <button
              type="button"
              onClick={() => { setUploadColorName(''); setUploadHexCode(''); }}
              style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '11.5px', fontWeight: '700', cursor: 'pointer', padding: '4px 6px' }}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Multi-Image Dropzone */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          if (e.target.files?.length) processMultiUpload(e.target.files);
          e.target.value = '';
        }}
      />

      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) processMultiUpload(e.dataTransfer.files);
        }}
        onClick={() => fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${isDragging ? '#EA580C' : 'var(--border-color)'}`,
          background: isDragging ? 'rgba(234, 88, 12, 0.08)' : 'var(--bg-card)',
          borderRadius: '14px',
          padding: '18px 16px',
          marginBottom: '18px',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        {uploadProgress ? (
          <div style={{ maxWidth: '420px', margin: '0 auto' }}>
            <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--primary)', marginBottom: '6px' }}>
              Optimizing &amp; Uploading {uploadProgress.done} / {uploadProgress.total} images...
            </div>
            <div style={{ height: '8px', borderRadius: '999px', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.round((uploadProgress.done / Math.max(1, uploadProgress.total)) * 100)}%`,
                  height: '100%',
                  background: '#EA580C',
                  transition: 'width 0.2s ease'
                }}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <UploadCloud size={24} style={{ color: '#EA580C' }} />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                Drag &amp; drop 10, 20 or more images here, or click to select multiple files
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                Auto-compressed &amp; stored strictly in MongoDB (one shared image database for local &amp; live website — zero browser storage)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filters & Search Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '16px'
        }}
      >
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: `All (${allImages.length})` },
            { id: 'library', label: 'Library' },
            { id: 'hero', label: 'Hero Banners' },
            { id: 'product', label: 'Products' },
            { id: 'filament', label: 'Filaments' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => { setFilterScope(tab.id); setVisibleLimit(PAGE_BATCH_SIZE); }}
              style={{
                padding: '7px 13px',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                border: `1px solid ${filterScope === tab.id ? '#EA580C' : 'var(--border-color)'}`,
                background: filterScope === tab.id ? '#EA580C' : 'var(--bg-card)',
                color: filterScope === tab.id ? '#FFFFFF' : 'var(--text-secondary)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="admin-search-wrapper" style={{ width: 'min(100%, 260px)' }}>
          <Search size={15} />
          <input
            type="text"
            className="admin-search-input"
            placeholder="Search images by name or tag..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Images Grid (Paginated 24 per batch for light performance) */}
      {isLoadingAssets ? (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          Loading Image Library...
        </div>
      ) : displayedImages.length === 0 ? (
        <div style={{ padding: '50px 20px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
          No matching images found. Upload new photos above!
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
              gap: '14px'
            }}
          >
            {displayedImages.map((item) => {
              const isSelected = selectedSrcs.includes(item.src);
              return (
                <div
                  key={item.src}
                  style={{
                    background: 'var(--bg-card)',
                    border: `1.5px solid ${isSelected ? '#EA580C' : 'var(--border-color)'}`,
                    borderRadius: '12px',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  {/* Thumbnail Container */}
                  <div style={{ position: 'relative', aspectRatio: '4 / 3', background: '#131317', overflow: 'hidden' }}>
                    <img
                      src={item.src}
                      alt={item.label}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />

                    {/* Select Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelectSrc(item.src)}
                      aria-label={`Select ${item.label}`}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '8px',
                        background: 'rgba(15, 15, 20, 0.78)',
                        color: isSelected ? '#EA580C' : '#FFFFFF',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '6px',
                        width: '26px',
                        height: '26px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      {isSelected ? <CheckSquare size={15} /> : <Square size={15} />}
                    </button>

                    {/* Copy URL Button */}
                    <button
                      type="button"
                      onClick={() => copyImageUrl(item.src)}
                      title="Copy Image URL"
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        background: 'rgba(15, 15, 20, 0.78)',
                        color: '#FFFFFF',
                        border: '1px solid rgba(255,255,255,0.2)',
                        borderRadius: '6px',
                        width: '26px',
                        height: '26px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer'
                      }}
                    >
                      <Copy size={13} />
                    </button>
                  </div>

                  {/* Card Info & Actions */}
                  <div style={{ padding: '10px 11px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                    <div
                      title={item.label}
                      style={{
                        fontSize: '12.5px',
                        fontWeight: '700',
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {item.label}
                    </div>

                    {(item.colorName || item.hexCode) ? (
                      <div
                        onClick={() => setEditingItem(item)}
                        title="Click to edit Color Name or Hex Code"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: 'var(--text-primary)',
                          cursor: 'pointer',
                          maxWidth: '100%'
                        }}
                      >
                        <span
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            backgroundColor: item.hexCode || '#94A3B8',
                            border: '1px solid rgba(0,0,0,0.25)',
                            flexShrink: 0
                          }}
                        />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.colorName || 'Color'}
                        </span>
                        {item.hexCode && (
                          <span style={{ fontFamily: 'monospace', color: 'var(--text-secondary)', fontSize: '10.5px', flexShrink: 0 }}>
                            {item.hexCode}
                          </span>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        style={{
                          alignSelf: 'flex-start',
                          background: 'rgba(0, 102, 204, 0.08)',
                          border: '1px dashed rgba(0, 102, 204, 0.35)',
                          color: '#0066CC',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '10.5px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <Palette size={10} /> + Set Name &amp; Hex
                      </button>
                    )}

                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                      {item.usages.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: 'var(--bg-secondary)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-color)'
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                      {item.usages.includes('Library') && (
                        <span
                          style={{
                            fontSize: '10px',
                            fontWeight: '700',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#10B981',
                            border: '1px solid rgba(16, 185, 129, 0.4)'
                          }}
                        >
                          MongoDB
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '6px', marginTop: 'auto', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
                      <button
                        type="button"
                        onClick={() => setEditingItem(item)}
                        style={{
                          flex: 1,
                          background: '#0284C7',
                          color: '#FFFFFF',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '6px 8px',
                          fontSize: '11.5px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px'
                        }}
                      >
                        <Edit3 size={12} />
                        <span>Edit / Crop</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteImage(item)}
                        title="Delete image across entire website"
                        style={{
                          background: 'rgba(239, 68, 68, 0.12)',
                          color: '#EF4444',
                          border: '1px solid rgba(239, 68, 68, 0.35)',
                          borderRadius: '6px',
                          padding: '6px 9px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredImages.length > visibleLimit && (
            <div style={{ textAlign: 'center', marginTop: '20px' }}>
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + PAGE_BATCH_SIZE)}
                className="admin-action-pill-btn"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Layers size={14} />
                <span>Load More ({filteredImages.length - visibleLimit} remaining)</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Crop / Zoom / Cut Editor Modal */}
      {editingItem && (
        <ImageCanvasEditorModal
          imageItem={editingItem}
          onClose={() => setEditingItem(null)}
          onSaveReplace={handleSaveReplace}
          onSaveCopy={handleSaveCopy}
          onSaveMetadata={handleSaveMetadata}
          showToast={showToast}
        />
      )}

      {/* 2-Step Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="admin-modal-overlay" onClick={() => !deleteConfirm.isDeleting && setDeleteConfirm(null)}>
          <div className="admin-modal-box" style={{ maxWidth: '440px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#EF4444' }}>
                <Trash2 size={18} />
                <span>
                  {deleteConfirm.step === 1
                    ? 'Confirm Delete (1 / 2)'
                    : 'Final Delete Warning (2 / 2)'}
                </span>
              </h3>
              <button
                type="button"
                className="btn-table-icon"
                onClick={() => !deleteConfirm.isDeleting && setDeleteConfirm(null)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {deleteConfirm.mode === 'single' && deleteConfirm.item && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--bg-secondary)', padding: '10px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <img
                    src={deleteConfirm.item.src}
                    alt={deleteConfirm.item.label}
                    style={{ width: '56px', height: '56px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {deleteConfirm.item.label}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Used in: {deleteConfirm.item.usages.join(', ')}
                    </div>
                  </div>
                </div>
              )}

              {deleteConfirm.step === 1 ? (
                <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--text-primary)', lineHeight: 1.5 }}>
                  {deleteConfirm.mode === 'single'
                    ? 'Kya aap is image ko delete karna chahte hain? Aage badhne ke liye Step 2 par ek aur baar confirm karna hoga.'
                    : `Kya aap ${deleteConfirm.count} selected images ko delete karna chahte hain? Aage badhne ke liye Step 2 par final confirm karna hoga.`}
                </p>
              ) : (
                <div
                  style={{
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    borderRadius: '10px',
                    padding: '12px',
                    fontSize: '13px',
                    color: '#EF4444',
                    fontWeight: '700',
                    lineHeight: 1.5
                  }}
                >
                  Final Confirmation (2/2): Delete karne par yeh{' '}
                  {deleteConfirm.mode === 'single' ? 'image' : `${deleteConfirm.count} images`}{' '}
                  poori website (Hero Banners, Products, Filaments &amp; Database Library) se permanently remove ho jayegi!
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <button
                type="button"
                disabled={deleteConfirm.isDeleting}
                onClick={() => setDeleteConfirm(null)}
                className="admin-action-pill-btn"
              >
                Cancel
              </button>

              {deleteConfirm.step === 1 ? (
                <button
                  type="button"
                  onClick={() => setDeleteConfirm((prev) => (prev ? { ...prev, step: 2 } : null))}
                  style={{
                    background: '#F97316',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '9px 16px',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  Delete (1/2) →
                </button>
              ) : (
                <button
                  type="button"
                  disabled={deleteConfirm.isDeleting}
                  onClick={executeConfirmedDelete}
                  style={{
                    background: '#EF4444',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '9px 16px',
                    fontSize: '13px',
                    fontWeight: '800',
                    cursor: deleteConfirm.isDeleting ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Trash2 size={14} />
                  <span>{deleteConfirm.isDeleting ? 'Deleting...' : 'Confirm Delete (2/2)'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMediaLibrary;

