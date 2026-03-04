import { useState } from 'react';
import { Link } from 'wouter';
import { useBookProjects, useCreateBookProject, useDeleteBookProject, type BookProjectWithStats } from '@/hooks/use-book-projects';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, BookOpen, Users, FileText, Trash2, Settings, Upload, FileAudio, Share2, Copy, QrCode, Image as ImageIcon, Link2, CheckCircle2, XCircle } from 'lucide-react';
import clubBooksImage from '@assets/club-books.png';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { insertBookProjectSchema } from '@shared/schema';
import type { NewBookProject } from '@shared/schema';
import { useToast } from '@/hooks/use-toast';
import { ObjectUploader } from '@/components/ObjectUploader';
import QRCode from 'qrcode';

// Jotform Integration Dialog Component
function JotformIntegrationDialog({ project }: { project: BookProjectWithStats }) {
  const { toast } = useToast();
  const isConnected = Boolean(project.jotform_url);
  
  // Always generate webhook URL since all projects have webhook secrets
  const webhookUrl = `${window.location.origin}/api/webhooks/jotform/${project.id}?secret=${project.jotform_webhook_secret}`;
  
  const copyWebhookUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      toast({
        title: 'Webhook URL Copied!',
        description: 'Add this to your Jotform webhook settings',
      });
    } catch (error) {
      toast({
        title: 'Copy Failed',
        description: 'Please copy the URL manually',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" data-testid={`button-jotform-${project.id}`}>
          <Link2 className="h-4 w-4 mr-2" />
          Jotform
          {isConnected && <CheckCircle2 className="h-3 w-3 ml-1 text-green-600" />}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Link2 className="h-5 w-5 mr-2" />
            Jotform Integration
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Connection Status */}
          <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
            {isConnected ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Connected</p>
                  <p className="text-xs text-gray-600 truncate">{project.jotform_url}</p>
                </div>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-gray-400" />
                <div className="flex-1">
                  <p className="font-medium text-sm">Not Connected</p>
                  <p className="text-xs text-gray-600">Add a Jotform URL when editing this project</p>
                </div>
              </>
            )}
          </div>

          {/* Webhook URL - Always visible */}
          <div>
            <Label className="text-sm font-medium">Webhook URL</Label>
            <div className="mt-2 flex items-center space-x-2">
              <Input
                value={webhookUrl}
                readOnly
                className="flex-1 text-xs font-mono"
                data-testid="input-webhook-url"
              />
              <Button
                size="sm"
                onClick={copyWebhookUrl}
                data-testid="button-copy-webhook"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Add this URL to your Jotform webhook settings
            </p>
          </div>

          {/* Submission Stats */}
          <div>
            <Label className="text-sm font-medium mb-3 block">Submission Sources</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-700 font-medium mb-1">Jotform</p>
                <p className="text-2xl font-bold text-blue-900" data-testid="text-jotform-count">
                  {project.stats?.jotformSubmissions || 0}
                </p>
              </div>
              <div className="p-3 bg-indigo-50 rounded-lg">
                <p className="text-xs text-indigo-700 font-medium mb-1">Direct Upload</p>
                <p className="text-2xl font-bold text-indigo-900" data-testid="text-native-count">
                  {(project.stats?.totalStories || 0) - (project.stats?.jotformSubmissions || 0)}
                </p>
              </div>
            </div>
          </div>

          {/* Last Synced */}
          {project.jotform_last_synced && (
            <div>
              <Label className="text-sm font-medium">Last Synced</Label>
              <p className="text-sm text-gray-600 mt-1" data-testid="text-last-synced">
                {new Date(project.jotform_last_synced).toLocaleString()}
              </p>
            </div>
          )}

          {/* Setup Instructions */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <h4 className="font-medium text-sm text-amber-900 mb-2">Setup Instructions</h4>
            <ol className="text-xs text-amber-800 space-y-1 list-decimal list-inside">
              <li>Copy the webhook URL above</li>
              <li>Go to your Jotform form settings</li>
              <li>Navigate to Integrations → Webhooks</li>
              <li>Add a new webhook with the copied URL</li>
              <li>Save and test your form submission</li>
            </ol>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Share Project Dialog Component
function ShareProjectDialog({ project }: { project: BookProjectWithStats }) {
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const { toast } = useToast();
  
  const shareUrl = project.share_id 
    ? `${window.location.origin}/project/${project.share_id}`
    : `${window.location.origin}/contribute/${project.id}`;
  
  const generateQRCode = async () => {
    try {
      const qrDataUrl = await QRCode.toDataURL(shareUrl, {
        width: 256,
        margin: 2,
        color: {
          dark: '#4F46E5', // indigo-600
          light: '#FFFFFF'
        }
      });
      setQrCodeDataUrl(qrDataUrl);
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({
        title: 'Link Copied!',
        description: 'Share link copied to clipboard',
      });
    } catch (error) {
      toast({
        title: 'Copy Failed',
        description: 'Please copy the link manually',
        variant: 'destructive',
      });
    }
  };

  const downloadQRCode = () => {
    if (qrCodeDataUrl) {
      const link = document.createElement('a');
      link.download = `${project.title.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}-qr-code.png`;
      link.href = qrCodeDataUrl;
      link.click();
    }
  };

  return (
    <Dialog onOpenChange={(open) => { if (open) generateQRCode(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2 className="h-4 w-4 mr-2" />
          Share
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Share2 className="h-5 w-5 mr-2" />
            Share Project: {project.title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* Shareable Link */}
          <div>
            <Label className="text-sm font-medium">Shareable Link</Label>
            <div className="mt-2 flex items-center space-x-2">
              <Input
                value={shareUrl}
                readOnly
                className="flex-1 text-sm"
                data-testid="input-share-url"
              />
              <Button
                size="sm"
                onClick={copyToClipboard}
                data-testid="button-copy-link"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Contributors can visit this link to upload content to your project
            </p>
          </div>

          {/* QR Code */}
          <div className="text-center">
            <Label className="text-sm font-medium">QR Code</Label>
            <div className="mt-2 flex flex-col items-center space-y-3">
              {qrCodeDataUrl ? (
                <>
                  <div className="p-4 bg-white rounded-lg border-2 border-gray-200 shadow-sm">
                    <img
                      src={qrCodeDataUrl}
                      alt="QR Code for project sharing"
                      className="w-48 h-48"
                      data-testid="img-qr-code"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={downloadQRCode}
                    data-testid="button-download-qr"
                  >
                    <QrCode className="h-4 w-4 mr-2" />
                    Download QR Code
                  </Button>
                </>
              ) : (
                <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <QrCode className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">Generating QR code...</p>
                  </div>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Print or display this QR code for easy sharing
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function BookProjectsPage() {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [crestImageUrl, setCrestImageUrl] = useState<string>('');
  const [isUploadingCrest, setIsUploadingCrest] = useState(false);
  const { data: projectsData, isLoading } = useBookProjects();
  const createProject = useCreateBookProject();
  const deleteProject = useDeleteBookProject();
  const { toast } = useToast();

  const form = useForm<NewBookProject>({
    resolver: zodResolver(insertBookProjectSchema),
    defaultValues: {
      title: '',
      description: '',
      status: 'active',
      cover_image_url: '',
    },
  });

  const onSubmit = async (data: NewBookProject) => {
    try {
      const projectData = {
        ...data,
        cover_image_url: crestImageUrl || undefined,
      };
      await createProject.mutateAsync(projectData);
      form.reset();
      setCrestImageUrl('');
      setShowCreateDialog(false);
      toast({
        title: 'Success',
        description: 'Book project created successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create book project',
        variant: 'destructive',
      });
    }
  };

  const handleCrestUpload = async () => {
    try {
      const response = await fetch('/api/object-storage/upload-url');
      if (!response.ok) throw new Error('Failed to get upload URL');
      const data = await response.json();
      return {
        method: 'PUT' as const,
        url: data.uploadUrl,
      };
    } catch (error) {
      console.error('Error getting upload URL:', error);
      throw error;
    }
  };

  const handleCrestComplete = (result: any) => {
    if (result.successful && result.successful.length > 0) {
      const uploadedFile = result.successful[0];
      const objectPath = `/objects/uploads/${uploadedFile.uploadURL.split('/uploads/')[1].split('?')[0]}`;
      setCrestImageUrl(objectPath);
      setIsUploadingCrest(false);
      toast({
        title: 'Success',
        description: 'Club crest uploaded successfully',
      });
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteProject.mutateAsync(id);
      toast({
        title: 'Success',
        description: 'Book project deleted successfully',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete book project',
        variant: 'destructive',
      });
    }
  };

  const projects = projectsData?.projects || [] as BookProjectWithStats[];

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading book projects...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Hero Section - My Club History */}
      <div 
        className="relative rounded-3xl mb-12 overflow-hidden min-h-[700px] shadow-2xl"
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
        
        {/* Content */}
        <div className="relative z-10 flex flex-col justify-center min-h-[700px] px-12 py-16">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="text-6xl lg:text-7xl xl:text-8xl font-light text-white mb-8 leading-tight tracking-tight">
              Transform Stories
              <br />
              <span className="block bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-200 bg-clip-text text-transparent font-medium">into History</span>
            </h1>
            <p className="text-xl lg:text-2xl text-white/80 mb-12 leading-relaxed max-w-4xl mx-auto font-light">
              Professional curation of your club's legacy through AI-powered narrative synthesis.
              <br className="hidden lg:block" />
              Preserve. Organize. Celebrate.
            </p>
            
            {/* Enhanced How It Works Section */}
            <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl max-w-5xl mx-auto">
              <h2 className="text-3xl lg:text-4xl font-light text-white mb-12 tracking-wide">How It Works</h2>
              <div className="grid md:grid-cols-3 gap-8 lg:gap-12">
                <div className="text-center group">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-400/20 to-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/10 group-hover:scale-105 transition-transform duration-300">
                    <FileAudio className="h-10 w-10 text-blue-300" />
                  </div>
                  <h3 className="font-medium text-white text-lg mb-3">Share Stories</h3>
                  <p className="text-white/70 text-sm leading-relaxed">Record interviews and upload precious memories with our intuitive platform</p>
                </div>
                <div className="text-center group">
                  <div className="w-20 h-20 bg-gradient-to-br from-emerald-400/20 to-teal-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/10 group-hover:scale-105 transition-transform duration-300">
                    <Users className="h-10 w-10 text-emerald-300" />
                  </div>
                  <h3 className="font-medium text-white text-lg mb-3">Build Together</h3>
                  <p className="text-white/70 text-sm leading-relaxed">Collaborate seamlessly with club members to create comprehensive narratives</p>
                </div>
                <div className="text-center group">
                  <div className="w-20 h-20 bg-gradient-to-br from-amber-400/20 to-yellow-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/10 group-hover:scale-105 transition-transform duration-300">
                    <BookOpen className="h-10 w-10 text-amber-300" />
                  </div>
                  <h3 className="font-medium text-white text-lg mb-3">Create Legacy</h3>
                  <p className="text-white/70 text-sm leading-relaxed">Transform memories into beautifully curated historical collections</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header */}
      <div className="flex justify-between items-center mb-12">
        <div className="max-w-2xl">
          <h2 className="text-4xl font-light text-foreground mb-4 tracking-tight">Your Book Projects</h2>
          <p className="text-lg text-muted-foreground leading-relaxed">
            Each project organizes stories around a specific theme, location, or time period. 
            Create collections that capture your club's unique heritage.
          </p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90" data-testid="button-create-project">
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Create New Book Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label htmlFor="title">Project Title</Label>
                <Input
                  id="title"
                  {...form.register('title')}
                  placeholder="e.g., Downtown Stories, Family Histories"
                  data-testid="input-project-title"
                />
                {form.formState.errors.title && (
                  <p className="text-sm text-destructive mt-1">
                    {form.formState.errors.title.message}
                  </p>
                )}
              </div>
              
              <div>
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  {...form.register('description')}
                  placeholder="Describe what stories this book will collect..."
                  rows={3}
                  data-testid="input-project-description"
                />
              </div>
              
              {/* Jotform Integration */}
              <div>
                <Label htmlFor="jotform_url">Jotform URL (Optional)</Label>
                <Input
                  id="jotform_url"
                  {...form.register('jotform_url')}
                  placeholder="https://form.jotform.com/..."
                  data-testid="input-jotform-url"
                />
                <p className="text-sm text-gray-600 mt-1">
                  Connect your Jotform to automatically sync submissions
                </p>
              </div>
              
              {/* Club Crest Upload */}
              <div>
                <Label>Club Crest (Optional)</Label>
                <p className="text-sm text-gray-600 mb-3">Upload your club logo or crest to display across all project pages</p>
                
                {crestImageUrl ? (
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden">
                      <img 
                        src={crestImageUrl.startsWith('/objects/') ? `/api/object-storage${crestImageUrl}` : crestImageUrl}
                        alt="Club crest"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-green-600 font-medium">Crest uploaded successfully</p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setCrestImageUrl('')}
                        className="mt-1"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <ObjectUploader
                    maxNumberOfFiles={1}
                    maxFileSize={5242880} // 5MB
                    onGetUploadParameters={handleCrestUpload}
                    onComplete={handleCrestComplete}
                    onFileSelected={() => setIsUploadingCrest(true)}
                    buttonClassName="w-full h-24 border-2 border-dashed border-gray-300 rounded-lg hover:border-gray-400 transition-colors"
                  >
                    <div className="flex flex-col items-center justify-center text-gray-500">
                      <ImageIcon className="h-8 w-8 mb-2" />
                      <span className="text-sm font-medium">Upload Club Crest</span>
                      <span className="text-xs">PNG, JPG up to 5MB</span>
                    </div>
                  </ObjectUploader>
                )}
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateDialog(false)}
                  data-testid="button-cancel"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createProject.isPending}
                  data-testid="button-create"
                >
                  {createProject.isPending ? 'Creating...' : 'Create Project'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <Card className="p-12 text-center border-dashed">
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-gradient-to-br from-indigo-100 to-blue-100 rounded-2xl flex items-center justify-center mb-6">
              <BookOpen className="h-10 w-10 text-indigo-600" />
            </div>
            <h3 className="text-2xl font-semibold mb-3 text-gray-900">Start Your First Hero Book</h3>
            <p className="text-gray-600 mb-8 max-w-lg leading-relaxed">
              Begin by creating a book project - a collection focused on specific stories, themes, or time periods. 
              Examples: "Downtown Heritage", "Family Stories", "Local Business Histories", or "WWII Veterans".
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => setShowCreateDialog(true)} className="bg-indigo-600 hover:bg-indigo-700" data-testid="button-create-first-project">
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Project
              </Button>
              <Button variant="outline" asChild>
                <a href="/upload">
                  <Upload className="h-4 w-4 mr-2" />
                  Quick Upload
                </a>
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => (
            <Card key={project.id} className="group relative overflow-hidden bg-white border border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md transition-all duration-200">
              <CardHeader className="pb-3 relative z-10">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold mb-1 text-gray-900" data-testid={`text-project-title-${project.id}`}>
                      {project.title}
                    </CardTitle>
                    <Badge
                      variant={project.status === 'active' ? 'default' : 'secondary'}
                      className="text-xs"
                      data-testid={`badge-status-${project.id}`}
                    >
                      {project.status}
                    </Badge>
                  </div>
                  
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      data-testid={`button-settings-${project.id}`}
                    >
                      <Settings className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(project.id, project.title)}
                      data-testid={`button-delete-${project.id}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                
                {project.description && (
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2" data-testid={`text-description-${project.id}`}>
                    {project.description}
                  </p>
                )}
              </CardHeader>
              
              <CardContent className="pt-0 relative z-10">
                <div className="space-y-3">
                  {/* Real project statistics */}
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center">
                      <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span className="text-muted-foreground">Stories</span>
                    </div>
                    <span className="font-medium" data-testid={`text-stories-count-${project.id}`}>
                      {project.stats?.totalStories || 0}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center">
                      <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span className="text-muted-foreground">Contributors</span>
                    </div>
                    <span className="font-medium" data-testid={`text-contributors-count-${project.id}`}>
                      {project.stats?.contributors || 0}
                    </span>
                  </div>
                  
                  <div className="pt-3 space-y-2">
                    <Link href={`/project/${project.id}/manage`}>
                      <Button variant="outline" className="w-full border-gray-300 hover:bg-gray-100 hover:border-gray-500 text-gray-900 hover:text-gray-900" data-testid={`link-go-to-project-${project.id}`}>
                        <FileText className="h-4 w-4 mr-2" />
                        Go to Project
                      </Button>
                    </Link>
                    <Link href={`/project/${project.id}/manage`}>
                      <Button className="w-full bg-indigo-600 hover:bg-indigo-700" data-testid={`link-upload-${project.id}`}>
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Content
                      </Button>
                    </Link>
                    <div className="grid grid-cols-2 gap-2">
                      <ShareProjectDialog project={project} />
                      <JotformIntegrationDialog project={project} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}