import { AlertCircle, PackageOpen } from 'lucide-react';

export function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="state-box">
      <div className="spinner" />
      <p className="text-muted text-sm">{message}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = PackageOpen, title, description, action }) {
  return (
    <div className="state-box">
      <div className="icon-box icon-box-green">
        <Icon size={24} />
      </div>
      <h3 style={{ fontSize: 19 }}>{title}</h3>
      {description && (
        <p className="text-muted text-sm" style={{ maxWidth: 420 }}>
          {description}
        </p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Something went wrong.', onRetry }) {
  return (
    <div className="state-box">
      <div className="icon-box" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>
        <AlertCircle size={24} />
      </div>
      <h3 style={{ fontSize: 18 }}>Unable to load data</h3>
      <p className="text-muted text-sm" style={{ maxWidth: 440 }}>
        {message}
      </p>
      {onRetry && (
        <button type="button" className="btn btn-outline btn-sm mt-2" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
}
