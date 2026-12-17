import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useCart } from '../../context/CartContext';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';
import { resolveImageUrl } from '../../data/productImages';
import { mediaLibraryService } from '../../services/mediaLibraryService';
import {
  Image as ImageIcon,
  Layers,
  Plus,
  Edit3,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  RotateCcw,
  Play,
  Pause,
  UploadCloud,
  Save,
  X,
  Check
} from 'lucide-react';

const COLOR_PRESETS = [
  { name: 'Orange', hex: '#EA580C' },
  { name: 'Amber', hex: '#F59E0B' },
  { name: 'Sky Blue', hex: '#0EA5E9' },
  { name: 'Emerald', hex: '#10B981' },
  { name: 'Purple', hex: '#8B5CF6' }
];

const QUICK_DESTINATIONS = [
  { label: 'Filament Spools Section', action: 'link', target: '#filament-hub-section' },
  { label: '3D Printed Products Section', action: 'link', target: '#section-3d-print-products' },
  { label: 'Custom 3D Print Studio', action: 'link', target: '#custom-3d-print' },
  { label: 'All Store Products', action: 'catalog', target: 'all' }
];

const ALL_BANNER_IMAGES = [
  { src: '/hero/hero-desktop-spools.jpg', label: 'Hero Spools', type: 'filament' },
  { src: '/hero/hero-3d-products.jpg', label: 'Hero 3D Products', type: 'product' },
  { src: '/hero/hero-products-desktop-1.jpg', label: 'Hero Custom Prints', type: 'custom' },
  { src: '/filaments/spool_petg_orange.jpg', label: 'PETG Orange', type: 'filament' },
  { src: '/filaments/spool_pla_blue.jpg', label: 'PLA Blue', type: 'filament' },
  { src: '/filaments/spool_petg_cf.jpg', label: 'PETG Carbon', type: 'custom' },
  { src: '/filaments/dragon_model_black.jpg', label: '3D Dragon', type: 'product' },
  { src: '/filaments/spool_abs_red.jpg', label: 'ABS Red', type: 'filament' },
  { src: '/filaments/spool_asa_teal.jpg', label: 'ASA Teal', type: 'filament' },
  { src: '/filaments/spool_pla_matte.jpg', label: 'PLA Matte', type: 'filament' },
  { src: '/filaments/spool_petg_trans.jpg', label: 'PETG Clear', type: 'filament' },
  { src: '/filaments/spool_black_dragon.jpg', label: 'Black Spool', type: 'filament' },
  { src: '/filaments/spool_white_dragon.jpg', label: 'White Spool', type: 'filament' },
  { src: '/filaments/spool_yellow_dragon.jpg', label: 'Yellow Spool', type: 'filament' },
  { src: '/filaments/refill_spool_pack.jpg', label: 'Refill Pack', type: 'filament' }
];

const EMPTY_SLIDE = {
  id: '',
  badge: 'Precision 3D Filament Spools',
  badgeColor: '#EA580C',
  title: 'High-Flow 1.75mm Filaments &',
  titleHighlight: '1KG Engineering Spools',
  description: 'Hyper PLA, Carbon Fiber PETG-CF, High-Heat ABS & TPU 95A.',
  primaryBtnText: 'Explore Filament Spools →',
  primaryBtnAction: 'link',
  primaryBtnTarget: '#filament-hub-section',
  secondaryBtnText: 'Custom 3D Print',
  secondaryBtnAction: 'link',
  secondaryBtnTarget: '#custom-3d-print',
  imageType: 'filament',
  imageUrl: '',
  order: 1,
  active: true
};

const EMPTY_SIDE_BANNER = {
  id: '',
  badge: 'Spool Highlights',
  badgeColor: '#EA580C',
  title: 'Hyper PLA & PETG-CF Spools',
  description: 'Up to 600mm/s high-flow printing. 30+ color shades in stock.',
  btnText: 'Shop Spools →',
  btnAction: 'link',
  btnTarget: '#filament-hub-section',
  accentClass: 'card-accent-1',
  order: 1,
  active: true
};

const getSlideThumb = (slide) => {
  const titleStr = `${slide?.title || ''} ${slide?.titleHighlight || ''}`.toLowerCase();
  if (slide?.id === 'slide-3' || slide?.imageType === 'custom' || titleStr.includes('custom 3d') || titleStr.includes('instant automated')) {
    return '/hero/hero-products-desktop-1.jpg';
  }
  if (slide?.id === 'slide-2' || slide?.imageType === 'product' || titleStr.includes('printed product')) {
    return '/hero/hero-3d-products.jpg';
  }
  if (slide?.imageUrl) return slide.imageUrl;
  const match = ALL_BANNER_IMAGES.find((img) => img.type === slide?.imageType);
  return match ? match.src : '/hero/hero-desktop-spools.jpg';
};

const compressBannerImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onerror = () => reject(new Error('Failed to read file'));
  reader.onload = (ev) => {
    const dataUrl = ev.target?.result;
    if (!dataUrl || typeof dataUrl !== 'string') {
      reject(new Error('Invalid file data'));
      return;
    }
    const img = new Image();
    img.onload = () => {
      const maxDim = 1000;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const isTransparentPng = file.type === 'image/png' && file.size < 250 * 1024;
      const out = isTransparentPng
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.86);
      resolve(out.length < dataUrl.length ? out : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  };
  reader.readAsDataURL(file);
});

export const AdminHeroBanners = () => {
  const {
    heroSlides,
    heroSideBanners,
    heroSettings,
    products,
    filamentSubcategories,
    deletedMediaUrls,
    addHeroSlide,
    updateHeroSlide,
    deleteHeroSlide,
    toggleHeroSlideActive,
    reorderHeroSlides,
    addHeroSideBanner,
    updateHeroSideBanner,
    deleteHeroSideBanner,
    toggleHeroSideBannerActive,
    reorderHeroSideBanners,
    updateHeroSettings,
    resetHeroDefaults,
    navigateToStorefront,
    showToast
  } = useCart();

  const [activeTab, setActiveTab] = useState('slides');
  const [libraryAssets, setLibraryAssets] = useState([]);
  const fileInputRef = useRef(null);

  const { requestGuardedAction, requestTwoStepDelete } = useAdminUnsaved();

  // Slide Modal State
  const [isSlideModalOpen, setIsSlideModalOpen] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState(null);
  const [slideForm, setSlideForm] = useState(EMPTY_SLIDE);
  const [savedSlideSnapshot, setSavedSlideSnapshot] = useState('');
  const [isDbGalleryOpen, setIsDbGalleryOpen] = useState(true);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [showSecondaryBtn, setShowSecondaryBtn] = useState(false);

  // Load saved library images only when Slide Modal opens (keeps initial admin load fast)
  useEffect(() => {
    if (!isSlideModalOpen) return;
    mediaLibraryService.list().then(setLibraryAssets).catch(() => {});
  }, [isSlideModalOpen]);

  // Collect every image from the database (library, slides, filament subcategories/colors, products, studio assets)
  const databaseImages = useMemo(() => {
    const deletedSet = new Set(
      (deletedMediaUrls || []).flatMap((u) => [u, resolveImageUrl(u)].filter(Boolean))
    );
    const seen = new Set();
    const list = [];
    const pushImg = (rawSrc, label, type = 'filament', source = 'Studio') => {
      const resolved = resolveImageUrl(rawSrc) || (typeof rawSrc === 'string' && rawSrc.startsWith('data:') ? rawSrc : null);
      if (!resolved || seen.has(resolved)) return;
      if (deletedSet.has(rawSrc) || deletedSet.has(resolved)) return;
      seen.add(resolved);
      list.push({ src: resolved, label: label || 'Banner Photo', type, source });
    };

    (libraryAssets || []).forEach((item) => {
      pushImg(item.url, item.name || 'Library Photo', 'filament', 'Library DB');
    });

    (heroSlides || []).forEach((s, idx) => {
      if (s?.imageUrl) {
        pushImg(s.imageUrl, `Slide #${idx + 1}: ${s.titleHighlight || s.title || 'Banner'}`, s.imageType || 'filament', 'Slide DB');
      }
    });

    (filamentSubcategories || []).forEach((sub) => {
      if (sub?.image) {
        pushImg(sub.image, `${sub.displayName || sub.subCategoryKey}`, 'filament', 'Filament DB');
      }
      (sub?.colors || []).forEach((col) => {
        if (col?.image) {
          pushImg(col.image, `${sub.displayName || 'Filament'} - ${col.name || 'Color'}`, 'filament', 'Filament DB');
        }
        (col?.images || []).forEach((extraImg, i) => {
          pushImg(extraImg, `${sub.displayName || 'Filament'} ${col.name || ''} #${i + 1}`, 'filament', 'Filament DB');
        });
      });
    });

    (products || []).forEach((p) => {
      if (p?.image) {
        const typeGuess = p.category === 'filaments' ? 'filament' : 'product';
        pushImg(p.image, p.name || p.sku || 'Product', typeGuess, 'Product DB');
      }
    });

    ALL_BANNER_IMAGES.forEach((img) => {
      pushImg(img.src, img.label, img.type, 'Studio');
    });

    return list;
  }, [libraryAssets, heroSlides, filamentSubcategories, products, deletedMediaUrls]);

  // Side Banner Modal State
  const [isSideModalOpen, setIsSideModalOpen] = useState(false);
  const [editingSideId, setEditingSideId] = useState(null);
  const [sideForm, setSideForm] = useState(EMPTY_SIDE_BANNER);

  const isHeroPublished = heroSettings?.enabled !== false;
  const slidesList = [...(heroSlides || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  const sideBannersList = [...(heroSideBanners || [])].sort((a, b) => (a.order || 0) - (b.order || 0));

  const handleToggleHeroLive = () => {
    const next = !isHeroPublished;
    updateHeroSettings({ ...heroSettings, enabled: next });
    showToast(next ? 'Hero Banners are now Live on Home Page!' : 'Hero Banners hidden from Home Page.', next ? 'success' : 'info');
  };

  const handleResetDefaults = () => {
    requestTwoStepDelete({
      title: 'Reset Hero Banners to Defaults',
      itemName: 'All Hero Slides & Side Banners',
      description: 'Reset all Hero Slides and Side Cards back to default demo banners.',
      warningText: 'Any custom banner images, titles, and CTA links you added will be replaced by the factory defaults.',
      confirmLabel: 'Confirm Reset Hero Banners',
      onConfirm: () => {
        resetHeroDefaults();
        showToast('Hero banners reset to defaults.', 'info');
      }
    });
  };

  // Image Upload (Device -> Compressed Data URL so localStorage & MongoDB always persist)
  const handleSlideFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please pick an image file (PNG, JPG, WEBP).', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Image too large (max 10MB).', 'error');
      return;
    }
    setIsUploadingImage(true);
    try {
      const optimizedUrl = await compressBannerImage(file);
      await mediaLibraryService.saveSingleToDatabase({
        name: file.name.replace(/\.[^.]+$/, ''),
        url: optimizedUrl,
        sizeBytes: optimizedUrl.length,
        mimeType: 'image/jpeg',
        source: 'Hero'
      }).catch(() => {});
      setSlideForm((prev) => ({ ...prev, imageUrl: optimizedUrl }));
      showToast(`Uploaded "${file.name}" to MongoDB! Click Save Slide to apply.`, 'success');
    } catch {
      showToast('Could not read image file. Try another PNG or JPG.', 'error');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Slide Modal Openers
  const openAddSlide = () => {
    const initialSlide = { ...EMPTY_SLIDE, order: slidesList.length + 1 };
    setEditingSlideId(null);
    setSlideForm(initialSlide);
    setSavedSlideSnapshot(JSON.stringify(initialSlide));
    setIsDbGalleryOpen(true);
    setShowSecondaryBtn(false);
    setIsSlideModalOpen(true);
  };

  const openEditSlide = (slide) => {
    const initialSlide = {
      ...EMPTY_SLIDE,
      ...slide,
      badgeColor: slide.badgeColor || '#EA580C',
      imageType: slide.imageType || 'filament',
      imageUrl: slide.imageUrl || getSlideThumb(slide),
      active: slide.active !== false
    };
    setEditingSlideId(slide.id);
    setSlideForm(initialSlide);
    setSavedSlideSnapshot(JSON.stringify(initialSlide));
    setIsDbGalleryOpen(true);
    setShowSecondaryBtn(Boolean(slide.secondaryBtnText));
    setIsSlideModalOpen(true);
  };

  const handleSaveSlide = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!slideForm.title?.trim()) {
      showToast('Please enter a slide title.', 'error');
      return false;
    }
    const payload = { ...slideForm };
    if (editingSlideId) {
      updateHeroSlide(editingSlideId, payload);
      showToast('Hero slide updated!', 'success');
    } else {
      addHeroSlide(payload);
      showToast('New hero slide added!', 'success');
    }
    setSavedSlideSnapshot('');
    setIsSlideModalOpen(false);
    return true;
  };

  const [savedSideSnapshot, setSavedSideSnapshot] = useState('');

  const handleMoveSlide = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= slidesList.length) return;
    const next = [...slidesList];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    reorderHeroSlides(next);
  };

  // Side Banner Modal Openers
  const openAddSide = () => {
    const initialSide = {
      ...EMPTY_SIDE_BANNER,
      accentClass: sideBannersList.length % 2 === 0 ? 'card-accent-1' : 'card-accent-2',
      order: sideBannersList.length + 1
    };
    setEditingSideId(null);
    setSideForm(initialSide);
    setSavedSideSnapshot(JSON.stringify(initialSide));
    setIsSideModalOpen(true);
  };

  const openEditSide = (banner) => {
    const initialSide = {
      ...EMPTY_SIDE_BANNER,
      ...banner,
      badgeColor: banner.badgeColor || '#EA580C',
      accentClass: banner.accentClass || 'card-accent-1',
      active: banner.active !== false
    };
    setEditingSideId(banner.id);
    setSideForm(initialSide);
    setSavedSideSnapshot(JSON.stringify(initialSide));
    setIsSideModalOpen(true);
  };

  const handleSaveSide = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!sideForm.title?.trim()) {
      showToast('Please enter a card title.', 'error');
      return false;
    }
    if (editingSideId) {
      updateHeroSideBanner(editingSideId, sideForm);
      showToast('Side card updated!', 'success');
    } else {
      addHeroSideBanner(sideForm);
      showToast('Side card added!', 'success');
    }
    setSavedSideSnapshot('');
    setIsSideModalOpen(false);
    return true;
  };

  useAdminUnsavedGuard('hero-slide-modal', {
    isDirty: Boolean(isSlideModalOpen && savedSlideSnapshot && JSON.stringify(slideForm) !== savedSlideSnapshot),
    title: editingSlideId ? 'Edit Hero Slide' : 'Add Hero Slide',
    onSave: () => handleSaveSlide(),
    onDiscard: () => {
      setSavedSlideSnapshot('');
      setIsSlideModalOpen(false);
    }
  });

  useAdminUnsavedGuard('hero-side-modal', {
    isDirty: Boolean(isSideModalOpen && savedSideSnapshot && JSON.stringify(sideForm) !== savedSideSnapshot),
    title: editingSideId ? 'Edit Side Card' : 'Add Side Card',
    onSave: () => handleSaveSide(),
    onDiscard: () => {
      setSavedSideSnapshot('');
      setIsSideModalOpen(false);
    }
  });

  const handleMoveSide = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= sideBannersList.length) return;
    const next = [...sideBannersList];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    reorderHeroSideBanners(next);
  };

  // Helper to convert destination dropdown value
  const getDestinationKey = (action, target) => {
    if (action === 'product') return `product:${target || ''}`;
    const preset = QUICK_DESTINATIONS.find((d) => d.action === action && d.target === target);
    return preset ? `${preset.action}:${preset.target}` : 'custom';
  };

  const handleDestinationChange = (val, setter, actionField, targetField) => {
    if (val === 'custom') {
      setter((prev) => ({ ...prev, [actionField]: 'link', [targetField]: '#store-catalog' }));
      return;
    }
    const [act, ...rest] = val.split(':');
    const tgt = rest.join(':');
    setter((prev) => ({ ...prev, [actionField]: act, [targetField]: tgt }));
  };

  return (
    <div style={{ padding: '20px', maxWidth: '1120px', margin: '0 auto' }}>
      {/* 1. SIMPLE TOP CONTROL BAR */}
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '14px',
          padding: '16px 20px',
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
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)' }}>
              Hero Banners Manager
            </h3>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '3px 10px',
                borderRadius: '999px',
                background: isHeroPublished ? 'rgba(16, 185, 129, 0.14)' : 'rgba(239, 68, 68, 0.14)',
                color: isHeroPublished ? '#10B981' : '#EF4444'
              }}
            >
              {isHeroPublished ? '● Live on Home' : '○ Hidden'}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
            Simply add, edit, reorder, or hide the banners shown at the top of your Home Page.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleToggleHeroLive}
            style={{
              background: isHeroPublished ? 'rgba(16, 185, 129, 0.12)' : '#10B981',
              color: isHeroPublished ? '#10B981' : '#FFFFFF',
              border: `1.5px solid #10B981`,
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
            {isHeroPublished ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{isHeroPublished ? 'Hero: ON' : 'Turn Hero ON'}</span>
          </button>

          <button
            type="button"
            onClick={() => updateHeroSettings({ ...heroSettings, autoplay: heroSettings?.autoplay === false })}
            style={{
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12.5px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            {heroSettings?.autoplay !== false ? <Pause size={13} /> : <Play size={13} />}
            <span>Autoplay: {heroSettings?.autoplay !== false ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={navigateToStorefront}
            style={{
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '8px 12px',
              fontSize: '12.5px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ExternalLink size={13} />
            <span>View Home</span>
          </button>

          <button
            type="button"
            onClick={handleResetDefaults}
            style={{
              background: 'transparent',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              padding: '8px 11px',
              fontSize: '12px',
              fontWeight: '600',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px'
            }}
            title="Restore default banners"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* 2. TABS + SINGLE CONTEXTUAL ADD BUTTON */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            gap: '4px',
            background: 'var(--bg-secondary)',
            padding: '4px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)'
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('slides')}
            style={{
              background: activeTab === 'slides' ? '#EA580C' : 'transparent',
              color: activeTab === 'slides' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '7px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ImageIcon size={15} />
            <span>Main Slides ({slidesList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('side-banners')}
            style={{
              background: activeTab === 'side-banners' ? '#EA580C' : 'transparent',
              color: activeTab === 'side-banners' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              borderRadius: '7px',
              padding: '8px 16px',
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Layers size={15} />
            <span>Side Cards ({sideBannersList.length})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={activeTab === 'slides' ? openAddSlide : openAddSide}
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
            gap: '6px',
            boxShadow: '0 2px 10px rgba(234, 88, 12, 0.3)'
          }}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>{activeTab === 'slides' ? 'Add New Slide' : 'Add Side Card'}</span>
        </button>
      </div>

      {/* 3. MAIN HERO SLIDES LIST */}
      {activeTab === 'slides' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {slidesList.map((slide, index) => {
            const isActive = slide.active !== false;
            const accent = slide.badgeColor || '#EA580C';

            return (
              <div
                key={slide.id || index}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderLeft: `4px solid ${isActive ? accent : '#64748B'}`,
                  borderRadius: '12px',
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '14px',
                  opacity: isActive ? 1 : 0.65
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flex: '1 1 360px', minWidth: 0 }}>
                  {/* Order Controls */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(index, -1)}
                      disabled={index === 0}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        borderRadius: '4px',
                        padding: '2px 5px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        opacity: index === 0 ? 0.3 : 1
                      }}
                      title="Move Up"
                    >
                      <ChevronUp size={12} />
                    </button>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>#{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleMoveSlide(index, 1)}
                      disabled={index === slidesList.length - 1}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        borderRadius: '4px',
                        padding: '2px 5px',
                        cursor: index === slidesList.length - 1 ? 'not-allowed' : 'pointer',
                        opacity: index === slidesList.length - 1 ? 0.3 : 1
                      }}
                      title="Move Down"
                    >
                      <ChevronDown size={12} />
                    </button>
                  </div>

                  {/* Thumbnail Preview */}
                  <div
                    style={{
                      width: '64px',
                      height: '64px',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      border: '1px solid var(--border-color)',
                      background: '#F4F5F7',
                      flexShrink: 0
                    }}
                  >
                    <img
                      src={getSlideThumb(slide)}
                      alt={slide.title || 'Slide'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>

                  {/* Title & Info */}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                      {slide.badge && (
                        <span
                          style={{
                            fontSize: '10.5px',
                            fontWeight: '700',
                            color: accent,
                            background: `${accent}18`,
                            padding: '2px 8px',
                            borderRadius: '999px'
                          }}
                        >
                          {slide.badge}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '10.5px',
                          fontWeight: '700',
                          color: isActive ? '#10B981' : '#64748B'
                        }}
                      >
                        {isActive ? '● Active' : '○ Hidden'}
                      </span>
                    </div>

                    <h4 style={{ margin: '0 0 3px', fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      {slide.title} <span style={{ color: accent }}>{slide.titleHighlight}</span>
                    </h4>
                    <p
                      style={{
                        margin: 0,
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis'
                      }}
                    >
                      {slide.description}
                    </p>
                  </div>
                </div>

                {/* Simple Action Buttons */}
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => toggleHeroSlideActive(slide.id)}
                    style={{
                      background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-secondary)',
                      color: isActive ? '#10B981' : 'var(--text-secondary)',
                      border: `1px solid ${isActive ? '#10B981' : 'var(--border-color)'}`,
                      borderRadius: '7px',
                      padding: '6px 12px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    {isActive ? <Check size={12} /> : <EyeOff size={12} />}
                    <span>{isActive ? 'Shown' : 'Hidden'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditSlide(slide)}
                    style={{
                      background: '#0284C7',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '7px',
                      padding: '7px 14px',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px'
                    }}
                  >
                    <Edit3 size={13} />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      requestTwoStepDelete({
                        title: 'Delete Hero Slide',
                        itemName: slide.titleHighlight || slide.title || 'Hero Slide',
                        description: `You are about to delete hero slide "${slide.titleHighlight || slide.title}".`,
                        warningText: 'This slide and its promotional layout will be permanently removed from the home carousel.',
                        confirmLabel: 'Confirm Delete Slide',
                        onConfirm: () => deleteHeroSlide(slide.id)
                      })
                    }
                    style={{
                      background: 'rgba(239, 68, 68, 0.12)',
                      color: '#EF4444',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      borderRadius: '7px',
                      padding: '6px 9px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                    title="Delete Slide"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. SIDE PROMO CARDS LIST */}
      {activeTab === 'side-banners' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '14px' }}>
          {sideBannersList.map((banner, index) => {
            const isActive = banner.active !== false;
            const accent = banner.accentClass === 'card-accent-2' ? '#F59E0B' : '#EA580C';

            return (
              <div
                key={banner.id || index}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderLeft: `4px solid ${isActive ? accent : '#64748B'}`,
                  borderRadius: '12px',
                  padding: '16px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                  opacity: isActive ? 1 : 0.65
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: accent, textTransform: 'uppercase' }}>
                      {banner.badge || 'Side Card'}
                    </span>
                    <span style={{ fontSize: '11px', fontWeight: '700', color: isActive ? '#10B981' : '#64748B' }}>
                      {isActive ? '● Active' : '○ Hidden'}
                    </span>
                  </div>
                  <h4 style={{ margin: '0 0 6px', fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                    {banner.title}
                  </h4>
                  <p style={{ margin: '0 0 10px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    {banner.description}
                  </p>
                  {banner.btnText && (
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#EA580C' }}>
                      Button: {banner.btnText}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    paddingTop: '10px',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button
                      type="button"
                      onClick={() => handleMoveSide(index, -1)}
                      disabled={index === 0}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        borderRadius: '5px',
                        padding: '4px 7px',
                        cursor: index === 0 ? 'not-allowed' : 'pointer',
                        opacity: index === 0 ? 0.3 : 1
                      }}
                      title="Move Left"
                    >
                      <ChevronLeft size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSide(index, 1)}
                      disabled={index === sideBannersList.length - 1}
                      style={{
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--text-primary)',
                        borderRadius: '5px',
                        padding: '4px 7px',
                        cursor: index === sideBannersList.length - 1 ? 'not-allowed' : 'pointer',
                        opacity: index === sideBannersList.length - 1 ? 0.3 : 1
                      }}
                      title="Move Right"
                    >
                      <ChevronRight size={12} />
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => toggleHeroSideBannerActive(banner.id)}
                      style={{
                        background: isActive ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-secondary)',
                        color: isActive ? '#10B981' : 'var(--text-secondary)',
                        border: `1px solid ${isActive ? '#10B981' : 'var(--border-color)'}`,
                        borderRadius: '6px',
                        padding: '5px 10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      {isActive ? 'Shown' : 'Hidden'}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditSide(banner)}
                      style={{
                        background: '#0284C7',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '5px 12px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Edit3 size={12} />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        requestTwoStepDelete({
                          title: 'Delete Hero Side Card',
                          itemName: banner.title || 'Side Banner',
                          description: `You are about to delete side card "${banner.title}".`,
                          warningText: 'This promotional side card will be permanently removed from the home hero section.',
                          confirmLabel: 'Confirm Delete Card',
                          onConfirm: () => deleteHeroSideBanner(banner.id)
                        })
                      }
                      style={{
                        background: 'rgba(239, 68, 68, 0.12)',
                        color: '#EF4444',
                        border: '1px solid rgba(239, 68, 68, 0.35)',
                        borderRadius: '6px',
                        padding: '5px 8px',
                        cursor: 'pointer'
                      }}
                      title="Delete Card"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. SIMPLE SLIDE ADD / EDIT MODAL */}
      {isSlideModalOpen && (
        <div className="admin-modal-overlay" onClick={() => requestGuardedAction(() => setIsSlideModalOpen(false), 'hero-slide-modal')}>
          <div className="admin-modal-box" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {editingSlideId ? <Edit3 size={17} style={{ color: 'var(--primary)' }} /> : <Plus size={18} style={{ color: 'var(--primary)' }} />}
                <span>{editingSlideId ? 'Edit Hero Slide' : 'Add Hero Slide'}</span>
              </h3>
              <button type="button" className="btn-table-icon" onClick={() => requestGuardedAction(() => setIsSlideModalOpen(false), 'hero-slide-modal')} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSlide} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* 1. Heading & Highlight */}
                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Heading *</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={slideForm.title}
                      onChange={(e) => setSlideForm({ ...slideForm, title: e.target.value })}
                      placeholder="e.g. High-Flow 1.75mm Filaments &"
                      required
                    />
                  </div>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Colored Word</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={slideForm.titleHighlight}
                      onChange={(e) => setSlideForm({ ...slideForm, titleHighlight: e.target.value })}
                      placeholder="e.g. 1KG Spools"
                      style={{ color: slideForm.badgeColor, fontWeight: '700' }}
                    />
                  </div>
                </div>

                {/* 2. Top Tag & Accent Color */}
                <div className="admin-form-group" style={{ margin: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
                    <label className="admin-form-label" style={{ margin: 0 }}>Top Tag Text</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {COLOR_PRESETS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setSlideForm({ ...slideForm, badgeColor: c.hex })}
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            background: c.hex,
                            border: slideForm.badgeColor === c.hex ? '2px solid #FFFFFF' : 'none',
                            boxShadow: slideForm.badgeColor === c.hex ? '0 0 0 2px #EA580C' : 'none',
                            cursor: 'pointer'
                          }}
                          title={c.name}
                        />
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={slideForm.badge}
                    onChange={(e) => setSlideForm({ ...slideForm, badge: e.target.value })}
                    placeholder="e.g. Precision 3D Filament Spools"
                  />
                </div>

                {/* 3. Description */}
                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label">Short Description</label>
                  <textarea
                    className="admin-form-textarea"
                    rows="2"
                    value={slideForm.description}
                    onChange={(e) => setSlideForm({ ...slideForm, description: e.target.value })}
                    placeholder="Short description shown below the heading..."
                  />
                </div>

                {/* 4. Banner Photo: Database Dropdown + All DB Images Grid + Direct Device Upload */}
                <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                    <label className="admin-form-label" style={{ margin: 0 }}>
                      Banner Photo ({databaseImages.length} Database Images Available)
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsDbGalleryOpen((prev) => !prev)}
                      style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        color: 'var(--primary)',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <span>{isDbGalleryOpen ? 'Hide Gallery' : `Show All (${databaseImages.length})`}</span>
                      {isDbGalleryOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                  </div>

                  {/* Current Photo Preview + Database Image Select Dropdown */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px', minWidth: 0, maxWidth: '100%' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        border: '1.5px solid var(--primary)',
                        background: '#FFFFFF',
                        flexShrink: 0
                      }}
                    >
                      <img
                        src={getSlideThumb(slideForm)}
                        alt="Selected banner"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => { e.currentTarget.src = '/filaments/spool_petg_orange.jpg'; }}
                      />
                    </div>
                    <div style={{ flex: 1, minWidth: 0, maxWidth: '100%' }}>
                      <select
                        className="admin-form-select"
                        style={{ width: '100%', maxWidth: '100%', minWidth: 0 }}
                        aria-label="Select image from database"
                        value={databaseImages.some((img) => img.src === getSlideThumb(slideForm)) ? getSlideThumb(slideForm) : '__custom__'}
                        onChange={(e) => {
                          const picked = databaseImages.find((img) => img.src === e.target.value);
                          if (picked) {
                            setSlideForm((prev) => ({
                              ...prev,
                              imageType: picked.type || prev.imageType,
                              imageUrl: picked.src
                            }));
                          }
                        }}
                      >
                        {!databaseImages.some((img) => img.src === getSlideThumb(slideForm)) && (
                          <option value="__custom__">Uploaded / Custom Image</option>
                        )}
                        {databaseImages.map((img, i) => (
                          <option key={`${img.src}-${i}`} value={img.src}>
                            [{img.source}] {img.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Direct Device Upload & Image URL Field (Always Accessible) */}
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: isDbGalleryOpen ? '10px' : 0 }}>
                    <input
                      type="text"
                      className="admin-form-input"
                      style={{ flex: '1 1 200px', minWidth: 0 }}
                      value={slideForm.imageUrl}
                      onChange={(e) => setSlideForm({ ...slideForm, imageUrl: e.target.value })}
                      placeholder="Paste image URL or upload from device..."
                    />
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleSlideFileChange}
                    />
                    <button
                      type="button"
                      disabled={isUploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        background: '#EA580C',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '7px',
                        padding: '9px 14px',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: isUploadingImage ? 'wait' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        flexShrink: 0
                      }}
                    >
                      <UploadCloud size={14} />
                      <span>{isUploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                    </button>
                  </div>

                  {/* Expandable Visual Grid of All Database Images */}
                  {isDbGalleryOpen && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',
                        gap: '8px',
                        maxHeight: '220px',
                        overflowY: 'auto',
                        paddingRight: '2px'
                      }}
                    >
                      {databaseImages.map((img, idx) => {
                        const activeSrc = getSlideThumb(slideForm);
                        const selected = activeSrc === img.src;
                        return (
                          <button
                            key={`${img.src}-${idx}`}
                            type="button"
                            onClick={() => {
                              setSlideForm({ ...slideForm, imageType: img.type, imageUrl: img.src });
                            }}
                            style={{
                              background: 'var(--bg-card)',
                              border: `2px solid ${selected ? '#EA580C' : 'var(--border-color)'}`,
                              borderRadius: '8px',
                              padding: '5px',
                              cursor: 'pointer',
                              textAlign: 'center'
                            }}
                            title={`[${img.source}] ${img.label}`}
                          >
                            <img
                              src={img.src}
                              alt={img.label}
                              style={{ width: '100%', height: '48px', objectFit: 'cover', borderRadius: '5px', marginBottom: '4px' }}
                            />
                            <span style={{ fontSize: '10px', fontWeight: '700', color: selected ? '#EA580C' : 'var(--text-primary)', display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {img.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 5. Primary Button & Where it Goes */}
                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Button Text</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={slideForm.primaryBtnText}
                      onChange={(e) => setSlideForm({ ...slideForm, primaryBtnText: e.target.value })}
                      placeholder="e.g. Shop Now →"
                    />
                  </div>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Button Opens</label>
                    <select
                      className="admin-form-select"
                      value={getDestinationKey(slideForm.primaryBtnAction, slideForm.primaryBtnTarget)}
                      onChange={(e) => handleDestinationChange(e.target.value, setSlideForm, 'primaryBtnAction', 'primaryBtnTarget')}
                    >
                      {QUICK_DESTINATIONS.map((d) => (
                        <option key={`${d.action}:${d.target}`} value={`${d.action}:${d.target}`}>
                          {d.label}
                        </option>
                      ))}
                      <option value="product:">Specific Product...</option>
                      <option value="custom">Custom Section / URL</option>
                    </select>
                  </div>
                </div>

                {slideForm.primaryBtnAction === 'product' && (
                  <select
                    className="admin-form-select"
                    value={slideForm.primaryBtnTarget}
                    onChange={(e) => setSlideForm({ ...slideForm, primaryBtnTarget: e.target.value })}
                  >
                    <option value="">-- Select Product --</option>
                    {(products || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.price})
                      </option>
                    ))}
                  </select>
                )}

                {getDestinationKey(slideForm.primaryBtnAction, slideForm.primaryBtnTarget) === 'custom' && (
                  <input
                    type="text"
                    className="admin-form-input"
                    value={slideForm.primaryBtnTarget}
                    onChange={(e) => setSlideForm({ ...slideForm, primaryBtnTarget: e.target.value })}
                    placeholder="e.g. #store-catalog or https://..."
                  />
                )}

                {/* Optional Secondary Button Toggle */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowSecondaryBtn((prev) => !prev)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: '#EA580C',
                      fontSize: '12px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    {showSecondaryBtn ? '− Hide Secondary Button' : '+ Edit Secondary Button (Optional)'}
                  </button>

                  {showSecondaryBtn && (
                    <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '8px' }}>
                      <input
                        type="text"
                        className="admin-form-input"
                        value={slideForm.secondaryBtnText}
                        onChange={(e) => setSlideForm({ ...slideForm, secondaryBtnText: e.target.value })}
                        placeholder="Secondary Button Text"
                      />
                      <input
                        type="text"
                        className="admin-form-input"
                        value={slideForm.secondaryBtnTarget}
                        onChange={(e) => setSlideForm({ ...slideForm, secondaryBtnTarget: e.target.value })}
                        placeholder="#custom-3d-print"
                      />
                    </div>
                  )}
                </div>

                {/* Active Checkbox */}
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={slideForm.active}
                    onChange={(e) => setSlideForm({ ...slideForm, active: e.target.checked })}
                    style={{ width: '17px', height: '17px', cursor: 'pointer' }}
                  />
                  <span>Show this slide on Home Page</span>
                </label>
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => requestGuardedAction(() => setIsSlideModalOpen(false), 'hero-slide-modal')} className="admin-action-pill-btn">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-action-pill-btn primary"
                  style={{ background: '#EA580C', color: '#FFFFFF', fontWeight: '700', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={15} />
                  <span>Save Slide</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. SIMPLE SIDE CARD ADD / EDIT MODAL */}
      {isSideModalOpen && (
        <div className="admin-modal-overlay" onClick={() => requestGuardedAction(() => setIsSideModalOpen(false), 'hero-side-modal')}>
          <div className="admin-modal-box" style={{ maxWidth: '480px' }} onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {editingSideId ? <Edit3 size={17} style={{ color: 'var(--primary)' }} /> : <Plus size={18} style={{ color: 'var(--primary)' }} />}
                <span>{editingSideId ? 'Edit Side Card' : 'Add Side Card'}</span>
              </h3>
              <button type="button" className="btn-table-icon" onClick={() => requestGuardedAction(() => setIsSideModalOpen(false), 'hero-side-modal')} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSide} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label">Small Top Tag</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={sideForm.badge}
                    onChange={(e) => setSideForm({ ...sideForm, badge: e.target.value })}
                    placeholder="e.g. Spool Highlights"
                  />
                </div>

                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label">Card Title *</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    value={sideForm.title}
                    onChange={(e) => setSideForm({ ...sideForm, title: e.target.value })}
                    placeholder="e.g. Hyper PLA & PETG-CF Spools"
                    required
                  />
                </div>

                <div className="admin-form-group" style={{ margin: 0 }}>
                  <label className="admin-form-label">Short Description</label>
                  <textarea
                    className="admin-form-textarea"
                    rows="2"
                    value={sideForm.description}
                    onChange={(e) => setSideForm({ ...sideForm, description: e.target.value })}
                    placeholder="Short card description..."
                  />
                </div>

                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Button Text</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={sideForm.btnText}
                      onChange={(e) => setSideForm({ ...sideForm, btnText: e.target.value })}
                      placeholder="e.g. Shop Spools →"
                    />
                  </div>
                  <div className="admin-form-group" style={{ margin: 0 }}>
                    <label className="admin-form-label">Button Opens</label>
                    <select
                      className="admin-form-select"
                      value={getDestinationKey(sideForm.btnAction, sideForm.btnTarget)}
                      onChange={(e) => handleDestinationChange(e.target.value, setSideForm, 'btnAction', 'btnTarget')}
                    >
                      {QUICK_DESTINATIONS.map((d) => (
                        <option key={`${d.action}:${d.target}`} value={`${d.action}:${d.target}`}>
                          {d.label}
                        </option>
                      ))}
                      <option value="product:">Specific Product...</option>
                      <option value="custom">Custom Section / URL</option>
                    </select>
                  </div>
                </div>

                {sideForm.btnAction === 'product' && (
                  <select
                    className="admin-form-select"
                    value={sideForm.btnTarget}
                    onChange={(e) => setSideForm({ ...sideForm, btnTarget: e.target.value })}
                  >
                    <option value="">-- Select Product --</option>
                    {(products || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.price})
                      </option>
                    ))}
                  </select>
                )}

                {getDestinationKey(sideForm.btnAction, sideForm.btnTarget) === 'custom' && (
                  <input
                    type="text"
                    className="admin-form-input"
                    value={sideForm.btnTarget}
                    onChange={(e) => setSideForm({ ...sideForm, btnTarget: e.target.value })}
                    placeholder="#store-catalog"
                  />
                )}

                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', color: 'var(--text-primary)' }}>
                  <input
                    type="checkbox"
                    checked={sideForm.active}
                    onChange={(e) => setSideForm({ ...sideForm, active: e.target.checked })}
                    style={{ width: '17px', height: '17px', cursor: 'pointer' }}
                  />
                  <span>Show this side card on Home Page</span>
                </label>
              </div>

              <div className="admin-modal-footer">
                <button type="button" onClick={() => requestGuardedAction(() => setIsSideModalOpen(false), 'hero-side-modal')} className="admin-action-pill-btn">
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-action-pill-btn primary"
                  style={{ background: '#EA580C', color: '#FFFFFF', fontWeight: '700', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Save size={15} />
                  <span>Save Card</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
