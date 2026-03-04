import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  BookOpen, 
  FileText, 
  Users, 
  Clock, 
  Upload,
  Settings,
  Trash2 
} from "lucide-react";
import type { BookProject } from "@shared/schema";

interface ProjectData {
  project: BookProject;
  stats: {
    totalStories: number;
    transcribed: number;
    processing: number;
    uploaded: number;
  };
}

export default function BookProjectDetail() {
  const params = useParams();
  const { toast } = useToast();
  const projectId = params.id;

  // Fetch project details
  const { data: projectData, isLoading, error } = useQuery<ProjectData>({
    queryKey: ['/api/book-projects', projectId],
    enabled: !!projectId
  });

  const project = projectData?.project;
  const stats = projectData?.stats;

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex justify-center items-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading project...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Card className="p-12 text-center">
          <div className="flex flex-col items-center">
            <BookOpen className="h-16 w-16 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Project Not Found</h3>
            <p className="text-muted-foreground mb-6">
              The book project you're looking for doesn't exist or has been removed.
            </p>
            <Button variant="outline" asChild data-testid="button-back-to-projects">
              <a href="/book-projects">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Projects
              </a>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <Button variant="ghost" asChild data-testid="button-back">
            <a href="/book-projects">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Projects
            </a>
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground" data-testid="text-project-title">
              {project.title}
            </h1>
            <div className="flex items-center space-x-2 mt-1">
              <Badge 
                variant={project.status === 'active' ? 'default' : 'secondary'}
                data-testid="badge-project-status"
              >
                {project.status}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Created {project.created_at ? new Date(project.created_at).toLocaleDateString() : 'Unknown'}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" data-testid="button-settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </Button>
          <Button variant="outline" size="sm" className="text-destructive" data-testid="button-delete">
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Project Description */}
      {project.description && (
        <Card className="mb-6">
          <CardContent className="pt-6">
            <p className="text-foreground" data-testid="text-project-description">
              {project.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Stories</p>
                <p className="text-2xl font-bold" data-testid="stat-total-stories">
                  {stats?.totalStories || 0}
                </p>
              </div>
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Transcribed</p>
                <p className="text-2xl font-bold text-green-600" data-testid="stat-transcribed">
                  {stats?.transcribed || 0}
                </p>
              </div>
              <BookOpen className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Processing</p>
                <p className="text-2xl font-bold text-yellow-600" data-testid="stat-processing">
                  {stats?.processing || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Uploaded</p>
                <p className="text-2xl font-bold text-blue-600" data-testid="stat-uploaded">
                  {stats?.uploaded || 0}
                </p>
              </div>
              <Upload className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Add New Stories</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm mb-4">
              Upload audio interviews, photos, or documents to add to this book project.
            </p>
            <Button asChild className="w-full" data-testid="button-upload-to-project">
              <a href={`/upload?project=${projectId}`}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Content
              </a>
            </Button>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">View All Stories</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm mb-4">
              Browse all submissions and transcripts for this book project.
            </p>
            <Button variant="outline" asChild className="w-full" data-testid="button-view-stories">
              <a href={`/status?project=${projectId}`}>
                <FileText className="h-4 w-4 mr-2" />
                View Stories
              </a>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity Placeholder */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No recent activity</p>
            <p className="text-sm text-muted-foreground mt-1">
              Activity will appear here as contributors upload stories
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}