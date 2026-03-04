import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { 
  Eye,
  Download,
  Trash2,
  Plus,
  FolderOpen,
  User,
  FileText,
  Image,
  Volume2,
  Globe,
  Headphones,
  Camera,
  File,
  ExternalLink,
  Upload
} from 'lucide-react';

// Helper function to check if URL is a valid external URL (not a fake one)
function isValidExternalUrl(url: string): boolean {
  // Block all fake URL patterns
  if (url.startsWith('text-content-') || 
      url.startsWith('web-content-') ||
      url.match(/^[a-z]+-content-\d+/) || // Catch any *-content-timestamp pattern
      !url.includes('://')) { // Must be a real URL with protocol
    return false;
  }
  
  // Must start with http or https
  return url.startsWith('http://') || url.startsWith('https://');
}
import type { Submission } from '@shared/schema';

interface CollectionsTabProps {
  projectId: string;
}

export function CollectionsTab({ projectId }: CollectionsTabProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedContent, setSelectedContent] = useState<Submission | null>(null);
  const [showJotformImport, setShowJotformImport] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch project data to get club crest
  const { data: projectData } = useQuery({
    queryKey: ['/api/book-projects', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/book-projects/${projectId}`);
      return response.json();
    },
  });

  const { data: submissionsData, isLoading } = useQuery({
    queryKey: ['/api/submissions', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/submissions?project_id=${projectId}`);
      return response.json();
    },
  });

  const deleteSubmission = useMutation({
    mutationFn: async (submissionId: string) => {
      const response = await fetch(`/api/submissions/${submissionId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete submission');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
      toast({
        title: "Content Deleted",
        description: "The submission has been removed from your collection.",
      });
    },
    onError: () => {
      toast({
        title: "Delete Failed",
        description: "Unable to delete the submission. Please try again.",
        variant: "destructive",
      });
    },
  });

  const submissions = submissionsData?.submissions || [];

  const filteredSubmissions = submissions.filter((submission: Submission) => {
    const matchesSearch = submission.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         submission.contributor_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || submission.status === filterStatus;
    const matchesType = filterType === 'all' || submission.content_type === filterType || submission.source_type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'audio': 
        return <Headphones className="h-4 w-4 text-blue-500" />;
      case 'photo': 
      case 'image': 
        return <Camera className="h-4 w-4 text-green-500" />;
      case 'document': 
        return <File className="h-4 w-4 text-purple-500" />;
      case 'url': 
        return <Globe className="h-4 w-4 text-orange-500" />;
      default: 
        return <FileText className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusVariant = (fileType: string | null, status: string) => {
    // Images are always ready when uploaded, regardless of stored status
    if (fileType === 'photo' || fileType === 'image') {
      return 'default'; // Always show as ready/complete
    }
    return status === 'transcribed' ? 'default' : 'secondary';
  };

  const getStatusLabel = (fileType: string | null, status: string) => {
    // Images are always "ready" - no transcription needed
    if (fileType === 'photo' || fileType === 'image') {
      return 'ready';
    }
    return status;
  };

  const isReadyForDraft = (submission: Submission) => {
    // Images are always ready for draft use
    if (submission.content_type === 'photo' || submission.content_type === 'image') {
      return true;
    }
    return submission.status === 'transcribed'; // Audio/docs need transcription
  };

  const handleDownload = async (submission: Submission) => {
    if (submission.audio_file_path) {
      try {
        const response = await fetch(submission.audio_file_path);
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = submission.original_filename || submission.title || 'download';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        toast({
          title: "Download Failed",
          description: "Unable to download the file. Please try again.",
          variant: "destructive",
        });
      }
    }
  };


  if (isLoading) {
    return <div className="text-center py-8">Loading collections...</div>;
  }

  return (
    <div className="space-y-8">
      {/* Professional Header with Navy Blue Gradient */}
      <div className="relative overflow-hidden rounded-2xl p-8 text-white shadow-2xl" style={{background: 'linear-gradient(to bottom, #1e3a8a, #1e40af, #3b82f6)'}}>
        <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent"></div>
        <div className="relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              {/* Club Crest Display */}
              {projectData?.cover_image_url && (
                <div className="w-16 h-16 bg-white/20 backdrop-blur-sm rounded-xl border border-white/30 flex items-center justify-center overflow-hidden">
                  <img 
                    src={projectData.cover_image_url.startsWith('/objects/') ? `/api/object-storage${projectData.cover_image_url}` : projectData.cover_image_url}
                    alt="Club crest"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Content Collections</h2>
                <p className="text-blue-100 text-lg">
                  {filteredSubmissions.length} {filteredSubmissions.length === 1 ? 'item' : 'items'} ready for your community history book
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {projectData?.jotform_form_id && (
                <Button
                  onClick={() => setShowJotformImport(true)}
                  className="bg-white/20 hover:bg-white/30 text-white border border-white/30"
                  data-testid="button-import-jotform"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Import from Jotform
                </Button>
              )}
              <div className="bg-white/15 backdrop-blur-sm rounded-2xl p-6 text-center border border-white/20">
                <div className="text-3xl font-bold">{filteredSubmissions.length}</div>
                <div className="text-sm text-blue-100">Total Items</div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute -bottom-12 -right-12 w-24 h-24 bg-white/5 rounded-full blur-2xl"></div>
        <div className="absolute -top-6 -left-6 w-16 h-16 bg-blue-300/10 rounded-full blur-xl"></div>
      </div>

      {/* Enhanced Filters Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200/50 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-gray-100 rounded-lg">
            <FolderOpen className="h-5 w-5 text-gray-600" />
          </div>
          <h3 className="font-semibold text-gray-900">Filter & Search</h3>
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <Input
              placeholder="Search by title or contributor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full border-gray-200 focus:border-indigo-400 focus:ring-indigo-100"
              data-testid="input-search-collections"
            />
          </div>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48 border-gray-200 focus:border-indigo-400 focus:ring-indigo-100" data-testid="select-filter-status">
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
            <SelectTrigger className="w-48 border-gray-200 focus:border-indigo-400 focus:ring-indigo-100" data-testid="select-filter-type">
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
      </div>

      {/* Enhanced Content Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Content Items</h3>
          <div className="text-sm text-gray-500">
            Showing {filteredSubmissions.length} of {submissions?.length || 0} items
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredSubmissions.map((submission: Submission) => (
            <div 
              key={submission.id} 
              className="bg-white rounded-xl shadow-sm border border-gray-200/50 p-6 hover:shadow-lg hover:border-indigo-200 transition-all duration-200 group"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-gray-50 group-hover:bg-indigo-50 rounded-lg transition-colors">
                    {getFileIcon(submission.content_type || submission.source_type || '')}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900 text-sm mb-1" data-testid={`text-submission-title-${submission.id}`}>
                      {submission.title || 'Untitled Submission'}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-500">
                      <User className="h-3 w-3" />
                      {submission.contributor_name || 'Anonymous'}
                    </div>
                  </div>
                </div>
                <Badge variant={getStatusVariant(submission.content_type, submission.status)} className="shrink-0">
                  {getStatusLabel(submission.content_type, submission.status)}
                </Badge>
              </div>

              {/* Card Content */}
              {submission.notes && (
                <div className="text-sm text-gray-600 mb-4 line-clamp-2">
                  {submission.notes}
                </div>
              )}

              {/* Card Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="text-xs text-gray-500">
                  {submission.created_at ? new Date(submission.created_at).toLocaleDateString() : 'Unknown date'}
                </div>
                <div className="flex items-center gap-1">
                  {/* View Content */}
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => setSelectedContent(submission)}
                        data-testid={`button-view-${submission.id}`}
                        className="h-8 w-8 p-0 hover:bg-indigo-100 hover:text-indigo-600"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>{selectedContent?.title || 'Content Details'}</DialogTitle>
                      </DialogHeader>
                      {selectedContent && (
                        <ContentViewer submission={selectedContent} />
                      )}
                    </DialogContent>
                  </Dialog>

                  {/* Download */}
                  {submission.audio_file_path && (
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => handleDownload(submission)}
                      data-testid={`button-download-${submission.id}`}
                      className="h-8 w-8 p-0 hover:bg-green-100 hover:text-green-600"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  )}

                  {/* Delete */}
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="h-8 w-8 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                    onClick={() => deleteSubmission.mutate(submission.id)}
                    disabled={deleteSubmission.isPending}
                    data-testid={`button-delete-${submission.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredSubmissions.length === 0 && (
          <div className="col-span-full">
            <div className="text-center py-16">
              <div className="mx-auto w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-6">
                <FolderOpen className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-700 mb-3">No collections found</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                {searchTerm || filterStatus !== 'all' || filterType !== 'all' 
                  ? 'Try adjusting your filters or search terms to find more content'
                  : 'Start contributing by uploading audio files, photos, documents, or sharing web content'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Jotform Import Dialog */}
      <JotformImportDialog 
        open={showJotformImport}
        onOpenChange={setShowJotformImport}
        projectId={projectId}
        onImportComplete={() => {
          queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
          setShowJotformImport(false);
        }}
      />
    </div>
  );
}

// Jotform Import Dialog Component
interface JotformImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  onImportComplete: () => void;
}

function JotformImportDialog({ open, onOpenChange, projectId, onImportComplete }: JotformImportDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [previews, setPreviews] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();

  // Fetch preview when dialog opens
  useEffect(() => {
    if (open && !previews.length) {
      fetchPreviews();
    }
  }, [open]);

  const fetchPreviews = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/jotform/preview/${projectId}`);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to fetch submissions');
      }
      const data = await response.json();
      setPreviews(data.submissions || []);
      
      // Auto-select all by default
      setSelectedIds(new Set((data.submissions || []).map((s: any) => s.submission_id)));
    } catch (error: any) {
      toast({
        title: 'Preview Failed',
        description: error.message || 'Unable to load Jotform submissions',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleImport = async () => {
    if (selectedIds.size === 0) {
      toast({
        title: 'No Selections',
        description: 'Please select at least one submission to import',
        variant: 'destructive',
      });
      return;
    }

    setIsImporting(true);
    try {
      const response = await fetch(`/api/jotform/import/${projectId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionIds: Array.from(selectedIds),
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Import failed');
      }

      const result = await response.json();
      toast({
        title: 'Import Successful!',
        description: `Imported ${result.imported} submission(s). ${result.skipped} already existed.`,
      });

      onImportComplete();
    } catch (error: any) {
      toast({
        title: 'Import Failed',
        description: error.message || 'Unable to import submissions',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const toggleSelection = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const selectAll = () => {
    setSelectedIds(new Set(previews.map(p => p.submission_id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Import from Jotform</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Loading submissions...</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4 overflow-hidden">
            {/* Controls */}
            <div className="flex items-center justify-between border-b pb-4">
              <div className="text-sm text-gray-600">
                {selectedIds.size} of {previews.length} selected
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={selectAll}>
                  Select All
                </Button>
                <Button variant="outline" size="sm" onClick={deselectAll}>
                  Deselect All
                </Button>
              </div>
            </div>

            {/* Submissions List */}
            <div className="flex-1 overflow-y-auto border rounded-lg">
              {previews.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  No new submissions found
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">Import</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Contributor</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previews.map((preview) => (
                      <TableRow key={preview.submission_id}>
                        <TableCell>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(preview.submission_id)}
                            onChange={() => toggleSelection(preview.submission_id)}
                            className="w-4 h-4 text-blue-600"
                          />
                        </TableCell>
                        <TableCell className="font-medium">{preview.title || 'Untitled'}</TableCell>
                        <TableCell>{preview.contributor_name || 'Anonymous'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {preview.content_type || preview.source_type || 'unknown'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-500">
                          {preview.created_at ? new Date(preview.created_at).toLocaleDateString() : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isImporting}>
                Cancel
              </Button>
              <Button onClick={handleImport} disabled={isImporting || selectedIds.size === 0}>
                {isImporting ? 'Importing...' : `Import ${selectedIds.size} Selected`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Content Viewer Component
function ContentViewer({ submission }: { submission: Submission }) {
  const fileType = submission.content_type || submission.file_type || submission.source_type || '';
  
  const getStatusVariant = (fileType: string | null, status: string) => {
    if (fileType === 'photo' || fileType === 'image') {
      return status === 'uploaded' ? 'default' : 'secondary';
    }
    return status === 'transcribed' ? 'default' : 'secondary';
  };

  const getStatusLabel = (fileType: string | null, status: string) => {
    if (fileType === 'photo' || fileType === 'image') {
      return status === 'uploaded' ? 'ready' : status;
    }
    return status;
  };
  
  return (
    <div className="space-y-4">
      {/* Metadata */}
      <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
        <div>
          <span className="text-sm font-medium text-gray-500">Contributor:</span>
          <p className="text-sm">{submission.contributor_name || 'Anonymous'}</p>
        </div>
        <div>
          <span className="text-sm font-medium text-gray-500">Date:</span>
          <p className="text-sm">{submission.created_at ? new Date(submission.created_at).toLocaleDateString() : 'Unknown'}</p>
        </div>
        <div>
          <span className="text-sm font-medium text-gray-500">Type:</span>
          <p className="text-sm">{fileType}</p>
        </div>
        <div>
          <span className="text-sm font-medium text-gray-500">Status:</span>
          <Badge variant={getStatusVariant(submission.content_type, submission.status)}>
            {getStatusLabel(submission.content_type, submission.status)}
          </Badge>
        </div>
      </div>

      {/* Content Preview */}
      <div className="border rounded-lg p-4">
        {fileType === 'audio' && submission.audio_file_path && (
          <div className="space-y-4">
            <audio controls className="w-full">
              <source src={submission.audio_file_path} />
              Your browser does not support the audio element.
            </audio>
            <p className="text-sm text-gray-500">
              {submission.original_filename || submission.title}
            </p>
            {submission.extracted_text && (
              <div>
                <h4 className="font-medium mb-2">Transcript:</h4>
                <div className="max-h-64 overflow-y-auto p-3 bg-gray-50 rounded text-sm">
                  {submission.extracted_text}
                </div>
              </div>
            )}
          </div>
        )}
        
        {/* Text Content (YouTube transcripts, pasted text) */}
        {fileType === 'text' && submission.extracted_text && (
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Text Content:</h4>
              <div className="max-h-64 overflow-y-auto p-3 bg-gray-50 rounded text-sm whitespace-pre-wrap">
                {submission.extracted_text}
              </div>
            </div>
            <p className="text-sm text-gray-500">
              {submission.extracted_text.length.toLocaleString()} characters • {Math.ceil(submission.extracted_text.length / 1000)} KB
            </p>
          </div>
        )}
        
        {(fileType === 'photo' || fileType === 'image') && submission.audio_file_path && (
          <div className="text-center">
            <img 
              src={submission.audio_file_path} 
              alt={submission.title || 'Uploaded image'}
              className="max-w-full max-h-96 mx-auto rounded-lg shadow-sm"
              onError={(e) => {
                console.error('Image failed to load:', submission.audio_file_path);
                e.currentTarget.style.display = 'none';
              }}
            />
            <p className="text-sm text-gray-500 mt-2">
              {submission.original_filename || submission.title}
            </p>
          </div>
        )}
        
        {fileType === 'document' && (
          <div className="space-y-4">
            <div className="flex items-center justify-center p-8 border-2 border-dashed border-gray-300 rounded-lg">
              <div className="text-center">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-600">Document</p>
                <p className="text-xs text-gray-500 mb-2">
                  {submission.original_filename || submission.title}
                </p>
                {submission.audio_file_path && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="mt-2"
                    onClick={() => window.open(submission.audio_file_path, '_blank')}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Open Document
                  </Button>
                )}
              </div>
            </div>
            {submission.extracted_text && submission.extracted_text.trim() && (
              <div>
                <h4 className="font-medium mb-2">Content:</h4>
                <div className="max-h-64 overflow-y-auto p-3 bg-gray-50 rounded text-sm whitespace-pre-wrap">
                  {submission.extracted_text}
                </div>
              </div>
            )}
            {(!submission.extracted_text || submission.extracted_text.trim() === '') && submission.audio_file_path && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-700">
                Text extraction is being processed...
              </div>
            )}
          </div>
        )}
        
        {fileType === 'url' && submission.source_url && isValidExternalUrl(submission.source_url) && (
          <div className="space-y-4">
            <div className="flex items-center justify-center p-8 border-2 border-dashed border-blue-200 rounded-lg bg-blue-50">
              <div className="text-center">
                <ExternalLink className="h-12 w-12 text-blue-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">Web Article - URL Stored</p>
                <p className="text-xs text-gray-500 mb-4 max-w-xs truncate">
                  {submission.source_url}
                </p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-2 border-blue-300 text-blue-700 hover:bg-blue-100"
                  onClick={() => window.open(submission.source_url, '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Go to Article
                </Button>
              </div>
            </div>
            <div className="bg-green-50 border border-green-200 rounded p-3">
              <p className="text-sm text-green-700">
                📚 <strong>Ready for Chapter Creation</strong> - This URL will be processed by AI during chapter generation to extract relevant content.
              </p>
            </div>
          </div>
        )}
        
        {/* Fallback: Any content with transcript that hasn't been handled above */}
        {submission.transcript && submission.transcript.trim() && 
         fileType !== 'audio' && 
         !(fileType === 'url' && submission.source_url && isValidExternalUrl(submission.source_url)) && (
          <div className="space-y-4">
            <div className="flex items-center justify-center p-8 border-2 border-dashed border-green-200 rounded-lg bg-green-50">
              <div className="text-center">
                <FileText className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <p className="text-sm text-gray-600 mb-2">Text Content</p>
                <p className="text-xs text-gray-500">
                  {submission.original_filename || submission.title}
                </p>
              </div>
            </div>
            <div>
              <h4 className="font-medium mb-2">Content:</h4>
              <div className="max-h-64 overflow-y-auto p-3 bg-gray-50 rounded text-sm whitespace-pre-wrap">
                {submission.transcript}
              </div>
            </div>
            <div className="bg-green-50 border border-green-200 rounded p-3">
              <p className="text-sm text-green-700">
                ✅ <strong>Ready for Chapter Creation</strong> - This text content is available for AI chapter generation.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Notes */}
      {submission.notes && (
        <div>
          <h4 className="font-medium mb-2">Notes:</h4>
          <p className="text-sm text-gray-700 p-3 bg-gray-50 rounded">{submission.notes}</p>
        </div>
      )}
    </div>
  );
}