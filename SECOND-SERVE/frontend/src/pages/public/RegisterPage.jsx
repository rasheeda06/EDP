import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Store, User, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const BENGALURU_AREAS = [
  'Koramangala',
  'Indiranagar',
  'Jayanagar',
  'MG Road',
  'HSR Layout',
  'Whitefield',
  'Malleshwaram',
  'JP Nagar',
  'BTM Layout',
  'Electronic City',
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'restaurant' ? 'restaurant' : 'customer';

  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    phone: '',
    address: '',
    restaurant_name: '',
    restaurant_address: '',
    restaurant_area: 'Koramangala',
    cuisine_type: '',
    pickup_notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register({ ...form, role });
      addToast('Account created successfully!');
      navigate(user.role === 'restaurant' ? '/restaurant' : '/customer', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="auth-card animate-fade-up" style={{ maxWidth: role === 'restaurant' ? 620 : 520 }}>
        <span className="eyebrow eyebrow-orange">Join the Movement</span>
        <h1 style={{ fontSize: 30, marginBottom: 6 }}>Create your account</h1>
        <p className="text-sm text-muted mb-3">
          Choose whether you want to buy discounted surplus food or list surplus from your kitchen.
        </p>

        {/* Role Selector */}
        <div className="grid grid-2 mb-4" style={{ gap: 10 }}>
          <button
            type="button"
            className={`btn ${role === 'customer' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setRole('customer')}
          >
            <User size={16} /> Customer
          </button>
          <button
            type="button"
            className={`btn ${role === 'restaurant' ? 'btn-accent' : 'btn-ghost'}`}
            onClick={() => setRole('restaurant')}
          >
            <Store size={16} /> Restaurant Partner
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          {error && <div className="alert alert-danger">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" required value={form.full_name} onChange={set('full_name')} placeholder="Your full name" />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-input" value={form.phone} onChange={set('phone')} placeholder="+91 98450 00000" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" required value={form.email} onChange={set('email')} placeholder="you@example.com" />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" required value={form.password} onChange={set('password')} placeholder="Min 8 characters (letters + numbers)" />
          </div>

          {role === 'customer' ? (
            <div className="form-group">
              <label className="form-label">Preferred Area / Address (Optional)</label>
              <input className="form-input" value={form.address} onChange={set('address')} placeholder="e.g. Koramangala, Bengaluru" />
            </div>
          ) : (
            <>
              <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '6px 0' }} />
              <div className="text-sm font-bold text-green">Restaurant Details</div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Restaurant / Bakery Name</label>
                  <input className="form-input" required value={form.restaurant_name} onChange={set('restaurant_name')} placeholder="e.g. Green Oven Café" />
                </div>
                <div className="form-group">
                  <label className="form-label">Neighbourhood Area</label>
                  <select className="form-select" value={form.restaurant_area} onChange={set('restaurant_area')}>
                    {BENGALURU_AREAS.map((area) => (
                      <option key={area} value={area}>{area}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Pickup Address</label>
                <input className="form-input" required value={form.restaurant_address} onChange={set('restaurant_address')} placeholder="Full street address in Bengaluru" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Cuisine / Type</label>
                  <input className="form-input" value={form.cuisine_type} onChange={set('cuisine_type')} placeholder="e.g. Artisan Bakery, South Indian" />
                </div>
                <div className="form-group">
                  <label className="form-label">Pickup Counter Notes</label>
                  <input className="form-input" value={form.pickup_notes} onChange={set('pickup_notes')} placeholder="e.g. Ask at takeaway window" />
                </div>
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-lg btn-block mt-2" disabled={loading}>
            <UserPlus size={17} />
            {loading ? 'Creating account...' : role === 'restaurant' ? 'Register Restaurant' : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-xs text-muted mt-3" style={{ textAlign: 'center' }}>
          Admin accounts are provisioned securely by the platform team and cannot be registered publicly.
        </p>

        <p className="text-sm text-muted mt-3" style={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link to="/login" className="text-green font-bold">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
