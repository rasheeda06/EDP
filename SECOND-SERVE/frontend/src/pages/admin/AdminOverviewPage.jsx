import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Leaf,
  Package,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from 'lucide-react';
import { adminService } from '../../services/adminService';
import { DailyBarChart, StatusBreakdownChart } from '../../components/charts/AnalyticsCharts';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../utils/formatters';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    setError('');
    adminService
      .getStats()
      .then((res) => setStats(res))
      .catch((err) => setError(err.message || 'Could not load admin statistics.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState message="Loading platform analytics..." />;
  if (error || !stats) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Platform Overview</h1>
        <p className="text-muted text-sm mt-1">
          Real-time snapshot across customers, partner kitchens, food listings, orders, and
          sustainability impact.
        </p>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Customers</div>
            <div className="stat-value">{stats.total_customers}</div>
            <div className="stat-sub">Registered accounts</div>
          </div>
          <div className="icon-box icon-box-green"><Users size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Restaurants</div>
            <div className="stat-value">{stats.total_restaurants}</div>
            <div className="stat-sub">{stats.active_restaurants} active</div>
          </div>
          <div className="icon-box"><Store size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Food Listings</div>
            <div className="stat-value">{stats.total_listings}</div>
            <div className="stat-sub">{stats.active_listings} active now</div>
          </div>
          <div className="icon-box icon-box-green"><Package size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Total Orders</div>
            <div className="stat-value">{stats.total_orders}</div>
            <div className="stat-sub">{stats.completed_orders} completed</div>
          </div>
          <div className="icon-box"><ShoppingBag size={20} /></div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div>
            <div className="stat-label">Completed Revenue (Demo)</div>
            <div className="stat-value">{formatCurrency(stats.total_revenue)}</div>
            <div className="stat-sub">Recovered by partners</div>
          </div>
          <div className="icon-box icon-box-green"><CheckCircle2 size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Customer Savings</div>
            <div className="stat-value">{formatCurrency(stats.total_customer_savings)}</div>
            <div className="stat-sub">Completed orders</div>
          </div>
          <div className="icon-box"><Wallet size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Surplus Food Saved</div>
            <div className="stat-value">{stats.food_saved_kg} kg</div>
            <div className="stat-sub">{stats.items_rescued} items rescued</div>
          </div>
          <div className="icon-box icon-box-green"><Leaf size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-label">Est. CO₂e Avoided</div>
            <div className="stat-value">{stats.co2_avoided_kg} kg</div>
            <div className="stat-sub">~2.5 kg CO₂e / kg food</div>
          </div>
          <div className="icon-box"><Leaf size={20} /></div>
        </div>
      </div>

      <div className="grid grid-2">
        <DailyBarChart
          data={stats.daily_trend}
          metric="orders"
          title="Daily Orders (Last 7 Days)"
          color="green"
        />
        <StatusBreakdownChart
          data={stats.status_breakdown}
          title="Platform Order Status Breakdown"
        />
      </div>

      <div className="mt-4">
        <DailyBarChart
          data={stats.daily_trend}
          metric="food_saved_kg"
          title="Daily Surplus Food Saved (kg)"
          color="orange"
        />
      </div>
    </div>
  );
}
