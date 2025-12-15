import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { apiClient } from '../api/client';

interface User {
  id: string;
  username: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  permissions: string[];
}

const AuthContext = createContext<AuthContextType | null>(null);

const TOKEN_KEY = 'omc_access_token';
const REFRESH_TOKEN_KEY = 'omc_refresh_token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuth = useCallback(() => {
    setUser(null);
    setToken(null);
    setPermissions([]);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    apiClient.setToken(null);
  }, []);

  const fetchUser = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      apiClient.setToken(token);
      const data = await apiClient.getCurrentUser();
      setUser(data.user);
      setPermissions(data.permissions);
    } catch {
      // Token invalid, try refresh
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        try {
          const refreshData = await apiClient.refreshToken(refreshToken);
          setToken(refreshData.access_token);
          localStorage.setItem(TOKEN_KEY, refreshData.access_token);
          localStorage.setItem(REFRESH_TOKEN_KEY, refreshData.refresh_token);
          apiClient.setToken(refreshData.access_token);

          const userData = await apiClient.getCurrentUser();
          setUser(userData.user);
          setPermissions(userData.permissions);
        } catch {
          clearAuth();
        }
      } else {
        clearAuth();
      }
    } finally {
      setIsLoading(false);
    }
  }, [token, clearAuth]);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = async (username: string, password: string) => {
    const data = await apiClient.login(username, password);
    setToken(data.access_token);
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token);
    apiClient.setToken(data.access_token);

    const userData = await apiClient.getCurrentUser();
    setUser(userData.user);
    setPermissions(userData.permissions);
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (refreshToken) {
      try {
        await apiClient.logout(refreshToken);
      } catch {
        // Ignore logout errors
      }
    }
    clearAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        permissions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
