import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../services/authService';
import { registrationService } from '../services/registrationService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ems_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [reminders, setReminders] = useState([]);

  const refreshReminders = useCallback(async () => {
    const token = localStorage.getItem('ems_token');
    if (!token) {
      setReminders([]);
      return;
    }
    try {
      const data = await registrationService.getMyRegistrations();
      setReminders(data.reminders || []);
    } catch {
      setReminders([]);
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('ems_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await authService.getMe();
        setUser(data.user);
        localStorage.setItem('ems_user', JSON.stringify(data.user));
        await refreshReminders();
      } catch {
        localStorage.removeItem('ems_token');
        localStorage.removeItem('ems_user');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    initAuth();
  }, [refreshReminders]);

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    localStorage.setItem('ems_token', data.token);
    localStorage.setItem('ems_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshReminders();
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    localStorage.setItem('ems_token', data.token);
    localStorage.setItem('ems_user', JSON.stringify(data.user));
    setUser(data.user);
    await refreshReminders();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('ems_token');
    localStorage.removeItem('ems_user');
    setUser(null);
    setReminders([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        reminders,
        refreshReminders,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
