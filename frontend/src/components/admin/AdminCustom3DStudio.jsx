import React, { useState, useEffect, useMemo } from 'react';
import {
  Printer,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Lock,
  Unlock,
  Palette,
  SlidersHorizontal,
  IndianRupee,
  Layers,
  Copy
} from 'lucide-react';
import { useCart, DEFAULT_CUSTOM_3D_STUDIO_SETTINGS } from '../../context/CartContext';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';

const PROCESS_BOX_META = [
  { key: 'layerHeightEnabled', label: 'Process Layer Height Box', desc: '0.12mm / 0.16mm / 0.20mm / 0.28mm presets' },
  { key: 'nozzleEnabled', label: 'Nozzle Size Box', desc: '0.2mm / 0.4mm / 0.6mm nozzle selector' },
  { key: 'supportsEnabled', label: 'Supports Box', desc: 'None / Tree (Auto) / Normal (Auto)' },
  { key: 'infillEnabled', label: 'Sparse Infill Density (1–100%)', desc: '1% to 100% slider & editable % input' },
  { key: 'wallsEnabled', label: 'Wall Loops Box', desc: '1 to 8 perimeter wall loops slider' },
  { key: 'patternEnabled', label: 'Sparse Infill Pattern Box', desc: 'Gyroid / Cross Hatch / Honeycomb / Grid' },
  { key: 'autoOrientEnabled', label: 'Auto Orientation Box', desc: 'Auto Orient ON / OFF toggle buttons' }
];

const LAYER_LABELS = {
  '0.12': '0.12mm Fine',
  '0.16': '0.16mm Optimal',
  '0.20': '0.20mm Standard',
  '0.28': '0.28mm Draft'
};

const SUPPORT_LABELS = {
  none: 'None',
  tree: 'Tree (Auto)',
  normal: 'Normal (Auto)'
};

const PATTERN_LABELS = {
  Gyroid: 'Gyroid',
  Cross: 'Cross Hatch',
  Honeycomb: 'Honeycomb',
  Grid: 'Grid'
};

const cardStyle = {
  background: 'var(--bg-card)',
  border: '1px solid var(--border-color)',
  borderRadius: '14px',
  overflow: 'hidden',
  marginBottom: '16px'
};

const sectionHeadBtnStyle = {
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '15px 18px',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  color: 'var(--text-primary)',
  textAlign: 'left'
};

const inputStyle = {
  width: '100%',
  background: 'var(--bg-input, var(--bg-surface))',
  border: '1px solid var(--border-color)',
  borderRadius: '8px',
  padding: '8px 10px',
  color: 'var(--text-primary)',
  fontSize: '0.84rem',
  fontWeight: 600
};

const smallLabelStyle = {
  display: 'block',
  fontSize: '0.7rem',
  fontWeight: 700,
  color: 'var(--text-muted)',
  marginBottom: '4px'
};

const computeContrastText = (hex) => {
  const clean = String(hex || '#111827').replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.65 ? '#0F172A' : '#FFFFFF';
};

const buildStudioDraft = (settings) => ({
  ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS,
  ...(settings || {}),
  processControls: {
    ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.processControls,
    ...(settings?.processControls || {})
  },
  pricing: {
    ...DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.pricing,
    ...(settings?.pricing || {})
  }
});

const getMaterialColorIds = (mat, allColors) =>
  Array.isArray(mat?.colorIds) ? mat.colorIds : (allColors || []).map((c) => c.id);

const resolveMaterialColor = (col, mat) => {
  const ov = mat?.colorOverrides?.[col.id];
  if (!ov) return col;
  const nextHex = ov.hex || col.hex;
  return {
    ...col,
    name: ov.name !== undefined ? ov.name : col.name,
    hex: nextHex,
    accent: ov.accent || nextHex,
    text: ov.text || col.text
  };
};

export const AdminCustom3DStudio = () => {
  const {
    custom3dStudioSettings,
    updateCustom3dStudioSettings,
    resetCustom3dStudioDefaults,
    showToast
  } = useCart();

  const { requestTwoStepDelete } = useAdminUnsaved();
  const [draft, setDraft] = useState(() => buildStudioDraft(custom3dStudioSettings));
  const [expandedMatColors, setExpandedMatColors] = useState({});

  const [openSections, setOpenSections] = useState({
    materials: true,
    colors: true,
    process: true,
    pricing: true
  });

  useEffect(() => {
    setDraft(buildStudioDraft(custom3dStudioSettings));
  }, [custom3dStudioSettings]);

  const savedStudioJson = useMemo(
    () => JSON.stringify(buildStudioDraft(custom3dStudioSettings)),
    [custom3dStudioSettings]
  );

  const isStudioDirty = JSON.stringify(draft) !== savedStudioJson;

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    const cleanMaterials = (draft.materials || [])
      .filter((m) => String(m.name || '').trim())
      .map((m) => {
        if (!m.colorOverrides || typeof m.colorOverrides !== 'object') return m;
        const cleanedOverrides = {};
        Object.entries(m.colorOverrides).forEach(([cid, ov]) => {
          if (!ov || typeof ov !== 'object') return;
          cleanedOverrides[cid] = {
            ...ov,
            name: String(ov.name || '').trim() || undefined
          };
        });
        return { ...m, colorOverrides: cleanedOverrides };
      });
    const cleanColors = (draft.colors || []).filter((c) => String(c.name || '').trim());
    if (cleanMaterials.length === 0 || cleanColors.length === 0) {
      showToast?.('At least 1 material and 1 filament color are required.', 'error');
      return false;
    }
    const saved = await updateCustom3dStudioSettings({
      ...draft,
      materials: cleanMaterials,
      colors: cleanColors
    });
    if (saved !== false) {
      showToast?.('Custom 3D Studio settings saved live!', 'success');
    }
    return saved !== false;
  };

  useAdminUnsavedGuard('custom-3d-studio', {
    isDirty: isStudioDirty,
    title: 'Custom 3D Studio',
    onSave: handleSave,
    onDiscard: () => setDraft(buildStudioDraft(custom3dStudioSettings))
  });

  const handleReset = () => {
    requestTwoStepDelete({
      title: 'Reset Custom 3D Studio to Defaults',
      itemName: 'All Studio Materials, Colors & Pricing',
      description: 'Reset all Custom 3D Studio materials, colors, process locks, and pricing to defaults.',
      warningText: 'Any custom material profiles, per-material color prices, and process settings will be replaced by factory defaults.',
      confirmLabel: 'Confirm Reset Studio',
      onConfirm: () => {
        resetCustom3dStudioDefaults();
        setDraft(DEFAULT_CUSTOM_3D_STUDIO_SETTINGS);
        showToast?.('Custom 3D Studio settings reset to defaults.', 'info');
      }
    });
  };

  // Materials handlers
  const updateMaterial = (idx, field, val) => {
    setDraft((prev) => {
      const next = [...(prev.materials || [])];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, materials: next };
    });
  };

  const addMaterial = () => {
    setDraft((prev) => {
      const defaultIds = (prev.colors || []).filter((c) => c.enabled !== false).map((c) => c.id);
      return {
        ...prev,
        materials: [
          ...(prev.materials || []),
          {
            id: `mat-${Date.now()}`,
            name: 'New Polymer Grade',
            ratePerGram: 6.0,
            density: 1.24,
            tag: 'Custom Engineering',
            enabled: true,
            colorIds: defaultIds.length > 0 ? defaultIds : (prev.colors || []).map((c) => c.id)
          }
        ]
      };
    });
  };

  const toggleMaterialColor = (matIdx, colorId) => {
    let blockedEmpty = false;
    setDraft((prev) => {
      const mats = [...(prev.materials || [])];
      const mat = mats[matIdx];
      if (!mat) return prev;
      const currentIds = getMaterialColorIds(mat, prev.colors);
      const exists = currentIds.includes(colorId);
      const nextIds = exists
        ? currentIds.filter((id) => id !== colorId)
        : [...currentIds, colorId];
      if (nextIds.length === 0) {
        blockedEmpty = true;
        return prev;
      }
      mats[matIdx] = { ...mat, colorIds: nextIds };
      return { ...prev, materials: mats };
    });
    if (blockedEmpty) {
      showToast?.('Each material must have at least 1 color.', 'info');
    }
  };

  const setAllColorsForMaterial = (matIdx, mode) => {
    setDraft((prev) => {
      const mats = [...(prev.materials || [])];
      const mat = mats[matIdx];
      if (!mat) return prev;
      const allIds = (prev.colors || []).map((c) => c.id);
      if (allIds.length === 0) return prev;
      mats[matIdx] = {
        ...mat,
        colorIds: mode === 'all' ? allIds : [allIds[0]]
      };
      return { ...prev, materials: mats };
    });
  };

  const assignColorToAllMaterials = (colorId) => {
    setDraft((prev) => ({
      ...prev,
      materials: (prev.materials || []).map((mat) => {
        const ids = getMaterialColorIds(mat, prev.colors);
        return ids.includes(colorId) ? mat : { ...mat, colorIds: [...ids, colorId] };
      })
    }));
    showToast?.('Color linked to all materials (click Save Live Settings to publish).', 'info');
  };

  const updateMaterialColor = (matIdx, colorId, field, val) => {
    setDraft((prev) => {
      const mats = [...(prev.materials || [])];
      const mat = mats[matIdx];
      if (!mat) return prev;
      const baseCol = (prev.colors || []).find((c) => c.id === colorId) || {};
      const prevOverrides = mat.colorOverrides && typeof mat.colorOverrides === 'object' ? mat.colorOverrides : {};
      const existingOv = prevOverrides[colorId] || {};
      const nextOv = {
        name: existingOv.name !== undefined ? existingOv.name : baseCol.name || '',
        hex: existingOv.hex || baseCol.hex || '#F97316',
        accent: existingOv.accent || baseCol.accent || baseCol.hex || '#F97316',
        text: existingOv.text || baseCol.text || '#FFFFFF',
        [field]: val
      };
      if (field === 'hex') {
        nextOv.accent = val;
        nextOv.text = computeContrastText(val);
      }
      mats[matIdx] = {
        ...mat,
        colorOverrides: {
          ...prevOverrides,
          [colorId]: nextOv
        }
      };
      return { ...prev, materials: mats };
    });
  };

  const resetMaterialColorOverride = (matIdx, colorId) => {
    setDraft((prev) => {
      const mats = [...(prev.materials || [])];
      const mat = mats[matIdx];
      if (!mat?.colorOverrides?.[colorId]) return prev;
      const nextOverrides = { ...mat.colorOverrides };
      delete nextOverrides[colorId];
      mats[matIdx] = { ...mat, colorOverrides: nextOverrides };
      return { ...prev, materials: mats };
    });
  };

  const duplicateMaterial = (idx) => {
    const source = (draft.materials || [])[idx];
    if (!source) return;
    const clonedOverrides =
      source.colorOverrides && typeof source.colorOverrides === 'object'
        ? JSON.parse(JSON.stringify(source.colorOverrides))
        : undefined;
    const copyId = `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const baseName = String(source.name || 'Material').trim() || 'Material';
    const cloned = {
      ...source,
      id: copyId,
      name: `${baseName} (Copy)`,
      ...(Array.isArray(source.colorIds) ? { colorIds: [...source.colorIds] } : {}),
      ...(clonedOverrides ? { colorOverrides: clonedOverrides } : {})
    };
    setDraft((prev) => {
      const list = [...(prev.materials || [])];
      list.splice(idx + 1, 0, cloned);
      return { ...prev, materials: list };
    });
    showToast?.(`Duplicated "${baseName}" profile!`, 'success');
  };

  const removeMaterial = (idx) => {
    if ((draft.materials || []).length <= 1) return;
    const targetMat = (draft.materials || [])[idx];
    const matName = targetMat?.name || 'Material';
    requestTwoStepDelete({
      title: 'Delete Engineering Material',
      itemName: matName,
      description: `You are about to remove material profile "${matName}" and its custom color pricing.`,
      warningText: 'This material profile and any per-material color overrides inside it will be deleted from this draft.',
      confirmLabel: 'Confirm Delete Material',
      onConfirm: () => {
        setDraft((prev) => {
          if ((prev.materials || []).length <= 1) return prev;
          return { ...prev, materials: prev.materials.filter((_, i) => i !== idx) };
        });
        showToast?.(`Material "${matName}" deleted.`, 'info');
      }
    });
  };

  // Colors handlers
  const updateColor = (idx, field, val) => {
    setDraft((prev) => {
      const next = [...(prev.colors || [])];
      const updated = { ...next[idx], [field]: val };
      if (field === 'hex') {
        updated.text = computeContrastText(val);
        updated.accent = val;
      }
      next[idx] = updated;
      return { ...prev, colors: next };
    });
  };

  const addColor = (linkToMatIdx = null) => {
    const newId = `col-${Date.now()}`;
    setDraft((prev) => {
      const nextColors = [
        ...(prev.colors || []),
        {
          id: newId,
          name: 'New Filament Color',
          hex: '#0EA5E9',
          accent: '#0284C7',
          text: '#FFFFFF',
          enabled: true
        }
      ];
      const nextMaterials = (prev.materials || []).map((mat, mIdx) => {
        if (linkToMatIdx === null || linkToMatIdx !== mIdx) return mat;
        const ids = getMaterialColorIds(mat, prev.colors);
        return { ...mat, colorIds: [...ids, newId] };
      });
      return {
        ...prev,
        colors: nextColors,
        materials: nextMaterials
      };
    });
  };

  const removeColor = (idx) => {
    if ((draft.colors || []).length <= 1) return;
    const targetColor = (draft.colors || [])[idx];
    const colorName = targetColor?.name || 'Color';
    requestTwoStepDelete({
      title: 'Delete Filament Color',
      itemName: colorName,
      description: `You are about to remove "${colorName}" from the global filament palette.`,
      warningText: 'This color and its overrides will be unlinked from all Engineering Materials in this draft.',
      confirmLabel: 'Confirm Delete Color',
      onConfirm: () => {
        setDraft((prev) => {
          if ((prev.colors || []).length <= 1) return prev;
          const currentTarget = prev.colors[idx];
          const remainingColors = prev.colors.filter((_, i) => i !== idx);
          const fallbackId = remainingColors[0]?.id;
          const nextMaterials = (prev.materials || []).map((mat) => {
            const nextMat = { ...mat };
            if (nextMat.colorOverrides && currentTarget?.id && nextMat.colorOverrides[currentTarget.id]) {
              const nextOverrides = { ...nextMat.colorOverrides };
              delete nextOverrides[currentTarget.id];
              nextMat.colorOverrides = nextOverrides;
            }
            if (!Array.isArray(nextMat.colorIds)) return nextMat;
            const filtered = nextMat.colorIds.filter((id) => id !== currentTarget?.id);
            return {
              ...nextMat,
              colorIds: filtered.length > 0 ? filtered : (fallbackId ? [fallbackId] : [])
            };
          });
          return {
            ...prev,
            colors: remainingColors,
            materials: nextMaterials
          };
        });
        showToast?.(`Color "${colorName}" deleted.`, 'info');
      }
    });
  };

  // Process Box & Option Lock handlers
  const toggleProcessBox = (key) => {
    setDraft((prev) => ({
      ...prev,
      processControls: {
        ...(prev.processControls || {}),
        [key]: prev.processControls?.[key] === false
      }
    }));
  };

  const toggleProcessOption = (listKey, idx) => {
    setDraft((prev) => {
      const list = [...(prev.processControls?.[listKey] || [])];
      if (!list[idx]) return prev;
      list[idx] = { ...list[idx], enabled: list[idx].enabled === false };
      return {
        ...prev,
        processControls: {
          ...(prev.processControls || {}),
          [listKey]: list
        }
      };
    });
  };

  const updatePricing = (field, val) => {
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...(prev.pricing || {}),
        [field]: val
      }
    }));
  };

  const pc = draft.processControls || DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.processControls;
  const pr = draft.pricing || DEFAULT_CUSTOM_3D_STUDIO_SETTINGS.pricing;

  return (
    <div style={{ width: '100%', maxWidth: '1120px', margin: '0 auto', padding: '24px 24px 40px', boxSizing: 'border-box' }}>
      {/* Top Action Banner */}
      <div
        style={{
          ...cardStyle,
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
          flexWrap: 'wrap'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '11px',
              background: 'rgba(249, 115, 22, 0.14)',
              border: '1px solid rgba(249, 115, 22, 0.35)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Printer size={20} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: 'var(--text-primary)' }}>
              Custom 3D Printing Studio Manager
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Materials, filament colors, process locks (non-clickable), &amp; live pricing rules.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 14px',
              borderRadius: '9px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-secondary)',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer'
            }}
          >
            <RotateCcw size={14} />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '9px',
              fontWeight: 800,
              fontSize: '0.82rem'
            }}
          >
            <Save size={15} />
            <span>Save Live Settings</span>
          </button>
        </div>
      </div>

      {/* 01. Engineering Materials */}
      <div style={cardStyle}>
        <button type="button" style={sectionHeadBtnStyle} onClick={() => toggleSection('materials')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Layers size={18} color="#F97316" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                01. Engineering Materials ({(draft.materials || []).length})
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Add, rename, set ₹/gram pricing, or disable materials on the Studio page.
              </div>
            </div>
          </div>
          {openSections.materials ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {openSections.materials && (
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '14px' }}>
              {(draft.materials || []).map((mat, idx) => {
                const matKey = mat.id || `mat-${idx}`;
                const matColorIds = getMaterialColorIds(mat, draft.colors);
                const activeMatColors = (draft.colors || [])
                  .filter((c) => c.enabled !== false && matColorIds.includes(c.id))
                  .map((c) => resolveMaterialColor(c, mat));
                const isColorsExpanded = Boolean(expandedMatColors[matKey]);

                return (
                  <div
                    key={matKey}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border-color)',
                      opacity: mat.enabled === false ? 0.6 : 1
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(160px, 1.4fr) minmax(130px, 1.2fr) 90px 85px auto auto auto',
                        gap: '8px',
                        alignItems: 'end'
                      }}
                    >
                      <div>
                        <span style={smallLabelStyle}>Material Name</span>
                        <input
                          type="text"
                          style={inputStyle}
                          value={mat.name || ''}
                          onChange={(e) => updateMaterial(idx, 'name', e.target.value)}
                        />
                      </div>
                      <div>
                        <span style={smallLabelStyle}>Subtitle / Tag</span>
                        <input
                          type="text"
                          style={inputStyle}
                          value={mat.tag || ''}
                          onChange={(e) => updateMaterial(idx, 'tag', e.target.value)}
                        />
                      </div>
                      <div>
                        <span style={smallLabelStyle}>Rate (₹/g)</span>
                        <input
                          type="number"
                          step="0.1"
                          min="0.5"
                          style={inputStyle}
                          value={mat.ratePerGram ?? 3.5}
                          onChange={(e) => updateMaterial(idx, 'ratePerGram', Math.max(0.5, Number(e.target.value) || 0.5))}
                        />
                      </div>
                      <div>
                        <span style={smallLabelStyle}>Density</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0.5"
                          max="3"
                          style={inputStyle}
                          value={mat.density ?? 1.24}
                          onChange={(e) => updateMaterial(idx, 'density', Math.max(0.5, Number(e.target.value) || 1.24))}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => updateMaterial(idx, 'enabled', mat.enabled === false)}
                        style={{
                          padding: '8px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          background: mat.enabled === false ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.14)',
                          color: mat.enabled === false ? '#EF4444' : '#10B981',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          cursor: 'pointer'
                        }}
                      >
                        {mat.enabled === false ? 'OFF' : 'ON'}
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateMaterial(idx)}
                        title="Duplicate material profile (same colors & pricing)"
                        style={{
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: 'var(--primary)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          cursor: 'pointer'
                        }}
                      >
                        <Copy size={14} />
                        <span>Duplicate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMaterial(idx)}
                        disabled={(draft.materials || []).length <= 1}
                        title="Delete material (2-step verification)"
                        style={{
                          padding: '8px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: '#EF4444',
                          cursor: (draft.materials || []).length <= 1 ? 'not-allowed' : 'pointer'
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    {/* Per-Material Colors Bar */}
                    <div
                      style={{
                        marginTop: '10px',
                        paddingTop: '9px',
                        borderTop: '1px dashed var(--border-color)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                            <Palette size={13} color="#F97316" />
                            Colors for {mat.name || 'Material'}: <strong>{activeMatColors.length}</strong> / {(draft.colors || []).length}
                          </span>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            {activeMatColors.slice(0, 8).map((c) => (
                              <span
                                key={c.id}
                                title={c.name}
                                style={{
                                  width: '12px',
                                  height: '12px',
                                  borderRadius: '50%',
                                  backgroundColor: c.hex,
                                  border: '1px solid rgba(148, 163, 184, 0.5)'
                                }}
                              />
                            ))}
                            {activeMatColors.length > 8 && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>
                                +{activeMatColors.length - 8}
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedMatColors((prev) => ({ ...prev, [matKey]: !prev[matKey] }))}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '5px 10px',
                            borderRadius: '7px',
                            border: '1px solid var(--border-color)',
                            background: isColorsExpanded ? 'rgba(249, 115, 22, 0.14)' : 'var(--bg-card)',
                            color: isColorsExpanded ? '#EA580C' : 'var(--text-primary)',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <span>{isColorsExpanded ? 'Hide Colors' : `Select Colors (${activeMatColors.length})`}</span>
                          {isColorsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </div>

                      {isColorsExpanded && (
                        <div
                          style={{
                            padding: '10px',
                            borderRadius: '9px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-color)'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              Customize colors &amp; names specifically for <strong>{mat.name}</strong> (changes here apply only to this material):
                            </span>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => setAllColorsForMaterial(idx, 'all')}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--border-color)',
                                  background: 'var(--bg-surface)',
                                  color: 'var(--text-secondary)',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Select All
                              </button>
                              <button
                                type="button"
                                onClick={() => setAllColorsForMaterial(idx, 'one')}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px solid var(--border-color)',
                                  background: 'var(--bg-surface)',
                                  color: 'var(--text-secondary)',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                Keep 1 Only
                              </button>
                              <button
                                type="button"
                                onClick={() => addColor(idx)}
                                style={{
                                  padding: '4px 8px',
                                  borderRadius: '6px',
                                  border: '1px dashed rgba(249, 115, 22, 0.5)',
                                  background: 'rgba(249, 115, 22, 0.08)',
                                  color: 'var(--primary)',
                                  fontSize: '0.7rem',
                                  fontWeight: 700,
                                  cursor: 'pointer'
                                }}
                              >
                                + New Color
                              </button>
                            </div>
                          </div>

                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(235px, 1fr))',
                              gap: '8px'
                            }}
                          >
                            {(draft.colors || []).map((col, colorIdx) => {
                              const resolvedCol = resolveMaterialColor(col, mat);
                              const isChecked = matColorIds.includes(col.id);
                              const isColDisabled = col.enabled === false;
                              const hasOverride = Boolean(mat?.colorOverrides?.[col.id]);
                              return (
                                <div
                                  key={col.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '6px 8px',
                                    borderRadius: '9px',
                                    border: isChecked ? '1.5px solid #F97316' : '1px solid var(--border-color)',
                                    background: isChecked ? 'rgba(249, 115, 22, 0.08)' : 'var(--bg-surface)',
                                    opacity: isColDisabled ? 0.5 : (isChecked ? 1 : 0.72)
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => toggleMaterialColor(idx, col.id)}
                                    title={isChecked ? `Disable for ${mat.name}` : `Enable for ${mat.name}`}
                                    style={{
                                      width: '22px',
                                      height: '22px',
                                      borderRadius: '6px',
                                      border: isChecked ? '1px solid #EA580C' : '1px solid var(--border-color)',
                                      background: isChecked ? '#EA580C' : 'var(--bg-card)',
                                      color: '#FFFFFF',
                                      fontSize: '0.72rem',
                                      fontWeight: 800,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      cursor: 'pointer',
                                      flexShrink: 0
                                    }}
                                  >
                                    {isChecked ? '✓' : ''}
                                  </button>

                                  <input
                                    type="color"
                                    value={resolvedCol.hex || '#F97316'}
                                    onChange={(e) => updateMaterialColor(idx, col.id, 'hex', e.target.value)}
                                    aria-label={`Pick color for ${mat.name} - ${resolvedCol.name}`}
                                    title={`Change color hex only for ${mat.name}`}
                                    style={{
                                      width: '26px',
                                      height: '26px',
                                      padding: 0,
                                      border: 'none',
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      flexShrink: 0,
                                      background: 'transparent'
                                    }}
                                  />

                                  <input
                                    type="text"
                                    value={resolvedCol.name || ''}
                                    onChange={(e) => updateMaterialColor(idx, col.id, 'name', e.target.value)}
                                    placeholder={col.name || 'Color Name'}
                                    aria-label={`Color name for ${mat.name}`}
                                    title={`Edit color name only for ${mat.name}`}
                                    style={{
                                      flex: 1,
                                      minWidth: 0,
                                      background: 'var(--bg-card)',
                                      border: '1px solid var(--border-color)',
                                      borderRadius: '6px',
                                      padding: '4px 7px',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.74rem',
                                      fontWeight: 600
                                    }}
                                  />

                                  {hasOverride && (
                                    <button
                                      type="button"
                                      onClick={() => resetMaterialColorOverride(idx, col.id)}
                                      title="Reset to default color & name"
                                      style={{
                                        padding: '4px',
                                        borderRadius: '6px',
                                        border: '1px solid var(--border-color)',
                                        background: 'var(--bg-card)',
                                        color: 'var(--text-muted)',
                                        cursor: 'pointer',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                      }}
                                    >
                                      <RotateCcw size={11} />
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => removeColor(colorIdx)}
                                    disabled={(draft.colors || []).length <= 1}
                                    title="Delete color"
                                    style={{
                                      padding: '4px',
                                      borderRadius: '6px',
                                      border: '1px solid var(--border-color)',
                                      background: 'var(--bg-card)',
                                      color: '#EF4444',
                                      cursor: (draft.colors || []).length <= 1 ? 'not-allowed' : 'pointer',
                                      opacity: (draft.colors || []).length <= 1 ? 0.4 : 1,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0
                                    }}
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addMaterial}
              style={{
                marginTop: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px dashed rgba(249, 115, 22, 0.5)',
                background: 'rgba(249, 115, 22, 0.08)',
                color: 'var(--primary)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              <Plus size={15} />
              <span>Add Material</span>
            </button>
          </div>
        )}
      </div>

      {/* 02. Filament Colors */}
      <div style={cardStyle}>
        <button type="button" style={sectionHeadBtnStyle} onClick={() => toggleSection('colors')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Palette size={18} color="#F97316" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                02. Filament Colors ({(draft.colors || []).length})
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Add new filament colors, pick swatch hex code, or toggle visibility.
              </div>
            </div>
          </div>
          {openSections.colors ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {openSections.colors && (
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--border-color)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
                gap: '10px',
                marginTop: '14px'
              }}
            >
              {(draft.colors || []).map((col, idx) => (
                <div
                  key={col.id || idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 10px',
                    borderRadius: '10px',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    opacity: col.enabled === false ? 0.6 : 1
                  }}
                >
                  <input
                    type="color"
                    value={col.hex || '#F97316'}
                    onChange={(e) => updateColor(idx, 'hex', e.target.value)}
                    aria-label={`Color picker for ${col.name}`}
                    style={{
                      width: '32px',
                      height: '32px',
                      padding: 0,
                      border: 'none',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      flexShrink: 0,
                      background: 'transparent'
                    }}
                  />
                  <input
                    type="text"
                    style={{ ...inputStyle, flex: 1, minWidth: 0 }}
                    value={col.name || ''}
                    onChange={(e) => updateColor(idx, 'name', e.target.value)}
                    placeholder="Color Name"
                  />
                  <button
                    type="button"
                    onClick={() => assignColorToAllMaterials(col.id)}
                    title="Enable this color on all materials"
                    style={{
                      padding: '6px 8px',
                      borderRadius: '7px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-card)',
                      color: 'var(--text-secondary)',
                      fontWeight: 700,
                      fontSize: '0.68rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    All Mats
                  </button>
                  <button
                    type="button"
                    onClick={() => updateColor(idx, 'enabled', col.enabled === false)}
                    style={{
                      padding: '6px 9px',
                      borderRadius: '7px',
                      border: '1px solid var(--border-color)',
                      background: col.enabled === false ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.14)',
                      color: col.enabled === false ? '#EF4444' : '#10B981',
                      fontWeight: 700,
                      fontSize: '0.72rem',
                      cursor: 'pointer'
                    }}
                  >
                    {col.enabled === false ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeColor(idx)}
                    disabled={(draft.colors || []).length <= 1}
                    title="Delete color"
                    style={{
                      padding: '6px',
                      borderRadius: '7px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-card)',
                      color: '#EF4444',
                      cursor: (draft.colors || []).length <= 1 ? 'not-allowed' : 'pointer'
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => addColor(null)}
              style={{
                marginTop: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px dashed rgba(249, 115, 22, 0.5)',
                background: 'rgba(249, 115, 22, 0.08)',
                color: 'var(--primary)',
                fontWeight: 700,
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              <Plus size={15} />
              <span>Add Filament Color</span>
            </button>
          </div>
        )}
      </div>

      {/* 03. OrcaSlicer Process & Strength Locks */}
      <div style={cardStyle}>
        <button type="button" style={sectionHeadBtnStyle} onClick={() => toggleSection('process')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <SlidersHorizontal size={18} color="#F97316" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                03. Process &amp; Strength Controls
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Locked boxes or options stay visible on the Studio page but cannot be clicked by customers.
              </div>
            </div>
          </div>
          {openSections.process ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {openSections.process && (
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--border-color)' }}>
            {/* Master Box Locks */}
            <div style={{ marginTop: '14px', marginBottom: '14px' }}>
              <span style={{ ...smallLabelStyle, fontSize: '0.74rem', marginBottom: '8px' }}>
                Section Boxes (Click to Lock / Unlock Entire Control Box)
              </span>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                  gap: '8px'
                }}
              >
                {PROCESS_BOX_META.map((item) => {
                  const isOn = pc[item.key] !== false;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => toggleProcessBox(item.key)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        background: isOn ? 'var(--bg-surface)' : 'rgba(239, 68, 68, 0.06)',
                        border: `1px solid ${isOn ? 'var(--border-color)' : 'rgba(239, 68, 68, 0.35)'}`,
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{item.desc}</div>
                      </div>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 9px',
                          borderRadius: '999px',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          background: isOn ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                          color: isOn ? '#10B981' : '#EF4444',
                          flexShrink: 0
                        }}
                      >
                        {isOn ? <Unlock size={12} /> : <Lock size={12} />}
                        <span>{isOn ? 'Active' : 'Locked'}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Individual Option Pills Lock/Unlock */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: '10px'
              }}
            >
              <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
                <span style={smallLabelStyle}>Layer Height Options</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {(pc.layerPresets || []).map((item, idx) => {
                    const isOn = item.enabled !== false;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => toggleProcessOption('layerPresets', idx)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '7px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          border: `1px solid ${isOn ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                          background: isOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)',
                          color: isOn ? '#10B981' : '#EF4444',
                          cursor: 'pointer'
                        }}
                      >
                        {LAYER_LABELS[item.value] || `${item.value}mm`} · {isOn ? 'ON' : 'OFF'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
                <span style={smallLabelStyle}>Nozzle Size Options</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {(pc.nozzles || []).map((item, idx) => {
                    const isOn = item.enabled !== false;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => toggleProcessOption('nozzles', idx)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '7px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          border: `1px solid ${isOn ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                          background: isOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)',
                          color: isOn ? '#10B981' : '#EF4444',
                          cursor: 'pointer'
                        }}
                      >
                        {item.value}mm · {isOn ? 'ON' : 'OFF'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
                <span style={smallLabelStyle}>Support Mode Options</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {(pc.supports || []).map((item, idx) => {
                    const isOn = item.enabled !== false;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleProcessOption('supports', idx)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '7px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          border: `1px solid ${isOn ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                          background: isOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)',
                          color: isOn ? '#10B981' : '#EF4444',
                          cursor: 'pointer'
                        }}
                      >
                        {SUPPORT_LABELS[item.id] || item.id} · {isOn ? 'ON' : 'OFF'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}>
                <span style={smallLabelStyle}>Infill Pattern Options</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {(pc.infillPatterns || []).map((item, idx) => {
                    const isOn = item.enabled !== false;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleProcessOption('infillPatterns', idx)}
                        style={{
                          padding: '5px 9px',
                          borderRadius: '7px',
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          border: `1px solid ${isOn ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
                          background: isOn ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.1)',
                          color: isOn ? '#10B981' : '#EF4444',
                          cursor: 'pointer'
                        }}
                      >
                        {PATTERN_LABELS[item.id] || item.id} · {isOn ? 'ON' : 'OFF'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 04. Pricing & Turnaround Rules */}
      <div style={cardStyle}>
        <button type="button" style={sectionHeadBtnStyle} onClick={() => toggleSection('pricing')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <IndianRupee size={18} color="#F97316" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>04. Pricing, Rush Fee &amp; Bulk Discounts</div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Control slicing calibration fee, free setup threshold, 24h rush surcharge, and piece tiers.
              </div>
            </div>
          </div>
          {openSections.pricing ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>

        {openSections.pricing && (
          <div style={{ padding: '0 18px 18px', borderTop: '1px solid var(--border-color)' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                gap: '10px',
                marginTop: '14px'
              }}
            >
              <div>
                <span style={smallLabelStyle}>Base Setup Fee (₹)</span>
                <input
                  type="number"
                  min="0"
                  style={inputStyle}
                  value={pr.baseSetupFee ?? 79}
                  onChange={(e) => updatePricing('baseSetupFee', Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <span style={smallLabelStyle}>Free Setup Above (₹)</span>
                <input
                  type="number"
                  min="0"
                  style={inputStyle}
                  value={pr.setupWaiverThreshold ?? 450}
                  onChange={(e) => updatePricing('setupWaiverThreshold', Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <span style={smallLabelStyle}>Min Unit Price (₹)</span>
                <input
                  type="number"
                  min="1"
                  style={inputStyle}
                  value={pr.minUnitPrice ?? 69}
                  onChange={(e) => updatePricing('minUnitPrice', Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
              <div>
                <span style={smallLabelStyle}>24h Rush Fee (₹)</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="number"
                    min="0"
                    style={inputStyle}
                    value={pr.rushFee ?? 149}
                    onChange={(e) => updatePricing('rushFee', Math.max(0, Number(e.target.value) || 0))}
                  />
                  <button
                    type="button"
                    onClick={() => updatePricing('rushEnabled', pr.rushEnabled === false)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: pr.rushEnabled === false ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.14)',
                      color: pr.rushEnabled === false ? '#EF4444' : '#10B981',
                      fontWeight: 700,
                      fontSize: '0.74rem',
                      cursor: 'pointer'
                    }}
                  >
                    {pr.rushEnabled === false ? 'OFF' : 'ON'}
                  </button>
                </div>
              </div>
              <div>
                <span style={smallLabelStyle}>3+ Pieces Discount (%)</span>
                <input
                  type="number"
                  min="0"
                  max="80"
                  style={inputStyle}
                  value={pr.discountTier3 ?? 8}
                  onChange={(e) => updatePricing('discountTier3', Math.max(0, Math.min(80, Number(e.target.value) || 0)))}
                />
              </div>
              <div>
                <span style={smallLabelStyle}>6+ Pieces Discount (%)</span>
                <input
                  type="number"
                  min="0"
                  max="80"
                  style={inputStyle}
                  value={pr.discountTier6 ?? 12}
                  onChange={(e) => updatePricing('discountTier6', Math.max(0, Math.min(80, Number(e.target.value) || 0)))}
                />
              </div>
              <div>
                <span style={smallLabelStyle}>10+ Pieces Discount (%)</span>
                <input
                  type="number"
                  min="0"
                  max="80"
                  style={inputStyle}
                  value={pr.discountTier10 ?? 18}
                  onChange={(e) => updatePricing('discountTier10', Math.max(0, Math.min(80, Number(e.target.value) || 0)))}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCustom3DStudio;
