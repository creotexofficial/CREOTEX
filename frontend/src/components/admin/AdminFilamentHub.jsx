import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { useCart } from '../../context/CartContext';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';
import { DEFAULT_FILAMENT_COLORS, FILAMENT_SUBCATEGORIES } from '../../data/productsData';
import { resolveImageUrl } from '../../data/productImages';
import { compressImageFile, mediaLibraryService } from '../../services/mediaLibraryService';
import { ThumbnailCropEditor } from './ThumbnailCropEditor';
import {
  CircleDot,
  Crop,
  Layers,
  Plus,
  Edit3,
  Trash2,
  UploadCloud,
  Search,
  Check,
  X,
  Save,
  ExternalLink,
  RotateCcw,
  ArrowLeft,
  Image as ImageIcon,
  EyeOff,
  Palette,
  Sparkles,
  Info,
  ArrowUp,
  ArrowDown,
  Star
} from 'lucide-react';

// 11 Photorealistic 3D Spool Presets
const PRESET_SPOOL_IMAGES = [
  { label: "Sunflower Yellow", url: "/filaments/spool_yellow_dragon.jpg", hex: "#EAB308" },
  { label: "Pitch Black", url: "/filaments/spool_black_dragon.jpg", hex: "#111111" },
  { label: "Bone White", url: "/filaments/spool_white_dragon.jpg", hex: "#F5F0EB" },
  { label: "Crimson Red", url: "/filaments/spool_abs_red.jpg", hex: "#DC2626" },
  { label: "Signal Orange", url: "/filaments/spool_petg_orange.jpg", hex: "#EA580C" },
  { label: "Royal Blue", url: "/filaments/spool_pla_blue.jpg", hex: "#1D4ED8" },
  { label: "Army Olive", url: "/filaments/spool_pla_matte.jpg", hex: "#4D7C0F" },
  { label: "Carbon Fiber Gray", url: "/filaments/spool_petg_cf.jpg", hex: "#374151" },
  { label: "Pacific Teal", url: "/filaments/spool_asa_teal.jpg", hex: "#06B6D4" },
  { label: "Transparent PETG", url: "/filaments/spool_petg_trans.jpg", hex: "#CBD5E1" },
  { label: "Refill Roll Pack", url: "/filaments/refill_spool_pack.jpg", hex: "#94A3B8" }
];

/**
 * Photorealistic Vector 3D Spool Renderer Fallback
 * Guaranteed to NEVER show a broken image icon. Renders rich metallic lighting & color winding.
 */
const DynamicSpoolVisual = ({ colorHex = '#0066CC', colorName = 'Filament', customImage = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [customImage]);

  // If custom image exists and hasn't failed, show it
  if (customImage && !imgFailed) {
    return (
      <img
        src={customImage}
        alt={colorName}
        onError={() => setImgFailed(true)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block'
        }}
      />
    );
  }

  // Otherwise render our gorgeous 3D vector spool
  return (
    <svg
      viewBox="0 0 320 320"
      style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 12px 24px rgba(0,0,0,0.18))' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id={`spoolFlangeGrad-${colorHex}`} cx="45%" cy="40%" r="55%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="65%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
        <linearGradient id={`filamentWinding-${colorHex}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="25%" stopColor={colorHex} />
          <stop offset="70%" stopColor={colorHex} />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="hubGloss" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Outer Flange Rim */}
      <circle cx="160" cy="160" r="142" fill={`url(#spoolFlangeGrad-${colorHex})`} stroke="#475569" strokeWidth="4" />
      <circle cx="160" cy="160" r="136" fill="none" stroke="#64748B" strokeWidth="1.5" strokeOpacity="0.5" />

      {/* Filament Coils Area */}
      <circle cx="160" cy="160" r="126" fill={`url(#filamentWinding-${colorHex})`} stroke="#0F172A" strokeWidth="2" />

      {/* Realistic Filament Texture Ridges */}
      <circle cx="160" cy="160" r="118" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.25" />
      <circle cx="160" cy="160" r="108" fill="none" stroke="#000000" strokeWidth="1" strokeOpacity="0.3" />
      <circle cx="160" cy="160" r="98" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.2" />
      <circle cx="160" cy="160" r="88" fill="none" stroke="#000000" strokeWidth="1" strokeOpacity="0.3" />
      <circle cx="160" cy="160" r="78" fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity="0.25" />

      {/* Inner Transparent Spool Hub */}
      <circle cx="160" cy="160" r="68" fill="#1E293B" stroke="#64748B" strokeWidth="3" />
      <circle cx="160" cy="160" r="68" fill="url(#hubGloss)" />

      {/* Hub Cutout Holes (Bambu / Prusa style lightweight spool) */}
      {[0, 60, 120, 180, 240, 300].map((angle) => {
        const rad = (angle * Math.PI) / 180;
        const hx = 160 + 44 * Math.cos(rad);
        const hy = 160 + 44 * Math.sin(rad);
        return <circle key={angle} cx={hx} cy={hy} r="10" fill="#0B0F19" stroke="#334155" strokeWidth="1.5" />;
      })}

      {/* Center Mounting Spindle Bore */}
      <circle cx="160" cy="160" r="24" fill="#0B0F19" stroke="#94A3B8" strokeWidth="3" />

      {/* Creotex Branding Spec Label */}
      <rect x="110" y="248" width="100" height="20" rx="10" fill="rgba(15, 23, 42, 0.85)" stroke="#64748B" strokeWidth="1" />
      <text x="160" y="262" fill="#38BDF8" fontFamily="'JetBrains Mono', monospace" fontSize="9" fontWeight="800" textAnchor="middle">
        1.75mm • 1KG
      </text>
    </svg>
  );
};

export const AdminFilamentHub = () => {
  const {
    products,
    filamentSubcategories,
    filamentSectionSettings,
    updateFilamentSectionSettings,
    updateFilamentSubcategory,
    addFilamentSubcategory,
    toggleFilamentSubcategoryPublish,
    deleteFilamentSubcategory,
    resetFilamentSubcategoriesDefaults,
    navigateToFilaments,
    deletedMediaUrls,
    showToast
  } = useCart();

  const [libraryAssets, setLibraryAssets] = useState(() => mediaLibraryService.getCached() || []);

  const refreshLibraryAssets = useCallback(() => {
    mediaLibraryService
      .list({ forceRefresh: true })
      .then((items) => {
        if (Array.isArray(items)) setLibraryAssets(items);
      })
      .catch(() => {});
  }, []);

  // Variant button management states (Type & Net Weight)
  const [newWeightLabel, setNewWeightLabel] = useState('');
  const [newWeightMultiplier, setNewWeightMultiplier] = useState('1');
  const [newTypeLabel, setNewTypeLabel] = useState('');
  const [newTypeMultiplier, setNewTypeMultiplier] = useState('1');

  // Mode: null = Subcategories Grid View, 'string' = Active Subcategory Key for Studio Editor
  const [activeSubKey, setActiveSubKey] = useState(null);
  const [savedSubSnapshot, setSavedSubSnapshot] = useState('');
  const { requestGuardedAction, requestTwoStepDelete } = useAdminUnsaved();

  // Filter tab on the overview list: 'all' | 'published' | 'draft' | 'pla' | 'petg' | 'engineering'
  const [overviewFilter, setOverviewFilter] = useState('all');

  // Subcategory Form State for Studio Editor
  const [subForm, setSubForm] = useState({
    id: '',
    name: '',
    displayName: '',
    subCategoryKey: '',
    badge: '',
    badgeColor: '#06B6D4',
    accentColor: '#06B6D4',
    subtitle: '',
    price: 899,
    originalPrice: 1399,
    stock: 150,
    desc: '',
    printTemp: '200°C - 230°C',
    bedTemp: '50°C - 65°C',
    speed: 'Up to 500 mm/s',
    strength: 'High Durability',
    published: true,
    image: '/filaments/spool_pla_blue.jpg',
    colors: []
  });

  // Create Subcategory Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    displayName: '',
    subCategoryKey: '',
    badge: 'New Material',
    badgeColor: '#0066CC',
    accentColor: '#0066CC',
    subtitle: 'Everyday precision 3D printing filament',
    price: 999,
    originalPrice: 1499,
    stock: 150,
    desc: 'High-performance 3D filament engineered for smooth extrusion, high tensile strength, and zero warping.',
    printTemp: '200°C - 230°C',
    bedTemp: '50°C - 60°C',
    speed: 'Up to 500 mm/s',
    strength: 'High Toughness',
    image: '/filaments/spool_pla_blue.jpg',
    published: true,
    colors: [
      { name: "Pitch Black", hex: "#111111", image: "/filaments/spool_black_dragon.jpg" },
      { name: "Bone White", hex: "#F5F0EB", image: "/filaments/spool_white_dragon.jpg" },
      { name: "Royal Blue", hex: "#1D4ED8", image: "/filaments/spool_pla_blue.jpg" },
      { name: "Crimson Red", hex: "#DC2626", image: "/filaments/spool_abs_red.jpg" },
      { name: "Signal Orange", hex: "#EA580C", image: "/filaments/spool_petg_orange.jpg" },
      { name: "Sunflower Yellow", hex: "#EAB308", image: "/filaments/spool_yellow_dragon.jpg" }
    ]
  });

  // Selected Color variant currently being previewed / edited in the right-side Live Studio
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);
  // Active photo index within the selected color variant's gallery (0 = #1 primary cover)
  const [activeStudioImageIndex, setActiveStudioImageIndex] = useState(0);
  const [isCoverCropOpen, setIsCoverCropOpen] = useState(false);
  const [isStudioCropOpen, setIsStudioCropOpen] = useState(false);
  const [isCreateCropOpen, setIsCreateCropOpen] = useState(false);

  // Reset active photo index when switching color variant
  React.useEffect(() => {
    setActiveStudioImageIndex(0);
    setIsStudioCropOpen(false);
  }, [selectedColorIndex]);

  // Left column color search & filter state
  const [colorSearchQuery, setColorSearchQuery] = useState('');
  const [colorFilterTab, setColorFilterTab] = useState('all'); // 'all' | 'with-photo' | 'auto-tint'

  // Inline "Add New Color" drawer state
  const [isAddingColor, setIsAddingColor] = useState(false);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#EAB308');
  const [newColorImage, setNewColorImage] = useState('');
  const [colorFileName, setColorFileName] = useState('');

  // Hidden file inputs for direct device upload
  const studioFileInputRef = useRef(null);
  const newColorFileInputRef = useRef(null);
  const categoryCoverFileInputRef = useRef(null);
  const createSubFileInputRef = useRef(null);

  const handleProcessCategoryCoverFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    try {
      const optimized = await compressImageFile(file);
      mediaLibraryService
        .saveSingleToDatabase({ ...optimized, source: 'Filament' })
        .then(() => {
          const cached = mediaLibraryService.getCached();
          if (cached) setLibraryAssets(cached);
        })
        .catch(() => {});
      setSubForm(prev => ({ ...prev, image: optimized.url }));
      setIsCoverCropOpen(true);
      showToast(`Showcase cover photo uploaded! Adjust/crop in preview, then click "Save All Changes".`, 'success');
    } catch {
      alert('Could not process the selected image file.');
    }
  };

  // Open the studio editor for a subcategory
  const handleOpenEditor = (sub) => {
    const matchedProduct = (products || []).find(
      p => p.subCategory && p.subCategory.toLowerCase() === sub.subCategoryKey.toLowerCase()
    );

    const rawColors = (matchedProduct?.colors && matchedProduct.colors.length > 0)
      ? matchedProduct.colors
      : (sub.colors && sub.colors.length > 0)
      ? sub.colors
      : DEFAULT_FILAMENT_COLORS;

    // Ensure every color has both image string and images array for multi-photo support
    const colorsToLoad = rawColors.map(c => {
      let imgs = [];
      if (Array.isArray(c?.images) && c.images.length > 0) {
        imgs = c.images.filter(Boolean);
      } else if (c?.image) {
        imgs = [c.image];
      }
      return {
        ...c,
        image: imgs[0] || c?.image || '',
        images: imgs
      };
    });

    const initialSubForm = {
      id: sub.id,
      name: sub.name || sub.subCategoryKey,
      displayName: sub.displayName || sub.name || sub.subCategoryKey,
      subCategoryKey: sub.subCategoryKey,
      badge: sub.badge || 'New Material',
      badgeColor: sub.badgeColor || '#06B6D4',
      accentColor: sub.accentColor || '#06B6D4',
      subtitle: sub.subtitle || sub.desc || '',
      price: matchedProduct?.price || sub.price || 899,
      originalPrice: matchedProduct?.originalPrice || sub.originalPrice || 1399,
      stock: matchedProduct?.stock || sub.stock || 150,
      desc: sub.desc || 'High-performance 3D filament engineered for smooth trouble-free extrusion.',
      printTemp: sub.printTemp || '200°C - 230°C',
      bedTemp: sub.bedTemp || '50°C - 65°C',
      speed: sub.speed || 'Up to 500 mm/s',
      strength: sub.strength || 'High Durability',
      published: sub.published !== false,
      image: sub.image || '/filaments/spool_pla_blue.jpg',
      colors: JSON.parse(JSON.stringify(colorsToLoad))
    };

    setActiveSubKey(sub.subCategoryKey);
    setSubForm(initialSubForm);
    setSavedSubSnapshot(JSON.stringify(initialSubForm));

    setSelectedColorIndex(0);
    setActiveStudioImageIndex(0);
    setColorSearchQuery('');
    setColorFilterTab('all');
    setIsAddingColor(false);
    setNewColorName('');
    setNewColorHex('#EAB308');
    setNewColorImage('');
    setColorFileName('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Close editor and return to subcategories grid
  const closeSubEditor = () => {
    setActiveSubKey(null);
    setSavedSubSnapshot('');
    setIsCoverCropOpen(false);
    setIsStudioCropOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToList = () => {
    requestGuardedAction(closeSubEditor, 'filament-editor');
  };

  // Handle Delete Subcategory with 2-step verification
  const handleDeleteSubcategory = (subKey, displayName, e) => {
    if (e) e.stopPropagation();
    requestTwoStepDelete({
      title: 'Delete Filament Subcategory',
      itemName: displayName || subKey,
      description: `You are about to permanently delete subcategory "${displayName || subKey}" and remove its products from the store.`,
      warningText: 'All colors, photos, specs, and storefront listings inside this filament subcategory will be permanently removed.',
      confirmLabel: 'Confirm Delete Subcategory',
      onConfirm: () => {
        deleteFilamentSubcategory(subKey);
        if (activeSubKey && activeSubKey.toLowerCase() === subKey.toLowerCase()) {
          setActiveSubKey(null);
        }
      }
    });
  };

  // Handle Create Subcategory Form Submit
  const handleCreateSubcategorySubmit = (e, options = {}) => {
    if (e) e.preventDefault();
    if (!createForm.displayName.trim()) {
      alert('Please enter subcategory display name (e.g. PLA Silk Gradient).');
      return false;
    }

    const generatedKey = (createForm.subCategoryKey || createForm.displayName)
      .trim()
      .toUpperCase()
      .replace(/\s+/g, '_')
      .replace(/[^A-Z0-9_]/g, '');

    const newSub = addFilamentSubcategory({
      ...createForm,
      displayName: createForm.displayName.trim(),
      name: createForm.displayName.trim(),
      subCategoryKey: generatedKey
    });

    setIsCreateModalOpen(false);
    setIsCreateCropOpen(false);
    // Reset create form to defaults
    setCreateForm({
      displayName: '',
      subCategoryKey: '',
      badge: 'New Material',
      badgeColor: '#0066CC',
      accentColor: '#0066CC',
      subtitle: 'Everyday precision 3D printing filament',
      price: 999,
      originalPrice: 1499,
      stock: 150,
      desc: 'High-performance 3D filament engineered for smooth extrusion, high tensile strength, and zero warping.',
      printTemp: '200°C - 230°C',
      bedTemp: '50°C - 60°C',
      speed: 'Up to 500 mm/s',
      strength: 'High Toughness',
      image: '/filaments/spool_pla_blue.jpg',
      published: true,
      colors: [
        { name: "Pitch Black", hex: "#111111", image: "/filaments/spool_black_dragon.jpg" },
        { name: "Bone White", hex: "#F5F0EB", image: "/filaments/spool_white_dragon.jpg" },
        { name: "Royal Blue", hex: "#1D4ED8", image: "/filaments/spool_pla_blue.jpg" },
        { name: "Crimson Red", hex: "#DC2626", image: "/filaments/spool_abs_red.jpg" },
        { name: "Signal Orange", hex: "#EA580C", image: "/filaments/spool_petg_orange.jpg" },
        { name: "Sunflower Yellow", hex: "#EAB308", image: "/filaments/spool_yellow_dragon.jpg" }
      ]
    });

    if (!options?.skipNavigate) {
      // Automatically open the studio editor for the new subcategory
      handleOpenEditor(newSub);
    }
    return true;
  };

  // Save all changes (updates CartContext and syncs product catalog)
  const handleSaveSubcategory = (e, options = {}) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!subForm.displayName.trim()) {
      alert('Please enter subcategory name.');
      return false;
    }

    const finalizedColors = subForm.colors.map(c => {
      const imgs = Array.isArray(c?.images) && c.images.length > 0 ? c.images.filter(Boolean) : (c?.image ? [c.image] : []);
      return {
        ...c,
        image: imgs[0] || '',
        images: imgs
      };
    });

    const nextSavedForm = {
      ...subForm,
      displayName: subForm.displayName.trim(),
      name: subForm.name.trim() || subForm.subCategoryKey,
      badge: subForm.badge.trim(),
      subtitle: (subForm.subtitle || subForm.desc || '').trim(),
      price: parseFloat(subForm.price) || 899,
      originalPrice: parseFloat(subForm.originalPrice) || 1399,
      stock: parseInt(subForm.stock, 10) || 150,
      colors: finalizedColors
    };

    updateFilamentSubcategory(subForm.subCategoryKey, {
      id: nextSavedForm.id,
      displayName: nextSavedForm.displayName,
      name: nextSavedForm.name,
      subCategoryKey: nextSavedForm.subCategoryKey,
      badge: nextSavedForm.badge,
      badgeColor: nextSavedForm.badgeColor,
      accentColor: nextSavedForm.accentColor,
      subtitle: nextSavedForm.subtitle,
      price: nextSavedForm.price,
      originalPrice: nextSavedForm.originalPrice,
      stock: nextSavedForm.stock,
      desc: nextSavedForm.desc,
      printTemp: nextSavedForm.printTemp,
      bedTemp: nextSavedForm.bedTemp,
      speed: nextSavedForm.speed,
      strength: nextSavedForm.strength,
      published: nextSavedForm.published,
      image: nextSavedForm.image,
      colors: finalizedColors
    });

    setSubForm(nextSavedForm);
    setSavedSubSnapshot(JSON.stringify(nextSavedForm));
    showToast(`"${nextSavedForm.displayName}" and ${finalizedColors.length} colors saved successfully!`, 'success');
    if (!options?.skipNavigate) {
      closeSubEditor();
    }
    return true;
  };

  const isSubEditorDirty = Boolean(
    activeSubKey &&
    savedSubSnapshot &&
    JSON.stringify(subForm) !== savedSubSnapshot
  );

  useAdminUnsavedGuard('filament-editor', {
    isDirty: isSubEditorDirty,
    title: `Filament Editor (${subForm.displayName || activeSubKey || 'Subcategory'})`,
    onSave: (opts) => handleSaveSubcategory(null, opts),
    onDiscard: () => {
      if (savedSubSnapshot) {
        try {
          setSubForm(JSON.parse(savedSubSnapshot));
        } catch {}
      }
    }
  });

  useAdminUnsavedGuard('filament-create', {
    isDirty: Boolean(isCreateModalOpen && (createForm.displayName.trim() || createForm.subCategoryKey.trim())),
    title: 'New Filament Subcategory',
    onSave: (opts) => handleCreateSubcategorySubmit(null, opts),
    onDiscard: () => setIsCreateModalOpen(false)
  });

  useEffect(() => {
    refreshLibraryAssets();
  }, [refreshLibraryAssets, activeSubKey, isCreateModalOpen]);

  // Dynamically extract all spool & media images that actually exist in MongoDB (MediaAsset + Filament Products/Subcategories), excluding deleted URLs
  const databaseSpoolImages = useMemo(() => {
    const deletedSet = new Set(
      (deletedMediaUrls || []).flatMap((u) => [u, resolveImageUrl(u)].filter(Boolean))
    );
    const map = new Map();

    const addSpoolImage = (rawUrl, label, source, hex) => {
      if (!rawUrl || typeof rawUrl !== 'string') return;
      const trimmed = rawUrl.trim();
      const resolved = resolveImageUrl(trimmed) || (trimmed.startsWith('data:') ? trimmed : null);
      if (!resolved) return;
      if (deletedSet.has(trimmed) || deletedSet.has(resolved)) return;
      if (map.has(resolved)) return;
      map.set(resolved, {
        url: resolved,
        label: label || 'Database Image',
        source: source || 'Database',
        ...(hex ? { hex } : {})
      });
    };

    // 1. All live images from MongoDB MediaAsset (Image Library + Admin uploads)
    (libraryAssets || []).forEach((item) => {
      addSpoolImage(item?.url, item?.name || 'Library Image', item?.source || 'Media DB');
    });

    // 2. Gather all actual spool images from filaments products in database
    (products || []).forEach(p => {
      if (p.category === 'filaments') {
        addSpoolImage(
          p.image,
          p.name ? p.name.replace(/Creotex\s*/i, '').split('1.75mm')[0].trim() || 'Filament Spool' : 'Filament Spool',
          'Database Product'
        );
        if (Array.isArray(p.images)) {
          p.images.forEach((img, i) => {
            addSpoolImage(
              img,
              `${p.name ? p.name.split('1.75mm')[0].trim() : 'Spool'} #${i + 1}`,
              'Database Gallery'
            );
          });
        }
        if (Array.isArray(p.colors)) {
          p.colors.forEach(c => {
            addSpoolImage(c?.image, c?.name || 'Color Spool', 'Database Color', c?.hex);
            if (Array.isArray(c?.images)) {
              c.images.forEach((cImgItem, idx) => {
                addSpoolImage(cImgItem, `${c.name || 'Color'} #${idx + 1}`, 'Database Color Photo', c?.hex);
              });
            }
          });
        }
      }
    });

    // 3. Gather from filamentSubcategories in database
    (filamentSubcategories || []).forEach(sub => {
      addSpoolImage(sub?.image, sub?.displayName || sub?.name || 'Category Spool', 'Category Spool', sub?.colorHex);
      if (Array.isArray(sub?.colors)) {
        sub.colors.forEach(c => {
          addSpoolImage(c?.image, c?.name || 'Category Color', 'Color Spool', c?.hex);
          if (Array.isArray(c?.images)) {
            c.images.forEach((img, idx) => {
              addSpoolImage(img, `${c.name || 'Color'} #${idx + 1}`, 'Color Photo', c?.hex);
            });
          }
        });
      }
    });

    // 4. Fallback to confirmed preset spool files only if database has zero non-deleted images
    if (map.size === 0) {
      PRESET_SPOOL_IMAGES.slice(0, 10).forEach(pr => addSpoolImage(pr.url, pr.label, 'Preset', pr.hex));
    }

    return Array.from(map.values());
  }, [libraryAssets, products, filamentSubcategories, deletedMediaUrls]);

  // Active color currently selected in the Live Studio
  const activeColor = subForm.colors[selectedColorIndex] || subForm.colors[0] || {
    name: 'Pitch Black',
    hex: '#111111',
    image: '/filaments/spool_black_dragon.jpg',
    images: ['/filaments/spool_black_dragon.jpg']
  };

  const activeColorImages = useMemo(() => {
    if (Array.isArray(activeColor?.images) && activeColor.images.length > 0) {
      return activeColor.images.filter(Boolean);
    }
    if (activeColor?.image) {
      return [activeColor.image];
    }
    return [];
  }, [activeColor]);

  const currentStudioImage = activeColorImages[activeStudioImageIndex] || activeColorImages[0] || activeColor?.image || '';

  const handleUpdateActiveColorImages = (newImages) => {
    const validImages = Array.isArray(newImages) ? newImages.filter(Boolean) : [];
    setSubForm(prev => {
      const nextColors = [...prev.colors];
      if (nextColors[selectedColorIndex]) {
        nextColors[selectedColorIndex] = {
          ...nextColors[selectedColorIndex],
          images: validImages,
          image: validImages[0] || ''
        };
      }
      return { ...prev, colors: nextColors };
    });
  };

  // Attach a preset spool photo to active color (appends as new photo or selects existing)
  const handleSelectPresetForActiveColor = (presetUrl) => {
    if (!presetUrl) return;
    const currentImgs = [...activeColorImages];
    if (currentImgs.includes(presetUrl)) {
      setActiveStudioImageIndex(currentImgs.indexOf(presetUrl));
      showToast(`Viewing preset photo for ${activeColor.name}`, 'info');
      return;
    }
    const updated = [...currentImgs, presetUrl];
    handleUpdateActiveColorImages(updated);
    setActiveStudioImageIndex(updated.length - 1);
    showToast(`Added preset photo #${updated.length} to ${activeColor.name}!`, 'success');
  };

  // Upload custom photo(s) for the active color (auto-compressed for MongoDB persistence)
  const handleProcessStudioFiles = async (files) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
    if (validFiles.length === 0) {
      alert('Please select valid image file(s) (PNG, JPG, WEBP).');
      return;
    }

    const compressed = await Promise.all(
      validFiles.map((file) => compressImageFile(file).catch(() => null))
    );
    const validItems = compressed.filter(Boolean);
    if (validItems.length > 0) {
      mediaLibraryService
        .uploadBatch(validItems.map((it) => ({ ...it, source: 'Filament' })))
        .then(() => {
          const cached = mediaLibraryService.getCached();
          if (cached) setLibraryAssets(cached);
        })
        .catch(() => {});
      const newBase64Images = validItems.map((it) => it.url);
      const currentImgs = [...activeColorImages];
      const updated = [...currentImgs, ...newBase64Images];
      handleUpdateActiveColorImages(updated);
      setActiveStudioImageIndex(updated.length - 1);
      showToast(`Uploaded ${newBase64Images.length} photo(s) for ${activeColor.name}!`, 'success');
    }
  };

  // Remove single image from active color's gallery
  const handleRemoveColorImage = (imgIndex) => {
    const colorName = activeColor?.name || 'Color';
    requestTwoStepDelete({
      title: 'Remove Product Photo',
      itemName: `${colorName} — Photo #${imgIndex + 1}`,
      description: `Remove Photo #${imgIndex + 1} from ${colorName}?`,
      warningText: 'This photo will be removed from the color gallery once you save your changes.',
      confirmLabel: 'Confirm Remove Photo',
      onConfirm: () => {
        const currentImgs = [...activeColorImages];
        const updated = currentImgs.filter((_, idx) => idx !== imgIndex);
        handleUpdateActiveColorImages(updated);
        setActiveStudioImageIndex(prev => Math.max(0, Math.min(prev, updated.length - 1)));
        showToast(`Photo #${imgIndex + 1} removed from ${colorName}`, 'info');
      }
    });
  };

  // Set any image as #1 (Primary Cover Image)
  const handleSetPrimaryColorImage = (imgIndex) => {
    const currentImgs = [...activeColorImages];
    if (imgIndex <= 0 || imgIndex >= currentImgs.length) return;
    const target = currentImgs[imgIndex];
    const remaining = currentImgs.filter((_, idx) => idx !== imgIndex);
    const updated = [target, ...remaining];
    handleUpdateActiveColorImages(updated);
    setActiveStudioImageIndex(0);
    showToast(`Set as Primary (#1 Cover) photo for ${activeColor.name}!`, 'success');
  };

  // Reorder image: move earlier (-1) or later (+1)
  const handleMoveColorImage = (imgIndex, direction) => {
    const currentImgs = [...activeColorImages];
    const targetIdx = imgIndex + direction;
    if (targetIdx < 0 || targetIdx >= currentImgs.length) return;
    const temp = currentImgs[imgIndex];
    currentImgs[imgIndex] = currentImgs[targetIdx];
    currentImgs[targetIdx] = temp;
    handleUpdateActiveColorImages(currentImgs);
    setActiveStudioImageIndex(targetIdx);
  };

  // Revert active color to dynamic procedural color tint
  const handleRevertActiveColorToTint = () => {
    handleUpdateActiveColorImages([]);
    setActiveStudioImageIndex(0);
    showToast(`${activeColor.name} now uses dynamic color tint!`, 'info');
  };

  // Quick edit color name inline in table
  const handleColorNameChange = (newName, index) => {
    setSubForm(prev => {
      const next = [...prev.colors];
      next[index] = { ...next[index], name: newName };
      return { ...prev, colors: next };
    });
  };

  // Quick edit color hex inline in table
  const handleColorHexChange = (newHex, index) => {
    setSubForm(prev => {
      const next = [...prev.colors];
      next[index] = { ...next[index], hex: newHex };
      return { ...prev, colors: next };
    });
  };

  // Delete a color variant
  const handleDeleteColor = (index, e) => {
    if (e) e.stopPropagation();
    const colName = subForm.colors[index]?.name || `Color #${index + 1}`;
    requestTwoStepDelete({
      title: 'Delete Color Variant',
      itemName: colName,
      description: `You are about to remove color "${colName}" from this filament subcategory.`,
      warningText: 'All images and color swatch settings for this color variant will be removed.',
      confirmLabel: 'Confirm Delete Color',
      onConfirm: () => {
        setSubForm(prev => {
          const next = prev.colors.filter((_, i) => i !== index);
          return { ...prev, colors: next };
        });
        if (selectedColorIndex >= subForm.colors.length - 1) {
          setSelectedColorIndex(Math.max(0, subForm.colors.length - 2));
        }
      }
    });
  };

  // Add new color to the subcategory
  const handleAddNewColor = () => {
    if (!newColorName.trim()) {
      alert('Please enter a color name (e.g. Metallic Gold, Lavender Purple).');
      return;
    }

    const newCol = {
      name: newColorName.trim(),
      hex: newColorHex,
      image: newColorImage.trim()
    };

    setSubForm(prev => ({
      ...prev,
      colors: [newCol, ...prev.colors]
    }));

    setNewColorName('');
    setNewColorHex('#EAB308');
    setNewColorImage('');
    setColorFileName('');
    setIsAddingColor(false);
    setSelectedColorIndex(0);
    showToast(`Color "${newCol.name}" added to top of list!`, 'success');
  };

  // Process file for Add New Color drawer (auto-compressed for MongoDB persistence)
  const handleProcessNewColorFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return;
    }
    setColorFileName(file.name);
    try {
      const optimized = await compressImageFile(file);
      mediaLibraryService
        .saveSingleToDatabase({ ...optimized, source: 'Filament' })
        .then(() => {
          const cached = mediaLibraryService.getCached();
          if (cached) setLibraryAssets(cached);
        })
        .catch(() => {});
      setNewColorImage(optimized.url);
    } catch {
      alert('Could not process the selected image file.');
    }
  };

  // Filtered colors list for the left directory pane
  const filteredColors = useMemo(() => {
    return subForm.colors.map((col, originalIndex) => ({ ...col, originalIndex })).filter((col) => {
      // 1. Tab filter
      const hasPhoto = Boolean(col.image || (Array.isArray(col.images) && col.images.length > 0));
      if (colorFilterTab === 'with-photo' && !hasPhoto) return false;
      if (colorFilterTab === 'auto-tint' && hasPhoto) return false;

      // 2. Search query filter
      if (colorSearchQuery.trim()) {
        const q = colorSearchQuery.toLowerCase().trim();
        const matchesName = col.name.toLowerCase().includes(q);
        const matchesHex = col.hex.toLowerCase().includes(q);
        return matchesName || matchesHex;
      }

      return true;
    });
  }, [subForm.colors, colorFilterTab, colorSearchQuery]);

  const withPhotosCount = subForm.colors.filter(c => (c.images && c.images.length > 0) || (c.image && c.image.length > 0)).length;
  const autoTintCount = subForm.colors.length - withPhotosCount;

  // Calculate discount %
  const discountPercent = (subForm.originalPrice && subForm.price && subForm.originalPrice > subForm.price)
    ? Math.round(((subForm.originalPrice - subForm.price) / subForm.originalPrice) * 100)
    : 0;

  // =========================================================================
  // VIEW 2: HIGH-END 2-COLUMN STUDIO (FULL-WIDTH, NO WASTED SPACE, COMPACT)
  // =========================================================================
  if (activeSubKey) {
    return (
      <div className="admin-page-content" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', paddingBottom: '50px' }}>
        {/* Hidden File Input for 1-Click Studio Spool Upload */}
        <input
          type="file"
          ref={studioFileInputRef}
          accept="image/*"
          multiple
          style={{ display: 'none' }}
          onChange={e => {
            const files = e.target.files;
            if (files && files.length > 0) handleProcessStudioFiles(files);
            e.target.value = ''; // Reset input to allow uploading same file again if needed
          }}
        />

        {/* Hidden File Input for Home Page Category Showcase Image */}
        <input
          type="file"
          ref={categoryCoverFileInputRef}
          accept="image/*"
          style={{ display: 'none' }}
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleProcessCategoryCoverFile(file);
            e.target.value = '';
          }}
        />

        {/* 1. TOP NAVIGATION & ACTION BAR */}
        <div
          className="admin-card"
          style={{
            padding: '14px 20px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleBackToList}
              className="admin-action-pill-btn secondary"
              style={{ padding: '7px 14px', fontSize: '13px', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ArrowLeft size={14} /> All Subcategories
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '3px 8px',
                  borderRadius: '4px',
                  background: `${subForm.badgeColor || '#0066CC'}20`,
                  color: subForm.badgeColor || '#0066CC',
                  border: `1px solid ${subForm.badgeColor || '#0066CC'}50`
                }}
              >
                {subForm.badge || 'Material'}
              </span>

              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {subForm.displayName} <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>({subForm.subCategoryKey})</span>
              </h2>

              {/* Live Publish Status Badge */}
              <button
                type="button"
                onClick={() => setSubForm(prev => ({ ...prev, published: !prev.published }))}
                style={{
                  background: subForm.published ? 'rgba(34, 197, 94, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                  color: subForm.published ? '#16A34A' : '#94A3B8',
                  border: `1.5px solid ${subForm.published ? 'rgba(34, 197, 94, 0.4)' : 'rgba(100, 116, 139, 0.3)'}`,
                  borderRadius: '20px',
                  padding: '3px 10px',
                  fontSize: '11px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                title="Click to toggle publish status on storefront"
              >
                {subForm.published ? (
                  <>
                    <CircleDot size={12} color="#16A34A" />
                    <span>Published (Live)</span>
                  </>
                ) : (
                  <>
                    <EyeOff size={12} color="#94A3B8" />
                    <span>Draft (Hidden)</span>
                  </>
                )}
              </button>

              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>•</span>
              <span style={{ fontSize: '12px', color: '#16A34A', fontWeight: '700', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Check size={13} /> {subForm.colors.length} Colors Total
              </span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>•</span>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                <ImageIcon size={13} /> {withPhotosCount} With Dedicated Photos
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleDeleteSubcategory(subForm.subCategoryKey, subForm.displayName)}
              className="admin-action-pill-btn secondary"
              style={{ padding: '8px 14px', fontSize: '12px', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              title="Permanently remove this subcategory"
            >
              <Trash2 size={13} /> Delete Subcategory
            </button>

            <button
              type="button"
              onClick={() => requestGuardedAction(() => navigateToFilaments(subForm.subCategoryKey))}
              className="admin-action-pill-btn secondary"
              style={{ padding: '8px 16px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ExternalLink size={13} /> View on Store
            </button>

            <button
              type="button"
              onClick={handleSaveSubcategory}
              className="admin-action-pill-btn primary"
              style={{ padding: '8px 24px', fontSize: '13px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Save size={14} /> Save All Changes
            </button>
          </div>
        </div>

        {/* 2. CATEGORY COVER SPOOL IMAGE (HOME PAGE SHOWCASE IN "3D Printer Filament Spool Zone") */}
        <div
          className="admin-card"
          style={{
            padding: '16px 20px',
            marginBottom: '16px',
            background: 'var(--bg-card)',
            border: '1.5px solid #EA580C',
            borderRadius: '12px',
            boxShadow: '0 4px 16px rgba(234, 88, 12, 0.08)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'rgba(234, 88, 12, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EA580C' }}>
                <ImageIcon size={18} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Home Page Showcase Spool Image</span>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: '#EA580C' }}>({subForm.displayName})</span>
                </h4>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  This is the main image displayed in the "3D Printer Filament Spool Zone" section on the Home Page.
                </div>
              </div>
            </div>

            <span style={{ fontSize: '11px', fontWeight: '800', background: 'rgba(234, 88, 12, 0.1)', color: '#EA580C', padding: '3px 10px', borderRadius: '6px', border: '1px solid rgba(234, 88, 12, 0.25)' }}>
              Home Page Live Section Image
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            {/* Visual Image Preview Box (4:3 Storefront Spool Zone Match) */}
            <div
              style={{
                width: '108px',
                aspectRatio: '4 / 3',
                borderRadius: '10px',
                background: '#FFFFFF',
                border: '1.5px solid #EA580C',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '4px',
                flexShrink: 0,
                boxShadow: '0 4px 14px rgba(0,0,0,0.14)'
              }}
            >
              <img
                src={subForm.image || '/filaments/spool_pla_blue.jpg'}
                alt={subForm.displayName}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                onError={(e) => { e.currentTarget.src = '/filaments/spool_pla_blue.jpg'; }}
              />
            </div>

            {/* Actions & Preset Pickers */}
            <div style={{ flex: 1, minWidth: 'min(100%, 260px)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                {/* Upload Custom File */}
                <button
                  type="button"
                  onClick={() => categoryCoverFileInputRef.current?.click()}
                  className="admin-action-pill-btn primary"
                  style={{
                    fontSize: '11px',
                    padding: '7px 14px',
                    height: '34px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: '#EA580C',
                    borderColor: '#EA580C'
                  }}
                >
                  <UploadCloud size={14} /> Upload Custom Photo
                </button>

                {/* Adjust / Crop Thumbnail in Live Preview */}
                <button
                  type="button"
                  onClick={() => setIsCoverCropOpen(prev => !prev)}
                  className="admin-action-pill-btn secondary"
                  style={{
                    fontSize: '11px',
                    padding: '6px 12px',
                    height: '34px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    borderColor: isCoverCropOpen ? '#EA580C' : undefined,
                    color: isCoverCropOpen ? '#EA580C' : undefined
                  }}
                  title="Adjust, zoom, rotate, or crop showcase thumbnail"
                >
                  <Crop size={13} /> {isCoverCropOpen ? 'Hide Crop Studio' : 'Adjust / Crop'}
                </button>

                {/* Quick Preset Spool Dropdown */}
                <select
                  className="admin-select"
                  value={subForm.image || ''}
                  onChange={e => {
                    if (e.target.value) {
                      setSubForm(prev => ({ ...prev, image: e.target.value }));
                      showToast(`Selected preset spool image for ${subForm.displayName}!`, 'info');
                    }
                  }}
                  style={{ fontSize: '11px', height: '34px', padding: '4px 10px', minWidth: 0, flex: '1 1 200px', maxWidth: '100%' }}
                >
                  <option value="">-- Choose from Database Spool Images ({databaseSpoolImages.length}) --</option>
                  {subForm.image && !databaseSpoolImages.some(pr => pr.url === subForm.image) && (
                    <option value={subForm.image}>
                      {subForm.image.startsWith('data:') ? 'Custom / Cropped Photo' : subForm.image}
                    </option>
                  )}
                  {databaseSpoolImages.map(pr => (
                    <option key={pr.url} value={pr.url}>
                      {pr.label}
                    </option>
                  ))}
                </select>

                {/* Use 1st Color Photo */}
                {subForm.colors?.[0]?.image && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstColorImg = subForm.colors[0]?.image;
                      setSubForm(prev => ({ ...prev, image: firstColorImg }));
                      showToast(`Synced with Color #1 (${subForm.colors[0]?.name}) photo!`, 'success');
                    }}
                    className="admin-action-pill-btn secondary"
                    style={{ fontSize: '11px', padding: '6px 12px', height: '34px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    title="Use the primary photo of the 1st color variant"
                  >
                    <Sparkles size={12} color="#EA580C" /> Use Color #1 Photo
                  </button>
                )}
              </div>

              {/* Direct Path Input */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                  Image Path / URL:
                </span>
                <input
                  type="text"
                  className="admin-form-input"
                  value={subForm.image || ''}
                  onChange={e => setSubForm(prev => ({ ...prev, image: e.target.value }))}
                  placeholder="/filaments/spool_pla_blue.jpg or https://..."
                  style={{ fontSize: '11px', height: '30px', padding: '4px 8px', flex: 1, fontFamily: 'monospace' }}
                />
              </div>
            </div>
          </div>

          {isCoverCropOpen && (
            <ThumbnailCropEditor
              imageSrc={subForm.image || '/filaments/spool_pla_blue.jpg'}
              aspectRatio="4/3"
              defaultBg="#FFFFFF"
              sourceTag="Filament"
              title={`Adjust & Crop "3D Filament Spool Zone" Thumbnail (${subForm.displayName})`}
              onApply={(croppedUrl) => {
                setSubForm(prev => ({ ...prev, image: croppedUrl }));
                showToast('Category showcase thumbnail cropped! Click "Save All Changes" to publish.', 'success');
              }}
              onClose={() => setIsCoverCropOpen(false)}
            />
          )}
        </div>

        {/* 3. STREAMLINED SUBCATEGORY SETTINGS BAR (COMPACT MULTI-FIELD GRID) */}
        <div
          className="admin-card"
          style={{
            padding: '16px 20px',
            marginBottom: '20px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '14px', alignItems: 'end' }}>
            {/* Display Name */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Display Name
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={subForm.displayName}
                onChange={e => setSubForm({ ...subForm, displayName: e.target.value })}
                placeholder="e.g. PLA+"
                style={{ fontSize: '13px', padding: '6px 10px', height: '36px' }}
              />
            </div>

            {/* Selling Price */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Selling Price (₹)
              </label>
              <input
                type="number"
                min="1"
                className="admin-form-input"
                value={subForm.price}
                onChange={e => setSubForm({ ...subForm, price: e.target.value })}
                style={{ fontSize: '13px', padding: '6px 10px', height: '36px', fontWeight: '700' }}
              />
            </div>

            {/* Original MRP */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Original MRP (₹)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="number"
                  min="1"
                  className="admin-form-input"
                  value={subForm.originalPrice}
                  onChange={e => setSubForm({ ...subForm, originalPrice: e.target.value })}
                  style={{ fontSize: '13px', padding: '6px 10px', height: '36px', flex: 1 }}
                />
                {discountPercent > 0 && (
                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#16A34A', background: 'rgba(22, 163, 74, 0.12)', padding: '6px 8px', borderRadius: '6px', whiteSpace: 'nowrap' }}>
                    {discountPercent}% OFF
                  </span>
                )}
              </div>
            </div>

            {/* Stock Count */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Stock Available (Spools)
              </label>
              <input
                type="number"
                min="0"
                className="admin-form-input"
                value={subForm.stock}
                onChange={e => setSubForm({ ...subForm, stock: e.target.value })}
                style={{ fontSize: '13px', padding: '6px 10px', height: '36px' }}
              />
            </div>

            {/* Accent Color Picker */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Accent Color
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="color"
                  value={subForm.accentColor || '#0066CC'}
                  onChange={e => setSubForm({ ...subForm, accentColor: e.target.value, badgeColor: e.target.value })}
                  style={{ width: '36px', height: '36px', padding: '1px', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                />
                <input
                  type="text"
                  className="admin-form-input"
                  value={subForm.accentColor}
                  onChange={e => setSubForm({ ...subForm, accentColor: e.target.value, badgeColor: e.target.value })}
                  style={{ fontSize: '12px', height: '36px', flex: 1, fontFamily: 'monospace' }}
                />
              </div>
            </div>

            {/* Badge Text */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Badge Text
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={subForm.badge}
                onChange={e => setSubForm({ ...subForm, badge: e.target.value })}
                placeholder="e.g. NEW REFILL OPTION"
                style={{ fontSize: '13px', padding: '6px 10px', height: '36px' }}
              />
            </div>

            {/* Print Temp */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Print Temp
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={subForm.printTemp}
                onChange={e => setSubForm({ ...subForm, printTemp: e.target.value })}
                placeholder="e.g. 200°C - 230°C"
                style={{ fontSize: '12px', padding: '6px 10px', height: '36px' }}
              />
            </div>

            {/* Print Speed */}
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Recommended Speed
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={subForm.speed}
                onChange={e => setSubForm({ ...subForm, speed: e.target.value })}
                placeholder="e.g. Up to 500 mm/s"
                style={{ fontSize: '12px', padding: '6px 10px', height: '36px' }}
              />
            </div>

            {/* Subtitle / Description */}
            <div style={{ gridColumn: 'span 2' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                Subtitle / Tagline
              </label>
              <input
                type="text"
                className="admin-form-input"
                value={subForm.subtitle || subForm.desc}
                onChange={e => setSubForm({ ...subForm, subtitle: e.target.value, desc: e.target.value })}
                placeholder="e.g. 37 colors · everyday printing"
                style={{ fontSize: '13px', padding: '6px 10px', height: '36px' }}
              />
            </div>
          </div>
        </div>

        {/* 3. STUDIO 2-COLUMN WORKSPACE: LEFT (DIRECTORY) + RIGHT (LIVE STUDIO) */}
        <div className="admin-filament-studio-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(380px, 1fr)', gap: '22px', alignItems: 'start' }}>
          
          {/* ================= LEFT COLUMN: COLOR DIRECTORY ================= */}
          <div>
            <div
              className="admin-card"
              style={{
                padding: '18px 20px',
                border: '1px solid var(--border-color)',
                borderRadius: '14px'
              }}
            >
              {/* Header & Controls */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Palette size={18} style={{ color: '#0066CC' }} /> Color Palette Directory
                  </h3>
                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Click any color row to preview and manage its dedicated spool photo in the right studio.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsAddingColor(!isAddingColor)}
                  className="admin-action-pill-btn primary"
                  style={{ fontSize: '12px', padding: '6px 14px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {isAddingColor ? <><X size={13} /> Close</> : <><Plus size={13} /> Add Color</>}
                </button>
              </div>

              {/* Search & Filter Bar */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '14px', background: 'var(--bg-surface)', padding: '8px 12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                {/* Search input */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '180px' }}>
                  <Search size={14} color="var(--text-secondary)" />
                  <input
                    type="text"
                    placeholder="Filter colors by name or #hex..."
                    value={colorSearchQuery}
                    onChange={e => setColorSearchQuery(e.target.value)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      outline: 'none',
                      color: 'var(--text-primary)',
                      fontSize: '12px',
                      width: '100%'
                    }}
                  />
                  {colorSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setColorSearchQuery('')}
                      style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px' }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setColorFilterTab('all')}
                    style={{
                      background: colorFilterTab === 'all' ? '#0066CC' : 'transparent',
                      color: colorFilterTab === 'all' ? '#FFFFFF' : 'var(--text-secondary)',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    All ({subForm.colors.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorFilterTab('with-photo')}
                    style={{
                      background: colorFilterTab === 'with-photo' ? '#0066CC' : 'transparent',
                      color: colorFilterTab === 'with-photo' ? '#FFFFFF' : 'var(--text-secondary)',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <ImageIcon size={11} /> Photos ({withPhotosCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorFilterTab('auto-tint')}
                    style={{
                      background: colorFilterTab === 'auto-tint' ? '#0066CC' : 'transparent',
                      color: colorFilterTab === 'auto-tint' ? '#FFFFFF' : 'var(--text-secondary)',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <Palette size={11} /> Auto-Tint ({autoTintCount})
                  </button>
                </div>
              </div>

              {/* ADD COLOR INLINE DRAWER (WHEN EXPANDED) */}
              {isAddingColor && (
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1.5px solid #0066CC',
                    borderRadius: '10px',
                    padding: '14px',
                    marginBottom: '16px',
                    boxShadow: '0 4px 14px rgba(0, 102, 204, 0.1)'
                  }}
                >
                  <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Plus size={14} color="#0066CC" /> Add a New Color Variant
                  </div>

                  <input
                    type="file"
                    ref={newColorFileInputRef}
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => {
                      const file = e.target.files?.[0];
                      if (file) handleProcessNewColorFile(file);
                    }}
                  />

                  <div className="admin-color-add-grid" style={{ display: 'grid', gridTemplateColumns: '170px 130px 1fr auto', gap: '10px', alignItems: 'end' }}>
                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                        Color Name
                      </label>
                      <input
                        type="text"
                        className="admin-form-input"
                        placeholder="e.g. Pitch Black"
                        value={newColorName}
                        onChange={e => setNewColorName(e.target.value)}
                        style={{ fontSize: '12px', height: '34px' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                        Hex Color
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input
                          type="color"
                          value={newColorHex}
                          onChange={e => setNewColorHex(e.target.value)}
                          style={{ width: '32px', height: '32px', padding: '1px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', background: 'transparent' }}
                        />
                        <input
                          type="text"
                          className="admin-form-input"
                          value={newColorHex}
                          onChange={e => setNewColorHex(e.target.value)}
                          style={{ fontSize: '11px', height: '32px', padding: '4px 6px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '3px' }}>
                        Optional Spool Photo
                      </label>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => newColorFileInputRef.current?.click()}
                          className="admin-action-pill-btn secondary"
                          style={{ fontSize: '11px', padding: '5px 10px', height: '32px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                        >
                          <UploadCloud size={12} /> {colorFileName ? 'Uploaded' : 'Upload File'}
                        </button>
                        <select
                          className="admin-select"
                          style={{ fontSize: '11px', padding: '4px 6px', height: '32px', flex: 1, minWidth: 0, maxWidth: '100%' }}
                          value={newColorImage}
                          onChange={e => {
                            setNewColorImage(e.target.value);
                            setColorFileName('');
                          }}
                        >
                          <option value="">-- Or Pick from Database Images ({databaseSpoolImages.length}) --</option>
                          {databaseSpoolImages.map(pr => (
                            <option key={pr.url} value={pr.url}>{pr.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddNewColor}
                      className="admin-action-pill-btn primary"
                      style={{ padding: '7px 16px', fontSize: '12px', height: '32px', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                    >
                      <Plus size={13} /> Add
                    </button>
                  </div>
                </div>
              )}

              {/* COMPACT BOUNDED SCROLLABLE COLOR TABLE */}
              <div
                style={{
                  maxHeight: '580px',
                  overflowY: 'auto',
                  border: '1px solid var(--border-color)',
                  borderRadius: '8px'
                }}
              >
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-surface)', borderBottom: '1px solid var(--border-color)', position: 'sticky', top: 0, zIndex: 5 }}>
                      <th style={{ padding: '8px 10px', textAlign: 'center', width: '42px' }}>Swatch</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', minWidth: '150px' }}>Color Name</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: '115px' }}>Hex Code</th>
                      <th style={{ padding: '8px 10px', textAlign: 'left', width: '150px' }}>Spool Asset</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center', width: '100px' }}>Studio</th>
                      <th style={{ padding: '8px 10px', textAlign: 'center', width: '45px' }}>Del</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredColors.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          No colors match your search filter.
                        </td>
                      </tr>
                    ) : (
                      filteredColors.map((col) => {
                        const isSelected = selectedColorIndex === col.originalIndex;

                        return (
                          <tr
                            key={col.name + col.originalIndex}
                            onClick={() => setSelectedColorIndex(col.originalIndex)}
                            style={{
                              borderBottom: '1px solid var(--border-color)',
                              background: isSelected ? 'rgba(0, 102, 204, 0.08)' : 'transparent',
                              borderLeft: isSelected ? '3px solid #0066CC' : '3px solid transparent',
                              cursor: 'pointer',
                              transition: 'background 0.15s ease'
                            }}
                          >
                            {/* Swatch Circle */}
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <span
                                style={{
                                  width: '22px',
                                  height: '22px',
                                  borderRadius: '50%',
                                  backgroundColor: col.hex,
                                  border: '1.5px solid rgba(0,0,0,0.2)',
                                  display: 'inline-block',
                                  verticalAlign: 'middle',
                                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
                                }}
                              />
                            </td>

                            {/* Color Name (Editable inline) */}
                            <td style={{ padding: '8px 10px' }} onClick={e => e.stopPropagation()}>
                              <input
                                type="text"
                                className="admin-form-input"
                                value={col.name}
                                onChange={e => handleColorNameChange(e.target.value, col.originalIndex)}
                                style={{
                                  fontWeight: '700',
                                  padding: '5px 8px',
                                  fontSize: '12px',
                                  height: '30px',
                                  background: isSelected ? 'var(--bg-card)' : 'transparent'
                                }}
                              />
                            </td>

                            {/* Hex Code (Color square + text) */}
                            <td style={{ padding: '8px 10px' }} onClick={e => e.stopPropagation()}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <input
                                  type="color"
                                  value={col.hex || '#111111'}
                                  onChange={e => handleColorHexChange(e.target.value, col.originalIndex)}
                                  style={{ width: '26px', height: '26px', padding: '1px', border: '1px solid var(--border-color)', borderRadius: '4px', cursor: 'pointer', background: 'transparent' }}
                                />
                                <input
                                  type="text"
                                  className="admin-form-input"
                                  value={col.hex}
                                  onChange={e => handleColorHexChange(e.target.value, col.originalIndex)}
                                  style={{ width: '68px', padding: '3px 6px', fontSize: '11px', height: '26px', fontFamily: 'monospace' }}
                                />
                              </div>
                            </td>

                            {/* Spool Asset Status Tag */}
                            <td style={{ padding: '8px 10px' }}>
                              {(col.image || (Array.isArray(col.images) && col.images.length > 0)) ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <img
                                    src={col.image || col.images[0]}
                                    alt={col.name}
                                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    style={{
                                      width: '26px',
                                      height: '26px',
                                      objectFit: 'contain',
                                      borderRadius: '4px',
                                      background: '#FFFFFF',
                                      border: '1px solid var(--border-color)'
                                    }}
                                  />
                                  <span style={{ fontSize: '11px', color: '#16A34A', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <ImageIcon size={11} />
                                    {Array.isArray(col.images) && col.images.length > 1 ? `${col.images.length} Photos` : 'Photo Set'}
                                  </span>
                                </div>
                              ) : (
                                <span style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                  <Palette size={11} /> Auto-Tint
                                </span>
                              )}
                            </td>

                            {/* Select / Active studio button */}
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedColorIndex(col.originalIndex);
                                }}
                                style={{
                                  background: isSelected ? '#0066CC' : 'var(--bg-surface)',
                                  color: isSelected ? '#FFFFFF' : 'var(--text-primary)',
                                  border: `1px solid ${isSelected ? '#0066CC' : 'var(--border-color)'}`,
                                  borderRadius: '6px',
                                  padding: '4px 8px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                {isSelected ? (
                                  <>
                                    <Check size={11} /> Active
                                  </>
                                ) : 'Select'}
                              </button>
                            </td>

                            {/* Delete Button */}
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <button
                                type="button"
                                onClick={(e) => handleDeleteColor(col.originalIndex, e)}
                                title="Delete color"
                                style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '13px', cursor: 'pointer', padding: '2px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '10px', fontSize: '11px', color: 'var(--text-secondary)' }}>
                <span>Showing {filteredColors.length} of {subForm.colors.length} colors</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={12} /> Click any row to preview and edit photo in Studio
                </span>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN: LIVE SPOOL STUDIO (STICKY) ================= */}
          <div style={{ position: 'sticky', top: '20px' }}>
            <div
              className="admin-card"
              style={{
                padding: '20px',
                borderRadius: '14px',
                border: '1.5px solid #0066CC',
                boxShadow: '0 8px 30px rgba(0, 102, 204, 0.08)'
              }}
            >
              {/* Studio Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '13px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Sparkles size={16} color="#0066CC" /> Live Spool Studio
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  {currentStudioImage && (
                    <button
                      type="button"
                      onClick={() => setIsStudioCropOpen(prev => !prev)}
                      className="admin-action-pill-btn secondary"
                      style={{
                        fontSize: '10.5px',
                        padding: '3px 8px',
                        height: '24px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        borderColor: isStudioCropOpen ? '#0066CC' : undefined,
                        color: isStudioCropOpen ? '#0066CC' : undefined
                      }}
                    >
                      <Crop size={11} /> {isStudioCropOpen ? 'Close Crop' : 'Adjust / Crop'}
                    </button>
                  )}
                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#0066CC', background: 'rgba(0, 102, 204, 0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                    Selected: #{selectedColorIndex + 1}
                  </span>
                </div>
              </div>

              {/* 1. Photorealistic 3D Spool Display Port */}
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  aspectRatio: '1 / 1',
                  maxHeight: '300px',
                  background: 'linear-gradient(145deg, #0F172A, #1E293B)',
                  borderRadius: '12px',
                  border: '1px solid #334155',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '16px',
                  marginBottom: '10px'
                }}
              >
                {/* Spool Badges */}
                <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 10, display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <span style={{ background: 'rgba(0, 0, 0, 0.75)', color: '#38BDF8', padding: '3px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '800', border: '1px solid rgba(56, 189, 248, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <CircleDot size={10} /> 1.75mm PRECISION
                  </span>
                  {activeColorImages.length > 0 && (
                    <span style={{ background: activeStudioImageIndex === 0 ? 'rgba(22, 163, 74, 0.9)' : 'rgba(0, 102, 204, 0.9)', color: '#FFFFFF', padding: '2px 7px', borderRadius: '4px', fontSize: '10px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      {activeStudioImageIndex === 0 ? <Star size={10} fill="#FFFFFF" /> : null}
                      Photo #{activeStudioImageIndex + 1} of {activeColorImages.length}
                    </span>
                  )}
                </div>

                <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 10, background: '#FFFFFF', padding: '3px 9px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '6px', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: activeColor.hex, border: '1px solid rgba(0,0,0,0.3)' }} />
                  <span style={{ fontSize: '11px', fontWeight: '800', color: '#0F172A' }}>
                    {activeColor.name}
                  </span>
                </div>

                {/* 3D Spool Visualizer Component */}
                <DynamicSpoolVisual
                  key={activeColor.name + activeColor.hex + (currentStudioImage || 'none') + activeStudioImageIndex}
                  colorHex={activeColor.hex}
                  colorName={activeColor.name}
                  customImage={currentStudioImage}
                />
              </div>

              {isStudioCropOpen && currentStudioImage && (
                <div style={{ marginBottom: '12px' }}>
                  <ThumbnailCropEditor
                    imageSrc={currentStudioImage}
                    aspectRatio="4/3"
                    defaultBg="#FFFFFF"
                    sourceTag="Filament"
                    title={`Adjust & Crop Photo #${activeStudioImageIndex + 1} (${activeColor.name})`}
                    onApply={(croppedUrl) => {
                      const nextImgs = activeColorImages.length > 0 ? [...activeColorImages] : [croppedUrl];
                      const targetIdx = activeStudioImageIndex < nextImgs.length ? activeStudioImageIndex : 0;
                      nextImgs[targetIdx] = croppedUrl;
                      handleUpdateActiveColorImages(nextImgs);
                      showToast(`Cropped Photo #${targetIdx + 1} for ${activeColor.name}!`, 'success');
                    }}
                    onClose={() => setIsStudioCropOpen(false)}
                  />
                </div>
              )}

              {/* 1b. Mini Thumbnails Row for Active Color's Photos */}
              {activeColorImages.length > 0 && (
                <div style={{ marginBottom: '14px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '6px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span>Photos for {activeColor.name}:</span>
                    <span style={{ fontSize: '10px', color: '#0066CC', fontWeight: '700' }}>#{activeStudioImageIndex + 1} active preview</span>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', alignItems: 'center' }}>
                    {activeColorImages.map((imgUrl, imgIdx) => {
                      const isCurrent = activeStudioImageIndex === imgIdx;
                      return (
                        <button
                          key={imgUrl + imgIdx}
                          type="button"
                          onClick={() => setActiveStudioImageIndex(imgIdx)}
                          style={{
                            position: 'relative',
                            width: '52px',
                            height: '52px',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            border: isCurrent ? '2.5px solid #0066CC' : '1.5px solid var(--border-color)',
                            background: '#0F172A',
                            padding: 0,
                            cursor: 'pointer',
                            flexShrink: 0,
                            boxShadow: isCurrent ? '0 0 10px rgba(0, 102, 204, 0.35)' : 'none',
                            transform: isCurrent ? 'scale(1.05)' : 'scale(1)',
                            transition: 'all 0.15s ease'
                          }}
                          title={`Preview Photo #${imgIdx + 1} ${imgIdx === 0 ? '(Cover / Primary #1)' : ''}`}
                        >
                          <img
                            src={imgUrl}
                            alt={`Photo ${imgIdx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              top: '2px',
                              left: '2px',
                              background: imgIdx === 0 ? '#16A34A' : 'rgba(0, 102, 204, 0.9)',
                              color: '#FFFFFF',
                              fontSize: '9px',
                              fontWeight: '900',
                              padding: '1px 4px',
                              borderRadius: '3px',
                              lineHeight: 1
                            }}
                          >
                            #{imgIdx + 1}
                          </span>
                          {imgIdx === 0 && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '2px',
                                right: '2px',
                                background: 'rgba(0,0,0,0.7)',
                                color: '#FACC15',
                                padding: '1px',
                                borderRadius: '2px',
                                display: 'flex'
                              }}
                            >
                              <Star size={10} fill="#FACC15" />
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Quick Add More Photo Button */}
                    <button
                      type="button"
                      onClick={() => studioFileInputRef.current?.click()}
                      style={{
                        width: '52px',
                        height: '52px',
                        borderRadius: '8px',
                        border: '1.5px dashed #0066CC',
                        background: 'rgba(0, 102, 204, 0.05)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0,
                        color: '#0066CC',
                        fontSize: '9px',
                        fontWeight: '800',
                        gap: '2px'
                      }}
                      title="Upload more photos for this color"
                    >
                      <Plus size={16} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 2. Subcategory & Price Preview Info */}
              <div style={{ marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {subForm.displayName} Filament
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Color: <strong style={{ color: 'var(--text-primary)' }}>{activeColor.name}</strong> ({activeColor.hex})
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '18px', fontWeight: '900', color: '#16A34A' }}>
                      ₹{subForm.price}
                    </span>
                    <span style={{ fontSize: '12px', textDecoration: 'line-through', color: 'var(--text-secondary)', marginLeft: '6px' }}>
                      ₹{subForm.originalPrice}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Quick-Palette Swatches Strip */}
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                  Click dot to test color in spool:
                </div>
                <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', maxHeight: '58px', overflowY: 'auto' }}>
                  {subForm.colors.map((col, idx) => (
                    <button
                      key={col.name + idx}
                      type="button"
                      onClick={() => {
                        setSelectedColorIndex(idx);
                        setActiveStudioImageIndex(0);
                      }}
                      title={`${col.name} (${col.hex})`}
                      style={{
                        width: '18px',
                        height: '18px',
                        borderRadius: '50%',
                        backgroundColor: col.hex,
                        border: selectedColorIndex === idx ? '2px solid #0066CC' : '1px solid rgba(0,0,0,0.2)',
                        transform: selectedColorIndex === idx ? 'scale(1.3)' : 'scale(1)',
                        cursor: 'pointer',
                        padding: 0,
                        transition: 'transform 0.15s ease'
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* 4. Dedicated Photo Manager for the Active Color */}
              <div
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '12px',
                  marginBottom: '16px'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <ImageIcon size={14} color="#0066CC" /> Photos for: {activeColor.name}
                  </span>
                  {activeColorImages.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleRevertActiveColorToTint}
                      style={{ background: 'none', border: 'none', color: '#EF4444', fontSize: '11px', fontWeight: '700', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                    >
                      Clear All (Use Tint)
                    </button>
                  ) : (
                    <span style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>Using smart color tint</span>
                  )}
                </div>

                {/* Multiple Image Order & Management List */}
                {activeColorImages.length > 0 && (
                  <div style={{ marginBottom: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '2px' }}>
                      <Sparkles size={12} color="#0066CC" /> Arrange Photo Order (1, 2, 3...):
                    </div>

                    <div style={{ maxHeight: '180px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '2px' }}>
                      {activeColorImages.map((imgUrl, imgIdx) => {
                        const isCover = imgIdx === 0;
                        const isCurrentPreview = activeStudioImageIndex === imgIdx;
                        return (
                          <div
                            key={imgUrl + imgIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '6px 8px',
                              borderRadius: '8px',
                              background: isCurrentPreview ? 'rgba(0, 102, 204, 0.08)' : 'var(--bg-card)',
                              border: isCurrentPreview ? '1.5px solid #0066CC' : '1px solid var(--border-color)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            {/* Order Number Badge */}
                            <div
                              style={{
                                minWidth: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                background: isCover ? '#16A34A' : '#0066CC',
                                color: '#FFFFFF',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '11px',
                                fontWeight: '900',
                                flexShrink: 0
                              }}
                            >
                              #{imgIdx + 1}
                            </div>

                            {/* Thumbnail */}
                            <img
                              src={imgUrl}
                              alt={`Photo ${imgIdx + 1}`}
                              onClick={() => setActiveStudioImageIndex(imgIdx)}
                              style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: '6px',
                                objectFit: 'cover',
                                border: '1px solid var(--border-color)',
                                cursor: 'pointer',
                                background: '#0F172A',
                                flexShrink: 0
                              }}
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              title="Click to view in Studio"
                            />

                            {/* Title & Info */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                {isCover ? (
                                  <span style={{ color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                    <Star size={11} fill="#16A34A" /> Image #1 (Cover)
                                  </span>
                                ) : (
                                  <span>Image #{imgIdx + 1}</span>
                                )}
                              </div>
                              <div style={{ fontSize: '10px', color: 'var(--text-secondary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {imgUrl.startsWith('data:') ? 'Uploaded custom photo' : imgUrl.split('/').pop()}
                              </div>
                            </div>

                            {/* Reordering & Action Controls */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                              {/* Make Primary Cover (#1) */}
                              {!isCover && (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryColorImage(imgIdx)}
                                  title="Set as Image #1 (Primary Storefront Cover)"
                                  className="admin-action-pill-btn secondary"
                                  style={{ fontSize: '10px', padding: '2px 6px', height: '24px', display: 'inline-flex', alignItems: 'center', gap: '2px', color: '#16A34A', borderColor: '#86EFAC' }}
                                >
                                  <Star size={10} /> Make #1
                                </button>
                              )}

                              {/* Move Up/Earlier */}
                              <button
                                type="button"
                                disabled={imgIdx === 0}
                                onClick={() => handleMoveColorImage(imgIdx, -1)}
                                title="Move earlier (e.g. #2 to #1)"
                                className="admin-action-pill-btn secondary"
                                style={{
                                  padding: '2px 5px',
                                  height: '24px',
                                  opacity: imgIdx === 0 ? 0.35 : 1,
                                  cursor: imgIdx === 0 ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <ArrowUp size={11} />
                              </button>

                              {/* Move Down/Later */}
                              <button
                                type="button"
                                disabled={imgIdx === activeColorImages.length - 1}
                                onClick={() => handleMoveColorImage(imgIdx, 1)}
                                title="Move later (e.g. #1 to #2)"
                                className="admin-action-pill-btn secondary"
                                style={{
                                  padding: '2px 5px',
                                  height: '24px',
                                  opacity: imgIdx === activeColorImages.length - 1 ? 0.35 : 1,
                                  cursor: imgIdx === activeColorImages.length - 1 ? 'not-allowed' : 'pointer'
                                }}
                              >
                                <ArrowDown size={11} />
                              </button>

                              {/* Remove this photo */}
                              <button
                                type="button"
                                onClick={() => handleRemoveColorImage(imgIdx)}
                                title="Remove this photo"
                                style={{
                                  background: 'rgba(239, 68, 68, 0.08)',
                                  border: '1px solid rgba(239, 68, 68, 0.25)',
                                  color: '#EF4444',
                                  borderRadius: '6px',
                                  width: '24px',
                                  height: '24px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  cursor: 'pointer',
                                  padding: 0
                                }}
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                <div style={{ marginBottom: '10px' }}>
                  <button
                    type="button"
                    onClick={() => studioFileInputRef.current?.click()}
                    className="admin-action-pill-btn secondary"
                    style={{
                      width: '100%',
                      fontSize: '11px',
                      padding: '8px',
                      justifyContent: 'center',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      border: '1.5px dashed #0066CC',
                      background: 'rgba(0, 102, 204, 0.04)',
                      fontWeight: '700'
                    }}
                  >
                    <UploadCloud size={14} color="#0066CC" /> + Upload Custom Photo(s) (Multi-select)
                  </button>
                </div>

                {/* Visual Database Spool Images Grid (1-Click Attach from Database) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Sparkles size={12} color="#0066CC" /> Database Spool Images ({databaseSpoolImages.length}):
                  </div>
                  <span style={{ fontSize: '9px', color: '#16A34A', fontWeight: '800', background: 'rgba(22, 163, 74, 0.1)', padding: '2px 6px', borderRadius: '4px', border: '1px solid rgba(22, 163, 74, 0.2)' }}>
                    In Database Only
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))',
                    gap: '6px',
                    maxHeight: '220px',
                    overflowY: 'auto'
                  }}
                >
                  {databaseSpoolImages.map((pr) => {
                    const isAttached = activeColorImages.includes(pr.url);
                    const attachedIndex = activeColorImages.indexOf(pr.url);
                    return (
                      <div
                        key={pr.url}
                        onClick={() => handleSelectPresetForActiveColor(pr.url)}
                        title={isAttached ? `Attached as Photo #${attachedIndex + 1} - Click to preview` : `Attach ${pr.label} to this color`}
                        style={{
                          position: 'relative',
                          padding: '4px',
                          border: `1.5px solid ${isAttached ? '#0066CC' : 'var(--border-color)'}`,
                          borderRadius: '6px',
                          background: isAttached ? 'rgba(0, 102, 204, 0.12)' : 'var(--bg-card)',
                          cursor: 'pointer',
                          textAlign: 'center',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {isAttached && (
                          <span
                            style={{
                              position: 'absolute',
                              top: '2px',
                              right: '2px',
                              background: '#0066CC',
                              color: '#FFFFFF',
                              fontSize: '8px',
                              fontWeight: '900',
                              padding: '1px 3px',
                              borderRadius: '3px',
                              lineHeight: 1
                            }}
                          >
                            #{attachedIndex + 1}
                          </span>
                        )}
                        <img
                          src={pr.url}
                          alt={pr.label}
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          style={{ width: '100%', height: '28px', objectFit: 'contain' }}
                        />
                        <div style={{ fontSize: '9px', fontWeight: '700', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {pr.label.replace(' Spool', '')}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. Sticky Save Button */}
              <button
                type="button"
                onClick={handleSaveSubcategory}
                className="admin-action-pill-btn primary"
                style={{ width: '100%', padding: '11px', fontSize: '13px', fontWeight: '800', justifyContent: 'center', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Save size={14} /> Save All Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 1: ALL 17 FILAMENT SUBCATEGORIES (FULL-WIDTH GRID WITH FILTER TABS)
  // =========================================================================
  const subcategoriesList = (filamentSubcategories && filamentSubcategories.length > 0)
    ? filamentSubcategories
    : FILAMENT_SUBCATEGORIES;

  const publishedCount = subcategoriesList.filter(s => s.published !== false).length;
  const draftCount = subcategoriesList.length - publishedCount;

  // Filter subcategories by series & status
  const filteredSubcategories = subcategoriesList.filter((sub) => {
    if (overviewFilter === 'all') return true;
    if (overviewFilter === 'published') return sub.published !== false;
    if (overviewFilter === 'draft') return sub.published === false;
    const key = sub.subCategoryKey.toLowerCase();
    if (overviewFilter === 'pla') return key.includes('pla') || key.includes('silk') || key.includes('stone') || key.includes('wood') || key.includes('glow') || key.includes('starlight');
    if (overviewFilter === 'petg') return key.includes('petg');
    if (overviewFilter === 'engineering') return key.includes('abs') || key.includes('asa') || key.includes('cf');
    return true;
  });

  return (
    <div className="admin-page-content" style={{ width: '100%', maxWidth: '1600px', margin: '0 auto', paddingBottom: '60px' }}>
      {/* Top Banner Card */}
      <div className="admin-card" style={{ marginBottom: '20px', padding: '22px 26px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'rgba(0, 102, 204, 0.1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#0066CC'
              }}>
                <CircleDot size={24} />
              </div>
              <div>
                <h2 className="admin-card-title" style={{ margin: 0, fontSize: '22px' }}>
                  3D Filament Subcategories &amp; Color Hub
                </h2>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Manage filament subcategories, add new material grades, publish/unpublish from storefront, customize pricing, and configure color palettes.
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>

            <button
              type="button"
              className="admin-action-pill-btn primary"
              onClick={() => setIsCreateModalOpen(true)}
              style={{ padding: '9px 20px', fontSize: '13px', fontWeight: '800', background: 'linear-gradient(135deg, #0066CC, #004C99)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Plus size={14} />
              <span>Add New Subcategory</span>
            </button>

            <button
              type="button"
              className="admin-action-pill-btn secondary"
              onClick={() =>
                requestTwoStepDelete({
                  title: 'Reset All Filament Subcategories',
                  itemName: 'Factory Filament Subcategories & Colors',
                  description: 'Reset all filament subcategories and default colors back to system factory defaults.',
                  warningText: 'Custom subcategories, custom color swatches, and edited pricing/gallery overrides will be replaced by factory defaults.',
                  confirmLabel: 'Confirm Reset Filament Hub',
                  onConfirm: () => {
                    resetFilamentSubcategoriesDefaults();
                    showToast('Filament Hub subcategories reset to factory defaults.', 'info');
                  }
                })
              }
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              title="Reset all subcategories and default colors to system factory defaults"
            >
              <RotateCcw size={13} /> Reset Defaults
            </button>

            <button
              type="button"
              className="admin-action-pill-btn secondary"
              onClick={() => navigateToFilaments('all')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <ExternalLink size={13} /> View Storefront Hub
            </button>
          </div>
        </div>

        {/* Filter Series & Status Pills */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '18px', borderTop: '1px solid var(--border-color)', paddingTop: '14px', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: `All Materials (${subcategoriesList.length})` },
            { id: 'published', label: `Published (${publishedCount})` },
            { id: 'draft', label: `Draft / Hidden (${draftCount})` },
            { id: 'pla', label: 'PLA & Specialty Silk' },
            { id: 'petg', label: 'PETG Series' },
            { id: 'engineering', label: 'Engineering ABS & ASA' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOverviewFilter(tab.id)}
              style={{
                background: overviewFilter === tab.id ? '#0066CC' : 'var(--bg-surface)',
                color: overviewFilter === tab.id ? '#FFFFFF' : 'var(--text-primary)',
                border: `1px solid ${overviewFilter === tab.id ? '#0066CC' : 'var(--border-color)'}`,
                borderRadius: '20px',
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: '700',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Type & Net Weight Button Controls (Storefront Product Page Options) */}
      {(() => {
        const fSet = filamentSectionSettings || {};
        const spoolOn = fSet.spoolTypeEnabled !== false;
        const refillOn = fSet.refillEnabled !== false;
        const refillNewOn = fSet.refillNewBadge !== false;
        const customTypes = Array.isArray(fSet.customTypeOptions) ? fSet.customTypeOptions : [];
        const weightOpts = Array.isArray(fSet.netWeightOptions) && fSet.netWeightOptions.length > 0
          ? fSet.netWeightOptions
          : [
              { id: '1kg', label: '1 kg', multiplier: 1, enabled: true, isDefault: true },
              { id: '3kg', label: '3 kg', multiplier: 2.7, enabled: true, isDefault: true }
            ];

        const handleToggleWeight = (idx) => {
          const updated = weightOpts.map((w, i) => (i === idx ? { ...w, enabled: w.enabled === false } : w));
          updateFilamentSectionSettings({ netWeightOptions: updated });
          showToast('Net Weight button visibility updated!', 'success');
        };

        const handleAddWeight = (e) => {
          e.preventDefault();
          const label = newWeightLabel.trim();
          const mult = Number(newWeightMultiplier);
          if (!label) {
            showToast('Enter weight label (e.g. 500 g or 2 kg)', 'error');
            return;
          }
          if (!Number.isFinite(mult) || mult <= 0) {
            showToast('Enter a valid positive price multiplier (e.g. 0.55 or 1.9)', 'error');
            return;
          }
          if (weightOpts.some((w) => w.label.toLowerCase() === label.toLowerCase())) {
            showToast('That weight button already exists!', 'error');
            return;
          }
          const updated = [
            ...weightOpts,
            { id: `wt-${Date.now()}`, label, multiplier: mult, enabled: true, isDefault: false }
          ];
          updateFilamentSectionSettings({ netWeightOptions: updated });
          setNewWeightLabel('');
          setNewWeightMultiplier('1');
          showToast(`Added weight option "${label}"!`, 'success');
        };

        const handleDeleteWeight = (idx) => {
          const weightName = weightOpts[idx]?.label || `Weight Option #${idx + 1}`;
          requestTwoStepDelete({
            title: 'Delete Net Weight Option',
            itemName: weightName,
            description: `You are about to remove net weight option "${weightName}".`,
            warningText: 'This weight option will no longer appear in Filament Hub product cards.',
            confirmLabel: 'Confirm Delete Weight',
            onConfirm: () => {
              const updated = weightOpts.filter((_, i) => i !== idx);
              updateFilamentSectionSettings({ netWeightOptions: updated });
              showToast('Removed weight option!', 'info');
            }
          });
        };

        const handleAddCustomType = (e) => {
          e.preventDefault();
          const label = newTypeLabel.trim();
          const mult = Number(newTypeMultiplier);
          if (!label) {
            showToast('Enter type label (e.g. Master Spool)', 'error');
            return;
          }
          if (!Number.isFinite(mult) || mult <= 0) {
            showToast('Enter a valid price multiplier (e.g. 0.95 or 1)', 'error');
            return;
          }
          const updated = [
            ...customTypes,
            { id: `type-${Date.now()}`, label, multiplier: mult, enabled: true, showNew: false }
          ];
          updateFilamentSectionSettings({ customTypeOptions: updated });
          setNewTypeLabel('');
          setNewTypeMultiplier('1');
          showToast(`Added Type button "${label}"!`, 'success');
        };

        return (
          <div className="admin-card" style={{ marginBottom: '20px', padding: '18px 22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '14px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <Layers size={16} color="#EA580C" />
                  <span>Filament Page Options: Type &amp; Net Weight Buttons</span>
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Toggle Spool / Refill / Net Weight buttons ON or OFF, control the Refill "NEW" tag, or add new custom buttons.
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '16px' }}>
              {/* TYPE BUTTONS CONTROL */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Type Buttons (Spool &amp; Refill)
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
                    <span style={{ fontSize: '13px', fontWeight: '700' }}>Filament with Spool (×1.0)</span>
                    <button
                      type="button"
                      onClick={() => updateFilamentSectionSettings({ spoolTypeEnabled: !spoolOn })}
                      style={{
                        padding: '4px 12px',
                        borderRadius: '999px',
                        border: 'none',
                        fontSize: '11px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        background: spoolOn ? '#16A34A' : '#64748B',
                        color: '#FFFFFF'
                      }}
                    >
                      {spoolOn ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '13px', fontWeight: '700' }}>Refill Button (×0.9)</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        onClick={() => updateFilamentSectionSettings({ refillNewBadge: !refillNewOn })}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '999px',
                          border: '1px solid var(--border-color)',
                          fontSize: '10px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          background: refillNewOn ? '#EAB308' : 'transparent',
                          color: refillNewOn ? '#000000' : 'var(--text-secondary)'
                        }}
                        title="Toggle yellow NEW tag above Refill button"
                      >
                        NEW Tag: {refillNewOn ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => updateFilamentSectionSettings({ refillEnabled: !refillOn })}
                        style={{
                          padding: '4px 12px',
                          borderRadius: '999px',
                          border: 'none',
                          fontSize: '11px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          background: refillOn ? '#16A34A' : '#64748B',
                          color: '#FFFFFF'
                        }}
                      >
                        {refillOn ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>

                  {customTypes.map((ct, idx) => (
                    <div key={ct.id || idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', gap: '8px' }}>
                      <span style={{ fontSize: '13px', fontWeight: '700' }}>
                        {ct.label} <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>(×{ct.multiplier || 1})</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            const next = customTypes.map((item, i) => (i === idx ? { ...item, enabled: item.enabled === false } : item));
                            updateFilamentSectionSettings({ customTypeOptions: next });
                          }}
                          style={{
                            padding: '4px 12px',
                            borderRadius: '999px',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: '800',
                            cursor: 'pointer',
                            background: ct.enabled !== false ? '#16A34A' : '#64748B',
                            color: '#FFFFFF'
                          }}
                        >
                          {ct.enabled !== false ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestTwoStepDelete({
                              title: 'Delete Custom Filament Type',
                              itemName: ct.label || `Custom Type #${idx + 1}`,
                              description: `You are about to remove custom filament type "${ct.label || `Custom Type #${idx + 1}`}".`,
                              warningText: 'This type option will no longer be selectable in Filament Hub.',
                              confirmLabel: 'Confirm Delete Type',
                              onConfirm: () =>
                                updateFilamentSectionSettings({
                                  customTypeOptions: customTypes.filter((_, i) => i !== idx)
                                })
                            })
                          }
                          title="Delete custom type"
                          style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px', display: 'inline-flex' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add New Type Form */}
                <form onSubmit={handleAddCustomType} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="New Type (e.g. Master Spool)"
                    value={newTypeLabel}
                    onChange={(e) => setNewTypeLabel(e.target.value)}
                    style={{ flex: '1 1 130px', height: '34px', fontSize: '12px', padding: '4px 10px' }}
                  />
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    className="admin-form-input"
                    placeholder="Price ×"
                    value={newTypeMultiplier}
                    onChange={(e) => setNewTypeMultiplier(e.target.value)}
                    style={{ width: '74px', height: '34px', fontSize: '12px', padding: '4px 8px' }}
                    title="Price multiplier relative to 1kg base price"
                  />
                  <button
                    type="submit"
                    className="admin-action-pill-btn primary"
                    style={{ height: '34px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Plus size={13} /> Add Type
                  </button>
                </form>
              </div>

              {/* NET WEIGHT BUTTONS CONTROL */}
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '14px' }}>
                <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Net Weight Buttons (1 kg, 3 kg, Custom)
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                  {weightOpts.map((wt, idx) => {
                    const isOn = wt.enabled !== false;
                    return (
                      <div key={wt.id || wt.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '8px', background: 'var(--bg-card)', border: '1px solid var(--border-color)', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700' }}>
                          {wt.label} <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>(×{wt.multiplier || 1})</span>
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleToggleWeight(idx)}
                            style={{
                              padding: '4px 12px',
                              borderRadius: '999px',
                              border: 'none',
                              fontSize: '11px',
                              fontWeight: '800',
                              cursor: 'pointer',
                              background: isOn ? '#16A34A' : '#64748B',
                              color: '#FFFFFF'
                            }}
                          >
                            {isOn ? 'ON' : 'OFF'}
                          </button>
                          {!wt.isDefault && (
                            <button
                              type="button"
                              onClick={() => handleDeleteWeight(idx)}
                              title="Delete weight option"
                              style={{ background: 'none', border: 'none', color: '#EF4444', cursor: 'pointer', padding: '4px', display: 'inline-flex' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Net Weight Button Form */}
                <form onSubmit={handleAddWeight} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="New Weight (e.g. 500 g, 2 kg, 5 kg)"
                    value={newWeightLabel}
                    onChange={(e) => setNewWeightLabel(e.target.value)}
                    style={{ flex: '1 1 140px', height: '34px', fontSize: '12px', padding: '4px 10px' }}
                  />
                  <input
                    type="number"
                    step="0.05"
                    min="0.1"
                    className="admin-form-input"
                    placeholder="Price ×"
                    value={newWeightMultiplier}
                    onChange={(e) => setNewWeightMultiplier(e.target.value)}
                    style={{ width: '74px', height: '34px', fontSize: '12px', padding: '4px 8px' }}
                    title="Price multiplier relative to 1kg base price (e.g. 0.55 for 500g, 2.7 for 3kg)"
                  />
                  <button
                    type="submit"
                    className="admin-action-pill-btn primary"
                    style={{ height: '34px', padding: '0 12px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Plus size={13} /> Add Weight
                  </button>
                </form>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Subcategories Responsive Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
          gap: '20px'
        }}
      >
        {filteredSubcategories.map((sub) => {
          const matchedProduct = (products || []).find(
            p => p.subCategory && p.subCategory.toLowerCase() === sub.subCategoryKey.toLowerCase()
          );

          const colorsList = (matchedProduct?.colors && matchedProduct.colors.length > 0)
            ? matchedProduct.colors
            : (sub.colors && sub.colors.length > 0)
            ? sub.colors
            : DEFAULT_FILAMENT_COLORS;

          const colorsWithPhotos = colorsList.filter(c => (c.images && c.images.length > 0) || (c.image && c.image.length > 0)).length;
          const displayPrice = matchedProduct?.price || sub.price || 899;
          const originalPrice = matchedProduct?.originalPrice || sub.originalPrice || 1399;
          const discountPct = originalPrice > displayPrice
            ? Math.round(((originalPrice - displayPrice) / originalPrice) * 100)
            : 0;

          const isPublished = sub.published !== false;

          return (
            <div
              key={sub.id || sub.subCategoryKey}
              style={{
                background: 'var(--bg-card)',
                border: `1.5px solid ${isPublished ? 'var(--border-color)' : 'rgba(100, 116, 139, 0.4)'}`,
                borderTop: `4px solid ${sub.accentColor || '#0066CC'}`,
                borderRadius: '14px',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
                opacity: isPublished ? 1 : 0.8,
                transition: 'all 0.2s ease'
              }}
            >
              <div>
                {/* Header: Badge & Publish Toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '6px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      background: `${sub.badgeColor || '#0066CC'}1A`,
                      color: sub.badgeColor || '#0066CC',
                      border: `1px solid ${sub.badgeColor || '#0066CC'}4D`
                    }}
                  >
                    {sub.badge || 'Material'}
                  </span>

                  {/* Direct 1-Click Publish Toggle Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFilamentSubcategoryPublish(sub.subCategoryKey);
                    }}
                    style={{
                      background: isPublished ? 'rgba(34, 197, 94, 0.12)' : 'rgba(100, 116, 139, 0.15)',
                      color: isPublished ? '#16A34A' : '#94A3B8',
                      border: `1.5px solid ${isPublished ? 'rgba(34, 197, 94, 0.35)' : 'rgba(100, 116, 139, 0.3)'}`,
                      borderRadius: '20px',
                      padding: '3px 10px',
                      fontSize: '11px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                    title={isPublished ? "Click to unpublish/hide from customer storefront" : "Click to publish and show on customer storefront"}
                  >
                    {isPublished ? (
                      <>
                        <CircleDot size={11} color="#16A34A" />
                        <span>Published</span>
                      </>
                    ) : (
                      <>
                        <EyeOff size={11} color="#94A3B8" />
                        <span>Draft (Hidden)</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Home Page Showcase Cover Photo Banner */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    marginBottom: '12px',
                    background: 'var(--bg-surface)',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '8px',
                      background: '#0F172A',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      border: `1.5px solid ${sub.accentColor || '#EA580C'}`
                    }}
                  >
                    <img
                      src={sub.image || '/filaments/spool_pla_blue.jpg'}
                      alt={sub.displayName}
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      onError={(e) => { e.currentTarget.src = '/filaments/spool_pla_blue.jpg'; }}
                    />
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '9px', fontWeight: '800', color: '#EA580C', textTransform: 'uppercase', letterSpacing: '0.4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <ImageIcon size={10} /> Home Page Spool Image
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-primary)', fontWeight: '700', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {sub.image ? sub.image.split('/').pop() : 'Default Spool'}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                      In "Filament Spool Zone"
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEditor(sub);
                    }}
                    className="admin-action-pill-btn secondary"
                    style={{ fontSize: '10px', padding: '3px 8px', height: '24px', flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                    title="Change category showcase image"
                  >
                    <Edit3 size={11} /> Edit
                  </button>
                </div>

                {/* Subcategory Title */}
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: '0 0 4px', fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)' }}>
                    {sub.displayName}
                  </h3>
                  <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                    {sub.subCategoryKey}
                  </span>
                </div>

                {/* Subtitle / Tagline */}
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px', minHeight: '18px' }}>
                  {sub.subtitle || sub.desc}
                </div>

                {/* Price Display */}
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '20px', fontWeight: '900', color: 'var(--text-primary)' }}>
                    ₹{displayPrice}
                  </span>
                  <span style={{ fontSize: '13px', textDecoration: 'line-through', color: 'var(--text-secondary)' }}>
                    ₹{originalPrice}
                  </span>
                  {discountPct > 0 && (
                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#16A34A', background: 'rgba(22, 163, 74, 0.1)', padding: '1px 6px', borderRadius: '4px' }}>
                      {discountPct}% OFF
                    </span>
                  )}
                </div>

                {/* Colors Count & Swatches row */}
                <div
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    marginBottom: '16px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Palette size={12} color="#0066CC" /> {colorsList.length} Colors
                    </span>
                    <span style={{ color: '#16A34A', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Check size={12} /> {colorsWithPhotos} with photos
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', maxHeight: '42px', overflow: 'hidden' }}>
                    {colorsList.slice(0, 14).map((col, idx) => (
                      <span
                        key={col.name + idx}
                        title={col.name}
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          backgroundColor: col.hex,
                          border: '1px solid rgba(0,0,0,0.15)',
                          display: 'inline-block'
                        }}
                      />
                    ))}
                    {colorsList.length > 14 && (
                      <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700', alignSelf: 'center' }}>
                        +{colorsList.length - 14}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons: Edit Colors & Delete */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleOpenEditor(sub)}
                  className="admin-action-pill-btn primary"
                  style={{ flex: 1, justifyContent: 'center', padding: '9px', fontSize: '13px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Edit3 size={13} /> Edit Colors &amp; Settings
                </button>

                <button
                  type="button"
                  onClick={(e) => handleDeleteSubcategory(sub.subCategoryKey, sub.displayName, e)}
                  className="admin-action-pill-btn secondary"
                  style={{ padding: '9px 12px', color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.4)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                  title={`Delete subcategory "${sub.displayName}"`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* CREATE NEW FILAMENT SUBCATEGORY MODAL                                     */}
      {/* ========================================================================= */}
      {isCreateModalOpen && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => requestGuardedAction(() => setIsCreateModalOpen(false), 'filament-create')}
        >
          <div
            className="admin-card"
            style={{
              width: '100%',
              maxWidth: '720px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-card)',
              border: '1.5px solid #0066CC',
              borderRadius: '16px',
              padding: '24px',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Layers size={18} color="#0066CC" /> Create New 3D Filament Subcategory
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Add a new material formulation to your storefront catalog with custom pricing and technical profiles.
                </div>
              </div>

              <button
                type="button"
                onClick={() => requestGuardedAction(() => setIsCreateModalOpen(false), 'filament-create')}
                style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', padding: '4px' }}
              >
                <X size={18} />
              </button>
            </div>

            <input
              type="file"
              ref={createSubFileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) {
                  try {
                    const optimized = await compressImageFile(file);
                    mediaLibraryService
                      .saveSingleToDatabase({ ...optimized, source: 'Filament' })
                      .then(() => {
                        const cached = mediaLibraryService.getCached();
                        if (cached) setLibraryAssets(cached);
                      })
                      .catch(() => {});
                    setCreateForm(prev => ({ ...prev, image: optimized.url }));
                    setIsCreateCropOpen(true);
                    showToast('Custom showcase image attached! You can adjust or crop it below.', 'success');
                  } catch {
                    alert('Could not process image file.');
                  }
                }
              }}
            />

            <form onSubmit={handleCreateSubcategorySubmit}>
              <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                {/* Display Name */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Material Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    className="admin-form-input"
                    placeholder="e.g. PLA Silk Gradient, PVA Water-Soluble"
                    value={createForm.displayName}
                    onChange={e => {
                      const name = e.target.value;
                      const autoKey = name.trim().toUpperCase().replace(/\s+/g, '_').replace(/[^A-Z0-9_]/g, '');
                      setCreateForm({
                        ...createForm,
                        displayName: name,
                        subCategoryKey: autoKey
                      });
                    }}
                    style={{ fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Subcategory Key */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    System Identifier Key *
                  </label>
                  <input
                    type="text"
                    required
                    className="admin-form-input"
                    placeholder="e.g. PLA_SILK_GRADIENT"
                    value={createForm.subCategoryKey}
                    onChange={e => setCreateForm({ ...createForm, subCategoryKey: e.target.value.toUpperCase().replace(/\s+/g, '_') })}
                    style={{ fontSize: '13px', height: '36px', fontFamily: 'monospace' }}
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Selling Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    className="admin-form-input"
                    value={createForm.price}
                    onChange={e => setCreateForm({ ...createForm, price: e.target.value })}
                    style={{ fontSize: '13px', height: '36px', fontWeight: '700' }}
                  />
                </div>

                {/* Original MRP */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Original MRP (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    className="admin-form-input"
                    value={createForm.originalPrice}
                    onChange={e => setCreateForm({ ...createForm, originalPrice: e.target.value })}
                    style={{ fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Accent Color */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Theme Accent Color
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <input
                      type="color"
                      value={createForm.accentColor}
                      onChange={e => setCreateForm({ ...createForm, accentColor: e.target.value, badgeColor: e.target.value })}
                      style={{ width: '36px', height: '36px', padding: '1px', border: '1px solid var(--border-color)', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                    />
                    <input
                      type="text"
                      className="admin-form-input"
                      value={createForm.accentColor}
                      onChange={e => setCreateForm({ ...createForm, accentColor: e.target.value, badgeColor: e.target.value })}
                      style={{ fontSize: '12px', height: '36px', flex: 1, fontFamily: 'monospace' }}
                    />
                  </div>
                </div>

                {/* Badge Text */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Badge Tag
                  </label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. Ultra Gloss, Heat Resistant"
                    value={createForm.badge}
                    onChange={e => setCreateForm({ ...createForm, badge: e.target.value })}
                    style={{ fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Print Temp & Bed Temp */}
                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Nozzle Print Temp
                  </label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. 200°C - 230°C"
                    value={createForm.printTemp}
                    onChange={e => setCreateForm({ ...createForm, printTemp: e.target.value })}
                    style={{ fontSize: '12px', height: '36px' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Bed Temperature
                  </label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. 50°C - 60°C"
                    value={createForm.bedTemp}
                    onChange={e => setCreateForm({ ...createForm, bedTemp: e.target.value })}
                    style={{ fontSize: '12px', height: '36px' }}
                  />
                </div>

                {/* Spool Preset Image */}
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Home Page Showcase Spool Photo (Shown in "3D Printer Filament Spool Zone")
                  </label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ width: '56px', aspectRatio: '4 / 3', borderRadius: '6px', background: '#FFFFFF', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid var(--border-color)' }}>
                      <img
                        src={createForm.image || '/filaments/spool_pla_blue.jpg'}
                        alt="Preview"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                        onError={(e) => { e.currentTarget.src = '/filaments/spool_pla_blue.jpg'; }}
                      />
                    </div>
                    <select
                      className="admin-select"
                      value={createForm.image}
                      onChange={e => setCreateForm({ ...createForm, image: e.target.value })}
                      style={{ flex: 1, minWidth: '160px', maxWidth: '100%', fontSize: '12px', height: '36px' }}
                    >
                      <option value="">-- Pick from Database Images ({databaseSpoolImages.length}) --</option>
                      {createForm.image && !databaseSpoolImages.some(pr => pr.url === createForm.image) && (
                        <option value={createForm.image}>
                          {createForm.image.startsWith('data:') ? 'Custom / Cropped Photo' : createForm.image}
                        </option>
                      )}
                      {databaseSpoolImages.map(pr => (
                        <option key={pr.url} value={pr.url}>{pr.label}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => createSubFileInputRef.current?.click()}
                      className="admin-action-pill-btn secondary"
                      style={{ fontSize: '11px', padding: '6px 12px', height: '36px', display: 'inline-flex', alignItems: 'center', gap: '5px', whiteSpace: 'nowrap' }}
                    >
                      <UploadCloud size={13} /> Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreateCropOpen(prev => !prev)}
                      className="admin-action-pill-btn secondary"
                      style={{
                        fontSize: '11px',
                        padding: '6px 12px',
                        height: '36px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        whiteSpace: 'nowrap',
                        borderColor: isCreateCropOpen ? 'var(--primary)' : undefined,
                        color: isCreateCropOpen ? 'var(--primary)' : undefined
                      }}
                    >
                      <Crop size={13} /> {isCreateCropOpen ? 'Hide Crop' : 'Adjust / Crop'}
                    </button>
                  </div>

                  {isCreateCropOpen && (
                    <ThumbnailCropEditor
                      imageSrc={createForm.image || '/filaments/spool_pla_blue.jpg'}
                      aspectRatio="4/3"
                      defaultBg="#FFFFFF"
                      sourceTag="Filament"
                      title="Adjust & Crop New Category Showcase Thumbnail"
                      onApply={(croppedUrl) => {
                        setCreateForm(prev => ({ ...prev, image: croppedUrl }));
                        showToast('New subcategory thumbnail cropped!', 'success');
                      }}
                      onClose={() => setIsCreateCropOpen(false)}
                    />
                  )}
                </div>

                {/* Subtitle / Description */}
                <div style={{ gridColumn: 'span 2' }}>
                  <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>
                    Subtitle / Short Tagline
                  </label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. Silky finish · zero warping · high speed"
                    value={createForm.subtitle}
                    onChange={e => setCreateForm({ ...createForm, subtitle: e.target.value, desc: e.target.value })}
                    style={{ fontSize: '13px', height: '36px' }}
                  />
                </div>

                {/* Published Toggle Checkbox */}
                <div style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '10px', background: 'var(--bg-surface)', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                  <input
                    type="checkbox"
                    id="create-sub-published"
                    checked={createForm.published}
                    onChange={e => setCreateForm({ ...createForm, published: e.target.checked })}
                    style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                  />
                  <label htmlFor="create-sub-published" style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', cursor: 'pointer' }}>
                    Publish immediately to Storefront (Visible to Customers)
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => requestGuardedAction(() => setIsCreateModalOpen(false), 'filament-create')}
                  className="admin-action-pill-btn secondary"
                  style={{ padding: '9px 18px', fontSize: '13px' }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-action-pill-btn primary"
                  style={{ padding: '9px 24px', fontSize: '13px', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Plus size={14} /> Create &amp; Open Color Studio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
