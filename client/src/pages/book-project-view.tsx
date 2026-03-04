import { useState, useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ArrowLeft,
  Upload,
  FileText,
  CheckSquare,
  Square,
  Wand2,
  Eye,
  Edit3,
  Save,
  X,
  Plus,
  Trash2,
  FolderOpen,
  Download,
  ExternalLink,
  Clock,
  Users,
  BookOpen,
  Sparkles,
  Lock,
  Shield,
  FileAudio,
  Image,
  Globe,
  Mic,
  Camera,
  Link,
  AlertCircle,
  CheckCircle,
  Filter,
  Search,
  Calendar,
  User,
  MapPin,
  Tag
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Submission, Chapter, BookProject } from '@shared/schema';

// Admin Password Check Component
function AdminPasswordCheck({ children }: { children: React.ReactNode }) {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const adminAuth = sessionStorage.getItem('admin_authenticated');
    if (adminAuth === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === 'hero-admin-2024') {
      setIsAuthenticated(true);
      sessionStorage.setItem('admin_authenticated', 'true');
      setShowError(false);
      toast({
        title: "Access Granted",
        description: "Welcome to the admin dashboard",
      });
    } else {
      setShowError(true);
      toast({
        title: "Access Denied",
        description: "Incorrect password",
        variant: "destructive"
      });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-white flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <Shield className="h-12 w-12 text-red-600 mx-auto mb-4" />
            <CardTitle className="text-xl font-bold text-gray-900">Admin Access Required</CardTitle>
            <p className="text-sm text-gray-600 mt-2">
              Project management requires admin access.
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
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
              <Button type="submit" className="w-full bg-red-600 hover:bg-red-700" data-testid="button-admin-login">
                <Lock className="h-4 w-4 mr-2" />
                Access Project
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

// Upload Tab Component
function UploadTab({ projectId }: { projectId: string }) {
  const [activeUploadType, setActiveUploadType] = useState<'audio' | 'document' | 'photo' | 'url'>('audio');
  const { toast } = useToast();

  return (
    <div className="space-y-6">
      {/* Upload Type Selection */}
      <div className="grid grid-cols-4 gap-4">
        <Button
          variant={activeUploadType === 'audio' ? 'default' : 'outline'}
          onClick={() => setActiveUploadType('audio')}
          className="flex flex-col items-center p-6 h-auto"
          data-testid="button-upload-audio"
        >
          <Mic className="h-8 w-8 mb-2" />
          <span>Audio</span>
        </Button>
        <Button
          variant={activeUploadType === 'document' ? 'default' : 'outline'}
          onClick={() => setActiveUploadType('document')}
          className="flex flex-col items-center p-6 h-auto"
          data-testid="button-upload-document"
        >
          <FileText className="h-8 w-8 mb-2" />
          <span>Document</span>
        </Button>
        <Button
          variant={activeUploadType === 'photo' ? 'default' : 'outline'}
          onClick={() => setActiveUploadType('photo')}
          className="flex flex-col items-center p-6 h-auto"
          data-testid="button-upload-photo"
        >
          <Camera className="h-8 w-8 mb-2" />
          <span>Photo</span>
        </Button>
        <Button
          variant={activeUploadType === 'url' ? 'default' : 'outline'}
          onClick={() => setActiveUploadType('url')}
          className="flex flex-col items-center p-6 h-auto"
          data-testid="button-upload-url"
        >
          <Globe className="h-8 w-8 mb-2" />
          <span>Web Content</span>
        </Button>
      </div>

      {/* Upload Interface based on type */}
      {activeUploadType === 'audio' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileAudio className="h-5 w-5 mr-2" />
              Upload Audio Recording
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share your stories, interviews, or memories through audio recordings.</p>
            {/* Audio upload form would go here */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Mic className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop audio files or click to browse</p>
              <p className="text-sm text-gray-500">Supports MP3, WAV, M4A and other audio formats</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'document' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Upload Document
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share historical documents, letters, or written materials.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop documents or click to browse</p>
              <p className="text-sm text-gray-500">Supports PDF, DOC, TXT and image files</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'photo' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Image className="h-5 w-5 mr-2" />
              Upload Photo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Share historical photos, documents, or visual memories.</p>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-700 mb-2">Drop photos or click to browse</p>
              <p className="text-sm text-gray-500">Supports JPG, PNG, HEIC and other image formats</p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeUploadType === 'url' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Globe className="h-5 w-5 mr-2" />
              Import Web Content
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">Import content from web pages, articles, or online archives.</p>
            <div className="space-y-4">
              <Input 
                placeholder="https://example.com/article-or-content"
                className="text-lg p-4"
                data-testid="input-url"
              />
              <Button className="w-full" data-testid="button-import-url">
                <Download className="h-4 w-4 mr-2" />
                Import Content
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Collections Tab Component (formerly Status)
function CollectionsTab({ projectId }: { projectId: string }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const { data: submissionsData, isLoading } = useQuery({
    queryKey: ['/api/submissions', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/submissions?project_id=${projectId}`);
      return response.json();
    },
  });

  const submissions = submissionsData?.submissions || [];

  const filteredSubmissions = submissions.filter((submission: Submission) => {
    const matchesSearch = submission.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         submission.contributor_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || submission.status === filterStatus;
    const matchesType = filterType === 'all' || submission.file_type === filterType || submission.source_type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading collections...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="flex-1 min-w-64">
          <Input
            placeholder="Search by title or contributor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full"
            data-testid="input-search-collections"
          />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48" data-testid="select-filter-status">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="uploaded">Uploaded</SelectItem>
            <SelectItem value="transcribing">Processing</SelectItem>
            <SelectItem value="transcribed">Ready</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-48" data-testid="select-filter-type">
            <SelectValue placeholder="Filter by type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="audio">Audio</SelectItem>
            <SelectItem value="document">Document</SelectItem>
            <SelectItem value="photo">Photo</SelectItem>
            <SelectItem value="url">Web Content</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Submissions Grid */}
      <div className="grid gap-4">
        {filteredSubmissions.map((submission: Submission) => (
          <Card key={submission.id} className="border-l-4 border-l-blue-500">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-lg" data-testid={`text-submission-title-${submission.id}`}>
                      {submission.title || 'Untitled Submission'}
                    </h3>
                    <Badge variant={submission.status === 'transcribed' ? 'default' : 'secondary'}>
                      {submission.status}
                    </Badge>
                    <Badge variant="outline">
                      {submission.file_type || submission.source_type}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                    <span className="flex items-center gap-1">
                      <User className="h-4 w-4" />
                      {submission.contributor_name || 'Anonymous'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      {submission.created_at ? new Date(submission.created_at).toLocaleDateString() : 'Unknown'}
                    </span>
                  </div>

                  {submission.notes && (
                    <p className="text-gray-700 mb-3">{submission.notes}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" size="sm" data-testid={`button-view-${submission.id}`}>
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  {submission.status === 'transcribed' && (
                    <Button variant="outline" size="sm" data-testid={`button-use-in-draft-${submission.id}`}>
                      <Plus className="h-4 w-4 mr-1" />
                      Use in Draft
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredSubmissions.length === 0 && (
        <div className="text-center py-12">
          <FolderOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">No collections found</h3>
          <p className="text-gray-500">
            {searchTerm || filterStatus !== 'all' || filterType !== 'all' 
              ? 'Try adjusting your filters or search terms'
              : 'Upload some content to get started'}
          </p>
        </div>
      )}
    </div>
  );
}

// Drafts Tab Component  
function DraftsTab({ projectId }: { projectId: string }) {
  const [editingChapter, setEditingChapter] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const { data: chaptersData, isLoading } = useQuery({
    queryKey: ['/api/chapters', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/chapters?project_id=${projectId}`);
      return response.json();
    },
  });

  const chapters = chaptersData?.chapters || [];

  if (isLoading) {
    return <div className="text-center py-8">Loading drafts...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Create New Chapter Button */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Chapter Drafts</h2>
        <Button data-testid="button-create-chapter">
          <Plus className="h-4 w-4 mr-2" />
          New Chapter
        </Button>
      </div>

      {/* Chapters List */}
      <div className="space-y-4">
        {chapters.map((chapter: Chapter) => (
          <Card key={chapter.id} className="border-l-4 border-l-green-500">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <BookOpen className="h-5 w-5 mr-2" />
                  {chapter.title}
                </CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" data-testid={`button-edit-chapter-${chapter.id}`}>
                    <Edit3 className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" data-testid={`button-preview-chapter-${chapter.id}`}>
                    <Eye className="h-4 w-4 mr-1" />
                    Preview
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-3">{chapter.content?.substring(0, 200)}...</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  Last edited {chapter.updated_at ? new Date(chapter.updated_at).toLocaleDateString() : 'Unknown'}
                </span>
                <Badge variant="outline">
                  {chapter.status}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {chapters.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">No drafts yet</h3>
          <p className="text-gray-500 mb-4">Create your first chapter to start writing your community history</p>
          <Button data-testid="button-create-first-chapter">
            <Plus className="h-4 w-4 mr-2" />
            Create First Chapter
          </Button>
        </div>
      )}
    </div>
  );
}

export default function BookProjectView() {
  const [match, params] = useRoute('/project/:id/manage');
  const [, setLocation] = useLocation();
  const projectId = params?.id;

  const { data: project, isLoading } = useQuery({
    queryKey: ['/api/book-projects', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/book-projects/${projectId}`);
      if (!response.ok) throw new Error('Project not found');
      return response.json();
    },
    enabled: !!projectId,
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading project...</div>;
  }

  if (!project) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Project not found</h2>
        <Button onClick={() => setLocation('/')} data-testid="button-back-to-projects">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Projects
        </Button>
      </div>
    );
  }

  return (
    <AdminPasswordCheck>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
        <div className="max-w-6xl mx-auto p-6">
          {/* Professional Header with Navy Blue Gradient */}
          <div className="relative overflow-hidden rounded-2xl p-8 text-white shadow-2xl mb-8" style={{background: 'linear-gradient(to bottom, #1e3a8a, #1e40af, #3b82f6)'}}>
            <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent"></div>
            <div className="relative">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Button 
                    variant="ghost" 
                    onClick={() => setLocation('/')}
                    className="text-white/80 hover:text-white hover:bg-white/10 border border-white/20"
                    data-testid="button-back-to-projects"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Club Entry
                  </Button>
                  <div className="flex items-center gap-4">
                    {project.cover_image_url && (
                      <div className="w-16 h-16 bg-white/10 rounded-lg border border-white/20 flex items-center justify-center overflow-hidden">
                        <img 
                          src={project.cover_image_url.startsWith('/objects/') ? `/api/object-storage${project.cover_image_url}` : project.cover_image_url}
                          alt="Club crest"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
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
                </div>
              </div>
            </div>
            <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>
            <div className="absolute -top-6 -left-6 w-16 h-16 bg-blue-300/10 rounded-full blur-xl"></div>
          </div>

          {/* Tabs for different sections */}
          <Tabs defaultValue="uploads" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="uploads" className="flex items-center gap-2" data-testid="tab-uploads">
                <Upload className="h-4 w-4" />
                Uploads
              </TabsTrigger>
              <TabsTrigger value="collections" className="flex items-center gap-2" data-testid="tab-collections">
                <FolderOpen className="h-4 w-4" />
                Collections
              </TabsTrigger>
              <TabsTrigger value="drafts" className="flex items-center gap-2" data-testid="tab-drafts">
                <BookOpen className="h-4 w-4" />
                Chapter Drafts
              </TabsTrigger>
            </TabsList>

            <TabsContent value="uploads" className="mt-6">
              <UploadTab projectId={projectId!} />
            </TabsContent>

            <TabsContent value="collections" className="mt-6">
              <CollectionsTab projectId={projectId!} />
            </TabsContent>

            <TabsContent value="drafts" className="mt-6">
              <DraftsTab projectId={projectId!} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AdminPasswordCheck>
  );
}