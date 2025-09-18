import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import authService, { User } from '../services/authService';
import socketService from '../services/socketService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; firstName: string; lastName: string }) => Promise<void>;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      const token = authService.getToken();
      if (token) {
        try {
          const userData = await authService.getProfile();
          setUser(userData);
          
          // Connect to WebSocket after successful authentication
          const connected = await socketService.connect(token);
          if (!connected) {
            console.warn('WebSocket connection failed');
          }
        } catch (error) {
          authService.logout();
          socketService.disconnect();
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authService.login({ email, password });
    setUser(response.user);
    
    // Connect to WebSocket with the new token
    const connected = await socketService.connect(response.token);
    if (!connected) {
      console.warn('WebSocket connection failed after login');
    }
  };

  const register = async (data: { email: string; password: string; firstName: string; lastName: string }) => {
    const response = await authService.register(data);
    setUser(response.user);
    
    // Connect to WebSocket with the new token
    const connected = await socketService.connect(response.token);
    if (!connected) {
      console.warn('WebSocket connection failed after registration');
    }
  };

  const logout = () => {
    authService.logout();
    socketService.disconnect();
    setUser(null);
  };

  const value = {
    user,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};