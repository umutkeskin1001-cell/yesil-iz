import type { ImpactResponse, MonthlyRecord, User } from '../types';

export class ApiError extends Error {
  status: number;
  errors?: string[];

  constructor(message: string, status: number, errors?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
}

async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.', 0);
  }

  const text = await response.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : response.status >= 500
          ? 'Sunucuda bir sorun oluştu. Lütfen biraz sonra tekrar deneyin.'
          : 'İstek tamamlanamadı.';
    throw new ApiError(message, response.status, Array.isArray(data?.errors) ? data.errors : undefined);
  }

  return data as T;
}

export const api = {
  async getImpact(): Promise<ImpactResponse> {
    return request<ImpactResponse>('/api/impact');
  },

  async getMe(): Promise<User | null> {
    try {
      const data = await request<{ user: User }>('/api/auth/me');
      return data.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },

  async login(username: string, password: string): Promise<User> {
    const data = await request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });
    return data.user;
  },

  async logout(): Promise<void> {
    await request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword, newPassword },
    });
  },

  async listRecords(): Promise<MonthlyRecord[]> {
    const data = await request<{ records: MonthlyRecord[] }>('/api/admin/records');
    return data.records;
  },

  async createRecord(record: MonthlyRecord): Promise<MonthlyRecord> {
    const data = await request<{ record: MonthlyRecord }>('/api/admin/records', {
      method: 'POST',
      body: record,
    });
    return data.record;
  },

  async updateRecord(month: string, record: MonthlyRecord): Promise<MonthlyRecord> {
    const data = await request<{ record: MonthlyRecord }>(
      `/api/admin/records/${encodeURIComponent(month)}`,
      { method: 'PUT', body: record },
    );
    return data.record;
  },

  async deleteRecord(month: string): Promise<void> {
    await request<{ ok: boolean }>(`/api/admin/records/${encodeURIComponent(month)}`, {
      method: 'DELETE',
    });
  },

  async clearRecords(): Promise<number> {
    const data = await request<{ ok: boolean; deleted: number }>('/api/admin/records', {
      method: 'DELETE',
    });
    return data.deleted ?? 0;
  },
};
