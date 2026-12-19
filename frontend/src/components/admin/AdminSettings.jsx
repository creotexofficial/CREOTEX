import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useCart } from '../../context/CartContext';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';
import { api } from '../../services/api';
import {
  STOREFRONT_THEME_PRESETS,
  DEFAULT_STOREFRONT_ACCENT,
  applyStorefrontAccentTheme
} from '../../data/themePresets';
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
  ShieldCheck,
  Activity,
  RefreshCw,
  Copy,
  Check,
  Server,
  Clock,
  Wifi,
  Palette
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

const DEFAULT_KEEP_ALIVE_SETTINGS = {
  browserAutoPing: true,
  pingIntervalMinutes: 10,
  wakeupOnAuthOpen: true,
  publicHealthUrl: 'https://creotex-backend-ogvh.onrender.com/api/health',
  externalMonitorNote: ''
};

const normalizeSettingsDraft = (s) => ({
  ...(s || {}),
  storefrontAccentTheme: s?.storefrontAccentTheme || DEFAULT_STOREFRONT_ACCENT,
  paymentSettings: {
    ...DEFAULT_PAYOUT_SETTINGS,
    ...(s?.paymentSettings || {})
  },
  keepAliveSettings: {
    ...DEFAULT_KEEP_ALIVE_SETTINGS,
    ...(s?.keepAliveSettings || {})
  }
});

const formatUptimeDisplay = (uptimeSeconds, rawUptime) => {
  const secs = Number(uptimeSeconds);
  if (!Number.isFinite(secs) || secs <= 0) {
    return rawUptime || '—';
  }
  const hrs = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${remSecs}s`;
  return `${remSecs}s`;
};

const loadPingHistory = () => {
  try {
    if (typeof sessionStorage === 'undefined') return [];
    const parsed = JSON.parse(sessionStorage.getItem('creotex_health_ping_log') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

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
  const [copiedHealthUrl, setCopiedHealthUrl] = useState(false);
  const [pingHistory, setPingHistory] = useState(() => loadPingHistory());
  const [healthState, setHealthState] = useState({
    status: 'checking',
    latencyMs: null,
    uptime: '',
    uptimeSeconds: 0,
    database: '',
    dbState: '',
    memoryRssMb: null,
    env: '',
    checkedAt: '',
    error: ''
  });

  useEffect(() => {
    setFormData(normalizeSettingsDraft(storeSettings));
  }, [storeSettings]);

  const runHealthPing = useCallback(async (source = 'manual') => {
    setHealthState(prev => ({ ...prev, status: 'checking', error: '' }));
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const res = await api.healthCheck();
      const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start));
      const nowIso = new Date().toISOString();
      const uptimeSeconds = res?.uptimeSeconds ?? parseInt(String(res?.uptime || '').replace(/\D+/g, ''), 10);
      setHealthState({
        status: 'online',
        latencyMs,
        uptime: res?.uptime || '',
        uptimeSeconds: Number.isFinite(uptimeSeconds) ? uptimeSeconds : 0,
        database: res?.database || 'Unknown',
        dbState: res?.dbState || (res?.dbConnected ? 'Connected' : ''),
        memoryRssMb: res?.memoryRssMb ?? null,
        env: res?.env || 'production',
        checkedAt: nowIso,
        error: ''
      });
      const entry = {
        id: `${Date.now()}-${source}`,
        timestamp: nowIso,
        source,
        ok: true,
        latencyMs,
        uptime: res?.uptime || '',
        dbState: res?.dbState || res?.database || ''
      };
      setPingHistory(prev => {
        const next = [entry, ...prev].slice(0, 10);
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('creotex_health_ping_log', JSON.stringify(next));
          }
        } catch {}
        return next;
      });
    } catch (err) {
      const latencyMs = Math.max(1, Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start));
      const nowIso = new Date().toISOString();
      setHealthState(prev => ({
        ...prev,
        status: 'offline',
        latencyMs,
        checkedAt: nowIso,
        error: err?.message || 'Unable to reach /api/health'
      }));
      const entry = {
        id: `${Date.now()}-${source}`,
        timestamp: nowIso,
        source,
        ok: false,
        latencyMs,
        error: err?.message || 'Health ping failed'
      };
      setPingHistory(prev => {
        const next = [entry, ...prev].slice(0, 10);
        try {
          if (typeof sessionStorage !== 'undefined') {
            sessionStorage.setItem('creotex_health_ping_log', JSON.stringify(next));
          }
        } catch {}
        return next;
      });
    }
  }, []);

  useEffect(() => {
    runHealthPing('initial');
    const handleAutoPingEvent = (ev) => {
      const entry = ev?.detail;
      if (!entry) return;
      setPingHistory(prev => [entry, ...prev.filter(item => item.id !== entry.id)].slice(0, 10));
      setHealthState(prev => ({
        ...prev,
        status: entry.ok ? 'online' : 'offline',
        latencyMs: entry.latencyMs ?? prev.latencyMs,
        uptime: entry.uptime || prev.uptime,
        dbState: entry.dbState || prev.dbState,
        checkedAt: entry.timestamp || new Date().toISOString(),
        error: entry.ok ? '' : (entry.error || prev.error)
      }));
    };
    window.addEventListener('creotex:health-ping', handleAutoPingEvent);
    return () => window.removeEventListener('creotex:health-ping', handleAutoPingEvent);
  }, [runHealthPing]);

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

  const handleKeepAliveChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      keepAliveSettings: {
        ...DEFAULT_KEEP_ALIVE_SETTINGS,
        ...(prev.keepAliveSettings || {}),
        [field]: value
      }
    }));
  };

  const handleSelectAccentTheme = (themeId) => {
    const applied = applyStorefrontAccentTheme(themeId);
    setFormData(prev => ({ ...prev, storefrontAccentTheme: applied.id }));
    updateStoreSettings({ storefrontAccentTheme: applied.id });
    setSavedNotice(`Theme switched to "${applied.name}" & saved!`);
    setTimeout(() => setSavedNotice(''), 3000);
  };

  const handleCopyHealthUrl = async () => {
    const targetUrl = String(
      formData.keepAliveSettings?.publicHealthUrl || api.getProductionHealthUrl()
    ).trim();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(targetUrl);
      }
      setCopiedHealthUrl(true);
      setTimeout(() => setCopiedHealthUrl(false), 2200);
    } catch {}
  };

  const handleSave = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const ps = formData.paymentSettings || DEFAULT_PAYOUT_SETTINGS;
    const ka = formData.keepAliveSettings || DEFAULT_KEEP_ALIVE_SETTINGS;
    const saved = await updateStoreSettings({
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
      },
      keepAliveSettings: {
        ...DEFAULT_KEEP_ALIVE_SETTINGS,
        ...ka,
        browserAutoPing: ka.browserAutoPing !== false,
        wakeupOnAuthOpen: ka.wakeupOnAuthOpen !== false,
        pingIntervalMinutes: Math.min(14, Math.max(1, Number(ka.pingIntervalMinutes) || 10)),
        publicHealthUrl: String(ka.publicHealthUrl || api.getProductionHealthUrl()).trim() || api.getProductionHealthUrl(),
        externalMonitorNote: String(ka.externalMonitorNote || '').trim()
      }
    });
    if (saved) {
      setSavedNotice('Global store, payout & keep-alive settings saved!');
      setTimeout(() => setSavedNotice(''), 3000);
    }
    return saved !== false;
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
      {/* Website Theme & 4 Safe Colors Selector (Crimson Carbon Layout) */}
      <div className="admin-card" style={{ maxWidth: '880px' }}>
        <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Palette size={20} strokeWidth={2} style={{ color: 'var(--primary)' }} />
              Website Theme &amp; 4 Safe Color Presets
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Crimson Carbon Racing layout with primary Red + 4 high-contrast Safe Colors (including Orange)
            </div>
          </div>
          {savedNotice && (
            <span style={{ color: '#10B981', fontSize: '0.82rem', fontWeight: 700 }}>{savedNotice}</span>
          )}
        </div>

        <div style={{ padding: '20px 24px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            {STOREFRONT_THEME_PRESETS.map((preset) => {
              const activeId = formData.storefrontAccentTheme || DEFAULT_STOREFRONT_ACCENT;
              const isSelected = activeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectAccentTheme(preset.id)}
                  style={{
                    textAlign: 'left',
                    padding: '12px',
                    borderRadius: '12px',
                    border: isSelected ? `2px solid ${preset.primary}` : '1px solid var(--border-color)',
                    background: isSelected ? preset.primarySoft : 'var(--bg-input)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    transition: 'all 0.2s ease',
                    boxShadow: isSelected ? `0 6px 18px ${preset.primaryGlow}` : 'none'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '8px',
                        background: preset.gradient,
                        border: '1.5px solid rgba(255,255,255,0.35)',
                        boxShadow: `0 2px 10px ${preset.primaryGlow}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: preset.buttonText
                      }}
                    >
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        background: isSelected ? preset.primary : 'var(--bg-card)',
                        color: isSelected ? preset.buttonText : 'var(--text-muted)',
                        border: `1px solid ${isSelected ? preset.primary : 'var(--border-color)'}`
                      }}
                    >
                      {preset.badge}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                      {preset.name}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px', lineHeight: 1.35 }}>
                      {preset.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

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

      {/* Backend Health & Keep-Alive Monitor */}
      <div className="admin-card" style={{ maxWidth: '880px', marginTop: '24px' }}>
        <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <h2 className="admin-card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Activity size={20} strokeWidth={2} style={{ color: 'var(--primary)' }} />
              Backend Health &amp; Keep-Alive Monitor
            </h2>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '2px' }}>
              Monitor live API health (`/api/health`), check cold-start latency, and prevent Render 15-minute idle sleep
            </div>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 12px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              background:
                healthState.status === 'online'
                  ? 'rgba(16, 185, 129, 0.14)'
                  : healthState.status === 'offline'
                    ? 'rgba(239, 68, 68, 0.14)'
                    : 'rgba(245, 158, 11, 0.14)',
              color:
                healthState.status === 'online'
                  ? '#10B981'
                  : healthState.status === 'offline'
                    ? '#EF4444'
                    : '#F59E0B',
              border: `1px solid ${
                healthState.status === 'online'
                  ? 'rgba(16, 185, 129, 0.35)'
                  : healthState.status === 'offline'
                    ? 'rgba(239, 68, 68, 0.35)'
                    : 'rgba(245, 158, 11, 0.35)'
              }`
            }}
          >
            <span
              style={{
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                background:
                  healthState.status === 'online'
                    ? '#10B981'
                    : healthState.status === 'offline'
                      ? '#EF4444'
                      : '#F59E0B'
              }}
            />
            {healthState.status === 'online'
              ? 'ONLINE'
              : healthState.status === 'offline'
                ? 'OFFLINE / SLEEPING'
                : 'CHECKING...'}
          </span>
        </div>

        <div style={{ padding: '24px' }}>
          {/* Live Telemetry Summary Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px', marginBottom: '18px' }}>
            <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Wifi size={13} color="#10B981" /> Response Latency
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '4px' }}>
                {healthState.latencyMs !== null ? `${healthState.latencyMs} ms` : '—'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {healthState.latencyMs !== null && healthState.latencyMs >= 3000
                  ? 'Cold start wake-up detected'
                  : healthState.status === 'online'
                    ? 'Server warm & responsive'
                    : 'Waiting for probe'}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Server size={13} color="#3B82F6" /> Server Uptime
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '4px' }}>
                {formatUptimeDisplay(healthState.uptimeSeconds, healthState.uptime)}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {healthState.memoryRssMb ? `RSS: ${healthState.memoryRssMb} MB • ${healthState.env}` : `Env: ${healthState.env || '—'}`}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Database size={13} color="#F97316" /> MongoDB Status
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '4px' }}>
                {healthState.dbState || healthState.database || '—'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                {healthState.database || 'Atlas cluster'}
              </div>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={13} color="#8B5CF6" /> Last Health Check
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, marginTop: '4px' }}>
                {healthState.checkedAt ? new Date(healthState.checkedAt).toLocaleTimeString() : '—'}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                Active API: {api.getApiBaseUrl()}
              </div>
            </div>
          </div>

          {healthState.error && (
            <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '10px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.35)', color: '#EF4444', fontSize: '0.82rem', fontWeight: 600 }}>
              {healthState.error}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
            <button
              type="button"
              className="admin-action-pill-btn primary"
              onClick={() => runHealthPing('manual')}
              disabled={healthState.status === 'checking'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={15} strokeWidth={2.2} />
              {healthState.status === 'checking' ? 'Pinging Backend...' : 'Ping Health Now'}
            </button>

            <button
              type="button"
              className="admin-action-pill-btn"
              onClick={handleCopyHealthUrl}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {copiedHealthUrl ? <Check size={15} color="#10B981" /> : <Copy size={15} />}
              {copiedHealthUrl ? 'Health URL Copied!' : 'Copy Live Health URL'}
            </button>
          </div>

          {/* Keep-Alive Settings Form */}
          <form onSubmit={handleSave}>
            <div className="admin-form-grid">
              <div className="admin-form-group admin-form-full" style={{ padding: '14px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.keepAliveSettings?.browserAutoPing !== false}
                    onChange={(e) => handleKeepAliveChange('browserAutoPing', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span>Enable Admin Browser Auto-Ping (keeps Render awake while Admin Panel is open)</span>
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', fontSize: '0.88rem', fontWeight: 700, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={formData.keepAliveSettings?.wakeupOnAuthOpen !== false}
                    onChange={(e) => handleKeepAliveChange('wakeupOnAuthOpen', e.target.checked)}
                    style={{ width: '16px', height: '16px' }}
                  />
                  <span>Pre-warm backend when Customer Login / Signup modal opens</span>
                </label>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">Auto-Ping Interval (Render sleeps after 15m)</label>
                <select
                  className="admin-form-select"
                  value={formData.keepAliveSettings?.pingIntervalMinutes ?? 10}
                  onChange={(e) => handleKeepAliveChange('pingIntervalMinutes', Number(e.target.value) || 10)}
                >
                  <option value={5}>Every 5 minutes</option>
                  <option value={8}>Every 8 minutes</option>
                  <option value={10}>Every 10 minutes (Recommended)</option>
                  <option value={12}>Every 12 minutes</option>
                  <option value={14}>Every 14 minutes</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label className="admin-form-label">External Monitor Note (Optional)</label>
                <input
                  type="text"
                  className="admin-form-input"
                  placeholder="e.g. UptimeRobot 5-min monitor active"
                  value={formData.keepAliveSettings?.externalMonitorNote || ''}
                  onChange={(e) => handleKeepAliveChange('externalMonitorNote', e.target.value)}
                />
              </div>

              <div className="admin-form-group admin-form-full">
                <label className="admin-form-label">Public Health Endpoint URL (For UptimeRobot / cron-job.org)</label>
                <input
                  type="url"
                  className="admin-form-input"
                  placeholder="https://creotex-backend-ogvh.onrender.com/api/health"
                  value={formData.keepAliveSettings?.publicHealthUrl || ''}
                  onChange={(e) => handleKeepAliveChange('publicHealthUrl', e.target.value)}
                />
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Browser Auto-Ping works while Admin is open. For 24×7 wakefulness when all tabs are closed, copy this URL into a free HTTP monitor (UptimeRobot or cron-job.org) at a 5–10 minute interval.
                </div>
              </div>
            </div>

            <div style={{ marginTop: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              {savedNotice ? (
                <span style={{ color: '#10B981', fontSize: '0.84rem', fontWeight: 700 }}>{savedNotice}</span>
              ) : <span />}
              <button type="submit" className="admin-action-pill-btn primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Save size={16} strokeWidth={2.2} />
                Save Keep-Alive Settings
              </button>
            </div>
          </form>

          {/* Recent Health Ping Log */}
          {pingHistory.length > 0 && (
            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '10px' }}>
                Recent Health Checks (This Session)
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {pingHistory.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      flexWrap: 'wrap',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border-color)',
                      fontSize: '0.78rem'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                      <span style={{ color: item.ok ? '#10B981' : '#EF4444', fontWeight: 800 }}>
                        {item.ok ? '● OK' : '● FAIL'}
                      </span>
                      <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                      <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>({item.source})</span>
                    </span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                      {item.ok
                        ? `${item.latencyMs} ms${item.dbState ? ` • DB: ${item.dbState}` : ''}`
                        : `${item.latencyMs} ms • ${item.error || 'Error'}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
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
