import { useState } from 'react';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ShieldCheck, Lock, AlertTriangle } from 'lucide-react';

interface AdminGuardProps {
  children: React.ReactNode;
}

export function AdminGuard({ children }: AdminGuardProps) {
  const { isAdmin, loading, authenticate, logout } = useAdminAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [attempting, setAttempting] = useState(false);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      setAttempting(true);
      setError('');

      setTimeout(() => {
        const success = authenticate(password);
        if (!success) {
          setError('Invalid admin password. Please contact the administrator.');
          setPassword('');
        }
        setAttempting(false);
      }, 500); // Brief delay to prevent brute force
    };

    return (
      <div className="max-w-md mx-auto mt-16">
        <Card className="border-orange-200 shadow-lg">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
                <ShieldCheck className="h-8 w-8 text-orange-600" />
              </div>
            </div>
            <CardTitle className="text-xl text-gray-900">Admin Access Required</CardTitle>
            <div className="flex items-center justify-center gap-2 text-sm text-orange-700 bg-orange-50 px-3 py-2 rounded-md mt-3">
              <AlertTriangle className="h-4 w-4" />
              <span>Status dashboard contains sensitive volunteer information</span>
            </div>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="password">Admin Password</Label>
                <div className="relative mt-1">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    placeholder="Enter admin password"
                    disabled={attempting}
                    data-testid="input-admin-password"
                  />
                </div>
                {error && (
                  <p className="text-sm text-red-600 mt-2" data-testid="text-error">
                    {error}
                  </p>
                )}
              </div>
              
              <Button 
                type="submit" 
                className="w-full bg-orange-600 hover:bg-orange-700"
                disabled={!password || attempting}
                data-testid="button-admin-login"
              >
                {attempting ? 'Authenticating...' : 'Access Dashboard'}
              </Button>
            </form>
            
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-600 text-center">
                This dashboard contains volunteer personal information and story submissions. 
                Access is restricted to authorized administrators only.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      {/* Admin Header */}
      <div className="bg-orange-50 border-b border-orange-200 mb-6">
        <div className="flex justify-between items-center px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-orange-600 rounded-full flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
            <div>
              <h2 className="font-semibold text-orange-900">Admin Dashboard</h2>
              <p className="text-sm text-orange-700">Submission management and moderation</p>
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            className="border-orange-300 text-orange-700 hover:bg-orange-100"
            data-testid="button-admin-logout"
          >
            <Lock className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>
      
      {children}
    </div>
  );
}