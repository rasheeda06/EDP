import { Link } from 'react-router-dom';
import { Clock, MapPin, Plus } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import {
  dietaryLabel,
  formatCurrency,
  formatPickupWindow,
  resolveImageUrl,
} from '../../utils/formatters';

export default function FoodCard({ food }) {
  const { addItem } = useCart();
  const { addToast } = useToast();
  const { user } = useAuth();

  const canAddToCart = food.is_available && (!user || user.role === 'customer');

  const handleQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = addItem(food, 1);
    if (added > 0) {
      addToast(`Added "${food.name}" to your cart`);
    } else {
      addToast(`Maximum available quantity already in cart`, 'warning');
    }
  };

  return (
    <article className="food-card animate-fade-up">
      <Link to={`/food/${food.id}`} className="food-card-media">
        <img
          src={resolveImageUrl(food.image_url)}
          alt={food.name}
          loading="lazy"
        />
        <span className="discount-pill">{food.discount_percent}% OFF</span>
        <span className={`stock-pill ${food.quantity_available <= 3 ? 'low' : ''}`}>
          {food.quantity_available > 0 ? `${food.quantity_available} left` : 'Sold Out'}
        </span>
      </Link>

      <div className="food-card-body">
        <div className="food-card-meta">
          <span className="flex gap-sm" style={{ alignItems: 'center' }}>
            <span
              className={`diet-dot ${food.dietary_type}`}
              title={dietaryLabel(food.dietary_type)}
            />
            <span>{food.category_name}</span>
          </span>
          {food.is_sample && <span className="badge badge-neutral" style={{ fontSize: 10, padding: '2px 7px' }}>Sample</span>}
        </div>

        <Link to={`/food/${food.id}`}>
          <h3 className="food-card-title">{food.name}</h3>
        </Link>

        <div className="food-card-restaurant">
          <MapPin size={13} />
          <span>
            {food.restaurant_name} · {food.restaurant_area}
          </span>
        </div>

        <div className="food-card-pickup">
          <Clock size={13} style={{ flexShrink: 0, color: 'var(--orange-600)' }} />
          <span>{formatPickupWindow(food.pickup_start, food.pickup_end)}</span>
        </div>

        <div className="food-card-footer">
          <div>
            <div className="price-block">
              <span className="price-now">{formatCurrency(food.discounted_price)}</span>
              <span className="price-old">{formatCurrency(food.original_price)}</span>
            </div>
            <div className="text-xs text-green font-semibold">
              Save {formatCurrency(food.savings_amount)} / {food.unit_label}
            </div>
          </div>

          {canAddToCart ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleQuickAdd}
              aria-label={`Add ${food.name} to cart`}
            >
              <Plus size={15} />
              Add
            </button>
          ) : (
            <Link to={`/food/${food.id}`} className="btn btn-ghost btn-sm">
              View
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
