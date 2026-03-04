import { useState, useEffect } from 'react';

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
}

// Simple localStorage-based auth for MVP
export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for stored user on mount
    const storedUser = localStorage.getItem('hero-books-user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        localStorage.removeItem('hero-books-user');
      }
    }
    setLoading(false);
  }, []);

  const signIn = async (email: string, name?: string) => {
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name })
      });

      if (!response.ok) {
        throw new Error('Failed to sign in');
      }

      const { user } = await response.json();
      setUser(user);
      localStorage.setItem('hero-books-user', JSON.stringify(user));
      
      return { success: true };
    } catch (error) {
      console.error('Sign in error:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem('hero-books-user');
  };

  return {
    user,
    loading,
    signIn,
    signOut,
    isAuthenticated: !!user
  };
}