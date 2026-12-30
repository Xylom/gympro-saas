export interface AuthUser {
  type: 'superadmin' | 'tenant';
  userId: number;
  email: string;
  nombre: string;
  rol: 'superadmin' | 'admin' | 'recepcion' | 'entrenador';
  tenantId?: number;
  tenantSlug?: string;
  tenantNombre?: string;
}

const TK = 'gympro_token';
const UK = 'gympro_user';

export const getToken = () => localStorage.getItem(TK);
export const getSavedUser = (): AuthUser | null => {
  try { const r = localStorage.getItem(UK); return r ? JSON.parse(r) : null; } catch { return null; }
};
export const saveSession = (token: string, user: AuthUser) => {
  localStorage.setItem(TK, token);
  localStorage.setItem(UK, JSON.stringify(user));
};
export const clearSession = () => {
  localStorage.removeItem(TK);
  localStorage.removeItem(UK);
  sessionStorage.removeItem('gympro_sa_token');
  sessionStorage.removeItem('gympro_sa_user');
};
export const stashSuperAdmin = () => {
  const t = localStorage.getItem(TK); const u = localStorage.getItem(UK);
  if (t && u) { sessionStorage.setItem('gympro_sa_token', t); sessionStorage.setItem('gympro_sa_user', u); }
};
export const hasStashedSuperAdmin = () => Boolean(sessionStorage.getItem('gympro_sa_token'));
export const restoreSuperAdmin = (): AuthUser | null => {
  const t = sessionStorage.getItem('gympro_sa_token'); const u = sessionStorage.getItem('gympro_sa_user');
  if (!t || !u) return null;
  localStorage.setItem(TK, t); localStorage.setItem(UK, u);
  sessionStorage.removeItem('gympro_sa_token'); sessionStorage.removeItem('gympro_sa_user');
  try { return JSON.parse(u); } catch { return null; }
};

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = { ...(options.headers as Record<string, string> || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, { ...options, headers });
  if (res.status === 401) { clearSession(); window.location.reload(); throw new Error('Sesión expirada'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data;
}

export function formatCOP(val: number | string | null | undefined): string {
  return '$' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Math.round(Number(val || 0)));
}

export function formatDate(val: string | null | undefined): string {
  if (!val) return '—';
  return String(val).slice(0, 10);
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  const full = digits.length === 10 ? `57${digits}` : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(message)}`;
}
