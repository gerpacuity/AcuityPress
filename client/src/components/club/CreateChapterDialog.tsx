import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Loader2,
  FileText,
  User,
  Calendar,
  ExternalLink
} from 'lucide-react';

interface CreateChapterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
}

export function CreateChapterDialog({ open, onOpenChange, projectId }: CreateChapterDialogProps) {
  const [title, setTitle] = useState('');
  const [prompt, setPrompt] = useState('');
  const [selectedContent, setSelectedContent] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  
  // Structured chapter parameters
  const [targetLength, setTargetLength] = useState('medium');
  const [writingStyle, setWritingStyle] = useState('narrative');
  const [tone, setTone] = useState('celebratory');

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch available submissions with content
  const { data: submissionsData, isLoading } = useQuery({
    queryKey: ['/api/submissions', projectId],
    queryFn: async () => {
      const response = await fetch(`/api/submissions?project_id=${projectId}`);
      return response.json();
    },
    enabled: open
  });

  const submissions = submissionsData?.submissions?.filter((s: any) => 
    // Include content with text (unified content model) OR URLs for Claude to process
    (s.extracted_text && s.extracted_text.trim().length > 0) || 
    (s.raw_url && s.content_type === 'url') ||
    (s.source_url && (s.content_type === 'url' || s.source_type === 'weblink')) ||
    // Legacy support for old transcript field
    (s.transcript && s.transcript.trim().length > 0)
  ) || [];

  const generateChapter = useMutation({
    mutationFn: async (data: { 
      transcriptIds: string[], 
      prompt?: string, 
      projectId: string, 
      title: string,
      targetLength: string,
      writingStyle: string,
      tone: string
    }) => {
      return apiRequest('POST', '/api/drafts/generate', data);
    },
    onSuccess: () => {
      toast({
        title: "Chapter Created",
        description: "Your chapter has been generated successfully!",
        variant: "default"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/chapters'] });
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Generation Failed", 
        description: error.message || "Failed to generate chapter",
        variant: "destructive"
      });
    }
  });

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast({
        title: "Title Required",
        description: "Please enter a chapter title",
        variant: "destructive"
      });
      return;
    }

    if (selectedContent.length === 0) {
      toast({
        title: "Select Content",
        description: "Please select at least one content item to include",
        variant: "destructive"
      });
      return;
    }

    setIsGenerating(true);
    try {
      await generateChapter.mutateAsync({
        transcriptIds: selectedContent,
        prompt: prompt.trim() || undefined,
        projectId,
        title: title.trim(),
        targetLength,
        writingStyle,
        tone
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    setTitle('');
    setPrompt('');
    setSelectedContent([]);
    setIsGenerating(false);
    setTargetLength('medium');
    setWritingStyle('narrative');
    setTone('celebratory');
    onOpenChange(false);
  };

  const toggleContent = (id: string) => {
    setSelectedContent(prev => 
      prev.includes(id) 
        ? prev.filter(t => t !== id)
        : [...prev, id]
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Chapter</DialogTitle>
          <DialogDescription>
            Select transcripts to include and provide a title. The AI will weave them together into a cohesive chapter.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Title Input */}
          <div className="space-y-2">
            <Label htmlFor="chapter-title">Chapter Title *</Label>
            <Input
              id="chapter-title"
              placeholder="e.g., Early Settlement Days, The Great Flood of 1965"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              data-testid="input-chapter-title"
            />
          </div>

          {/* Chapter Parameters */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="target-length">Chapter Length</Label>
              <Select value={targetLength} onValueChange={setTargetLength}>
                <SelectTrigger data-testid="select-target-length">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Short (1,000-2,000 words)</SelectItem>
                  <SelectItem value="medium">Medium (3,000-4,000 words)</SelectItem>
                  <SelectItem value="long">Long (5,000-7,000 words)</SelectItem>
                  <SelectItem value="very-long">Very Long (8,000+ words)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="writing-style">Writing Style</Label>
              <Select value={writingStyle} onValueChange={setWritingStyle}>
                <SelectTrigger data-testid="select-writing-style">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="narrative">Narrative Story</SelectItem>
                  <SelectItem value="conversational">Conversational</SelectItem>
                  <SelectItem value="formal">Formal/Academic</SelectItem>
                  <SelectItem value="journalistic">Journalistic</SelectItem>
                  <SelectItem value="evocative">Evocative/Literary</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tone">Tone</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger data-testid="select-tone">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="celebratory">Celebratory</SelectItem>
                  <SelectItem value="nostalgic">Nostalgic</SelectItem>
                  <SelectItem value="dramatic">Dramatic</SelectItem>
                  <SelectItem value="factual">Factual</SelectItem>
                  <SelectItem value="emotional">Emotional</SelectItem>
                  <SelectItem value="humorous">Humorous</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Optional Prompt */}
          <div className="space-y-2">
            <Label htmlFor="chapter-prompt">Additional Instructions (optional)</Label>
            <Textarea
              id="chapter-prompt"
              placeholder="Any specific additional instructions for how you want this chapter written..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              data-testid="textarea-chapter-prompt"
            />
          </div>

          {/* Transcript Selection */}
          <div className="space-y-4">
            <div>
              <Label>Select Content to Include *</Label>
              <p className="text-sm text-gray-500 mt-1">
                Choose the interviews, documents, photos, and other content that should be woven into this chapter
              </p>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2">Loading available content...</span>
              </div>
            ) : submissions.length === 0 ? (
              <Card>
                <CardContent className="text-center py-8">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-2" />
                  <p className="text-gray-500">No content available yet.</p>
                  <p className="text-sm text-gray-400">Upload some audio files, documents, photos, or paste text content first.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-3 max-h-64 overflow-y-auto">
                {submissions.map((submission: any) => (
                  <Card 
                    key={submission.id} 
                    className={`cursor-pointer transition-colors ${
                      selectedContent.includes(submission.id) 
                        ? 'ring-2 ring-indigo-500 bg-indigo-50' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => toggleContent(submission.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-3">
                        <Checkbox
                          checked={selectedContent.includes(submission.id)}
                          onChange={() => toggleContent(submission.id)}
                          data-testid={`checkbox-content-${submission.id}`}
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm truncate">
                            {submission.title}
                          </h4>
                          <div className="flex items-center gap-4 mt-1 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {submission.contributor_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(submission.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          {/* Show preview for different content types */}
                          {(submission.extracted_text || submission.transcript) && (
                            <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                              {(submission.extracted_text || submission.transcript).substring(0, 120)}...
                            </p>
                          )}
                          {(submission.raw_url || submission.source_url) && (submission.content_type === 'url' || submission.source_type === 'weblink') && (
                            <div className="flex items-center gap-2 mt-1">
                              <ExternalLink className="h-3 w-3 text-blue-500" />
                              <p className="text-xs text-blue-600 truncate">
                                {submission.raw_url || submission.source_url}
                              </p>
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                submission.content_type === 'url' 
                                  ? 'border-blue-300 text-blue-700 bg-blue-50' 
                                  : submission.content_type === 'text'
                                  ? 'border-green-300 text-green-700 bg-green-50'
                                  : ''
                              }`}
                            >
                              {submission.content_type === 'url' 
                                ? 'Web Article' 
                                : submission.content_type === 'text'
                                ? 'Text Content'
                                : submission.content_type || submission.file_type || submission.source_type || 'content'
                              }
                            </Badge>
                            {(submission.content_type === 'url' || submission.source_type === 'weblink' || submission.content_type === 'text' || submission.extracted_text) && (
                              <Badge variant="outline" className="text-xs bg-green-50 border-green-300 text-green-700">
                                Ready for AI
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {selectedContent.length > 0 && (
            <div className="p-3 bg-indigo-50 rounded-lg">
              <p className="text-sm text-indigo-900">
                <strong>{selectedContent.length}</strong> content item{selectedContent.length !== 1 ? 's' : ''} selected
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={isGenerating}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={isGenerating || selectedContent.length === 0 || !title.trim()}
            data-testid="button-generate-chapter"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Generating Chapter...
              </>
            ) : (
              'Generate Chapter'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}