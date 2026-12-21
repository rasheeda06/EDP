import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { ErrorState, LoadingState } from '../../components/common/States';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export default function AdminCustomersPage() {
  const { addToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getCustomers(search);
      setCustomers(res.customers || []);
    } catch (err) {
      setError(err.message || 'Could not load customers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleStatus = async (c) => {
    try {
      await adminService.toggleUserStatus(c.id, !c.is_active);
      addToast(`Customer ${c.is_active ? 'deactivated' : 'activated'}.`);
      load();
    } catch (err) {
      addToast(err.message || 'Action failed.', 'error');
    }
  };

  return (
    <div>
      <div className="flex-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>Customer Management</h1>
          <p className="text-muted text-sm mt-1">Manage registered customer accounts.</p>
        </div>
        <div style={{ position: 'relative', minWidth: 260 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
          <input className="form-input" style={{ paddingLeft: 36 }} placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading customers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Phone</th>
                <th>Orders</th>
                <th>Completed Spend</th>
                <th>Joined</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div className="font-bold">{c.full_name}</div>
                    <div className="text-xs text-muted">{c.email}</div>
                  </td>
                  <td>{c.phone || '—'}</td>
                  <td>{c.orders_count}</td>
                  <td>{formatCurrency(c.total_spent)}</td>
                  <td className="text-xs text-muted">{formatDateTime(c.created_at)}</td>
                  <td>
                    <span className={`badge ${c.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {c.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${c.is_active ? 'btn-danger-outline' : 'btn-primary'}`}
                      onClick={() => toggleStatus(c)}
                    >
                      {c.is_active ? 'Deactivate' : 'Activate'}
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
