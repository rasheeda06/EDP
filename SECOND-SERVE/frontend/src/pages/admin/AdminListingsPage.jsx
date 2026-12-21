import { useEffect, useState } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import { ErrorState, LoadingState } from '../../components/common/States';
import {
  formatCurrency,
  humanizeLabel,
  resolveImageUrl,
  statusBadgeClass,
} from '../../utils/formatters';

export default function AdminListingsPage() {
  const { addToast } = useToast();
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getListings({ search, status });
      setListings(res.listings || []);
    } catch (err) {
      setError(err.message || 'Could not load listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(load, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  const togglePause = async (item) => {
    const next = item.status === 'paused' ? 'active' : 'paused';
    try {
      await adminService.updateListingStatus(item.id, { status: next });
      addToast(`Listing set to ${next}.`);
      load();
    } catch (err) {
      addToast(err.message || 'Could not update listing.', 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await adminService.deleteListing(deleteTarget.id);
      addToast('Listing deleted.');
      setDeleteTarget(null);
      load();
    } catch (err) {
      addToast(err.message || 'Could not delete listing.', 'error');
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Food Listing Management</h1>
        <p className="text-muted text-sm mt-1">Moderate surplus food listings across all partners.</p>
      </div>

      <div className="flex gap-md mb-3" style={{ flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 360 }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }} />
          <input className="form-input" style={{ paddingLeft: 36 }} placeholder="Search food listings..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="form-select" style={{ width: 'auto', minWidth: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
          <option value="sold_out">Sold Out</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading all listings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Restaurant</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listings.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="flex gap-sm" style={{ alignItems: 'center' }}>
                      <img src={resolveImageUrl(item.image_url)} alt={item.name} className="table-thumb" />
                      <div>
                        <div className="font-bold">{item.name}</div>
                        <div className="text-xs text-muted">{item.category_name}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>{item.restaurant_name}</div>
                    <div className="text-xs text-muted">{item.restaurant_area}</div>
                  </td>
                  <td>
                    <div className="font-bold text-green">{formatCurrency(item.discounted_price)}</div>
                    <div className="text-xs price-old">{formatCurrency(item.original_price)}</div>
                  </td>
                  <td>{item.quantity_available}</td>
                  <td>
                    <span className={`badge ${statusBadgeClass(item.effective_status)}`}>
                      {humanizeLabel(item.effective_status)}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-sm">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => togglePause(item)}>
                        {item.status === 'paused' ? 'Resume' : 'Pause'}
                      </button>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => setDeleteTarget(item)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Remove listing?"
        description={`Remove "${deleteTarget?.name}" from the platform?`}
        confirmLabel="Remove"
        danger
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
