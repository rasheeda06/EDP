import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency, formatDateTime, humanizeLabel, statusBadgeClass } from '../../utils/formatters';

const TABS = ['all', 'pending', 'confirmed', 'ready_for_pickup', 'completed', 'cancelled', 'rejected'];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getOrders(status);
      setOrders(res.orders || []);
    } catch (err) {
      setError(err.message || 'Could not load orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Order Management</h1>
        <p className="text-muted text-sm mt-1">Monitor all marketplace orders and pickup statuses.</p>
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
        <LoadingState message="Loading orders..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Customer</th>
                <th>Restaurant</th>
                <th>Amount / Savings</th>
                <th>Food Saved</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="font-bold">{o.order_number}</td>
                  <td>
                    <div>{o.customer_name}</div>
                    <div className="text-xs text-muted">{o.customer_email}</div>
                  </td>
                  <td>{o.restaurant_name}</td>
                  <td>
                    <div className="font-bold">{formatCurrency(o.total_amount)}</div>
                    <div className="text-xs text-green">Saved {formatCurrency(o.total_savings)}</div>
                  </td>
                  <td>{o.estimated_food_saved_kg} kg</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(o.status)}`}>
                      {humanizeLabel(o.status)}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{formatDateTime(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
