import { Link } from 'react-router-dom';
import { Award, HeartHandshake, Leaf, Target, Users } from 'lucide-react';
import SafetyBanner from '../../components/common/SafetyBanner';

export default function AboutPage() {
  return (
    <div className="section">
      <div className="container">
        <div className="section-header center">
          <span className="eyebrow">Our EDP Startup Story</span>
          <h1 className="section-title">About SECOND SERVE</h1>
          <p className="section-subtitle">
            <strong>Good Food Deserves Another Chance.</strong> Second Serve is a college
            Entrepreneurship Development Programme (EDP) venture founded by{' '}
            <strong>Rasheeda</strong> and <strong>Ramya</strong> to tackle avoidable food waste in
            Bengaluru.
          </p>
        </div>

        <div className="grid grid-3 mb-4">
          <div className="card">
            <div className="icon-box icon-box-green mb-3"><Target size={22} /></div>
            <h3 style={{ fontSize: 20, marginBottom: 8 }}>Our Mission</h3>
            <p className="text-sm text-muted">
              Make safe, unsold surplus food from local eateries easily discoverable and affordable
              for everyday customers before it reaches its safe collection deadline.
            </p>
          </div>
          <div className="card">
            <div className="icon-box mb-3"><Leaf size={22} /></div>
            <h3 style={{ fontSize: 20, marginBottom: 8 }}>Sustainability First</h3>
            <p className="text-sm text-muted">
              Reducing avoidable food waste saves valuable water, energy, and kitchen effort while
              promoting mindful, low-waste consumption across urban communities.
            </p>
          </div>
          <div className="card">
            <div className="icon-box icon-box-green mb-3"><HeartHandshake size={22} /></div>
            <h3 style={{ fontSize: 20, marginBottom: 8 }}>Win-Win Value</h3>
            <p className="text-sm text-muted">
              Customers save money on quality meals, restaurants recover part of their production
              cost, and neighbourhoods benefit from a more sustainable food culture.
            </p>
          </div>
        </div>

        <div className="card mt-4">
          <div className="flex gap-sm mb-3" style={{ alignItems: 'center' }}>
            <Users size={22} style={{ color: 'var(--green-800)' }} />
            <h2 style={{ fontSize: 24 }}>Meet the Founders</h2>
          </div>
          <div className="grid grid-2">
            <div style={{ padding: 20, borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-subtle)' }}>
              <span className="badge badge-green mb-2">Co-Founder • EDP Project</span>
              <h3 style={{ fontSize: 20 }}>Rasheeda</h3>
              <p className="text-sm text-muted mt-2">
                Focused on product concept, marketplace workflow, customer experience, and business
                model viability for sustainable urban food recovery.
              </p>
            </div>
            <div style={{ padding: 20, borderRadius: 'var(--radius-md)', background: 'var(--cream-50)', border: '1px solid var(--border-subtle)' }}>
              <span className="badge badge-orange mb-2">Co-Founder • EDP Project</span>
              <h3 style={{ fontSize: 20 }}>Ramya</h3>
              <p className="text-sm text-muted mt-2">
                Focused on partner onboarding strategy, food safety transparency guidelines,
                sustainability metrics, and startup operations.
              </p>
            </div>
          </div>

          <div className="flex gap-sm mt-4" style={{ alignItems: 'center', color: 'var(--ink-700)' }}>
            <Award size={18} style={{ color: 'var(--orange-600)' }} />
            <span className="text-sm">
              Built as a full-stack React + Flask + SQLite web application ready for live academic
              demonstration.
            </span>
          </div>
        </div>

        <div className="mt-4">
          <SafetyBanner />
        </div>

        <div className="flex-center gap-sm mt-4" style={{ flexWrap: 'wrap' }}>
          <Link to="/browse" className="btn btn-primary btn-lg">Explore Surplus Food</Link>
          <Link to="/contact" className="btn btn-outline btn-lg">Get in Touch</Link>
        </div>
      </div>
    </div>
  );
}
