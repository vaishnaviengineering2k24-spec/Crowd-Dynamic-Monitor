import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuthUser, AuthUserRole } from '@workspace/api-client-react';

interface AuthContextType {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('crowdsense_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem('crowdsense_user');
      }
    }
    setIsLoading(false);
  }, []);

  const handleSetUser = (newUser: AuthUser | null) => {
    if (newUser) {
      localStorage.setItem('crowdsense_user', JSON.stringify(newUser));
    } else {
      localStorage.removeItem('crowdsense_user');
    }
    setUser(newUser);
  };

  return (
    <AuthContext.Provider value={{ user, setUser: handleSetUser, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
