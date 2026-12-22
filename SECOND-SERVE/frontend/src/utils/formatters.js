export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatTimeOnly(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatPickupWindow(startIso, endIso) {
  if (!startIso || !endIso) return 'Pickup time unavailable';
  const start = new Date(startIso);
  const end = new Date(endIso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  let dayLabel = start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (sameDay(start, today)) dayLabel = 'Today';
  else if (sameDay(start, tomorrow)) dayLabel = 'Tomorrow';

  const endDayLabel = sameDay(start, end)
    ? ''
    : `${end.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} `;

  return `${dayLabel}, ${formatTimeOnly(startIso)} – ${endDayLabel}${formatTimeOnly(endIso)}`;
}

export function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function resolveImageUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
  if (apiBase.startsWith('http')) {
    const origin = apiBase.replace(/\/api$/, '');
    return url.startsWith('/') ? `${origin}${url}` : `${origin}/${url}`;
  }
  return url;
}

export function statusBadgeClass(status) {
  switch (status) {
    case 'completed':
    case 'active':
    case 'demo_paid':
      return 'badge-success';
    case 'confirmed':
    case 'ready_for_pickup':
      return 'badge-info';
    case 'pending':
    case 'paused':
    case 'pay_at_pickup':
      return 'badge-warning';
    case 'cancelled':
    case 'rejected':
    case 'sold_out':
    case 'expired':
    case 'refunded_demo':
      return 'badge-danger';
    default:
      return 'badge-neutral';
  }
}

export function humanizeLabel(value) {
  if (!value) return '';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function dietaryLabel(type) {
  const map = {
    veg: 'Vegetarian',
    vegan: 'Vegan',
    egg: 'Contains Egg',
    'non-veg': 'Non-Veg',
  };
  return map[type] || 'Food';
}

export function paymentMethodLabel(method) {
  const map = {
    demo_upi: 'Demo UPI (Simulated)',
    demo_card: 'Demo Card (Simulated)',
    pay_at_pickup: 'Pay at Pickup (Demo)',
  };
  return map[method] || humanizeLabel(method);
}
