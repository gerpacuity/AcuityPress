import { useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BookOpen, ArrowRight, Shield, Sparkles, Wand2, Crown, Users, FileText, Camera } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import myClubHistoryLogo from '@assets/my-club-history-logo.png';
import booksBackground from '@assets/Screenshot 2025-08-24 132042_1756670685351.png';

export default function ClubEntry() {
  const [clubCode, setClubCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubCode.trim()) return;

    setIsLoading(true);

    try {
      // Check if club exists by trying to fetch the project
      const response = await fetch(`/api/book-projects/by-share-id/${clubCode.trim()}`);
      
      if (response.ok) {
        const project = await response.json();
        // Redirect to club's public page
        setLocation(`/club/${clubCode.trim()}`);
      } else {
        toast({
          title: "Club not found",
          description: "Please check your club code and try again.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Unable to access club. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div 
      className="min-h-screen relative overflow-hidden"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.92) 0%, rgba(30, 41, 59, 0.88) 50%, rgba(51, 65, 85, 0.85) 100%), url(${booksBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Hero Section */}
      <div className="relative">
        <div className="max-w-4xl mx-auto px-6 py-16 text-center">
          {/* Logo */}
          <div className="w-56 h-56 mx-auto mb-12 rounded-3xl overflow-hidden shadow-2xl ring-4 ring-white/20 backdrop-blur-sm">
            <img 
              src={myClubHistoryLogo} 
              alt="My Club History" 
              className="w-full h-full object-contain bg-gradient-to-br from-white to-gray-50"
            />
          </div>
          
          {/* Main Heading */}
          <div className="relative">
            <h1 className="text-6xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-white via-yellow-100 to-yellow-200 mb-8 tracking-normal">
              My Club History
            </h1>
          </div>
          
          <p className="text-2xl text-slate-200 mb-16 max-w-3xl mx-auto leading-relaxed font-light">
            Transform your community stories into 
            <span className="text-yellow-300 font-medium"> published history</span>. 
            Enter your club code to access your private workspace.
          </p>
        </div>
      </div>
      {/* Features Section */}
      <div className="bg-gradient-to-b from-white via-slate-50 to-white py-24 relative">
        {/* Decorative Elements */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
          <div className="absolute top-20 left-16 w-72 h-72 bg-yellow-100 rounded-full mix-blend-multiply filter blur-xl opacity-30 animate-pulse"></div>
          <div className="absolute top-32 right-20 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-8 relative">
          <div className="text-center mb-20">
            
            <h2 className="text-5xl md:text-6xl font-bold text-gray-900 mb-8 leading-tight tracking-normal">
              Your Private Club
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-600 to-amber-600 pt-[10px] pb-[10px]">Publishing Platform</span>
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
              Everything your club needs to create, organize, and publish your community history with 
              <span className="font-semibold text-gray-800">professional excellence</span>.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10 mb-20">
            <div className="group text-center hover:transform hover:scale-105 transition-all duration-300">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-slate-600 to-slate-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300">
                  <Users className="h-12 w-12 text-white" />
                </div>
                
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4 tracking-normal">Collect Stories</h3>
              <p className="text-gray-600 leading-relaxed text-lg">
                Members can easily upload audio recordings, photos, documents, and memories through your club's 
                <span className="font-semibold text-gray-800"> private workspace</span>.
              </p>
            </div>

            <div className="group text-center hover:transform hover:scale-105 transition-all duration-300">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-slate-600 to-slate-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300">
                  <Wand2 className="h-12 w-12 text-white" />
                </div>
                
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4 tracking-normal">AI-Powered Drafts</h3>
              <p className="text-gray-600 leading-relaxed text-lg">
                Our AI transforms your collected stories into 
                <span className="font-semibold text-gray-800"> polished chapter drafts</span>, 
                maintaining your club's unique voice and style.
              </p>
            </div>

            <div className="group text-center hover:transform hover:scale-105 transition-all duration-300">
              <div className="relative">
                <div className="w-24 h-24 bg-gradient-to-br from-slate-600 to-slate-700 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl group-hover:shadow-2xl transition-all duration-300">
                  <BookOpen className="h-12 w-12 text-white" />
                </div>
                
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-4 tracking-normal">Professional Publishing</h3>
              <p className="text-gray-600 leading-relaxed text-lg">
                From first story to finished book - we handle the entire 
                <span className="font-semibold text-gray-800"> publishing process </span> 
                for your club's history.
              </p>
            </div>
          </div>

          {/* Club Code Entry - Premium Design */}
          <div className="max-w-lg mx-auto">
            <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur-xl rounded-3xl overflow-hidden relative">
              {/* Premium Card Header */}
              <div className="bg-gradient-to-r from-slate-800 to-slate-900 p-8 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/10 to-amber-400/10"></div>
                <div className="relative">
                  <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                    <Users className="h-8 w-8 text-yellow-300" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2 tracking-normal">Access Your Club</h3>
                  <p className="text-blue-100 text-sm">Enter your exclusive club workspace</p>
                </div>
              </div>
              
              <CardContent className="p-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="relative">
                    <Input
                      type="text"
                      placeholder="Enter your club code (e.g., amazing-stories-123)"
                      value={clubCode}
                      onChange={(e) => setClubCode(e.target.value)}
                      className="text-center text-lg p-6 border-2 border-gray-200 focus:border-yellow-400 focus:ring-4 focus:ring-yellow-100 rounded-2xl bg-gray-50/50 transition-all duration-300"
                      data-testid="input-club-code"
                    />
                    <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                      <Shield className="h-5 w-5 text-gray-400" />
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-lg p-6 text-gray-900 font-bold tracking-normal rounded-2xl shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-300"
                    disabled={isLoading || !clubCode.trim()}
                    data-testid="button-enter-club"
                  >
                    {isLoading ? (
                      <div className="flex items-center justify-center">
                        <div className="w-5 h-5 border-2 border-gray-800 border-t-transparent rounded-full animate-spin mr-3"></div>
                        Finding your club...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center">
                        <Users className="h-5 w-5 mr-3" />
                        Enter Club Workspace
                        <ArrowRight className="h-5 w-5 ml-3" />
                      </div>
                    )}
                  </Button>
                </form>
                
                <div className="mt-8 p-4 bg-gray-50 rounded-2xl">
                  <p className="text-sm text-gray-600 text-center mb-2 font-medium">Don't have a club code?</p>
                  <p className="text-xs text-gray-500 text-center leading-relaxed">
                    Contact your club coordinator or visit your club's contribution page directly.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
      {/* Premium Footer */}
      <footer className="bg-gradient-to-b from-slate-50 to-slate-100 py-12 border-t border-slate-200/50">
        <div className="max-w-6xl mx-auto px-8">
          {/* Admin Access */}
          <div className="text-center mb-8">
            <a 
              href="/admin" 
              className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-slate-700 to-slate-800 hover:from-slate-800 hover:to-slate-900 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300"
              data-testid="link-hero-admin"
            >
              <Shield className="h-5 w-5 mr-2" />
              Hero Books Admin Dashboard
              <ArrowRight className="h-4 w-4 ml-2" />
            </a>
          </div>
          
          {/* Brand Section */}
          <div className="text-center border-t border-slate-200/50 pt-8">
            <div className="flex items-center justify-center space-x-4 mb-6">
              <div className="w-12 h-12 rounded-xl overflow-hidden shadow-lg ring-2 ring-slate-200">
                <img 
                  src={myClubHistoryLogo} 
                  alt="My Club History" 
                  className="w-full h-full object-contain bg-white"
                />
              </div>
              <div className="text-left">
                <span className="font-bold text-xl text-gray-900 tracking-normal">My Club History</span>
                <p className="text-sm text-gray-500">Premium Publishing Platform</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 font-medium">
              © 2025 My Club History. Transform stories into history.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}