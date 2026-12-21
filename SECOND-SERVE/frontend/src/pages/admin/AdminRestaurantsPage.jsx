import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingState } from '../../components/common/States';

export default function AdminRestaurantsPage() {
  const { addToast } = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getRestaurants(search);
      setRestaurants(res.restaurants || []);
    } catch (err) {
      setError(err.message || 'Could not load restaurants.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleActive = async (r) => {
    try {
      await adminService.updateRestaurant(r.id, { is_active: !r.is_active });
      addToast(`${r.name} ${r.is_active ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) {
      addToast(err.message || 'Action failed.', 'error');
    }
  };

  return (
    <div>
      <div className="flex-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Restaurant Management</h1>
          <p className="text-muted text-sm mt-1">View, search, and manage partner restaurants.</p>
        </div>
        <div style={{ position: 'relative', minWidth: 260 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
          <input className="form-input" style={{ paddingLeft: 36 }} placeholder="Search restaurants..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading restaurants..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Restaurant</th>
                <th>Owner</th>
                <th>Area</th>
                <th>Listings</th>
                <th>Orders</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {restaurants.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="font-bold">{r.name}</div>
                    <div className="text-xs text-muted">{r.cuisine_type}</div>
                  </td>
                  <td>
                    <div className="text-sm">{r.owner_name}</div>
                    <div className="text-xs text-muted">{r.owner_email}</div>
                  </td>
                  <td>{r.area}</td>
                  <td>{r.active_listings_count} / {r.total_listings_count}</td>
                  <td>{r.total_orders_count}</td>
                  <td>
                    <span className={`badge ${r.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {r.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${r.is_active ? 'btn-danger-outline' : 'btn-primary'}`}
                      onClick={() => toggleActive(r)}
                    >
                      {r.is_active ? 'Deactivate' : 'Activate'}
                    </button>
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
