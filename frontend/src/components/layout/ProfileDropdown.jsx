import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Sun,
  Moon,
  Trash2,
  ShoppingBag,
  Package,
  Truck,
  RefreshCw,
  Search,
  LogOut,
  Settings,
  ArrowLeft,
  ChevronRight
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../../data/productImages';
import { api } from '../../services/api';

export const ProfileDropdown = ({ isOpen, onClose }) => {
  const {
    currentUser,
    logout,
    updateProfile,
    theme,
    toggleTheme,
    wishlist,
    products,
    toggleWishlist,
    openQuickView,
    addItem,
    setAdminActiveTab,
    setCurrentView,
    openTrackOrderModal
  } = useCart();

  const isDark = theme === 'dark';

  const [activeView, setActiveView] = useState('menu'); // 'menu' | 'settings' | 'orders' | 'wishlist'
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    city: ''
  });
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [myOrders, setMyOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [trackOrderId, setTrackOrderId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  useEffect(() => {
    if (currentUser && isOpen) {
      setActiveView('menu');
      setProfileData({
        name: currentUser.name || '',
        phone: currentUser.phone || '',
        city: currentUser.city || ''
      });
      setErrorMessage('');
      setSuccessMessage('');
    }
  }, [currentUser, isOpen]);

  const fetchMyOrders = useCallback(async () => {
    if (!currentUser) return;
    setOrdersLoading(true);
    setOrdersError('');
    try {
      const res = await api.orders.getMyOrders();
      setMyOrders(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setOrdersError(err?.message || 'Unable to load orders.');
    } finally {
      setOrdersLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (isOpen && currentUser && activeView === 'orders') {
      fetchMyOrders();
    }
  }, [isOpen, currentUser, activeView, fetchMyOrders]);

  if (!isOpen || !currentUser) return null;

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setIsSaving(true);
    try {
      const res = await updateProfile(profileData);
      if (res?.success) {
        setActiveView('menu');
        setSuccessMessage('Profile updated!');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setErrorMessage(res?.message || 'Could not update profile.');
      }
    } catch (err) {
      setErrorMessage(err?.message || 'Could not update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleTrackOrder = async (e) => {
    e.preventDefault();
    const id = trackOrderId.trim();
    if (!id) return;
    setOrdersError('');
    setTrackedOrder(null);
    setOrdersLoading(true);
    try {
      const res = await api.orders.track(id).catch(() => api.orders.getById(id));
      if (res?.data) {
        setTrackedOrder(res.data);
      } else {
        setOrdersError('Order not found.');
      }
    } catch (err) {
      setOrdersError(err?.message || 'Order not found or unauthorized.');
    } finally {
      setOrdersLoading(false);
    }
  };

  const wishlistedProducts = (products || []).filter((p) => (wishlist || []).includes(p.id));
  const initials = currentUser.name ? currentUser.name.substring(0, 2).toUpperCase() : 'U';

  const subBg = isDark ? 'rgba(255, 255, 255, 0.04)' : '#F8FAFC';
  const inputBg = isDark ? 'rgba(10, 10, 14, 0.85)' : '#F4F4F5';
  const borderCol = isDark ? 'rgba(255, 255, 255, 0.1)' : 'var(--border-color)';

  const menuItemStyle = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '10px 12px',
    borderRadius: '11px',
    border: `1px solid ${borderCol}`,
    background: subBg,
    color: 'var(--text-primary)',
    fontSize: '0.86rem',
    fontWeight: '600',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'border-color 0.15s ease, background 0.15s ease'
  };

  const SubViewHeader = ({ title }) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingBottom: '10px',
        marginBottom: '12px',
        borderBottom: `1px solid ${borderCol}`
      }}
    >
      <button
        type="button"
        onClick={() => {
          setActiveView('menu');
          setErrorMessage('');
          setSuccessMessage('');
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          background: 'transparent',
          border: 'none',
          color: 'var(--text-secondary)',
          fontSize: '0.8rem',
          fontWeight: '700',
          cursor: 'pointer',
          padding: '2px 0'
        }}
      >
        <ArrowLeft size={15} />
        <span>Back</span>
      </button>
      <span style={{ fontSize: '0.84rem', fontWeight: '700', color: 'var(--primary)' }}>
        {title}
      </span>
    </div>
  );

  return (
    <div
      className="profile-dropdown-panel"
      role="dialog"
      aria-label="User profile menu"
    >
      {/* Top User Strip: Original Brand DP + Name + Email */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 12px',
          marginBottom: '12px',
          borderRadius: '12px',
          background: subBg,
          border: `1px solid ${borderCol}`
        }}
      >
        <div
          style={{
            position: 'relative',
            width: '44px',
            height: '44px',
            borderRadius: '50%',
            background: 'var(--accent-gradient)',
            color: '#FFFFFF',
            fontSize: '0.96rem',
            fontWeight: '800',
            letterSpacing: '0.02em',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            border: isDark ? '2px solid rgba(255, 255, 255, 0.16)' : '2px solid var(--primary-border)',
            boxShadow: '0 4px 14px var(--primary-glow)'
          }}
        >
          {initials}
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              bottom: '0px',
              right: '0px',
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: '#10B981',
              border: `2px solid ${isDark ? '#0E0E11' : '#FFFFFF'}`
            }}
          />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: '0.95rem',
              fontWeight: '800',
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {currentUser.name}
          </div>
          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              marginTop: '1px'
            }}
          >
            {currentUser.email}
          </div>
        </div>
      </div>

      {/* Feedback Messages */}
      {successMessage && (
        <div
          style={{
            background: isDark ? 'rgba(34, 197, 94, 0.14)' : '#F0FDF4',
            border: '1px solid rgba(34, 197, 94, 0.4)',
            color: isDark ? '#86EFAC' : '#16A34A',
            padding: '8px 10px',
            borderRadius: '9px',
            fontSize: '0.78rem',
            fontWeight: '600',
            marginBottom: '10px',
            textAlign: 'center'
          }}
        >
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div
          style={{
            background: isDark ? 'rgba(239, 68, 68, 0.14)' : '#FEF2F2',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            color: '#EF4444',
            padding: '8px 10px',
            borderRadius: '9px',
            fontSize: '0.78rem',
            fontWeight: '600',
            marginBottom: '10px',
            textAlign: 'center'
          }}
        >
          {errorMessage}
        </div>
      )}

      {/* MAIN PROFILE MENU */}
      {activeView === 'menu' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button
            type="button"
            className="profile-menu-item"
            onClick={() => setActiveView('orders')}
            style={menuItemStyle}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <span style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Package size={15} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                <span>My Orders</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '500', color: 'var(--text-muted)' }}>Track &amp; view order history</span>
              </span>
            </span>
            <ChevronRight size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          </button>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => setActiveView('wishlist')}
            style={menuItemStyle}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <span style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Heart size={15} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                <span>Wishlist</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '500', color: 'var(--text-muted)' }}>Saved filaments &amp; models</span>
              </span>
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              {wishlistedProducts.length > 0 && (
                <span
                  style={{
                    padding: '2px 7px',
                    borderRadius: '999px',
                    fontSize: '0.7rem',
                    fontWeight: '700',
                    background: 'var(--primary-soft)',
                    color: 'var(--primary)'
                  }}
                >
                  {wishlistedProducts.length}
                </span>
              )}
              <ChevronRight size={15} style={{ color: 'var(--text-muted)' }} />
            </span>
          </button>

          <button
            type="button"
            className="profile-menu-item"
            onClick={() => {
              setProfileData({
                name: currentUser.name || '',
                phone: currentUser.phone || '',
                city: currentUser.city || ''
              });
              setErrorMessage('');
              setSuccessMessage('');
              setActiveView('settings');
            }}
            style={menuItemStyle}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <span style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Settings size={15} />
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.25 }}>
                <span>Settings</span>
                <span style={{ fontSize: '0.7rem', fontWeight: '500', color: 'var(--text-muted)' }}>Update name, phone &amp; city</span>
              </span>
            </span>
            <ChevronRight size={15} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          </button>

          {/* Theme Toggle Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '9px 12px',
              borderRadius: '11px',
              background: subBg,
              border: `1px solid ${borderCol}`
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.86rem', fontWeight: '600', color: 'var(--text-primary)' }}>
              <span style={{
                width: '30px',
                height: '30px',
                borderRadius: '8px',
                background: 'var(--primary-soft)',
                color: 'var(--primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                {isDark ? <Moon size={15} /> : <Sun size={15} />}
              </span>
              <span>{isDark ? 'Dark Mode' : 'Light Mode'}</span>
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Dark and Light Mode"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 10px',
                borderRadius: '8px',
                border: isDark ? '1px solid var(--primary-border)' : '1px solid var(--border-color)',
                background: isDark ? 'var(--primary-soft)' : '#FFFFFF',
                color: isDark ? 'var(--primary-hover)' : '#18181B',
                fontSize: '0.74rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              {isDark ? <Sun size={12} /> : <Moon size={12} />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>
          </div>

          {currentUser.role === 'super_admin' && (
            <button
              type="button"
              className="profile-menu-item"
              onClick={() => {
                onClose();
                setAdminActiveTab('dashboard');
                setCurrentView('admin');
              }}
              style={{
                ...menuItemStyle,
                border: '1px solid var(--primary-border)',
                background: 'var(--primary-soft)',
                color: 'var(--primary)'
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <Settings size={16} />
                <span>Admin Panel</span>
              </span>
              <ChevronRight size={15} />
            </button>
          )}

          {/* Sign Out */}
          <div style={{ marginTop: '4px', paddingTop: '10px', borderTop: `1px solid ${borderCol}` }}>
            <button
              type="button"
              onClick={() => {
                onClose();
                logout();
              }}
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                background: isDark ? 'rgba(239, 68, 68, 0.12)' : '#FEF2F2',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#EF4444',
                padding: '9px 12px',
                borderRadius: '10px',
                fontSize: '0.84rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}

      {/* SETTINGS SUB-VIEW (Editable Name, Phone, City) */}
      {activeView === 'settings' && (
        <div>
          <SubViewHeader title="Profile Settings" />
          <form onSubmit={handleProfileSave}>
            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Full Name
              </label>
              <input
                type="text"
                required
                className="profile-dropdown-input"
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                style={{
                  width: '100%',
                  padding: '9px 11px',
                  background: inputBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '9px',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                Phone Number
              </label>
              <input
                type="tel"
                className="profile-dropdown-input"
                placeholder="+91 98765 43210"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                style={{
                  width: '100%',
                  padding: '9px 11px',
                  background: inputBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '9px',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px' }}>
                City
              </label>
              <input
                type="text"
                className="profile-dropdown-input"
                placeholder="City"
                value={profileData.city}
                onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                style={{
                  width: '100%',
                  padding: '9px 11px',
                  background: inputBg,
                  border: `1px solid ${borderCol}`,
                  borderRadius: '9px',
                  color: 'var(--text-primary)',
                  fontSize: '0.84rem',
                  outline: 'none',
                  boxSizing: 'border-box'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isSaving}
              style={{
                width: '100%',
                padding: '10px',
                border: 'none',
                borderRadius: '10px',
                color: '#FFFFFF',
                fontSize: '0.86rem',
                fontWeight: '700',
                cursor: isSaving ? 'not-allowed' : 'pointer',
                background: 'var(--accent-gradient)',
                boxShadow: '0 4px 12px var(--primary-glow)'
              }}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* ORDERS SUB-VIEW */}
      {activeView === 'orders' && (
        <div>
          <SubViewHeader title="My Orders" />
          <form onSubmit={handleTrackOrder} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '10px' }}>
            <input
              type="text"
              className="profile-dropdown-input"
              placeholder="Order ID (e.g. ORD-9482)"
              value={trackOrderId}
              onChange={(e) => setTrackOrderId(e.target.value)}
              style={{
                flex: '1 1 150px',
                minWidth: 0,
                padding: '7px 10px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                background: inputBg,
                color: 'var(--text-primary)',
                fontSize: '0.78rem',
                outline: 'none'
              }}
            />
            <button
              type="submit"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 10px',
                borderRadius: '8px',
                border: 'none',
                background: 'var(--primary)',
                color: 'var(--primary-btn-text, #FFFFFF)',
                fontSize: '0.76rem',
                fontWeight: '700',
                cursor: 'pointer'
              }}
            >
              <Search size={12} />
              <span>Track</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTrackedOrder(null);
                setTrackOrderId('');
                fetchMyOrders();
              }}
              title="Refresh orders"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '7px 8px',
                borderRadius: '8px',
                border: `1px solid ${borderCol}`,
                background: 'transparent',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <RefreshCw size={13} />
            </button>
          </form>

          {ordersError && (
            <div
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                background: 'rgba(239, 68, 68, 0.12)',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                color: '#EF4444',
                fontSize: '0.76rem',
                marginBottom: '8px'
              }}
            >
              {ordersError}
            </div>
          )}

          {ordersLoading ? (
            <div style={{ textAlign: 'center', padding: '18px', color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              Loading orders...
            </div>
          ) : (() => {
            const displayOrders = trackedOrder ? [trackedOrder] : myOrders;
            if (!displayOrders || displayOrders.length === 0) {
              return (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '18px 12px',
                    borderRadius: '10px',
                    background: subBg,
                    border: `1px dashed ${borderCol}`
                  }}
                >
                  <Package size={22} style={{ color: 'var(--primary)', marginBottom: '6px' }} />
                  <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                    No Orders Yet
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    Your orders &amp; AWB tracking appear here.
                  </div>
                </div>
              );
            }

            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                {displayOrders.map((ord) => {
                  const oid = ord.orderId || ord.id || ord._id;
                  const placed = ord.createdAt
                    ? new Date(ord.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                    : '';
                  return (
                    <div
                      key={oid}
                      style={{
                        padding: '10px',
                        borderRadius: '10px',
                        background: subBg,
                        border: `1px solid ${borderCol}`
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: '800', fontSize: '0.8rem', color: 'var(--primary)' }}>
                          #{oid}
                        </span>
                        <span
                          style={{
                            padding: '2px 7px',
                            borderRadius: '999px',
                            fontSize: '0.68rem',
                            fontWeight: '700',
                            background: ord.orderStatus === 'Delivered' ? 'rgba(34, 197, 94, 0.16)' : 'rgba(56, 189, 248, 0.16)',
                            color: ord.orderStatus === 'Delivered' ? '#16A34A' : '#0284C7'
                          }}
                        >
                          {ord.orderStatus || 'Processing'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
                        {Array.isArray(ord.items) ? ord.items.map((it) => `${it.name} ×${it.quantity}`).join(', ') : ''}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                        <span>
                          <strong style={{ color: 'var(--text-primary)' }}>₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}</strong> ({ord.paymentStatus || 'Pending'})
                        </span>
                        {placed && <span>{placed}</span>}
                      </div>
                      <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: `1px solid ${borderCol}`, fontSize: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: ord.trackingNumber ? '#10B981' : 'var(--text-muted)', fontWeight: '600', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <Truck size={12} style={{ flexShrink: 0 }} />
                          <span>{ord.trackingNumber ? `${ord.trackingCarrier ? `${ord.trackingCarrier}: ` : 'AWB: '}${ord.trackingNumber}` : 'Tracking pending'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            openTrackOrderModal(oid);
                          }}
                          style={{
                            padding: '2px 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--primary-border)',
                            background: 'var(--primary-soft)',
                            color: 'var(--primary)',
                            fontSize: '0.68rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                            flexShrink: 0
                          }}
                        >
                          Live Track →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* WISHLIST SUB-VIEW */}
      {activeView === 'wishlist' && (
        <div>
          <SubViewHeader title={`Wishlist (${wishlistedProducts.length})`} />
          {wishlistedProducts.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '18px 12px',
                borderRadius: '10px',
                background: subBg,
                border: `1px dashed ${borderCol}`
              }}
            >
              <Heart size={22} style={{ color: 'var(--primary)', marginBottom: '6px' }} />
              <div style={{ fontSize: '0.82rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                Your Wishlist is Empty
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Save items with the heart icon to find them here.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
              {wishlistedProducts.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: subBg,
                    border: `1px solid ${borderCol}`
                  }}
                >
                  <div
                    onClick={() => {
                      onClose();
                      openQuickView(item);
                    }}
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '7px',
                      overflow: 'hidden',
                      flexShrink: 0,
                      cursor: 'pointer',
                      background: isDark ? '#18181B' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <ProductImage type={item.image} className="product-svg-img" />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      onClick={() => {
                        onClose();
                        openQuickView(item);
                      }}
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: '700',
                        color: 'var(--text-primary)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        cursor: 'pointer'
                      }}
                    >
                      {item.name}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--primary)' }}>
                      ₹{Number(item.price || 0).toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      type="button"
                      onClick={() => addItem(item.id, 1)}
                      title="Add to Cart"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        padding: '5px 8px',
                        borderRadius: '7px',
                        border: 'none',
                        background: 'var(--primary)',
                        color: 'var(--primary-btn-text, #FFFFFF)',
                        fontSize: '0.72rem',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      <ShoppingBag size={12} />
                      <span>Add</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item.id)}
                      title="Remove from Wishlist"
                      aria-label={`Remove ${item.name} from wishlist`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '5px',
                        borderRadius: '7px',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        background: 'rgba(239, 68, 68, 0.1)',
                        color: '#EF4444',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProfileDropdown;
