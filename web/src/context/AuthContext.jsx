import React, { createContext, useContext, useState, useEffect } from 'react';
import ApiService from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = ApiService.getToken();
      if (token) {
        try {
          const res = await ApiService.getMe();
          if (res.success) {
            setUser(res.user);
          } else {
            ApiService.removeToken();
          }
        } catch (err) {
          console.warn('Auth token validation failed:', err);
          ApiService.removeToken();
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await ApiService.login(email, password);
    if (res.success) {
      setUser(res.user);
    }
    return res;
  };

  const register = async (userData) => {
    const res = await ApiService.register(userData);
    if (res.success) {
      setUser(res.user);
    }
    return res;
  };

  const logout = () => {
    ApiService.removeToken();
    setUser(null);
  };

  const hasRole = (roles) => {
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    if (Array.isArray(roles)) return roles.includes(user.role);
    return user.role === roles;
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
