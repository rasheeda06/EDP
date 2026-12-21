import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container section" style={{ textAlign: 'center', padding: '96px 24px' }}>
      <span className="eyebrow eyebrow-orange">404</span>
      <h1 style={{ fontSize: 44 }}>Page not found</h1>
      <p className="text-muted mt-2 mb-4">
        The page you’re looking for doesn’t exist or may have moved.
      </p>
      <Link to="/" className="btn btn-primary">
        <Home size={16} /> Back to Home
      </Link>
    </div>
  );
}
