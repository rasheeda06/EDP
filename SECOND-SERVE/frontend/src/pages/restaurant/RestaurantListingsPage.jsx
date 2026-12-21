import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Edit3, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import { restaurantService } from '../../services/restaurantService';
import { useToast } from '../../context/ToastContext';
import ConfirmModal from '../../components/common/ConfirmModal';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';
import {
  formatCurrency,
  formatDateTime,
  humanizeLabel,
  resolveImageUrl,
  statusBadgeClass,
} from '../../utils/formatters';

export default function RestaurantListingsPage() {
  const { addToast } = useToast();
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadListings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await restaurantService.getListings({ status, search });
      setListings(res.listings || []);
    } catch (err) {
      setError(err.message || 'Could not load listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(loadListings, 200);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, search]);

  const handleSoldOut = async (item) => {
    try {
      await restaurantService.markSoldOut(item.id);
      addToast(`Marked "${item.name}" as sold out.`);
      loadListings();
    } catch (err) {
      addToast(err.message || 'Could not update listing.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await restaurantService.deleteListing(deleteTarget.id);
      addToast(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadListings();
    } catch (err) {
      addToast(err.message || 'Could not delete listing.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="flex-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 28 }}>My Food Listings</h1>
          <p className="text-muted text-sm mt-1">
            Add, edit, mark sold out, or remove your restaurant’s surplus food listings.
          </p>
        </div>
        <Link to="/restaurant/listings/new" className="btn btn-accent">
          <Plus size={16} /> Add Surplus Food
        </Link>
      </div>

      <div className="flex gap-md mb-3" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 380 }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-400)' }}
          />
          <input
            className="form-input"
            style={{ paddingLeft: 36 }}
            placeholder="Search listings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-select" style={{ width: 'auto', minWidth: 160 }} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="sold_out">Sold Out</option>
          <option value="paused">Paused</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading your food listings..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadListings} />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No listings yet"
          description="Create your first surplus food listing so local customers can rescue it before closing."
          action={
            <Link to="/restaurant/listings/new" className="btn btn-primary btn-sm">
              <Plus size={15} /> Create Listing
            </Link>
          }
        />
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Food Item</th>
                <th>Category</th>
                <th>Pricing</th>
                <th>Qty Left</th>
                <th>Pickup Deadline</th>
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
                        <div className="text-xs text-muted">{item.unit_label}</div>
                      </div>
                    </div>
                  </td>
                  <td>{item.category_name}</td>
                  <td>
                    <div className="font-bold text-green">{formatCurrency(item.discounted_price)}</div>
                    <div className="text-xs price-old">{formatCurrency(item.original_price)}</div>
                  </td>
                  <td className="font-semibold">
                    {item.quantity_available} / {item.initial_quantity}
                  </td>
                  <td className="text-xs text-muted">
                    <div>End: {formatDateTime(item.pickup_end)}</div>
                    <div>Use by: {formatDateTime(item.consume_by)}</div>
                  </td>
                  <td>
                    <span className={`badge ${statusBadgeClass(item.effective_status)}`}>
                      {humanizeLabel(item.effective_status)}
                    </span>
                  </td>
                  <td>
                    <div className="flex gap-sm">
                      <Link
                        to={`/restaurant/listings/${item.id}/edit`}
                        className="btn btn-ghost btn-sm"
                        title="Edit listing"
                      >
                        <Edit3 size={14} />
                      </Link>
                      {item.effective_status === 'active' && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          title="Mark sold out"
                          onClick={() => handleSoldOut(item)}
                        >
                          <Ban size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        title="Delete listing"
                        onClick={() => setDeleteTarget(item)}
                      >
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
        title="Delete this listing?"
        description={`"${deleteTarget?.name}" will be permanently removed from your dashboard and marketplace.`}
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
