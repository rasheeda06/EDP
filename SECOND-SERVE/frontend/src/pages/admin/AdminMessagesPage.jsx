import { useEffect, useState } from 'react';
import { Check, Mail } from 'lucide-react';
import { adminService } from '../../services/adminService';
import { useToast } from '../../context/ToastContext';
import { EmptyState, LoadingState } from '../../components/common/States';
import { formatDateTime } from '../../utils/formatters';

export default function AdminMessagesPage() {
  const { addToast } = useToast();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    adminService
      .getMessages()
      .then((res) => setMessages(res.messages || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markReviewed = async (id) => {
    try {
      await adminService.markMessageReviewed(id);
      addToast('Marked inquiry as reviewed.');
      load();
    } catch (err) {
      addToast(err.message || 'Failed to update.', 'error');
    }
  };

  if (loading) return <LoadingState message="Loading contact inquiries..." />;

  return (
    <div>
      <div className="mb-4">
        <h1 style={{ fontSize: 28 }}>Contact Inquiries</h1>
        <p className="text-muted text-sm mt-1">Messages submitted via the public Contact Us page.</p>
      </div>

      {messages.length === 0 ? (
        <EmptyState icon={Mail} title="No messages yet" description="Inquiries from customers and prospective restaurants will appear here." />
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {messages.map((m) => (
            <div className="card" key={m.id}>
              <div className="flex-between mb-2" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <h3 style={{ fontSize: 17 }}>{m.subject}</h3>
                  <div className="text-xs text-muted">
                    From <strong>{m.name}</strong> ({m.email}) · {formatDateTime(m.created_at)}
                  </div>
                </div>
                <div className="flex gap-sm" style={{ alignItems: 'center' }}>
                  <span className={`badge ${m.status === 'reviewed' ? 'badge-success' : 'badge-warning'}`}>
                    {m.status}
                  </span>
                  {m.status !== 'reviewed' && (
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => markReviewed(m.id)}>
                      <Check size={14} /> Mark Reviewed
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm" style={{ color: 'var(--ink-700)' }}>{m.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
