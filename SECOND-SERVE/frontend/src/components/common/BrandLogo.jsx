import { Leaf } from 'lucide-react';

export default function BrandLogo({ showTagline = true, light = false }) {
  return (
    <div className="brand">
      <div className="brand-mark">
        <Leaf size={20} strokeWidth={2.4} />
      </div>
      <div className="brand-text">
        <span className="brand-name" style={light ? { color: '#fff' } : undefined}>
          SECOND SERVE
        </span>
        {showTagline && (
          <span
            className="brand-tag"
            style={light ? { color: 'var(--orange-400)' } : undefined}
          >
            Good Food Deserves Another Chance
          </span>
        )}
      </div>
    </div>
  );
}
