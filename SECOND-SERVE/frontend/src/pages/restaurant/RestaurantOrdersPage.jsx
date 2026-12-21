import { useEffect, useState } from 'react';
import { Check, CheckCheck, PackageCheck, ShoppingBag, X } from 'lucide-react';
import { restaurantService } from '../../services/restaurantService';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency, formatDateTime, humanizeLabel, statusBadgeClass } from '../../utils/formatters';

const TABS = ['all', 'pending', 'confirmed', 'ready_for_pickup', 'completed', 'cancelled', 'rejected'];

export default function RestaurantOrdersPage() {
  const { addToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadOrders = async (filterStatus) => {
    setLoading(true);
    setError('');
    try {
      const res = await restaurantService.getOrders(filterStatus);
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Could not load restaurant orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(status);
  }, [status]);

  const changeStatus = async (orderId, nextStatus, reason = '') => {
    setBusyId(orderId);
    try {
      await restaurantService.updateOrderStatus(orderId, nextStatus, reason);
      addToast(`Order updated to ${humanizeLabel(nextStatus)}.`);
      setRejectTarget(null);
      setRejectReason('');
      loadOrders(status);
    } catch (err) {
      addToast(err.message || 'Could not update order.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Customer Orders</h1>
        <p className="text-muted text-sm mt-1">
          Accept, prepare, verify pickup codes, and complete orders for your restaurant only.
        </p>
      </div>

      <div className="category-strip mb-3">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`chip ${status === tab ? 'active' : ''}`}
            onClick={() => setStatus(tab)}
          >
            {tab === 'all' ? 'All Orders' : humanizeLabel(tab)}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState message="Loading customer orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadOrders(status)} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="No orders in this view"
          description="Incoming customer pickup orders for your restaurant will appear here."
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order / Code</th>
                <th>Customer</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Placed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <div className="font-bold">{order.order_number}</div>
                    <span className="badge badge-neutral mt-1" style={{ letterSpacing: '0.1em' }}>
                      Code: {order.pickup_code}
                    </span>
                  </td>
                  <td>
                    <div className="font-semibold">{order.customer_name}</div>
                    <div className="text-xs text-muted">{order.customer_phone || order.customer_email}</div>
                  </td>
                  <td>
                    {order.items.map((it) => (
                      <div key={it.id} className="text-xs">
                        <strong>{it.quantity}×</strong> {it.item_name}
                      </div>
                    ))}
                  </td>
                  <td>
                    <div className="font-bold text-green">{formatCurrency(order.total_amount)}</div>
                    <div className="text-xs text-muted">{humanizeLabel(order.payment_status)}</div>
                  </td>
                  <td>
                    <span className={`badge ${statusBadgeClass(order.status)}`}>
                      {humanizeLabel(order.status)}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{formatDateTime(order.created_at)}</td>
                  <td>
                    <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === order.id}
                            onClick={() => changeStatus(order.id, 'confirmed')}
                          >
                            <Check size={14} /> Accept
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={busyId === order.id}
                            onClick={() => setRejectTarget(order)}
                          >
                            <X size={14} /> Reject
                          </button>
                        </>
                      )}
                      {order.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-accent btn-sm"
                            disabled={busyId === order.id}
                            onClick={() => changeStatus(order.id, 'ready_for_pickup')}
                          >
                            <PackageCheck size={14} /> Ready
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            disabled={busyId === order.id}
                            onClick={() => setRejectTarget(order)}
                          >
                            <X size={14} />
                          </button>
                        </>
                      )}
                      {order.status === 'ready_for_pickup' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={busyId === order.id}
                          onClick={() => changeStatus(order.id, 'completed')}
                        >
                          <CheckCheck size={14} /> Complete Pickup
                        </button>
                      )}
                      {['completed', 'cancelled', 'rejected'].includes(order.status) && (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(rejectTarget)}
        title={`Reject order ${rejectTarget?.order_number}?`}
        description="Available inventory will be restored immediately."
        confirmLabel="Reject Order"
        danger
        loading={busyId === rejectTarget?.id}
        onConfirm={() => changeStatus(rejectTarget.id, 'rejected', rejectReason || 'Item unavailable')}
        onClose={() => setRejectTarget(null)}
      >
        <div className="form-group">
          <label className="form-label">Reason (Optional)</label>
          <input
            className="form-input"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="e.g. Sold out in-store"
          />
        </div>
      </ConfirmModal>
    </div>
  );
}
