import React, { useState, useEffect, useMemo } from 'react';
import { useCart } from '../../context/CartContext';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';
import {
  Settings,
  Save,
  Download,
  RotateCcw,
  Database,
  CreditCard,
  QrCode,
  Building2,
  Banknote,
  ShieldCheck
} from 'lucide-react';

const DEFAULT_PAYOUT_SETTINGS = {
  upiEnabled: true,
  upiId: '',
  upiMerchantName: 'CreotexShop',
  gpayBusinessId: '',
  razorpayEnabled: false,
  razorpayMode: 'test',
  razorpayKeyId: '',
  cardEnabled: true,
  netbankingEnabled: true,
  codEnabled: true,
  codMaxAmount: 0,
  gatewayNote: ''
};

const normalizeSettingsDraft = (s) => ({
  ...(s || {}),
  paymentSettings: {
    ...DEFAULT_PAYOUT_SETTINGS,
    ...(s?.paymentSettings || {})
  }
});

export const AdminSettings = () => {
  const {
    storeSettings,
    updateStoreSettings,
    resetDemoData,
    products,
    orders,
    coupons,
    customers
  } = useCart();

  const { requestTwoStepDelete } = useAdminUnsaved();
  const [formData, setFormData] = useState(() => normalizeSettingsDraft(storeSettings));
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    setFormData(normalizeSettingsDraft(storeSettings));
  }, [storeSettings]);

  const savedSettingsJson = useMemo(() => JSON.stringify(normalizeSettingsDraft(storeSettings)), [storeSettings]);
  const isSettingsDirty = JSON.stringify(formData) !== savedSettingsJson;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handlePayoutChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      paymentSettings: {
        ...DEFAULT_PAYOUT_SETTINGS,
        ...(prev.paymentSettings || {}),
        [field]: value
      }
    }));
  };

  const handleSave = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const ps = formData.paymentSettings || DEFAULT_PAYOUT_SETTINGS;
    updateStoreSettings({
      ...formData,
      gstRate: parseFloat(formData.gstRate) || 18,
      freeShippingThreshold: parseFloat(formData.freeShippingThreshold) || 999,
      standardShippingCost: parseFloat(formData.standardShippingCost) || 79,
      paymentSettings: {
        ...DEFAULT_PAYOUT_SETTINGS,
        ...ps,
        upiId: String(ps.upiId || '').trim(),
        upiMerchantName: String(ps.upiMerchantName || 'CreotexShop').trim() || 'CreotexShop',
        gpayBusinessId: String(ps.gpayBusinessId || '').trim(),
        razorpayKeyId: String(ps.razorpayKeyId || '').trim(),
        codMaxAmount: Math.max(0, Number(ps.codMaxAmount) || 0),
        gatewayNote: String(ps.gatewayNote || '').trim()
      }
    });
    setSavedNotice('Global store & payout settings saved!');
    setTimeout(() => setSavedNotice(''), 3000);
    return true;
  };

  useAdminUnsavedGuard('global-settings', {
    isDirty: isSettingsDirty,
    title: 'Global Store Settings',
    onSave: handleSave,
    onDiscard: () => setFormData(normalizeSettingsDraft(storeSettings))
  });

  const handleExportJSON = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      storeSettings,
      products,
      orders,
      coupons,
      customers
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `creotex_store_backup_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="admin-page-content">
      <div className="admin-card" style={{ maxWidth: '880px' }}>
        <div className="admin-card-header">
          <div>
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={20} strokeWidth={2} style={{ color: 'var(--primary)' }} />
              Store Configuration &amp; Global Parameters
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Control tax calculation, shipping tier rules, announcement bar, and store backups
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ padding: '24px' }}>
          <div className="admin-form-grid">
            {/* Store Profile */}
            <div className="admin-form-group admin-form-full">
              <label className="admin-form-label">Store Brand Name</label>
              <input
                type="text"
                className="admin-form-input"
                name="storeName"
                value={formData.storeName}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group admin-form-full">
              <label className="admin-form-label">Store Tagline / Subtitle</label>
              <input
                type="text"
                className="admin-form-input"
                name="storeTagline"
                value={formData.storeTagline}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Admin Support Email</label>
              <input
                type="email"
                className="admin-form-input"
                name="contactEmail"
                value={formData.contactEmail}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Customer Support Hotline</label>
              <input
                type="text"
                className="admin-form-input"
                name="supportPhone"
                value={formData.supportPhone}
                onChange={handleChange}
              />
            </div>

            {/* Tax & Shipping */}
            <div className="admin-form-group">
              <label className="admin-form-label">GST Tax Rate (%)</label>
              <input
                type="number"
                min="0"
                max="30"
                className="admin-form-input"
                name="gstRate"
                value={formData.gstRate}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Free Shipping Threshold (₹)</label>
              <input
                type="number"
                min="0"
                className="admin-form-input"
                name="freeShippingThreshold"
                value={formData.freeShippingThreshold}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Standard Shipping Fee (₹)</label>
              <input
                type="number"
                min="0"
                className="admin-form-input"
                name="standardShippingCost"
                value={formData.standardShippingCost}
                onChange={handleChange}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Currency Symbol</label>
              <input
                type="text"
                className="admin-form-input"
                name="currencySymbol"
                value={formData.currencySymbol}
                onChange={handleChange}
              />
            </div>

            {/* Banner Announcement */}
            <div className="admin-form-group admin-form-full">
              <label className="admin-form-label">Storefront Announcement Banner Text</label>
              <input
                type="text"
                className="admin-form-input"
                name="announcementBanner"
                value={formData.announcementBanner}
                onChange={handleChange}
              />
            </div>

            {/* Maintenance Mode Toggle */}
            <div className="admin-form-group admin-form-full" style={{ marginTop: '8px' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.9rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  name="maintenanceMode"
                  checked={formData.maintenanceMode}
                  onChange={handleChange}
                />
                <strong>Enable Maintenance Mode</strong> (Restricts storefront checkouts)
              </label>
            </div>
          </div>

          <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {savedNotice ? (
              <span style={{ color: '#10B981', fontSize: '0.84rem', fontWeight: 700 }}>{savedNotice}</span>
            ) : <span />}
            <button type="submit" className="admin-action-pill-btn primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Save size={16} strokeWidth={2.2} />
              Save Store Settings
            </button>
          </div>
        </form>
      </div>

      {/* Payout & Payment Gateway Integrations (Inside Global Store Settings) */}
      <div className="admin-card" style={{ maxWidth: '880px', marginTop: '24px' }}>
        <div className="admin-card-header">
          <div>
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CreditCard size={20} strokeWidth={2} style={{ color: 'var(--primary)' }} />
              Payout &amp; Payment Gateway Integrations
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Configure Google Pay / UPI, Razorpay, Cards, NetBanking, and Cash on Delivery rules for Checkout
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} style={{ padding: '24px' }}>
          {/* 1. Payment Methods ON/OFF Toggles */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>
              Enabled Checkout Payout Methods
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
              {[
                { key: 'upiEnabled', label: 'UPI / Google Pay / QR', icon: QrCode, color: '#3B82F6' },
                { key: 'cardEnabled', label: 'Credit / Debit Cards', icon: CreditCard, color: '#10B981' },
                { key: 'netbankingEnabled', label: 'NetBanking (50+ Banks)', icon: Building2, color: '#8B5CF6' },
                { key: 'codEnabled', label: 'Cash on Delivery (COD)', icon: Banknote, color: '#F97316' }
              ].map((m) => {
                const Icon = m.icon;
                const active = formData.paymentSettings?.[m.key] !== false;
                return (
                  <label
                    key={m.key}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: `1.5px solid ${active ? 'rgba(249, 115, 22, 0.45)' : 'var(--border-color)'}`,
                      background: active ? 'rgba(249, 115, 22, 0.08)' : 'var(--bg-input)',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem', fontWeight: 700 }}>
                      <Icon size={15} color={m.color} />
                      <span>{m.label}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={(e) => handlePayoutChange(m.key, e.target.checked)}
                      style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                  </label>
                );
              })}
            </div>
          </div>

          {/* 2. Google Pay / UPI & Razorpay Integration Settings */}
          <div className="admin-form-grid">
            <div className="admin-form-group">
              <label className="admin-form-label">Merchant UPI ID / VPA (Google Pay / PhonePe)</label>
              <input
                type="text"
                className="admin-form-input"
                placeholder="e.g. creotex@okicici"
                value={formData.paymentSettings?.upiId || ''}
                onChange={(e) => handlePayoutChange('upiId', e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Merchant Payee Name (Shown in UPI App)</label>
              <input
                type="text"
                className="admin-form-input"
                placeholder="CreotexShop"
                value={formData.paymentSettings?.upiMerchantName || ''}
                onChange={(e) => handlePayoutChange('upiMerchantName', e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Google Pay Business / Merchant ID (Optional)</label>
              <input
                type="text"
                className="admin-form-input"
                placeholder="e.g. BCR2DN..."
                value={formData.paymentSettings?.gpayBusinessId || ''}
                onChange={(e) => handlePayoutChange('gpayBusinessId', e.target.value)}
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-form-label">Max COD Order Limit (₹, 0 = Unlimited)</label>
              <input
                type="number"
                min="0"
                className="admin-form-input"
                value={formData.paymentSettings?.codMaxAmount ?? 0}
                onChange={(e) => handlePayoutChange('codMaxAmount', Math.max(0, Number(e.target.value) || 0))}
              />
            </div>

            {/* Razorpay Gateway Block */}
            <div className="admin-form-group admin-form-full" style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.paymentSettings?.razorpayEnabled)}
                    onChange={(e) => handlePayoutChange('razorpayEnabled', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <ShieldCheck size={16} color="#3B82F6" />
                  <span>Enable Razorpay Payment Gateway Integration</span>
                </label>

                <select
                  className="admin-form-select"
                  style={{ width: 'auto', minWidth: '150px', padding: '6px 12px', fontSize: '0.8rem' }}
                  value={formData.paymentSettings?.razorpayMode || 'test'}
                  onChange={(e) => handlePayoutChange('razorpayMode', e.target.value)}
                >
                  <option value="test">Sandbox / Test Mode</option>
                  <option value="live">Live Production Mode</option>
                </select>
              </div>

              <div className="admin-form-grid" style={{ gap: '12px' }}>
                <div className="admin-form-group">
                  <label className="admin-form-label">Razorpay Key ID (Public)</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="rzp_test_... or rzp_live_..."
                    value={formData.paymentSettings?.razorpayKeyId || ''}
                    onChange={(e) => handlePayoutChange('razorpayKeyId', e.target.value)}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-form-label">Checkout Payout Note (Optional)</label>
                  <input
                    type="text"
                    className="admin-form-input"
                    placeholder="e.g. Instant verification for UPI & Cards"
                    value={formData.paymentSettings?.gatewayNote || ''}
                    onChange={(e) => handlePayoutChange('gatewayNote', e.target.value)}
                  />
                </div>
              </div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                Keep Razorpay Key Secret &amp; Webhook Secret strictly in backend <code>.env</code>; only public Key ID &amp; UPI VPA are stored here.
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {savedNotice ? (
              <span style={{ color: '#10B981', fontSize: '0.84rem', fontWeight: 700 }}>{savedNotice}</span>
            ) : <span />}
            <button type="submit" className="admin-action-pill-btn primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Save size={16} strokeWidth={2.2} />
              Save Payout Settings
            </button>
          </div>
        </form>
      </div>

      {/* Backup & System Operations */}
      <div className="admin-card" style={{ maxWidth: '880px', marginTop: '24px' }}>
        <div className="admin-card-header">
          <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Database size={20} strokeWidth={2} style={{ color: 'var(--primary)' }} />
            Data Backup &amp; Factory Reset
          </h2>
        </div>
        <div style={{ padding: '24px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <button className="admin-action-pill-btn" onClick={handleExportJSON} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Download size={16} strokeWidth={2} />
            Export Store Backup (JSON)
          </button>

          <button
            className="admin-action-pill-btn"
            style={{ color: '#EF4444', borderColor: 'rgba(239, 68, 68, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            onClick={() =>
              requestTwoStepDelete({
                title: 'Reset All Store Data',
                itemName: 'Factory Demo Defaults',
                description: 'Reset all store data, products, orders, and settings back to factory demo defaults.',
                warningText: 'Custom added products, orders, categories, and store configurations will be permanently overwritten!',
                confirmLabel: 'Confirm Factory Reset',
                onConfirm: () => resetDemoData()
              })
            }
          >
            <RotateCcw size={16} strokeWidth={2} />
            Reset to Factory Demo Data
          </button>
        </div>
      </div>
    </div>
  );
};
