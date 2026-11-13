export function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(price);
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatRelativeTime(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDate(date);
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getBookCoverUrl(images?: { image_url: string; sort_order: number }[]): string {
  if (!images || images.length === 0) {
    return 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop';
  }
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);
  return sorted[0].image_url;
}

export function getUserDisplayName(
  metadata?: Record<string, unknown> | null,
  email?: string | null
): string {
  const name = metadata?.name ?? metadata?.full_name;
  if (typeof name === 'string' && name.trim()) return name.trim();
  if (email) return email.split('@')[0];
  return 'User';
}

export function getUserAvatarUrl(metadata?: Record<string, unknown> | null): string | null {
  const url = metadata?.avatar_url ?? metadata?.picture;
  return typeof url === 'string' ? url : null;
}
