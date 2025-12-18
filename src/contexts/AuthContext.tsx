import React, { createContext, useContext, useState, useEffect } from "react";

interface User {
  id: number;
  role: string;
  name: string;
  email: string;
  mobile_number: string;
  profile_image?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (userData: User, token: string, keepLoggedIn: boolean) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize auth state from storage
  useEffect(() => {
    const initAuth = () => {
      const storedToken = localStorage.getItem("auth_token") || sessionStorage.getItem("auth_token");
      const storedUser = localStorage.getItem("auth_user") || sessionStorage.getItem("auth_user");

      if (storedToken && storedUser) {
        try {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        } catch (error) {
          console.error("Failed to parse stored user data:", error);
          // Clear invalid data
          localStorage.removeItem("auth_token");
          localStorage.removeItem("auth_user");
          sessionStorage.removeItem("auth_token");
          sessionStorage.removeItem("auth_user");
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = (userData: User, authToken: string, keepLoggedIn: boolean) => {
    setUser(userData);
    setToken(authToken);

    const storage = keepLoggedIn ? localStorage : sessionStorage;
    storage.setItem("auth_token", authToken);
    storage.setItem("auth_user", JSON.stringify(userData));

    // Clear the other storage
    const otherStorage = keepLoggedIn ? sessionStorage : localStorage;
    otherStorage.removeItem("auth_token");
    otherStorage.removeItem("auth_user");
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
    sessionStorage.removeItem("auth_token");
    sessionStorage.removeItem("auth_user");
  };

  const value: AuthContextType = {
    user,
    token,
    login,
    logout,
    isAuthenticated: !!token && !!user,
    isLoading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
