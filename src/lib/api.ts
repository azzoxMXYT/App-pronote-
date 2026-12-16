import type { DashboardData } from '../types';

const configuredApiBase = import.meta.env.VITE_API_BASE_URL?.trim();
const apiBase = (configuredApiBase || import.meta.env.BASE_URL.replace(/\/$/, '')).replace(/\/$/, '');

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBase}/api${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError('Le service de connexion est momentanément indisponible.', 0);
  }

  const body = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new ApiError(body.error || 'Une erreur est survenue.', response.status);
  }
  return body as T;
}

export interface LoginPayload {
  url: string;
  username: string;
  password: string;
  accountType: 'student' | 'parent';
  provider: string;
  accountPin?: string;
}

export interface SessionInfo {
  connected: boolean;
  profile?: DashboardData['profile'];
  children?: { id: string; name: string; className: string }[];
  selectedChild?: string;
}

export const api = {
  session: () => request<SessionInfo>('/session'),
  login: (payload: LoginPayload) => request<SessionInfo>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  selectChild: (childId: string) => request<SessionInfo>('/auth/child', {
    method: 'POST',
    body: JSON.stringify({ childId }),
  }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  dashboard: (weekOffset = 0) => request<DashboardData>(`/dashboard?week=${encodeURIComponent(String(weekOffset))}`),
  setHomeworkStatus: (id: string, done: boolean) => request<{ ok: boolean }>(`/homework/${encodeURIComponent(id)}/status`, {
    method: 'POST',
    body: JSON.stringify({ done }),
  }),
  reply: (id: string, content: string) => request<{ ok: boolean }>(`/discussions/${encodeURIComponent(id)}/reply`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  }),
  markRead: (id: string) => request<{ ok: boolean }>(`/discussions/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  }),
  newDiscussion: (subject: string, content: string, recipientIds: string[]) => request<{ ok: boolean }>('/discussions', {
    method: 'POST',
    body: JSON.stringify({ subject, content, recipientIds }),
  }),
  exportIcal: async () => {
    const response = await fetch(`${apiBase}/api/timetable/ical`, { credentials: 'include' });
    if (!response.ok) throw new ApiError('Impossible de générer le calendrier.', response.status);
    return response.text();
  },
};
