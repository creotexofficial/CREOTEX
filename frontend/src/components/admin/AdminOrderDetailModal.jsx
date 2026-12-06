import React, { useState, useEffect } from 'react';
import {
  Printer,
  X,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  User,
  FileText,
  Download,
  FileCode,
  Zap
} from 'lucide-react';
import { api } from '../../services/api';
import { useAdminUnsaved, useAdminUnsavedGuard } from './AdminUnsavedContext';

export const AdminOrderDetailModal = ({ order, isOpen, onClose, onUpdateStatus }) => {
  const { requestGuardedAction } = useAdminUnsaved();
  const [currentStatus, setCurrentStatus] = useState(order ? order.orderStatus : 'Processing');
  const [trackingNumber, setTrackingNumber] = useState(order ? (order.trackingNumber || '') : '');

  useEffect(() => {
    if (order) {
      setCurrentStatus(order.orderStatus || 'Processing');
      setTrackingNumber(order.trackingNumber || '');
    }
  }, [order]);

  const handleStatusChange = (newStatus) => {
    setCurrentStatus(newStatus);
    if (order) onUpdateStatus(order.id, newStatus, trackingNumber);
  };

  const handleSaveTracking = () => {
    if (!order) return false;
    onUpdateStatus(order.id, currentStatus, trackingNumber);
    return true;
  };

  useAdminUnsavedGuard('order-detail-modal', {
    isDirty: Boolean(isOpen && order && trackingNumber !== (order.trackingNumber || '')),
    title: `Order #${order?.id || ''}`,
    onSave: handleSaveTracking,
    onDiscard: () => onClose?.()
  });

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadCadFile = async (e, cfg) => {
    if (e) e.preventDefault();
    const fileName = cfg.fileName || 'custom-3d-model.stl';

    // 1. If client-side Data URL is available, download directly from browser memory
    if (cfg.fileDataUrl && cfg.fileDataUrl.startsWith('data:')) {
      const link = document.createElement('a');
      link.href = cfg.fileDataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // 2. Otherwise download securely via authenticated backend endpoint
    try {
      await api.uploads.downloadCad(
        cfg.downloadUrl || cfg.fileUrl || cfg.serverFileName || cfg.fileName,
        fileName
      );
    } catch (err) {
      window.alert(err.message || 'Could not download CAD file.');
    }
  };

  return (
    <div className="admin-modal-overlay" onClick={() => requestGuardedAction(onClose, 'order-detail-modal')}>
      <div className="admin-modal-box" style={{ maxWidth: '820px' }} onClick={e => e.stopPropagation()}>
        <div className="admin-modal-header">
          <div>
            <h3 className="admin-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} style={{ color: 'var(--primary)' }} />
              <span>Order Manifest: #{order.id}</span>
            </h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Placed on {order.date}</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="admin-action-pill-btn" onClick={handlePrint} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Printer size={14} />
              <span>Print Invoice</span>
            </button>
            <button className="btn-table-icon" onClick={() => requestGuardedAction(onClose, 'order-detail-modal')}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="admin-modal-body">
          {/* Order Status & Tracking Workflow Bar */}
          <div style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            padding: '16px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px'
          }}>
            <div>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: '700' }}>
                Fulfillment Status
              </div>
              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                {['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleStatusChange(st)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: '600',
                      cursor: 'pointer',
                      border: '1px solid',
                      borderColor: currentStatus === st ? 'var(--primary)' : 'var(--border-color)',
                      background: currentStatus === st ? 'rgba(249, 115, 22, 0.2)' : 'transparent',
                      color: currentStatus === st ? 'var(--primary)' : 'var(--text-secondary)'
                    }}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '600' }}>
                  Courier Tracking / AWB
                </div>
                <input
                  type="text"
                  className="admin-form-input"
                  style={{ padding: '4px 10px', fontSize: '0.8rem', width: '180px', marginTop: '4px' }}
                  placeholder="e.g. BLUEDART-88194"
                  value={trackingNumber}
                  onChange={e => setTrackingNumber(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="admin-action-pill-btn"
                style={{ marginTop: '16px', padding: '6px 12px', fontSize: '0.75rem' }}
                onClick={handleSaveTracking}
              >
                Update AWB
              </button>
            </div>
          </div>

          {/* Customer & Shipping Details */}
          <div className="admin-responsive-grid-2" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
            <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--primary)', fontWeight: '700', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <User size={13} />
                <span>Customer Profile</span>
              </div>
              <div style={{ fontWeight: '700', fontSize: '0.95rem' }}>{order.customer?.name}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={12} style={{ color: 'var(--text-muted)' }} />
                <span>{order.customer?.email}</span>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={12} style={{ color: 'var(--text-muted)' }} />
                <span>{order.customer?.phone}</span>
              </div>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--primary)', fontWeight: '700', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <MapPin size={13} />
                <span>Delivery Destination</span>
              </div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: '1.4' }}>
                {order.customer?.address}<br />
                {order.customer?.city}, {order.customer?.state || 'India'} - {order.customer?.pincode}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CreditCard size={13} />
                  <span>Payment: <strong>{order.paymentMethod}</strong></span>
                </div>
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '9999px',
                  fontSize: '0.72rem',
                  fontWeight: '700',
                  background: order.paymentStatus === 'Pending' ? 'rgba(249, 115, 22, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  color: order.paymentStatus === 'Pending' ? '#F97316' : '#10B981',
                  border: `1px solid ${order.paymentStatus === 'Pending' ? 'rgba(249, 115, 22, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`
                }}>
                  {order.paymentStatus === 'Pending' ? '● COD / Unpaid' : '● Paid'}
                </span>
              </div>
            </div>
          </div>

          {/* 3D CAD File & Manufacturing Specs (Shown if order contains Custom 3D Print) */}
          {order.items?.filter(it => it.customConfig).map((customItem, idx) => {
            const cfg = customItem.customConfig;
            const downloadLink = api.uploads.getDownloadUrl(cfg.downloadUrl || cfg.fileUrl || cfg.serverFileName || cfg.fileName);

            return (
              <div key={idx} style={{
                background: 'rgba(99, 102, 241, 0.08)',
                border: '1.5px solid rgba(99, 102, 241, 0.35)',
                borderRadius: '12px',
                padding: '18px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '8px',
                      background: 'rgba(99, 102, 241, 0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#818CF8'
                    }}>
                      <FileCode size={20} />
                    </div>
                    <div>
                      <div style={{ fontSize: '0.95rem', fontWeight: '800', color: 'var(--text-primary)' }}>
                        3D CAD File Attached: {cfg.fileName || 'model.stl'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Size: <strong>{cfg.fileSize || 'Customer Part'}</strong> | Format: <strong>{String(cfg.fileType || '3D').toUpperCase()}</strong>
                      </div>
                    </div>
                  </div>

                  {/* 1-Click Direct Download Button */}
                  <a
                    href={cfg.fileDataUrl || downloadLink}
                    download={cfg.fileName || 'custom-3d-model.stl'}
                    onClick={(e) => handleDownloadCadFile(e, cfg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-action-pill-btn primary"
                    style={{
                      background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '9px 18px',
                      fontSize: '0.85rem',
                      fontWeight: '800',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 4px 14px rgba(99, 102, 241, 0.4)',
                      textDecoration: 'none'
                    }}
                  >
                    <Download size={16} />
                    <span>Download CAD File (.STL / .STEP)</span>
                  </a>
                </div>

                {/* Slicing & Print Specifications Grid */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '10px',
                  background: 'var(--bg-card)',
                  padding: '12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.8rem'
                }}>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Material</span>
                    <strong style={{ color: '#F97316' }}>{cfg.material || 'Standard PLA'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Color Shade</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {cfg.colorHex && <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: cfg.colorHex, border: '1px solid rgba(255,255,255,0.4)' }} />}
                      <strong>{cfg.color || 'Onyx Black'}</strong>
                    </div>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Infill Density</span>
                    <strong>{cfg.infill || '30%'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Shell &amp; Walls</span>
                    <strong>{cfg.wallCount || '3 Walls'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Layer Height</span>
                    <strong>{cfg.resolution || '0.20mm'}</strong>
                  </div>
                  {cfg.autoOrientation && (
                    <div>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Auto Orientation</span>
                      <strong>{cfg.autoOrientation}</strong>
                    </div>
                  )}
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Part Dimensions</span>
                    <strong>{cfg.dimensions || 'Standard Scale'}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.7rem' }}>Farm Priority</span>
                    <strong style={{
                      color: cfg.rushDispatch ? '#EF4444' : '#10B981',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      {cfg.rushDispatch ? (
                        <>
                          <Zap size={13} style={{ strokeWidth: 2.5 }} />
                          <span>24h Rush Priority</span>
                        </>
                      ) : (
                        <span>Standard Queue</span>
                      )}
                    </strong>
                  </div>
                </div>

                {cfg.notes && (
                  <div style={{ marginTop: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Customer Engineering Notes: </strong>
                    <em>"{cfg.notes}"</em>
                  </div>
                )}
              </div>
            );
          })}

          {/* Purchased Items Table */}
          <div style={{ border: '1px solid var(--border-color)', borderRadius: '10px', overflow: 'hidden', marginBottom: '20px' }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Component Item</th>
                  <th>SKU</th>
                  <th>Unit Price</th>
                  <th>Qty</th>
                  <th style={{ textAlign: 'right' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((it, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: '600' }}>
                      <div>{it.name}</div>
                      {it.customConfig && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                          <span style={{
                            fontSize: '0.7rem',
                            color: '#818CF8',
                            background: 'rgba(99, 102, 241, 0.12)',
                            padding: '1px 6px',
                            borderRadius: '4px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}>
                            <FileCode size={11} />
                            {it.customConfig.fileName || 'custom-model.stl'}
                          </span>
                          {(it.customConfig.downloadUrl || it.customConfig.fileUrl) && (
                            <button
                              type="button"
                              onClick={(e) => handleDownloadCadFile(e, it.customConfig)}
                              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#818CF8', fontSize: '0.72rem', fontWeight: '700', textDecoration: 'underline' }}
                            >
                              Download CAD
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {it.sku || 'N/A'}
                    </td>
                    <td>₹{it.price}</td>
                    <td>{it.quantity}</td>
                    <td style={{ textAlign: 'right', fontWeight: '700' }}>₹{it.price * it.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pricing & GST Tax Breakdown */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div style={{ width: '280px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Subtotal:</span>
                <span>₹{order.subtotal?.toLocaleString('en-IN')}</span>
              </div>
              {order.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#22C55E' }}>
                  <span>Coupon ({order.couponApplied || 'Promo'}):</span>
                  <span>-₹{order.discount?.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>Shipping:</span>
                <span>{order.shipping === 0 ? 'FREE' : `₹${order.shipping}`}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                <span>GST (18% Included):</span>
                <span>₹{Math.round(order.tax || 0).toLocaleString('en-IN')}</span>
              </div>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: '800',
                fontSize: '1.1rem',
                color: 'var(--text-primary)',
                borderTop: '1px solid var(--border-color)',
                paddingTop: '8px',
                marginTop: '4px'
              }}>
                <span>Grand Total:</span>
                <span style={{ color: 'var(--primary)' }}>₹{Math.round(order.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="admin-modal-footer">
          <button className="admin-action-pill-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
};
