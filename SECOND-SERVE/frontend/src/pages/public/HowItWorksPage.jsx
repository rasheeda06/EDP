import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Leaf,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';
import SafetyBanner from '../../components/common/SafetyBanner';

export default function HowItWorksPage() {
  return (
    <div className="section">
      <div className="container">
        <div className="section-header center">
          <span className="eyebrow">Step-by-Step Guide</span>
          <h1 className="section-title">How Second Serve Works</h1>
          <p className="section-subtitle">
            A transparent, simple flow designed to rescue safe surplus food before it goes to
            waste.
          </p>
        </div>

        <div className="grid grid-3 mb-4">
          <div className="step-card">
            <div className="icon-box icon-box-green mb-3"><Search size={22} /></div>
            <h3 style={{ fontSize: 19, marginBottom: 8 }}>1. Browse Fresh Surplus</h3>
            <p className="text-muted text-sm">
              Customers filter by category, Bengaluru neighbourhood, dietary preference, and price
              to discover eligible same-day meals and bakery boxes.
            </p>
          </div>
          <div className="step-card">
            <div className="icon-box mb-3"><ShoppingBag size={22} /></div>
            <h3 style={{ fontSize: 19, marginBottom: 8 }}>2. Place a Demo Order</h3>
            <p className="text-muted text-sm">
              Our backend checks live stock inside an atomic database transaction, reserves your
              items, calculates your exact savings, and issues a pickup code.
            </p>
          </div>
          <div className="step-card">
            <div className="icon-box icon-box-green mb-3"><Clock size={22} /></div>
            <h3 style={{ fontSize: 19, marginBottom: 8 }}>3. Collect Before Deadline</h3>
            <p className="text-muted text-sm">
              Visit the restaurant counter during the listed pickup window, present your 4-digit
              code, and enjoy fresh food while helping cut avoidable waste.
            </p>
          </div>
        </div>

        <div className="grid grid-2 mt-4">
          <div className="card">
            <div className="flex gap-sm mb-3" style={{ alignItems: 'center' }}>
              <Store size={22} style={{ color: 'var(--orange-600)' }} />
              <h2 style={{ fontSize: 22 }}>Restaurant Partner Flow</h2>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-700)', display: 'grid', gap: 10, fontSize: 14.5 }}>
              <li>Register a restaurant profile with pickup address and instructions.</li>
              <li>Post safe surplus items with original price, discounted price, quantity, photo, allergens, and consume-by deadline.</li>
              <li>Receive customer orders inside your private dashboard.</li>
              <li>Confirm, mark ready for pickup, and complete orders — or reject to auto-restore stock.</li>
              <li>Monitor revenue recovery and estimated kg of food waste prevented.</li>
            </ul>
            <Link to="/register?role=restaurant" className="btn btn-accent mt-4">
              Partner Your Kitchen
            </Link>
          </div>

          <div className="card">
            <div className="flex gap-sm mb-3" style={{ alignItems: 'center' }}>
              <ShieldCheck size={22} style={{ color: 'var(--green-800)' }} />
              <h2 style={{ fontSize: 22 }}>Food Safety Standards</h2>
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--ink-700)', display: 'grid', gap: 10, fontSize: 14.5 }}>
              <li><strong>No expired items:</strong> Listings past their pickup window or consume-by time cannot be ordered.</li>
              <li><strong>Full transparency:</strong> Ingredients, allergens, and storage instructions are mandatory on every listing.</li>
              <li><strong>Restaurant responsibility:</strong> Partner kitchens remain responsible for accurate food safety disclosures.</li>
              <li><strong>Demo honesty:</strong> Simulated payments and sample Bengaluru data are clearly marked for our EDP showcase.</li>
            </ul>
            <Link to="/browse" className="btn btn-primary mt-4">
              <CheckCircle2 size={16} /> Explore Available Food
            </Link>
          </div>
        </div>

        <div className="mt-4">
          <SafetyBanner />
        </div>

        <div className="card mt-4" style={{ background: 'var(--green-50)', borderColor: 'var(--green-200)', display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="icon-box icon-box-green"><Leaf size={22} /></div>
          <div>
            <h3 style={{ fontSize: 17 }}>Environmental Purpose</h3>
            <p className="text-sm text-muted mt-1">
              By extending the useful life of freshly prepared food, Second Serve encourages
              responsible consumption and supports UN Sustainable Development Goal 12.3 (halving
              food waste).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
