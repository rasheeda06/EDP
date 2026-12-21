import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Phone,
  XCircle,
} from 'lucide-react';
import { orderService } from '../../services/orderService';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import SafetyBanner from '../../components/common/SafetyBanner';
import { ErrorState, LoadingState } from '../../components/common/States';
import {
  formatCurrency,
  formatDateTime,
  humanizeLabel,
  paymentMethodLabel,
  resolveImageUrl,
  statusBadgeClass,
} from '../../utils/formatters';

export default function OrderDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const { addToast } = useToast();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const justPlacedOrders = location.state?.justPlacedOrders || [];

  const loadOrder = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await orderService.getOrderDetail(id);
      setOrder(res.order);
    } catch (err) {
      setError(err.message || 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await orderService.cancelOrder(order.id, reason || 'Cancelled by customer');
      setOrder(res.order);
      setCancelOpen(false);
      addToast('Order cancelled and stock restored.');
    } catch (err) {
      addToast(err.message || 'Unable to cancel order.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <LoadingState message="Loading order confirmation..." />;
  if (error || !order) return <ErrorState message={error} onRetry={loadOrder} />;

  return (
    <div>
      <Link to="/customer/orders" className="btn btn-ghost btn-sm mb-3">
        <ArrowLeft size={15} /> Back to Order History
      </Link>

      {justPlacedOrders.length > 0 && (
        <div className="alert alert-success mb-4">
          <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Order Confirmed!</strong> Thank you for rescuing surplus food with Second Serve.
            {justPlacedOrders.length > 1 && (
              <div className="text-xs mt-1">
                We created {justPlacedOrders.length} pickup orders across different restaurants:{' '}
                {justPlacedOrders.map((o) => (
                  <Link
                    key={o.id}
                    to={`/customer/orders/${o.id}`}
                    className="font-bold"
                    style={{ textDecoration: 'underline', marginRight: 8 }}
                  >
                    {o.order_number}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="card mb-4">
        <div className="flex-between" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="flex gap-sm mb-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
              <span className={`badge ${statusBadgeClass(order.status)}`}>
                {humanizeLabel(order.status)}
              </span>
              <span className={`badge ${statusBadgeClass(order.payment_status)}`}>
                {humanizeLabel(order.payment_status)}
              </span>
              <span className="badge badge-orange">Demo Payment</span>
            </div>
            <h1 style={{ fontSize: 28 }}>{order.order_number}</h1>
            <p className="text-sm text-muted mt-1">
              Placed on {formatDateTime(order.created_at)} · {paymentMethodLabel(order.payment_method)}
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase', marginBottom: 6 }}>
              Pickup Code
            </div>
            <span className="pickup-code-pill">{order.pickup_code}</span>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 14 }}>Ordered Surplus Items</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex gap-md"
                style={{
                  alignItems: 'center',
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border-subtle)',
                }}
              >
                <img
                  src={resolveImageUrl(item.image_url)}
                  alt={item.item_name}
                  className="table-thumb"
                  style={{ width: 64, height: 56 }}
                />
                <div style={{ flex: 1 }}>
                  <div className="font-bold">{item.item_name}</div>
                  <div className="text-xs text-muted">
                    {item.quantity} × {formatCurrency(item.unit_discounted_price)} ({item.unit_label})
                  </div>
                  {item.pickup_end_snapshot && (
                    <div className="text-xs text-muted">
                      Pickup before {formatDateTime(item.pickup_end_snapshot)}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="font-bold">{formatCurrency(item.line_total)}</div>
                  <div className="text-xs text-green">Saved {formatCurrency(item.line_savings)}</div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gap: 8, marginTop: 16, fontSize: 14 }}>
            <div className="flex-between">
              <span className="text-muted">Original Total</span>
              <span style={{ textDecoration: 'line-through', color: 'var(--ink-400)' }}>
                {formatCurrency(order.total_original_amount)}
              </span>
            </div>
            <div className="flex-between">
              <span className="text-muted">Total Savings</span>
              <span className="font-bold text-green">-{formatCurrency(order.total_savings)}</span>
            </div>
            <div className="flex-between">
              <span className="text-muted">Est. Food Rescued</span>
              <span>{order.estimated_food_saved_kg} kg</span>
            </div>
            <div className="flex-between" style={{ fontSize: 18, fontWeight: 800, paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>Total Paid (Demo)</span>
              <span className="text-green">{formatCurrency(order.total_amount)}</span>
            </div>
          </div>

          {order.cancellation_reason && (
            <div className="alert alert-danger mt-3 text-sm">
              <strong>Cancellation/Rejection Reason:</strong> {order.cancellation_reason}
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gap: 16 }}>
          <div className="card">
            <h3 style={{ fontSize: 18, marginBottom: 12 }}>Pickup Location</h3>
            <div className="flex gap-sm text-sm mb-2" style={{ alignItems: 'flex-start' }}>
              <MapPin size={17} style={{ color: 'var(--green-700)', marginTop: 2, flexShrink: 0 }} />
              <div>
                <strong>{order.restaurant_name}</strong>
                <div className="text-muted">{order.restaurant_address}</div>
                {order.restaurant_pickup_notes && (
                  <div className="text-xs text-muted mt-1">{order.restaurant_pickup_notes}</div>
                )}
              </div>
            </div>
            {order.restaurant_phone && (
              <div className="flex gap-sm text-sm" style={{ alignItems: 'center' }}>
                <Phone size={15} style={{ color: 'var(--green-700)' }} />
                <span>{order.restaurant_phone}</span>
              </div>
            )}
            {order.notes && (
              <div className="text-xs text-muted mt-3">
                <strong>Your note:</strong> {order.notes}
              </div>
            )}

            {order.can_cancel && (
              <button
                type="button"
                className="btn btn-danger-outline btn-block mt-4"
                onClick={() => setCancelOpen(true)}
              >
                <XCircle size={16} /> Cancel Order
              </button>
            )}
          </div>

          <SafetyBanner compact />
        </div>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel this order?"
        description="Available food quantity will be restored immediately and any demo payment will be marked refunded (demo)."
        confirmLabel="Yes, Cancel Order"
        danger
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setCancelOpen(false)}
      >
        <div className="form-group">
          <label className="form-label">Reason (Optional)</label>
          <input
            className="form-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Unable to make pickup window"
          />
        </div>
      </ConfirmModal>
    </div>
  );
}
