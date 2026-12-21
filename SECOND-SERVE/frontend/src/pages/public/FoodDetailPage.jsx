import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Info,
  MapPin,
  Minus,
  Package,
  Phone,
  Plus,
  ShoppingBag,
  ThermometerSnowflake,
} from 'lucide-react';
import { foodService } from '../../services/foodService';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import SafetyBanner from '../../components/common/SafetyBanner';
import { ErrorState, LoadingState } from '../../components/common/States';
import {
  dietaryLabel,
  formatCurrency,
  formatDateTime,
  formatPickupWindow,
  humanizeLabel,
  resolveImageUrl,
  statusBadgeClass,
} from '../../utils/formatters';

export default function FoodDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { addToast } = useToast();
  const { user } = useAuth();

  const [food, setFood] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    foodService
      .getFoodDetail(id)
      .then((res) => {
        setFood(res.food);
        setQty(1);
      })
      .catch((err) => setError(err.message || 'Listing not found.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="container section">
        <LoadingState message="Loading food details..." />
      </div>
    );
  }

  if (error || !food) {
    return (
      <div className="container section">
        <ErrorState message={error || 'Listing not found.'} onRetry={() => navigate('/browse')} />
      </div>
    );
  }

  const canOrder = food.is_available && (!user || user.role === 'customer');

  const handleAddToCart = () => {
    const added = addItem(food, qty);
    if (added > 0) {
      addToast(`Added ${added} × ${food.name} to cart`);
    } else {
      addToast('Maximum available stock already in your cart', 'warning');
    }
  };

  return (
    <div className="section" style={{ paddingTop: 32 }}>
      <div className="container">
        <Link
          to="/browse"
          className="btn btn-ghost btn-sm mb-4"
        >
          <ArrowLeft size={15} /> Back to Browse Food
        </Link>

        <div className="detail-grid">
          <div>
            <div className="detail-img">
              <img src={resolveImageUrl(food.image_url)} alt={food.name} />
            </div>

            <div className="card mt-4">
              <h3 style={{ fontSize: 18, marginBottom: 14 }}>
                Ingredients, Allergens &amp; Storage
              </h3>

              <div className="mb-3">
                <div className="text-xs font-bold text-muted" style={{ textTransform: 'uppercase' }}>
                  Ingredients (Restaurant-Provided)
                </div>
                <p className="text-sm mt-1">{food.ingredients}</p>
              </div>

              <div className="alert alert-warning mb-3">
                <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Allergens:</strong> {food.allergens}
                </div>
              </div>

              <div className="flex gap-sm text-sm" style={{ alignItems: 'flex-start', color: 'var(--ink-700)' }}>
                <ThermometerSnowflake size={17} style={{ flexShrink: 0, marginTop: 2, color: 'var(--green-700)' }} />
                <div>
                  <strong>Storage Instructions:</strong> {food.storage_instructions || 'Refrigerate promptly after pickup.'}
                </div>
              </div>

              <p className="text-xs text-muted mt-3 flex gap-sm" style={{ alignItems: 'center' }}>
                <Info size={14} />
                Restaurant partner is responsible for accuracy of all food safety and allergen disclosures.
              </p>
            </div>
          </div>

          <div className="card">
            <div className="flex gap-sm" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
              <span className="badge badge-green">{food.category_name}</span>
              <span className={`badge ${statusBadgeClass(food.effective_status)}`}>
                {humanizeLabel(food.effective_status)}
              </span>
              <span className="badge badge-orange">{food.discount_percent}% OFF</span>
              {food.is_sample && <span className="badge badge-neutral">Sample Data</span>}
            </div>

            <h1 style={{ fontSize: 'clamp(26px, 3vw, 34px)' }}>{food.name}</h1>

            <div className="flex gap-sm mt-2" style={{ alignItems: 'center' }}>
              <span className={`diet-dot ${food.dietary_type}`} />
              <span className="text-sm font-semibold">{dietaryLabel(food.dietary_type)}</span>
              <span className="text-muted">•</span>
              <span className="text-sm text-muted">
                Unit: {food.unit_label} (~{food.estimated_weight_kg} kg)
              </span>
            </div>

            <p className="mt-3 text-muted" style={{ fontSize: 15 }}>
              {food.description}
            </p>

            <div
              className="mt-4"
              style={{
                padding: '18px 20px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--green-50)',
                border: '1px solid var(--green-200)',
              }}
            >
              <div className="price-block">
                <span style={{ fontSize: 32, fontWeight: 800, color: 'var(--green-900)' }}>
                  {formatCurrency(food.discounted_price)}
                </span>
                <span className="price-old" style={{ fontSize: 18 }}>
                  {formatCurrency(food.original_price)}
                </span>
              </div>
              <div className="text-sm font-bold text-green mt-1">
                You save {formatCurrency(food.savings_amount)} per {food.unit_label}!
              </div>
              <div className="text-xs text-muted mt-1 flex gap-sm" style={{ alignItems: 'center' }}>
                <Package size={14} />
                {food.quantity_available > 0
                  ? `${food.quantity_available} ${food.quantity_available === 1 ? 'unit' : 'units'} remaining`
                  : 'Currently sold out'}
              </div>
            </div>

            {canOrder ? (
              <div className="flex gap-md mt-4" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="qty-stepper">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    disabled={qty <= 1}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={15} />
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(food.quantity_available, q + 1))}
                    disabled={qty >= food.quantity_available}
                    aria-label="Increase quantity"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-accent btn-lg"
                  style={{ flex: 1, minWidth: 180 }}
                  onClick={handleAddToCart}
                >
                  <ShoppingBag size={18} />
                  Add to Cart · {formatCurrency(food.discounted_price * qty)}
                </button>
              </div>
            ) : (
              <div className="alert alert-info mt-4">
                {user?.role !== 'customer' && user
                  ? 'Log in with a customer account to add surplus food to your cart.'
                  : 'This listing is currently unavailable for ordering.'}
              </div>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '24px 0' }} />

            <h3 style={{ fontSize: 17, marginBottom: 12 }}>Pickup Details</h3>
            <div style={{ display: 'grid', gap: 10 }} className="text-sm">
              <div className="flex gap-sm" style={{ alignItems: 'flex-start' }}>
                <Clock size={16} style={{ color: 'var(--orange-600)', marginTop: 3, flexShrink: 0 }} />
                <div>
                  <strong>Pickup Window:</strong> {formatPickupWindow(food.pickup_start, food.pickup_end)}
                </div>
              </div>
              <div className="flex gap-sm" style={{ alignItems: 'flex-start' }}>
                <AlertTriangle size={16} style={{ color: 'var(--warning)', marginTop: 3, flexShrink: 0 }} />
                <div>
                  <strong>Safe Consume-By Deadline:</strong> {formatDateTime(food.consume_by)}
                </div>
              </div>
              <div className="flex gap-sm" style={{ alignItems: 'flex-start' }}>
                <MapPin size={16} style={{ color: 'var(--green-700)', marginTop: 3, flexShrink: 0 }} />
                <div>
                  <strong>{food.restaurant_name}</strong>
                  <div className="text-muted">{food.restaurant_address}</div>
                  {food.restaurant_pickup_notes && (
                    <div className="text-xs text-muted mt-1">
                      Note: {food.restaurant_pickup_notes}
                    </div>
                  )}
                </div>
              </div>
              {food.restaurant_phone && (
                <div className="flex gap-sm" style={{ alignItems: 'center' }}>
                  <Phone size={15} style={{ color: 'var(--green-700)' }} />
                  <span>{food.restaurant_phone}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <SafetyBanner />
        </div>
      </div>
    </div>
  );
}
