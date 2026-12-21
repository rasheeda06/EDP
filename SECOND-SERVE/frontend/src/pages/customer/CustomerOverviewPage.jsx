import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Leaf, ReceiptText, ShoppingBag, Sparkles, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { orderService } from '../../services/orderService';
import { LoadingState } from '../../components/common/States';
import { formatCurrency, formatDateTime, humanizeLabel, statusBadgeClass } from '../../utils/formatters';

export default function CustomerOverviewPage() {
  const { user } = useAuth();
  const { totals } = useCart();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    orderService
      .getMyOrders()
      .then((res) => setOrders(res.orders || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState message="Loading your dashboard..." />;

  const activeOrders = orders.filter((o) =>
    ['pending', 'confirmed', 'ready_for_pickup'].includes(o.status)
  );
  const completedOrders = orders.filter((o) => o.status === 'completed');
  const totalSavings = orders
    .filter((o) => !['cancelled', 'rejected'].includes(o.status))
    .reduce((sum, o) => sum + o.total_savings, 0);
  const foodSavedKg = completedOrders.reduce((sum, o) => sum + o.estimated_food_saved_kg, 0);

  return (
    <div>
      <div className="flex-between mb-4" style={{ flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Hello, {user?.full_name?.split(' ')[0]}!</h1>
          <p className="text-muted text-sm mt-1">
            Track your active pickups, savings, and rescued surplus meals.
          </p>
        </div>
        <div className="flex gap-sm">
          <Link to="/browse" className="btn btn-primary btn-sm">
            <Sparkles size={15} /> Browse Surplus Food
          </Link>
          <Link to="/customer/cart" className="btn btn-accent btn-sm">
            <ShoppingBag size={15} /> Cart ({totals.count})
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Active Orders</div>
            <div className="stat-value">{activeOrders.length}</div>
            <div className="stat-sub">Ready or upcoming pickups</div>
          </div>
          <div className="icon-box"><ShoppingBag size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{orders.length}</div>
            <div className="stat-sub">{completedOrders.length} completed</div>
          </div>
          <div className="icon-box icon-box-green"><ReceiptText size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Money Saved</div>
            <div className="stat-value">{formatCurrency(totalSavings)}</div>
            <div className="stat-sub">vs. original menu price</div>
          </div>
          <div className="icon-box"><Wallet size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Food Saved</div>
            <div className="stat-value">{foodSavedKg.toFixed(1)} kg</div>
            <div className="stat-sub">Completed pickups</div>
          </div>
          <div className="icon-box icon-box-green"><Leaf size={20} /></div>
        </div>
      </div>

      <div className="card">
        <div className="flex-between mb-3">
          <h3 style={{ fontSize: 18 }}>Recent Orders</h3>
          <Link to="/customer/orders" className="text-sm font-bold text-green">
            View All Orders
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="text-muted text-sm">
            You haven’t placed any orders yet.{' '}
            <Link to="/browse" className="text-green font-bold">
              Browse available surplus food
            </Link>{' '}
            to get started!
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Restaurant</th>
                  <th>Pickup Code</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link to={`/customer/orders/${order.id}`} className="font-bold text-green">
                        {order.order_number}
                      </Link>
                    </td>
                    <td>{order.restaurant_name}</td>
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
                    <td className="text-muted text-xs">{formatDateTime(order.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
