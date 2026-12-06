import React, { useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  Package,
  Download,
  FileCode
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAdminUnsaved } from './AdminUnsavedContext';
import { api } from '../../services/api';
import { AdminOrderDetailModal } from './AdminOrderDetailModal';

export const AdminOrders = () => {
  const { orders, updateOrderStatus, deleteOrder } = useCart();
  const { requestTwoStepDelete } = useAdminUnsaved();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderViewTab, setOrderViewTab] = useState('custom3d'); // 'custom3d' | 'standard'

  const isCustom3dOrder = (order) =>
    Boolean(
      Array.isArray(order?.items) &&
      order.items.some(
        (it) =>
          Boolean(it?.customConfig?.fileName || it?.customConfig?.fileType) ||
          String(it?.id || '').startsWith('custom-3d-')
      )
    );

  // Dynamic counts for tabs
  const custom3dOrdersCount = orders.filter(isCustom3dOrder).length;
  const standardOrdersCount = orders.filter(o => !isCustom3dOrder(o)).length;

  const filteredOrders = orders.filter(o => {
    if (!o) return false;

    // 1. Tab filter
    const hasCustomConfig = isCustom3dOrder(o);
    if (orderViewTab === 'standard' && hasCustomConfig) {
      return false;
    }
    if (orderViewTab === 'custom3d' && !hasCustomConfig) {
      return false;
    }

    // 2. Status filter
    const matchesStatus = statusFilter === 'all' || String(o.orderStatus || '').toLowerCase() === statusFilter.toLowerCase();
    if (!matchesStatus) return false;

    // 3. Search filter
    const q = (search || '').toLowerCase().trim();
    if (!q) return true;

    const matchesSearch =
      String(o.id || o.orderId || '').toLowerCase().includes(q) ||
      String(o.customer?.name || '').toLowerCase().includes(q) ||
      String(o.customer?.email || '').toLowerCase().includes(q) ||
      String(o.customer?.phone || '').toLowerCase().includes(q) ||
      String(o.customer?.city || '').toLowerCase().includes(q) ||
      String(o.trackingNumber || '').toLowerCase().includes(q) ||
      (Array.isArray(o.items) && o.items.some(it =>
        String(it?.name || '').toLowerCase().includes(q) ||
        String(it?.customConfig?.fileName || '').toLowerCase().includes(q) ||
        String(it?.customConfig?.material || '').toLowerCase().includes(q)
      ));

    return matchesSearch;
  });

  const getStatusBadgeClass = (status) => {
    switch (status?.toLowerCase()) {
      case 'delivered': return 'badge-delivered';
      case 'shipped': return 'badge-shipped';
      case 'processing': return 'badge-processing';
      case 'pending': return 'badge-pending';
      case 'cancelled': return 'badge-cancelled';
      default: return 'badge-processing';
    }
  };

  const handleDirectDownloadCad = async (e, cfg) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!cfg) return;
    const fileName = cfg.fileName || 'custom-3d-model.stl';

    // 1. If client-side Data URL or Blob is available, download immediately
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
    <div className="admin-page-content">
      <div className="admin-card">
        {/* Compact Header Toolbar (Tabs on left, search & filter on right - zero clutter) */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          padding: '14px 18px',
          borderBottom: '1px solid var(--border-color)',
          background: 'rgba(255, 255, 255, 0.015)'
        }}>
          {/* Segmented 2-Tab Switcher */}
          <div style={{
            display: 'inline-flex',
            background: 'var(--bg-input, rgba(0,0,0,0.2))',
            borderRadius: '8px',
            padding: '3px',
            border: '1px solid var(--border-color)'
          }}>
            <button
              type="button"
              onClick={() => setOrderViewTab('custom3d')}
              style={{
                padding: '7px 14px',
                border: 'none',
                borderRadius: '6px',
                background: orderViewTab === 'custom3d' ? 'linear-gradient(135deg, #6366F1, #4F46E5)' : 'transparent',
                color: orderViewTab === 'custom3d' ? '#FFFFFF' : 'var(--text-secondary)',
                fontWeight: '700',
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                transition: 'all 0.15s ease'
              }}
            >
              <FileCode size={15} />
              <span>Custom 3D Prints</span>
              <span style={{
                background: orderViewTab === 'custom3d' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                fontSize: '0.68rem',
                padding: '1px 6px',
                borderRadius: '9999px',
                fontWeight: '800'
              }}>
                {custom3dOrdersCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setOrderViewTab('standard')}
              style={{
                padding: '7px 14px',
                border: 'none',
                borderRadius: '6px',
                background: orderViewTab === 'standard' ? 'var(--primary)' : 'transparent',
                color: orderViewTab === 'standard' ? '#FFFFFF' : 'var(--text-secondary)',
                fontWeight: '700',
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                transition: 'all 0.15s ease'
              }}
            >
              <Package size={15} />
              <span>Products &amp; Filaments</span>
              <span style={{
                background: orderViewTab === 'standard' ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                fontSize: '0.68rem',
                padding: '1px 6px',
                borderRadius: '9999px',
                fontWeight: '800'
              }}>
                {standardOrdersCount}
              </span>
            </button>
          </div>

          {/* Search & Status Filter Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 280px', justifyContent: 'flex-end' }}>
            <div className="admin-search-wrapper" style={{ width: 'min(100%, 220px)', flex: '1 1 160px' }}>
              <Search size={14} />
              <input
                type="text"
                className="admin-search-input"
                style={{ width: '100%', fontSize: '0.8rem', padding: '6px 12px 6px 32px' }}
                placeholder={orderViewTab === 'custom3d' ? 'Search CAD file, Maker...' : 'Search Order ID, Name...'}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <select
              className="admin-select"
              style={{ padding: '6px 12px', fontSize: '0.8rem', minWidth: '140px' }}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Clean, Full-Width Table View (Fits 100% width with Zero Horizontal Scroll) */}
        <div className="admin-table-wrapper" style={{ width: '100%', overflowX: 'auto' }}>
          {orderViewTab === 'custom3d' ? (
            /* ========================================================
               TAB 1: Custom 3D CAD Print Orders (Streamlined 5 Columns)
               ======================================================== */
            <table className="admin-table" style={{ width: '100%', tableLayout: 'auto' }}>
              <thead>
                <tr>
                  <th style={{ padding: '10px 14px', width: '22%' }}>Order &amp; Customer</th>
                  <th style={{ padding: '10px 14px', width: '26%' }}>Attached 3D CAD File</th>
                  <th style={{ padding: '10px 14px', width: '20%' }}>Print Specs</th>
                  <th style={{ padding: '10px 14px', width: '16%' }}>Amount &amp; Status</th>
                  <th style={{ padding: '10px 14px', width: '16%', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map(ord => {
                    const customItem = ord.items?.find(i => i.customConfig);
                    const cfg = customItem?.customConfig || {};
                    const isStep = (cfg.fileName || '').toLowerCase().endsWith('.step') || (cfg.fileName || '').toLowerCase().endsWith('.stp');
                    const fileExt = isStep ? 'STEP' : 'STL';

                    return (
                      <tr key={ord.id}>
                        {/* 1. Order & Customer */}
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                            <span style={{ fontWeight: '800', fontFamily: 'JetBrains Mono, monospace', color: '#818CF8', fontSize: '0.84rem' }}>
                              #{ord.id}
                            </span>
                            <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.82rem' }}>
                              {ord.customer?.name || 'Customer'}
                            </span>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                              {ord.date} • {ord.customer?.city || 'India'}
                            </span>
                          </div>
                        </td>

                        {/* 2. Attached 3D CAD File */}
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '6px',
                              background: 'rgba(99, 102, 241, 0.15)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#818CF8',
                              flexShrink: 0
                            }}>
                              <FileCode size={15} />
                            </div>
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div
                                style={{
                                  fontWeight: '700',
                                  fontSize: '0.82rem',
                                  color: 'var(--text-primary)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                                title={cfg.fileName || 'model.stl'}
                              >
                                {cfg.fileName || 'custom-part.stl'}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                                <span style={{
                                  background: isStep ? 'rgba(234, 179, 8, 0.2)' : 'rgba(99, 102, 241, 0.25)',
                                  color: isStep ? '#EAB308' : '#818CF8',
                                  borderRadius: '3px',
                                  padding: '0 4px',
                                  fontSize: '0.64rem',
                                  fontWeight: '800'
                                }}>
                                  .{fileExt}
                                </span>
                                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                                  {cfg.fileSize || '3D Part'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* 3. Print Specs */}
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ fontSize: '0.78rem' }}>
                            <div style={{ fontWeight: '700', color: '#F97316' }}>
                              {cfg.material || 'Standard PLA'}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--text-secondary)', fontSize: '0.72rem', marginTop: '1px' }}>
                              {cfg.colorHex && (
                                <span
                                  style={{
                                    width: '8px',
                                    height: '8px',
                                    borderRadius: '50%',
                                    background: cfg.colorHex,
                                    border: '1px solid rgba(255,255,255,0.4)',
                                    display: 'inline-block',
                                    flexShrink: 0
                                  }}
                                />
                              )}
                              <span>{cfg.color || 'Black'}</span>
                              <span>•</span>
                              <span>{cfg.infill || '30%'}</span>
                            </div>
                          </div>
                        </td>

                        {/* 4. Amount & Status */}
                        <td style={{ padding: '10px 14px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <div style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '0.86rem' }}>
                              ₹{Math.round(ord.totalAmount || 0).toLocaleString('en-IN')}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                              <span className={`badge-status ${getStatusBadgeClass(ord.orderStatus)}`} style={{ padding: '2px 6px', fontSize: '0.66rem' }}>
                                {ord.orderStatus}
                              </span>
                              <span style={{
                                fontSize: '0.66rem',
                                fontWeight: '700',
                                color: ord.paymentStatus === 'Pending' ? '#F97316' : '#10B981'
                              }}>
                                {ord.paymentStatus === 'Pending' ? 'COD' : 'Paid'}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 5. 1-Click Direct Download & Actions */}
                        <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={(e) => handleDirectDownloadCad(e, cfg)}
                              style={{
                                background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '5px 10px',
                                fontSize: '0.74rem',
                                fontWeight: '700',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                boxShadow: '0 2px 6px rgba(99, 102, 241, 0.35)',
                                whiteSpace: 'nowrap'
                              }}
                              title={`Direct 1-Click Download ${cfg.fileName || 'CAD File'}`}
                            >
                              <Download size={13} />
                              <span>.{fileExt}</span>
                            </button>
                            <button
                              className="btn-table-icon"
                              title="Inspect Full Manifest"
                              onClick={() => setSelectedOrder(ord)}
                            >
                              <Eye size={14} />
                            </button>
                            <button
                              className="btn-table-icon danger"
                              title="Delete Order Record"
                              onClick={() =>
                                requestTwoStepDelete({
                                  title: 'Delete Custom 3D Order',
                                  itemName: `Order #${ord.id}`,
                                  description: `You are about to permanently remove Custom 3D Order #${ord.id}.`,
                                  warningText: 'All order records and printing details for this order will be permanently removed.',
                                  confirmLabel: 'Confirm Delete Order',
                                  onConfirm: () => deleteOrder(ord.id)
                                })
                              }
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No Custom 3D Print orders match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            /* ========================================================
               TAB 2: Standard Orders (Filaments & Products - 5 Columns)
               ======================================================== */
            <table className="admin-table" style={{ width: '100%', tableLayout: 'auto' }}>
              <thead>
                <tr>
                  <th style={{ padding: '10px 14px', width: '24%' }}>Order &amp; Customer</th>
                  <th style={{ padding: '10px 14px', width: '38%' }}>Purchased Items</th>
                  <th style={{ padding: '10px 14px', width: '14%' }}>Total Value</th>
                  <th style={{ padding: '10px 14px', width: '14%' }}>Payment &amp; Status</th>
                  <th style={{ padding: '10px 14px', width: '10%', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.length > 0 ? (
                  filteredOrders.map(ord => (
                    <tr key={ord.id}>
                      {/* 1. Order & Customer */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1px' }}>
                          <span style={{ fontWeight: '800', fontFamily: 'JetBrains Mono, monospace', color: 'var(--primary)', fontSize: '0.84rem' }}>
                            #{ord.id}
                          </span>
                          <span style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.82rem' }}>
                            {ord.customer?.name || 'Customer'}
                          </span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {ord.date} • {ord.customer?.city || 'India'}
                          </span>
                        </div>
                      </td>

                      {/* 2. Purchased Items */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {ord.items?.map(i => `${i.name} (x${i.quantity})`).join(', ')}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            {ord.items?.length} item(s)
                          </span>
                        </div>
                      </td>

                      {/* 3. Total Value */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '0.86rem' }}>
                          ₹{Math.round(ord.totalAmount || 0).toLocaleString('en-IN')}
                        </div>
                      </td>

                      {/* 4. Payment & Status */}
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span className={`badge-status ${getStatusBadgeClass(ord.orderStatus)}`} style={{ padding: '2px 6px', fontSize: '0.66rem' }}>
                            {ord.orderStatus}
                          </span>
                          <span style={{
                            fontSize: '0.66rem',
                            fontWeight: '700',
                            color: ord.paymentStatus === 'Pending' ? '#F97316' : '#10B981'
                          }}>
                            {ord.paymentStatus === 'Pending' ? 'COD (Unpaid)' : 'Paid'}
                          </span>
                        </div>
                      </td>

                      {/* 5. Actions */}
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                          <button
                            className="btn-table-icon"
                            title="Inspect Order Manifest"
                            onClick={() => setSelectedOrder(ord)}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            className="btn-table-icon danger"
                            title="Delete Order Record"
                            onClick={() =>
                              requestTwoStepDelete({
                                title: 'Delete Order Record',
                                itemName: `Order #${ord.id}`,
                                description: `You are about to permanently remove order record #${ord.id}.`,
                                warningText: 'This order record will be permanently removed from your order history.',
                                confirmLabel: 'Confirm Delete Order',
                                onConfirm: () => deleteOrder(ord.id)
                              })
                            }
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                      No orders match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Order Detail Modal */}
      <AdminOrderDetailModal
        order={selectedOrder}
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        onUpdateStatus={updateOrderStatus}
      />
    </div>
  );
};
