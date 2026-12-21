import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { restaurantService } from '../../services/restaurantService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LoadingState } from '../../components/common/States';

export default function RestaurantProfilePage() {
  const { refreshUser } = useAuth();
  const { addToast } = useToast();
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    restaurantService
      .getProfile()
      .then((res) => setForm(res.restaurant))
      .catch(() => {});
  }, []);

  if (!form) return <LoadingState message="Loading restaurant profile..." />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await restaurantService.updateProfile(form);
      setForm(res.restaurant);
      await refreshUser();
      addToast('Restaurant profile updated.');
    } catch (err) {
      addToast(err.message || 'Could not save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Restaurant Profile</h1>
        <p className="text-muted text-sm mt-1">
          Keep your pickup address, contact phone, and counter instructions accurate for customers.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ maxWidth: 760, display: 'grid', gap: 16 }}>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Restaurant Name</label>
            <input className="form-input" required value={form.name} onChange={set('name')} />
          </div>
          <div className="form-group">
            <label className="form-label">Area</label>
            <input className="form-input" required value={form.area} onChange={set('area')} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Cuisine Type</label>
            <input className="form-input" value={form.cuisine_type} onChange={set('cuisine_type')} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-input" value={form.phone} onChange={set('phone')} />
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Pickup Address</label>
          <input className="form-input" required value={form.address} onChange={set('address')} />
        </div>
        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea className="form-textarea" value={form.description} onChange={set('description')} />
        </div>
        <div className="form-group">
          <label className="form-label">Pickup Instructions</label>
          <input className="form-input" value={form.pickup_notes} onChange={set('pickup_notes')} />
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : 'Save Restaurant Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
