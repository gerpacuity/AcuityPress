import { useState, useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Lock, Shield, Users, Upload, FolderOpen, BookOpen, Settings, QrCode, Copy, Share2, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import QRCode from 'qrcode';

// Import the club components
// Upload functionality is available on the public club page
import { CollectionsTab } from '@/components/club/CollectionsTab';
import { DraftsTab } from '@/components/club/DraftsTab';
import { ProgressTab } from '@/components/club/ProgressTab';

// Public Club Landing Component (Tier 1)
function PublicClubLanding({ project }: { project: any }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Professional Club Header */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-navy-900 to-navy-700 p-12 text-white shadow-2xl mb-12" style={{background: 'linear-gradient(to bottom, #1e3a8a, #1e40af, #3b82f6)'}}>
          <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent"></div>
          <div className="relative">
            {/* Club Crest - Prominent Top Position */}
            {project.cover_image_url && (
              <div className="flex justify-center mb-8">
                <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-2xl border-2 border-white/30 flex items-center justify-center overflow-hidden shadow-2xl">
                  <img 
                    src={project.cover_image_url}
                    alt="Club crest"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            
            <div className="flex items-start justify-between mb-8">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20">
                    <BookOpen className="h-8 w-8 text-white" />
                  </div>
                  <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">
                      {project.title}
                    </h1>
                    <div className="flex items-center gap-3">
                      <div className="flex items-center px-4 py-2 bg-green-600/80 backdrop-blur-sm text-white rounded-lg text-sm font-medium border border-white/20">
                        <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse"></div>
                        Community Project in Progress
                      </div>
                      <div className="flex items-center px-4 py-2 bg-white/15 backdrop-blur-sm text-white rounded-lg text-sm font-medium border border-white/20">
                        <Users className="h-4 w-4 mr-2" />
                        Open to Contributors  
                      </div>
                    </div>
                  </div>
                </div>
                
                {project.description && (
                  <p className="text-xl text-blue-100 leading-relaxed max-w-3xl">
                    {project.description}
                  </p>
                )}
              </div>
            </div>
          </div>
          
          {/* Subtle Decorative Elements */}
          <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>
          <div className="absolute -top-6 -left-6 w-16 h-16 bg-blue-300/10 rounded-full blur-xl"></div>
        </div>

        {/* Professional Action Cards */}
        <div className="grid md:grid-cols-2 gap-8 mb-12">
          <Card className="group relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1" style={{background: 'linear-gradient(to bottom right, #1e40af, #3b82f6)'}}>
            <div className="absolute inset-0 bg-gradient-to-r from-black/5 to-transparent"></div>
            <CardHeader className="text-center relative z-10 pb-4">
              <div className="mx-auto mb-6 p-4 bg-white/15 backdrop-blur-sm rounded-xl border border-white/20 w-fit">
                <Upload className="h-10 w-10 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-white mb-2">Share Your Stories</CardTitle>
              <p className="text-blue-100 text-sm">
                Audio • Photos • Documents • Web Content
              </p>
            </CardHeader>
            <CardContent className="text-center relative z-10">
              <p className="text-blue-100 mb-8 leading-relaxed">
                Upload photos, documents, audio recordings, or share memories to contribute to our club's history.
              </p>
              <Button 
                className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold py-3 text-lg shadow-lg hover:shadow-xl transition-all duration-200"
                onClick={() => window.location.href = `/project/${project.share_id}`}
                data-testid="button-contribute-stories"
              >
                <Upload className="h-5 w-5 mr-3" />
                Start Contributing
              </Button>
            </CardContent>
          </Card>

          <Card className="group relative overflow-hidden border-0 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1" style={{background: 'linear-gradient(to bottom right, #374151, #1f2937)'}}>
            <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent"></div>
            <CardHeader className="text-center relative z-10 pb-4">
              <div className="mx-auto mb-6 p-4 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20 w-fit">
                <Settings className="h-10 w-10 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold text-white mb-2">Club Management</CardTitle>
              <p className="text-gray-300 text-sm">
                Analytics • Content • Organization • Administration
              </p>
            </CardHeader>
            <CardContent className="text-center relative z-10">
              <p className="text-gray-300 mb-8 leading-relaxed">
                Access the private workspace to organize content, create chapters, and manage the book project.
              </p>
              <Button 
                variant="outline"
                className="w-full bg-white/10 border-white/30 text-white hover:bg-white/20 font-semibold py-3 text-lg backdrop-blur-sm transition-all duration-200"
                onClick={() => {
                  window.location.search = '?admin=true';
                }}
                data-testid="button-admin-access"
              >
                <Lock className="h-5 w-5 mr-3" />
                Admin Access
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Professional About Section */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-10">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-3 mb-4">
              <div className="p-3 bg-navy-100 rounded-xl" style={{backgroundColor: '#dbeafe'}}>
                <BookOpen className="h-6 w-6 text-navy-600" style={{color: '#1e40af'}} />
              </div>
              <h2 className="text-3xl font-bold text-navy-900" style={{color: '#1e3a8a'}}>About This Project</h2>
            </div>
            <p className="text-lg text-gray-600 max-w-3xl mx-auto">
              Building a lasting legacy of community memories through collaborative storytelling
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Upload className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">How to Contribute</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-700">Share photos with stories behind them</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-700">Record audio memories or interviews</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-700">Upload historical documents</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-gray-700">Add captions and context to materials</span>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <Settings className="h-5 w-5 text-gray-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">What Happens Next</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="text-gray-700">Content is organized by club coordinators</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="text-gray-700">AI helps draft chapters from your stories</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="text-gray-700">Club reviews and edits all content</span>
                </div>
                <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                  <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  <span className="text-gray-700">Final book is professionally published</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Admin Authentication Component
function AdminAuth({ onAuthenticated, shareId }: { onAuthenticated: () => void; shareId: string }) {
  const [password, setPassword] = useState('');
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      // Check the club-specific admin password
      const response = await fetch(`/api/book-projects/verify-admin-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          share_id: shareId,
          password: password
        }),
      });

      if (response.ok) {
        onAuthenticated();
        setShowError(false);
        toast({
          title: "Access Granted",
          description: "Welcome to your club workspace",
        });
      } else {
        setShowError(true);
        toast({
          title: "Access Denied", 
          description: "Incorrect password",
          variant: "destructive"
        });
      }
    } catch (error) {
      setShowError(true);
      toast({
        title: "Error", 
        description: "Unable to verify password. Please try again.",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex items-center justify-center">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Shield className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
          <CardTitle className="text-xl font-bold text-gray-900">Club Admin Access</CardTitle>
          <p className="text-sm text-gray-600 mt-2">
            Enter your admin credentials to access the club workspace.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Input
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={showError ? "border-red-500" : ""}
                data-testid="input-admin-password"
              />
              {showError && (
                <p className="text-sm text-red-600 mt-1">Incorrect password</p>
              )}
            </div>
            <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700" data-testid="button-admin-login">
              <Lock className="h-4 w-4 mr-2" />
              Access Workspace
            </Button>
          </form>
          
          <div className="mt-4 text-center">
            <Button 
              variant="ghost" 
              onClick={() => window.location.href = window.location.href.split('?')[0]}
              className="text-sm text-gray-500 hover:text-gray-700"
              data-testid="button-back-to-public"
            >
              Back to public page
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Club Admin Workspace Component (Tier 2)
function ClubAdminWorkspace({ project }: { project: any }) {
  const [, setLocation] = useLocation();
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const { toast } = useToast();

  // Generate QR code for the club URL
  useEffect(() => {
    const generateQRCode = async () => {
      try {
        const clubUrl = `${window.location.origin}/club/${project.share_id}`;
        const qrDataUrl = await QRCode.toDataURL(clubUrl, {
          width: 200,
          margin: 2,
          color: {
            dark: '#1e293b', // slate-800
            light: '#ffffff'
          }
        });
        setQrCodeDataUrl(qrDataUrl);
      } catch (error) {
        console.error('Error generating QR code:', error);
      }
    };

    if (project?.share_id) {
      generateQRCode();
    }
  }, [project?.share_id]);

  const handleCopyLink = async () => {
    const clubUrl = `${window.location.origin}/club/${project.share_id}`;
    try {
      await navigator.clipboard.writeText(clubUrl);
      toast({
        title: "Link Copied",
        description: "Club link has been copied to your clipboard.",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Unable to copy link. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleShare = async () => {
    const clubUrl = `${window.location.origin}/club/${project.share_id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: project.title,
          text: `Join our club history project: ${project.title}`,
          url: clubUrl,
        });
      } catch (error) {
        // User cancelled or share failed, fall back to copy
        handleCopyLink();
      }
    } else {
      // Share API not supported, fall back to copy
      handleCopyLink();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      <div className="max-w-6xl mx-auto p-6">
        {/* Professional Header with Navy Blue Gradient */}
        <div className="relative overflow-hidden rounded-2xl p-8 text-white shadow-2xl mb-8" style={{background: 'linear-gradient(to bottom, #1e3a8a, #1e40af, #3b82f6)'}}>
          <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent"></div>
          <div className="relative">
            {/* Club Crest - Prominent Top Position */}
            {project.cover_image_url && (
              <div className="flex justify-center mb-6">
                <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-2xl border-2 border-white/30 flex items-center justify-center overflow-hidden shadow-2xl">
                  <img 
                    src={project.cover_image_url}
                    alt="Club crest"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button 
                  variant="ghost" 
                  onClick={() => setLocation('/')}
                  className="text-white/80 hover:text-white hover:bg-white/10 border border-white/20"
                  data-testid="button-back-to-home"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Club Entry
                </Button>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight" data-testid="text-project-title">
                    {project.title}
                  </h1>
                  {project.description && (
                    <p className="text-blue-100 mt-2 leading-relaxed" data-testid="text-project-description">
                      {project.description}
                    </p>
                  )}
                </div>
              </div>
              
              {/* Share Club Section - White Card */}
              <Card className="w-80 bg-white/95 backdrop-blur-sm border-white/20">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2 text-gray-900">
                    <QrCode className="h-5 w-5" />
                    Share Your Club
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* QR Code */}
                  <div className="text-center">
                    {qrCodeDataUrl && (
                      <img 
                        src={qrCodeDataUrl} 
                        alt="Club QR Code" 
                        className="mx-auto mb-2 rounded-lg border border-gray-200"
                      />
                    )}
                    <p className="text-sm text-gray-600">
                      Scan to join: <span className="font-mono text-xs">{project.share_id}</span>
                    </p>
                  </div>
                  
                  {/* Share Actions */}
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleCopyLink}
                      className="flex-1"
                      data-testid="button-copy-club-link"
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Copy Link
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={handleShare}
                      className="flex-1"
                      data-testid="button-share-club"
                    >
                      <Share2 className="h-4 w-4 mr-1" />
                      Share
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
          <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>
          <div className="absolute -top-6 -left-6 w-16 h-16 bg-blue-300/10 rounded-full blur-xl"></div>
        </div>

        {/* Enhanced Critical Tabs */}
        <Tabs defaultValue="collections" className="w-full">
          <TabsList className="grid grid-cols-3 gap-6 w-full h-auto p-0 bg-transparent mb-8">
            <TabsTrigger 
              value="collections" 
              className="flex flex-col items-center p-8 h-auto bg-white border-2 border-blue-200 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-200 data-[state=active]:border-blue-500 data-[state=active]:bg-blue-50 data-[state=active]:shadow-2xl group cursor-pointer w-full"
              data-testid="tab-collections"
            >
              <div className="flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4 group-data-[state=active]:bg-blue-500 transition-colors">
                <FolderOpen className="h-8 w-8 text-blue-600 group-data-[state=active]:text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center whitespace-normal">Collections Manager</h3>
              <p className="text-sm text-gray-600 text-center leading-relaxed max-w-full break-words hyphens-auto px-2 whitespace-normal">Organize and review all uploaded content including audio, documents, photos, and web links</p>
            </TabsTrigger>
            <TabsTrigger 
              value="progress" 
              className="flex flex-col items-center p-8 h-auto bg-white border-2 border-purple-200 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-200 data-[state=active]:border-purple-500 data-[state=active]:bg-purple-50 data-[state=active]:shadow-2xl group cursor-pointer w-full"
              data-testid="tab-progress"
            >
              <div className="flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4 group-data-[state=active]:bg-purple-500 transition-colors">
                <Target className="h-8 w-8 text-purple-600 group-data-[state=active]:text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center whitespace-normal">Progress Tracker</h3>
              <p className="text-sm text-gray-600 text-center leading-relaxed max-w-full break-words hyphens-auto px-2 whitespace-normal">16-week structured timeline with theme selection and target tracking</p>
            </TabsTrigger>
            <TabsTrigger 
              value="drafts" 
              className="flex flex-col items-center p-8 h-auto bg-white border-2 border-green-200 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-200 data-[state=active]:border-green-500 data-[state=active]:bg-green-50 data-[state=active]:shadow-2xl group cursor-pointer w-full"
              data-testid="tab-drafts"
            >
              <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4 group-data-[state=active]:bg-green-500 transition-colors">
                <BookOpen className="h-8 w-8 text-green-600 group-data-[state=active]:text-white" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2 text-center whitespace-normal">Chapter Drafts</h3>
              <p className="text-sm text-gray-600 text-center leading-relaxed max-w-full break-words hyphens-auto px-2 whitespace-normal">Create and edit AI-generated chapter drafts from your collected community stories</p>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="collections" className="mt-6">
            <CollectionsTab projectId={project.id} />
          </TabsContent>

          <TabsContent value="progress" className="mt-6">
            <ProgressTab projectId={project.id} />
          </TabsContent>

          <TabsContent value="drafts" className="mt-6">
            <DraftsTab projectId={project.id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// Main Club Workspace Component
export default function ClubWorkspace() {
  const [match, params] = useRoute('/club/:shareId');
  const [location] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const shareId = params?.shareId;

  // Check if admin access is requested
  const urlParams = new URLSearchParams(window.location.search);
  const isAdminRequest = urlParams.get('admin') === 'true';

  // Check session storage for existing auth (disabled for testing)
  useEffect(() => {
    if (isAdminRequest) {
      // Clear any existing session for testing
      sessionStorage.removeItem(`club_admin_${shareId}`);
      // const adminAuth = sessionStorage.getItem(`club_admin_${shareId}`);
      // if (adminAuth === 'true') {
      //   setIsAuthenticated(true);
      // }
    }
  }, [isAdminRequest, shareId]);

  const { data: projectData, isLoading, error } = useQuery({
    queryKey: ['/api/book-projects/by-share-id', shareId],
    queryFn: async () => {
      const response = await fetch(`/api/book-projects/by-share-id/${shareId}`);
      if (!response.ok) throw new Error('Club not found');
      return response.json();
    },
    enabled: !!shareId,
  });

  const handleAuthenticated = () => {
    setIsAuthenticated(true);
    sessionStorage.setItem(`club_admin_${shareId}`, 'true');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading club workspace...</p>
        </div>
      </div>
    );
  }

  if (error || !projectData?.project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-white flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="text-center py-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Club Not Found</h2>
            <p className="text-gray-600 mb-4">
              The club code you entered doesn't exist or has been removed.
            </p>
            <Button onClick={() => window.location.href = '/'} data-testid="button-back-to-entry">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Club Entry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const project = projectData.project;

  // Show different views based on access level
  if (isAdminRequest && !isAuthenticated) {
    return <AdminAuth onAuthenticated={handleAuthenticated} shareId={shareId!} />;
  }

  if (isAdminRequest && isAuthenticated) {
    return <ClubAdminWorkspace project={project} />;
  }

  // Default: Public club landing page
  return <PublicClubLanding project={project} />;
}