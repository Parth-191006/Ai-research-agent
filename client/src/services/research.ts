import type {
  AuthResponse,
  Overview,
  ProjectDetail,
  ProjectSummary,
  ReportBundle,
  ResearchDepth,
  User,
} from '../types';
import { api, downloadFile } from './api';

export interface CreateResearchPayload {
  title?: string;
  question: string;
  description?: string;
  depth?: ResearchDepth;
  geographicScope?: string;
  timePeriod?: string;
  sourceTypes?: string[];
  instructions?: string;
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    api<AuthResponse>('/api/auth/register', { method: 'POST', body, auth: false }),
  login: (body: { email: string; password: string }) =>
    api<AuthResponse>('/api/auth/login', { method: 'POST', body, auth: false }),
  me: () => api<{ user: User }>('/api/auth/me'),
};

export const researchApi = {
  overview: () => api<Overview>('/api/research/overview'),

  list: (params: { search?: string; saved?: boolean } = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.saved) query.set('saved', 'true');
    const qs = query.toString();
    return api<{ items: ProjectSummary[] }>(`/api/research${qs ? `?${qs}` : ''}`);
  },

  create: (body: CreateResearchPayload) =>
    api<{ project: { id: string; title: string; status: string } }>('/api/research', { method: 'POST', body }),

  detail: (id: string) => api<ProjectDetail>(`/api/research/${id}`),

  rename: (id: string, title: string) =>
    api<{ project: { id: string; title: string } }>(`/api/research/${id}`, { method: 'PATCH', body: { title } }),

  remove: (id: string) => api<void>(`/api/research/${id}`, { method: 'DELETE' }),

  save: (id: string) => api<{ isSaved: boolean }>(`/api/research/${id}/save`, { method: 'POST' }),

  unsave: (id: string) => api<{ isSaved: boolean }>(`/api/research/${id}/save`, { method: 'DELETE' }),

  report: (id: string) => api<ReportBundle>(`/api/research/${id}/report`),

  exportFile: (id: string, format: 'markdown' | 'json', filename: string) =>
    downloadFile(`/api/research/${id}/export`, { method: 'POST', body: { format }, filename }),
};
