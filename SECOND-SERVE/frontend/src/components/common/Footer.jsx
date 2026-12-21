import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, ShieldAlert } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <BrandLogo light />
            <p className="mt-3 text-sm" style={{ color: '#c4d8cb', maxWidth: 340 }}>
              Connecting Bengaluru restaurants, bakeries, and cafés with conscious customers to
              rescue safe, eligible surplus food before its collection deadline.
            </p>
            <p className="mt-3 text-xs" style={{ color: '#9cb5a6' }}>
              College EDP Project developed by <strong style={{ color: '#fff' }}>Rasheeda &amp; Ramya</strong>.
            </p>
          </div>

          <div>
            <h4>Marketplace</h4>
            <Link to="/browse" className="footer-link">Browse Surplus Food</Link>
            <Link to="/how-it-works" className="footer-link">How It Works</Link>
            <Link to="/about" className="footer-link">About Second Serve</Link>
            <Link to="/contact" className="footer-link">Contact Us</Link>
          </div>

          <div>
            <h4>Get Started</h4>
            <Link to="/register" className="footer-link">Join as Customer</Link>
            <Link to="/register?role=restaurant" className="footer-link">Partner Your Restaurant</Link>
            <Link to="/login" className="footer-link">Sign In</Link>
            <Link to="/customer/cart" className="footer-link">Your Cart</Link>
          </div>

          <div>
            <h4>Contact (Demo)</h4>
            <div className="flex gap-sm mt-1 text-sm" style={{ color: '#c4d8cb' }}>
              <MapPin size={16} style={{ flexShrink: 0, marginTop: 3 }} />
              <span>Bengaluru, Karnataka (EDP Demo Campus)</span>
            </div>
            <div className="flex gap-sm mt-2 text-sm" style={{ color: '#c4d8cb' }}>
              <Mail size={16} style={{ flexShrink: 0, marginTop: 3 }} />
              <span>hello@secondserve.demo</span>
            </div>
            <div className="flex gap-sm mt-2 text-sm" style={{ color: '#c4d8cb' }}>
              <Phone size={16} style={{ flexShrink: 0, marginTop: 3 }} />
              <span>+91 80 4000 0000 (Sample)</span>
            </div>
          </div>
        </div>

        <div
          className="mb-3 text-xs"
          style={{
            padding: '12px 16px',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.06)',
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            color: '#d8e6dd',
          }}
        >
          <ShieldAlert size={16} style={{ flexShrink: 0, color: 'var(--orange-400)' }} />
          <span>
            <strong>Food Safety &amp; Demo Disclaimer:</strong> Participating restaurants are solely
            responsible for the safety, freshness, storage, and allergen accuracy of listed food.
            All listings, testimonials, and payments on this website are{' '}
            <strong>fictional sample data / simulated demo payments</strong> for college EDP
            demonstration purposes only. No regulatory certification is claimed.
          </span>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SECOND SERVE — Good Food Deserves Another Chance.</span>
          <span>Built by Rasheeda &amp; Ramya • EDP Entrepreneurship Project</span>
        </div>
      </div>
    </footer>
  );
}
