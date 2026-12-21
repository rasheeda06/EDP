import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  HeartHandshake,
  Leaf,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import heroSpread from '../../assets/hero_spread.jpg';
import { foodService } from '../../services/foodService';
import FoodCard from '../../components/food/FoodCard';
import SafetyBanner from '../../components/common/SafetyBanner';
import { LoadingState } from '../../components/common/States';
import { formatCurrency } from '../../utils/formatters';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Aarav M.',
    role: 'College Student, Koramangala (Sample)',
    quote:
      'I picked up a fresh pastry box from Koramangala Crumb Bakery for ₹179 instead of ₹420. Great quality and zero food wasted!',
  },
  {
    name: 'Neha S.',
    role: 'Working Professional, Indiranagar (Sample)',
    quote:
      'Knowing the exact pickup window, ingredients, and allergens makes ordering dinner after work effortless and budget-friendly.',
  },
  {
    name: 'Prashanth K.',
    role: 'Fictional Bakery Partner, MG Road (Sample)',
    quote:
      'Instead of throwing away unsold croissants at closing, we recover costs and welcome new neighbourhood regulars every week.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [featured, setFeatured] = useState([]);
  const [categories, setCategories] = useState([]);
  const [impact, setImpact] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [featuredRes, catRes, impactRes] = await Promise.all([
          foodService.browseFoods({ featured: 'true', limit: 6 }),
          foodService.getCategories(),
          foodService.getImpactStats(),
        ]);
        if (!active) return;
        setFeatured(featuredRes.foods || []);
        setCategories(catRes.categories || []);
        setImpact(impactRes);
      } catch {
        // Keep page rendered gracefully even if API is momentarily unavailable
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?search=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div>
      {/* Hero */}
      <section className="hero">
        <div className="container hero-grid">
          <div className="animate-fade-up">
            <span className="eyebrow eyebrow-orange">
              <Sparkles size={13} /> Bengaluru Surplus Food Marketplace (EDP Demo)
            </span>
            <h1 className="hero-title">
              Good Food Deserves <span>Another Chance.</span>
            </h1>
            <p className="hero-lead">
              Rescue delicious, safe surplus meals from local restaurants, bakeries, and cafés
              before their pickup deadline — at up to <strong>60% off</strong>.
            </p>

            <form className="hero-search" onSubmit={handleSearch}>
              <Search size={19} style={{ color: 'var(--ink-400)', flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Search croissants, biryani, bowls, or restaurant..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-accent">
                Find Food
              </button>
            </form>

            <div className="hero-metrics">
              <div>
                <div className="hero-metric-val">
                  {impact ? `${impact.active_listings}+` : '12+'}
                </div>
                <div className="hero-metric-lbl">Live Deals Today</div>
              </div>
              <div>
                <div className="hero-metric-val">
                  {impact ? `${impact.partner_restaurants}` : '5'}
                </div>
                <div className="hero-metric-lbl">Partner Kitchens</div>
              </div>
              <div>
                <div className="hero-metric-val">Up to 60%</div>
                <div className="hero-metric-lbl">Customer Savings</div>
              </div>
            </div>
          </div>

          <div className="hero-visual animate-fade-up">
            <div className="hero-image-wrap">
              <img
                src={heroSpread}
                alt="Freshly baked artisan croissants, sourdough bread, and healthy bowls on a warm cream table"
              />
            </div>

            <div className="hero-float-top">
              <Leaf size={16} />
              {impact ? `${impact.food_saved_kg} kg food saved` : 'Cutting food waste'}
            </div>

            <div className="hero-float-card">
              <div className="icon-box">
                <TrendingDown size={22} />
              </div>
              <div>
                <div className="font-bold" style={{ fontSize: 15 }}>
                  Safe &amp; Same-Day Pickup
                </div>
                <div className="text-xs text-muted">
                  Clear allergens &amp; consume-by times on every box
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse Categories Strip */}
      <section className="section-sm section-cream" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div className="flex-between mb-3" style={{ flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 22 }}>Browse by category</h2>
            <Link to="/browse" className="text-green font-bold text-sm flex gap-sm" style={{ alignItems: 'center' }}>
              View all listings <ArrowRight size={15} />
            </Link>
          </div>
          <div className="category-strip">
            <Link to="/browse" className="chip active">
              All Surplus Deals
            </Link>
            {categories.map((cat) => (
              <Link key={cat.id} to={`/browse?category=${cat.slug}`} className="chip">
                {cat.name}
                <span className="badge badge-green" style={{ padding: '2px 7px', fontSize: 11 }}>
                  {cat.active_count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Discounted Food */}
      <section className="section section-white">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Fresh Surplus Picks</span>
              <h2 className="section-title">Featured discounted food</h2>
              <p className="section-subtitle">
                Fictional sample listings from partner Bengaluru bakeries, cafés, and kitchens —
                all available for same-day demo pickup.
              </p>
            </div>
            <Link to="/browse" className="btn btn-outline">
              Browse All Food <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <LoadingState message="Loading fresh surplus listings..." />
          ) : featured.length === 0 ? (
            <div className="card text-muted" style={{ textAlign: 'center' }}>
              No featured surplus boxes are currently active. Check the Browse Food page soon!
            </div>
          ) : (
            <div className="grid grid-3">
              {featured.map((food) => (
                <FoodCard key={food.id} food={food} />
              ))}
            </div>
          )}

          <div className="mt-4">
            <SafetyBanner compact />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header center">
            <span className="eyebrow">Simple 3-Step Rescue</span>
            <h2 className="section-title">How Second Serve works</h2>
            <p className="section-subtitle">
              Rescuing quality surplus food takes less than two minutes from browsing to pickup.
            </p>
          </div>

          <div className="grid grid-3">
            <div className="step-card">
              <div className="step-num">1</div>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>Discover Nearby Surplus</h3>
              <p className="text-muted text-sm">
                Search local bakeries, cafés, and kitchens by category, dietary preference, price,
                and Bengaluru neighbourhood. Review ingredients, allergens, and pickup windows.
              </p>
            </div>
            <div className="step-card">
              <div className="step-num">2</div>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>Reserve at a Discount</h3>
              <p className="text-muted text-sm">
                Add eligible boxes to your cart and place your order with our simulated demo
                checkout. Inventory updates instantly so food is never oversold.
              </p>
            </div>
            <div className="step-card">
              <div className="step-num">3</div>
              <h3 style={{ fontSize: 20, marginBottom: 8 }}>Pick Up &amp; Enjoy</h3>
              <p className="text-muted text-sm">
                Arrive before the safe pickup deadline, show your 4-digit pickup code at the
                counter, enjoy fresh food, and keep good meals out of landfills.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Split */}
      <section className="section section-white">
        <div className="container">
          <div className="grid grid-2">
            <div className="card" style={{ borderTop: '4px solid var(--green-800)' }}>
              <div className="icon-box icon-box-green mb-3">
                <Wallet size={24} />
              </div>
              <h3 style={{ fontSize: 24, marginBottom: 10 }}>For Customers</h3>
              <p className="text-muted text-sm mb-3">
                Enjoy wholesome, freshly prepared meals and artisanal bakery boxes while stretching
                your daily food budget.
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-700)', fontSize: 14, display: 'grid', gap: 8 }}>
                <li>Save up to 50–60% on restaurant-quality food every day.</li>
                <li>Full ingredient, allergen, and storage instructions before ordering.</li>
                <li>Instant pickup code confirmation and easy order tracking.</li>
                <li>Cancel pending/confirmed orders anytime with automatic stock restore.</li>
              </ul>
              <Link to="/register" className="btn btn-primary mt-4">
                <ShoppingBag size={16} /> Create Customer Account
              </Link>
            </div>

            <div className="card" style={{ borderTop: '4px solid var(--orange-500)' }}>
              <div className="icon-box mb-3">
                <Store size={24} />
              </div>
              <h3 style={{ fontSize: 24, marginBottom: 10 }}>For Restaurants &amp; Bakeries</h3>
              <p className="text-muted text-sm mb-3">
                Turn safe end-of-day surplus into recovered revenue, lower disposal waste, and bring
                new local customers through your door.
              </p>
              <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-700)', fontSize: 14, display: 'grid', gap: 8 }}>
                <li>List surplus items with photos, pricing, and deadlines in under a minute.</li>
                <li>Manage orders cleanly with accept, ready-for-pickup, and complete actions.</li>
                <li>Track sales recovery and estimated food waste avoided via live charts.</li>
                <li>Strict private workspace — only you can manage your listings and orders.</li>
              </ul>
              <Link to="/register?role=restaurant" className="btn btn-accent mt-4">
                <HeartHandshake size={16} /> Register Your Restaurant
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Sustainability Impact */}
      <section className="section section-green">
        <div className="container">
          <div className="section-header center">
            <span className="eyebrow eyebrow-light">
              <Leaf size={13} /> Illustrative Live Database Impact
            </span>
            <h2 className="section-title" style={{ color: '#fff' }}>
              Every rescued meal matters
            </h2>
            <p className="section-subtitle" style={{ color: 'var(--green-100)' }}>
              Calculated directly from completed sample &amp; demo orders in our database.
              CO₂e figures use an educational estimate of ~2.5 kg avoided per kg of edible food
              rescued.
            </p>
          </div>

          <div className="grid grid-4">
            <div className="impact-tile">
              <div className="impact-value">{impact ? impact.meals_rescued : 0}</div>
              <div className="impact-label">Meals Rescued</div>
            </div>
            <div className="impact-tile">
              <div className="impact-value">{impact ? `${impact.food_saved_kg} kg` : '0 kg'}</div>
              <div className="impact-label">Surplus Food Saved</div>
            </div>
            <div className="impact-tile">
              <div className="impact-value">{impact ? `${impact.co2_avoided_kg} kg` : '0 kg'}</div>
              <div className="impact-label">Est. CO₂e Avoided</div>
            </div>
            <div className="impact-tile">
              <div className="impact-value">
                {impact ? formatCurrency(impact.customer_savings_inr) : '₹0'}
              </div>
              <div className="impact-label">Saved by Customers</div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-header center">
            <span className="eyebrow eyebrow-orange">Clearly Labelled Sample Data</span>
            <h2 className="section-title">What our demo community says</h2>
            <p className="section-subtitle">
              Sample fictional testimonials created to illustrate customer and restaurant feedback
              for our college EDP presentation.
            </p>
          </div>

          <div className="grid grid-3">
            {SAMPLE_TESTIMONIALS.map((item) => (
              <div className="quote-card" key={item.name}>
                <div className="flex-between">
                  <span className="badge badge-orange">Sample Testimonial</span>
                  <Clock size={14} style={{ color: 'var(--ink-400)' }} />
                </div>
                <p style={{ color: 'var(--ink-700)', fontSize: 14.5, flex: 1 }}>
                  “{item.quote}”
                </p>
                <div>
                  <div className="font-bold text-sm">{item.name}</div>
                  <div className="text-xs text-muted">{item.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="section-sm section-white">
        <div className="container">
          <div
            className="card"
            style={{
              background: 'linear-gradient(125deg, var(--green-800), var(--green-950))',
              color: '#fff',
              padding: '44px 36px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 24,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <h2 style={{ color: '#fff', fontSize: 30 }}>
                Ready to save good food today?
              </h2>
              <p className="mt-2" style={{ color: 'var(--green-100)', maxWidth: 520 }}>
                Explore live discounted surplus food across Koramangala, Indiranagar, Jayanagar,
                MG Road, and HSR Layout.
              </p>
            </div>
            <div className="flex gap-sm" style={{ flexWrap: 'wrap' }}>
              <Link to="/browse" className="btn btn-accent btn-lg">
                Browse Food Now
              </Link>
              <Link to="/register?role=restaurant" className="btn btn-light btn-lg">
                Become a Partner
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
