export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(num);
  } catch {
    return `$${num.toLocaleString()}`;
  }
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function getRiskChipColor(level) {
  switch (String(level).toLowerCase()) {
    case 'critical':
    case 'high':
      return 'rose';
    case 'medium':
      return 'yellow';
    case 'low':
    case 'normal':
      return 'lime';
    default:
      return 'blue';
  }
}

export function getPriorityChipColor(priority) {
  switch (String(priority).toLowerCase()) {
    case 'critical':
    case 'high':
      return 'rose';
    case 'medium':
      return 'yellow';
    case 'low':
      return 'cyan';
    default:
      return 'blue';
  }
}

export function getStatusDotColor(status) {
  switch (String(status).toLowerCase()) {
    case 'completed':
    case 'active':
    case 'resolved':
      return 'green';
    case 'in progress':
    case 'testing':
    case 'on hold':
      return 'yellow';
    case 'cancelled':
    case 'open':
      return 'indigo';
    default:
      return 'indigo';
  }
}

export function normalizeRole(role) {
  const r = String(role || '').toLowerCase();
  if (r.includes('admin')) return 'Admin';
  if (r.includes('manager') || r === 'pm') return 'Project Manager';
  return 'Team Member';
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (v) => {
    const str = String(v ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
