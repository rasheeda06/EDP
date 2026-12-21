import { useState } from 'react';
import { Lock, Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/authService';

export default function CustomerProfilePage() {
  const { user, updateUserState } = useAuth();
  const { addToast } = useToast();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: user?.address || '',
  });
  const [saving, setSaving] = useState(false);

  const [passwords, setPasswords] = useState({ current_password: '', new_password: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authService.updateProfile(profile);
      updateUserState(res.user);
      addToast('Profile updated successfully.');
    } catch (err) {
      addToast(err.message || 'Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await authService.changePassword(passwords);
      setPasswords({ current_password: '', new_password: '' });
      addToast('Password changed successfully.');
    } catch (err) {
      addToast(err.message || 'Could not change password.', 'error');
    } finally {
      setChangingPwd(false);
    }
  };

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>My Profile</h1>
        <p className="text-muted text-sm mt-1">
          Keep your contact information updated for smooth pickups.
        </p>
      </div>

      <div className="grid grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>Account Details</h3>
          <form onSubmit={handleProfileSave} style={{ display: 'grid', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" value={user?.email || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                required
                value={profile.full_name}
                onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                className="form-input"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Address / Area</label>
              <input
                className="form-input"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 18, marginBottom: 16 }}>Change Password</h3>
          <form onSubmit={handlePasswordChange} style={{ display: 'grid', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                required
                value={passwords.current_password}
                onChange={(e) => setPasswords({ ...passwords, current_password: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                required
                value={passwords.new_password}
                onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })}
                placeholder="Min 8 chars, letters + numbers"
              />
            </div>
            <button type="submit" className="btn btn-outline" disabled={changingPwd}>
              <Lock size={15} /> {changingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
