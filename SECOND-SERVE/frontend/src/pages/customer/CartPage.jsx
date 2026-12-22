import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Minus,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { orderService } from '../../services/orderService';
import { EmptyState } from '../../components/common/States';
import SafetyBanner from '../../components/common/SafetyBanner';
import { formatCurrency, formatPickupWindow, resolveImageUrl } from '../../utils/formatters';

export default function CartPage() {
  const { items, totals, updateQuantity, removeItem, clearCart } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState('demo_upi');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');

  // Generate an idempotency key per cart snapshot to prevent duplicate submits on double-click
  const cartSignature = useMemo(
    () => items.map((i) => `${i.food_listing_id}:${i.quantity}`).join('|'),
    [items]
  );
  const idempotencyKey = useMemo(
    () => `cart-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cartSignature]
  );

  const restaurantGroups = useMemo(() => {
    const map = new Map();
    items.forEach((item) => {
      if (!map.has(item.restaurant_id)) {
        map.set(item.restaurant_id, { name: item.restaurant_name, area: item.restaurant_area, items: [] });
      }
      map.get(item.restaurant_id).items.push(item);
    });
    return Array.from(map.values());
  }, [items]);

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: '/customer/cart' } });
      return;
    }
    if (user?.role !== 'customer') {
      setError('Please sign in with a customer account to place orders.');
      return;
    }
    setError('');
    setPlacing(true);
    try {
      const payload = {
        items: items.map((i) => ({
          food_listing_id: i.food_listing_id,
          quantity: i.quantity,
        })),
        payment_method: paymentMethod,
        notes,
        idempotency_key: idempotencyKey,
      };
      const res = await orderService.createOrder(payload);
      clearCart();
      addToast('Order confirmed! (Simulated demo payment)');
      const targetId = res.primary_order?.id;
      navigate(targetId ? `/customer/orders/${targetId}` : '/customer/orders', {
        state: { justPlacedOrders: res.orders },
      });
    } catch (err) {
      setError(err.message || 'Could not place your order. Please review your cart.');
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container section">
        <EmptyState
          icon={ShoppingBag}
          title="Your rescue cart is empty"
          description="Explore fresh surplus meals, bakery boxes, and café surprise bags from Bengaluru partners."
          action={
            <Link to="/browse" className="btn btn-primary">
              Browse Available Food
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container section" style={{ paddingTop: 36 }}>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Your Rescue Cart</h1>
        <p className="text-muted text-sm mt-1">
          Review items, pickup deadlines, and place your order with simulated demo checkout.
        </p>
      </div>

      {restaurantGroups.length > 1 && (
        <div className="alert alert-info mb-3">
          Your cart contains items from {restaurantGroups.length} different restaurants. At
          checkout, Second Serve automatically creates a separate pickup order per restaurant inside
          one safe transaction.
        </div>
      )}

      {error && <div className="alert alert-danger mb-3">{error}</div>}

      <div className="detail-grid">
        <div style={{ display: 'grid', gap: 16 }}>
          {items.map((item) => (
            <div className="card" key={item.food_listing_id} style={{ padding: 18 }}>
              <div className="flex gap-md" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <img
                  src={resolveImageUrl(item.image_url)}
                  alt={item.name}
                  style={{ width: 92, height: 74, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div className="text-xs font-semibold text-green">
                    {item.restaurant_name} · {item.restaurant_area}
                  </div>
                  <Link to={`/food/${item.food_listing_id}`} className="font-bold" style={{ fontSize: 16 }}>
                    {item.name}
                  </Link>
                  <div className="text-xs text-muted mt-1">
                    Pickup: {formatPickupWindow(item.pickup_start, item.pickup_end)}
                  </div>
                  <div className="price-block mt-1">
                    <span className="font-bold text-green">
                      {formatCurrency(item.discounted_price)}
                    </span>
                    <span className="price-old">{formatCurrency(item.original_price)}</span>
                    <span className="text-xs text-muted">/ {item.unit_label}</span>
                  </div>
                </div>

                <div className="flex gap-sm" style={{ alignItems: 'center' }}>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food_listing_id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={14} />
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.food_listing_id, item.quantity + 1)}
                      disabled={item.quantity >= item.max_quantity}
                      aria-label="Increase quantity"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => removeItem(item.food_listing_id)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}

          <SafetyBanner compact />
        </div>

        {/* Summary & Demo Checkout */}
        <div className="card">
          <h2 style={{ fontSize: 20, marginBottom: 14 }}>Order Summary</h2>

          <div
            className="alert alert-warning mb-3 text-xs"
            style={{ alignItems: 'center' }}
          >
            <ShieldAlert size={16} style={{ flexShrink: 0 }} />
            <span>
              <strong>DEMO PAYMENT ONLY:</strong> Simulated for college EDP presentation. No real
              bank, card, or UPI gateway is connected and no real money is charged.
            </span>
          </div>

          <div style={{ display: 'grid', gap: 10, fontSize: 14 }} className="mb-3">
            <div className="flex-between">
              <span className="text-muted">Original Retail Value</span>
              <span style={{ textDecoration: 'line-through', color: 'var(--ink-400)' }}>
                {formatCurrency(totals.originalTotal)}
              </span>
            </div>
            <div className="flex-between">
              <span className="text-muted">Surplus Savings</span>
              <span className="font-bold text-green">-{formatCurrency(totals.savings)}</span>
            </div>
            <div className="flex-between">
              <span className="text-muted">Est. Food Rescued</span>
              <span className="font-semibold">~{totals.weightKg.toFixed(2)} kg</span>
            </div>
            <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
            <div className="flex-between" style={{ fontSize: 18, fontWeight: 800 }}>
              <span>Total Payable (Demo)</span>
              <span className="text-green">{formatCurrency(totals.subtotal)}</span>
            </div>
          </div>

          <div className="form-group mb-3">
            <label className="form-label">Select Simulated Payment Method</label>
            <div style={{ display: 'grid', gap: 8 }}>
              {[
                { id: 'demo_upi', label: 'Demo UPI (Simulated)', icon: Smartphone },
                { id: 'demo_card', label: 'Demo Debit/Credit Card', icon: CreditCard },
                { id: 'pay_at_pickup', label: 'Pay at Pickup Counter (Demo)', icon: Store },
              ].map((opt) => {
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${paymentMethod === opt.id ? 'var(--green-800)' : 'var(--border)'}`,
                      background: paymentMethod === opt.id ? 'var(--green-50)' : 'var(--cream-50)',
                      cursor: 'pointer',
                      fontSize: 13.5,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.id}
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id)}
                    />
                    <Icon size={16} />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="form-group mb-3">
            <label className="form-label">Pickup Note (Optional)</label>
            <input
              className="form-input"
              placeholder="e.g. Bringing my own cloth bag"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-accent btn-lg btn-block"
            disabled={placing}
            onClick={handleCheckout}
          >
            {placing ? 'Placing Demo Order...' : `Confirm Demo Order · ${formatCurrency(totals.subtotal)}`}
          </button>

          <button
            type="button"
            className="btn btn-ghost btn-sm btn-block mt-2"
            onClick={clearCart}
            disabled={placing}
          >
            Clear Cart
          </button>
        </div>
      </div>
    </div>
  );
}
