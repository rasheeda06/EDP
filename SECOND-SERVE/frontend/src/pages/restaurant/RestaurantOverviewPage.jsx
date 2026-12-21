import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Leaf,
  PackageCheck,
  Plus,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { restaurantService } from '../../services/restaurantService';
import { useAuth } from '../../context/AuthContext';
import { DailyBarChart, StatusBreakdownChart } from '../../components/charts/AnalyticsCharts';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../utils/formatters';

export default function RestaurantOverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    restaurantService
      .getStats()
      .then((res) => setStats(res))
      .catch((err) => setError(err.message || 'Could not load restaurant stats.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message="Loading restaurant analytics..." />;
  if (error || !stats) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="flex-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>{user?.restaurant?.name || 'Restaurant Dashboard'}</h1>
          <p className="text-muted text-sm mt-1">
            {user?.restaurant?.area} · Monitor recovered revenue, orders, and waste reduction.
          </p>
        </div>
        <div className="flex gap-sm">
          <Link to="/restaurant/orders" className="btn btn-outline btn-sm">
            <ShoppingBag size={15} /> Orders ({stats.pending_orders} pending)
          </Link>
          <Link to="/restaurant/listings/new" className="btn btn-accent btn-sm">
            <Plus size={15} /> Add Surplus Food
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Revenue Recovered</div>
            <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
            <div className="stat-sub">
              {formatCurrency(stats.active_order_value)} in active orders
            </div>
          </div>
          <div className="icon-box"><TrendingUp size={20} /></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Active Listings</div>
            <div className="stat-value">{stats.active_listings}</div>
            <div className="stat-sub">{stats.total_listings} total listed</div>
          </div>
          <div className="icon-box icon-box-green"><PackageCheck size={20} /></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Orders</div>
            <div className="stat-value">{stats.completed_orders}</div>
            <div className="stat-sub">{stats.pending_orders} awaiting confirmation</div>
          </div>
          <div className="icon-box"><ShoppingBag size={20} /></div>
        </div>

        <div className="stat-card">
          <div>
            <div className="stat-label">Waste Avoided</div>
            <div className="stat-value">{stats.food_saved_kg} kg</div>
            <div className="stat-sub">
              {stats.items_rescued} items · ~{stats.co2_avoided_kg} kg CO₂e
            </div>
          </div>
          <div className="icon-box icon-box-green"><Leaf size={20} /></div>
        </div>
      </div>

      <div className="grid grid-2">
        <DailyBarChart
          data={stats.daily_trend}
          metric="revenue"
          title="Daily Recovered Revenue"
          color="green"
        />
        <StatusBreakdownChart
          data={stats.status_breakdown}
          title="Order Status Breakdown"
        />
      </div>

      <div className="card mt-4">
        <DailyBarChart
          data={stats.daily_trend}
          metric="food_saved_kg"
          title="Surplus Food Rescued (kg)"
          color="orange"
        />
      </div>
    </div>
  );
}
