import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { GlobalStatusBar } from "@/components/GlobalStatusBar";
import myClubHistoryLogo from '@assets/my-club-history-logo.png';

// Pages
import StatusPage from "@/pages/status";
import BookProjectsPage from "@/pages/book-projects";
import DraftsPage from "@/pages/drafts";
import ContributePage from "@/pages/contribute";
import PublicProjectPage from "@/pages/public-project";
import BookProjectView from "@/pages/book-project-view";
import ClubEntry from "@/pages/club-entry";
import ClubWorkspace from "@/pages/club-workspace";
import HeroAdmin from "@/pages/hero-admin";

import NotFound from "@/pages/not-found";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const { toast } = useToast();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <span>Loading...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    const handleSignIn = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email) return;

      setIsSigningIn(true);
      try {
        const result = await signIn(email);
        if (result.error) {
          toast({
            title: "Sign In Error",
            description: result.error,
            variant: "destructive"
          });
        } else {
          toast({
            title: "Magic Link Sent",
            description: "Check your email for a sign-in link."
          });
        }
      } catch (error) {
        toast({
          title: "Error",
          description: "Failed to send magic link",
          variant: "destructive"
        });
      } finally {
        setIsSigningIn(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-primary rounded-lg flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-book-open text-white text-2xl"></i>
            </div>
            <CardTitle className="text-2xl">Welcome to My Club History</CardTitle>
            <p className="text-sm text-gray-600">Sign in to share your community stories</p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <Input 
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-email"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full bg-primary hover:bg-blue-700"
                disabled={isSigningIn}
                data-testid="button-sign-in"
              >
                {isSigningIn ? (
                  <>
                    <i className="fas fa-spinner fa-spin mr-2"></i>
                    Sending Magic Link...
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic mr-2"></i>
                    Send Magic Link
                  </>
                )}
              </Button>
            </form>
            <div className="mt-4 text-xs text-gray-500 text-center">
              <p>We'll send you a secure link to sign in without a password.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

function AppHeader() {
  const { user, signOut } = useAuth();
  const [location] = useLocation();

  const getTabClass = (path: string) => {
    const isActive = location === path || (path === '/' && (location === '/' || location === '/book-projects'));
    return isActive 
      ? "relative bg-indigo-600 text-white hover:bg-indigo-700 font-medium px-6 py-2.5 rounded-full transition-all duration-300 shadow-sm"
      : "text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 font-medium px-6 py-2.5 rounded-full transition-all duration-300";
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-32">
          <div className="flex items-center space-x-8">
            {/* Logo */}
            <div className="flex items-center space-x-4">
              <div className="w-30 h-30 rounded-xl overflow-hidden" style={{ width: '240px', height: '240px' }}>
                <img 
                  src={myClubHistoryLogo} 
                  alt="My Club History" 
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">My Club History</h1>
                <p className="text-sm text-gray-500 -mt-0.5">Transform Stories into History</p>
              </div>
            </div>
            
            {/* Navigation */}
            <nav className="hidden md:flex items-center">
              <div className="flex items-center bg-gray-100 rounded-full p-1 border border-gray-200 shadow-sm">
                <Button 
                  variant="ghost" 
                  size="sm"
                  className={getTabClass('/')}
                  asChild
                  data-testid="nav-projects"
                >
                  <a href="/" className="flex items-center justify-center">
                    <i className="fas fa-book text-xs mr-2"></i>
                    Projects
                  </a>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className={getTabClass('/upload')}
                  asChild
                  data-testid="nav-upload"
                >
                  <a href="/upload" className="flex items-center justify-center">
                    <i className="fas fa-plus text-xs mr-2"></i>
                    Upload
                  </a>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className={getTabClass('/status')}
                  asChild
                  data-testid="nav-status"
                >
                  <a href="/status" className="flex items-center justify-center">
                    <i className="fas fa-chart-line text-xs mr-2"></i>
                    Status
                  </a>
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm"
                  className={getTabClass('/drafts')}
                  asChild
                  data-testid="nav-drafts"
                >
                  <a href="/drafts" className="flex items-center justify-center">
                    <i className="fas fa-file-edit text-xs mr-2"></i>
                    Drafts
                  </a>
                </Button>
              </div>
            </nav>
          </div>
          
          {/* User Menu */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-2 text-sm text-gray-600">
              <span className="font-medium">{user?.name || user?.email}</span>
            </div>
            <div className="w-8 h-8 bg-indigo-100 rounded-full flex items-center justify-center">
              <span className="text-indigo-700 font-semibold text-sm">
                {user?.name?.charAt(0) || user?.email?.charAt(0) || 'U'}
              </span>
            </div>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={signOut}
              className="text-gray-400 hover:text-gray-600 p-2"
              data-testid="button-sign-out"
            >
              <i className="fas fa-sign-out-alt text-sm"></i>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

function MobileNavigation() {
  const [location] = useLocation();

  const getMobileTabClass = (path: string) => {
    const isActive = location === path || (path === '/' && (location === '/' || location === '/book-projects'));
    return isActive 
      ? "justify-center bg-indigo-600 text-white hover:bg-indigo-700 font-medium rounded-xl transition-all duration-300 shadow-sm"
      : "justify-center text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 font-medium rounded-xl transition-all duration-300";
  };

  return (
    <nav className="md:hidden mb-8">
      <div className="grid grid-cols-4 gap-1 bg-gray-100 rounded-2xl p-1 border border-gray-200 shadow-sm">
        <Button 
          variant="ghost" 
          className={getMobileTabClass('/')}
          asChild
          data-testid="nav-projects-mobile"
        >
          <a href="/" className="flex flex-col items-center py-4">
            <i className="fas fa-book text-base mb-1.5"></i>
            <span className="text-xs font-medium">Projects</span>
          </a>
        </Button>
        <Button 
          variant="ghost" 
          className={getMobileTabClass('/upload')}
          asChild
          data-testid="nav-upload-mobile"
        >
          <a href="/upload" className="flex flex-col items-center py-4">
            <i className="fas fa-plus text-base mb-1.5"></i>
            <span className="text-xs font-medium">Upload</span>
          </a>
        </Button>
        <Button 
          variant="ghost" 
          className={getMobileTabClass('/status')}
          asChild
          data-testid="nav-status-mobile"
        >
          <a href="/status" className="flex flex-col items-center py-4">
            <i className="fas fa-chart-line text-base mb-1.5"></i>
            <span className="text-xs font-medium">Status</span>
          </a>
        </Button>
        <Button 
          variant="ghost" 
          className={getMobileTabClass('/drafts')}
          asChild
          data-testid="nav-drafts-mobile"
        >
          <a href="/drafts" className="flex flex-col items-center py-4">
            <i className="fas fa-file-edit text-base mb-1.5"></i>
            <span className="text-xs font-medium">Drafts</span>
          </a>
        </Button>
      </div>
    </nav>
  );
}

function AppFooter() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-3 mb-4 md:mb-0">
            <div className="w-32 h-32 rounded-lg overflow-hidden">
              <img 
                src={myClubHistoryLogo} 
                alt="My Club History" 
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-semibold text-gray-900">My Club History</span>
          </div>
          <div className="flex items-center space-x-6 text-sm text-gray-600">
            <a href="#" className="hover:text-primary transition-colors">Data Retention Policy</a>
            <a href="#" className="hover:text-primary transition-colors">Privacy</a>
            <a href="#" className="hover:text-primary transition-colors">Support</a>
            <button className="hover:text-red-600 transition-colors">Delete My Data</button>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-gray-100 text-center text-xs text-gray-500">
          <p>© 2025 My Club History. Transform stories into history.</p>
        </div>
      </div>
    </footer>
  );
}

function Router() {
  return (
    <Switch>
      {/* Public routes - no auth required */}
      <Route path="/project/:shareId" component={PublicProjectPage} />
      <Route path="/club/:shareId" component={ClubWorkspace} />
      
      {/* New landing page - no auth required */}
      <Route path="/" component={ClubEntry} />
      
      {/* Protected routes - require auth (legacy admin interface) */}
      <Route path="/admin">
        <AuthGuard>
          <div className="min-h-screen bg-background">
            <AppHeader />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <MobileNavigation />
              <Switch>
                <Route path="/admin" component={HeroAdmin} />
                <Route path="/admin/project/:id/manage" component={BookProjectView} />
                <Route path="/admin/contribute/:id" component={ContributePage} />
                <Route path="/admin/upload">
                  {() => {
                    window.location.href = '/admin/book-projects';
                    return null;
                  }}
                </Route>
                <Route path="/admin/status" component={StatusPage} />
                <Route path="/admin/drafts" component={DraftsPage} />
                <Route path="/admin/book-projects" component={BookProjectsPage} />
                <Route component={NotFound} />
              </Switch>
            </div>
            <AppFooter />
            <GlobalStatusBar />
          </div>
        </AuthGuard>
      </Route>
      
      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
