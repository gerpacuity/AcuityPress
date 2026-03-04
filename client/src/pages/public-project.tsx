import { useState } from 'react';
import { useParams } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { ObjectUploader } from '@/components/ObjectUploader';
import { AudioRecorder } from '@/components/AudioRecorder';
import { CameraCapture } from '@/components/CameraCapture';
import { useUploadUrl } from '@/hooks/use-submissions';
import { 
  Upload, CheckCircle, ArrowRight, Plus, Music2, Camera, FileText, 
  BookOpen, Mic, Link, Users, History, Type, X, Check, Loader2, AlertCircle, Trash2
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const publicSubmissionSchema = z.object({
  title: z.string().min(1, "Title is required"),
  contributor_name: z.string().min(1, "Your name is required"),
  credit_name: z.string().min(1, "Credit name is required"),
  time_period: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
  has_consent: z.boolean().refine(val => val === true, {
    message: "You must provide consent to continue"
  })
});

type PublicSubmissionData = z.infer<typeof publicSubmissionSchema>;

interface FileWithMetadata {
  url: string;
  type: 'text' | 'url' | 'audio' | 'document' | 'image'; // Unified content model types
  name: string;
  extractedText?: string; // For web text content and pasted text
  sourceUrl?: string; // For URL imports
  status?: string; // For direct status setting
  metadata?: {
    caption?: string;
    dateTaken?: string;
    location?: string;
    peopleInPhoto?: string;
    documentType?: string;
    documentDate?: string;
    documentAuthor?: string;
    documentDescription?: string;
    relationToStory?: string;
  };
}

export default function PublicProjectPage() {
  const params = useParams();
  const shareId = params.shareId;
  const [uploadedFiles, setUploadedFiles] = useState<FileWithMetadata[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionComplete, setSubmissionComplete] = useState(false);
  const [urlInputs, setUrlInputs] = useState<Array<{ url: string; status: 'idle' | 'processing' | 'success' | 'error'; title: string }>>([{ url: '', status: 'idle', title: '' }]);
  const [isProcessingUrls, setIsProcessingUrls] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [textTitle, setTextTitle] = useState('');
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [importUrl, setImportUrl] = useState('');
  const [isProcessingUrl, setIsProcessingUrl] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  
  const { toast } = useToast();
  const getUploadUrl = useUploadUrl();

  // Fetch public project info
  const { data: projectData, isLoading, error } = useQuery({
    queryKey: ['/api/public/project', shareId],
    enabled: !!shareId
  });

  const form = useForm<PublicSubmissionData>({
    resolver: zodResolver(publicSubmissionSchema),
    defaultValues: {
      title: '',
      contributor_name: '',
      credit_name: '',
      time_period: '',
      location: '',
      notes: '',
      has_consent: false
    }
  });

  const handleFileUpload = async () => {
    try {
      const response = await getUploadUrl.mutateAsync({ 
        fileName: `upload-${Date.now()}`,
        fileType: 'audio/*'
      });
      
      if (!response || !response.uploadUrl) {
        throw new Error('No upload URL received from server');
      }
      
      return {
        method: 'PUT' as const,
        url: response.uploadUrl
      };
    } catch (error) {
      console.error('Upload URL error:', error);
      toast({
        title: "Upload Error",
        description: "Failed to get upload URL",
        variant: "destructive"
      });
      throw error;
    }
  };

  const handleUploadComplete = async (result: any) => {
    try {
      console.log('Upload completion result:', result);
      
      // Check if result has the expected structure
      if (!result || !result.successful || !Array.isArray(result.successful)) {
        console.error('Unexpected result structure:', result);
        toast({
          title: "Upload Error",
          description: "Unexpected upload result format",
          variant: "destructive"
        });
        return;
      }

      const newFiles: FileWithMetadata[] = [];
      
      result.successful.forEach((file: any) => {
        try {
          console.log('Processing uploaded file:', file.name, 'Response structure:', {
            hasResponse: !!file.response,
            responseKeys: file.response ? Object.keys(file.response) : [],
            hasS3Multipart: !!file.s3Multipart,
            fileId: file.id
          });
          
          let objectPath = '';
          
          if (file.response && file.response.uploadURL) {
            const url = new URL(file.response.uploadURL);
            objectPath = url.pathname.replace(/.*\.private\//, '/objects/');
          } else if (file.s3Multipart && file.s3Multipart.key) {
            objectPath = `/objects/${file.s3Multipart.key.replace(/.*uploads\//, '')}`;
          } else {
            console.warn('Could not determine object path, using fallback for file:', file.name);
            objectPath = `/objects/uploads/${file.id}`;
          }
          
          const fileType = file.meta?.detectedType || determineFileType(file.name || 'unknown', file.meta?.type);
          
          const fileInfo: FileWithMetadata = {
            url: objectPath,
            type: fileType,
            name: file.name || 'Unknown file'
          };
          
          newFiles.push(fileInfo);
        } catch (fileError) {
          console.error('Error processing individual file:', file.name, fileError);
        }
      });
      
      if (newFiles.length === 0) {
        toast({
          title: "Upload Warning",
          description: "No files were successfully processed",
          variant: "destructive"
        });
        return;
      }
      
      setUploadedFiles(prev => [...prev, ...newFiles]);
      
      const fileCount = newFiles.length;
      toast({
        title: `${fileCount} File${fileCount > 1 ? 's' : ''} Uploaded`,
        description: `${newFiles.map(f => f.name).join(', ')} uploaded successfully`,
        variant: "default"
      });
      
    } catch (error) {
      console.error('Upload completion error:', error);
      toast({
        title: "Upload Error",
        description: "Failed to process uploaded files",
        variant: "destructive"
      });
    }
  };

  const determineFileType = (fileName: string, mimeType?: string): 'audio' | 'photo' | 'document' => {
    const ext = fileName.toLowerCase().split('.').pop() || '';
    const mime = mimeType?.toLowerCase() || '';
    
    if (['mp3', 'wav', 'm4a', 'flac', 'webm', 'aac', 'ogg'].includes(ext) || mime.startsWith('audio/')) {
      return 'audio';
    }
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext) || mime.startsWith('image/')) {
      return 'photo';
    }
    
    return 'document';
  };

  const handleRecordingComplete = async (audioBlob: Blob) => {
    try {
      const response = await getUploadUrl.mutateAsync({ 
        fileName: `recording-${Date.now()}.webm`,
        fileType: 'audio/webm'
      });
      
      if (!response || !response.uploadUrl) {
        throw new Error('No upload URL received for recording');
      }

      const uploadResponse = await fetch(response.uploadUrl, {
        method: 'PUT',
        body: audioBlob,
        headers: {
          'Content-Type': 'audio/webm'
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload recording');
      }

      const url = new URL(response.uploadUrl);
      const objectPath = url.pathname.replace(/.*\.private\//, '/objects/');
      
      const recordingFile: FileWithMetadata = {
        url: objectPath,
        type: 'audio',
        name: `Recording-${new Date().toLocaleTimeString()}.webm`
      };

      setUploadedFiles(prev => [...prev, recordingFile]);
      
      toast({
        title: "Recording Saved",
        description: "Your audio recording has been uploaded successfully",
        variant: "default"
      });

    } catch (error) {
      console.error('Recording upload error:', error);
      toast({
        title: "Recording Error",
        description: "Failed to save your recording. Please try again.",
        variant: "destructive"
      });
    }
  };

  const handlePhotoCapture = async (photoBlob: Blob) => {
    try {
      const response = await getUploadUrl.mutateAsync({ 
        fileName: `photo-${Date.now()}.jpg`,
        fileType: 'image/jpeg'
      });
      
      if (!response || !response.uploadUrl) {
        throw new Error('No upload URL received for photo');
      }

      const uploadResponse = await fetch(response.uploadUrl, {
        method: 'PUT',
        body: photoBlob,
        headers: {
          'Content-Type': 'image/jpeg'
        }
      });

      if (!uploadResponse.ok) {
        throw new Error('Failed to upload photo');
      }

      const url = new URL(response.uploadUrl);
      const objectPath = url.pathname.replace(/.*\.private\//, '/objects/');
      
      const photoFile: FileWithMetadata = {
        url: objectPath,
        type: 'image',
        name: `Photo-${new Date().toLocaleTimeString()}.jpg`
      };

      setUploadedFiles(prev => [...prev, photoFile]);
      setShowCamera(false);
      
      toast({
        title: "Photo Captured",
        description: "Your photo has been uploaded successfully",
        variant: "default"
      });

    } catch (error) {
      console.error('Photo capture error:', error);
      toast({
        title: "Photo Error",
        description: "Failed to save your photo. Please try again.",
        variant: "destructive"
      });
    }
  };

  const addUrlInput = () => {
    setUrlInputs(prev => [...prev, { url: '', status: 'idle', title: '' }]);
  };

  const removeUrlInput = (index: number) => {
    if (urlInputs.length === 1) {
      setUrlInputs([{ url: '', status: 'idle', title: '' }]);
    } else {
      setUrlInputs(prev => prev.filter((_, i) => i !== index));
    }
  };

  const updateUrlInput = (index: number, url: string) => {
    setUrlInputs(prev => prev.map((item, i) => 
      i === index ? { ...item, url, status: 'idle' as const } : item
    ));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'processing': return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />;
      case 'success': return <Check className="h-4 w-4 text-green-500" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-500" />;
      default: return null;
    }
  };

  const handleUrlImport = async () => {
    const validUrls = urlInputs.filter(input => 
      input.url.trim() && (input.url.startsWith('http://') || input.url.startsWith('https://'))
    );
    
    if (validUrls.length === 0) {
      toast({
        title: "No Valid URLs",
        description: "Please enter at least one valid URL (starting with http:// or https://)",
        variant: "destructive"
      });
      return;
    }

    setIsProcessingUrls(true);
    let successCount = 0;

    try {
      // Process URLs sequentially with status updates
      for (let i = 0; i < urlInputs.length; i++) {
        const input = urlInputs[i];
        if (!input.url.trim() || (!input.url.startsWith('http://') && !input.url.startsWith('https://'))) {
          continue;
        }

        // Update status to processing
        setUrlInputs(prev => prev.map((item, idx) => 
          idx === i ? { ...item, status: 'processing' as const } : item
        ));

        try {
          const response = await fetch('/api/import/url', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              url: input.url,
              projectId: projectData?.project?.id || ''
            }),
          });

          if (!response.ok) {
            const error = await response.json();
            setUrlInputs(prev => prev.map((item, idx) => 
              idx === i ? { ...item, status: 'error' as const, title: error.message || 'Import failed' } : item
            ));
            continue;
          }

          const result = await response.json();
          
          if (result.contentType === 'url' && result.url) {
            // Handle URL import (no content extraction, just store the URL)
            const importedFile: FileWithMetadata = {
              url: result.url, // Store the original URL
              type: 'url' as const, // New type for URLs
              name: result.title || 'Web Article',
              sourceUrl: result.url, // Keep track of the source URL
              status: 'stored' // URLs go directly to 'stored' status
            };

            setUploadedFiles(prev => [...prev, importedFile]);
            setUrlInputs(prev => prev.map((item, idx) => 
              idx === i ? { ...item, status: 'success' as const, title: `${result.title || 'URL'} - Stored` } : item
            ));
            successCount++;

          } else {
            setUrlInputs(prev => prev.map((item, idx) => 
              idx === i ? { ...item, status: 'error' as const, title: 'Unexpected response format' } : item
            ));
          }

        } catch (urlError) {
          setUrlInputs(prev => prev.map((item, idx) => 
            idx === i ? { ...item, status: 'error' as const, title: 'Network error' } : item
          ));
        }
      }

      if (successCount > 0) {
        toast({
          title: `Import Complete`,
          description: `Successfully imported ${successCount} URL${successCount > 1 ? 's' : ''}`,
          variant: "default"
        });
      }

    } catch (error) {
      console.error('URL import error:', error);
      toast({
        title: "Import Failed",
        description: error instanceof Error ? error.message : "Failed to import content from URL. Please check the URL and try again.",
        variant: "destructive"
      });
    } finally {
      setIsProcessingUrls(false);
    }
  };

  const handleTextImport = () => {
    if (!textContent.trim()) {
      toast({
        title: "No Content",
        description: "Please enter some text content to import",
        variant: "destructive"
      });
      return;
    }

    const importedFile: FileWithMetadata = {
      url: '', // Don't create fake URLs for text content
      type: 'text' as const, // Correct type for unified content model
      name: textTitle.trim() || 'Pasted Text Content',
      extractedText: textContent,
      status: 'transcribed' // Text is immediately ready
    };

    setUploadedFiles(prev => [...prev, importedFile]);
    setTextContent('');
    setTextTitle('');
    
    toast({
      title: "Text Content Added",
      description: `"${importedFile.name}" has been added successfully`,
      variant: "default"
    });
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'audio': return <Music2 className="h-5 w-5 text-indigo-600" />;
      case 'photo': return <Camera className="h-5 w-5 text-emerald-600" />;
      case 'document': return <FileText className="h-5 w-5 text-blue-600" />;
      default: return <Upload className="h-5 w-5 text-gray-600" />;
    }
  };

  const getFileTypeLabel = (file: FileWithMetadata) => {
    // For web content imports, ensure proper labeling
    if (file.extractedText && file.type === 'document') {
      return 'document';
    }
    return file.type;
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: PublicSubmissionData) => {
    if (uploadedFiles.length === 0) {
      toast({
        title: "No Files",
        description: "Please upload at least one file",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      for (const file of uploadedFiles) {
        const submissionData = {
          ...data,
          audioFileURL: file.url,
          audio_file_path: file.url,
          originalFilename: file.name,
          file_type: file.type,
          // Use unified content model fields
          content_type: file.type, // 'text', 'url', 'audio', 'document', 'image'
          extracted_text: file.extractedText || '', // Unified field for all processed content
          raw_url: file.sourceUrl || '', // For URL content type
          processing_status: file.extractedText ? 'ready' : 'processing', // Ready if we have text
          // Legacy fields for backward compatibility
          transcript: file.extractedText || '',
          // Include URL for web links
          ...(file.sourceUrl && { source_url: file.sourceUrl, source_type: 'weblink' }),
          // Set status directly if we have text content
          ...(file.status && { status: file.status })
        };

        const response = await fetch(`/api/public/project/${shareId}/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(submissionData),
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || 'Failed to submit contribution');
        }

        const result = await response.json();
        setSubmissionResult(result);
      }

      setSubmissionComplete(true);
      toast({
        title: "Contribution Submitted!",
        description: "Thank you for contributing to this community history project.",
        variant: "default"
      });

    } catch (error) {
      console.error('Submission error:', error);
      toast({
        title: "Submission Failed", 
        description: error instanceof Error ? error.message : "There was an error submitting your contribution. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };


  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading project...</p>
        </div>
      </div>
    );
  }

  if (error || !projectData?.project) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-white flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="text-center p-8">
            <div className="text-red-600 mb-4">
              <BookOpen className="h-12 w-12 mx-auto" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Project Not Found</h2>
            <p className="text-gray-600">
              This project link may be invalid or the project may no longer be accepting contributions.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submissionComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-white flex items-center justify-center">
        <Card className="max-w-2xl">
          <CardContent className="text-center p-8">
            <div className="text-green-600 mb-6">
              <CheckCircle className="h-16 w-16 mx-auto" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Thank You!</h2>
            <p className="text-lg text-gray-700 mb-6">
              Your contribution to <strong>{projectData.project.title}</strong> has been successfully submitted.
            </p>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200 mb-6">
              <h3 className="font-semibold text-green-900 mb-2">What happens next?</h3>
              <ul className="text-sm text-green-800 space-y-1 text-left">
                <li>• Your submission will be transcribed automatically</li>
                <li>• Project administrators will review your contribution</li>
                <li>• Your story may be included in the final community history book</li>
                <li>• You'll be credited as requested: {submissionResult?.submission?.title}</li>
              </ul>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Submission ID: {submissionResult?.submission?.id}
            </p>
            
            <div className="space-y-3">
              <Button
                onClick={() => {
                  setSubmissionResult(null);
                  setSubmissionComplete(false);
                  setUploadedFiles([]);
                  setUrlInputs([{ url: '', status: 'idle', title: '' }]);
                  setTextContent('');
                  setTextTitle('');
                  form.reset();
                }}
                className="bg-indigo-600 hover:bg-indigo-700"
                data-testid="button-contribute-more"
              >
                <Plus className="h-4 w-4 mr-2" />
                Contribute More Content
              </Button>
              <p className="text-xs text-gray-500">
                Share more stories, photos, or documents with this or other community projects
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const project = projectData.project;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
      <div className="container mx-auto px-4 py-8">
        {/* Project Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <BookOpen className="h-8 w-8 text-indigo-600 mr-3" />
            <h1 className="text-3xl font-bold text-gray-900">{project.title}</h1>
          </div>
          {project.description && (
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">{project.description}</p>
          )}
          <div className="flex items-center justify-center mt-4 space-x-4">
            <Badge className="bg-indigo-100 text-indigo-800">
              <Users className="h-4 w-4 mr-1" />
              Community Contributions Welcome
            </Badge>
            <Badge variant="outline">
              <History className="h-4 w-4 mr-1" />
              Preserving Local History
            </Badge>
          </div>
        </div>

        {/* Upload Interface */}
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Upload className="mr-3 h-6 w-6 text-indigo-600" />
              Share Your Story
            </CardTitle>
            <p className="text-sm text-gray-600">
              Help preserve community history by sharing your memories, photos, documents, or recordings
            </p>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="files" className="w-full">
              <TabsList className="grid w-full grid-cols-5 bg-transparent p-0 gap-1">
                <TabsTrigger 
                  value="files" 
                  className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-blue-600 data-[state=active]:text-white data-[state=active]:shadow-lg bg-gradient-to-r from-blue-300 to-blue-400 text-white hover:from-blue-400 hover:to-blue-500 transition-all border-0"
                >
                  <Upload className="h-4 w-4" />
                  Upload Files
                </TabsTrigger>
                <TabsTrigger 
                  value="camera" 
                  className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-600 data-[state=active]:to-blue-700 data-[state=active]:text-white data-[state=active]:shadow-lg bg-gradient-to-r from-blue-400 to-blue-500 text-white hover:from-blue-500 hover:to-blue-600 transition-all border-0"
                >
                  <Camera className="h-4 w-4" />
                  Take Photo
                </TabsTrigger>
                <TabsTrigger 
                  value="record" 
                  className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-700 data-[state=active]:to-blue-800 data-[state=active]:text-white data-[state=active]:shadow-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 transition-all border-0"
                >
                  <Mic className="h-4 w-4" />
                  Record Audio
                </TabsTrigger>
                <TabsTrigger 
                  value="import" 
                  className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-800 data-[state=active]:to-blue-900 data-[state=active]:text-white data-[state=active]:shadow-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 transition-all border-0"
                >
                  <Link className="h-4 w-4" />
                  Import from URL
                </TabsTrigger>
                <TabsTrigger 
                  value="text" 
                  className="flex items-center gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-900 data-[state=active]:to-blue-950 data-[state=active]:text-white data-[state=active]:shadow-lg bg-gradient-to-r from-blue-700 to-blue-800 text-white hover:from-blue-800 hover:to-blue-900 transition-all border-0"
                >
                  <Type className="h-4 w-4" />
                  Paste Text
                </TabsTrigger>
              </TabsList>

              <TabsContent value="files" className="mt-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <Music2 className="h-5 w-5 text-indigo-600" />
                      <h3 className="font-semibold text-indigo-900">Audio Files</h3>
                      <Badge className="bg-indigo-600">Primary Content</Badge>
                    </div>
                    <ObjectUploader
                      maxNumberOfFiles={10}
                      maxFileSize={100 * 1024 * 1024}
                      onGetUploadParameters={handleFileUpload}
                      onComplete={handleUploadComplete}
                      buttonClassName="w-full h-40 border-2 border-dashed border-indigo-300 hover:border-indigo-400 bg-indigo-50/30 hover:bg-indigo-50/50 transition-all duration-200 rounded-xl"
                    >
                      <div className="text-center">
                        <Upload className="h-16 w-16 text-indigo-400 mb-4 mx-auto" />
                        <p className="text-lg font-semibold text-indigo-900 mb-2">Drop audio files here</p>
                        <p className="text-sm text-indigo-600">or click to browse • Max 100MB</p>
                        <div className="mt-3 text-xs text-indigo-500">
                          MP3, WAV, M4A, FLAC, WebM supported
                        </div>
                      </div>
                    </ObjectUploader>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-gray-600" />
                      <h3 className="font-semibold text-gray-700">Supporting Files</h3>
                      <Badge variant="outline">Optional</Badge>
                    </div>
                    <ObjectUploader
                      maxNumberOfFiles={10}
                      maxFileSize={50 * 1024 * 1024}
                      onGetUploadParameters={handleFileUpload}
                      onComplete={handleUploadComplete}
                      buttonClassName="w-full h-40 border-2 border-dashed border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100 transition-all duration-200 rounded-xl"
                    >
                      <div className="text-center">
                        <Plus className="h-12 w-12 text-gray-400 mb-3 mx-auto" />
                        <p className="text-sm font-medium text-gray-700 mb-1">Photos, documents, clippings</p>
                        <p className="text-xs text-gray-500">JPG, PNG, PDF, DOC • Max 50MB each</p>
                      </div>
                    </ObjectUploader>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="camera" className="mt-6">
                <div className="max-w-2xl mx-auto">
                  <div className="bg-emerald-50 p-6 rounded-xl border border-emerald-200">
                    <div className="flex items-center mb-4">
                      <Camera className="h-6 w-6 text-emerald-600 mr-3" />
                      <h3 className="text-lg font-semibold text-emerald-900">Take a Photo</h3>
                    </div>
                    <p className="text-sm text-emerald-700 mb-6">
                      Capture photos directly from your device's camera. Perfect for documenting artifacts, 
                      people, places, and documents on mobile devices.
                    </p>
                    <CameraCapture
                      onPhotoCapture={handlePhotoCapture}
                      onClose={() => setShowCamera(false)}
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="record" className="mt-6">
                <div className="max-w-2xl mx-auto">
                  <div className="bg-indigo-50 p-6 rounded-xl border border-indigo-200">
                    <div className="flex items-center mb-4">
                      <Mic className="h-6 w-6 text-indigo-600 mr-3" />
                      <h3 className="text-lg font-semibold text-indigo-900">Record Your Story</h3>
                    </div>
                    <p className="text-sm text-indigo-700 mb-6">Record your story directly in your browser. Perfect for sharing memories or experiences.</p>
                    <AudioRecorder
                      onRecordingComplete={handleRecordingComplete}
                      maxDuration={1800} // 30 minutes
                    />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="import" className="mt-6">
                <div className="max-w-2xl mx-auto">
                  <div className="bg-blue-50 p-6 rounded-xl border border-blue-200">
                    <div className="flex items-center mb-4">
                      <Link className="h-6 w-6 text-blue-600 mr-3" />
                      <h3 className="text-lg font-semibold text-blue-900">Import from Web URLs</h3>
                    </div>
                    <p className="text-sm text-blue-700 mb-6">Import content from web pages, articles, and media. Each URL is processed individually with real-time status updates.</p>
                    
                    <div className="space-y-4">
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-blue-900 block">Web URLs</label>
                        {urlInputs.map((input, index) => (
                          <div key={index} className="flex items-center space-x-2">
                            <div className="flex-1 relative">
                              <Input
                                type="url"
                                placeholder="https://example.com/article or https://youtube.com/watch?v=..."
                                value={input.url}
                                onChange={(e) => updateUrlInput(index, e.target.value)}
                                disabled={isProcessingUrls}
                                className="pr-10"
                                data-testid={`input-url-${index}`}
                              />
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                {getStatusIcon(input.status)}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeUrlInput(index)}
                              disabled={isProcessingUrls}
                              data-testid={`button-remove-url-${index}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                        {urlInputs.some(input => input.status === 'success' || input.status === 'error') && (
                          <div className="space-y-1">
                            {urlInputs.map((input, index) => 
                              input.title && (input.status === 'success' || input.status === 'error') ? (
                                <div key={index} className={`text-xs px-2 py-1 rounded flex items-center space-x-2 ${
                                  input.status === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                                }`}>
                                  {getStatusIcon(input.status)}
                                  <span>URL {index + 1}: {input.title}</span>
                                </div>
                              ) : null
                            )}
                          </div>
                        )}
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline"
                          onClick={addUrlInput}
                          disabled={isProcessingUrls}
                          className="flex-1"
                          data-testid="button-add-url"
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Add URL
                        </Button>
                        
                        <Button 
                          onClick={handleUrlImport}
                          disabled={urlInputs.every(input => !input.url.trim()) || isProcessingUrls}
                          className="flex-1 bg-blue-600 hover:bg-blue-700"
                          data-testid="button-import-urls"
                        >
                          {isProcessingUrls ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              <Link className="mr-2 h-4 w-4" />
                              Import URLs
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="text" className="mt-6">
                <div className="max-w-2xl mx-auto">
                  <div className="bg-purple-50 p-6 rounded-xl border border-purple-200">
                    <div className="flex items-center mb-4">
                      <Type className="h-6 w-6 text-purple-600 mr-3" />
                      <h3 className="text-lg font-semibold text-purple-900">Paste Text Content</h3>
                    </div>
                    <p className="text-sm text-purple-700 mb-6">
                      Paste content directly from sources like Facebook posts, private articles, or any text that can't be accessed via URL.
                    </p>
                    
                    <div className="space-y-4">
                      <div>
                        <label htmlFor="text-title" className="text-sm font-medium text-purple-900 block mb-2">Content Title</label>
                        <Input
                          id="text-title"
                          placeholder="Give your content a descriptive title"
                          value={textTitle}
                          onChange={(e) => setTextTitle(e.target.value)}
                          data-testid="input-text-title"
                        />
                      </div>
                      
                      <div>
                        <label htmlFor="text-content" className="text-sm font-medium text-purple-900 block mb-2">Text Content</label>
                        <Textarea
                          id="text-content"
                          placeholder="Paste your text content here..."
                          value={textContent}
                          onChange={(e) => setTextContent(e.target.value)}
                          className="min-h-32"
                          data-testid="textarea-content"
                        />
                        <div className="text-xs text-purple-600 mt-1">
                          {textContent.length} characters
                        </div>
                      </div>
                      
                      <Button 
                        onClick={handleTextImport}
                        disabled={!textContent.trim()}
                        className="w-full bg-purple-600 hover:bg-purple-700"
                        data-testid="button-add-text"
                      >
                        <Type className="mr-2 h-4 w-4" />
                        Add Text Content
                      </Button>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>

            {/* Uploaded Files Preview */}
            {uploadedFiles.length > 0 && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold mb-3">Uploaded Files ({uploadedFiles.length})</h3>
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white rounded border">
                      <div className="flex items-center space-x-3">
                        {getFileIcon(file.type)}
                        <span className="font-medium">{file.name}</span>
                        <Badge variant="outline" className="text-xs capitalize">{file.type}</Badge>
                      </div>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Story Details Form */}
            {uploadedFiles.length > 0 && (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-8">
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold mb-4">Tell Us About Your Contribution</h3>
                    
                    <div className="grid gap-4">
                      <FormField
                        control={form.control}
                        name="title"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Story Title</FormLabel>
                            <FormControl>
                              <Input placeholder="Give your story a descriptive title" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="contributor_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Your Name</FormLabel>
                              <FormControl>
                                <Input placeholder="Your full name" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="credit_name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Credit Name (if different)</FormLabel>
                              <FormControl>
                                <Input placeholder="How you'd like to be credited" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="time_period"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Time Period</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g., 1960s, Early 2000s" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="location"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location</FormLabel>
                              <FormControl>
                                <Input placeholder="Where the story takes place" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Additional Notes</FormLabel>
                            <FormControl>
                              <Textarea placeholder="Any additional context or notes" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="has_consent"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>
                                I consent to sharing this content
                              </FormLabel>
                              <p className="text-sm text-muted-foreground">
                                I have the right to share this content and consent to its inclusion in community history projects.
                              </p>
                            </div>
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button 
                      type="submit" 
                      disabled={isSubmitting}
                      className="w-full mt-6 bg-indigo-600 hover:bg-indigo-700"
                    >
                      {isSubmitting ? (
                        <>Submitting...</>
                      ) : (
                        <>
                          Submit Your Contribution
                          <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}