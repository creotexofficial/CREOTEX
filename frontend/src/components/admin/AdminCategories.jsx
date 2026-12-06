import React, { useState } from 'react';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';
import {
  Layers,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Edit3,
  Trash2,
  ChevronUp,
  ChevronDown,
  Save,
  X,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  CircleDot,
  Disc,
  Package,
  Printer,
  Zap,
  Box,
  Cpu,
  Shield,
  Star,
  Wrench,
  Tag,
  LayoutGrid
} from 'lucide-react';
import { useCart } from '../../context/CartContext';

export const PRESET_ICONS = [
  { id: 'disc', label: 'Spool', icon: Disc },
  { id: 'package', label: 'Product', icon: Package },
  { id: 'printer', label: '3D Print', icon: Printer },
  { id: 'zap', label: 'Speed', icon: Zap },
  { id: 'box', label: 'Box', icon: Box },
  { id: 'cpu', label: 'Engineering', icon: Cpu },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'shield', label: 'Tough', icon: Shield },
  { id: 'star', label: 'Featured', icon: Star },
  { id: 'sparkles', label: 'Specialty', icon: Sparkles },
  { id: 'wrench', label: 'Tools', icon: Wrench },
  { id: 'tag', label: 'Offer', icon: Tag },
  { id: 'grid', label: 'Catalog', icon: LayoutGrid }
];

export const renderCategoryIcon = (iconKey, size = 16) => {
  const normalized = String(iconKey || '').toLowerCase();
  const matched = PRESET_ICONS.find(p => p.id === normalized);
  if (matched) {
    const IconComp = matched.icon;
    return <IconComp size={size} color="var(--primary)" />;
  }
  if (iconKey === '🧵' || normalized === 'spool') return <Disc size={size} color="var(--primary)" />;
  if (iconKey === '📦' || normalized === 'product') return <Package size={size} color="var(--primary)" />;
  if (iconKey === '🧊' || iconKey === '🖨️' || normalized === 'custom' || normalized === '3d-print') return <Printer size={size} color="var(--primary)" />;
  if (iconKey === '⚡' || normalized === 'speed') return <Zap size={size} color="var(--primary)" />;
  return <Layers size={size} color="var(--primary)" />;
};

export const AdminCategories = () => {
  const {
    navbarCategories,
    navbarSettings,
    addNavbarCategory,
    updateNavbarCategory,
    deleteNavbarCategory,
    toggleNavbarCategoryActive,
    updateNavbarSettings,
    reorderNavbarCategories,
    resetNavbarCategoriesDefaults,
    navigateToStorefront,
    setAdminActiveTab,
    showToast
  } = useCart();

  const { requestGuardedAction, requestTwoStepDelete } = useAdminUnsaved();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState(null);
  const [savedCategorySnapshot, setSavedCategorySnapshot] = useState('');
  const [categoryForm, setCategoryForm] = useState({
    id: '',
    name: '',
    icon: 'disc',
    badge: '',
    badgeType: 'hot',
    targetType: 'category',
    targetUrl: '#store-catalog',
    order: 1,
    active: true
  });

  const isNavPublished = navbarSettings?.enabled !== false;
  const categoriesList = [...(navbarCategories || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
  const activeCount = categoriesList.filter(c => c.active !== false).length;

  // Master Publish / Unpublish Toggle for Home Page
  const handleToggleMasterPublish = () => {
    const nextState = !isNavPublished;
    updateNavbarSettings({
      ...navbarSettings,
      enabled: nextState
    });
    if (nextState) {
      showToast('Navbar Categories are now PUBLISHED & Live on Home Page!', 'success');
    } else {
      showToast('Navbar Categories are now HIDDEN from Home Page.', 'info');
    }
  };

  // Open Add Category Modal
  const handleOpenAddModal = () => {
    const initialCat = {
      id: '',
      name: '',
      icon: 'disc',
      badge: '',
      badgeType: 'hot',
      targetType: 'category',
      targetUrl: '#store-catalog',
      order: categoriesList.length + 1,
      active: true
    };
    setEditingCatId(null);
    setCategoryForm(initialCat);
    setSavedCategorySnapshot(JSON.stringify(initialCat));
    setIsModalOpen(true);
  };

  // Open Edit Category Modal
  const handleOpenEditModal = (cat) => {
    const initialCat = {
      id: cat.id,
      name: cat.name || '',
      icon: cat.icon || 'disc',
      badge: cat.badge || '',
      badgeType: cat.badgeType || 'hot',
      targetType: cat.targetType || 'category',
      targetUrl: cat.targetUrl || '#store-catalog',
      order: cat.order || 1,
      active: cat.active !== false
    };
    setEditingCatId(cat.id);
    setCategoryForm(initialCat);
    setSavedCategorySnapshot(JSON.stringify(initialCat));
    setIsModalOpen(true);
  };

  // Save Category (Add or Update)
  const handleSaveCategory = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!categoryForm.name.trim()) {
      showToast('Please enter category name', 'error');
      return false;
    }

    if (editingCatId) {
      updateNavbarCategory(editingCatId, categoryForm);
      showToast(`Category "${categoryForm.name}" updated successfully!`, 'success');
    } else {
      addNavbarCategory(categoryForm);
      showToast(`Category "${categoryForm.name}" added successfully!`, 'success');
    }
    setSavedCategorySnapshot('');
    setIsModalOpen(false);
    return true;
  };

  useAdminUnsavedGuard('navbar-category-modal', {
    isDirty: Boolean(isModalOpen && savedCategorySnapshot && JSON.stringify(categoryForm) !== savedCategorySnapshot),
    title: editingCatId ? 'Edit Navbar Category' : 'Add Navbar Category',
    onSave: () => handleSaveCategory(),
    onDiscard: () => {
      setSavedCategorySnapshot('');
      setIsModalOpen(false);
    }
  });

  // Delete Category
  const handleDeleteCategory = (cat) => {
    requestTwoStepDelete({
      title: 'Delete Navbar Category',
      itemName: cat.name,
      description: `You are about to remove navbar category "${cat.name}".`,
      warningText: 'This navigation link will be removed from the storefront menu bar.',
      confirmLabel: 'Confirm Delete Category',
      onConfirm: () => {
        deleteNavbarCategory(cat.id);
        showToast(`Category "${cat.name}" removed`, 'info');
      }
    });
  };

  // Move Order Up
  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newList = [...categoriesList];
    const temp = newList[index - 1];
    newList[index - 1] = newList[index];
    newList[index] = temp;
    reorderNavbarCategories(newList);
  };

  // Move Order Down
  const handleMoveDown = (index) => {
    if (index === categoriesList.length - 1) return;
    const newList = [...categoriesList];
    const temp = newList[index + 1];
    newList[index + 1] = newList[index];
    newList[index] = temp;
    reorderNavbarCategories(newList);
  };

  return (
    <div className="admin-page-content" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* 1. TOP HEADER & ACTION BAR */}
      <div
        className="admin-card"
        style={{
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={20} style={{ color: 'var(--primary)' }} />
              <span>Navbar Categories Manager</span>
            </h2>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '700',
                padding: '3px 10px',
                borderRadius: '12px',
                background: isNavPublished ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                color: isNavPublished ? '#22C55E' : '#EF4444',
                border: `1px solid ${isNavPublished ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
              }}
            >
              {isNavPublished ? `Live (${activeCount} Active)` : 'Hidden on Home'}
            </span>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
            Manage category strip items, icons, badges, order, and storefront visibility.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Master Home Page Publish / Hide Toggle */}
          <button
            type="button"
            onClick={handleToggleMasterPublish}
            style={{
              background: isNavPublished ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
              color: isNavPublished ? '#22C55E' : '#EF4444',
              border: `1.5px solid ${isNavPublished ? '#22C55E' : '#EF4444'}`,
              borderRadius: '8px',
              padding: '8px 16px',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              transition: 'all 0.2s'
            }}
            title={isNavPublished ? 'Click to hide navbar from Home Page' : 'Click to publish navbar on Home Page'}
          >
            {isNavPublished ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{isNavPublished ? 'Published on Home' : 'Unpublished (Hidden)'}</span>
          </button>

          {/* Add Category Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="admin-action-pill-btn primary"
            style={{
              padding: '8px 18px',
              fontSize: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={15} />
            <span>Add Category</span>
          </button>

          {/* Reset Defaults */}
          <button
            type="button"
            onClick={() =>
              requestTwoStepDelete({
                title: 'Reset Navbar Categories',
                itemName: 'All Storefront Navbar Categories',
                description: 'Reset all navbar categories back to factory defaults.',
                warningText: 'Any custom navbar links, ordering, or icons will be replaced by the factory defaults.',
                confirmLabel: 'Confirm Reset Categories',
                onConfirm: () => {
                  resetNavbarCategoriesDefaults();
                  showToast('Navbar categories reset to defaults', 'info');
                }
              })
            }
            className="admin-action-pill-btn"
            style={{
              padding: '8px 14px',
              fontSize: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
            title="Reset to factory default categories"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          {/* View Storefront */}
          <button
            type="button"
            onClick={navigateToStorefront}
            className="admin-action-pill-btn"
            style={{
              padding: '8px 14px',
              fontSize: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
            title="Preview changes on Storefront"
          >
            <ExternalLink size={14} />
            <span>View Store</span>
          </button>
        </div>
      </div>

      {/* 3D Filament Subcategories & Colors Hub Shortcut Banner */}
      <div
        className="admin-card"
        style={{
          background: 'linear-gradient(135deg, rgba(0, 102, 204, 0.08), rgba(234, 88, 12, 0.08))',
          border: '1.5px solid rgba(0, 102, 204, 0.25)',
          borderRadius: '14px',
          padding: '16px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '10px',
            background: 'rgba(0, 102, 204, 0.15)',
            color: '#0066CC',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <CircleDot size={22} />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)' }}>
              Looking to customize 3D Filament Subcategories &amp; Color Swatches?
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Edit Hyper PLA, PLA+, PETG, upload dedicated spool photos for every color, and set engineering profiles.
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAdminActiveTab('filaments')}
          className="admin-action-pill-btn primary"
          style={{ fontSize: '12px', padding: '8px 18px', borderRadius: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
        >
          <span>Open Filaments &amp; Colors Hub</span>
          <ExternalLink size={13} />
        </button>
      </div>

      {/* 2. LIVE STOREFRONT NAVIGATION STRIP PREVIEW */}
      <div className="admin-card" style={{ padding: '18px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Eye size={16} style={{ color: 'var(--primary)' }} />
              <span>Live Storefront Navigation Strip Preview</span>
            </h3>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              Real-time visualization of how the categories strip appears on customer storefront
            </span>
          </div>
          <span
            style={{
              fontSize: '11px',
              fontWeight: '700',
              padding: '2px 8px',
              borderRadius: '6px',
              background: isNavPublished ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)',
              color: isNavPublished ? '#22C55E' : '#EF4444'
            }}
          >
            {isNavPublished ? 'Synchronized' : 'Strip Hidden on Home'}
          </span>
        </div>

        <div
          style={{
            background: 'var(--bg-surface)',
            padding: '12px 18px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            overflowX: 'auto',
            opacity: isNavPublished ? 1 : 0.65
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap', minWidth: '600px' }}>
            {categoriesList.filter(c => c.active !== false).map(cat => (
              <div
                key={cat.id}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: cat.id === 'all' ? 'var(--primary)' : 'var(--text-secondary)',
                  borderBottom: cat.id === 'all' ? '2px solid var(--primary)' : '2px solid transparent',
                  cursor: 'default',
                  whiteSpace: 'nowrap',
                  borderRadius: '6px 6px 0 0'
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {renderCategoryIcon(cat.icon, 14)}
                  <span>{String(cat.name || '').replace(/[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA70}-\u{1FAFF}]/gu, '').trim()}</span>
                </span>
                {cat.badge && (
                  <span className={`nav-badge-${cat.badgeType || 'hot'}`}>
                    {cat.badge}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. CATEGORY ITEMS MANAGEMENT LIST */}
      <div className="admin-card" style={{ padding: '18px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>
              Configured Category Items ({categoriesList.length})
            </h3>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Reorder positions, customize vector icons & titles, configure badges, and toggle visibility
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenAddModal}
            className="admin-action-pill-btn primary"
            style={{
              padding: '6px 14px',
              fontSize: '12px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Plus size={14} />
            <span>Add Category</span>
          </button>
        </div>

        <div className="admin-table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="admin-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1.5px solid var(--border-color)', textAlign: 'left' }}>
                <th style={{ width: '85px', textAlign: 'center', padding: '10px 8px', fontSize: '12px' }}>Order</th>
                <th style={{ padding: '10px 12px', fontSize: '12px' }}>Category &amp; Icon</th>
                <th style={{ padding: '10px 12px', fontSize: '12px' }}>Slug ID</th>
                <th style={{ padding: '10px 12px', fontSize: '12px' }}>Badge</th>
                <th style={{ padding: '10px 12px', fontSize: '12px' }}>Target</th>
                <th style={{ textAlign: 'center', padding: '10px 12px', fontSize: '12px' }}>Status</th>
                <th style={{ textAlign: 'right', padding: '10px 12px', fontSize: '12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categoriesList.map((cat, idx) => {
                const isPublished = cat.active !== false;
                return (
                  <tr
                    key={cat.id}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      opacity: isPublished ? 1 : 0.6
                    }}
                  >
                    {/* Order Up/Down */}
                    <td style={{ textAlign: 'center', padding: '10px 8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                        <span style={{ fontWeight: '800', fontSize: '11px', color: 'var(--text-secondary)', minWidth: '22px', textAlign: 'right' }}>
                          #{idx + 1}
                        </span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveUp(idx)}
                            style={{
                              background: 'var(--bg-secondary)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              borderRadius: '3px',
                              padding: '2px 4px',
                              cursor: idx === 0 ? 'not-allowed' : 'pointer',
                              opacity: idx === 0 ? 0.3 : 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            title="Move Up"
                          >
                            <ChevronUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === categoriesList.length - 1}
                            onClick={() => handleMoveDown(idx)}
                            style={{
                              background: 'var(--bg-secondary)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--text-primary)',
                              borderRadius: '3px',
                              padding: '2px 4px',
                              cursor: idx === categoriesList.length - 1 ? 'not-allowed' : 'pointer',
                              opacity: idx === categoriesList.length - 1 ? 0.3 : 1,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                            title="Move Down"
                          >
                            <ChevronDown size={12} />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Name & Icon */}
                    <td style={{ padding: '10px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: 'var(--bg-secondary)',
                            padding: '6px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            lineHeight: 1
                          }}
                        >
                          {renderCategoryIcon(cat.icon)}
                        </span>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '13px', display: 'block' }}>
                            {cat.name}
                          </strong>
                          {cat.id === 'all' && (
                            <span style={{ fontSize: '10px', color: 'var(--primary)', fontWeight: '700' }}>
                              Primary Default Tab
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Slug ID */}
                    <td style={{ padding: '10px 12px' }}>
                      <code
                        style={{
                          background: 'var(--bg-secondary)',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '12px',
                          color: 'var(--primary)',
                          fontFamily: 'JetBrains Mono, monospace'
                        }}
                      >
                        {cat.id}
                      </code>
                    </td>

                    {/* Badge */}
                    <td style={{ padding: '10px 12px' }}>
                      {cat.badge ? (
                        <span className={`nav-badge-${cat.badgeType || 'hot'}`} style={{ display: 'inline-block' }}>
                          {cat.badge}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>—</span>
                      )}
                    </td>

                    {/* Action Target */}
                    <td style={{ padding: '10px 12px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {cat.targetType === 'link'
                          ? `Anchor: ${cat.targetUrl || '#store-catalog'}`
                          : `Catalog Filter: ${cat.id}`}
                      </span>
                    </td>

                    {/* Publication Status Toggle */}
                    <td style={{ textAlign: 'center', padding: '10px 12px' }}>
                      <button
                        type="button"
                        onClick={() => toggleNavbarCategoryActive(cat.id)}
                        style={{
                          background: isPublished ? 'rgba(34, 197, 94, 0.12)' : 'rgba(100, 116, 139, 0.15)',
                          color: isPublished ? '#22C55E' : '#64748B',
                          border: `1.5px solid ${isPublished ? '#22C55E' : '#64748B'}`,
                          borderRadius: '6px',
                          padding: '4px 10px',
                          fontSize: '11px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          transition: 'all 0.2s'
                        }}
                        title={isPublished ? 'Click to Hide from navbar' : 'Click to Publish on navbar'}
                      >
                        {isPublished ? <CheckCircle2 size={12} /> : <EyeOff size={12} />}
                        <span>{isPublished ? 'Published' : 'Hidden'}</span>
                      </button>
                    </td>

                    {/* Actions: Edit & Delete */}
                    <td style={{ textAlign: 'right', padding: '10px 12px' }}>
                      <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', alignItems: 'center' }}>
                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(cat)}
                          className="btn-table-icon"
                          style={{ color: '#0284C7' }}
                          title="Edit Category"
                        >
                          <Edit3 size={14} />
                        </button>

                        {/* Delete Button */}
                        {cat.id !== 'all' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="btn-table-icon danger"
                            title="Delete Category"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. MODAL: ADD / EDIT NAVBAR CATEGORY */}
      {isModalOpen && (
        <div className="admin-modal-overlay" onClick={() => requestGuardedAction(() => setIsModalOpen(false), 'navbar-category-modal')}>
          <div className="admin-modal-box" style={{ maxWidth: '520px' }} onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Layers size={18} style={{ color: 'var(--primary)' }} />
                <span>{editingCatId ? 'Edit Navbar Category' : 'Add New Navbar Category'}</span>
              </h3>
              <button
                type="button"
                className="btn-table-icon"
                onClick={() => requestGuardedAction(() => setIsModalOpen(false), 'navbar-category-modal')}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveCategory}>
              <div className="admin-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {/* Category Display Name */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Category Display Name *</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    required
                    value={categoryForm.name}
                    onChange={e => {
                      const name = e.target.value;
                      setCategoryForm(prev => ({
                        ...prev,
                        name,
                        id: editingCatId ? prev.id : name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                      }));
                    }}
                    placeholder="e.g. 3D Filaments, Microcontrollers, Wheels"
                  />
                </div>

                {/* Category Slug / ID */}
                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Category Slug / ID *</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      required
                      disabled={editingCatId === 'all'}
                      value={categoryForm.id}
                      onChange={e => setCategoryForm({ ...categoryForm, id: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '-') })}
                      placeholder="e.g. filaments, motors"
                      style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Order Position</label>
                    <input
                      type="number"
                      min="1"
                      className="admin-form-input"
                      value={categoryForm.order}
                      onChange={e => setCategoryForm({ ...categoryForm, order: parseInt(e.target.value, 10) || 1 })}
                    />
                  </div>
                </div>

                {/* Professional Icon Selection */}
                <div className="admin-form-group">
                  <label className="admin-form-label">Category Storefront Vector Icon *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '40px',
                      height: '40px',
                      borderRadius: '8px',
                      background: 'var(--bg-secondary)',
                      border: '1.5px solid var(--primary)'
                    }}>
                      {renderCategoryIcon(categoryForm.icon, 20)}
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--text-primary)', fontWeight: '600' }}>
                      Selected: <code style={{ color: 'var(--primary)' }}>{categoryForm.icon || 'disc'}</code>
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {PRESET_ICONS.map(item => {
                      const IconComp = item.icon;
                      const isSelected = String(categoryForm.icon).toLowerCase() === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setCategoryForm({ ...categoryForm, icon: item.id })}
                          style={{
                            background: isSelected ? 'var(--primary)' : 'var(--bg-secondary)',
                            color: isSelected ? '#fff' : 'var(--text-primary)',
                            border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                            borderRadius: '6px',
                            padding: '6px 10px',
                            fontSize: '12px',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontWeight: isSelected ? '700' : '500'
                          }}
                        >
                          <IconComp size={14} color={isSelected ? '#fff' : 'var(--primary)'} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Badge Pill & Style */}
                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Badge Text (Optional)</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={categoryForm.badge}
                      onChange={e => setCategoryForm({ ...categoryForm, badge: e.target.value.toUpperCase() })}
                      placeholder="e.g. HOT, NEW, PRO, SALE"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Badge Color Scheme</label>
                    <select
                      className="admin-form-select"
                      value={categoryForm.badgeType}
                      onChange={e => setCategoryForm({ ...categoryForm, badgeType: e.target.value })}
                    >
                      <option value="hot">Red (HOT)</option>
                      <option value="pro">Amber (PRO)</option>
                      <option value="new">Green (NEW)</option>
                      <option value="deal">Purple (SALE)</option>
                    </select>
                  </div>
                </div>

                {/* Target Type & Target URL */}
                <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="admin-form-group">
                    <label className="admin-form-label">Action Target Type</label>
                    <select
                      className="admin-form-select"
                      value={categoryForm.targetType}
                      onChange={e => setCategoryForm({ ...categoryForm, targetType: e.target.value })}
                    >
                      <option value="category">Filter Store Catalog</option>
                      <option value="link">Scroll to Section Anchor (#)</option>
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-form-label">Target URL / Anchor</label>
                    <input
                      type="text"
                      className="admin-form-input"
                      value={categoryForm.targetUrl}
                      onChange={e => setCategoryForm({ ...categoryForm, targetUrl: e.target.value })}
                      placeholder="#store-catalog or #robot-builder"
                    />
                  </div>
                </div>

                {/* Active Checkbox */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                  <input
                    type="checkbox"
                    id="cat-active-check"
                    checked={categoryForm.active}
                    onChange={e => setCategoryForm({ ...categoryForm, active: e.target.checked })}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                  />
                  <label htmlFor="cat-active-check" style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', cursor: 'pointer' }}>
                    Publish this category on the Storefront Navbar
                  </label>
                </div>
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-action-pill-btn"
                  onClick={() => requestGuardedAction(() => setIsModalOpen(false), 'navbar-category-modal')}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-action-pill-btn primary"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {editingCatId ? (
                    <>
                      <Save size={14} />
                      <span>Save Changes</span>
                    </>
                  ) : (
                    <>
                      <Plus size={14} />
                      <span>Add Category</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
