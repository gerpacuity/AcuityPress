import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Clock, 
  CheckCircle, 
  FileAudio, 
  FileImage, 
  FileText, 
  Search,
  Filter,
  Eye,
  Download,
  ExternalLink,
  Upload,
  Trash2,
  Lock,
  Shield,
  Link2,
  RefreshCw
} from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import type { Submission } from '@shared/schema';
import clubBooksImage from '@assets/club-books.png';

function AdminPasswordCheck({ children }: { children: React.ReactNode }) {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showError, setShowError] = useState(false);
  const { toast } = useToast();

  // Check if already authenticated in session storage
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
              This page contains sensitive project data and requires admin access.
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
                Access Dashboard
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}

export default function StatusPage() {
  const [location] = useLocation();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const projectFilter = urlParams.get('project');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Delete submission mutation
  const deleteSubmission = useMutation({
    mutationFn: async (submissionId: string) => {
      const response = await fetch(`/api/submissions/${submissionId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error(`Failed to delete submission: ${response.status}`);
      return { success: true };
    },
    onSuccess: (data, submissionId) => {
      // Remove from cache immediately
      queryClient.setQueryData(['/api/submissions'], (oldData: any) => {
        if (!oldData?.submissions) return oldData;
        return {
          ...oldData,
          submissions: oldData.submissions.filter((sub: any) => sub.id !== submissionId)
        };
      });

      // Force a fresh fetch from server
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });

      toast({
        title: "Submission Deleted",
        description: "The submission has been permanently removed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Delete Failed", 
        description: "Failed to delete the submission. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Fetch all book projects for lookup
  const { data: allProjectsData } = useQuery({
    queryKey: ['/api/book-projects'],
    queryFn: async () => {
      const response = await fetch('/api/book-projects');
      if (!response.ok) throw new Error('Failed to fetch book projects');
      return response.json() as Promise<{ projects: any[] }>;
    },
  });

  // Create project lookup map
  const projectLookup = allProjectsData?.projects.reduce((acc: any, project: any) => {
    acc[project.id] = project.title;
    return acc;
  }, {}) || {};

  // Fetch submissions
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/submissions'],
    queryFn: async () => {
      const response = await fetch('/api/submissions');
      if (!response.ok) throw new Error('Failed to fetch submissions');
      return response.json() as Promise<{ submissions: Submission[] }>;
    },
  });

  // Fetch project details if filtering by project
  const { data: projectData } = useQuery({
    queryKey: ['/api/book-projects', projectFilter],
    enabled: !!projectFilter,
    queryFn: async () => {
      const response = await fetch(`/api/book-projects/${projectFilter}`);
      if (!response.ok) throw new Error('Failed to fetch project');
      return response.json() as Promise<{ project: any; stats: any }>;
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading submissions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading submissions</p>
          <Button onClick={() => window.location.reload()}>Retry</Button>
        </div>
      </div>
    );
  }

  const submissions = data?.submissions || [];
  
  // Filter submissions
  const filteredSubmissions = submissions.filter((submission: Submission) => {
    const matchesSearch = searchQuery === '' || 
      submission.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      submission.contributor_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || submission.status === filterStatus;
    const matchesType = filterType === 'all' || submission.file_type === filterType;
    const matchesProject = !projectFilter || submission.book_project_id === projectFilter;
    return matchesSearch && matchesStatus && matchesType && matchesProject;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'transcribed': return 'bg-green-100 text-green-800';
      case 'transcribing': return 'bg-blue-100 text-blue-800';
      case 'uploaded': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'transcribed': return <CheckCircle className="h-4 w-4" />;
      case 'transcribing': return <Clock className="h-4 w-4 animate-pulse" />;
      case 'uploaded': return <Upload className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getFileIcon = (fileType: string) => {
    switch (fileType) {
      case 'audio': return <FileAudio className="h-4 w-4 text-blue-600" />;
      case 'photo': return <FileImage className="h-4 w-4 text-green-600" />;
      case 'document': return <FileText className="h-4 w-4 text-purple-600" />;
      default: return <FileText className="h-4 w-4 text-gray-600" />;
    }
  };

  const getFileName = (submission: Submission) => {
    // Use original filename if available, otherwise fall back to title
    return submission.original_filename || submission.title || 'Unknown File';
  };

  const getFileUrl = (submission: Submission) => {
    // audio_file_path is used for all file types (misleading name)
    return submission.audio_file_path || null;
  };

  const getViewButtonText = (fileType: string) => {
    switch (fileType) {
      case 'audio': return 'Listen';
      case 'photo': return 'View Image';
      case 'document': return 'View Doc';
      default: return 'View';
    }
  };

  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const getJotformSubmissionUrl = (submission: Submission) => {
    if (!submission.jotform_submission_id || !submission.jotform_metadata) {
      return null;
    }
    
    try {
      const metadata = typeof submission.jotform_metadata === 'string' 
        ? JSON.parse(submission.jotform_metadata)
        : submission.jotform_metadata;
      
      const formID = metadata.formID || metadata.form_id;
      if (formID && submission.jotform_submission_id) {
        return `https://www.jotform.com/edit/${submission.jotform_submission_id}?formID=${formID}`;
      }
    } catch (e) {
      console.error('Failed to parse Jotform metadata:', e);
    }
    
    return null;
  };

  return (
    <AdminPasswordCheck>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Premium Hero Section */}
      <div 
        className="relative py-24"
        style={{
          backgroundImage: `url(${clubBooksImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Sophisticated Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/95 via-slate-800/90 to-slate-900/95"></div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <div className="inline-flex items-center px-6 py-3 rounded-full bg-white/10 backdrop-blur-md text-white text-sm font-medium mb-8 border border-white/20 shadow-lg">
            <Filter className="h-4 w-4 mr-2" />
            Content Review
          </div>
          <h1 className="text-6xl lg:text-7xl font-light text-white mb-8 leading-[1.1] tracking-tight">
            Track Your
            <br />
            <span className="block bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent font-medium leading-[1.1] pb-2">Progress</span>
          </h1>
          <p className="text-xl lg:text-2xl text-white/80 max-w-4xl mx-auto leading-relaxed font-light">
            {projectFilter && projectData ? (
              <>Monitor the progress of <strong>{projectData.project.title}</strong> submissions and access completed transcripts.</>
            ) : (
              <>Review and manage all uploaded content, track transcription progress, and access completed stories.</>
            )}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-20 pt-16">
        <div className="bg-white/80 backdrop-blur-sm border-0 shadow-2xl rounded-3xl overflow-hidden p-8">
          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Search by title or contributor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex gap-3">
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="uploaded">Uploaded</option>
                <option value="transcribing">Processing</option>
                <option value="transcribed">Complete</option>
              </select>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="audio">Audio</option>
                <option value="photo">Photos</option>
                <option value="document">Documents</option>
              </select>
            </div>
          </div>
        </div>

        {/* Premium Content Table */}
        <div className="bg-white/60 backdrop-blur-sm border-0 shadow-lg rounded-2xl overflow-hidden">
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No content found</h3>
              <p className="text-gray-600 mb-4">
                {searchQuery || filterStatus !== 'all' || filterType !== 'all' ? 
                  'Try adjusting your filters.' : 
                  'Upload your first piece of content to get started.'
                }
              </p>
              <Button asChild>
                <a href="/upload">Upload Content</a>
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Project</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">File Name</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Type</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Contributor</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Date</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredSubmissions.map((submission: Submission) => (
                    <tr key={submission.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">
                          {(submission.book_project_id && projectLookup[submission.book_project_id]) || 'Unknown Project'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="text-sm text-gray-600 font-mono">
                            {getFileName(submission)}
                          </div>
                          {submission.source === 'jotform' && (
                            <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                              <Link2 className="h-3 w-3 mr-1" />
                              Jotform
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          {getFileIcon(submission.file_type || '')}
                          <span className="ml-2 text-sm font-medium capitalize">
                            {submission.file_type || 'Unknown'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge className={`${getStatusColor(submission.status)} border-0`}>
                          <div className="flex items-center">
                            {getStatusIcon(submission.status)}
                            <span className="ml-1 capitalize">
                              {submission.status === 'transcribing' ? 'Processing' : submission.status}
                            </span>
                          </div>
                        </Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-sm">
                          <div className="font-medium text-gray-900">{submission.contributor_name}</div>
                          {submission.location && (
                            <div className="text-gray-500">{submission.location}</div>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500">
                        {submission.created_at ? format(new Date(submission.created_at), 'MMM d, yyyy') : 'Unknown'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {/* View Original File */}
                          {getFileUrl(submission) && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const fileUrl = getFileUrl(submission)!;
                                if (submission.file_type === 'photo') {
                                  // For images, open in a new window with proper image display
                                  const newWindow = window.open('', '_blank');
                                  if (newWindow) {
                                    newWindow.document.write(`
                                      <html>
                                        <head>
                                          <title>${submission.title}</title>
                                          <style>
                                            body { 
                                              margin: 0; 
                                              padding: 20px; 
                                              font-family: system-ui, sans-serif; 
                                              background: #000; 
                                              display: flex; 
                                              flex-direction: column;
                                              align-items: center;
                                              min-height: 100vh;
                                            }
                                            .header { 
                                              color: white; 
                                              text-align: center; 
                                              margin-bottom: 20px; 
                                            }
                                            img { 
                                              max-width: 90vw; 
                                              max-height: 80vh; 
                                              object-fit: contain; 
                                              border-radius: 8px;
                                              box-shadow: 0 4px 20px rgba(255,255,255,0.1);
                                            }
                                            .meta { 
                                              color: #ccc; 
                                              margin-top: 15px; 
                                              text-align: center; 
                                            }
                                          </style>
                                        </head>
                                        <body>
                                          <div class="header">
                                            <h2>${submission.title}</h2>
                                            <p>Contributor: ${submission.contributor_name}</p>
                                          </div>
                                          <img src="${fileUrl}" alt="${submission.title}" onload="console.log('Image loaded successfully')" onerror="document.body.innerHTML='<div style=\\'color:white;text-align:center;\\'><h2>Error loading image</h2><p>Unable to display: ${fileUrl}</p></div>'">
                                          <div class="meta">
                                            ${submission.location ? `<p>Location: ${submission.location}</p>` : ''}
                                            <p><a href="${fileUrl}" style="color: #60a5fa;" target="_blank">Open original file</a></p>
                                          </div>
                                        </body>
                                      </html>
                                    `);
                                    newWindow.document.close();
                                  }
                                } else {
                                  // For audio and documents, open directly
                                  window.open(fileUrl, '_blank', 'noopener,noreferrer');
                                }
                              }}
                            >
                              {getViewButtonText(submission.file_type || '')}
                              <ExternalLink className="ml-1 h-3 w-3" />
                            </Button>
                          )}
                          
                          {/* View Full Transcript */}
                          {submission.file_type === 'audio' && submission.transcript && submission.status === 'transcribed' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const newWindow = window.open('', '_blank');
                                if (newWindow) {
                                  newWindow.document.write(`
                                    <html>
                                      <head>
                                        <title>Transcript: ${submission.title}</title>
                                        <style>
                                          body { font-family: system-ui, sans-serif; max-width: 800px; margin: 2rem auto; padding: 2rem; line-height: 1.6; }
                                          .header { border-bottom: 1px solid #e5e7eb; padding-bottom: 1rem; margin-bottom: 2rem; }
                                          .title { font-size: 1.5rem; font-weight: bold; margin-bottom: 0.5rem; }
                                          .meta { color: #6b7280; font-size: 0.875rem; }
                                          .transcript { white-space: pre-wrap; }
                                        </style>
                                      </head>
                                      <body>
                                        <div class="header">
                                          <div class="title">${submission.title}</div>
                                          <div class="meta">
                                            Contributor: ${submission.contributor_name}<br>
                                            ${submission.location ? `Location: ${submission.location}<br>` : ''}
                                            Date: ${submission.created_at ? format(new Date(submission.created_at), 'MMM d, yyyy') : 'Unknown'}
                                          </div>
                                        </div>
                                        <div class="transcript">${submission.transcript}</div>
                                      </body>
                                    </html>
                                  `);
                                  newWindow.document.close();
                                }
                              }}
                            >
                              <Eye className="mr-1 h-3 w-3" />
                              Transcript
                            </Button>
                          )}
                          
                          {/* Download Original Audio File */}
                          {submission.file_type === 'audio' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={async () => {
                                try {
                                  const response = await fetch(`/api/submissions/${submission.id}/download-url`);
                                  if (response.ok) {
                                    const { downloadUrl, filename } = await response.json();
                                    const link = document.createElement('a');
                                    link.href = downloadUrl;
                                    link.download = filename;
                                    link.target = '_blank';
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                  } else {
                                    alert('Failed to get download link');
                                  }
                                } catch (error) {
                                  console.error('Download error:', error);
                                  alert('Error downloading file');
                                }
                              }}
                            >
                              <Download className="mr-1 h-3 w-3" />
                              Audio
                            </Button>
                          )}

                          {/* Download Transcript */}
                          {submission.file_type === 'audio' && submission.transcript && submission.status === 'transcribed' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const content = `Transcript: ${submission.title}
Contributor: ${submission.contributor_name}
${submission.location ? `Location: ${submission.location}` : ''}
Date: ${submission.created_at ? format(new Date(submission.created_at), 'MMM d, yyyy') : 'Unknown'}

---

${submission.transcript}`;
                                
                                const blob = new Blob([content], { type: 'text/plain' });
                                const url = URL.createObjectURL(blob);
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `transcript-${submission.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}.txt`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                                URL.revokeObjectURL(url);
                              }}
                            >
                              <Download className="mr-1 h-3 w-3" />
                              Transcript
                            </Button>
                          )}
                          
                          {/* View in Jotform */}
                          {submission.source === 'jotform' && getJotformSubmissionUrl(submission) && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => {
                                const jotformUrl = getJotformSubmissionUrl(submission);
                                if (jotformUrl) {
                                  window.open(jotformUrl, '_blank', 'noopener,noreferrer');
                                }
                              }}
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200"
                              data-testid={`button-view-jotform-${submission.id}`}
                            >
                              <Link2 className="mr-1 h-3 w-3" />
                              Jotform
                            </Button>
                          )}

                          {/* Retry Failed Download */}
                          {submission.source === 'jotform' && submission.processing_status === 'failed' && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={async () => {
                                toast({
                                  title: "Retry Not Implemented",
                                  description: "This feature is coming soon",
                                });
                              }}
                              className="text-amber-600 hover:text-amber-700 hover:bg-amber-50 border-amber-200"
                              data-testid={`button-retry-${submission.id}`}
                            >
                              <RefreshCw className="mr-1 h-3 w-3" />
                              Retry
                            </Button>
                          )}
                          
                          {/* Delete Submission */}
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => {
                              if (window.confirm(`Are you sure you want to delete "${submission.title || submission.original_filename || 'this submission'}"? This action cannot be undone.`)) {
                                deleteSubmission.mutate(submission.id);
                              }
                            }}
                            disabled={deleteSubmission.isPending}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
      </div>
    </AdminPasswordCheck>
  );
}