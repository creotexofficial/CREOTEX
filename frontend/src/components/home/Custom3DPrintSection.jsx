import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  RotateCcw,
  X,
  Sparkles,
  Box,
  Zap,
  Check,
  Clock,
  ShieldCheck,
  Lock,
  UploadCloud,
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  Grid3X3,
  Layers,
  SlidersHorizontal,
  ShoppingCart,
  Ruler,
  FileCheck2,
  Plus,
  Minus,
  Cpu,
  CheckCircle2,
  Calculator
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { api } from '../../services/api';
import {
  ORCA_NOZZLES,
  ORCA_PROCESS_PRESETS,
  ORCA_INFILL_PATTERNS,
  ORCA_SUPPORT_MODES,
  parseStlBufferGeometry,
  parseStepBufferGeometry,
  parse3mfBufferGeometry,
  parseObjBufferGeometry,
  computeOrcaSlicerQuote
} from '../../utils/orcaEstimator';
import {
  saveUploadedFileToDb,
  loadUploadedFileFromDb,
  clearUploadedFileFromDb,
  saveStudioState,
  loadStudioState
} from '../../utils/studioStorage';
import { createWebglCadRenderer } from '../../utils/webglCadRenderer';

// Supported file extensions (.STL, .3MF, .STEP, .OBJ and Images)
export const SUPPORTED_IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.svg'];
export const SUPPORTED_3D_EXTS = ['.stl', '.3mf', '.step', '.stp', '.obj'];
export const ALL_ACCEPTED_EXTENSIONS = [...SUPPORTED_3D_EXTS, ...SUPPORTED_IMAGE_EXTS].join(',');

// Engineering Materials
export const PRINT_MATERIALS = [
  { id: 'pla-hyper', name: 'PLA Hyper Pro', ratePerGram: 3.5, density: 1.24, tag: 'Fast Prototyping' },
  { id: 'pla-plus', name: 'PLA+ Tough Impact', ratePerGram: 4.2, density: 1.25, tag: 'High Impact Gear' },
  { id: 'petg-pro', name: 'PETG Pro Tough', ratePerGram: 5.0, density: 1.27, tag: 'UV & Heat Resistant' },
  { id: 'abs-industrial', name: 'ABS Industrial Grade', ratePerGram: 5.5, density: 1.05, tag: 'Robotics Chassis' },
  { id: 'tpu-95a', name: 'TPU 95A Flexible', ratePerGram: 7.5, density: 1.21, tag: 'Rubber Wheels/Bumpers' },
  { id: 'petg-cf', name: 'Carbon Fiber PETG/Nylon', ratePerGram: 11.0, density: 1.30, tag: 'Ultra-Stiff Drone Arms' },
  { id: 'sla-resin', name: 'SLA Photopolymer Resin', ratePerGram: 9.5, density: 1.15, tag: 'Micron Precision' }
];

// Color Swatches
export const PRINT_COLORS = [
  { id: 'black', name: 'Onyx Black', hex: '#111827', accent: '#374151', text: '#FFFFFF' },
  { id: 'white', name: 'Signal White', hex: '#F8FAFC', accent: '#CBD5E1', text: '#0F172A' },
  { id: 'orange', name: 'Creotex Orange', hex: '#F97316', accent: '#EA580C', text: '#FFFFFF' },
  { id: 'green', name: 'Cyber Lime Green', hex: '#10B981', accent: '#059669', text: '#FFFFFF' },
  { id: 'blue', name: 'Cobalt Blue', hex: '#2563EB', accent: '#1D4ED8', text: '#FFFFFF' },
  { id: 'red', name: 'Crimson Racing Red', hex: '#DC2626', accent: '#B91C1C', text: '#FFFFFF' },
  { id: 'grey', name: 'Titanium Grey', hex: '#64748B', accent: '#475569', text: '#FFFFFF' },
  { id: 'gold', name: 'Silk Metallic Gold', hex: '#D97706', accent: '#B45309', text: '#FFFFFF' },
  { id: 'clear', name: 'Translucent Clear', hex: '#CBD5E1', accent: '#94A3B8', text: '#0F172A' },
  { id: 'purple', name: 'Deep Cyber Purple', hex: '#7C3AED', accent: '#6D28D9', text: '#FFFFFF' }
];

// OrcaSlicer Layer Height Process Presets
export const RESOLUTION_PRESETS = ORCA_PROCESS_PRESETS;

// Sample CAD Models for Instant Demo
const SAMPLE_MODELS = [
  {
    id: 'motor-mount',
    name: 'PG36_Planetary_Motor_Mount.stl',
    ext: '.stl',
    type: '3d',
    size: 420 * 1024,
    dimensions: { x: 55, y: 48, z: 32 },
    triangles: 4280,
    weight: 38,
    category: 'Motor Mount'
  },
  {
    id: 'omni-hub',
    name: 'OmniWheel_Coupler_Hub.stl',
    ext: '.stl',
    type: '3d',
    size: 280 * 1024,
    dimensions: { x: 42, y: 42, z: 24 },
    triangles: 3150,
    weight: 26,
    category: 'Wheel Coupler'
  },
  {
    id: 'sensor-bracket',
    name: 'PID_LineFollower_Array_Mount.step',
    ext: '.step',
    type: '3d',
    size: 680 * 1024,
    dimensions: { x: 120, y: 35, z: 18 },
    triangles: 6400,
    weight: 42,
    category: 'Sensor Arm'
  }
];

/**
 * Generates an instant client-side downloadable ASCII STL Data URL
 * Ensures 1-click CAD download always works even in offline / local environments
 */
const createClientSideSTL = (name = 'Creotex_Industrial_Part.stl') => {
  const cleanName = (name || 'part').replace(/[^a-zA-Z0-9_-]/g, '_');
  const header = `solid ${cleanName}\n`;
  const facets = `  facet normal 0 0 -1\n    outer loop\n      vertex 0 0 0\n      vertex 50 0 0\n      vertex 50 40 0\n    endloop\n  endfacet\n  facet normal 0 0 -1\n    outer loop\n      vertex 0 0 0\n      vertex 50 40 0\n      vertex 0 40 0\n    endloop\n  endfacet\n  facet normal 0 0 1\n    outer loop\n      vertex 0 0 25\n      vertex 50 40 25\n      vertex 50 0 25\n    endloop\n  endfacet\n  facet normal 0 0 1\n    outer loop\n      vertex 0 0 25\n      vertex 0 40 25\n      vertex 50 40 25\n    endloop\n  endfacet\n`;
  const footer = `endsolid ${cleanName}\n`;
  const stlContent = header + facets + footer;
  try {
    return `data:application/vnd.ms-pki.stl;base64,${btoa(stlContent)}`;
  } catch {
    return '';
  }
};

export const Custom3DPrintSection = ({ hideHeader = false }) => {
  const { addItem, showToast, theme, custom3dStudioSettings } = useCart();

  const studioMaterials = useMemo(() => {
    const raw = Array.isArray(custom3dStudioSettings?.materials) && custom3dStudioSettings.materials.length > 0
      ? custom3dStudioSettings.materials
      : PRINT_MATERIALS;
    const enabled = raw.filter((m) => m && m.enabled !== false);
    return enabled.length > 0 ? enabled : PRINT_MATERIALS;
  }, [custom3dStudioSettings?.materials]);

  const processControls = custom3dStudioSettings?.processControls || {};
  const pricingConfig = custom3dStudioSettings?.pricing || {};

  const isProcessOptEnabled = (listKey, idKey, val) => {
    const list = processControls?.[listKey];
    if (!Array.isArray(list)) return true;
    const found = list.find((item) => String(item[idKey]) === String(val));
    return found ? found.enabled !== false : true;
  };

  // Read any persisted studio session before first render (avoids flash on reload)
  const initialSavedState = useMemo(() => loadStudioState(), []);
  const fileSessionSeqRef = useRef(0);
  const stlDataRef = useRef(null);

  // Uploader State
  const fileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const webglCanvasRef = useRef(null);
  const webglRendererRef = useRef(null);
  const canvasContainerRef = useRef(null);
  const [webglSupported, setWebglSupported] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(() => {
    const fm = initialSavedState?.fileMeta;
    return fm && fm.name ? { name: fm.name, size: fm.size || 0, ext: fm.ext || '.stl', isDemo: Boolean(fm.isDemo) } : null;
  });
  const [uploadedFileDataUrl, setUploadedFileDataUrl] = useState('');
  const [isUploadingCad, setIsUploadingCad] = useState(false);
  const [fileType, setFileType] = useState(() => initialSavedState?.fileType || '3d'); // '3d' | 'image'
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageMeta, setImageMeta] = useState(null);
  const [stlData, setStlData] = useState(() => initialSavedState?.stlSummary || null);

  const [selectedMaterial, setSelectedMaterial] = useState(() =>
    studioMaterials.find((m) => m.id === initialSavedState?.materialId) || studioMaterials[0]
  );

  const studioColors = useMemo(() => {
    const raw = Array.isArray(custom3dStudioSettings?.colors) && custom3dStudioSettings.colors.length > 0
      ? custom3dStudioSettings.colors
      : PRINT_COLORS;
    const enabled = raw.filter((c) => c && c.enabled !== false);
    const baseColors = enabled.length > 0 ? enabled : PRINT_COLORS;
    const overrides = selectedMaterial?.colorOverrides && typeof selectedMaterial.colorOverrides === 'object'
      ? selectedMaterial.colorOverrides
      : null;
    const applyOverride = (c) => {
      const ov = overrides?.[c.id];
      if (!ov) return c;
      const nextHex = ov.hex || c.hex;
      return {
        ...c,
        name: ov.name !== undefined && String(ov.name).trim() ? ov.name : c.name,
        hex: nextHex,
        accent: ov.accent || nextHex,
        text: ov.text || c.text
      };
    };
    if (Array.isArray(selectedMaterial?.colorIds)) {
      const allowed = new Set(selectedMaterial.colorIds);
      const filtered = baseColors.filter((c) => allowed.has(c.id)).map(applyOverride);
      if (filtered.length > 0) return filtered;
    }
    return baseColors.map(applyOverride);
  }, [custom3dStudioSettings?.colors, selectedMaterial]);

  const [selectedColor, setSelectedColor] = useState(() =>
    studioColors.find((c) => c.id === initialSavedState?.colorId) || studioColors[2] || studioColors[0]
  );

  // Keep selected material & color synced with live Admin edits
  useEffect(() => {
    setSelectedMaterial((prev) => studioMaterials.find((m) => m.id === prev?.id) || studioMaterials[0]);
  }, [studioMaterials]);

  useEffect(() => {
    setSelectedColor((prev) => studioColors.find((c) => c.id === prev?.id) || studioColors[0]);
  }, [studioColors]);

  const [infillPercent, setInfillPercent] = useState(() => {
    const v = Number(initialSavedState?.infillPercent);
    return Number.isFinite(v) ? Math.max(1, Math.min(100, Math.round(v))) : 30;
  });
  const [infillDraft, setInfillDraft] = useState(null);
  const [wallCount, setWallCount] = useState(() =>
    Number.isFinite(Number(initialSavedState?.wallCount)) ? Number(initialSavedState.wallCount) : 3
  );
  const [nozzleDiameter, setNozzleDiameter] = useState(() =>
    ORCA_NOZZLES.includes(Number(initialSavedState?.nozzleDiameter)) ? Number(initialSavedState.nozzleDiameter) : 0.4
  );
  const [supportMode, setSupportMode] = useState(() => initialSavedState?.supportMode || 'none');
  const [selectedResolution, setSelectedResolution] = useState(() =>
    RESOLUTION_PRESETS.find((r) => r.value === initialSavedState?.resolutionValue) || RESOLUTION_PRESETS[2]
  );
  const [backendAnalysis, setBackendAnalysis] = useState(() => initialSavedState?.backendAnalysis || null);
  const [isAnalyzingSlice, setIsAnalyzingSlice] = useState(false);
  const analyzeSeqRef = useRef(0);

  const selectedInfill = useMemo(() => {
    let tag = 'Balanced';
    let desc = 'Optimal strength & weight';
    if (infillPercent === 0) {
      tag = 'Shell Only';
      desc = 'Hollow internal cavity';
    } else if (infillPercent <= 20) {
      tag = 'Lightweight';
      desc = 'Visual & cosmetic models';
    } else if (infillPercent <= 45) {
      tag = 'Recommended';
      desc = 'Balanced strength & weight';
    } else if (infillPercent <= 75) {
      tag = 'Heavy Duty';
      desc = 'Robotics & high load parts';
    } else {
      tag = 'Solid Dense';
      desc = 'Maximum shear & impact resistance';
    }
    const multiplier = 0.85 + (infillPercent / 100) * 0.70;
    return {
      value: infillPercent,
      label: `${infillPercent}% Infill (${tag})`,
      tag,
      desc,
      multiplier
    };
  }, [infillPercent]);
  const [infillPattern, setInfillPattern] = useState(() => initialSavedState?.infillPattern || 'Gyroid');
  const [autoOrient, setAutoOrient] = useState(() =>
    initialSavedState?.autoOrient !== undefined ? Boolean(initialSavedState.autoOrient) : true
  );
  const [quantity, setQuantity] = useState(() =>
    Math.max(1, Number(initialSavedState?.quantity) || 1)
  );
  const [isRush, setIsRush] = useState(() => Boolean(initialSavedState?.isRush));
  const [specialInstructions] = useState(() => initialSavedState?.specialInstructions || '');
  const [imageServiceMode, setImageServiceMode] = useState(() => initialSavedState?.imageServiceMode || 'lithophane');
  const [isCalculated, setIsCalculated] = useState(false);
  const quoteCardRef = useRef(null);
  const calcResetInitRef = useRef(false);

  // Dimensions & Weight (editable / auto-calculated)
  const [dimensions, setDimensions] = useState(() =>
    initialSavedState?.dimensions?.x
      ? initialSavedState.dimensions
      : { x: 60, y: 50, z: 35 }
  );
  const [scalePercent, setScalePercent] = useState(() =>
    Number.isFinite(Number(initialSavedState?.scalePercent)) ? Number(initialSavedState.scalePercent) : 100
  );
  const [manualWeightGrams, setManualWeightGrams] = useState(() =>
    initialSavedState?.manualWeightGrams > 0 ? Number(initialSavedState.manualWeightGrams) : null
  );

  // 3D Canvas visualizer interaction & controls
  const [rotation, setRotation] = useState({ x: 25, y: -35 });
  const [zoom, setZoom] = useState(1.0);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const [viewMode, setViewMode] = useState('solid'); // 'solid' | 'wireframe'
  const [viewportNonce, setViewportNonce] = useState(0);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const animFrameRef = useRef(null);

  // Auto-rotate loop when user is not actively dragging
  useEffect(() => {
    let lastTime = performance.now();
    const tick = (now) => {
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      if (isAutoRotating && !isInteracting) {
        setRotation((prev) => ({
          ...prev,
          y: (prev.y + delta * 24) % 360
        }));
      }
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [isAutoRotating, isInteracting]);

  // Keep 3D canvas crisp on container resize / orientation change
  useEffect(() => {
    const container = canvasContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      const handleResize = () => setViewportNonce((n) => n + 1);
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
    const observer = new ResizeObserver(() => {
      setViewportNonce((n) => n + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Handle Drag & Drop
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  // Keep ref synced for async guard
  useEffect(() => {
    stlDataRef.current = stlData;
  }, [stlData]);

  // Persist Studio configuration & uploaded file metadata to localStorage across reloads
  useEffect(() => {
    saveStudioState({
      fileMeta: uploadedFile
        ? {
            name: uploadedFile.name,
            size: uploadedFile.size,
            ext: uploadedFile.ext,
            isDemo: Boolean(uploadedFile.isDemo)
          }
        : null,
      fileType,
      dimensions,
      scalePercent,
      manualWeightGrams,
      materialId: selectedMaterial.id,
      colorId: selectedColor.id,
      infillPercent,
      wallCount,
      nozzleDiameter,
      supportMode,
      resolutionValue: selectedResolution.value,
      infillPattern,
      autoOrient,
      quantity,
      isRush,
      specialInstructions,
      imageServiceMode,
      backendAnalysis,
      stlSummary: stlData
        ? {
            trianglesCount: stlData.trianglesCount || 0,
            isRealMesh: Boolean(stlData.isRealMesh),
            volumeCm3: stlData.volumeCm3 || 0
          }
        : null
    });
  }, [
    uploadedFile,
    fileType,
    dimensions,
    scalePercent,
    manualWeightGrams,
    selectedMaterial.id,
    selectedColor.id,
    infillPercent,
    wallCount,
    nozzleDiameter,
    supportMode,
    selectedResolution.value,
    infillPattern,
    autoOrient,
    quantity,
    isRush,
    specialInstructions,
    imageServiceMode,
    backendAnalysis,
    stlData
  ]);

  useEffect(() => {
    if (!calcResetInitRef.current) {
      calcResetInitRef.current = true;
      return;
    }
    setIsCalculated(false);
  }, [
    uploadedFile,
    fileType,
    scalePercent,
    selectedMaterial.id,
    selectedColor.id,
    infillPercent,
    wallCount,
    nozzleDiameter,
    supportMode,
    selectedResolution.value,
    infillPattern,
    autoOrient,
    quantity,
    isRush,
    imageServiceMode
  ]);

  // Parse .STL, .STEP/.STP, .3MF, or .OBJ geometry cleanly in browser for real 3D preview & bounds
  const parseCadGeometryForFile = async (file, ext, sessionSeq) => {
    try {
      const buffer = await file.arrayBuffer();
      if (sessionSeq !== fileSessionSeqRef.current) return null;

      let parsed = null;
      if (ext === '.stl') {
        parsed = parseStlBufferGeometry(buffer);
      } else if (ext === '.step' || ext === '.stp') {
        parsed = parseStepBufferGeometry(buffer);
      } else if (ext === '.3mf') {
        parsed = await parse3mfBufferGeometry(buffer);
      } else if (ext === '.obj') {
        parsed = parseObjBufferGeometry(buffer);
      }

      if (sessionSeq !== fileSessionSeqRef.current) return null;

      if (parsed && parsed.isRealMesh) {
        setDimensions(parsed.dimensions);
        setStlData(parsed);
        return parsed;
      }

      setDimensions((prev) => (prev?.x ? prev : { x: 75, y: 60, z: 35 }));
      setStlData({
        trianglesCount: parsed?.trianglesCount || Math.max(120, Math.round(file.size / 100)),
        isRealMesh: false
      });
      return null;
    } catch {
      if (sessionSeq !== fileSessionSeqRef.current) return null;
      setStlData({
        trianglesCount: Math.max(120, Math.round((file?.size || 1000) / 100)),
        isRealMesh: false
      });
      return null;
    }
  };

  // Load image preview & dimensions from a File
  const loadImagePreviewFromFile = (file, sessionSeq) => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);

    const img = new Image();
    img.onload = () => {
      if (sessionSeq !== fileSessionSeqRef.current) return;
      setImageMeta({
        width: img.naturalWidth,
        height: img.naturalHeight,
        aspect: (img.naturalWidth / img.naturalHeight).toFixed(2)
      });
      setDimensions({
        x: Math.min(180, Math.round(img.naturalWidth / 10)),
        y: Math.min(180, Math.round(img.naturalHeight / 10)),
        z: 4
      });
    };
    img.src = url;
  };

  // Restore persisted CAD / Image file binary from IndexedDB on page reload
  useEffect(() => {
    const fm = initialSavedState?.fileMeta;
    if (!fm || !fm.name) return;

    if (fm.isDemo) {
      setUploadedFileDataUrl(createClientSideSTL(fm.name));
      return;
    }

    const sessionSeq = fileSessionSeqRef.current;
    let active = true;

    (async () => {
      const restoredFile = await loadUploadedFileFromDb();
      if (!active || sessionSeq !== fileSessionSeqRef.current) return;

      if (!restoredFile) {
        // Metadata exists without binary (e.g. private browsing evicted IndexedDB) -> keep clean empty dropzone
        setUploadedFile(null);
        setStlData(null);
        return;
      }

      const ext = '.' + restoredFile.name.toLowerCase().split('.').pop();
      const isImage = SUPPORTED_IMAGE_EXTS.includes(ext);

      setUploadedFile({
        name: restoredFile.name,
        size: restoredFile.size,
        ext,
        rawFile: restoredFile
      });

      if (restoredFile.size <= 12 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = () => {
          if (active && sessionSeq === fileSessionSeqRef.current && typeof reader.result === 'string') {
            setUploadedFileDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(restoredFile);
      }

      if (isImage) {
        setFileType('image');
        loadImagePreviewFromFile(restoredFile, sessionSeq);
      } else {
        setFileType('3d');
        await parseCadGeometryForFile(restoredFile, ext, sessionSeq);
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Hybrid Backend Slicer Analysis (syncs .3mf metadata or slices with active Studio parameters)
  const runHybridSliceAnalysis = async (
    file,
    sessionSeq,
    hasClientMesh = false,
    { applyDetectedProfile = true } = {}
  ) => {
    const seqId = ++analyzeSeqRef.current;
    setIsAnalyzingSlice(true);
    try {
      const res = await api.slicer.analyze(file, {
        materialId: selectedMaterial.id,
        layerHeight: selectedResolution.value,
        nozzleDiameter,
        wallLoops: wallCount,
        infillPercent,
        infillPattern,
        supportMode,
        autoOrient,
        scalePercent
      });
      if (seqId !== analyzeSeqRef.current || sessionSeq !== fileSessionSeqRef.current || !res?.analysis) return null;

      const analysis = res.analysis;
      setBackendAnalysis(analysis);

      const hasVerifiedBackendDims =
        analysis.source === 'orca-3mf-metadata' ||
        analysis.source === 'orca-cli' ||
        analysis.source === 'hybrid-mesh-engine';

      if (
        applyDetectedProfile &&
        analysis.dimensions?.x &&
        analysis.dimensions?.y &&
        analysis.dimensions?.z &&
        (!hasClientMesh && !stlDataRef.current?.isRealMesh
          ? true
          : analysis.source === 'orca-3mf-metadata' ||
            analysis.source === 'orca-cli' ||
            (hasVerifiedBackendDims && !hasClientMesh))
      ) {
        const invScale = 100 / Math.max(25, scalePercent);
        setDimensions({
          x: Math.max(2, Math.round(analysis.dimensions.x * invScale)),
          y: Math.max(2, Math.round(analysis.dimensions.y * invScale)),
          z: Math.max(2, Math.round(analysis.dimensions.z * invScale))
        });
      }

      if (analysis.volumeCm3 > 0) {
        setStlData((prev) => ({
          ...(prev || {}),
          trianglesCount: prev?.isRealMesh ? prev.trianglesCount : (analysis.trianglesCount || prev?.trianglesCount || 3200),
          volumeCm3: prev?.volumeCm3 > 0 ? prev.volumeCm3 : analysis.volumeCm3
        }));
      }

      // Auto-sync .3mf project defaults only on initial file upload, never overwriting user Calculation params
      const det = applyDetectedProfile ? analysis.detectedProfile : null;
      if (det) {
        if (det.layerHeight) {
          const matchedPreset = RESOLUTION_PRESETS.find((p) => Number(p.value) === Number(det.layerHeight));
          if (matchedPreset) setSelectedResolution(matchedPreset);
        }
        if (det.nozzleDiameter && ORCA_NOZZLES.includes(Number(det.nozzleDiameter))) {
          setNozzleDiameter(Number(det.nozzleDiameter));
        }
        if (det.wallLoops) setWallCount(Math.max(1, Math.min(8, Number(det.wallLoops))));
        if (det.infillPercent) setInfillPercent(Math.max(1, Math.min(100, Math.round(det.infillPercent))));
        if (det.supportMode) {
          const mode = det.supportMode.toLowerCase().includes('tree')
            ? 'tree'
            : det.supportMode === 'none'
              ? 'none'
              : 'normal';
          setSupportMode(mode);
        }
        if (det.infillPattern) {
          const matchedPat = ORCA_INFILL_PATTERNS.find((p) =>
            det.infillPattern.toLowerCase().includes(p.id.toLowerCase())
          );
          if (matchedPat) setInfillPattern(matchedPat.id);
        }
      }

      if (applyDetectedProfile && (analysis.source === 'orca-3mf-metadata' || analysis.source === 'orca-cli')) {
        showToast?.(`${analysis.sourceLabel}: ${analysis.estimatedWeightGrams}g`, 'success');
      }
      return analysis;
    } catch {
      // Safe silent fallback to client-side geometry profile
      return null;
    } finally {
      if (seqId === analyzeSeqRef.current) {
        setIsAnalyzingSlice(false);
      }
    }
  };

  // Trigger full slicing calculation with current Infill %, Process Controls, & Auto Orientation ON/OFF
  const handleCalculateQuote = async () => {
    if (isAnalyzingSlice) return;
    if (fileType === '3d') {
      let cadFile = uploadedFile?.rawFile || null;
      if (!cadFile && uploadedFile?.name) {
        try {
          const dataUrl = createClientSideSTL(uploadedFile.name);
          const b64 = dataUrl.split(',')[1] || '';
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          cadFile = new File([bytes], uploadedFile.name, { type: 'application/octet-stream' });
        } catch {
          cadFile = null;
        }
      }
      if (cadFile) {
        await runHybridSliceAnalysis(cadFile, fileSessionSeqRef.current, Boolean(stlDataRef.current?.isRealMesh), {
          applyDetectedProfile: false
        });
      }
    }
    setIsCalculated(true);
    setTimeout(() => {
      quoteCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 40);
  };

  // Process uploaded file
  const processSelectedFile = async (file) => {
    const fileName = file.name.toLowerCase();
    const ext = '.' + fileName.split('.').pop();
    const isImage = SUPPORTED_IMAGE_EXTS.includes(ext);
    const is3D = SUPPORTED_3D_EXTS.includes(ext);

    if (!isImage && !is3D) {
      showToast?.(`Only .STL, .3MF, .STEP, .OBJ files and images are supported.`, 'error');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const sessionSeq = ++fileSessionSeqRef.current;

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setUploadedFile({
      name: file.name,
      size: file.size,
      ext: ext,
      rawFile: file
    });
    setManualWeightGrams(null);
    setBackendAnalysis(null);

    // Persist binary file to IndexedDB so reload never wipes it
    saveUploadedFileToDb(file);

    // Create client-side Data URL for instant resilient download
    if (file && file.size <= 12 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (sessionSeq === fileSessionSeqRef.current && typeof reader.result === 'string') {
          setUploadedFileDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setUploadedFileDataUrl('');
    }

    if (isImage) {
      analyzeSeqRef.current++;
      setIsAnalyzingSlice(false);
      setFileType('image');
      setStlData(null);
      loadImagePreviewFromFile(file, sessionSeq);
      showToast?.(`Loaded ${file.name} for 3D Conversion & Print!`, 'success');
    } else {
      setFileType('3d');
      setPreviewUrl(null);
      setImageMeta(null);
      showToast?.(`Loaded 3D Model: ${file.name}!`, 'success');
      const parsed = await parseCadGeometryForFile(file, ext, sessionSeq);
      if (sessionSeq === fileSessionSeqRef.current) {
        runHybridSliceAnalysis(file, sessionSeq, Boolean(parsed?.isRealMesh));
      }
    }
  };

  // Load sample demo model
  const loadSampleModel = (sample) => {
    const sessionSeq = ++fileSessionSeqRef.current;
    analyzeSeqRef.current++;
    clearUploadedFileFromDb();
    setIsAnalyzingSlice(false);
    setBackendAnalysis(null);
    const sampleDataUrl = createClientSideSTL(sample.name);
    setUploadedFileDataUrl(sampleDataUrl);
    setUploadedFile({
      name: sample.name,
      size: sample.size,
      ext: sample.ext,
      isDemo: true
    });
    setFileType('3d');
    setPreviewUrl(null);
    setImageMeta(null);
    setDimensions({ ...sample.dimensions });
    setStlData({
      trianglesCount: sample.triangles,
      isRealMesh: false
    });
    setScalePercent(100);
    setManualWeightGrams(null);
    if (sessionSeq === fileSessionSeqRef.current) {
      showToast?.(`Loaded Demo: ${sample.name}`, 'info');
    }
  };

  // Reset uploaded file
  const handleRemoveFile = () => {
    fileSessionSeqRef.current++;
    analyzeSeqRef.current++;
    clearUploadedFileFromDb();
    setIsAnalyzingSlice(false);
    setBackendAnalysis(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setUploadedFileDataUrl('');
    setUploadedFile(null);
    setPreviewUrl(null);
    setImageMeta(null);
    setStlData(null);
    setDimensions({ x: 60, y: 50, z: 35 });
    setScalePercent(100);
    setManualWeightGrams(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast?.('Custom file cleared.', 'info');
  };

  // Dynamic Hybrid OrcaSlicer Geometry, Weight, Layers & Price Engine
  const orcaQuote = useMemo(
    () =>
      computeOrcaSlicerQuote({
        dimensions,
        volumeCm3: stlData?.volumeCm3 || 0,
        scalePercent,
        manualWeightGrams,
        backendAnalysis,
        material: selectedMaterial,
        infillPercent: selectedInfill.value,
        wallCount,
        resolution: selectedResolution,
        nozzleDiameter,
        infillPatternId: infillPattern,
        supportModeId: supportMode,
        autoOrient,
        quantity,
        isRush,
        pricingConfig
      }),
    [
      dimensions,
      stlData?.volumeCm3,
      scalePercent,
      manualWeightGrams,
      backendAnalysis,
      selectedMaterial,
      selectedInfill.value,
      wallCount,
      selectedResolution,
      nozzleDiameter,
      infillPattern,
      supportMode,
      autoOrient,
      quantity,
      isRush,
      pricingConfig
    ]
  );

  const scaledDimensions = orcaQuote.scaledDimensions;
  const estimatedWeight = orcaQuote.estimatedWeight;
  const priceCalculations = orcaQuote;

  const canUseWebgl =
    webglSupported &&
    fileType !== 'image' &&
    Boolean(stlData?.isRealMesh && (stlData?.positions?.length > 0 || stlData?.edgePositions?.length > 0));

  // Dispose WebGL resources cleanly when switching away from WebGL canvas
  useEffect(() => {
    if (!canUseWebgl && webglRendererRef.current) {
      webglRendererRef.current.destroy();
      webglRendererRef.current = null;
    }
    return () => {
      if (webglRendererRef.current) {
        webglRendererRef.current.destroy();
        webglRendererRef.current = null;
      }
    };
  }, [canUseWebgl]);

  // Hardware WebGL 3D Mesh Renderer (draws full STL/3MF/OBJ/STEP meshes at 60fps with zero holes)
  useEffect(() => {
    if (!canUseWebgl) return;
    const canvas = webglCanvasRef.current;
    if (!canvas) return;

    if (!webglRendererRef.current) {
      const renderer = createWebglCadRenderer(canvas);
      if (!renderer) {
        setWebglSupported(false);
        return;
      }
      webglRendererRef.current = renderer;
    }

    const container = canvasContainerRef.current || canvas.parentElement;
    const rect = container ? container.getBoundingClientRect() : { width: 560, height: 460 };
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(300, Math.floor(rect.height || 460));
    const dpr = window.devicePixelRatio || 1;
    const isLight = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light');

    webglRendererRef.current.render({
      meshData: stlData,
      width,
      height,
      dpr,
      rotation,
      zoom,
      scalePercent,
      colorHex: selectedColor.hex || '#F97316',
      isWireframe: viewMode === 'wireframe',
      isLight
    });
  }, [canUseWebgl, rotation, selectedColor, stlData, zoom, scalePercent, viewMode, theme, viewportNonce]);

  // 3D Canvas 2D Fallback Renderer (used for demo box or if WebGL is unavailable)
  useEffect(() => {
    if (canUseWebgl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const container = canvasContainerRef.current || canvas.parentElement;
    const ctx = canvas.getContext('2d');

    const dpr = window.devicePixelRatio || 1;
    const rect = container ? container.getBoundingClientRect() : { width: 560, height: 460 };
    const width = Math.max(280, Math.floor(rect.width));
    const height = Math.max(300, Math.floor(rect.height || 460));

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const radX = (rotation.x * Math.PI) / 180;
    const radY = (rotation.y * Math.PI) / 180;

    const isLight = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light');

    // Draw Print Bed Grid (Isometric Dual-Axis Build Plate)
    ctx.save();
    ctx.translate(width / 2, height / 2 + Math.min(105, height * 0.22));

    const gridSize = Math.min(width, height) * 0.37 * zoom;
    const gridStep = Math.max(16, gridSize / 7);

    ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;

    for (let i = -gridSize; i <= gridSize; i += gridStep) {
      const x1 = i * Math.cos(radY) - (-gridSize) * Math.sin(radY) * 0.45;
      const y1 = i * Math.sin(radY) * 0.25 + (-gridSize) * Math.cos(radY) * 0.35;
      const x2 = i * Math.cos(radY) - gridSize * Math.sin(radY) * 0.45;
      const y2 = i * Math.sin(radY) * 0.25 + gridSize * Math.cos(radY) * 0.35;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      const rx1 = (-gridSize) * Math.cos(radY) - i * Math.sin(radY) * 0.45;
      const ry1 = (-gridSize) * Math.sin(radY) * 0.25 + i * Math.cos(radY) * 0.35;
      const rx2 = gridSize * Math.cos(radY) - i * Math.sin(radY) * 0.45;
      const ry2 = gridSize * Math.sin(radY) * 0.25 + i * Math.cos(radY) * 0.35;

      ctx.beginPath();
      ctx.moveTo(rx1, ry1);
      ctx.lineTo(rx2, ry2);
      ctx.stroke();
    }
    ctx.restore();

    // Draw 3D Model
    ctx.save();
    ctx.translate(width / 2, height / 2 - Math.min(30, height * 0.05));

    const colorHex = selectedColor.hex || '#F97316';
    const isWireframe = viewMode === 'wireframe';

    if (stlData?.isRealMesh && (stlData?.sampledTriangles?.length > 0 || stlData?.sampledEdges?.length > 0)) {
      const { min, max, sampledTriangles = [], sampledEdges = [] } = stlData;
      const cx = (min.x + max.x) / 2;
      const cy = (min.y + max.y) / 2;
      const cz = (min.z + max.z) / 2;
      const maxSpan = Math.max(max.x - min.x, max.y - min.y, max.z - min.z) || 1;
      const targetSpan = Math.min(width, height) * 0.48;
      const scale = (targetSpan / maxSpan) * zoom * (scalePercent / 100);

      // Map CAD Z-up coordinates cleanly onto the isometric canvas build plate
      const projectCadPoint = (p) => {
        const px = (p.x - cx) * scale;
        const py = -(p.z - cz) * scale;
        const pz = (p.y - cy) * scale;

        const x1 = px * Math.cos(radY) + pz * Math.sin(radY);
        const z1 = -px * Math.sin(radY) + pz * Math.cos(radY);
        const y2 = py * Math.cos(radX) - z1 * Math.sin(radX);
        const z2 = py * Math.sin(radX) + z1 * Math.cos(radX);

        return { x: x1, y: y2, z: z2 };
      };

      if (sampledTriangles.length > 0) {
        const transformed = sampledTriangles.map((tri) => {
          const pts = tri.map(projectCadPoint);
          const avgZ = (pts[0].z + pts[1].z + pts[2].z) / 3;

          const ax = pts[1].x - pts[0].x;
          const ay = pts[1].y - pts[0].y;
          const az = pts[1].z - pts[0].z;
          const bx = pts[2].x - pts[0].x;
          const by = pts[2].y - pts[0].y;
          const bz = pts[2].z - pts[0].z;
          const nx = ay * bz - az * by;
          const ny = az * bx - ax * bz;
          const nz = ax * by - ay * bx;
          const len = Math.hypot(nx, ny, nz) || 1;
          const lightIntensity = Math.max(0.28, Math.min(1.0, 0.45 + 0.55 * (Math.abs(nz) / len)));

          return { pts, avgZ, lightIntensity };
        });

        transformed.sort((a, b) => a.avgZ - b.avgZ);

        transformed.forEach(({ pts, lightIntensity }) => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          ctx.lineTo(pts[1].x, pts[1].y);
          ctx.lineTo(pts[2].x, pts[2].y);
          ctx.closePath();

          if (isWireframe) {
            ctx.strokeStyle = colorHex;
            ctx.lineWidth = 0.9;
            ctx.stroke();
            ctx.fillStyle = isLight ? 'rgba(240, 245, 250, 0.35)' : 'rgba(0, 0, 0, 0.25)';
            ctx.fill();
          } else {
            ctx.fillStyle = colorHex;
            ctx.globalAlpha = lightIntensity * 0.95;
            ctx.fill();
            if (sampledEdges.length === 0) {
              ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.14)';
              ctx.lineWidth = 0.5;
              ctx.stroke();
            }
          }
        });
      }

      // Render crisp CAD B-Rep / circle edge loops (crucial for .STEP files with curved surfaces)
      if (sampledEdges.length > 0) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = isWireframe
          ? colorHex
          : sampledTriangles.length > 0
            ? (isLight ? 'rgba(15, 23, 42, 0.55)' : 'rgba(255, 255, 255, 0.5)')
            : colorHex;
        ctx.lineWidth = sampledTriangles.length > 0 ? 1.15 : 1.4;
        ctx.beginPath();
        for (let i = 0; i < sampledEdges.length; i++) {
          const [p1, p2] = sampledEdges[i];
          const a = projectCadPoint(p1);
          const b = projectCadPoint(p2);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }
    } else {
      // Precision Robotics Mechanical Part
      const rawScale = (scalePercent / 100) * zoom;
      const baseSpan = Math.min(width, height) * 0.23;
      const szX = Math.min(baseSpan * 1.25, Math.max(30, dimensions.x * 0.85)) * rawScale;
      const szY = Math.min(baseSpan * 1.25, Math.max(30, dimensions.y * 0.85)) * rawScale;
      const szZ = Math.min(baseSpan * 1.25, Math.max(24, dimensions.z * 0.85)) * rawScale;

      const vertices = [
        [-szX, -szY, -szZ],
        [szX, -szY, -szZ],
        [szX, szY, -szZ],
        [-szX, szY, -szZ],
        [-szX, -szY, szZ],
        [szX, -szY, szZ],
        [szX, szY, szZ],
        [-szX, szY, szZ]
      ];

      const projected = vertices.map(([x, y, z]) => {
        const x1 = x * Math.cos(radY) + z * Math.sin(radY);
        const z1 = -x * Math.sin(radY) + z * Math.cos(radY);

        const y2 = y * Math.cos(radX) - z1 * Math.sin(radX);
        const z2 = y * Math.sin(radX) + z1 * Math.cos(radX);

        return { x: x1, y: y2, z: z2 };
      });

      const faces = [
        { idxs: [0, 1, 2, 3], normZ: -1 },
        { idxs: [4, 5, 6, 7], normZ: 1 },
        { idxs: [0, 1, 5, 4], normZ: -0.5 },
        { idxs: [2, 3, 7, 6], normZ: 0.5 },
        { idxs: [1, 2, 6, 5], normZ: 0.8 },
        { idxs: [0, 3, 7, 4], normZ: -0.8 }
      ];

      const faceOrder = faces.map((face) => {
        const avgZ = face.idxs.reduce((sum, idx) => sum + projected[idx].z, 0) / 4;
        return { ...face, avgZ };
      });
      faceOrder.sort((a, b) => a.avgZ - b.avgZ);

      faceOrder.forEach(({ idxs }, i) => {
        ctx.beginPath();
        ctx.moveTo(projected[idxs[0]].x, projected[idxs[0]].y);
        for (let j = 1; j < idxs.length; j++) {
          ctx.lineTo(projected[idxs[j]].x, projected[idxs[j]].y);
        }
        ctx.closePath();

        if (isWireframe) {
          ctx.strokeStyle = colorHex;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.fillStyle = isLight ? 'rgba(240, 245, 250, 0.5)' : 'rgba(17, 24, 39, 0.4)';
          ctx.fill();
        } else {
          ctx.fillStyle = colorHex;
          ctx.globalAlpha = 0.55 + (i / faceOrder.length) * 0.45;
          ctx.fill();
          ctx.strokeStyle = isLight ? 'rgba(0, 0, 0, 0.22)' : 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      });

      // Holographic internal CAD axis & bore lines
      ctx.strokeStyle = isWireframe ? (isLight ? '#0284C7' : '#38BDF8') : (isLight ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.25)');
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(projected[0].x, projected[0].y);
      ctx.lineTo(projected[6].x, projected[6].y);
      ctx.moveTo(projected[1].x, projected[1].y);
      ctx.lineTo(projected[7].x, projected[7].y);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }, [rotation, dimensions, selectedColor, stlData, zoom, scalePercent, viewMode, theme, viewportNonce, fileType]);

  // Mouse interaction for 3D rotation
  const handleMouseDown = (e) => {
    setIsInteracting(true);
    setIsAutoRotating(false);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e) => {
    if (!isInteracting) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.clientX, y: e.clientY };

    setRotation((prev) => ({
      x: Math.max(-85, Math.min(85, prev.x + dy * 0.65)),
      y: (prev.y + dx * 0.65) % 360
    }));
  };

  const handleMouseUp = () => {
    setIsInteracting(false);
  };

  // Touch interaction for Mobile & Tablet
  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      setIsInteracting(true);
      setIsAutoRotating(false);
      dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e) => {
    if (!isInteracting || !e.touches || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStartRef.current.x;
    const dy = e.touches[0].clientY - dragStartRef.current.y;
    dragStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };

    setRotation((prev) => ({
      x: Math.max(-85, Math.min(85, prev.x + dy * 0.7)),
      y: (prev.y + dx * 0.7) % 360
    }));
  };

  const handleTouchEnd = () => {
    setIsInteracting(false);
  };

  // Add to Cart handler with Real 3D CAD Binary Upload
  const handleAddToCart = async () => {
    let uploadedCadUrl = '';
    let uploadedDownloadUrl = '';
    let serverFileName = uploadedFile ? uploadedFile.name : 'Creotex_Industrial_Custom_Part.stl';
    let formattedSize = uploadedFile ? `${(uploadedFile.size / 1024).toFixed(1)} KB` : 'Demo CAD Part';

    // 1. If customer uploaded a real .stl / .step / .obj file, upload to backend storage
    if (uploadedFile?.rawFile && typeof FormData !== 'undefined') {
      try {
        setIsUploadingCad(true);
        const res = await api.uploads.uploadCad(uploadedFile.rawFile);
        if (res && res.file) {
          uploadedCadUrl = res.file.fileUrl;
          uploadedDownloadUrl = res.file.downloadUrl;
          serverFileName = res.file.fileName;
          formattedSize = res.file.sizeFormatted || formattedSize;
          console.info('[Creotex 3D] CAD file successfully uploaded & secured:', res.file);
        }
      } catch (uploadErr) {
        console.warn('[Creotex 3D] Server CAD upload note (fallback to offline state):', uploadErr.message);
      } finally {
        setIsUploadingCad(false);
      }
    }

    const resolvedDataUrl = uploadedFileDataUrl || createClientSideSTL(uploadedFile ? uploadedFile.name : 'Creotex_Industrial_Custom_Part.stl');

    const customConfig = {
      fileName: uploadedFile ? uploadedFile.name : 'Creotex_Industrial_Custom_Part.stl',
      serverFileName: serverFileName,
      fileUrl: uploadedCadUrl,
      downloadUrl: uploadedDownloadUrl,
      fileDataUrl: resolvedDataUrl,
      fileSize: formattedSize,
      fileType: fileType,
      material: selectedMaterial.name,
      materialRate: `₹${selectedMaterial.ratePerGram}/g`,
      color: selectedColor.name,
      colorHex: selectedColor.hex,
      infill: `${selectedInfill.value}% (${infillPattern})`,
      wallCount: `${wallCount} Walls (~${(wallCount * nozzleDiameter).toFixed(1)}mm shell)`,
      resolution: `${selectedResolution.value}mm`,
      nozzleDiameter: `${nozzleDiameter}mm`,
      supportMode: ORCA_SUPPORT_MODES.find((s) => s.id === supportMode)?.label || 'None',
      autoOrientation: autoOrient ? 'ON' : 'OFF',
      layerCount: priceCalculations.layerCount,
      volumeCm3: priceCalculations.volumeCm3,
      orcaProfile: `${selectedResolution.label} • ${nozzleDiameter}mm Nozzle`,
      slicerSource: priceCalculations.slicerSourceLabel,
      dimensions: `${scaledDimensions.x} × ${scaledDimensions.y} × ${scaledDimensions.z} mm`,
      scale: `${scalePercent}%`,
      weight: `${estimatedWeight}g`,
      customPrice: priceCalculations.unitPrice,
      rushDispatch: isRush,
      notes: specialInstructions,
      imageServiceMode: fileType === 'image' ? imageServiceMode : null
    };

    const customProduct = {
      id: `custom-3d-${Date.now()}`,
      name: `Custom 3D Print: ${uploadedFile ? uploadedFile.name : 'Robotics Precision Part'}`,
      price: priceCalculations.unitPrice,
      originalPrice: Math.round(priceCalculations.unitPrice * 1.3),
      category: 'custom-3d-print',
      sku: `3DP-${selectedMaterial.id.toUpperCase()}-${selectedColor.id.toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
      image: previewUrl || 'filament-hyper-pla',
      stock: 99,
      customConfig: customConfig
    };

    addItem(customProduct, quantity, customConfig);
  };

  return (
    <section id="custom-3d-print" className="custom-3d-section" style={{ position: 'relative' }}>
      <div className="container">
        {/* Clean Studio Hero Banner with Subtle Background Image */}
        {!hideHeader && (
          <div className="c3d-studio-banner">
            <div className="c3d-banner-content">
              <h1 className="c3d-banner-title">
                Custom 3D Printing <span>Studio</span>
              </h1>
              <p className="c3d-banner-sub">
                Upload <strong>.STL / .3MF / .STEP</strong> CAD models or 2D images, tune precision print profiles, inspect in 3D, and get instant automated pricing.
              </p>
            </div>
          </div>
        )}

        {/* Studio 2-Column Responsive Workbench */}
        <div className="custom-3d-studio-grid">
          {/* ================= LEFT COLUMN: STICKY CAD DROPZONE, 3D VIEWPORT & DIMENSIONS ================= */}
          <div className="custom-3d-panel left-panel">
            {/* 1. Drag & Drop CAD / Image Uploader */}
            <div
              className={`custom-3d-dropzone ${isDragging ? 'drag-active' : ''} ${uploadedFile ? 'has-file' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !uploadedFile && fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                style={{ display: 'none' }}
                accept={ALL_ACCEPTED_EXTENSIONS}
                onChange={handleFileChange}
              />

              {!uploadedFile ? (
                <div className="dropzone-empty-content">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={26} strokeWidth={2.1} />
                  </div>
                  <div className="dropzone-copy">
                    <h3 className="dropzone-heading">Drop CAD (.STL, .3MF, .STEP, .OBJ) or Image</h3>
                    <p className="dropzone-sub">
                      Instant automated quoting for <strong>.STL, .3MF, .STEP, .OBJ</strong> &amp; images (Max 50MB)
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm c3d-browse-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                  >
                    <UploadCloud size={15} />
                    <span>Browse Files</span>
                  </button>
                </div>
              ) : (
                <div className="dropzone-file-summary" onClick={(e) => e.stopPropagation()}>
                  <div className="file-summary-badge">
                    <span className="file-ext-pill">{uploadedFile.ext?.replace('.', '').toUpperCase() || 'FILE'}</span>
                    <div className="file-info-text">
                      <strong className="file-name-text" title={uploadedFile.name}>{uploadedFile.name}</strong>
                      <span className="file-size-text">
                        {(uploadedFile.size / 1024).toFixed(1)} KB • {fileType === '3d' ? (stlData?.isRealMesh ? `${stlData.trianglesCount?.toLocaleString()} Triangles` : '3D CAD Ready') : '2D Reference Image'}
                      </span>
                    </div>
                  </div>

                  <div className="file-actions">
                    <button
                      type="button"
                      className="btn-file-action replace-btn"
                      onClick={() => fileInputRef.current?.click()}
                      title="Replace file"
                    >
                      <RotateCcw size={13} />
                      <span>Change</span>
                    </button>
                    <button
                      type="button"
                      className="btn-file-action remove-btn"
                      onClick={handleRemoveFile}
                      title="Remove file"
                    >
                      <X size={13} />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Demo Models Strip */}
            <div className="sample-models-bar">
              <span className="sample-label">
                <Sparkles size={14} color="#F97316" />
                <span>Try Demo CAD:</span>
              </span>
              <div className="sample-buttons-row">
                {SAMPLE_MODELS.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    className={`sample-model-pill ${uploadedFile?.name === sample.name ? 'active' : ''}`}
                    onClick={() => loadSampleModel(sample)}
                  >
                    <Box size={13} />
                    <span>{sample.category}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Interactive 3D CAD Viewport */}
            <div
              className="preview-display-card"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {/* Card Header with Clean Icon Viewport Tools */}
              <div className="preview-card-header">
                <div className="preview-title-box">
                  <span className="live-dot" />
                  <h4>{fileType === 'image' ? 'Visual Plate Inspection' : 'Interactive 3D Viewport'}</h4>
                </div>

                {fileType === '3d' && (
                  <div className="viewport-tools-strip">
                    <button
                      type="button"
                      className={`tool-pill ${isAutoRotating ? 'active' : ''}`}
                      onClick={() => setIsAutoRotating(!isAutoRotating)}
                      title={isAutoRotating ? 'Pause auto-rotation' : 'Start auto-rotation'}
                    >
                      {isAutoRotating ? <Pause size={12} /> : <Play size={12} />}
                      <span>Spin</span>
                    </button>
                    <button
                      type="button"
                      className={`tool-pill ${viewMode === 'wireframe' ? 'active' : ''}`}
                      onClick={() => setViewMode(viewMode === 'solid' ? 'wireframe' : 'solid')}
                      title="Toggle wireframe / solid mode"
                    >
                      <Grid3X3 size={12} />
                      <span>{viewMode === 'solid' ? 'Mesh' : 'Solid'}</span>
                    </button>
                    <button
                      type="button"
                      className="tool-pill icon-only"
                      onClick={() => setZoom((z) => Math.min(2.0, z + 0.15))}
                      title="Zoom In"
                      aria-label="Zoom In"
                    >
                      <ZoomIn size={13} />
                    </button>
                    <button
                      type="button"
                      className="tool-pill icon-only"
                      onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))}
                      title="Zoom Out"
                      aria-label="Zoom Out"
                    >
                      <ZoomOut size={13} />
                    </button>
                    <button
                      type="button"
                      className="tool-pill icon-only reset-pill"
                      onClick={() => {
                        setRotation({ x: 25, y: -35 });
                        setZoom(1.0);
                      }}
                      title="Reset 3D View"
                      aria-label="Reset 3D View"
                    >
                      <RotateCcw size={13} />
                    </button>
                  </div>
                )}
              </div>

              {/* Viewport Canvas Body */}
              <div className="preview-display-body" ref={canvasContainerRef}>
                {/* CAD Corner Reticles */}
                <span className="c3d-reticle tl" aria-hidden="true" />
                <span className="c3d-reticle tr" aria-hidden="true" />
                <span className="c3d-reticle bl" aria-hidden="true" />
                <span className="c3d-reticle br" aria-hidden="true" />

                {fileType === 'image' && previewUrl ? (
                  <div className="image-preview-wrapper">
                    <img src={previewUrl} alt="Uploaded Reference" className="uploaded-image-preview" />
                    {imageMeta && (
                      <div className="image-meta-overlay">
                        <span>Resolution: {imageMeta.width} × {imageMeta.height} px</span>
                        <span>Aspect: {imageMeta.aspect}:1</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    className="canvas-3d-wrapper"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    style={{ touchAction: 'none' }}
                  >
                    {canUseWebgl ? (
                      <canvas key="webgl-3d" ref={webglCanvasRef} className="canvas-3d-element" />
                    ) : (
                      <canvas key="canvas-2d" ref={canvasRef} className="canvas-3d-element" />
                    )}

                    {/* Top Orbit Hint Pill */}
                    <div className="c3d-orbit-hint">
                      <span>Drag to Orbit • {Math.round(zoom * 100)}% Zoom</span>
                    </div>

                    {/* Bottom Canvas Telemetry HUD */}
                    <div className="canvas-tech-overlay">
                      <div className="tech-badge-left">
                        <span>X: {scaledDimensions.x}mm</span>
                        <span>Y: {scaledDimensions.y}mm</span>
                        <span>Z: {scaledDimensions.z}mm</span>
                        <span className="hide-xs">• ~{priceCalculations.layerCount} layers</span>
                        {stlData?.trianglesCount && (
                          <span className="hide-xs">• {stlData.trianglesCount.toLocaleString()} tris</span>
                        )}
                      </div>
                      <div className="tech-badge-right">
                        <span className="c3d-color-dot" style={{ backgroundColor: selectedColor.hex }} />
                        <span>{selectedMaterial.name.split(' ')[0]} • {nozzleDiameter}mm • {selectedResolution.value}mm</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 2D Image Workflow Selector (if image is active) */}
              {fileType === 'image' && (
                <div className="image-service-selector">
                  <div className="selector-title">Select 2D Image Manufacturing Workflow:</div>
                  <div className="service-options-grid">
                    <label className={`service-option-card ${imageServiceMode === 'lithophane' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="imageService"
                        value="lithophane"
                        checked={imageServiceMode === 'lithophane'}
                        onChange={() => setImageServiceMode('lithophane')}
                      />
                      <div className="option-info">
                        <strong>Backlit 3D Lithophane Plaque</strong>
                        <span>Converts grayscale photo into translucent 3D relief plaque.</span>
                      </div>
                    </label>

                    <label className={`service-option-card ${imageServiceMode === 'laser' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="imageService"
                        value="laser"
                        checked={imageServiceMode === 'laser'}
                        onChange={() => setImageServiceMode('laser')}
                      />
                      <div className="option-info">
                        <strong>Laser Engraving / Acrylic Panel</strong>
                        <span>Optical precision laser plate etching.</span>
                      </div>
                    </label>

                    <label className={`service-option-card ${imageServiceMode === 'cad-modeling' ? 'active' : ''}`}>
                      <input
                        type="radio"
                        name="imageService"
                        value="cad-modeling"
                        checked={imageServiceMode === 'cad-modeling'}
                        onChange={() => setImageServiceMode('cad-modeling')}
                      />
                      <div className="option-info">
                        <strong>3D CAD Reverse Engineering</strong>
                        <span>Creotex engineering drafts parametric STEP model.</span>
                      </div>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Read-Only Part Dimensions Panel */}
            <div className="dimensions-control-card">
              <div className="dim-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Ruler size={15} color="#F97316" />
                  <h5>Part Dimensions</h5>
                </div>
              </div>

              <div className="dim-inputs-grid">
                <div className="dim-field">
                  <span className="dim-field-label">Width (X)</span>
                  <div className="dim-readonly-box">
                    <span className="dim-readonly-val">{scaledDimensions.x}</span>
                    <span className="unit">mm</span>
                  </div>
                </div>
                <div className="dim-field">
                  <span className="dim-field-label">Depth (Y)</span>
                  <div className="dim-readonly-box">
                    <span className="dim-readonly-val">{scaledDimensions.y}</span>
                    <span className="unit">mm</span>
                  </div>
                </div>
                <div className="dim-field">
                  <span className="dim-field-label">Height (Z)</span>
                  <div className="dim-readonly-box">
                    <span className="dim-readonly-val">{scaledDimensions.z}</span>
                    <span className="unit">mm</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: STEP-BY-STEP CONFIGURATOR & LIVE QUOTE ================= */}
          <div className="custom-3d-panel right-panel">
            {/* Step 1: Material Selection */}
            <div className="config-card">
              <div className="config-card-header">
                <div className="step-number">01</div>
                <div className="config-header-text">
                  <div className="config-title-row">
                    <h4>Engineering Material</h4>
                    <span className="config-active-value">₹{selectedMaterial.ratePerGram.toFixed(1)}/g</span>
                  </div>
                  <p className="config-desc">
                    Selected: <strong>{selectedMaterial.name}</strong> • {selectedMaterial.tag}
                  </p>
                </div>
              </div>

              <div className="materials-cards-grid">
                {studioMaterials.map((mat) => {
                  const isSelected = selectedMaterial.id === mat.id;
                  const allEnabledColors = (Array.isArray(custom3dStudioSettings?.colors) && custom3dStudioSettings.colors.length > 0
                    ? custom3dStudioSettings.colors
                    : PRINT_COLORS).filter((c) => c && c.enabled !== false);
                  const matColorsCount = Array.isArray(mat.colorIds)
                    ? allEnabledColors.filter((c) => mat.colorIds.includes(c.id)).length
                    : allEnabledColors.length;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      className={`material-select-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedMaterial(mat)}
                    >
                      <div className="mat-info-col">
                        <span className="mat-name">{mat.name}</span>
                        <span className="mat-sub-tag">{mat.tag} • {Math.max(1, matColorsCount)} colors</span>
                      </div>
                      <div className="mat-price-tag">
                        ₹{Number(mat.ratePerGram || 3.5).toFixed(1)} <span className="per-g">/g</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Print Color */}
            <div className="config-card">
              <div className="config-card-header">
                <div className="step-number">02</div>
                <div className="config-header-text">
                  <div className="config-title-row">
                    <h4>Filament Color</h4>
                    <span className="config-active-value">
                      <span className="c3d-color-dot" style={{ backgroundColor: selectedColor.hex }} />
                      <span>{selectedColor.name}</span>
                      <span style={{ opacity: 0.72, fontWeight: 600 }}>({studioColors.length} shades)</span>
                    </span>
                  </div>
                  <p className="config-desc">
                    Showing available shades for <strong>{selectedMaterial.name}</strong> — synced with the 3D viewport above.
                  </p>
                </div>
              </div>

              <div className="color-swatches-grid">
                {studioColors.map((col) => {
                  const isSelected = selectedColor.id === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      className={`color-swatch-btn ${isSelected ? 'selected' : ''}`}
                      onClick={() => setSelectedColor(col)}
                      title={col.name}
                    >
                      <span
                        className="color-circle"
                        style={{
                          backgroundColor: col.hex,
                          border: col.id === 'white' || col.id === 'clear' ? '1.5px solid #94A3B8' : '1px solid rgba(255,255,255,0.25)'
                        }}
                      >
                        {isSelected && <Check size={12} strokeWidth={3.2} color={col.text} />}
                      </span>
                      <span className="color-label">{col.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Process & Strength */}
            <div className="config-card">
              <div className="config-card-header">
                <div className="step-number">03</div>
                <div className="config-header-text">
                  <div className="config-title-row">
                    <h4>Process &amp; Strength</h4>
                    <span className={`orca-engine-pill ${priceCalculations.isVerifiedSlice ? 'verified' : ''}`}>
                      <Cpu size={11} />
                      <span>
                        {isAnalyzingSlice
                          ? 'Analyzing...'
                          : `${selectedResolution.value}mm • ${nozzleDiameter}mm Nozzle`}
                      </span>
                    </span>
                  </div>
                  <p className="config-desc">
                    Calibrated quality preset, nozzle, wall loops, infill, auto orientation &amp; supports.
                  </p>
                </div>
              </div>

              {/* Layer Resolution Presets */}
              <div
                className={`resolution-block orca-block-gap ${processControls.layerHeightEnabled === false ? 'orca-box-locked' : ''}`}
              >
                <div className="infill-title-bar">
                  <span className="setting-label">
                    Process Layer Height
                    {processControls.layerHeightEnabled === false && (
                      <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                    )}
                  </span>
                  <span className="setting-value">
                    {selectedResolution.label} • ~{priceCalculations.layerCount} layers
                  </span>
                </div>
                <div className="resolution-presets-row orca-preset-grid">
                  {RESOLUTION_PRESETS.map((res) => {
                    const isAllowed =
                      processControls.layerHeightEnabled !== false &&
                      isProcessOptEnabled('layerPresets', 'value', res.value);
                    return (
                      <button
                        key={res.value}
                        type="button"
                        disabled={!isAllowed}
                        aria-disabled={!isAllowed}
                        className={`preset-pill ${selectedResolution.value === res.value ? 'active' : ''} ${!isAllowed ? 'orca-pill-locked' : ''}`}
                        onClick={() => isAllowed && setSelectedResolution(res)}
                      >
                        <span className="pct">{res.value}mm</span>
                        <span className="tag">{res.badge}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nozzle Diameter & Support Mode */}
              <div className="orca-nozzle-support-grid">
                <div className={`orca-subpanel ${processControls.nozzleEnabled === false ? 'orca-box-locked' : ''}`}>
                  <span className="setting-label">
                    Nozzle Size
                    {processControls.nozzleEnabled === false && (
                      <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                    )}
                  </span>
                  <div className="orca-pill-row">
                    {ORCA_NOZZLES.map((nz) => {
                      const isAllowed =
                        processControls.nozzleEnabled !== false &&
                        isProcessOptEnabled('nozzles', 'value', nz);
                      return (
                        <button
                          key={nz}
                          type="button"
                          disabled={!isAllowed}
                          aria-disabled={!isAllowed}
                          className={`orca-compact-pill ${nozzleDiameter === nz ? 'active' : ''} ${!isAllowed ? 'orca-pill-locked' : ''}`}
                          onClick={() => isAllowed && setNozzleDiameter(nz)}
                        >
                          {nz}mm
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className={`orca-subpanel ${processControls.supportsEnabled === false ? 'orca-box-locked' : ''}`}>
                  <span className="setting-label">
                    Supports
                    {processControls.supportsEnabled === false && (
                      <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                    )}
                  </span>
                  <div className="orca-pill-row">
                    {ORCA_SUPPORT_MODES.map((sup) => {
                      const isAllowed =
                        processControls.supportsEnabled !== false &&
                        isProcessOptEnabled('supports', 'id', sup.id);
                      return (
                        <button
                          key={sup.id}
                          type="button"
                          disabled={!isAllowed}
                          aria-disabled={!isAllowed}
                          className={`orca-compact-pill ${supportMode === sup.id ? 'active' : ''} ${!isAllowed ? 'orca-pill-locked' : ''}`}
                          onClick={() => isAllowed && setSupportMode(sup.id)}
                          title={sup.desc}
                        >
                          {sup.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Sparse Infill Density Slider (1% - 100% + Editable %) */}
              <div className={`infill-block orca-block-gap ${processControls.infillEnabled === false ? 'orca-box-locked' : ''}`}>
                <div className="infill-title-bar">
                  <span className="setting-label">
                    <SlidersHorizontal size={12} /> Sparse Infill Density
                    {processControls.infillEnabled === false && (
                      <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                    )}
                  </span>
                  <div className="slider-current-badge">
                    <div className="infill-edit-pill">
                      <input
                        type="number"
                        min="1"
                        max="100"
                        step="1"
                        disabled={processControls.infillEnabled === false}
                        value={infillDraft !== null ? infillDraft : infillPercent}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setInfillDraft(raw);
                          if (raw !== '') {
                            const parsed = Math.round(Number(raw));
                            if (Number.isFinite(parsed)) {
                              setInfillPercent(Math.max(1, Math.min(100, parsed)));
                            }
                          }
                        }}
                        onBlur={() => {
                          if (infillDraft !== null) {
                            const parsed = Math.round(Number(infillDraft));
                            setInfillPercent(
                              infillDraft !== '' && Number.isFinite(parsed)
                                ? Math.max(1, Math.min(100, parsed))
                                : 1
                            );
                            setInfillDraft(null);
                          }
                        }}
                        className="infill-percent-input"
                        aria-label="Edit infill percentage 1 to 100"
                      />
                      <span className="infill-percent-unit">%</span>
                    </div>
                    <span className="badge-tag">({selectedInfill.tag})</span>
                  </div>
                </div>

                <div className="range-slider-wrapper">
                  <input
                    type="range"
                    min="1"
                    max="100"
                    step="1"
                    disabled={processControls.infillEnabled === false}
                    value={infillPercent}
                    onChange={(e) => {
                      setInfillDraft(null);
                      setInfillPercent(Number(e.target.value));
                    }}
                    className="custom-range-slider"
                    aria-label="Infill density percentage"
                    style={{
                      background: `linear-gradient(to right, var(--primary, #F97316) 0%, var(--primary, #F97316) ${((infillPercent - 1) / 99) * 100}%, var(--border-color, rgba(255,255,255,0.15)) ${((infillPercent - 1) / 99) * 100}%, var(--border-color, rgba(255,255,255,0.15)) 100%)`
                    }}
                  />
                  <div className="slider-tick-row slider-range-ends">
                    {[1, 50, 100].map((val) => (
                      <span
                        key={val}
                        onClick={() => {
                          if (processControls.infillEnabled === false) return;
                          setInfillDraft(null);
                          setInfillPercent(val);
                        }}
                        className={`slider-end-label slider-tick ${infillPercent === val ? 'tick-active' : ''}`}
                      >
                        {val}%
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Wall Loops Slider */}
              <div className={`wall-count-block ${processControls.wallsEnabled === false ? 'orca-box-locked' : ''}`}>
                <div className="infill-title-bar">
                  <span className="setting-label">
                    <Layers size={12} /> Wall Loops
                    {processControls.wallsEnabled === false && (
                      <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                    )}
                  </span>
                  <div className="slider-current-badge">
                    <span className="badge-value">{wallCount} Loops</span>
                    <span className="badge-tag">~{(wallCount * nozzleDiameter).toFixed(1)}mm shell</span>
                  </div>
                </div>

                <div className="range-slider-wrapper">
                  <input
                    type="range"
                    min="1"
                    max="8"
                    step="1"
                    disabled={processControls.wallsEnabled === false}
                    value={wallCount}
                    onChange={(e) => setWallCount(Number(e.target.value))}
                    className="custom-range-slider"
                    aria-label="Wall loops count"
                    style={{
                      background: `linear-gradient(to right, var(--primary, #F97316) 0%, var(--primary, #F97316) ${((wallCount - 1) / 7) * 100}%, var(--border-color, rgba(255,255,255,0.15)) ${((wallCount - 1) / 7) * 100}%, var(--border-color, rgba(255,255,255,0.15)) 100%)`
                    }}
                  />
                  <div className="slider-tick-row">
                    {[1, 2, 3, 4, 5, 6, 8].map((w) => (
                      <span
                        key={w}
                        onClick={() => processControls.wallsEnabled !== false && setWallCount(w)}
                        className={`slider-tick ${wallCount === w ? 'tick-active' : ''}`}
                      >
                        {w} {w === 1 ? 'loop' : 'loops'}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Infill Pattern Choice */}
              <div className={`pattern-block ${processControls.patternEnabled === false ? 'orca-box-locked' : ''}`}>
                <span className="setting-label">
                  Sparse Infill Pattern
                  {processControls.patternEnabled === false && (
                    <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                  )}
                </span>
                <div className="pattern-pills">
                  {ORCA_INFILL_PATTERNS.map((pat) => {
                    const isAllowed =
                      processControls.patternEnabled !== false &&
                      isProcessOptEnabled('infillPatterns', 'id', pat.id);
                    return (
                      <button
                        key={pat.id}
                        type="button"
                        disabled={!isAllowed}
                        aria-disabled={!isAllowed}
                        className={`pattern-pill ${infillPattern === pat.id ? 'active' : ''} ${!isAllowed ? 'orca-pill-locked' : ''}`}
                        onClick={() => isAllowed && setInfillPattern(pat.id)}
                        title={pat.sub}
                      >
                        {pat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Auto Orientation Choice */}
              <div className={`pattern-block ${processControls.autoOrientEnabled === false ? 'orca-box-locked' : ''}`}>
                <span className="setting-label">
                  Auto Orientation
                  {processControls.autoOrientEnabled === false && (
                    <span className="orca-lock-chip"><Lock size={10} /> Locked</span>
                  )}
                </span>
                <div className="c3d-orient-row">
                  <div className="pattern-pills">
                    {[
                      { id: true, label: 'ON' },
                      { id: false, label: 'OFF' }
                    ].map((opt) => {
                      const isAllowed = processControls.autoOrientEnabled !== false;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          disabled={!isAllowed}
                          aria-disabled={!isAllowed}
                          className={`pattern-pill ${autoOrient === opt.id ? 'active' : ''} ${!isAllowed ? 'orca-pill-locked' : ''}`}
                          onClick={() => isAllowed && setAutoOrient(opt.id)}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className={`c3d-orient-bracket ${autoOrient ? 'on' : 'off'}`}>
                    {autoOrient
                      ? '(Optimal configuration orientation will be applied, and price will be calculated accordingly.)'
                      : '(Will be printed and calculated in the exact orientation as uploaded.)'}
                  </div>
                </div>
              </div>
            </div>

            {/* Step 4: Quantity, Dispatch & Engineering Notes */}
            <div className="config-card">
              <div className="config-card-header">
                <div className="step-number">04</div>
                <div className="config-header-text">
                  <div className="config-title-row">
                    <h4>Quantity &amp; Turnaround</h4>
                    {priceCalculations.discountPercent > 0 && (
                      <span className="config-active-value success">
                        {priceCalculations.discountPercent}% Bulk OFF
                      </span>
                    )}
                  </div>
                  <p className="config-desc">Automatic tiered savings at 3+, 6+, and 10+ pieces.</p>
                </div>
              </div>

              <div className="qty-dispatch-grid">
                {/* Quantity Stepper */}
                <div className="qty-counter-box">
                  <span className="counter-label">Quantity</span>
                  <div className="counter-controls">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="qty-display">{quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => setQuantity(quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                {/* 24-hr Fast Track Toggle */}
                {pricingConfig.rushEnabled !== false && (
                  <div
                    className={`dispatch-toggle-card ${isRush ? 'active' : ''}`}
                    onClick={() => setIsRush(!isRush)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setIsRush(!isRush);
                      }
                    }}
                  >
                    <div className="dispatch-info">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Zap size={14} color="#F97316" />
                        <strong>24h Rush Priority</strong>
                      </div>
                      <span>Jump queue (+₹{pricingConfig.rushFee ?? 149})</span>
                    </div>
                    <div className={`custom-checkbox ${isRush ? 'checked' : ''}`}>
                      {isRush ? <Check size={12} strokeWidth={3} /> : ''}
                    </div>
                  </div>
                )}
              </div>

              {/* Calculation Trigger Bar (Unlocks Live Price Quotation below) */}
              <div className={`c3d-calc-bar ${isCalculated ? 'calculated' : ''}`}>
                <div className="c3d-calc-info">
                  <strong>Price Calculation</strong>
                  <span>
                    {isAnalyzingSlice
                      ? 'Calculating actual slice weight & price...'
                      : isCalculated
                        ? 'Actual quote calculated & active below'
                        : 'Apply selected settings to calculate live price'}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isAnalyzingSlice}
                  className={`c3d-calc-btn ${isCalculated ? 'calculated' : ''}`}
                  onClick={handleCalculateQuote}
                  style={isAnalyzingSlice ? { opacity: 0.75, cursor: 'wait' } : undefined}
                >
                  {isAnalyzingSlice ? (
                    <UploadCloud size={15} className="animate-pulse" />
                  ) : isCalculated ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <Calculator size={15} />
                  )}
                  <span>
                    {isAnalyzingSlice
                      ? 'Calculating...'
                      : isCalculated
                        ? 'Calculated'
                        : 'Calculation'}
                  </span>
                </button>
              </div>
            </div>

            {/* Step 5: Live Price Quotation Card (Active only after clicking Calculation) */}
            <div
              ref={quoteCardRef}
              className="price-checkout-card"
              style={{
                opacity: isCalculated ? 1 : 0.62,
                transition: 'opacity 0.25s ease, filter 0.25s ease',
                pointerEvents: isCalculated ? 'auto' : 'none'
              }}
            >
              <div className="price-card-header">
                <div className="header-text">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                    <FileCheck2 size={17} color={isCalculated ? '#F97316' : '#94A3B8'} />
                    <h3>Live Price Quotation</h3>
                    {!isCalculated ? (
                      <span className="orca-lock-chip">
                        <Lock size={10} /> Click Calculation
                      </span>
                    ) : (
                      <span className={`orca-quote-badge ${priceCalculations.isVerifiedSlice ? 'verified' : ''}`}>
                        {isAnalyzingSlice ? (
                          <span>Analyzing...</span>
                        ) : priceCalculations.isVerifiedSlice ? (
                          <>
                            <CheckCircle2 size={11} />
                            <span>{priceCalculations.slicerSourceLabel}</span>
                          </>
                        ) : (
                          <span>{priceCalculations.slicerSourceLabel}</span>
                        )}
                      </span>
                    )}
                  </div>
                  <span className="tax-tag">
                    {isCalculated
                      ? 'All GST Included • Ready to Manufacture'
                      : 'Complete settings above & click Calculation to view price'}
                  </span>
                </div>
                {isCalculated && (
                  <div className="total-price-display">
                    <span className="currency">₹</span>
                    <span className="amount">{priceCalculations.grandTotal.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>

              {!isCalculated ? (
                <div
                  style={{
                    padding: '18px 14px',
                    textAlign: 'center',
                    color: 'var(--text-muted)',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <Calculator size={20} color="#F97316" style={{ opacity: 0.75 }} />
                  <span>Click the &ldquo;Calculation&rdquo; button above to activate Live Price Quotation &amp; Add to Cart.</span>
                </div>
              ) : (
                <>
                  {/* Cost Breakdown */}
                  <div className="price-breakdown-table">
                    <div className="breakdown-row">
                      <span>Part Weight &amp; Material ({selectedMaterial.name.split(' ')[0]})</span>
                      <span>~{estimatedWeight}g @ ₹{selectedMaterial.ratePerGram}/g</span>
                    </div>

                    <div className="breakdown-row">
                      <span>
                        Print Profile ({selectedResolution.value}mm • {selectedInfill.value}% {infillPattern} • Auto-Orient {autoOrient ? 'ON' : 'OFF'})
                      </span>
                      <span>~{priceCalculations.layerCount} layers</span>
                    </div>

                    {supportMode !== 'none' && (
                      <div className="breakdown-row">
                        <span>Supports ({ORCA_SUPPORT_MODES.find((s) => s.id === supportMode)?.label})</span>
                        <span>+{priceCalculations.supportWeightGrams}g est.</span>
                      </div>
                    )}

                    <div className="breakdown-row">
                      <span>Material &amp; Print Allocation</span>
                      <span>₹{priceCalculations.materialCost}</span>
                    </div>

                    <div className="breakdown-row">
                      <span>Slicing &amp; Bed Calibration</span>
                      <span>
                        {priceCalculations.isSetupWaived ? (
                          <strong style={{ color: '#10B981' }}>
                            FREE (Waived on ₹{pricingConfig.setupWaiverThreshold ?? 450}+)
                          </strong>
                        ) : (
                          `₹${priceCalculations.baseSetupFee}`
                        )}
                      </span>
                    </div>

                    <div className="breakdown-row">
                      <span>Unit Base Price</span>
                      <span>₹{priceCalculations.unitPrice} / piece</span>
                    </div>

                    {priceCalculations.discountAmount > 0 && (
                      <div className="breakdown-row discount">
                        <span>Bulk Quantity Savings ({priceCalculations.discountPercent}%)</span>
                        <span>-₹{priceCalculations.discountAmount}</span>
                      </div>
                    )}

                    {isRush && pricingConfig.rushEnabled !== false && (
                      <div className="breakdown-row rush">
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <Zap size={12} color="#F97316" />
                          <span>24h Express Farm Priority</span>
                        </span>
                        <span>+₹{priceCalculations.rushFee}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Bar */}
                  <div className="price-actions-group">
                    <div className="price-action-summary">
                      <span className="summary-qty">{quantity} {quantity === 1 ? 'piece' : 'pieces'}</span>
                      <span className="summary-unit">₹{priceCalculations.unitPrice} / pc</span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary custom-3d-submit-btn"
                      onClick={handleAddToCart}
                      disabled={isUploadingCad}
                      style={{ opacity: isUploadingCad ? 0.75 : 1, cursor: isUploadingCad ? 'wait' : 'pointer' }}
                    >
                      {isUploadingCad ? (
                        <>
                          <UploadCloud size={14} className="animate-pulse" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <ShoppingCart size={14} />
                          <span>Add to Cart</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Quality & Trust Badges Strip */}
                  <div className="trust-guarantee-strip">
                    <div className="trust-item">
                      <ShieldCheck size={14} color="#10B981" />
                      <span>±0.05mm Precision</span>
                    </div>
                    <div className="trust-item">
                      <RotateCcw size={14} color="#3B82F6" />
                      <span>Free Reprint Guarantee</span>
                    </div>
                    <div className="trust-item">
                      <Lock size={14} color="#8B5CF6" />
                      <span>NDA File Protection</span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Floating Bottom Bar for Quick Ordering */}
        <div className="custom-3d-mobile-bar">
          {!isCalculated ? (
            <>
              <div className="mobile-bar-summary">
                <span className="mobile-bar-meta" style={{ fontWeight: 700 }}>
                  {quantity} pcs • {selectedMaterial.name.split(' ')[0]} • Click Calculation
                </span>
              </div>
              <button
                type="button"
                className="mobile-bar-btn"
                disabled={isAnalyzingSlice}
                onClick={handleCalculateQuote}
              >
                {isAnalyzingSlice ? <UploadCloud size={15} className="animate-pulse" /> : <Calculator size={15} />}
                <span>{isAnalyzingSlice ? 'Calculating...' : 'Calculation'}</span>
              </button>
            </>
          ) : (
            <>
              <div className="mobile-bar-summary">
                <div className="mobile-bar-price">
                  <span className="curr">₹</span>
                  <span className="amt">{priceCalculations.grandTotal.toLocaleString('en-IN')}</span>
                </div>
                <span className="mobile-bar-meta">
                  ~{estimatedWeight}g • {quantity} pcs • {selectedMaterial.name.split(' ')[0]}
                </span>
              </div>
              <button
                type="button"
                className="mobile-bar-btn"
                onClick={handleAddToCart}
                disabled={isUploadingCad}
              >
                <ShoppingCart size={15} />
                <span>{isUploadingCad ? 'Saving...' : 'Add to Cart'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Custom3DPrintSection;
