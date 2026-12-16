import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

// The public demo has no sign-in and never reads or updates a stored session.
export const DemoAuthProvider = ({ children }) => (
  <AuthContext.Provider value={{ user: null, token: null, loading: false, isDemo: true }}>
    {children}
  </AuthContext.Provider>
);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      if (!localStorage.getItem('token')) {
        localStorage.removeItem('user');
        return null;
      }
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const clearExpiredSession = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (active) {
        setToken(null);
        setUser(null);
        setLoading(false);
      }
    };

    window.addEventListener('estatehub:unauthorized', clearExpiredSession);

    const checkAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        localStorage.removeItem('user');
        if (active) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await api.get('/auth/profile');
        if (active && localStorage.getItem('token') === storedToken) {
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        }
      } catch (err) {
        // The API interceptor handles 401s for the current session.
        if (err.code !== 'ERR_CANCELED' && err.response?.status !== 401) {
          console.error('Unable to verify the current session:', err);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    checkAuth();
    return () => {
      active = false;
      window.removeEventListener('estatehub:unauthorized', clearExpiredSession);
    };
  }, []);

  const saveSession = ({ token: receivedToken, user: receivedUser }) => {
    if (!receivedUser?._id || typeof receivedToken !== 'string' || !receivedToken) {
      throw new Error('Incomplete sign-in response');
    }
    localStorage.setItem('token', receivedToken);
    localStorage.setItem('user', JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
    setLoading(false);
    return receivedUser;
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    return saveSession(res.data);
  };

  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    return saveSession(res.data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
