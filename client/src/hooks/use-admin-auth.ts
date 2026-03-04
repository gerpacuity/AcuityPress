import { useState, useEffect } from 'react';

const ADMIN_PASSWORD = 'hero-admin-2024'; // In production, this would be handled server-side

export function useAdminAuth() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if admin session exists
    const adminAuth = localStorage.getItem('admin_auth');
    const authTime = localStorage.getItem('admin_auth_time');
    
    if (adminAuth && authTime) {
      const timeDiff = Date.now() - parseInt(authTime);
      // Session expires after 24 hours
      if (timeDiff < 24 * 60 * 60 * 1000) {
        setIsAdmin(true);
      } else {
        localStorage.removeItem('admin_auth');
        localStorage.removeItem('admin_auth_time');
        setIsAdmin(false);
      }
    } else {
      setIsAdmin(false);
    }
    
    setLoading(false);
  }, []);

  const authenticate = (password: string): boolean => {
    if (password === ADMIN_PASSWORD) {
      localStorage.setItem('admin_auth', 'true');
      localStorage.setItem('admin_auth_time', Date.now().toString());
      setIsAdmin(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem('admin_auth');
    localStorage.removeItem('admin_auth_time');
    setIsAdmin(false);
  };

  return {
    isAdmin,
    loading,
    authenticate,
    logout,
  };
}