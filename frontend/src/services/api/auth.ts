import type { AuthResponse, LoginRequest, RegisterRequest, Session, UserProfile } from '../../types/api';
import { apiRequest, clearAuthStorage, getRefreshToken, setAuthTokens } from './client';

export const authApi = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const res = await apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuthRefresh: true,
    });
    setAuthTokens(res);
    return res;
  },

  register: async (data: RegisterRequest): Promise<{ message: string }> => {
    const res = await apiRequest<{ message: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuthRefresh: true,
    });
    return res;
  },

  getMe: (): Promise<UserProfile> => apiRequest<UserProfile>('/auth/me'),

  logout: async (): Promise<void> => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken }),
          skipAuthRefresh: true,
        });
      }
    } catch {
      // Ignore network errors during logout
    } finally {
      clearAuthStorage();
    }
  },
};

export const sessionApi = {
  getActiveSessions: async (): Promise<Session[]> => {
    const res = await apiRequest<Session[]>('/auth/sessions');
    return Array.isArray(res) ? res : [];
  },

  revokeSession: (id: number): Promise<{ message: string }> =>
    apiRequest<{ message: string }>(`/auth/sessions/${id}`, { method: 'DELETE' }),

  revokeAllOtherSessions: (): Promise<{ message: string }> =>
    apiRequest<{ message: string }>('/auth/sessions/revoke-all', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: getRefreshToken() }),
    }),
};

export const userApi = {
  getProfile: (): Promise<UserProfile> => apiRequest<UserProfile>('/users/me'),

  updateProfile: (data: { firstName?: string; lastName?: string }): Promise<UserProfile> =>
    apiRequest<UserProfile>('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  changePassword: (data: { currentPassword: string; newPassword: string }): Promise<{ message: string }> =>
    apiRequest<{ message: string }>('/users/me/password', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
};
