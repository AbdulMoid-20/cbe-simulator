// Fetch wrapper: same-origin cookies, one silent refresh on 401, readable errors.
export class ApiError extends Error { constructor(status, body) { super(body?.error || 'Request failed'); this.status = status; this.details = body?.details; } }
let refreshing = null;
export async function api(path, { method = 'GET', body, retry = true, keepalive } = {}) {
  const res = await fetch(`/api/v1${path}`, { method, credentials: 'include', keepalive,
    headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    refreshing ||= fetch('/api/v1/auth/refresh', { method: 'POST', credentials: 'include' }).finally(() => { refreshing = null; });
    if ((await refreshing).ok) return api(path, { method, body, retry: false });
    if (typeof window !== 'undefined') window.location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ? data : { error: res.status === 429 ? 'Too many attempts. Please wait a few minutes and try again.'
    : res.status >= 500 ? 'The server isn’t responding right now. Please try again in a moment.' : 'Something went wrong. Please try again.' });
  return data;
}
