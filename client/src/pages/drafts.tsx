import { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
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
  Sparkles
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { Submission, Chapter } from '@shared/schema';
import clubBooksImage from '@assets/club-books.png';

export default function DraftsPage() {
  const [location] = useLocation();
  const urlParams = new URLSearchParams(location.split('?')[1] || '');
  const projectFilter = urlParams.get('project');
  
  const [selectedTranscripts, setSelectedTranscripts] = useState<string[]>([]);
  const [draftPrompt, setDraftPrompt] = useState('Create a compelling chapter for a community history book using these interview transcripts. Focus on common themes, interesting anecdotes, and the human stories that emerge. Structure it as a narrative chapter with proper flow and transitions.');
  const [customTitle, setCustomTitle] = useState('');
  const [selectedProject, setSelectedProject] = useState(projectFilter || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDraft, setEditingDraft] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch transcribed submissions for selection
  const { data: submissionsData } = useQuery({
    queryKey: ['/api/submissions'],
    queryFn: async () => {
      const response = await fetch('/api/submissions');
      if (!response.ok) throw new Error('Failed to fetch submissions');
      return response.json() as Promise<{ submissions: Submission[] }>;
    },
  });

  // Fetch existing drafts
  const { data: draftsData, isLoading: draftsLoading } = useQuery({
    queryKey: ['/api/drafts', projectFilter],
    queryFn: async () => {
      const url = projectFilter ? `/api/drafts?project=${projectFilter}` : '/api/drafts';
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch drafts');
      return response.json() as Promise<{ drafts: Chapter[] }>;
    },
  });

  // Fetch book projects for selection
  const { data: projectsData } = useQuery({
    queryKey: ['/api/book-projects'],
  });

  // Generate draft mutation
  const generateDraft = useMutation({
    mutationFn: async (data: { transcriptIds: string[], prompt: string, projectId: string, title: string }) => {
      const response = await fetch('/api/drafts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      
      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.details || result.error || 'Failed to generate draft');
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drafts'] });
      setSelectedTranscripts([]);
      setCustomTitle('');
      setDraftPrompt('Create a compelling chapter for a community history book using the provided content (transcripts, documents, photos). Focus on common themes, interesting anecdotes, and the human stories that emerge. Structure it as a narrative chapter with proper flow and transitions.');
      toast({
        title: "Draft Generated",
        description: "Your AI-generated draft has been created successfully.",
      });
    },
    onError: (error: Error) => {
      console.error('Draft generation error:', error);
      toast({
        title: "Generation Failed",
        description: error.message || "Failed to generate the draft. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Update draft mutation
  const updateDraft = useMutation({
    mutationFn: async (data: { id: string, content: string, title?: string }) => {
      const response = await fetch(`/api/drafts/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: data.content, title: data.title }),
      });
      if (!response.ok) throw new Error('Failed to update draft');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drafts'] });
      setEditingDraft(null);
      setEditContent('');
      toast({
        title: "Draft Updated",
        description: "Your changes have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to save changes. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Delete draft mutation
  const deleteDraft = useMutation({
    mutationFn: async (draftId: string) => {
      const response = await fetch(`/api/drafts/${draftId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete draft');
      return { success: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/drafts'] });
      toast({
        title: "Draft Deleted",
        description: "The draft has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Failed to delete the draft. Please try again.",
        variant: "destructive"
      });
    }
  });

  // Filter content: include all processed content with text (unified content model)
  const availableContent = submissionsData?.submissions?.filter(sub => {
    const hasUsableContent = (
      // Text content (YouTube transcripts, pasted text) - immediately available
      (sub.content_type === 'text' && sub.extracted_text) ||
      // Audio with transcripts  
      (sub.content_type === 'audio' && sub.processing_status === 'transcribed' && sub.extracted_text) ||
      // Documents and images (include all uploaded content regardless of processing status)
      (['document', 'image'].includes(sub.content_type)) ||
      // URLs stored for Claude processing during chapter generation
      (sub.content_type === 'url' && sub.raw_url)
    );
    
    return hasUsableContent && (!selectedProject || (sub.book_project_id && sub.book_project_id === selectedProject));
  }) || [];

  const handleContentToggle = (contentId: string) => {
    setSelectedTranscripts(prev => 
      prev.includes(contentId) 
        ? prev.filter(id => id !== contentId)
        : [...prev, contentId]
    );
  };

  const handleGenerateDraft = () => {
    if (selectedTranscripts.length === 0) {
      toast({
        title: "No Content Selected",
        description: "Please select at least one piece of content to generate a draft.",
        variant: "destructive"
      });
      return;
    }

    if (!selectedProject) {
      toast({
        title: "No Project Selected",
        description: "Please select a book project to create a draft.",
        variant: "destructive"
      });
      return;
    }

    // Generate title from custom input or contributor names
    const finalTitle = customTitle.trim() || 
      `Chapter: ${availableContent
        .filter(t => selectedTranscripts.includes(t.id))
        .map(t => t.contributor_name)
        .join(', ')}`;

    generateDraft.mutate({
      transcriptIds: selectedTranscripts,
      prompt: draftPrompt,
      projectId: selectedProject,
      title: finalTitle
    });
  };

  const handleEditDraft = (draft: Chapter) => {
    setEditingDraft(draft.id);
    setEditContent(draft.content || '');
  };

  // Helper function to get the correct file URL for downloading
  const getFileUrl = (content: Submission) => {
    // Use the download API endpoint for audio files
    if (content.content_type === 'audio' && content.audio_file_path) {
      return `/api/submissions/${content.id}/download`;
    }
    // For other files, we would need similar download endpoints
    // For now, return null as download functionality may not be implemented for all file types
    return null;
  };

  const handleSaveEdit = () => {
    if (!editingDraft) return;
    
    updateDraft.mutate({
      id: editingDraft,
      content: editContent
    });
  };

  const handleCancelEdit = () => {
    setEditingDraft(null);
    setEditContent('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Premium Hero Section */}
      <div 
        className="relative py-20"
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
            <Wand2 className="h-4 w-4 mr-2" />
            AI Draft Generation
            {projectFilter && (
              <span className="ml-2 px-2 py-0.5 bg-white/20 rounded text-xs">Filtered</span>
            )}
          </div>
          <h1 className="text-6xl lg:text-7xl font-light text-white mb-8 leading-tight tracking-tight">
            Create Your
            <br />
            <span className="block bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent font-medium">Chapters</span>
          </h1>
          <p className="text-xl lg:text-2xl text-white/80 max-w-4xl mx-auto leading-relaxed font-light">
            {projectFilter ? (
              <>Transform transcripts from your project into beautifully crafted narrative chapters.<br className="hidden lg:block" />AI-powered. Human-guided.</>                
            ) : (
              <>Select transcripts and generate AI-assisted chapter drafts for your community history.<br className="hidden lg:block" />Intelligent. Intuitive. Inspiring.</>
            )}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pb-20">
        <div className="bg-white/80 backdrop-blur-sm border-0 shadow-2xl rounded-3xl overflow-hidden p-8 space-y-8">
          
          {/* Section 1: Select Transcripts */}
          <div>
            <div className="flex items-center mb-6">
              <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-4">
                1
              </div>
              <h2 className="text-2xl font-semibold text-gray-900">Select Content</h2>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <CheckSquare className="mr-2 h-5 w-5" />
                  Choose Content for Chapter
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Select processed content (audio transcripts, documents, photos) to include in your AI-generated chapter draft
                </p>
              </CardHeader>
              <CardContent>
                {availableContent.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <p>No processed content available{projectFilter ? ' for this project' : ''}</p>
                    <p className="text-sm mt-1">Upload and process files first (audio, documents, photos)</p>
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                              <Checkbox
                                checked={selectedTranscripts.length === availableContent.length && availableContent.length > 0}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setSelectedTranscripts(availableContent.map(c => c.id));
                                  } else {
                                    setSelectedTranscripts([]);
                                  }
                                }}
                                className="mt-1"
                              />
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Title
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Type
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Contributor
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Location
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Content Preview
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Date
                            </th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {availableContent.map((content) => (
                            <tr key={content.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-4 whitespace-nowrap">
                                <Checkbox
                                  checked={selectedTranscripts.includes(content.id)}
                                  onCheckedChange={() => handleContentToggle(content.id)}
                                />
                              </td>
                              <td className="px-4 py-4">
                                <div className="font-medium text-gray-900 max-w-xs truncate" title={content.title}>
                                  {content.title}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <Badge variant="outline" className="text-xs font-medium">
                                  {content.content_type?.toUpperCase() || 'CONTENT'}
                                </Badge>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm text-gray-900 max-w-xs truncate" title={content.contributor_name}>
                                  {content.contributor_name}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm text-gray-500 max-w-xs truncate" title={content.location || ''}>
                                  {content.location || '-'}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="text-sm text-gray-500 max-w-xs truncate">
                                  {(content.content_type === 'audio' || content.content_type === 'text') && content.extracted_text ? (
                                    <span title="Content available for chapter generation" className="text-green-600 font-medium">
                                      Content available
                                    </span>
                                  ) : (content.content_type === 'document' || content.content_type === 'image') && content.attribution_summary ? (
                                    <span title={content.attribution_summary}>
                                      {content.attribution_summary.substring(0, 40)}...
                                    </span>
                                  ) : (
                                    <span className="text-gray-400 italic">No preview</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-500">
                                  {content.created_at ? new Date(content.created_at).toLocaleDateString() : 'Unknown'}
                                </div>
                              </td>
                              <td className="px-4 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  {(content.content_type === 'audio' || content.content_type === 'text') && content.extracted_text && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        const newWindow = window.open('', '_blank');
                                        if (newWindow) {
                                          newWindow.document.write(`
                                            <html>
                                              <head>
                                                <title>Transcript: ${content.title}</title>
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
                                                  <div class="title">${content.title}</div>
                                                  <div class="meta">
                                                    Contributor: ${content.contributor_name}<br>
                                                    ${content.location ? `Location: ${content.location}<br>` : ''}
                                                    Date: ${content.created_at ? new Date(content.created_at).toLocaleDateString() : 'Unknown'}
                                                  </div>
                                                </div>
                                                <div class="transcript">${content.extracted_text}</div>
                                              </body>
                                            </html>
                                          `);
                                          newWindow.document.close();
                                        }
                                      }}
                                      title="View transcript"
                                      className="h-8 w-8 p-0"
                                    >
                                      <Eye className="h-3 w-3" />
                                    </Button>
                                  )}
                                  {getFileUrl(content) && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => window.open(getFileUrl(content)!, '_blank')}
                                      title="Download original file"
                                      className="h-8 w-8 p-0"
                                    >
                                      <Download className="h-3 w-3" />
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Section 2: Generate Draft */}
          <div>
            <div className="flex items-center mb-6">
              <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-4">
                2
              </div>
              <h2 className="text-2xl font-semibold text-gray-900">Generate Draft</h2>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Wand2 className="mr-2 h-5 w-5" />
                  AI Chapter Creation
                </CardTitle>
                <p className="text-sm text-gray-600">
                  Configure your chapter settings and generate an AI-powered draft
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <FolderOpen className="inline mr-1 h-4 w-4" />
                    Book Project *
                  </label>
                  <Select value={selectedProject} onValueChange={setSelectedProject}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a book project" />
                    </SelectTrigger>
                    <SelectContent>
                      {projectsData && typeof projectsData === 'object' && 'projects' in projectsData && projectsData.projects ? (projectsData.projects as any[]).map((project: any) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.title}
                        </SelectItem>
                      )) : null}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Chapter Title (Optional)
                  </label>
                  <Input
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Enter custom chapter title or leave empty for auto-generated title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    AI Instructions
                  </label>
                  <Textarea
                    value={draftPrompt}
                    onChange={(e) => setDraftPrompt(e.target.value)}
                    placeholder="Provide instructions for how the AI should create the chapter..."
                    rows={4}
                    className="resize-none"
                  />
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t">
                  <p className="text-sm text-gray-600">
                    {selectedTranscripts.length} item{selectedTranscripts.length !== 1 ? 's' : ''} selected
                  </p>
                  <Button
                    onClick={handleGenerateDraft}
                    disabled={selectedTranscripts.length === 0 || generateDraft.isPending}
                    className="bg-indigo-600 hover:bg-indigo-700"
                  >
                    {generateDraft.isPending ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="mr-2 h-4 w-4" />
                        Generate Draft
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Section 3: Generated Drafts */}
          <div>
            <div className="flex items-center mb-6">
              <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm font-bold mr-4">
                3
              </div>
              <h2 className="text-2xl font-semibold text-gray-900">Generated Drafts</h2>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center">
                    <FileText className="mr-2 h-5 w-5" />
                    Generated Drafts
                  </div>
                  {draftsData?.drafts && (
                    <Badge variant="outline">
                      {draftsData.drafts.length} draft{draftsData.drafts.length !== 1 ? 's' : ''}
                    </Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {draftsLoading ? (
                  <div className="text-center py-8">
                    <div className="w-8 h-8 border-4 border-gray-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading drafts...</p>
                  </div>
                ) : !draftsData?.drafts || draftsData.drafts.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="mx-auto h-12 w-12 mb-4 opacity-50" />
                    <p>{searchQuery ? 'No drafts match your search' : 'No drafts generated yet'}</p>
                    <p className="text-sm mt-1">
                      {searchQuery ? 'Try adjusting your search terms' : 'Select transcripts and generate your first AI draft'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {(() => {
                      const filteredDrafts = draftsData.drafts.filter(draft => {
                        const matchesProject = !selectedProject || draft.book_project_id === selectedProject;
                        const matchesSearch = !searchQuery || 
                          draft.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          draft.content?.toLowerCase().includes(searchQuery.toLowerCase());
                        return matchesProject && matchesSearch;
                      });

                      if (filteredDrafts.length === 0) {
                        return (
                          <div className="text-center py-8">
                            <FileText className="mx-auto h-12 w-12 text-gray-400" />
                            <h3 className="mt-2 text-sm font-medium text-gray-900">No drafts match your search</h3>
                            <p className="mt-1 text-sm text-gray-500">Try adjusting your search terms</p>
                          </div>
                        );
                      }

                      return filteredDrafts.map((draft) => (
                      <div
                        key={draft.id}
                        className="border border-gray-200 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-1">
                              <h3 className="font-medium text-gray-900">{draft.title}</h3>
                              <Badge variant="secondary" className="text-xs">
                                {draft.status}
                              </Badge>
                              {draft.book_project_id && projectsData && typeof projectsData === 'object' && 'projects' in projectsData && projectsData.projects && (projectsData.projects as any[]).find((p: any) => p.id === draft.book_project_id) && (
                                <Badge variant="outline" className="text-xs">
                                  {(projectsData.projects as any[]).find((p: any) => p.id === draft.book_project_id)?.title}
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">
                              Created {draft.created_at ? new Date(draft.created_at).toLocaleDateString() : 'Unknown'}
                            </p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditDraft(draft)}
                              disabled={editingDraft === draft.id}
                            >
                              <Edit3 className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (window.confirm(`Are you sure you want to delete "${draft.title}"?`)) {
                                  deleteDraft.mutate(draft.id);
                                }
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        
                        {editingDraft === draft.id ? (
                          <div className="space-y-3">
                            <Textarea
                              value={editContent}
                              onChange={(e) => setEditContent(e.target.value)}
                              rows={8}
                              className="font-mono text-sm resize-none"
                            />
                            <div className="flex items-center space-x-2">
                              <Button
                                size="sm"
                                onClick={handleSaveEdit}
                                disabled={updateDraft.isPending}
                                className="bg-green-600 hover:bg-green-700"
                              >
                                <Save className="mr-1 h-3 w-3" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={handleCancelEdit}
                              >
                                <X className="mr-1 h-3 w-3" />
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="prose prose-sm max-w-none">
                            <div className="bg-gray-50 p-3 rounded text-sm text-gray-700 max-h-40 overflow-y-auto whitespace-pre-wrap">
                              {draft.content || 'No content available'}
                            </div>
                          </div>
                        )}
                        </div>
                      ));
                    })()}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}