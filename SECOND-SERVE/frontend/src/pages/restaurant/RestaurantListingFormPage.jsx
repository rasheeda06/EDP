import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, Upload } from 'lucide-react';
import { foodService } from '../../services/foodService';
import { restaurantService } from '../../services/restaurantService';
import { useToast } from '../../context/ToastContext';
import SafetyBanner from '../../components/common/SafetyBanner';
import { LoadingState } from '../../components/common/States';
import { resolveImageUrl, toDateTimeLocalValue } from '../../utils/formatters';

function defaultWindow(offsetHours) {
  const dt = new Date(Date.now() + offsetHours * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(
    dt.getHours()
  )}:${pad(dt.getMinutes())}`;
}

export default function RestaurantListingFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [form, setForm] = useState({
    name: '',
    category_id: '',
    description: '',
    ingredients: '',
    allergens: '',
    storage_instructions: 'Refrigerate promptly after pickup. Reheat thoroughly where applicable.',
    dietary_type: 'veg',
    original_price: '',
    discounted_price: '',
    quantity_available: '5',
    unit_label: 'box',
    estimated_weight_kg: '0.5',
    pickup_start: defaultWindow(1),
    pickup_end: defaultWindow(6),
    consume_by: defaultWindow(12),
    status: 'active',
    is_featured: false,
    image_url: '',
  });

  useEffect(() => {
    async function init() {
      try {
        const catRes = await foodService.getCategories();
        const cats = catRes.categories || [];
        setCategories(cats);

        if (isEdit) {
          const listingRes = await restaurantService.getListing(id);
          const item = listingRes.listing;
          setForm({
            name: item.name,
            category_id: String(item.category_id),
            description: item.description,
            ingredients: item.ingredients,
            allergens: item.allergens,
            storage_instructions: item.storage_instructions,
            dietary_type: item.dietary_type,
            original_price: String(item.original_price),
            discounted_price: String(item.discounted_price),
            quantity_available: String(item.quantity_available),
            unit_label: item.unit_label,
            estimated_weight_kg: String(item.estimated_weight_kg),
            pickup_start: toDateTimeLocalValue(item.pickup_start),
            pickup_end: toDateTimeLocalValue(item.pickup_end),
            consume_by: toDateTimeLocalValue(item.consume_by),
            status: item.status,
            is_featured: item.is_featured,
            image_url: item.image_url,
          });
          setPreviewUrl(resolveImageUrl(item.image_url));
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category_id: String(cats[0].id) }));
        }
      } catch (err) {
        setError(err.message || 'Could not load form data.');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [id, isEdit]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Please select a PNG, JPG, or WEBP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be 5 MB or smaller.');
      return;
    }
    setError('');
    setImageFile(file);
    setPreviewUrl((prev) => {
      if (prev && prev.startsWith('blob:')) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
  };

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        if (key === 'pickup_start' || key === 'pickup_end' || key === 'consume_by') {
          if (val) fd.append(key, new Date(val).toISOString());
        } else {
          fd.append(key, String(val));
        }
      });
      if (imageFile) {
        fd.append('image', imageFile);
      }

      if (isEdit) {
        await restaurantService.updateListing(id, fd);
        addToast('Listing updated successfully!');
      } else {
        await restaurantService.createListing(fd);
        addToast('New surplus listing published!');
      }
      navigate('/restaurant/listings');
    } catch (err) {
      setError(err.message || 'Please check all fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading listing form..." />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div>
      <Link to="/restaurant/listings" className="btn btn-ghost btn-sm mb-3">
        <ArrowLeft size={15} /> Back to My Listings
      </Link>

      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>
          {isEdit ? 'Edit Surplus Food Listing' : 'Add New Surplus Food Listing'}
        </h1>
        <p className="text-muted text-sm mt-1">
          Only list safe, eligible food before its consume-by deadline.
        </p>
      </div>

      <div className="mb-4">
        <SafetyBanner compact />
      </div>

      <form onSubmit={handleSubmit} className="card" style={{ display: 'grid', gap: 18 }}>
        {error && <div className="alert alert-danger">{error}</div>}

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Food Name *</label>
            <input className="form-input" required value={form.name} onChange={set('name')} placeholder="e.g. Evening Croissant & Bread Box" />
          </div>
          <div className="form-group">
            <label className="form-label">Category *</label>
            <select className="form-select" required value={form.category_id} onChange={set('category_id')}>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Description *</label>
          <textarea className="form-textarea" required value={form.description} onChange={set('description')} placeholder="Describe what is inside this surplus box..." />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Ingredients (Food Safety) *</label>
            <textarea className="form-textarea" required value={form.ingredients} onChange={set('ingredients')} placeholder="List primary ingredients clearly..." />
          </div>
          <div style={{ display: 'grid', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Allergens *</label>
              <input className="form-input" required value={form.allergens} onChange={set('allergens')} placeholder="e.g. Gluten, Dairy, Nuts (or None declared)" />
            </div>
            <div className="form-group">
              <label className="form-label">Storage Instructions</label>
              <input className="form-input" value={form.storage_instructions} onChange={set('storage_instructions')} />
            </div>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Dietary Type</label>
            <select className="form-select" value={form.dietary_type} onChange={set('dietary_type')}>
              <option value="veg">Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="egg">Contains Egg</option>
              <option value="non-veg">Non-Vegetarian</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Unit Label</label>
            <input className="form-input" value={form.unit_label} onChange={set('unit_label')} placeholder="box, bag, meal box, platter" />
          </div>
        </div>

        <div className="grid grid-4">
          <div className="form-group">
            <label className="form-label">Original Price (₹) *</label>
            <input type="number" step="0.01" min="1" className="form-input" required value={form.original_price} onChange={set('original_price')} />
          </div>
          <div className="form-group">
            <label className="form-label">Discounted Price (₹) *</label>
            <input type="number" step="0.01" min="1" className="form-input" required value={form.discounted_price} onChange={set('discounted_price')} />
          </div>
          <div className="form-group">
            <label className="form-label">Available Qty *</label>
            <input type="number" min={isEdit ? 0 : 1} max="500" className="form-input" required value={form.quantity_available} onChange={set('quantity_available')} />
          </div>
          <div className="form-group">
            <label className="form-label">Est. Weight (kg)</label>
            <input type="number" step="0.05" min="0.05" className="form-input" value={form.estimated_weight_kg} onChange={set('estimated_weight_kg')} />
          </div>
        </div>

        <div className="grid grid-3">
          <div className="form-group">
            <label className="form-label">Pickup Start *</label>
            <input type="datetime-local" className="form-input" required value={form.pickup_start} onChange={set('pickup_start')} />
          </div>
          <div className="form-group">
            <label className="form-label">Pickup End *</label>
            <input type="datetime-local" className="form-input" required value={form.pickup_end} onChange={set('pickup_end')} />
          </div>
          <div className="form-group">
            <label className="form-label">Safe Consume-By Deadline *</label>
            <input type="datetime-local" className="form-input" required value={form.consume_by} onChange={set('consume_by')} />
          </div>
        </div>

        <div className="form-row" style={{ alignItems: 'start' }}>
          <div className="form-group">
            <label className="form-label">Food Photo Upload (PNG/JPG/WEBP, max 5 MB)</label>
            <label className="upload-box">
              {previewUrl && <img src={previewUrl} alt="Preview" className="upload-preview" />}
              <div className="flex-center gap-sm text-sm font-semibold text-green">
                <Upload size={16} /> {imageFile ? imageFile.name : 'Choose an image file'}
              </div>
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={handleFileChange} />
            </label>
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            {isEdit && (
              <div className="form-group">
                <label className="form-label">Listing Status</label>
                <select className="form-select" value={form.status} onChange={set('status')}>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="sold_out">Sold Out</option>
                </select>
              </div>
            )}
            <label className="flex gap-sm text-sm font-semibold" style={{ alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              Mark as Featured on Homepage
            </label>
          </div>
        </div>

        <div className="flex gap-sm" style={{ justifyContent: 'flex-end' }}>
          <Link to="/restaurant/listings" className="btn btn-ghost">Cancel</Link>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Publish Listing'}
          </button>
        </div>
      </form>
    </div>
  );
}
