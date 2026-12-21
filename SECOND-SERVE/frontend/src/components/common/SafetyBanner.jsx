import { ShieldAlert } from 'lucide-react';

export default function SafetyBanner({ compact = false }) {
  return (
    <div className="safety-banner">
      <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2, color: '#b45309' }} />
      <div>
        <strong>Food Safety Notice:</strong>{' '}
        {compact ? (
          <span>
            Restaurants are responsible for accurate ingredients, allergens, and safe storage.
            Always pick up and consume before the listed deadline.
          </span>
        ) : (
          <span>
            Only safe, eligible, unsold food before its consume-by deadline may be listed.
            Participating restaurants are solely responsible for food quality, hygiene, storage,
            and accurate ingredient/allergen disclosures. Please inspect items on pickup and follow
            storage instructions. Second Serve is a college EDP marketplace prototype and does not
            claim FSSAI or third-party regulatory certification.
          </span>
        )}
      </div>
    </div>
  );
}
