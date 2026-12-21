import { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { foodService } from '../../services/foodService';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
  const { addToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await foodService.submitContact(form);
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      addToast('Message sent successfully!');
    } catch (err) {
      setError(err.message || 'Could not send message. Please check all fields.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="section">
      <div className="container">
        <div className="section-header center">
          <span className="eyebrow">Contact Second Serve</span>
          <h1 className="section-title">We’d love to hear from you</h1>
          <p className="section-subtitle">
            Questions about partnering your restaurant, college campus food drives, or our EDP
            demonstration? Send us a message directly into our admin inbox.
          </p>
        </div>

        <div className="grid grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Send an Inquiry</h2>
            {submitted ? (
              <div className="alert alert-success">
                <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Thank you for reaching out!</strong> Your message has been saved in our
                  database and is visible inside the Admin Dashboard.
                  <div className="mt-2">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setSubmitted(false)}
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
                {error && <div className="alert alert-danger">{error}</div>}
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-input"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Rohan Sharma"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-input"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    className="form-input"
                    required
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Restaurant onboarding / General question"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Message</label>
                  <textarea
                    className="form-textarea"
                    required
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us how we can help..."
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                  <Send size={16} />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          <div className="card card-cream" style={{ display: 'grid', gap: 20 }}>
            <h2 style={{ fontSize: 22 }}>Project &amp; Contact Info</h2>
            <p className="text-sm text-muted">
              Second Serve is developed by <strong>Rasheeda &amp; Ramya</strong> as part of the
              college Entrepreneurship Development Programme (EDP). All phone numbers and emails
              below are fictional demo contact details.
            </p>
            <div className="flex gap-md" style={{ alignItems: 'flex-start' }}>
              <div className="icon-box icon-box-green"><MapPin size={20} /></div>
              <div>
                <div className="font-bold text-sm">Demo Location</div>
                <div className="text-sm text-muted">Bengaluru, Karnataka, India</div>
              </div>
            </div>
            <div className="flex gap-md" style={{ alignItems: 'flex-start' }}>
              <div className="icon-box"><Mail size={20} /></div>
              <div>
                <div className="font-bold text-sm">Email (Sample)</div>
                <div className="text-sm text-muted">hello@secondserve.demo</div>
              </div>
            </div>
            <div className="flex gap-md" style={{ alignItems: 'flex-start' }}>
              <div className="icon-box icon-box-green"><Phone size={20} /></div>
              <div>
                <div className="font-bold text-sm">Phone (Sample)</div>
                <div className="text-sm text-muted">+91 80 4000 0000</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
