import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Search,
  Truck,
  Package,
  CheckCircle2,
  Clock,
  MapPin,
  Copy,
  Check,
  AlertCircle,
  XCircle
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { api } from '../../services/api';

const TRACKING_STAGES = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'processing', label: 'Processing & Packed' },
  { key: 'shipped', label: 'Shipped / In Transit' },
  { key: 'delivered', label: 'Delivered' }
];

const getStageIndex = (status) => {
  const s = String(status || '').toLowerCase();
  if (s === 'delivered') return 3;
  if (s === 'shipped') return 2;
  if (s === 'processing' || s === 'confirmed') return 1;
  return 0;
};

export const TrackOrderModal = () => {
  const { isTrackOrderOpen, trackOrderInitialQuery, closeTrackOrderModal } = useCart();

  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [tracked, setTracked] = useState(null);
  const [copiedAwb, setCopiedAwb] = useState(false);
  const [recentOrders, setRecentOrders] = useState([]);

  const fetchTracking = useCallback(async (searchValue) => {
    const clean = String(searchValue || '').trim();
    if (!clean) {
      setErrorMsg('Please enter your Order ID (e.g. ORD-9482) or AWB number.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.orders.track(clean);
      if (res?.data) {
        setTracked(res.data);
      } else {
        setTracked(null);
        setErrorMsg('No matching order found.');
      }
    } catch (err) {
      setTracked(null);
      setErrorMsg(err?.message || 'No order found matching that Order ID or AWB number.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isTrackOrderOpen) return;
    try {
      const raw = localStorage.getItem('creotex_recent_orders');
      const parsed = raw ? JSON.parse(raw) : [];
      setRecentOrders(Array.isArray(parsed) ? parsed : []);
    } catch {
      setRecentOrders([]);
    }

    if (trackOrderInitialQuery) {
      setQuery(trackOrderInitialQuery);
      fetchTracking(trackOrderInitialQuery);
    } else {
      setErrorMsg('');
    }
  }, [isTrackOrderOpen, trackOrderInitialQuery, fetchTracking]);

  useEffect(() => {
    if (!isTrackOrderOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeTrackOrderModal();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isTrackOrderOpen, closeTrackOrderModal]);

  if (!isTrackOrderOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    fetchTracking(query);
  };

  const handleCopyAwb = async () => {
    if (!tracked?.trackingNumber) return;
    try {
      await navigator.clipboard.writeText(tracked.trackingNumber);
      setCopiedAwb(true);
      setTimeout(() => setCopiedAwb(false), 1800);
    } catch {}
  };

  const isCancelled = String(tracked?.orderStatus || '').toLowerCase() === 'cancelled';
  const activeStageIndex = getStageIndex(tracked?.orderStatus);

  return (
    <div
      className="modal-backdrop active"
      id="track-order-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Track your order"
      onClick={(e) => {
        if (e.target.id === 'track-order-modal') closeTrackOrderModal();
      }}
    >
      <div className="modal-card checkout-modal-card" style={{ maxWidth: '640px' }}>
        <button
          className="modal-close-btn"
          onClick={closeTrackOrderModal}
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
          aria-label="Close order tracking modal"
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '10px',
              background: 'rgba(249, 115, 22, 0.14)',
              border: '1px solid rgba(249, 115, 22, 0.35)',
              color: '#F97316',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Truck size={19} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.1rem' }}>Track Your Order &amp; Dispatch</h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
              Enter your Order ID (e.g. ORD-9482) or Courier AWB number (e.g. BLUEDART-...)
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          <input
            type="text"
            className="form-input"
            placeholder="Order ID or Tracking AWB Number..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: '1 1 220px', minWidth: 0 }}
          />
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Search size={15} />
            <span>{loading ? 'Searching...' : 'Track Order'}</span>
          </button>
        </form>

        {recentOrders.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)' }}>
              Recent Orders:
            </span>
            {recentOrders.map((rec) => (
              <button
                key={rec.orderId}
                type="button"
                onClick={() => {
                  setQuery(rec.orderId);
                  fetchTracking(rec.orderId);
                }}
                style={{
                  padding: '3px 9px',
                  borderRadius: '999px',
                  border: '1px solid rgba(249, 115, 22, 0.35)',
                  background: tracked?.orderId === rec.orderId ? 'rgba(249, 115, 22, 0.16)' : 'transparent',
                  color: '#F97316',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                #{rec.orderId}
              </button>
            ))}
          </div>
        )}

        {errorMsg && (
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '9px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#EF4444',
              fontSize: '0.8rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              marginBottom: '12px'
            }}
          >
            <AlertCircle size={15} />
            <span>{errorMsg}</span>
          </div>
        )}

        {tracked ? (
          <div
            style={{
              padding: '14px',
              borderRadius: '12px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface, rgba(255,255,255,0.03))'
            }}
          >
            {/* Header Strip */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              <div>
                <span className="mono" style={{ fontSize: '0.96rem', fontWeight: 900, color: '#F97316' }}>
                  #{tracked.orderId || tracked.id}
                </span>
                {tracked.createdAt && (
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Placed on {new Date(tracked.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </div>
                )}
              </div>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  background: isCancelled
                    ? 'rgba(239, 68, 68, 0.16)'
                    : tracked.orderStatus === 'Delivered'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : 'rgba(249, 115, 22, 0.16)',
                  color: isCancelled ? '#EF4444' : tracked.orderStatus === 'Delivered' ? '#10B981' : '#F97316'
                }}
              >
                {tracked.orderStatus || 'Processing'}
              </span>
            </div>

            {/* 4-Stage Visual Progress Stepper */}
            {isCancelled ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 12px',
                  borderRadius: '9px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#EF4444',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginBottom: '14px'
                }}
              >
                <XCircle size={16} />
                <span>This order has been cancelled.</span>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: '8px',
                  padding: '12px 10px',
                  borderRadius: '10px',
                  background: 'rgba(16, 185, 129, 0.05)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '14px'
                }}
              >
                {TRACKING_STAGES.map((stage, idx) => {
                  const isDone = idx < activeStageIndex || (idx === 3 && activeStageIndex === 3);
                  const isActive = idx === activeStageIndex && !isDone;
                  return (
                    <div key={stage.key} style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '50%',
                          margin: '0 auto 5px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          background: isDone ? '#10B981' : isActive ? 'var(--primary)' : 'var(--border-color)',
                          color: isDone || isActive ? '#FFFFFF' : 'var(--text-muted)'
                        }}
                      >
                        {isDone ? <CheckCircle2 size={14} /> : isActive ? <Clock size={13} /> : idx + 1}
                      </div>
                      <div
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: isDone || isActive ? 700 : 500,
                          color: isDone ? '#10B981' : isActive ? 'var(--primary)' : 'var(--text-muted)'
                        }}
                      >
                        {stage.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* AWB & Destination Summary */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: '10px',
                marginBottom: '14px'
              }}
            >
              <div style={{ padding: '10px', borderRadius: '9px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Courier &amp; AWB Tracking
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginTop: '4px' }}>
                  <span className="mono" style={{ fontSize: '0.82rem', fontWeight: 800, color: '#10B981' }}>
                    {tracked.trackingNumber || 'Pending Assignment'}
                  </span>
                  {tracked.trackingNumber && (
                    <button
                      type="button"
                      onClick={handleCopyAwb}
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--border-color)',
                        borderRadius: '5px',
                        padding: '2px 6px',
                        fontSize: '0.68rem',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px'
                      }}
                    >
                      {copiedAwb ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
                      <span>{copiedAwb ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  Carrier: {tracked.trackingCarrier || 'BlueDart Express'}
                </div>
              </div>

              <div style={{ padding: '10px', borderRadius: '9px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={11} /> Destination &amp; Payment
                </div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, marginTop: '4px' }}>
                  {[tracked.destination?.city, tracked.destination?.state].filter(Boolean).join(', ')}
                  {tracked.destination?.pincode ? ` - ${tracked.destination.pincode}` : ''}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                  ₹{Number(tracked.totalAmount || 0).toLocaleString('en-IN')} • {tracked.paymentMethod} ({tracked.paymentStatus})
                </div>
              </div>
            </div>

            {/* Items Summary */}
            {Array.isArray(tracked.items) && tracked.items.length > 0 && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Items ({tracked.items.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '130px', overflowY: 'auto' }}>
                  {tracked.items.map((it, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-color)',
                        fontSize: '0.78rem'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{it.name} ×{it.quantity}</div>
                        {it.customConfig && (
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                            {[it.customConfig.material, it.customConfig.color, it.customConfig.type, it.customConfig.weight]
                              .filter(Boolean)
                              .join(' • ')}
                          </div>
                        )}
                      </div>
                      <strong style={{ color: 'var(--primary)' }}>
                        ₹{Number((it.price || 0) * (it.quantity || 1)).toLocaleString('en-IN')}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activity Timeline */}
            {Array.isArray(tracked.timeline) && tracked.timeline.length > 0 && (
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '6px' }}>
                  Shipment &amp; Status Timeline
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '140px', overflowY: 'auto' }}>
                  {[...tracked.timeline].reverse().map((ev, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '10px',
                        padding: '6px 9px',
                        borderLeft: `3px solid ${idx === 0 ? '#F97316' : 'var(--border-color)'}`,
                        background: 'rgba(255,255,255,0.02)',
                        fontSize: '0.75rem'
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{ev.status}</div>
                        {ev.note && <div style={{ fontSize: '0.71rem', color: 'var(--text-secondary)' }}>{ev.note}</div>}
                      </div>
                      {ev.timestamp && (
                        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(ev.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : !loading && !errorMsg && (
          <div
            style={{
              textAlign: 'center',
              padding: '24px 14px',
              borderRadius: '10px',
              border: '1px dashed var(--border-color)',
              color: 'var(--text-secondary)'
            }}
          >
            <Package size={26} color="#F97316" style={{ marginBottom: '6px' }} />
            <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Enter your Order ID or AWB Number above
            </div>
            <div style={{ fontSize: '0.74rem', marginTop: '3px' }}>
              You can track live manufacturing, packing, and BlueDart / Creotex Express dispatch status.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
