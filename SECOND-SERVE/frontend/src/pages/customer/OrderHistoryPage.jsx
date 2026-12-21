import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, ReceiptText } from 'lucide-react';
import { orderService } from '../../services/orderService';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency, formatDateTime, humanizeLabel, statusBadgeClass } from '../../utils/formatters';

const STATUS_TABS = ['all', 'pending', 'confirmed', 'ready_for_pickup', 'completed', 'cancelled', 'rejected'];

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = async (filterStatus) => {
    setLoading(true);
    setError('');
    try {
      const res = await orderService.getMyOrders(filterStatus);
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders(status);
  }, [status]);

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Order History</h1>
        <p className="text-muted text-sm mt-1">
          View your pickup codes, savings, simulated payment status, and cancel eligible orders.
        </p>
      </div>

      <div className="category-strip mb-3">
        {STATUS_TABS.map((tab) => (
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
        <LoadingState message="Loading your order history..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadOrders(status)} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders found"
          description={status === 'all' ? 'Place your first surplus food order to see it here.' : `You have no ${humanizeLabel(status)} orders.`}
          action={<Link to="/browse" className="btn btn-primary btn-sm">Browse Food</Link>}
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Restaurant</th>
                <th>Items</th>
                <th>Pickup Code</th>
                <th>Total / Savings</th>
                <th>Status</th>
                <th>Placed On</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="font-bold">{order.order_number}</td>
                  <td>
                    <div className="font-semibold">{order.restaurant_name}</div>
                    <div className="text-xs text-muted">{order.restaurant_area}</div>
                  </td>
                  <td>{order.items_count}</td>
                  <td>
                    <span className="badge badge-neutral" style={{ letterSpacing: '0.1em' }}>
                      {order.pickup_code}
                    </span>
                  </td>
                  <td>
                    <div className="font-bold">{formatCurrency(order.total_amount)}</div>
                    <div className="text-xs text-green">Saved {formatCurrency(order.total_savings)}</div>
                  </td>
                  <td>
                    <span className={`badge ${statusBadgeClass(order.status)}`}>
                      {humanizeLabel(order.status)}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{formatDateTime(order.created_at)}</td>
                  <td>
                    <Link to={`/customer/orders/${order.id}`} className="btn btn-outline btn-sm">
                      <Eye size={14} /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
