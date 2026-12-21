import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import { foodService } from '../../services/foodService';
import FoodCard from '../../components/food/FoodCard';
import SafetyBanner from '../../components/common/SafetyBanner';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States';

export default function BrowseFoodPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    category: searchParams.get('category') || 'all',
    restaurant_id: searchParams.get('restaurant_id') || 'all',
    dietary: searchParams.get('dietary') || 'all',
    max_price: searchParams.get('max_price') || '',
    sort: searchParams.get('sort') || 'pickup_soon',
  });

  useEffect(() => {
    Promise.all([foodService.getCategories(), foodService.getRestaurants()])
      .then(([catRes, restRes]) => {
        setCategories(catRes.categories || []);
        setRestaurants(restRes.restaurants || []);
      })
      .catch(() => {});
  }, []);

  const fetchFoods = async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const res = await foodService.browseFoods(activeFilters);
      setFoods(res.foods || []);
    } catch (err) {
      setError(err.message || 'Could not fetch surplus food listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchFoods(filters);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [filters]);

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    const params = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v && v !== 'all' && v !== 'pickup_soon') params[k] = v;
    });
    setSearchParams(params, { replace: true });
  };

  const resetFilters = () => {
    const cleared = {
      search: '',
      category: 'all',
      restaurant_id: 'all',
      dietary: 'all',
      max_price: '',
      sort: 'pickup_soon',
    };
    setFilters(cleared);
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="section" style={{ paddingTop: 40 }}>
      <div className="container">
        <div className="mb-4">
          <span className="eyebrow">Live Marketplace</span>
          <h1 style={{ fontSize: 'clamp(30px, 3.6vw, 42px)' }}>Browse available surplus food</h1>
          <p className="text-muted mt-1">
            Only safe, active listings before their pickup deadline are displayed below. All
            partner restaurants shown are fictional Bengaluru sample data for EDP demonstration.
          </p>
        </div>

        {/* Category Quick Pills */}
        <div className="category-strip mb-3">
          <button
            type="button"
            className={`chip ${filters.category === 'all' ? 'active' : ''}`}
            onClick={() => updateFilter('category', 'all')}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              type="button"
              key={cat.id}
              className={`chip ${filters.category === cat.slug ? 'active' : ''}`}
              onClick={() => updateFilter('category', cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <div className="filter-bar mb-4">
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-400)',
              }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: 38 }}
              placeholder="Search food or restaurant..."
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
            />
          </div>

          <select
            className="form-select"
            value={filters.restaurant_id}
            onChange={(e) => updateFilter('restaurant_id', e.target.value)}
            aria-label="Filter by restaurant"
          >
            <option value="all">All Restaurants</option>
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            className="form-select"
            value={filters.dietary}
            onChange={(e) => updateFilter('dietary', e.target.value)}
            aria-label="Filter by dietary type"
          >
            <option value="all">All Diets</option>
            <option value="veg">Vegetarian</option>
            <option value="vegan">Vegan</option>
            <option value="egg">Contains Egg</option>
            <option value="non-veg">Non-Veg</option>
          </select>

          <select
            className="form-select"
            value={filters.max_price}
            onChange={(e) => updateFilter('max_price', e.target.value)}
            aria-label="Filter by max price"
          >
            <option value="">Any Price</option>
            <option value="120">Under ₹120</option>
            <option value="160">Under ₹160</option>
            <option value="200">Under ₹200</option>
            <option value="300">Under ₹300</option>
          </select>

          <select
            className="form-select"
            value={filters.sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            aria-label="Sort listings"
          >
            <option value="pickup_soon">Pickup Soonest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="discount">Highest Discount</option>
            <option value="newest">Newest Listed</option>
          </select>
        </div>

        <div className="flex-between mb-3" style={{ flexWrap: 'wrap' }}>
          <span className="text-sm text-muted font-semibold">
            {loading ? 'Searching...' : `${foods.length} surplus ${foods.length === 1 ? 'listing' : 'listings'} available`}
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>
            <RotateCcw size={14} /> Reset Filters
          </button>
        </div>

        {loading ? (
          <LoadingState message="Fetching live surplus deals..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => fetchFoods(filters)} />
        ) : foods.length === 0 ? (
          <EmptyState
            title="No matching surplus food found"
            description="Try adjusting your search keywords, category, restaurant, or maximum price filter."
            action={
              <button type="button" className="btn btn-primary btn-sm" onClick={resetFilters}>
                Show All Listings
              </button>
            }
          />
        ) : (
          <div className="grid grid-3">
            {foods.map((food) => (
              <FoodCard key={food.id} food={food} />
            ))}
          </div>
        )}

        <div className="mt-4">
          <SafetyBanner />
        </div>
      </div>
    </div>
  );
}
